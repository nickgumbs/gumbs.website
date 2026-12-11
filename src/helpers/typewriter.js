// typewriter.js — types text into an element one character at a time.
// Shared by the hero role line and the deep-thought output so they can be
// chained (type the role, then the thought once it finishes). A per-element
// run token cancels an in-flight run if the same element is retyped.

export const DEFAULT_SPEED = 11; // ms per character

let runCounter = 0;

export function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// typeInto(el, text, { speed, onDone })
export function typeInto(el, text, opts = {}) {
  if (!el) return;
  const speed = opts.speed != null ? opts.speed : DEFAULT_SPEED;
  const onDone = opts.onDone;

  const myRun = ++runCounter;
  el._typeRun = myRun;

  const finish = () => {
    el.classList.remove('is-typing');
    if (typeof onDone === 'function') onDone();
  };

  if (prefersReducedMotion()) {
    el.textContent = text;
    finish();
    return;
  }

  el.textContent = '';
  el.classList.add('is-typing');

  let i = 0;
  (function step() {
    if (el._typeRun !== myRun) return; // a newer run superseded this one
    el.textContent = text.slice(0, i);
    if (i < text.length) {
      i += 1;
      setTimeout(step, speed);
    } else {
      finish();
    }
  })();
}
