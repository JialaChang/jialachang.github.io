import { toColumns } from '../data/poemColumns';
import type { Poem } from '../data/poems';
import type { Rect, Size } from '@/math/camera';

export const SHEET: Size = { width: 2400, height: 1600 };

export interface Placement {
  x: number;
  y: number;
  scale: number;
}

// Where each poem is written, keyed by title. They read from the upper right.
export const POEM_PLACEMENTS: Record<string, Placement> = {
  示兒: { x: 1650, y: 210, scale: 1.15 },
  虞美人: { x: 420, y: 150, scale: 1 },
  過零丁洋: { x: 1330, y: 900, scale: 0.95 },
  錦瑟: { x: 240, y: 810, scale: 1.05 },
};

// These mirror the type metrics in PoemSection.vue, in px at scale 1 or in em.
export const POEM_FONT_PX = 32;
const SIDE_EM = 6.76; // title column, signature column and padding
const COLUMN_EM = 2.2;
const BODY_INDENT_EM = 1.6;
const CHARACTER_EM = 1.32;
const TITLE_CHARACTER_EM = 1.68;
const SIGNATURE_EM = 11;

export function estimateBounds(poem: Poem, { x, y, scale }: Placement): Rect {
  const columns = toColumns(poem.lines);
  const longest = Math.max(...columns.map((column) => column.length));
  const em = POEM_FONT_PX * scale;
  const height = Math.max(
    BODY_INDENT_EM + longest * CHARACTER_EM,
    poem.title.length * TITLE_CHARACTER_EM,
    SIGNATURE_EM,
  );
  return { x, y, width: (SIDE_EM + columns.length * COLUMN_EM) * em, height: height * em };
}
