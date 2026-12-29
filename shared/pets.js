// The rules of a pet battle, and how strong holding the coin makes a pet. Used by the server and the site.
// Everything happens live: both pets can act at any moment. Times in ms, damage in health points at strength 1.
export const MOVES = {
  jab: { name: 'Punch', tip: 'Mash it. Combos hit harder.', dmg: 0.55, cost: 6, cool: 230 },
  smash: { name: 'Smash', tip: 'Slow and heavy. They can dodge it.', dmg: 5.5, cost: 28, cool: 1300, wind: 650 },
  dodge: { name: 'Dodge', tip: 'Slip a big hit, then hit back harder.', cost: 14, cool: 850, safe: 430 },
  mega: { name: 'Mega', tip: 'Needs a full rage bar.', dmg: 13, cost: 0, cool: 900, wind: 900 },
};
export const FIGHT = { secs: 60, rush: 15, regen: 24, idleAfter: 2500, idleHit: 1.5, idleEvery: 500, combo: 1300, comboUp: 0.03, comboMax: 25, stun: 420, counter: 1500, bolt: 4000, drop: 3600 };
export const DROPS = { heart: '+10 health', star: '+40 rage', bolt: 'Double damage' };
// share of the whole supply needed for each strength, 1 to 10
export const STEPS = [0, 0, 0.0001, 0.0005, 0.001, 0.0025, 0.005, 0.01, 0.02, 0.03];
export function powerOf(held, supply = 1e9) { if (!(held >= 1)) return 1; const f = held / supply; let p = 2; while (p < 10 && f >= STEPS[p]) p++; return p; }
export const needFor = (p, supply = 1e9) => (p <= 1 ? 0 : p === 2 ? 1 : STEPS[p - 1] * supply);
export const hpOf = (p) => 100 + (p - 1) * 5, hitOf = (p) => 1 + (p - 1) * 0.03;
