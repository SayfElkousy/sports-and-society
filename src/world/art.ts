/**
 * Everything painted onto the city: shop signs, window displays, murals, plaques, museum totems,
 * street signs, rooftop signs and the social-block screens. Original artwork; no logos.
 */
import { CSS, SPORT } from './palette';
import { rng } from './rng';
import { paintWelcome } from './streetArt';
import { FONT, drawArrow, drawAthlete, drawBall, drawJersey, drawSneaker, drawTrophy, paper, sketchCircle, sketchLine, sketchRect, text, wrap } from './draw';
import type { Shop, ShopKind } from './layout';
import { ARTWORK_BY_ID, NAMES } from '../content/artworks';
import { LINES, type LineId } from '../content/syllabus';
import { fightBillboard } from './ufcArt';

type C = CanvasRenderingContext2D;
const INK = CSS.ink;

function icon(c: C, kind: ShopKind, x: number, y: number, s: number, ink: string, fill: string) {
  switch (kind) {
    case 'sneakers':
    case 'running':
      drawSneaker(c, x, y + s * 0.1, s * 1.1, fill, ink);
      break;
    case 'jerseys':
    case 'athletic':
      drawJersey(c, x, y, s * 0.8, fill, '10', ink, ink);
      break;
    case 'cafe':
    case 'deli':
      sketchCircle(c, x, y, s * 0.32, { color: ink, width: 3, fill });
      sketchLine(c, x + s * 0.32, y - s * 0.05, x + s * 0.48, y + s * 0.05, { color: ink, width: 3 });
      break;
    case 'bar':
    case 'memorabilia':
      drawTrophy(c, x, y, s * 0.8, fill, ink);
      break;
    case 'barber':
      for (let i = 0; i < 3; i++) sketchLine(c, x - s * 0.2, y - s * 0.4 + i * s * 0.3, x + s * 0.2, y - s * 0.25 + i * s * 0.3, { color: ink, width: 4 });
      sketchRect(c, x - s * 0.2, y - s * 0.45, s * 0.4, s * 0.9, { color: ink, width: 2 });
      break;
    case 'gym':
    case 'recovery':
      sketchLine(c, x - s * 0.45, y, x + s * 0.45, y, { color: ink, width: 5 });
      c.fillStyle = fill;
      c.fillRect(x - s * 0.45, y - s * 0.22, s * 0.14, s * 0.44);
      c.fillRect(x + s * 0.31, y - s * 0.22, s * 0.14, s * 0.44);
      break;
    case 'cards':
    case 'auction':
    case 'agency':
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(x + (i - 1) * s * 0.18, y);
        c.rotate((i - 1) * 0.25);
        c.fillStyle = i === 1 ? fill : CSS.offWhite;
        c.fillRect(-s * 0.18, -s * 0.26, s * 0.36, s * 0.52);
        sketchRect(c, -s * 0.18, -s * 0.26, s * 0.36, s * 0.52, { color: ink, width: 2 });
        c.restore();
      }
      break;
    case 'nutrition':
      sketchCircle(c, x, y, s * 0.3, { color: ink, width: 3, fill });
      sketchLine(c, x, y - s * 0.3, x + s * 0.12, y - s * 0.48, { color: ink, width: 3 });
      break;
    case 'records':
      sketchCircle(c, x, y, s * 0.36, { color: ink, width: 3, fill: CSS.charcoal });
      sketchCircle(c, x, y, s * 0.1, { color: ink, width: 2, fill });
      break;
    case 'boxing':
      for (const dx of [-0.2, 0.2]) {
        sketchCircle(c, x + dx * s, y, s * 0.2, { color: ink, width: 3, fill });
        c.fillStyle = fill;
        c.fillRect(x + dx * s - s * 0.12, y + s * 0.12, s * 0.24, s * 0.16);
      }
      break;
    case 'betting':
      text(c, '+150', x, y, FONT.display(s * 0.5), fill);
      break;
    case 'tech':
      sketchRect(c, x - s * 0.2, y - s * 0.25, s * 0.4, s * 0.5, { color: ink, width: 3 });
      sketchLine(c, x - s * 0.14, y, x - s * 0.04, y, { color: fill, width: 3 });
      sketchLine(c, x - s * 0.04, y, x, y - s * 0.12, { color: fill, width: 3 });
      sketchLine(c, x, y - s * 0.12, x + s * 0.06, y + s * 0.1, { color: fill, width: 3 });
      sketchLine(c, x + s * 0.06, y + s * 0.1, x + s * 0.14, y, { color: fill, width: 3 });
      break;
    case 'news':
      c.fillStyle = CSS.offWhite;
      c.fillRect(x - s * 0.3, y - s * 0.3, s * 0.6, s * 0.6);
      for (let i = 0; i < 4; i++) sketchLine(c, x - s * 0.22, y - s * 0.16 + i * s * 0.12, x + s * 0.22, y - s * 0.16 + i * s * 0.12, { color: ink, width: 2, passes: 1 });
      break;
    case 'pizza':
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(x - s * 0.3, y - s * 0.25);
      c.lineTo(x + s * 0.3, y - s * 0.25);
      c.lineTo(x, y + s * 0.35);
      c.closePath();
      c.fill();
      sketchCircle(c, x - s * 0.08, y - s * 0.08, s * 0.05, { color: ink, width: 2, fill: CSS.brick });
      break;
    default:
      drawBall(c, x, y, s * 0.32, 'basket', ink);
  }
}

