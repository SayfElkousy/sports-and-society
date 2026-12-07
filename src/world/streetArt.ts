/**
 * STREET GRAPHICS — posters, banners, tickers and small painted things: the layer you read at driving
 * distance, and the layer you only notice the second time. All original; no museum labels.
 */
import { rng } from './rng';
import { FONT, text as rawText } from './draw';
import { athlete, ball } from './figures';
import { INKS as K, block, burst, crowd, halftone } from './murals';

type C = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
/** poster text never runs off a 200-wide sheet unless a width is given */
const text = (c: C, s: string, x: number, y: number, font: string, col: string, al: CanvasTextAlign = 'center', maxW = 186) => rawText(c, s, x, y, font, col, al, maxW);

const bg = (c: C, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(0, 0, w, h);
};

/** 2:3 posters, drawn at 200 × 300. */
export const POSTERS: Record<string, (c: C, w: number, h: number) => void> = {
  boxing(c, w, h) {
    bg(c, w, h, K.cream);
    text(c, 'SATURDAY NIGHT', w / 2, 24, FONT.display(26), K.red);
    athlete(c, w * 0.3, h * 0.74, h * 0.56, 'guard', { skin: '#7a4b32', top: '#7a4b32', shorts: K.red, glove: K.red, hairStyle: 'fade' });
    athlete(c, w * 0.7, h * 0.74, h * 0.56, 'guard', { skin: '#c08c63', top: '#c08c63', shorts: K.duke, glove: K.duke, hairStyle: 'short' }, { flip: true });
    block(c, 'TEN ROUNDS', w / 2, h * 0.83, 44, K.ink, K.sun, 2, 'center', w - 20);
    text(c, 'ST. MARK’S HALL · DOORS AT 7', w / 2, h * 0.93, FONT.mono(11), K.ink);
  },
  streetball(c, w, h) {
    bg(c, w, h, K.orange);
    burst(c, w / 2, h * 0.5, h, 20, '#f08a3c');
    const j = athlete(c, w * 0.46, h * 0.8, h * 0.6, 'layup', { flat: K.night });
    ball(c, j.wrN[0], j.wrN[1] - 10, 13);
    block(c, '5 ON 5', w / 2, 34, 54, K.cream, K.wine, 3);
    text(c, 'SUNDAYS · WINNERS STAY', w / 2, h * 0.88, FONT.display(20), K.night);
    text(c, 'no refs, no whistles', w / 2, h * 0.95, FONT.serif(15, true), K.night);
  },
  final(c, w, h) {
    bg(c, w, h, K.green);
    for (let i = 0; i < 6; i++) bgStripe(c, w, h, i);
    ball(c, w / 2, h * 0.44, w * 0.26, 'soccer');
    block(c, 'THE FINAL', w / 2, 36, 48, K.cream, '#0c3a22', 3);
    text(c, 'every screen · every language', w / 2, h * 0.76, FONT.serif(17, true), K.cream);
    text(c, 'CHILO’S, 3 PM', w / 2, h * 0.87, FONT.display(34), K.sun);
  },
  hockey(c, w, h) {
    bg(c, w, h, K.ice);
    athlete(c, w * 0.5, h * 0.72, h * 0.52, 'skate', { skin: '#5b3a29', top: K.sun, shorts: K.ink, sleeve: 1, leg: 1, hairStyle: 'helmet', hair: K.ink, num: '22' });
    c.strokeStyle = K.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(w * 0.62, h * 0.42);
    c.lineTo(w * 0.9, h * 0.74);
    c.lineTo(w * 0.98, h * 0.74);
    c.stroke();
    block(c, 'LEARN TO SKATE', w / 2, 34, 34, K.duke, '#fff', 2, 'center', w - 16);
    text(c, 'free Saturdays · we have skates', w / 2, h * 0.86, FONT.serif(16, true), K.duke);
  },
  track(c, w, h) {
    bg(c, w, h, '#b5483a');
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = K.cream;
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(0, h * (0.5 + i * 0.075));
      c.quadraticCurveTo(w * 0.6, h * (0.46 + i * 0.07), w, h * (0.3 + i * 0.1));
      c.stroke();
    }
    athlete(c, w * 0.48, h * 0.78, h * 0.54, 'sprint', { skin: '#6b4331', top: K.sun, shorts: K.sun, hairStyle: 'bun' });
    block(c, 'RELAYS', w / 2, 38, 58, K.cream, K.wine, 3);
    text(c, 'all ages, all speeds', w / 2, h * 0.93, FONT.serif(18, true), K.cream);
  },
  gym(c, w, h) {
    bg(c, w, h, K.violet);
    c.strokeStyle = K.sun;
    c.lineWidth = 6;
    c.beginPath();
    c.arc(w / 2, h * 0.46, w * 0.36, 0.3, 5.4);
    c.stroke();
    athlete(c, w / 2, h * 0.5, h * 0.48, 'split', { skin: '#d9ae88', top: K.coral, shorts: K.coral, hairStyle: 'bun', sleeve: 1, shoe: '#d9ae88' }, { anchor: 'pelvis', rot: -10 });
    block(c, 'FLIP CLUB', w / 2, h * 0.84, 42, K.cream, '#2a1650', 3);
    text(c, 'mats provided', w / 2, h * 0.94, FONT.serif(16, true), K.cream);
  },
  baseball(c, w, h) {
    bg(c, w, h, '#f0e2c0');
    c.fillStyle = K.duke;
    c.save();
    c.translate(w / 2, h * 0.38);
    c.rotate(Math.PI / 4);
    c.fillRect(-w * 0.28, -w * 0.28, w * 0.56, w * 0.56);
    c.restore();
    athlete(c, w * 0.48, h * 0.62, h * 0.46, 'swing', { skin: '#a9734f', top: K.cream, shorts: K.cream, leg: 1, sleeve: 0.5, hairStyle: 'cap', hair: K.red, num: '42' });
    text(c, 'OPENING DAY', w / 2, h * 0.75, FONT.display(40), K.red);
    text(c, 'Bring your glove.', w / 2, h * 0.86, FONT.serif(20, true), K.ink);
  },
  champs(c, w, h) {
    bg(c, w, h, '#d9c59a');
    halftone(c, 0, 0, w, h, 7, 'rgba(90,60,30,0.2)');
    for (let i = 0; i < 5; i++) athlete(c, w * (0.16 + i * 0.17), h * (i % 2 ? 0.62 : 0.66), h * 0.4, 'stand', { flat: ['#4a3220', '#5b3f2a'][i % 2] });
    text(c, 'NEIGHBORHOOD', w / 2, 24, FONT.display(30), '#4a3220');
    text(c, 'CHAMPIONS', w / 2, 52, FONT.display(34), '#7a2a20');
    text(c, '1974', w / 2, h * 0.8, FONT.display(64), '#4a3220');
    text(c, 'coach: Mrs. Ortiz', w / 2, h * 0.93, FONT.serif(17, true), '#4a3220');
  },
  lostball(c, w, h) {
    bg(c, w, h, '#f4f1e6');
    text(c, 'LOST', w / 2, 40, FONT.display(68), K.ink);
    ball(c, w / 2, h * 0.46, w * 0.25);
    text(c, 'one ball. very good ball.', w / 2, h * 0.74, FONT.serif(19, true), K.ink);
    text(c, 'went over the fence Tuesday', w / 2, h * 0.82, FONT.serif(16, true), K.ink);
    for (let i = 0; i < 6; i++) {
      c.strokeStyle = '#999';
      c.strokeRect((i * w) / 6, h * 0.9, w / 6, h * 0.1);
    }
  },
  tryouts(c, w, h) {
    bg(c, w, h, K.teal);
    athlete(c, w * 0.5, h * 0.8, h * 0.56, 'kick', { skin: '#8f5d3f', top: K.sun, shorts: K.cream, hairStyle: 'hijab', hair: K.night, sleeve: 1, leg: 1 });
    block(c, 'GIRLS F.C.', w / 2, 36, 48, K.cream, '#0c4a46', 3, 'center', w - 16);
    text(c, 'TRYOUTS ARE A PARTY', w / 2, h * 0.9, FONT.display(22), K.sun);
  },
  sneaker(c, w, h) {
    bg(c, w, h, K.sun);
    burst(c, w / 2, h / 2, h, 18, '#f6c653');
    c.fillStyle = K.cream;
    c.strokeStyle = K.ink;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(w * 0.12, h * 0.6);
    c.lineTo(w * 0.14, h * 0.4);
    c.quadraticCurveTo(w * 0.28, h * 0.46, w * 0.38, h * 0.36);
    c.quadraticCurveTo(w * 0.6, h * 0.5, w * 0.84, h * 0.54);
    c.quadraticCurveTo(w * 0.94, h * 0.57, w * 0.9, h * 0.62);
    c.closePath();
    c.fill();
    c.stroke();
    c.fillStyle = K.red;
    c.fillRect(w * 0.12, h * 0.6, w * 0.78, h * 0.035);
    block(c, 'BE THE NAME', w / 2, 36, 42, K.ink, K.cream, 2, 'center', w - 16);
    text(c, '$240', w * 0.5, h * 0.82, FONT.display(64), K.ink);
  },
  labor(c, w, h) {
    bg(c, w, h, '#efe6d2');
    for (let i = 0; i < 4; i++) {
      c.strokeStyle = K.red;
      c.lineWidth = 9;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(w * (0.2 + i * 0.2), h * 0.72);
      c.lineTo(w * (0.2 + i * 0.2), h * 0.46);
      c.stroke();
      c.fillStyle = K.red;
      c.beginPath();
      c.arc(w * (0.2 + i * 0.2), h * 0.41, 13, 0, TAU);
      c.fill();
    }
    c.strokeStyle = K.red;
    c.setLineDash([9, 7]);
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, h * 0.58);
    c.lineTo(w, h * 0.58);
    c.stroke();
    c.setLineDash([]);
    text(c, 'SNEAKER', w / 2, 34, FONT.display(36), K.ink);
    text(c, 'WORKER', w / 2, 68, FONT.display(34), K.ink);
    text(c, '', w / 2, h * 0.84, FONT.mono(20), K.red);
  },
  perfect(c, w, h) {
    // a flawless rating, torn exactly across the face
    bg(c, w, h, K.night);
    burst(c, w / 2, h * 0.4, h, 20, '#22305a');
    athlete(c, w / 2, h * 1.02, h * 0.86, 'stand', { skin: '#8f5d3f', top: K.sun, shorts: K.sun, hairStyle: 'fade' });
    c.fillStyle = K.sun;
    text(c, '99', w * 0.2, h * 0.13, FONT.display(70), K.sun);
    text(c, 'OVERALL', w * 0.22, h * 0.25, FONT.mono(13), K.cream);
    text(c, 'PERFECT', w / 2, h * 0.93, FONT.display(44), K.cream);
    const r = rng(99);
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.moveTo(0, h * 0.2);
    for (let x = 0; x <= w; x += 9) c.lineTo(x, h * 0.2 + r.range(-7, 7));
    for (let x = w; x >= 0; x -= 9) c.lineTo(x, h * 0.33 + r.range(-7, 7));
    c.fill();
    c.globalCompositeOperation = 'destination-over';
    bg(c, w, h, '#e6dac0');
    c.globalCompositeOperation = 'source-over';
  },
  watch(c, w, h) {
    bg(c, w, h, '#0f1c24');
    c.fillStyle = '#2b3a44';
    c.fillRect(w * 0.38, 0, w * 0.24, h);
    c.fillStyle = '#05090c';
    c.beginPath();
    c.roundRect(w * 0.16, h * 0.26, w * 0.68, h * 0.4, 26);
    c.fill();
    c.strokeStyle = K.lime;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(w / 2, h * 0.46, w * 0.22, -1.5, 3.6);
    c.stroke();
    text(c, '10,000', w / 2, h * 0.46, FONT.display(40), K.cream);
    text(c, 'KNOW YOURSELF', w / 2, h * 0.8, FONT.display(34), K.lime);
    text(c, '', w / 2, h * 0.95, FONT.mono(7), '#4e6470');
  },
  quiet(c, w, h) {
    bg(c, w, h, '#f4f1e6');
    ['WHEN EVERY', 'PLAY HAS', 'A PRICE,', 'ARE YOU STILL', 'WATCHING', 'THE GAME?'].forEach((l, i) => text(c, l, w / 2, 46 + i * 42, FONT.display(36), i < 3 ? '#8a8171' : K.ink, 'center', w - 24));
  },
  human(c, w, h) {
    bg(c, w, h, '#12181c');
    c.strokeStyle = K.sun;
    c.lineWidth = 4;
    c.strokeRect(6, 6, w - 12, h - 12);
    text(c, 'HUMAN', w * 0.27, h * 0.2, FONT.display(34), K.cream);
    text(c, 'MACHINE', w * 0.73, h * 0.2, FONT.display(30), K.cream);
    text(c, '1', w * 0.27, h * 0.55, FONT.display(120), K.sun);
    text(c, '0', w * 0.73, h * 0.55, FONT.display(120), K.sun);
    text(c, 'FULL TIME', w / 2, h * 0.88, FONT.mono(16), K.coral);
  },
  door35(c, w, h) {
    bg(c, w, h, K.duke);
    c.strokeStyle = '#073a78';
    c.lineWidth = 6;
    for (const [x, y] of [[0.1, 0.08], [0.55, 0.08], [0.1, 0.55], [0.55, 0.55]]) c.strokeRect(x * w, y * h, w * 0.35, h * 0.38);
    text(c, '35', w / 2, h * 0.5, FONT.display(60), K.cream);
  },
  protest(c, w, h) {
    bg(c, w, h, '#e6dac0');
    ['LET', 'THEM', 'SPEAK'].forEach((l, i) => text(c, l, w / 2, h * (0.24 + i * 0.27), FONT.display(h * 0.26), K.red, 'center', w - 16));
  },
  green(c, w, h) {
    bg(c, w, h, '#8fd0a0');
    c.fillStyle = '#2f7d4f';
    c.beginPath();
    c.ellipse(w * 0.5, h * 1.05, w * 0.7, h * 0.4, 0, 0, TAU);
    c.fill();
    ball(c, w * 0.5, h * 0.42, h * 0.2, 'soccer');
    for (let i = 0; i < 9; i++) {
      c.save();
      c.translate(w * 0.5 + Math.cos(i * 0.7) * h * 0.3, h * 0.42 + Math.sin(i * 0.7) * h * 0.26);
      c.rotate(i * 0.7);
      c.fillStyle = '#3f9a62';
      c.beginPath();
      c.ellipse(0, 0, h * 0.07, h * 0.03, 0, 0, TAU);
      c.fill();
      c.restore();
    }
    text(c, 'THE GREENEST CUP YET', w / 2, h * 0.86, FONT.display(h * 0.16), K.cream, 'center', w * 0.9);
  },
  bet(c, w, h) {
    bg(c, w, h, '#2a1a5e');
    burst(c, w * 0.3, h * 0.5, w, 24, '#3a2678');
    ball(c, w * 0.2, h * 0.48, h * 0.26);
    block(c, 'BET THE', w * 0.64, h * 0.3, h * 0.28, K.cream, '#120a30', 4);
    block(c, 'NEXT BASKET', w * 0.64, h * 0.62, h * 0.28, K.lime, '#120a30', 4, 'center', w * 0.62);
    text(c, 'instant. fun. endless.', w * 0.64, h * 0.87, FONT.serif(h * 0.1, true), K.cream);
  },
  trending(c, w, h) {
    bg(c, w, h, '#111418');
    for (let i = 0; i < 6; i++) {
      c.fillStyle = ['#1f2a33', '#27333d'][i % 2];
      c.fillRect(w * 0.05, h * (0.2 + i * 0.12), w * 0.9, h * 0.1);
      text(c, `#${i + 1}  ${['who won the trade', 'is he finished', 'top 10 right now', 'worst take today', 'she said WHAT', 'ratings update'][i]}`, w * 0.08, h * (0.25 + i * 0.12), FONT.mono(h * 0.05), K.cream, 'left', w * 0.8);
      text(c, '▲', w * 0.9, h * (0.25 + i * 0.12), FONT.mono(h * 0.05), i % 3 ? K.lime : K.coral);
    }
    text(c, 'TRENDING', w / 2, h * 0.1, FONT.display(h * 0.14), K.sky);
  },
  memorial(c, w, h) {
    bg(c, w, h, '#f4efe2');
    halftone(c, 0, 0, w, h * 0.7, 6, 'rgba(60,40,30,0.2)', false);
    athlete(c, w * 0.48, h * 0.7, h * 0.52, 'jumper', { flat: '#3b2a1c' });
    text(c, 'BIG RAY', w / 2, h * 0.79, FONT.display(50), K.duke);
    text(c, '1951 – 2019', w / 2, h * 0.88, FONT.mono(14), K.ink);
    text(c, 'he always passed', w / 2, h * 0.95, FONT.serif(17, true), K.ink);
  },
  heat(c, w, h) {
    bg(c, w, h, '#f2b62f');
    c.fillStyle = K.red;
    c.beginPath();
    c.arc(w / 2, h * 0.3, w * 0.22, 0, TAU);
    c.fill();
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = K.red;
      c.lineWidth = 8;
      c.beginPath();
      for (let x = 10; x < w - 10; x += 5) c.lineTo(x, h * (0.54 + i * 0.08) + Math.sin(x * 0.09) * 7);
      c.stroke();
    }
    text(c, '39°', w / 2, h * 0.82, FONT.display(64), K.ink);
    text(c, 'DRINK. REST. SHADE.', w / 2, h * 0.94, FONT.display(22), K.ink);
  },
};
function bgStripe(c: C, w: number, h: number, i: number) {
  c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
  c.fillRect(0, (i * h) / 6, w, h / 6);
}
/** what gets pasted on an ordinary wall */
export const WALL_POSTERS = ['boxing', 'streetball', 'final', 'hockey', 'track', 'gym', 'baseball', 'champs', 'lostball', 'tryouts', 'streetball', 'champs'];

