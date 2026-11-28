export interface KeyPress {
  code: string;
  repeat: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}

export interface KeyTarget {
  tagName: string;
  type?: string;
}

// Inputs that take no text, so the space bar is free to pause.
const POINTER_INPUTS = ['range', 'checkbox', 'radio', 'button'];
const CONTROLS = ['BUTTON', 'A', 'INPUT'];

// Whether a key press should pause or resume the story. `tabbing` says the viewer is moving
// through the controls by keyboard, where the space bar belongs to the focused one. A button
// that was merely clicked keeps the focus, and must not claim it.
export function isPauseKey(press: KeyPress, target: KeyTarget | null, tabbing: boolean): boolean {
  if (press.code !== 'Space' || press.repeat) return false;
  if (press.ctrlKey || press.metaKey || press.altKey) return false;
  if (!target) return true;
  const { tagName, type = '' } = target;
  if (tagName === 'TEXTAREA' || tagName === 'SELECT') return false;
  if (tagName === 'INPUT' && !POINTER_INPUTS.includes(type)) return false;
  return !(tabbing && CONTROLS.includes(tagName));
}
