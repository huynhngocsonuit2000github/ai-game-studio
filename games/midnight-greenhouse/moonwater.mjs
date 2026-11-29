import assert from 'node:assert/strict';

const originalIds = ['raincourt', 'pump-gallery', 'lightning-dome'];
// Opening economy for rank-one suggested decks under the final pressure schedules.
const openings = {
  'firefly-lane': { stock: 65, ambient: 55, payouts: 6 },
  'veil-garden': { stock: 120, ambient: 68, payouts: 6 },
  'lantern-festival': { stock: 200, ambient: 100, payouts: 9, later: 24 },
  'moon-canal': { stock: 65, ambient: 55, payouts: 6 },
  'tidal-crossing': { stock: 120, ambient: 68, payouts: 6 },
  'glass-koi': { stock: 140, ambient: 83, payouts: 9, later: 24 },
};
export function scenarioEconomy(level, drops) {
  if (level.puzzle) return { ...drops, ambientFirstSeconds: Number.MAX_SAFE_INTEGER, eliteIds: [] };
  const opening = openings[level.id];
  if (!opening) return drops;
  return { ...drops, openingAmbientValue: opening.ambient, openingAmbientPayouts: opening.payouts,
    ambientValue: opening.later ?? drops.ambientValue };
}
const puzzleHints = {
  unveil: ['Hạ một địch bằng đòn tầm xa khi Đèn đang soi nó trong sương.', 'Đặt Đèn ở luống 2, ô 5. Đặt Dương Xỉ phía sau và Gai ở ô 4.'],
  'drum-stop': ['Giữ đủ Hạt Tim và ghìm hoặc hạ một địch đang được tiếp sức trước cú cắn đầu.', 'Đặt Gai ở luống 3, ô 5, Dương Xỉ phía sau và Lựu Cầu trên đường địch.'],
  'dry-foot': ['Giữ một cây tấn công được Bèo bảo vệ trong ít nhất 6 giây ngập nước.', 'Đặt Bèo ở luống 3, ô 5 và Dương Xỉ ở ô 4.'],
  'cross-arc': ['Chuyển được ít nhất một tia Lan Sét trúng địch ở luống bên.', 'Tưới luống 2. Đặt Lan ở ô 5, Cỏ ở ô 6 và Dương Xỉ ở luống 3.'],
};
const count = (waves) => waves.reduce((total, wave) => total + wave.groups.reduce((n, group) => n + group.count, 0), 0);
const isBoss = (id) => id === 'keeper' || id === 'glass-koi';

export function projectPressure(level, seed) {
  assert.equal(count(level.waves), seed.expectedOriginalScheduled, level.id);
  const waves = level.waves.map((wave) => ({ ...wave, groups: wave.groups.map((group) => ({ ...group })) }));
  for (const change of seed.groups) {
    const wave = waves.find(({ number }) => number === change.waveNumber);
    const group = wave?.groups[change.groupIndex];
    assert.ok(group && wave.number > 1 && !isBoss(group.enemy), level.id);
    assert.deepEqual(group, {
      lane: change.lane, enemy: change.enemy, offsetSeconds: change.offsetSeconds,
      count: change.beforeCount, gapSeconds: change.beforeGapSeconds,
    });
    const end = (n, gap) => Math.round((n - 1) * gap * 30);
    assert.ok(Math.abs(end(group.count, group.gapSeconds) - end(change.afterCount, change.afterGapSeconds)) <= 1, level.id);
    group.count = change.afterCount;
    group.gapSeconds = change.afterGapSeconds;
  }
  assert.equal(count(waves), seed.targetScheduled, level.id);
  return { ...level, waves };
}

export function integrateMoonwater(tuning, raw, pressure, nursery, layout, moonLayout, guide, moonGuide) {
  assert.equal(raw.schemaVersion, 1);
  assert.equal(pressure.schemaVersion, 1);
  assert.equal(nursery.schemaVersion, 1);
  assert.deepEqual(tuning.levels.map(({ id }) => id), originalIds);
  const plants = [...tuning.plants, ...raw.plants.map(({ ability, ...plant }) => ({ ...plant, ...ability }))];
  const enemies = [...tuning.enemies, ...raw.enemies];
  const canonical = [...tuning.levels, ...raw.levels.map((level) => ({
    ...level, startingStock: level.startingStock + openings[level.id].stock, cardIds: plants.map(({ id }) => id), cardUnlocks: {}, faults: [],
  }))];
  assert.deepEqual(raw.stageOrder, canonical.map(({ id }) => id));
  assert.deepEqual(raw.stageOrder, pressure.levels.map(({ levelId }) => levelId));
  assert.deepEqual(nursery.plants.map(({ id }) => id), plants.map(({ id }) => id));
  const campaign = canonical.map((level, index) => projectPressure(level, pressure.levels[index]));
  const puzzles = raw.puzzles.map((puzzle) => ({
    id: puzzle.id, title: puzzle.title, zone: puzzle.zone, startingStock: puzzle.stock, coreHealth: puzzle.coreHealth,
    preparationSeconds: puzzle.preparationSeconds, waterEnabled: puzzle.waterEnabled,
    cardIds: puzzle.plants, cardUnlocks: {}, faults: [], fog: puzzle.fog, tide: puzzle.tide,
    puzzle: { maxPlacements: puzzle.maxPlacements, objective: puzzleHints[puzzle.id][0], hint: puzzleHints[puzzle.id][1] },
    waves: [{ number: 1, atSeconds: 0, announceLeadSeconds: 0,
      groups: puzzle.groups.map(([offsetSeconds, lane, enemy, count, gapSeconds]) => ({ offsetSeconds, lane, enemy, count, gapSeconds })) }],
  }));
  return {
    tuning: { ...tuning, plants, enemies, levels: [...campaign, ...puzzles] },
    layout: { arenas: { ...layout.arenas, ...moonLayout.arenas }, sprites: { ...layout.sprites, ...moonLayout.sprites } },
    guide: { ...guide, plants: [...guide.plants, ...moonGuide.plants], enemies: [...guide.enemies, ...moonGuide.enemies],
      skills: [...guide.skills, ...moonGuide.skills] },
    pressure: new Map(pressure.levels.map((seed) => [seed.levelId, seed])),
  };
}

export function scaleHostile(enemy, seed) {
  if (!seed) return enemy;
  const scale = (value, pct) => Math.max(1, Math.round(value * pct / 100));
  return { ...enemy, hp: scale(enemy.hp, isBoss(enemy.id) ? seed.bossHpPct : seed.regularHpPct),
    biteDamage: scale(enemy.biteDamage, isBoss(enemy.id) ? seed.bossDamagePct : seed.regularDamagePct) };
}
