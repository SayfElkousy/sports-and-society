import { useRef, useState } from 'react';

/** On-screen joystick and buttons for touch screens. */
export function TouchControls({ onMove, onButton, onInteract, near, label = 'Enter' }: { onMove: (x: number, y: number) => void; onButton: (b: 'boost' | 'brake', on: boolean) => void; onInteract: () => void; near: string | null; label?: string }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const id = useRef<number | null>(null);
  const move = (cx: number, cy: number) => {
    const r = base.current!.getBoundingClientRect();
    const R = r.width / 2;
    let x = (cx - (r.left + R)) / R;
    let y = (cy - (r.top + R)) / R;
    const l = Math.hypot(x, y);
    if (l > 1) {
      x /= l;
      y /= l;
    }
    setKnob({ x, y });
    onMove(Math.abs(x) < 0.12 ? 0 : x, Math.abs(y) < 0.12 ? 0 : y);
  };
  const end = () => {
    id.current = null;
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  };
  return (
    <div className="touch" aria-hidden="true">
      <div
        ref={base}
        className="touch__stick"
        onPointerDown={(e) => {
          id.current = e.pointerId;
          try {
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
          } catch {
            /* a pointer the browser no longer tracks: steering still follows the moves */
          }
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => id.current === e.pointerId && move(e.clientX, e.clientY)}
        onPointerUp={end}
        onPointerCancel={end}
      >
        <span className="touch__knob" style={{ transform: `translate(${knob.x * 36}px, ${knob.y * 36}px)` }} />
      </div>
      <div className="touch__btns">
        {near && (
          <button type="button" className="touch__btn touch__btn--go" onClick={onInteract}>
            {label}
          </button>
        )}
        <button type="button" className="touch__btn" onPointerDown={() => onButton('boost', true)} onPointerUp={() => onButton('boost', false)} onPointerLeave={() => onButton('boost', false)}>
          Boost
        </button>
        <button type="button" className="touch__btn" onPointerDown={() => onButton('brake', true)} onPointerUp={() => onButton('brake', false)} onPointerLeave={() => onButton('brake', false)}>
          Brake
        </button>
      </div>
    </div>
  );
}
