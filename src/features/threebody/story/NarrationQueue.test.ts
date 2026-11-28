import { describe, expect, it } from 'vitest';
import { NarrationQueue } from './NarrationQueue';

describe('NarrationQueue', () => {
  it('holds each line for its time and then falls silent', () => {
    const queue = new NarrationQueue(3);
    queue.push({ text: 'a', priority: 1 });
    queue.push({ text: 'b', priority: 1 });
    expect(queue.current).toBe('a');
    queue.update(3);
    expect(queue.current).toBe('b');
    queue.update(3);
    expect(queue.current).toBeNull();
  });

  it('replaces outdated weather at once instead of reading it late', () => {
    const queue = new NarrationQueue(3);
    queue.push({ text: 'chaos', priority: 1, topic: 'weather' });
    queue.push({ text: 'invention', priority: 3 });
    queue.push({ text: 'calm', priority: 1, topic: 'weather' });
    expect(queue.current).toBe('calm');
    queue.update(3);
    expect(queue.current).toBe('invention');
  });

  it('drops the least important line when crowded', () => {
    const queue = new NarrationQueue(1);
    queue.push({ text: 'now', priority: 1 });
    queue.push({ text: 'minor', priority: 1 });
    queue.push({ text: 'major', priority: 4 });
    queue.push({ text: 'middle', priority: 2 });
    const heard = [queue.current];
    for (let i = 0; i < 2; i++) {
      queue.update(1);
      heard.push(queue.current);
    }
    expect(heard).toEqual(['now', 'major', 'middle']);
  });
});
