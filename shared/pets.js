// The rules of a pet battle, and how strong holding the coin makes a pet. Used by the server and the site.
export const MOVES = {
  pounce: { name: 'Pounce', tip: 'Hits hard. Guard stops it.' },
  guard: { name: 'Guard', tip: 'Blocks a pounce and hits back.' },
  treat: { name: 'Treat', tip: 'Heals and gives a star.' },
  mega: { name: 'Mega', tip: 'Costs 3 stars. Breaks a guard.' },
};
export const STARS = 3, ROUNDS = 20, PICK = 9;
// share of the whole supply needed for each strength, 1 to 10
export const STEPS = [0, 0, 0.0001, 0.0005, 0.001, 0.0025, 0.005, 0.01, 0.02, 0.03];
export function powerOf(held, supply = 1e9) { if (!(held >= 1)) return 1; const f = held / supply; let p = 2; while (p < 10 && f >= STEPS[p]) p++; return p; }
export const needFor = (p, supply = 1e9) => (p <= 1 ? 0 : p === 2 ? 1 : STEPS[p - 1] * supply);
export const hpOf = (p) => 100 + (p - 1) * 5, hitOf = (p) => 1 + (p - 1) * 0.03;
