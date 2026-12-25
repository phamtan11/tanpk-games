/**
 * What the player's hands ask for: keys, a mouse that may be locked to the scene, and a finger
 * that drags. It only listens while the walk is on, and keys only count while the scene has the
 * focus. The touch stick is on the screen (ui/Stick.svelte) and comes in through `steer`.
 */

/** Read once a frame. */
export interface Asked {
  /** Ahead and to the right, from the camera: a direction, up to 1 long. */
  readonly right: number;
  readonly ahead: number;
  readonly hurry: boolean;
  /** How far the view should turn since the last frame, in radians. */
  readonly turn: number;
  readonly tilt: number;
  /** The camera should come round behind the Wanderer. */
  readonly behind: boolean;
  /** Whatever is at hand should be used. */
  readonly use: boolean;
}

export interface InputSettings {
  /** 1 is as it comes. */
  readonly sensitivity: number;
  readonly invertY: boolean;
}

export interface Input {
  read(delta: number): Asked;
  steer(right: number, ahead: number): void;
  applySettings(settings: InputSettings): void;
  /** Starts or stops listening. Stopping lets go of the mouse and of every key. */
  setActive(active: boolean): void;
  dispose(): void;
}

/** Radians for a pixel, by mouse and by finger. */
const MOUSE = 0.0023;
const FINGER = 0.0062;
/** Radians a second, on the arrow keys. */
const ARROWS = 1.9;
/** Looking up and down goes slower than turning. */
const TILT = 0.75;
/** Two fingers that come and go within this many milliseconds, and pixels, are a tap. */
const TAP = { time: 350, move: 24 };

/** By the key's place, not its letter: W A S D is Z Q S D on a French keyboard. */
const KEYS = {
  KeyW: 'ahead',
  KeyS: 'back',
  KeyA: 'left',
  KeyD: 'right',
  ArrowLeft: 'turnLeft',
  ArrowRight: 'turnRight',
  ArrowUp: 'up',
  ArrowDown: 'down',
  ShiftLeft: 'hurry',
  ShiftRight: 'hurry',
  KeyC: 'behind',
  KeyE: 'use',
  KeyM: 'menu',
  Enter: 'use',
} as const;
type Held = (typeof KEYS)[keyof typeof KEYS];

