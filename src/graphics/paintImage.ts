import { createSprite } from './sprites';

// Images worked out pixel by pixel, once, so that drawing them later costs no more than any
// other image. Used for star surfaces, coronas and nebulae.

// Writes one pixel's red, green, blue and alpha, each from 0 to 255. A pixel left untouched
// stays transparent.
export type PixelShader<Position extends unknown[]> = (
  ...args: [...Position, pixel: Uint8ClampedArray]
) => void;

// Fills the pixels of a width by height image, row by row.
export function fillPixels(
  width: number,
  height: number,
  shade: PixelShader<[column: number, row: number]>,
): Uint8ClampedArray<ArrayBuffer> {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const offset = (row * width + column) * 4;
      shade(column, row, data.subarray(offset, offset + 4));
    }
  }
  return data;
}

// Fills a square image whose coordinates run from -reach to reach across it, measured at
// the middle of each pixel, so that a round shape stays centred.
export function fillSquare(
  size: number,
  reach: number,
  shade: PixelShader<[x: number, y: number]>,
): Uint8ClampedArray<ArrayBuffer> {
  const half = size / 2;
  return fillPixels(size, size, (column, row, pixel) =>
    shade(((column + 0.5 - half) / half) * reach, ((row + 0.5 - half) / half) * reach, pixel),
  );
}

const toCanvas = (width: number, height: number, data: Uint8ClampedArray<ArrayBuffer>) =>
  createSprite(width, height, (context) =>
    context.putImageData(new ImageData(data, width, height), 0, 0),
  );

export function paintImage(
  width: number,
  height: number,
  shade: PixelShader<[column: number, row: number]>,
): HTMLCanvasElement {
  return toCanvas(width, height, fillPixels(width, height, shade));
}

export function paintSquare(
  size: number,
  reach: number,
  shade: PixelShader<[x: number, y: number]>,
): HTMLCanvasElement {
  return toCanvas(size, size, fillSquare(size, reach, shade));
}
