// @ts-check
// Guards the embeds that broke before: confirms every homepage video is a
// YouTube embed URL AND is actually embeddable (YouTube oEmbed returns 200 only
// for a video that exists and allows embedding). Would catch a deleted video,
// a wrong id, or embedding being turned off.
import { test, expect } from '../support/pageObjects/PageFixtures';
import data from '../../public/data/homepage.json';

function videoSrcs() {
  const srcs = [];
  for (const section of Object.values(data.content)) {
    for (const module of section.modules || []) {
      if (module.template === 'media/Video' && module.src)
        srcs.push(module.src);
    }
  }
  return srcs;
}

test.describe('Videos', () => {
  test('every homepage video is a YouTube embed and is embeddable', async ({
    request
  }) => {
    const srcs = videoSrcs();
    expect(srcs.length, 'expected at least one video').toBeGreaterThan(0);

    for (const src of srcs) {
      expect(src, `not a YouTube embed URL: ${src}`).toMatch(
        /https:\/\/www\.youtube\.com\/embed\/[\w-]+/
      );
      const id = src.split('/embed/')[1].split(/[?#]/)[0];
      const res = await request.get(
        `https://www.youtube.com/oembed?url=https://youtu.be/${id}&format=json`
      );
      expect(
        res.status(),
        `YouTube oEmbed for ${id} returned ${res.status()} — video is unavailable or embedding is disabled`
      ).toBe(200);
    }
  });
});
