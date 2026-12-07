import type { PlaceId } from '../state/model';
import { nameOf, stopById, titleOf } from '../content/stops';

const two = (n: number) => String(n).padStart(2, '0');

/** Explore Mode's only controls: Presentation Mode, and a small menu for settings. */
export function Hud({ onPresent, onHelp, onMenu }: { onPresent: () => void; onHelp: () => void; onMenu: () => void }) {
  return (
    <header className="hud">
      <nav className="hud__btns" aria-label="City controls">
        <button type="button" className="hud__present" onClick={onPresent} title="View all exhibits in order">
          <strong>Presentation Mode</strong>
          <span>View all exhibits in order</span>
        </button>
        <button type="button" className="hud__menu hud__help" onClick={onHelp} aria-label="Controls (H)" title="Controls (H)">
          ?
        </button>
        <button type="button" className="hud__menu" onClick={onMenu} aria-label="Menu and settings (Esc)" title="Menu and settings (Esc)">
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 4 H14 M2 8 H14 M2 12 H14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        </button>
      </nav>
    </header>
  );
}

/** Beside an exhibit: its venue, its title, and one way in. */
export function Prompt({ id, onOpen }: { id: PlaceId; onOpen: () => void }) {
  return (
    <div className="prompt sketch-border" role="status">
      <span className="prompt__n">{two(stopById(id).n)}</span>
      <span className="prompt__t">
        <span className="prompt__venue">{nameOf(id)}</span>
        <strong>{titleOf(id)}</strong>
      </span>
      <button type="button" className="ui-btn ui-btn--primary" onClick={onOpen}>
        Enter exhibit <kbd>E</kbd>
      </button>
    </div>
  );
}

export function HoverLabel({ id, x, y }: { id: PlaceId; x: number; y: number }) {
  return (
    <div className="hoverlabel sketch-border" style={{ left: x, top: y }} aria-hidden="true">
      <span className="hoverlabel__n">
        Exhibit {two(stopById(id).n)} · {nameOf(id)}
      </span>
      <strong>{titleOf(id)}</strong>
    </div>
  );
}

/** The first moments of control: what the project is, how to move, how to go in, and the other way to see it.
 * It fades once the visitor starts driving. */
export function FirstTime({ show, onPresent, touch = false, count }: { show: boolean; onPresent: () => void; touch?: boolean; count: number }) {
  const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  return (
    <div className={`first ${show ? 'is-on' : ''}`} aria-hidden={!show}>
      <p className="first__h">Explore Sports City</p>
      <p className="first__lead">Drive through the city and discover how wealth and concentrated power shape modern sport.</p>
      <p>
        <b>Drive</b>
        {touch ? (
          <span>The joystick, bottom left</span>
        ) : (
          <span>
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> or arrow keys
          </span>
        )}
      </p>
      <p>
        <b>Interact</b>
        <span>{touch ? 'Tap Enter' : <><kbd>E</kbd> to enter</>} when you reach an exhibit (numbered signs)</span>
      </p>
      <p>
        <b>Or</b>
        <button type="button" className="first__btn" onClick={onPresent} tabIndex={show ? 0 : -1}>
          Presentation Mode
        </button>
        <span>View all {words[count] ?? count} exhibits in order.</span>
      </p>
      {!touch && (
        <p className="first__more">
          All controls: <kbd>H</kbd> or the <b className="first__q">?</b> button
        </p>
      )}
    </div>
  );
}
