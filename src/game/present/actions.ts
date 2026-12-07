/** What the city does during a presentation step. Each action returns how to undo it. */
import type { World } from '../../world/World';
import type { CityAction } from '../../content/presentation';
import { EVENTS } from '../../world/installations';

export function runAction(world: World, a: CityAction | undefined, reduce: boolean): () => void {
  const timers: number[] = [];
  const later = (ms: number, f: () => void) => timers.push(window.setTimeout(f, reduce ? Math.min(ms, 300) : ms));
  const stop = () => timers.forEach((t) => window.clearTimeout(t));
  switch (a) {
    case 'cage-system':
      later(500, () => world.ufc.system(true));
      return () => (stop(), world.ufc.system(false));
    case 'fight-money': {
      // the money's route on the screen over the cage, one step at a time, then held
      let n = 0;
      world.ufc.money(0);
      const next = () => {
        n += 1;
        world.ufc.money(n);
        if (n < 5) later(1700, next);
      };
      later(1400, next);
      return () => (stop(), world.ufc.money(null));
    }
    case 'fight-cards':
      for (let i = 0; i < 6; i++) later(900 + i * 450, () => world.ufc.flip(i, true));
      return () => (stop(), world.ufc.flip(-1, false));
    case 'office':
      world.ufc.office(true);
      return () => world.ufc.office(false);
    case 'field-cycle': {
      // football, a concert, another event, the World Cup, and football again
      let i = 0;
      const step = () => {
        i = (i + 1) % EVENTS.length;
        world.works.field.setEvent(EVENTS[i].id);
        later(i === EVENTS.length - 1 ? 3600 : 3000, step);
      };
      world.works.field.setEvent(EVENTS[0].id);
      later(2400, step);
      return () => (stop(), world.works.field.setEvent('game'));
    }
    case 'poster-cover':
      // the poster as it was printed, then as it hangs now
      world.power.tour.show('printed');
      later(2600, () => world.power.tour.show('covered'));
      return () => (stop(), world.power.tour.show('covered'));
    case 'green-putts': {
      const g = world.power.green;
      g.reset();
      let dead = false;
      const next = () => {
        const i = g.target();
        if (dead || i < 0) return;
        g.putt(g.need(i).at, () => later(350, next));
      };
      later(900, next);
      return () => {
        dead = true;
        stop();
      };
    }
    case 'screens-spread': {
      // the block's screens fill up, one layer after another, and go back to how the visitor left them
      const was = world.socialAt;
      for (let n = 1; n <= 6; n++) later(400 + n * 550, () => world.spreadTo(n));
      return () => (stop(), world.spreadTo(was));
    }
    case 'screens-full': {
      const was = world.socialAt;
      world.spreadTo(6);
      return () => world.spreadTo(was);
    }
    case 'cards-shown':
      world.ufc.flip(-1, true);
      return () => world.ufc.flip(-1, false);
    case 'green-all':
      world.power.green.sinkAll();
      return () => world.power.green.reset();
    default:
      return () => undefined;
  }
}

/** Put every installation back the way the city shows it to someone driving past. */
export function resetCity(world: World) {
  world.ufc.reset();
  world.works.field.setEvent('game');
  world.power.tour.show('covered');
  world.power.green.reset();
}
