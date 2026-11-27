// Where a planet is on screen in the current frame.
export interface PlanetFrame {
  x: number;
  y: number;
  radius: number;
  // Direction from the planet toward the star on screen, in radians.
  light: number;
  // How much of that direction points at the viewer, from -1 to 1.
  lightDepth: number;
  time: number;
}