export function poster(key: string, wear = true) {
  return (c: C, w: number, h: number) => {
    c.save();
    const s = w / 200;
    // painters work at 200 wide; wide boards pass their own logical size
    const ph = h / s;
    c.scale(s, s);
    (POSTERS[key] ?? POSTERS.streetball)(c, 200, ph);
    c.restore();
    if (wear) {
      c.fillStyle = 'rgba(60,40,20,0.08)';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = 'rgba(255,250,235,0.4)';
      c.lineWidth = 2;
      c.strokeRect(1, 1, w - 2, h - 2);
    }
  };
}

/** Lamp-post banners: one icon per district. 96 × 256. */
export function lampBanner(i: number) {
  return (c: C, w: number, h: number) => {
    const cols = [K.red, K.duke, K.sun, K.teal, K.violet, K.orange];
    bg(c, w, h, cols[i % 6]);
    c.fillStyle = 'rgba(255,255,255,0.14)';
    c.beginPath();
    c.moveTo(0, h * 0.4);
    c.lineTo(w, h * 0.2);
    c.lineTo(w, h * 0.62);
    c.lineTo(0, h * 0.82);
    c.fill();
    athlete(c, w * 0.48, h * 0.74, h * 0.52, (['layup', 'kick', 'sprint', 'press', 'split', 'fist'] as const)[i % 6], { flat: i % 6 === 2 ? K.night : K.cream });
    text(c, 'SPORTS', w / 2, h * 0.84, FONT.display(h * 0.1), i % 6 === 2 ? K.night : K.cream);
    text(c, 'CITY', w / 2, h * 0.93, FONT.display(h * 0.1), i % 6 === 2 ? K.night : K.cream);
  };
}

