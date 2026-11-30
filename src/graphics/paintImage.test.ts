import { describe, expect, it } from 'vitest';
import { fillPixels, fillSquare } from './paintImage';

describe('fillPixels', () => {
  it('visits every pixel once, row by row', () => {
    const visits: [number, number][] = [];
    fillPixels(3, 2, (column, row) => visits.push([column, row]));
    expect(visits).toEqual([
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ]);
  });

  it('writes each pixel where it belongs and leaves the rest clear', () => {
    const data = fillPixels(2, 2, (column, row, pixel) => {
      if (column === 1 && row === 0) pixel.set([10, 20, 30, 255]);
    });
    expect([...data]).toEqual([0, 0, 0, 0, 10, 20, 30, 255, 0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('fillSquare', () => {
  it('measures at the middle of each pixel, symmetric about the centre', () => {
    const xs: number[] = [];
    fillSquare(4, 2, (x, y) => {
      if (y < 0 && y > -1) xs.push(x);
    });
    expect(xs).toEqual([-1.5, -0.5, 0.5, 1.5]);
  });
});
