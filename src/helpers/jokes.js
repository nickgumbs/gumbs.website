// jokes.js — fetches a "deep thought" and types it out as terminal output.

import { typeInto } from './typewriter';

// The API may send HTML entities (e.g. &quot;); decode to plain text so the
// typewriter prints real characters rather than entity source.
function decodeHtml(str) {
  const tmp = document.createElement('div');
  tmp.innerHTML = str;
  return tmp.textContent || '';
}

// Handle the response
function reqListener() {
  const data = JSON.parse(this.responseText);
  const key = Object.keys(data)[0];
  const joke = data[key];

  const jokeElement = document.getElementById('joke');
  if (jokeElement) {
    typeInto(jokeElement, decodeHtml(String(joke)));
  } else {
    console.error("Element with ID 'joke' not found");
  }
}

// Initiate the joke API request
function getJoke() {
  if (!window.APP_CONFIG?.api?.base_url) return;
  const oReq = new XMLHttpRequest();
  oReq.addEventListener('load', reqListener);
  oReq.open('GET', window.APP_CONFIG.api.base_url + '/jokes');
  oReq.send();
}

// Refresh the joke
function refreshJoke() {
  getJoke();
}

// Export the functions so they can be used in index.js
export { refreshJoke };
