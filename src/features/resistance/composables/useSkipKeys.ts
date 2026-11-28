import { useWindowEvent } from '@/composables/useWindowEvent';

// Calls `skip` on Space or Esc. When it reports that it put something away, the key does
// nothing else, such as pressing whichever button has focus.
export function useSkipKeys(skip: () => boolean): void {
  let spaceTaken = false;

  useWindowEvent('keydown', (event) => {
    if (event.key !== ' ' && event.key !== 'Escape') return;
    // A held key must not run through a whole pile of news.
    const taken = event.repeat ? spaceTaken : skip();
    if (event.key === ' ') spaceTaken = taken;
    if (taken) event.preventDefault();
  });

  // Firefox presses a button when Space is released, whatever became of the key going down.
  useWindowEvent('keyup', (event) => {
    if (event.key !== ' ' || !spaceTaken) return;
    spaceTaken = false;
    event.preventDefault();
  });
}
