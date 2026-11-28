import { AdditiveBlending, Group, Sprite, SpriteMaterial, type Texture } from 'three';
import { smoothstep } from '@/math/noise';
import type { StarMeta } from '../data/stars';
import { STAR_RADIUS } from '../simulation/starSize';
import { CORONA_REACH, createCorona, createGlare, createPhotosphere } from './starTextures';

// A second surface layer turning the other way makes the granulation seem to churn.
const CHURN_OPACITY = 0.3;
const SPIN = { surface: 0.012, churn: -0.018, corona: 0.006 };
// How far, and how fast, the corona swells and settles.
const BREATH = { depth: 0.015, speed: 0.9 };
// Apparent radius, in pixels, over which the glare of a distant star gives way to its surface.
const GLARE_FADE = { from: 3, to: 22 };
const GLARE_OPACITY = 0.8;
// Reach of the glare in star radii, and the smallest reach in pixels so far stars still shine.
const GLARE_REACH = { radii: 4, pixels: 22 };
// Spreads the noise samples so no two stars share a surface.
const SEED_SPACING = 42;

// A star is a few flat images facing the camera, which is far cheaper than shading a sphere.
export class Star {
  readonly group = new Group();
  private readonly textures: Texture[];
  private readonly corona: Sprite;
  private readonly surface: Sprite;
  private readonly churn: Sprite;
  private readonly glare: Sprite;
  private readonly luminance: number;

  constructor(
    meta: StarMeta,
    private readonly index: number,
  ) {
    const seed = 71 + index * SEED_SPACING;
    const light = createCorona(meta, seed);
    const photosphere = createPhotosphere(meta, seed);
    const bloom = createGlare(meta, seed);
    this.textures = [light, photosphere, bloom];
    this.luminance = meta.luminance;
    const additive = (map: Texture) =>
      new SpriteMaterial({ map, blending: AdditiveBlending, depthWrite: false });

    // Sprites at one depth draw in creation order: corona, surface, then the glare over both.
    this.corona = this.add(additive(light), CORONA_REACH);
    // The alpha test keeps the corners of the disc out of the depth buffer.
    this.surface = this.add(new SpriteMaterial({ map: photosphere, alphaTest: 0.05 }), 1);
    this.churn = this.add(
      new SpriteMaterial({ map: photosphere, opacity: CHURN_OPACITY, depthWrite: false }),
      1,
    );
    this.glare = this.add(additive(bloom), GLARE_REACH.radii);
  }

  // `seconds` is the star's own age, which stands still while the story is paused.
  // `pixelRadius` is how large the star currently looks.
  update(seconds: number, pixelRadius: number): void {
    this.surface.material.rotation = seconds * SPIN.surface;
    this.churn.material.rotation = Math.PI + seconds * SPIN.churn;
    this.corona.material.rotation = seconds * SPIN.corona;
    const swell = 1 + BREATH.depth * Math.sin(seconds * BREATH.speed + this.index * 2);
    this.corona.scale.setScalar(STAR_RADIUS * 2 * CORONA_REACH * swell);

    const near = smoothstep(GLARE_FADE.from, GLARE_FADE.to, pixelRadius);
    this.glare.material.opacity = GLARE_OPACITY * this.luminance * (1 - near);
    this.glare.visible = near < 1;
    const reach = Math.max(GLARE_REACH.radii, GLARE_REACH.pixels / Math.max(pixelRadius, 0.001));
    this.glare.scale.setScalar(STAR_RADIUS * 2 * reach);
  }

  dispose(): void {
    for (const child of this.group.children) (child as Sprite).material.dispose();
    this.textures.forEach((texture) => texture.dispose());
  }

  private add(material: SpriteMaterial, reach: number): Sprite {
    const sprite = new Sprite(material);
    sprite.scale.setScalar(STAR_RADIUS * 2 * reach);
    this.group.add(sprite);
    return sprite;
  }
}
