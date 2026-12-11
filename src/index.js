// Styles & Static Files
import './styles.css';
import { refreshJoke } from './helpers/jokes';
import { logVisit } from './helpers/visitors';
import { initTheme } from './helpers/theme';
import { initWriting } from './helpers/writing';
import { typeInto } from './helpers/typewriter';

import { registerHelpersAndPartials } from './helpers/handlebars';

// Templates
import sectionTemplate from './templates/Section.hbs';
import headerTemplate from './templates/Header.hbs';
import footerTemplate from './templates/Footer.hbs';

// Register your helpers
registerHelpersAndPartials();

// Light/dark toggle is present on every page.
initTheme();

// Writing reading-overlay (delegated listeners; safe to wire before render).
initWriting();

// Only the home page has a #content container to render into.
const container = document.getElementById('content');

// Fetch data (absolute paths so nested writing pages resolve correctly).
Promise.all([
  container
    ? fetch('/data/homepage.json').then((r) => r.json())
    : Promise.resolve(null),
  fetch('/conf/config.json')
    .then((r) => r.json())
    .catch(() => ({}))
])
  .then(([data, config]) => {
    window.APP_CONFIG = config;

    // Record the visit server-side (no visible counter).
    logVisit();

    if (!data || !container) return;

    const header = document.getElementById('header');
    const footer = document.getElementById('footer');

    header.innerHTML += headerTemplate(data.header);
    for (const key in data.content) {
      if (Object.prototype.hasOwnProperty.call(data.content, key)) {
        container.innerHTML += sectionTemplate(data.content[key]);
      }
    }
    footer.innerHTML += footerTemplate(data.footer);

    // Dispatch an event indicating templates are loaded
    document.dispatchEvent(new Event('templatesLoaded'));
  })
  .catch((error) => console.error('Error loading data:', error));

// Home-only: refresh button + typed intro (role, then the first thought).
document.addEventListener('templatesLoaded', () => {
  // Clicking the "tellMe" card fetches and types a new thought.
  document.querySelectorAll('.refresh').forEach((button) => {
    button.addEventListener('click', refreshJoke);
  });

  // Type the role line, then kick off the first thought once it finishes.
  const roleText = document.querySelector('.role-text');
  if (roleText && roleText.dataset.text) {
    typeInto(roleText, roleText.dataset.text, { onDone: refreshJoke });
  } else {
    refreshJoke();
  }
});
