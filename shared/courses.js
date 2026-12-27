// Mini golf holes. Portrait, 100 x 150 units. Walls are polylines (closed if the last point repeats the first).
// Zones: sand slows, water costs a stroke and returns the ball, ramp pushes along (ax, ay).
// Movers: spin = bar turning about a point, slide = block moving along a line.
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
export const BALL_R = 1.9, CUP_R = 3.3, MAX_SPEED = 165;
export const COURSES = [
  { name: 'Dogleg', par: 2, tee: [24, 132], cup: [78, 24],
    walls: [[[10, 142], [10, 10], [90, 10], [90, 44], [42, 44], [42, 142], [10, 142]]] },
  { name: 'Turnstile', par: 2, tee: [50, 134], cup: [50, 18],
    walls: [box(24, 8, 76, 142)], movers: [{ kind: 'spin', x: 50, y: 74, len: 21, w: 1.5 }] },
  { name: 'Island', par: 3, tee: [50, 134], cup: [50, 20],
    walls: [box(14, 8, 86, 142)], zones: [{ kind: 'water', poly: [[14, 62], [41, 62], [41, 92], [14, 92]] }, { kind: 'water', poly: [[59, 62], [86, 62], [86, 92], [59, 92]] }, { kind: 'sand', poly: [[32, 34], [68, 34], [68, 44], [32, 44]] }] },
  { name: 'Hourglass', par: 2, tee: [50, 134], cup: [50, 16],
    walls: [[[16, 142], [16, 100], [43, 76], [16, 52], [16, 8], [84, 8], [84, 52], [57, 76], [84, 100], [84, 142], [16, 142]]] },
  { name: 'Shutters', par: 3, tee: [22, 134], cup: [78, 18],
    walls: [box(10, 8, 90, 142), [[10, 100], [58, 100]], [[90, 56], [42, 56]]], movers: [{ kind: 'slide', x: 50, y: 78, w: 16, h: 5, dx: 24, dy: 0, rate: 1.3 }] },
  { name: 'Uphill', par: 2, tee: [50, 134], cup: [50, 22],
    walls: [box(26, 8, 74, 142), box(44, 92, 56, 98)], zones: [{ kind: 'ramp', ax: 0, ay: 42, poly: [[26, 44], [74, 44], [74, 76], [26, 76]] }] },
  { name: 'Bumper box', par: 3, tee: [20, 132], cup: [80, 20],
    walls: [box(8, 8, 92, 142), box(28, 98, 40, 110), box(58, 88, 70, 100), box(36, 58, 48, 70), box(64, 42, 76, 54), box(20, 28, 32, 40)] },
  { name: 'Riverbend', par: 3, tee: [76, 134], cup: [24, 18],
    walls: [box(10, 8, 90, 142)], zones: [{ kind: 'water', poly: [[10, 66], [62, 66], [62, 78], [10, 78]] }, { kind: 'sand', poly: [[66, 34], [90, 34], [90, 58], [66, 58]] }], movers: [{ kind: 'spin', x: 76, y: 72, len: 9, w: 2.2 }] },
  { name: 'Express lane', par: 2, tee: [20, 134], cup: [80, 134],
    walls: [[[8, 142], [8, 8], [92, 8], [92, 142], [8, 142]], [[50, 142], [50, 34]]], zones: [{ kind: 'ramp', ax: 0, ay: -60, poly: [[10, 80], [48, 80], [48, 104], [10, 104]] }, { kind: 'sand', poly: [[52, 86], [92, 86], [92, 96], [52, 96]] }] },
];
export const moverAt = (m, t) => m.kind === 'spin'
  ? { a: m.w * t, segs: [[m.x - Math.cos(m.w * t) * m.len, m.y - Math.sin(m.w * t) * m.len, m.x + Math.cos(m.w * t) * m.len, m.y + Math.sin(m.w * t) * m.len]] }
  : (() => { const s = Math.sin(m.rate * t), x = m.x + m.dx * s, y = m.y + m.dy * s, a = m.w / 2, b = m.h / 2; return { x, y, segs: [[x - a, y - b, x + a, y - b], [x + a, y - b, x + a, y + b], [x + a, y + b, x - a, y + b], [x - a, y + b, x - a, y - b]] }; })();
export const inPoly = (poly, x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
export const wallSegs = (c) => c.walls.flatMap((w) => w.slice(1).map((p, i) => [w[i][0], w[i][1], p[0], p[1]]));
