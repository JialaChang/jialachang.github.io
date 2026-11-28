// A press that travels further than this is a drag of the camera, not a click.
const CLICK_SLOP_PX = 6;

// Tells clicks on stars apart from the drags and pinches that steer the camera.
export class StarPointer {
  private press: { id: number; x: number; y: number } | null = null;
  // Where the mouse rests, for the cursor; stars move under it without any event.
  private hover: { x: number; y: number } | null = null;
  private over: number | null = null;

  constructor(
    private readonly element: HTMLElement,
    private readonly starAt: (x: number, y: number) => number | null,
    // Null when the click landed on empty sky.
    private readonly onPick: (index: number | null) => void,
  ) {
    element.addEventListener('pointerdown', this.onDown);
    element.addEventListener('pointermove', this.onMove);
    element.addEventListener('pointerup', this.onUp);
    element.addEventListener('pointercancel', this.onCancel);
    element.addEventListener('pointerleave', this.onLeave);
  }

  // The body under the resting mouse.
  get hovered(): number | null {
    return this.over;
  }

  // Call once a frame.
  update(): void {
    const over = this.hover ? this.starAt(this.hover.x, this.hover.y) : null;
    if (over === this.over) return;
    this.over = over;
    this.element.style.cursor = over === null ? '' : 'pointer';
  }

  dispose(): void {
    this.element.removeEventListener('pointerdown', this.onDown);
    this.element.removeEventListener('pointermove', this.onMove);
    this.element.removeEventListener('pointerup', this.onUp);
    this.element.removeEventListener('pointercancel', this.onCancel);
    this.element.removeEventListener('pointerleave', this.onLeave);
  }

  private readonly onDown = (event: PointerEvent): void => {
    this.hover = null;
    // A second finger turns the gesture into a pinch.
    this.press =
      event.isPrimary && event.button === 0
        ? { id: event.pointerId, x: event.offsetX, y: event.offsetY }
        : null;
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (this.press?.id === event.pointerId && this.travel(event) > CLICK_SLOP_PX) {
      this.press = null;
    }
    const resting = event.pointerType === 'mouse' && event.buttons === 0;
    this.hover = resting ? { x: event.offsetX, y: event.offsetY } : null;
  };

  private readonly onUp = (event: PointerEvent): void => {
    if (this.press?.id !== event.pointerId) return;
    // Judged where the press began, since the star may have moved on by now.
    const index = this.starAt(this.press.x, this.press.y);
    this.press = null;
    this.onPick(index);
  };

  private readonly onCancel = (): void => {
    this.press = null;
  };

  private readonly onLeave = (): void => {
    this.hover = null;
  };

  private travel(event: PointerEvent): number {
    return this.press ? Math.hypot(event.offsetX - this.press.x, event.offsetY - this.press.y) : 0;
  }
}
