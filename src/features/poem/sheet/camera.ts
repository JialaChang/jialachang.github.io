export interface Point {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type Rect = Point & Size;

// A sheet point p appears on screen at p * scale + (x, y).
export interface Camera {
  x: number;
  y: number;
  scale: number;
}

export interface ScaleLimits {
  min: number;
  max: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Centres the rect in the viewport at the largest scale that leaves `padding` on every side.
export function fitRect(rect: Rect, viewport: Size, padding: number): Camera {
  const scale = Math.max(
    0.01,
    Math.min(
      (viewport.width - padding * 2) / rect.width,
      (viewport.height - padding * 2) / rect.height,
    ),
  );
  return {
    scale,
    x: viewport.width / 2 - (rect.x + rect.width / 2) * scale,
    y: viewport.height / 2 - (rect.y + rect.height / 2) * scale,
  };
}

// Scales about a screen point, so whatever lies under it stays put.
export function zoomAt(camera: Camera, factor: number, point: Point, limits: ScaleLimits): Camera {
  const scale = clamp(camera.scale * factor, limits.min, limits.max);
  const ratio = scale / camera.scale;
  return {
    scale,
    x: point.x - (point.x - camera.x) * ratio,
    y: point.y - (point.y - camera.y) * ratio,
  };
}

export function panBy(camera: Camera, dx: number, dy: number): Camera {
  return { scale: camera.scale, x: camera.x + dx, y: camera.y + dy };
}

// The viewport's centre always stays over the sheet, so it can be moved freely but never lost.
export function clampCamera(camera: Camera, viewport: Size, sheet: Size): Camera {
  const axis = (position: number, view: number, length: number) =>
    clamp(position, view / 2 - length, view / 2);
  return {
    scale: camera.scale,
    x: axis(camera.x, viewport.width, sheet.width * camera.scale),
    y: axis(camera.y, viewport.height, sheet.height * camera.scale),
  };
}

// Blends scale geometrically and moves the viewport's centre linearly across the sheet,
// which reads as one steady approach rather than a swerve.
export function interpolate(from: Camera, to: Camera, t: number, viewport: Size): Camera {
  if (t >= 1) return to;
  const scale = from.scale * (to.scale / from.scale) ** t;
  const centre = (camera: Camera) => ({
    x: (viewport.width / 2 - camera.x) / camera.scale,
    y: (viewport.height / 2 - camera.y) / camera.scale,
  });
  const a = centre(from);
  const b = centre(to);
  return {
    scale,
    x: viewport.width / 2 - (a.x + (b.x - a.x) * t) * scale,
    y: viewport.height / 2 - (a.y + (b.y - a.y) * t) * scale,
  };
}
