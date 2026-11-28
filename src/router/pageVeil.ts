// Drives the #veil element from index.html, which is already covering the page on first load.

// Slightly longer than the CSS fade, for when `transitionend` never fires (e.g. hidden tabs).
const COVER_TIMEOUT = 400;
// Waiting for web fonts avoids revealing a page that then reflows, but must not stall it.
const FONT_TIMEOUT = 1200;

// Every cover starts a new generation, so a reveal still waiting from before gives up.
let generation = 0;

const findVeil = () => document.getElementById('veil');

const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function coverPage(): Promise<void> {
  generation += 1;
  const veil = findVeil();
  if (!veil) return Promise.resolve();

  if (!veil.classList.contains('is-covering')) {
    // Removing the class and forcing a style flush restarts the loader's delayed entrance.
    veil.classList.remove('is-loading');
    void veil.offsetWidth;
    veil.classList.add('is-covering', 'is-loading');
  }
  if (getComputedStyle(veil).opacity === '1') return Promise.resolve();

  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timeout);
      veil.removeEventListener('transitionend', onTransitionEnd);
      resolve();
    };
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === veil && event.propertyName === 'opacity') done();
    };
    const timeout = setTimeout(done, COVER_TIMEOUT);
    veil.addEventListener('transitionend', onTransitionEnd);
  });
}

export async function revealPage(): Promise<void> {
  const started = generation;
  // The first frame lets the new page render, the second guarantees it has been painted.
  await nextFrame();
  await nextFrame();
  // Checked after rendering, because fonts are only requested once text needs them.
  await Promise.race([document.fonts.ready, delay(FONT_TIMEOUT)]);
  if (started === generation) findVeil()?.classList.remove('is-covering');
}
