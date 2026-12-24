import { Enemy } from '../characters/enemy.js';
/** put an opponent in the world, as strong as the chosen difficulty asks; each defeat makes the next try a little kinder */
export function spawner(m) {
  const g = m.g; return (k, x, z, o) => { const e = new Enemy(g, k, x, z, { ...o }), d = g.settings.difficulty, ease = Math.max(.45, 1 - (m.falls ?? 0) * .11); e.opts.damage *= (d === 'story' ? .5 : d === 'hard' ? 1.4 : 1) * ease; if (k === 'champion') e.hp = e.maxHp = e.maxHp * ease; e.opts.pace = d === 'story' ? 1.5 : d === 'hard' ? .7 : 1; g.enemies.push(e); return e; };
}