/** A storefront sign: painted board, pictogram, condensed name. 384 × 80. */
export function paintSign(shop: Shop) {
  return (c: C, w: number, h: number) => {
    const exhibit = shop.kind === 'exhibit';
    const bg = shop.signColor;
    paper(c, w, h, bg, 0.06, shop.name.length);
    const light = bg === '#d9a441' ? INK : CSS.offWhite;
    sketchRect(c, 5, 5, w - 10, h - 10, { color: light, width: 2, wobble: 1 });
    if (exhibit) {
      text(c, 'EXHIBIT', 14, h * 0.32, FONT.mono(12), light, 'left');
      text(c, shop.name, w / 2 + 20, h * 0.58, FONT.display(34), light, 'center', w - 110);
    } else {
      icon(c, shop.kind, 40, h / 2, h * 0.62, light === INK ? INK : CSS.offWhite, light === INK ? CSS.offWhite : CSS.mustard);
      text(c, shop.name, w / 2 + 24, h / 2 + 1, FONT.display(40), light, 'center', w - 100);
    }
  };
}

/** What you see through a shop window. 256 × 160. */
export function paintDisplay(kind: NonNullable<Shop['window']>) {
  return (c: C, w: number, h: number) => {
    const r = rng(kind.length * 31);
    // warm interior light
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#f3dcae');
    g.addColorStop(1, '#c99a68');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const shelf = (y: number) => {
      c.fillStyle = '#8a6440';
      c.fillRect(8, y, w - 16, 5);
    };
    switch (kind) {
      case 'files': {
        // a case board: typed pages with black redaction bars, pinned and joined by red string
        c.fillStyle = '#8a6a48';
        c.fillRect(8, 8, w - 16, h - 30);
        const pages: [number, number, number][] = [];
        for (let i = 0; i < 5; i++) {
          const x = 18 + i * 46 + r.range(-4, 4);
          const y = 16 + (i % 2) * 34 + r.range(-3, 3);
          pages.push([x, y, r.range(-0.08, 0.08)]);
        }
        c.strokeStyle = '#b3261e';
        c.lineWidth = 1.5;
        c.beginPath();
        pages.forEach(([x, y], i) => (i ? c.lineTo(x + 18, y + 4) : c.moveTo(x + 18, y + 4)));
        c.stroke();
        for (const [x, y, rot] of pages) {
          c.save();
          c.translate(x + 18, y + 26);
          c.rotate(rot);
          c.fillStyle = '#f3eee2';
          c.fillRect(-18, -26, 36, 50);
          for (let l = 0; l < 7; l++) {
            const lw = r.range(14, 30);
            c.fillStyle = r.next() < 0.4 ? '#141414' : '#9a948a';
            c.fillRect(-14, -20 + l * 6, lw, r.next() < 0.4 ? 4 : 1.5);
          }
          c.fillStyle = '#b3261e';
          c.beginPath();
          c.arc(0, -24, 2.4, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        c.save();
        c.translate(w * 0.62, h - 46);
        c.rotate(-0.12);
        c.strokeStyle = '#b3261e';
        c.lineWidth = 2.5;
        c.strokeRect(-56, -14, 112, 26);
        text(c, 'CONFIDENTIAL', 0, 0, FONT.mono(15), '#b3261e');
        c.restore();
        shelf(h - 22);
        break;
      }
      case 'ratings': {
        c.fillStyle = '#25282a';
        c.fillRect(10, 10, w - 20, h - 40);
        text(c, '87', 54, 62, FONT.display(64), CSS.mustard);
        text(c, 'OVR', 54, 100, FONT.mono(14), CSS.offWhite);
        ['SPD', 'STR', 'STA', 'SHO', 'PAS'].forEach((k, i) => {
          text(c, k, 104, 28 + i * 17, FONT.mono(11), CSS.offWhite, 'left');
          c.fillStyle = '#4a4f52';
          c.fillRect(140, 23 + i * 17, 90, 8);
          c.fillStyle = i % 2 ? CSS.mustard : '#9db08c';
          c.fillRect(140, 23 + i * 17, 50 + r.next() * 40, 8);
        });
        shelf(h - 24);
        break;
      }
      case 'performance': {
        c.fillStyle = '#25282a';
        c.fillRect(10, 10, w - 20, h - 46);
        text(c, 'OUTPUT', 18, 22, FONT.mono(11), CSS.offWhite, 'left');
        c.strokeStyle = CSS.mustard;
        c.lineWidth = 3;
        c.beginPath();
        [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => c.lineTo(20 + i * 30, 40 + Math.sin(i * 0.9) * 12 + i * 5));
        c.stroke();
        c.strokeStyle = CSS.terracotta;
        c.beginPath();
        [0, 1, 2, 3, 4, 5, 6, 7].forEach((i) => c.lineTo(20 + i * 30, 100 - i * 9));
        c.stroke();
        shelf(h - 30);
        for (let i = 0; i < 4; i++) {
          c.fillStyle = CSS.charcoal;
          c.fillRect(30 + i * 56, h - 26, 30, 8);
          sketchCircle(c, 30 + i * 56, h - 22, 8, { color: INK, width: 2, fill: CSS.charcoal });
          sketchCircle(c, 60 + i * 56, h - 22, 8, { color: INK, width: 2, fill: CSS.charcoal });
        }
        break;
      }
      case 'prices': {
        shelf(70);
        shelf(h - 18);
        for (let i = 0; i < 4; i++) {
          drawSneaker(c, 38 + i * 58, 58, 44, r.pick(SPORT), INK);
          tag(c, 22 + i * 58, 82, `$${r.int(12, 48) * 10}`);
        }
        for (let i = 0; i < 3; i++) {
          drawJersey(c, 50 + i * 78, h - 46, 46, r.pick(SPORT), String(r.pick([7, 9, 10, 23, 11])), INK);
          tag(c, 72 + i * 78, h - 32, `${r.int(80, 340)}K`);
        }
        break;
      }
      case 'cards': {
        for (let row = 0; row < 2; row++)
          for (let i = 0; i < 6; i++) {
            const x = 14 + i * 39;
            const y = 14 + row * 70;
            c.fillStyle = row ? '#c7a06b' : '#e6c991';
            c.fillRect(x, y, 32, 46);
            sketchRect(c, x, y, 32, 46, { color: INK, width: 1.5 });
            text(c, String(r.int(74, 91)), x + 10, y + 12, FONT.display(14), INK);
            drawAthlete(c, x + 20, y + 44, 26, r.pick(['sprint', 'kick', 'shoot']), '#3b2a1c');
            tag(c, x, y + 50, `${r.int(9, 99)}`, 30);
          }
        break;
      }
      case 'jerseys': {
        sketchLine(c, 8, 22, w - 8, 22, { color: '#5b4a3a', width: 3 });
        for (let i = 0; i < 4; i++) drawJersey(c, 40 + i * 58, 72, 50, r.pick(SPORT), String(r.pick([4, 8, 10, 23, 99, 42])), INK);
        shelf(h - 26);
        for (let i = 0; i < 6; i++) drawBall(c, 26 + i * 40, h - 38, 11, i % 2 ? 'soccer' : 'basket', INK);
        break;
      }
      case 'sneakers': {
        shelf(52);
        shelf(104);
        shelf(h - 10);
        for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) drawSneaker(c, 38 + i * 58, 42 + row * 52, 42, r.pick(SPORT), INK);
        break;
      }
      case 'trophies': {
        shelf(78);
        shelf(h - 12);
        for (let i = 0; i < 4; i++) drawTrophy(c, 40 + i * 58, 52, 50, i % 2 ? '#d9a441' : '#c9cfd2', INK);
        for (let i = 0; i < 3; i++) pennant(c, 30 + i * 74, 96, r.pick(SPORT));
        break;
      }
      case 'social': {
        for (let i = 0; i < 3; i++) phone(c, 24 + i * 78, 16, 64, 120, i === 1 ? '84 ▼2' : i === 0 ? '84??' : 'vs 86');
        break;
      }
      case 'magazines': {
        for (let i = 0; i < 4; i++) {
          const x = 14 + i * 58;
          c.fillStyle = r.pick(['#f6f0e2', '#e9dcc0', '#d9e2e5']);
          c.fillRect(x, 20, 48, 66);
          sketchRect(c, x, 20, 48, 66, { color: INK, width: 1.5 });
          text(c, r.pick(['SPORT', 'COURT', 'PITCH', 'HOOPS']), x + 24, 30, FONT.display(14), CSS.brick);
          drawAthlete(c, x + 24, 84, 48, r.pick(['shoot', 'celebrate', 'kick', 'dribble']), INK);
        }
        // barber chair silhouette
        c.fillStyle = '#3b3b3b';
        c.fillRect(30, h - 52, 60, 34);
        c.fillRect(150, h - 52, 60, 34);
        break;
      }
      case 'odds': {
        c.fillStyle = '#14161c';
        c.fillRect(0, 0, w, h);
        for (let i = 0; i < 6; i++) {
          const x = 10 + (i % 3) * 80;
          const y = 10 + Math.floor(i / 3) * 70;
          c.fillStyle = '#1f2a44';
          c.fillRect(x, y, 72, 60);
          text(c, r.pick(['HOME', 'AWAY', 'DRAW', 'NEXT GOAL', 'CORNERS', 'CARDS']), x + 36, y + 12, FONT.mono(10), '#9fb2c8');
          text(c, r.pick(['+150', '2.40', '-110', '7/2', '+320', '1.85']), x + 36, y + 38, FONT.display(26), r.chance(0.5) ? '#5fe08a' : '#ffd060');
        }
        break;
      }
      case 'tech': {
        shelf(70);
        shelf(h - 14);
        for (let i = 0; i < 4; i++) {
          const x = 36 + i * 58;
          c.fillStyle = '#25282a';
          c.beginPath();
          c.roundRect(x - 16, 24, 32, 40, 8);
          c.fill();
          c.strokeStyle = i % 2 ? '#5fe08a' : '#ff6a4a';
          c.lineWidth = 2;
          c.beginPath();
          for (let k = 0; k < 6; k++) c.lineTo(x - 12 + k * 5, 44 + (k === 3 ? -10 : k === 4 ? 8 : 0));
          c.stroke();
        }
        c.fillStyle = '#e8e2d4';
        c.fillRect(20, 84, w - 40, h - 104);
        c.strokeStyle = CSS.brick;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(34, h - 30);
        c.bezierCurveTo(90, 90, 150, h - 20, w - 34, 96);
        c.stroke();
        text(c, '5.2 km · 168 bpm', w / 2, h - 26, FONT.mono(11), INK);
        break;
      }
      case 'boxing': {
        sketchLine(c, 8, 20, w - 8, 20, { color: '#5b4a3a', width: 3 });
        for (let i = 0; i < 4; i++) {
          const x = 36 + i * 58;
          sketchLine(c, x, 20, x, 44, { color: INK, width: 1.5, passes: 1 });
          sketchCircle(c, x - 8, 60, 14, { color: INK, width: 2, fill: i % 2 ? '#c8423a' : '#2f5d8a' });
          sketchCircle(c, x + 10, 64, 14, { color: INK, width: 2, fill: i % 2 ? '#c8423a' : '#2f5d8a' });
        }
        for (let k = 0; k < 3; k++) sketchLine(c, 8, 98 + k * 14, w - 8, 98 + k * 14, { color: k === 1 ? CSS.offWhite : '#c8423a', width: 4, passes: 1 });
        break;
      }
      case 'posters': {
        for (let i = 0; i < 5; i++) {
          const x = 10 + i * 48;
          c.fillStyle = i % 2 ? '#1f2a44' : '#c8423a';
          c.fillRect(x, 14, 42, 64);
          drawAthlete(c, x + 21, 74, 52, i % 2 ? 'dribble' : 'shoot', CSS.offWhite, { ball: 'basket' });
          c.fillStyle = i % 2 ? '#c8423a' : '#1f2a44';
          c.fillRect(x, 86, 42, 64);
          drawAthlete(c, x + 21, 146, 52, i % 2 ? 'shoot' : 'dribble', CSS.offWhite, { ball: 'basket' });
        }
        break;
      }
      default: {
        // café interior: tables, plants, pendant lamps
        for (let i = 0; i < 3; i++) {
          sketchLine(c, 40 + i * 80, 0, 40 + i * 80, 34, { color: INK, width: 1.5, passes: 1 });
          c.fillStyle = '#f7e3a6';
          c.beginPath();
          c.arc(40 + i * 80, 40, 10, Math.PI, 0);
          c.fill();
          c.fillStyle = '#6b4a32';
          c.fillRect(20 + i * 80, h - 50, 44, 6);
          c.fillRect(40 + i * 80, h - 44, 4, 30);
        }
        sketchCircle(c, 230, h - 70, 18, { color: INK, width: 2, fill: '#6f8b55' });
      }
    }
    // window reflections and glazing bars (the illustrated glass)
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.beginPath();
    c.moveTo(w * 0.55, 0);
    c.lineTo(w * 0.72, 0);
    c.lineTo(w * 0.38, h);
    c.lineTo(w * 0.21, h);
    c.fill();
    sketchLine(c, w / 2, 0, w / 2, h, { color: 'rgba(42,38,34,0.55)', width: 3, passes: 1 });
  };
}

function tag(c: C, x: number, y: number, s: string, w = 40) {
  c.fillStyle = CSS.offWhite;
  c.fillRect(x, y, w, 14);
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.strokeRect(x, y, w, 14);
  text(c, s, x + w / 2, y + 7.5, FONT.mono(10), CSS.brick, 'center', w - 4);
}

function pennant(c: C, x: number, y: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + 56, y + 12);
  c.lineTo(x, y + 24);
  c.closePath();
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();
}

