// build-content.js
// Generates the runtime data the home page fetches. Run before webpack
// (dev serve and prod build) so homepage.json always reflects content/.

const fs = require('fs');
const path = require('path');
const { loadContent } = require('./content');

const { home } = loadContent();

const outDir = path.join(__dirname, '..', 'public', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, 'homepage.json'),
  JSON.stringify(home, null, 2) + '\n'
);

console.log('[build-content] wrote public/data/homepage.json');