export function createInput(
  scene: HTMLElement,
  settings: InputSettings,
  onPause: () => void,
  onMenu: () => void,
): Input {
  const held = new Set<Held>();
  let now = settings;
  let active = false;
  let turn = 0;
  let tilt = 0;
  let behind = false;
  let use = false;
  const stick = { right: 0, ahead: 0 };
  /** The finger, or the pressed mouse, that's turning the view. */
  let drag: { id: number; x: number; y: number } | undefined;
  /** The fingers on the scene, and since when there have been two. */
  const fingers = new Map<number, { x: number; y: number }>();
  let tap: number | undefined;
  /** True while we ask the browser to let go: then it isn't the player who did. */
  let letting = false;

  const locked = () => document.pointerLockElement === scene;
  const letGo = () => {
    held.clear();
    drag = undefined;
    fingers.clear();
    tap = undefined;
    turn = tilt = 0;
    use = false;
    stick.right = stick.ahead = 0;
  };
  const look = (x: number, y: number, by: number) => {
    turn -= x * by * now.sensitivity;
    tilt += y * by * TILT * now.sensitivity * (now.invertY ? -1 : 1);
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.code === 'Escape') {
      // The menu that opens closes on Escape too, and must not take this press as its own.
      event.preventDefault();
      onPause();
      return;
    }
    // The browser's own shortcuts, such as Ctrl+D, stay its own.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const key = KEYS[event.code as keyof typeof KEYS];
    if (!key) return;
    event.preventDefault();
    if (key === 'behind') behind = true;
    else if (key === 'menu') {
      if (!event.repeat) onMenu();
    }
    // Held down, it's still one press.
    else if (key === 'use') use ||= !event.repeat;
    else held.add(key);
  };
  const onKeyUp = (event: KeyboardEvent) => {
    const key = KEYS[event.code as keyof typeof KEYS];
    if (key) held.delete(key);
  };
  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      fingers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      tap = fingers.size === 2 ? event.timeStamp : undefined;
    }
    if (drag || locked() || (event.pointerType === 'mouse' && event.button !== 0)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    // It may have been let go already, for example by a test.
    if (event.isTrusted) scene.setPointerCapture(event.pointerId);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (locked()) {
      // Some browsers now and then report a leap: nobody turns that far in one frame.
      if (Math.abs(event.movementX) + Math.abs(event.movementY) < 600) {
        look(event.movementX, event.movementY, MOUSE);
      }
      return;
    }
    const down = fingers.get(event.pointerId);
    if (down && Math.hypot(event.clientX - down.x, event.clientY - down.y) > TAP.move) {
      tap = undefined;
    }
    if (!drag || event.pointerId !== drag.id) return;
    look(
      event.clientX - drag.x,
      event.clientY - drag.y,
      event.pointerType === 'mouse' ? MOUSE * 1.6 : FINGER,
    );
    drag = { id: drag.id, x: event.clientX, y: event.clientY };
  };
  const onPointerUp = (event: PointerEvent) => {
    if (drag?.id === event.pointerId) drag = undefined;
    fingers.delete(event.pointerId);
    if (fingers.size > 0 || tap === undefined) return;
    if (event.type === 'pointerup' && event.timeStamp - tap < TAP.time) behind = true;
    tap = undefined;
  };
  const onClick = (event: MouseEvent) => {
    scene.focus({ preventScroll: true });
    if ((event as PointerEvent).pointerType !== 'mouse' || locked()) return;
    // The browser may refuse, right after Escape for example. Dragging works all the same.
    void Promise.resolve(scene.requestPointerLock?.()).catch(() => undefined);
  };
  const onLockChange = () => {
    if (locked()) {
      drag = undefined;
      return;
    }
    if (!letting && active) onPause();
    letting = false;
  };

  const on: [EventTarget, string, (event: never) => void][] = [
    [scene, 'keydown', onKeyDown],
    [scene, 'keyup', onKeyUp],
    [scene, 'blur', letGo],
    [scene, 'pointerdown', onPointerDown],
    [scene, 'pointermove', onPointerMove],
    [scene, 'pointerup', onPointerUp],
    [scene, 'pointercancel', onPointerUp],
    [scene, 'click', onClick],
    [document, 'pointerlockchange', onLockChange],
  ];

  const setActive = (next: boolean) => {
    if (next === active) return;
    active = next;
    for (const [target, name, listener] of on) {
      if (next) target.addEventListener(name, listener as EventListener);
      else target.removeEventListener(name, listener as EventListener);
    }
    letGo();
    if (!next && locked()) {
      letting = true;
      document.exitPointerLock();
      letting = false;
    }
  };

  return {
    read(delta) {
      const axis = (more: Held, less: Held) => (held.has(more) ? 1 : 0) - (held.has(less) ? 1 : 0);
      let right = axis('right', 'left') + stick.right;
      let ahead = axis('ahead', 'back') + stick.ahead;
      const size = Math.hypot(right, ahead);
      if (size > 1) [right, ahead] = [right / size, ahead / size];
      const arrows = ARROWS * delta * now.sensitivity;
      const asked = {
        right,
        ahead,
        // On touch, a stick pushed all the way hurries.
        hurry: held.has('hurry') || Math.hypot(stick.right, stick.ahead) > 0.96,
        turn: turn + axis('turnLeft', 'turnRight') * arrows,
        tilt: tilt + axis('up', 'down') * arrows * TILT * (now.invertY ? 1 : -1),
        behind,
        use,
      };
      turn = tilt = 0;
      behind = use = false;
      return asked;
    },
    steer(right, ahead) {
      stick.right = right;
      stick.ahead = ahead;
    },
    applySettings(next) {
      now = next;
    },
    setActive,
    dispose: () => setActive(false),
  };
}