function phone(c: C, x: number, y: number, w: number, h: number, big: string) {
  c.fillStyle = '#1f2326';
  c.fillRect(x, y, w, h);
  c.fillStyle = '#f6f0e2';
  c.fillRect(x + 4, y + 8, w - 8, h - 16);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = '#c9c2b4';
    c.beginPath();
    c.arc(x + 12, y + 20 + i * 34, 5, 0, Math.PI * 2);
    c.fill();
    c.fillRect(x + 20, y + 16 + i * 34, w - 30, 4);
    c.fillRect(x + 20, y + 24 + i * 34, w - 40, 3);
  }
  text(c, big, x + w / 2, y + h - 22, FONT.display(18), CSS.brick);
}

/* ---------------- murals ---------------- */

export function paintMural(key: string) {
  return (c: C, w: number, h: number) => {
    const r = rng(key.length * 97);
    switch (key) {
      case 'orientation':
        paintWelcome(c, w, h);
        break;
      case 'athletes': {
        paper(c, w, h, CSS.mustard, 0.06, 5);
        const poses = ['sprint', 'shoot', 'celebrate', 'kick', 'dribble'] as const;
        poses.forEach((p, i) => drawAthlete(c, 90 + i * ((w - 180) / 4), h - 30, h * 0.66, p, i % 2 ? CSS.forest : CSS.brick, { outline: CSS.offWhite }));
        text(c, 'NEIGHBORHOOD LEAGUE', w / 2, 44, FONT.display(54), INK);
        break;
      }
      case 'jerseys': {
        paper(c, w, h, '#e9dcc0', 0.05, 11);
        const nums = ['6', '10', '23', '99', '42', '24', '7', '9'];
        nums.forEach((n, i) => drawJersey(c, 70 + (i % 4) * ((w - 140) / 3), 110 + Math.floor(i / 4) * 180, 110, SPORT[i % SPORT.length], n, INK));
        break;
      }
      case 'tactics': {
        paper(c, w, h, CSS.forest, 0.05, 13);
        sketchRect(c, 30, 30, w - 60, h - 60, { color: CSS.offWhite, width: 4 });
        sketchLine(c, w / 2, 30, w / 2, h - 30, { color: CSS.offWhite, width: 3 });
        for (let i = 0; i < 6; i++) sketchCircle(c, r.range(80, w - 80), r.range(70, h - 70), 14, { color: CSS.offWhite, width: 3, fill: i % 2 ? CSS.mustard : CSS.offWhite });
        drawArrow(c, 120, h - 80, w - 160, 120, CSS.mustard, 5);
        text(c, 'OFF THE BALL', w / 2, h - 24, FONT.display(36), CSS.offWhite);
        break;
      }
      case 'wall-of-names': {
        paper(c, w, h, '#2f3a33', 0.05, 37);
        sketchRect(c, 8, 8, w - 16, h - 16, { color: '#c9b98f', width: 3 });
        text(c, 'WALL OF NAMES', w / 2, h * 0.14, FONT.display(h * 0.15), '#e9d9a8');
        const cols = 6;
        const rows = Math.ceil(NAMES.length / cols);
        NAMES.forEach((n, i) => text(c, n.toUpperCase(), 20 + ((w - 40) / cols) * ((i % cols) + 0.5), h * 0.34 + Math.floor(i / cols) * ((h * 0.62) / rows), FONT.display(h * 0.072), '#efe6cf', 'center', (w - 40) / cols - 16));
        break;
      }
      default: {
        paper(c, w, h, CSS.terracotta, 0.05, 17);
        drawAthlete(c, w / 2, h - 20, h * 0.8, 'celebrate', CSS.offWhite);
      }
    }
  };
}

