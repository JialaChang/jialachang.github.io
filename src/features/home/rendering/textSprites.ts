import { createSprite } from '@/graphics/sprites';

export interface TextStyle {
  font: string;
  // Font size in CSS pixels.
  size: number;
  // "r,g,b"
  color: string;
  alpha: number;
  align: 'left' | 'right' | 'center';
  spacing?: number;
}

export type WriteText = (
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  style: TextStyle,
) => void;

// Painted denser than the screen, so sharpness hardly varies with where the text lands.
const SUPERSAMPLE = 2;
const PADDING = 3;

interface Sprite {
  image: HTMLCanvasElement;
  textWidth: number;
}

// Text that glides with what it names. Canvas text snaps to whole pixels vertically, so
// labels drawn with fillText tremble as they move; a stamped image can rest in between.
export class TextSprites {
  private readonly sprites = new Map<string, Sprite>();
  private density = SUPERSAMPLE;

  resize(pixelRatio: number): void {
    this.density = pixelRatio * SUPERSAMPLE;
    this.clear();
  }

  // Call when a font arrives, so that nothing keeps the shapes of its fallback.
  clear(): void {
    this.sprites.clear();
  }

  readonly write: WriteText = (context, text, x, y, style) => {
    const { font, size, color, alpha, align, spacing = 0 } = style;
    const key = `${font}|${spacing}|${color}|${text}`;
    let sprite = this.sprites.get(key);
    if (!sprite) this.sprites.set(key, (sprite = this.paint(context, text, style)));

    const { image, textWidth } = sprite;
    const anchor = { left: 0, center: textWidth / 2, right: textWidth }[align];
    // Saved, so the costlier filter does not carry over to the other images on the canvas.
    context.save();
    context.globalAlpha *= alpha;
    context.imageSmoothingQuality = 'high';
    context.drawImage(
      image,
      x - anchor - PADDING,
      y - size * 1.2,
      image.width / this.density,
      image.height / this.density,
    );
    context.restore();
  };

  private paint(
    context: CanvasRenderingContext2D,
    text: string,
    { font, size, color, spacing = 0 }: TextStyle,
  ): Sprite {
    context.save();
    context.font = font;
    context.letterSpacing = `${spacing}px`;
    const textWidth = context.measureText(text).width;
    context.restore();

    const image = createSprite(
      Math.ceil((textWidth + PADDING * 2) * this.density),
      Math.ceil(size * 1.7 * this.density),
      (sprite) => {
        sprite.scale(this.density, this.density);
        sprite.font = font;
        sprite.letterSpacing = `${spacing}px`;
        sprite.fillStyle = `rgb(${color})`;
        sprite.fillText(text, PADDING, size * 1.2);
      },
    );
    return { image, textWidth };
  }
}