/** Long tickers scroll by texture offset: one strip, repeated. 1024 × 64. */
export function ticker(kind: 'odds' | 'stadium' | 'news') {
  return (c: C, w: number, h: number) => {
    bg(c, w, h, '#0a0d10');
    const items: Record<string, [string, string][]> = {
      odds: [['NEXT BASKET +150', K.lime], ['NEXT FOUL −110', K.coral], ['FIRST TEARS +900', K.sun], ['LAST WORD EVEN', K.sky], ['CORNER −220', K.lime]],
      stadium: [['WELCOME WORLD', K.cream], ['SING', K.sun], ['¡BIENVENIDOS!', K.coral], ['BIENVENUE', K.sky], ['ようこそ', K.lime]],
      news: [['84 → 82', K.coral], ['HE SAID', K.cream], ['SHE SAID', K.cream], ['RANKED AGAIN', K.sun], ['MORE AT 11', K.sky]],
    };
    const list = items[kind];
    list.forEach(([s, col], i) => text(c, s, (w * (i + 0.5)) / list.length, h / 2 + 2, FONT.mono(h * 0.5), col, 'center', w / list.length - 10));
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1);
  };
}

/** A soccer ball that is perfect from the front and comes apart at the back. Equirectangular. */
export function climateBall(size: number) {
  const W = size * 2;
  const H = size;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  const img = c.createImageData(W, H);
  const t = (1 + Math.sqrt(5)) / 2;
  const n = (v: number[]) => {
    const l = Math.hypot(v[0], v[1], v[2]);
    return v.map((q) => q / l);
  };
  const ico = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(n);
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]].map((f) => n([0, 1, 2].map((k) => ico[f[0]][k] + ico[f[1]][k] + ico[f[2]][k])));
  const r = rng(2026);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const th = (x / W) * TAU;
      const ph = (y / H) * Math.PI;
      const v = [-Math.cos(th) * Math.sin(ph), Math.cos(ph), Math.sin(th) * Math.sin(ph)];
      let a = -2;
      let b = -2;
      let pent = false;
      for (let i = 0; i < 32; i++) {
        const q = i < 12 ? ico[i] : faces[i - 12];
        const d = v[0] * q[0] + v[1] * q[1] + v[2] * q[2] - (i < 12 ? 0.028 : 0);
        if (d > a) {
          b = a;
          a = d;
          pent = i < 12;
        } else if (d > b) b = d;
      }
      let col = pent ? [27, 23, 20] : a - b < 0.012 ? [90, 84, 76] : [246, 243, 234];
      // the back hemisphere (+z is the front)
      const back = Math.max(0, -v[2]);
      const noise = r.next();
      if (back > 0.12 && noise < back * 1.25) {
        const heat = 0.5 + 0.5 * Math.sin(v[1] * 16 + Math.sin(v[0] * 9) * 2);
        col = heat > 0.62 ? [239, 91, 70] : heat > 0.34 ? [242, 160, 60] : [70, 74, 80];
      }
      const o = (y * W + x) * 4;
      img.data[o] = col[0];
      img.data[o + 1] = col[1];
      img.data[o + 2] = col[2];
      img.data[o + 3] = 255;
    }
  c.putImageData(img, 0, 0);
  // flight routes and long arrows across the seam of the back (u ≈ 0.75)
  c.lineWidth = size * 0.008;
  for (let i = 0; i < 16; i++) {
    const x0 = W * (0.55 + r.next() * 0.4);
    const y0 = H * (0.2 + r.next() * 0.6);
    const x1 = W * (0.55 + r.next() * 0.4);
    const y1 = H * (0.2 + r.next() * 0.6);
    c.strokeStyle = ['#f5ecd8', '#cfe6ee', '#1b1714'][i % 3];
    c.setLineDash([size * 0.02, size * 0.014]);
    c.beginPath();
    c.moveTo(x0, y0);
    c.quadraticCurveTo((x0 + x1) / 2, Math.min(y0, y1) - H * 0.16, x1, y1);
    c.stroke();
    c.setLineDash([]);
    c.save();
    c.translate(x1, y1);
    c.rotate(Math.atan2(y1 - y0, x1 - x0));
    c.fillStyle = c.strokeStyle;
    c.beginPath();
    c.moveTo(size * 0.026, 0);
    c.lineTo(-size * 0.02, -size * 0.016);
    c.lineTo(-size * 0.02, size * 0.016);
    c.fill();
    c.restore();
  }
  return cv;
}

/** SPORTS CITY, painted on the low wall by Chilo's. */
export function paintWelcome(c: C, w: number, h: number) {
  bg(c, w, h, K.night);
  burst(c, w * 0.5, h * 1.1, w, 30, '#223058');
  crowd(c, 0, h * 0.62, w, h * 0.45, h * 0.15, [K.violet, K.teal, '#2a3a72', K.wine], 4, 0.5);
  block(c, 'SPORTS CITY', w / 2, h * 0.42, h * 0.5, K.sun, K.red, h * 0.035, 'center', w * 0.72);
  athlete(c, w * 0.08, h * 0.98, h * 0.86, 'dunk', { skin: '#7a4b32', top: K.coral, shorts: K.cream, hairStyle: 'afro', outline: K.ink, outlineW: 0.02 });
  athlete(c, w * 0.92, h * 0.98, h * 0.86, 'kick', { skin: '#d9ae88', top: K.teal, shorts: K.cream, hairStyle: 'pony', outline: K.ink, outlineW: 0.02 }, { flip: true });
}
