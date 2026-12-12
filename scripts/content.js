// content.js
// Scans the content/ directory (markdown + site.json) and assembles the data
// the site renders from. Single source of truth for both the client-rendered
// home page (public/data/homepage.json) and the build-time writing pages.

const fs = require('fs');
const path = require('path');
const { marked } = require('marked');

const CONTENT_DIR = path.join(__dirname, '..', 'content');

// Bluesky butterfly — Font Awesome 4.7 predates it, so we inline the mark.
// Defined once here and injected into any social entry with icon: "bluesky",
// so both the Handlebars footer and the writing-page templates share one source.
const BLUESKY_SVG =
  '<svg class="bsky-icon" viewBox="0 0 600 530" width="1em" height="1em" aria-hidden="true" focusable="false">' +
  '<path fill="currentColor" d="M135.7 44.0C202.6 94.2 274.6 195.9 301 250.5c26.4-54.6 98.4-156.3 165.3-206.5C514.6 7.8 593-19.3 593 70.2c0 17.9-10.2 150.3-16.2 171.8-20.9 74.7-97 93.8-164.7 82.3 118.4 20.1 148.5 87 83.4 153.9-123.6 127-177.6-31.9-191.5-72.6-2.5-7.5-3.7-11-3.7-8 0-3-1.2.5-3.7 8-13.9 40.7-67.9 199.6-191.5 72.6-65.1-66.9-35-133.8 83.4-153.9C104.8 324.3 28.7 305.2 7.8 230.5 1.8 209 .8 76.6.8 58.7.8-30.8 79.2-3.7 127.5 46.5z"/>' +
  '</svg>';

function parseFrontmatter(raw) {
  const match = raw.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) return { data: {}, body: raw.trim() };

  const data = {};
  match[1].split('\n').forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    const idx = line.indexOf(':');
    if (idx === -1) return;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  });

  return { data, body: match[2].trim() };
}

// Read every .md file in a content subfolder, sorted by filename (numeric
// prefixes control order), returning parsed { data, body } for each.
function readCollection(folder) {
  const dir = path.join(CONTENT_DIR, folder);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      return { file, ...parseFrontmatter(raw) };
    });
}

function readSite() {
  const site = JSON.parse(
    fs.readFileSync(path.join(CONTENT_DIR, 'site.json'), 'utf8')
  );
  // Inject the Bluesky mark so templates don't carry raw SVG.
  (site.footer?.socials || []).forEach((social) => {
    if (social.icon === 'bluesky') social.svg = BLUESKY_SVG;
  });
  return site;
}

function buildCartoons() {
  const modules = readCollection('cartoons').map(({ data }) => ({
    template: 'media/Cartoon',
    src: data.src,
    alt: data.alt,
    width: data.width,
    height: data.height
  }));
  return { title: 'Cartoons', anchor: 'cartoons', modules };
}

function buildAnimation() {
  const modules = readCollection('animation').map(({ data }) => {
    const mod = { template: 'media/Video', src: data.src, title: data.title };
    if (data.id) mod.id = data.id;
    if (data.credit) mod.credit = data.credit;
    if (data.caption) mod.caption = data.caption;
    return mod;
  });
  return { title: 'Animation', anchor: 'animation', modules };
}

// Writing pieces, newest first, with rendered HTML bodies.
// `date` is kept only to order the list; it is not displayed on the site.
function buildWriting() {
  return readCollection('writing')
    .map(({ data, body }) => ({
      title: data.title,
      slug: data.slug,
      date: data.date,
      bodyHtml: marked.parse(body)
    }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

// Home-page "Writing" section: a list of pieces that each open in a focused
// reading overlay (no separate page, no date shown).
function buildWritingSection(writing) {
  const modules = writing.map((post) => ({
    template: 'module/WritingPiece',
    title: post.title,
    slug: post.slug,
    bodyHtml: post.bodyHtml
  }));
  return { title: 'Writing', anchor: 'writing', modules };
}

function loadContent() {
  const site = readSite();
  const writing = buildWriting();

  // Section order here is the render order on the home page.
  // Writing sits last, after Cartoons and Animation.
  const home = {
    content: {
      thoughts: site.thoughts,
      cartoons: buildCartoons(),
      animation: buildAnimation(),
      writing: buildWritingSection(writing)
    },
    header: site.header,
    footer: site.footer
  };

  return { site, home, writing };
}

module.exports = { loadContent, BLUESKY_SVG };