/* ---------------- New York street graphics ---------------- */

/** A faded painted advertisement on a brick party wall. 512 × 216. */
export function paintGhost(key: string) {
  const T: Record<string, [string, string, string]> = {
    'ghost-sporting': ['SPORTING GOODS', 'BATS · GLOVES · BALLS · SKATES', 'EST. 1921'],
    'ghost-boxing': ['BOXING GYM', 'SECOND FLOOR · ALL WELCOME', 'OPEN 6 AM'],
    'ghost-bats': ['BASEBALL BATS', 'TURNED TO ORDER', 'WHOLESALE · RETAIL'],
    'ghost-sneaker': ['CANVAS SNEAKERS', 'FOR THE COURT & THE STREET', '2 PAIRS $1'],
    'ghost-soda': ['ICE COLD SODA', 'AT THE GAME OR AT HOME', '5¢'],
    'ghost-hotel': ['HOTEL', 'ROOMS BY THE WEEK', 'NEAR THE STADIUM'],
  };
  const [a, b, d] = T[key] ?? T['ghost-sporting'];
  return (c: C, w: number, h: number) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = 'rgba(214,201,176,0.55)';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 0.72;
    text(c, a, w / 2, h * 0.3, FONT.display(h * 0.32), 'rgba(246,240,226,0.95)', 'center', w - 20);
    c.fillStyle = 'rgba(120,52,40,0.55)';
    c.fillRect(16, h * 0.52, w - 32, h * 0.2);
    text(c, b, w / 2, h * 0.62, FONT.display(h * 0.15), 'rgba(246,240,226,0.95)', 'center', w - 40);
    text(c, d, w / 2, h * 0.86, FONT.display(h * 0.14), 'rgba(42,38,34,0.7)');
    c.globalAlpha = 1;
    // weathering: brick showing through the paint
    const r = rng(key.length * 13);
    for (let i = 0; i < 160; i++) {
      c.fillStyle = `rgba(150,80,60,${0.15 + r.next() * 0.3})`;
      c.fillRect(r.next() * w, r.next() * h, r.range(4, 22), r.range(2, 6));
    }
  };
}

