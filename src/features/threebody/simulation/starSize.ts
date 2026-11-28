export const STAR_RADIUS = 0.075;
// Keeps extreme masses typed into the form from hiding or filling the view.
const SCALE_RANGE = { min: 0.5, max: 2.5 };

// Size follows the cube root of mass, as for a body of constant density.
export const starScale = (mass: number) =>
  Math.min(SCALE_RANGE.max, Math.max(SCALE_RANGE.min, Math.cbrt(mass)));

export const starRadius = (mass: number) => STAR_RADIUS * starScale(mass);