/** A graffiti tag (illegible on purpose) or a stencilled notice. */
export function paintTag(label: string) {
  return (c: C, w: number, h: number) => {
    c.clearRect(0, 0, w, h);
    const r = rng(label.length * 7 + w);
    if (label) {
      c.fillStyle = 'rgba(245,240,228,0.9)';
      c.fillRect(0, 0, w, h);
      text(c, label, w / 2, h / 2 + 2, FONT.display(h * 0.55), '#2a2622');
      return;
    }
    c.fillStyle = 'rgba(0,0,0,0)';
    c.fillRect(0, 0, w, h);
    const col = r.pick(['#c8423a', '#2f5d8a', '#e0a92e', '#2a2622', '#6a3d7a', '#3f8f7a']);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [lw, cc] of [[14, '#2a2622'], [8, col]] as const) {
      c.strokeStyle = cc;
      c.lineWidth = lw;
      c.beginPath();
      let x = 20;
      c.moveTo(x, h * 0.6);
      const rr = rng(label.length * 7 + w);
      for (let i = 0; i < 9; i++) {
        x += rr.range(14, 26);
        c.quadraticCurveTo(x - 8, rr.range(h * 0.1, h * 0.9), x, rr.range(h * 0.25, h * 0.75));
      }
      c.stroke();
    }
  };
}

/** A projecting blade sign: the shop name stacked vertically. 96 × 256. */
export function paintBlade(shop: Shop) {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, shop.signColor, 0.06, shop.name.length + 3);
    sketchRect(c, 4, 4, w - 8, h - 8, { color: CSS.offWhite, width: 2 });
    const word = shop.name.split(' ')[0].slice(0, 7);
    const letters = word.split('');
    const step = Math.min(30, (h - 70) / letters.length);
    letters.forEach((l, i) => text(c, l, w / 2, 26 + i * step, FONT.display(step * 0.95), CSS.offWhite));
    icon(c, shop.kind, w / 2, h - 30, 40, CSS.offWhite, CSS.mustard);
  };
}

/** A subway entrance sign: station name and the coloured line bullets. 384 × 96. */
export function paintSubway(name: string, lines: LineId[]) {
  return (c: C, w: number, h: number) => {
    c.fillStyle = '#1b1b1b';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#f2f0ea';
    c.fillRect(0, 6, w, 2);
    text(c, name, 16, h / 2 + 4, FONT.sans(30, 700), '#f2f0ea', 'left', w - 30 - lines.length * 40);
    lines.forEach((id, i) => {
      const L = LINES.find((x) => x.id === id)!;
      const x = w - 26 - i * 40;
      c.fillStyle = L.color;
      c.beginPath();
      c.arc(x, h / 2 + 2, 16, 0, Math.PI * 2);
      c.fill();
      text(c, L.name[0], x, h / 2 + 3, FONT.sans(20, 800), '#ffffff');
    });
  };
}

/** A street poster: celebrity repeats, syllabus films and course slogans. 160 × 240. */
export function paintPoster(key: string) {
  return (c: C, w: number, h: number) => {
    const r = rng(key.length * 41 + key.charCodeAt(key.length - 1));
    if (key.startsWith('celebrity')) {
      const v = Number(key.split('-')[1] ?? 0);
      const bg = ['#c8423a', '#1f2a44', '#2f6d4a', '#e0a92e'][v];
      paper(c, w, h, bg, 0.05, v + 3);
      if (v === 0) {
        // crossover motion lines
        for (let i = 0; i < 5; i++) sketchLine(c, 20 + i * 8, 80 + i * 6, 120 - i * 6, 150 - i * 4, { color: 'rgba(246,240,226,0.6)', width: 3, passes: 1 });
        drawAthlete(c, w / 2, h - 40, 140, 'dribble', CSS.offWhite, { ball: 'basket' });
        text(c, 'ONE CLIP', w / 2, 30, FONT.display(34), CSS.offWhite);
        text(c, 'PLAYED FOREVER', w / 2, h - 18, FONT.display(18), '#e8d27a');
      } else if (v === 1) {
        c.strokeStyle = CSS.offWhite;
        c.lineWidth = 4;
        c.beginPath();
        c.arc(w / 2, h + 20, 110, Math.PI, 0);
        c.stroke();
        for (let i = 0; i < 6; i++) {
          const x = r.range(20, w - 40);
          const y = r.range(40, 150);
          c.fillStyle = CSS.offWhite;
          c.beginPath();
          c.roundRect(x, y, 44, 20, 6);
          c.fill();
          text(c, '…', x + 22, y + 9, FONT.display(16), INK);
        }
        text(c, 'THE LONG THREE', w / 2, 26, FONT.display(28), '#e8d27a');
      } else if (v === 2) {
        sketchRect(c, 14, 40, w - 28, 120, { color: CSS.offWhite, width: 4 });
        sketchLine(c, 60, 140, 60, 70, { color: CSS.offWhite, width: 3 });
        c.fillStyle = '#c8423a';
        c.beginPath();
        c.moveTo(60, 70);
        c.lineTo(92, 80);
        c.lineTo(60, 90);
        c.fill();
        c.strokeStyle = '#e8d27a';
        c.setLineDash([6, 6]);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(30, 150);
        c.quadraticCurveTo(80, 30, 130, 140);
        c.stroke();
        c.setLineDash([]);
        text(c, 'PRIME TIME', w / 2, 24, FONT.display(30), CSS.offWhite);
        text(c, 'SINCE AGE TWO', w / 2, h - 30, FONT.display(20), '#e8d27a');
      } else {
        drawSneaker(c, w / 2, h / 2, 110, '#f6f0e2', INK);
        text(c, 'BE THE NAME', w / 2, 30, FONT.display(30), INK);
        
      }
      return;
    }
    if (key === 'garden-38') {
      paper(c, w, h, '#1f2a44', 0.05, 38);
      text(c, '38', w / 2, 90, FONT.display(110), '#e0a92e');
      drawBall(c, w / 2, 150, 22, 'basket', INK);
      text(c, 'AT THE GARDEN', w / 2, 194, FONT.display(24), CSS.offWhite);
      text(c, 'February 2012', w / 2, 220, FONT.serif(13, true), '#d9cfb4');
      return;
    }
    const slogans: Record<string, [string, string]> = {
      'slogan-play': ['WHO GETS', 'TO PLAY?'],
      'slogan-space': ['WHO WAS THIS', 'SPACE BUILT FOR?'],
      'slogan-represent': ['WHO DOES THE', 'ATHLETE REPRESENT?'],
      'slogan-fandom': ['WHEN DOES FANDOM', 'BECOME A MARKET?'],
      'slogan-normal': ['WHO DEFINES A', '“NORMAL” BODY?'],
    };
    const [a, b] = slogans[key] ?? ['SPORTS', 'CITY'];
    paper(c, w, h, r.pick(['#f1e6cf', '#e0a92e', '#9fc2d8']), 0.05, key.length);
    text(c, a, w / 2, h * 0.3, FONT.display(30), INK, 'center', w - 16);
    text(c, b, w / 2, h * 0.48, FONT.display(30), '#c8423a', 'center', w - 16);
    drawAthlete(c, w / 2, h - 18, 80, r.pick(['sprint', 'shoot', 'kick', 'celebrate']), INK);
  };
}

/** A small nameplate for an artwork: its title and the athlete, nothing else. 384 × 224. */
export function paintPlaque(id: string) {
  return (c: C, w: number, h: number) => {
    const a = ARTWORK_BY_ID[id];
    paper(c, w, h, '#2f3a33', 0.06, id.length);
    sketchRect(c, 6, 6, w - 12, h - 12, { color: '#c9b98f', width: 2 });
    wrap(c, (a?.artworkTitle ?? '').toUpperCase(), FONT.display(44), w - 40)
      .slice(0, 2)
      .forEach((l, i) => text(c, l, w / 2, 74 + i * 44, FONT.display(44), '#e9d9a8'));
    if (a?.athleteName) text(c, a.athleteName, w / 2, h - 44, FONT.sans(22, 600), '#efe6cf', 'center', w - 30);
  };
}

/* ---------------- museum totems, plaques, street and rooftop signs ---------------- */

export function paintTotem(n: string, title: string) {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, CSS.paper, 0.05, Number(n) * 7);
    c.fillStyle = CSS.forest;
    c.fillRect(0, 0, w, 10);
    text(c, 'EXHIBIT', w / 2, 34, FONT.mono(16), CSS.inkSoft);
    text(c, n.padStart(2, '0'), w / 2, 92, FONT.display(84), CSS.forest);
    // fit the title in at most three lines above the arrow
    let px = 26;
    let lines = wrap(c, title.toUpperCase(), FONT.display(px), w - 24);
    while ((lines.length > 3 || 138 + lines.length * px > h - 40) && px > 14) {
      px -= 2;
      lines = wrap(c, title.toUpperCase(), FONT.display(px), w - 22);
    }
    lines.forEach((l, i) => text(c, l, w / 2, 140 + px / 2 + i * px, FONT.display(px), INK));
    drawArrow(c, w / 2 - 30, h - 26, w / 2 + 30, h - 26, CSS.brick, 3);
  };
}

export function paintStreetSign(name: string) {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, CSS.forest, 0.05, name.length);
    sketchRect(c, 3, 3, w - 6, h - 6, { color: CSS.offWhite, width: 1.5, wobble: 0.6 });
    text(c, name, w / 2, h / 2 + 1, FONT.display(30), CSS.offWhite, 'center', w - 16);
  };
}

export function paintRooftopSign(label: string) {
  return (c: C, w: number, h: number) => {
    c.clearRect(0, 0, w, h);
    paper(c, w, h, CSS.offWhite, 0.04, label.length);
    sketchRect(c, 4, 4, w - 8, h - 8, { color: INK, width: 3 });
    text(c, label, w / 2, h / 2 + 2, FONT.display(h * 0.62), label.startsWith('OVR') ? CSS.brick : CSS.forest, 'center', w - 24);
  };
}

export function paintLabel(label: string, bg = CSS.mustard) {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, bg, 0.05, label.length);
    text(c, label, w / 2, h / 2 + 1, FONT.display(h * 0.6), INK, 'center', w - 12);
  };
}

export function paintBillboard(kind: string) {
  return (c: C, w: number, h: number) => {
    if (kind === 'fight') fightBillboard(c, w, h);
    else if (kind === 'ratings') {
      paper(c, w, h, '#25282a', 0.04, 3);
      text(c, 'THIS SEASON’S RATINGS ARE IN', w / 2, 40, FONT.display(40), CSS.offWhite);
      for (let i = 0; i < 4; i++) {
        const x = 60 + i * ((w - 120) / 3);
        c.fillStyle = i % 2 ? '#c7a06b' : '#e6c991';
        c.fillRect(x - 46, 70, 92, 130);
        text(c, String(91 - i * 3), x - 18, 96, FONT.display(34), INK);
        drawAthlete(c, x + 10, 196, 100, (['sprint', 'shoot', 'kick', 'dribble'] as const)[i], '#3b2a1c');
      }
    } else if (kind === 'frame') {
      paper(c, w, h, CSS.offWhite, 0.04, 5);
    } else if (kind === 'tracked') {
      paper(c, w, h, '#14161c', 0.03, 9);
      text(c, 'FASTER.', 30, 50, FONT.display(50), CSS.offWhite, 'left');
      text(c, 'STRONGER.', 30, 104, FONT.display(50), CSS.offWhite, 'left');
      text(c, 'TRACKED.', 30, 160, FONT.display(56), '#5fe08a', 'left');
      // the watch, the route, the heartbeat
      c.fillStyle = '#25282a';
      c.beginPath();
      c.roundRect(w - 170, 40, 120, 150, 26);
      c.fill();
      c.strokeStyle = '#5fe08a';
      c.lineWidth = 4;
      c.beginPath();
      [0, 1, 2, 3, 4, 5, 6, 7, 8].forEach((i) => c.lineTo(w - 158 + i * 12, 116 + (i === 4 ? -36 : i === 5 ? 26 : i === 3 ? 8 : 0)));
      c.stroke();
      text(c, '168', w - 110, 80, FONT.display(30), CSS.offWhite);
      c.strokeStyle = '#e07a5e';
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(30, h - 40);
      c.bezierCurveTo(140, h - 90, 220, h - 10, 330, h - 60);
      c.stroke();
      c.setLineDash([]);
    } else if (kind === 'celebrity') {
      paper(c, w, h, '#c8423a', 0.04, 11);
      drawAthlete(c, w * 0.72, h - 6, h * 1.05, 'shoot', INK, { outline: CSS.offWhite, ball: 'basket' });
      text(c, 'LARGER', 30, 70, FONT.display(70), CSS.offWhite, 'left');
      text(c, 'THAN LIFE', 30, 140, FONT.display(70), CSS.offWhite, 'left');
      text(c, 'the athlete is smaller than the ad', 30, h - 24, FONT.serif(18, true), '#f6e3c8', 'left');
    } else if (kind === 'nil') {
      paper(c, w, h, '#f1e6cf', 0.04, 13);
      text(c, 'YOUR NAME.', 30, 56, FONT.display(46), INK, 'left');
      text(c, 'YOUR IMAGE.', 30, 106, FONT.display(46), INK, 'left');
      text(c, 'YOUR LIKENESS.', 30, 156, FONT.display(46), '#c8423a', 'left');
      drawJersey(c, w - 110, 120, 110, '#2f5d8a', '0', INK);
      tag(c, w - 100, 170, '$686 avg', 74);
    } else {
      paper(c, w, h, CSS.cream, 0.04, 7);
      text(c, kind, w / 2, h / 2, FONT.display(48), INK);
    }
  };
}

/** Score sign for the avenue's half court. */
export function paintCourtBoard() {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, '#25282a', 0.04, 4);
    text(c, 'LAST GAME', w / 2, 24, FONT.mono(16), CSS.offWhite);
    text(c, '21 – 19', w / 2, 70, FONT.display(60), CSS.mustard);
    text(c, 'FG 41% · 3PT 6/19', w / 2, 112, FONT.mono(15), CSS.offWhite);
  };
}

/* ---------------- Humanity Park: the statue's cover lines and the words beneath ---------------- */

/** One cover line per case file (exhibits 01–06, in order). Finishing a file takes its line off the statue. */
export const PARK_OVERLAYS = ['PERFORMANCE', 'CONTENT', 'REVENUE', 'GAMES', 'ADVERTISING', 'RATING'];
/** What ended each silence, carved below the statue and shown once every cover line is gone. */
export const PARK_WORDS = ['NAME', 'BODY', 'REST', 'FAMILY', 'FRIENDS', 'HOME', 'PLAY'];

export function paintOverlay(label: string) {
  return (c: C, w: number, h: number) => {
    c.fillStyle = '#25282a';
    c.fillRect(0, 0, w, h);
    text(c, label, w / 2, h / 2 + 2, FONT.mono(h * 0.42), '#e8d27a', 'center', w - 12);
  };
}

export function paintWord(word: string) {
  return (c: C, w: number, h: number) => {
    paper(c, w, h, '#e7dfcf', 0.06, word.length);
    text(c, word, w / 2, h / 2 + 2, FONT.serif(h * 0.42, true), '#3a3129', 'center', w - 16);
  };
}

/* ---------------- social-block screens (redrawn live) ---------------- */

export type ScreenContent = 'game' | 'screenshot' | 'feed' | 'compare' | 'spread' | 'verdict';

export function paintScreen(content: ScreenContent, on: boolean, seed = 1) {
  return (c: C, w: number, h: number) => {
    const r = rng(seed);
    c.fillStyle = on ? '#f4efe4' : '#2a2c2d';
    c.fillRect(0, 0, w, h);
    if (!on) {
      c.fillStyle = 'rgba(255,255,255,0.06)';
      c.fillRect(w * 0.1, 0, w * 0.15, h);
      return;
    }
    const tagIll = () => text(c, 'ILLUSTRATIVE', w - 10, 14, FONT.mono(11), '#8a8174', 'right');
    switch (content) {
      case 'game': {
        c.fillStyle = '#25282a';
        c.fillRect(0, 0, w, h);
        text(c, 'RATINGS UPDATE', 16, 22, FONT.mono(14), CSS.offWhite, 'left');
        c.fillStyle = '#e6c991';
        c.fillRect(w / 2 - 60, 40, 120, h - 60);
        text(c, '84', w / 2 - 22, 76, FONT.display(54), INK);
        text(c, '▼2', w / 2 + 34, 70, FONT.display(30), CSS.brick);
        drawAthlete(c, w / 2 + 10, h - 24, (h - 70) * 0.9, 'sprint', '#3b2a1c');
        text(c, 'PLAYER 22 · FWD', w / 2, h - 12, FONT.mono(12), CSS.offWhite);
        break;
      }
      case 'screenshot': {
        phone(c, w / 2 - 50, 8, 100, h - 16, '84 ▼2');
        text(c, 'SCREENSHOT', 16, 20, FONT.mono(12), INK, 'left');
        tagIll();
        break;
      }
      case 'feed':
      case 'compare':
      case 'verdict': {
        const posts =
          content === 'feed'
            ? ['84?? down two. wild.', 'the ratings team hates him', 'screenshot this']
            : content === 'compare'
              ? ['22: 84. 31: 86. not close.', 'never was elite tbh', '84 vs 86 says it all']
              : ['84 and falling. washed.', 'no hunger, no effort', 'just collecting wages'];
        posts.forEach((p, i) => {
          const y = 22 + i * ((h - 30) / 3);
          c.fillStyle = '#c9c2b4';
          c.beginPath();
          c.arc(20, y + 8, 9, 0, Math.PI * 2);
          c.fill();
          text(c, `Account ${String.fromCharCode(65 + ((seed + i) % 6))}`, 36, y + 2, FONT.sans(12, 700), INK, 'left');
          text(c, p, 36, y + 20, FONT.sans(15, 500), content === 'verdict' ? CSS.brick : INK, 'left', w - 50);
        });
        if (content === 'compare') {
          text(c, '84', w - 70, h / 2, FONT.display(44), CSS.brick);
          text(c, 'vs 86', w - 30, h / 2 + 16, FONT.display(20), INK);
        }
        tagIll();
        break;
      }
      case 'spread': {
        c.fillStyle = r.chance(0.5) ? '#25282a' : CSS.brick;
        c.fillRect(0, 0, w, h);
        text(c, '84', w / 2, h / 2 - 4, FONT.display(h * 0.62), CSS.offWhite);
        text(c, r.pick(['TRENDING', 'RATED', 'RANKED', 'COMPARED']), w / 2, h - 18, FONT.mono(14), '#e8d27a');
        break;
      }
    }
  };
}
