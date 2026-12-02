import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { URL } from 'node:url';
import { buildAdventure } from '../adventure.mjs';
import { AdventureSave, adventureKey } from '../dist/adventure-save.js';
import { HZ, rankedCard } from '../dist/content.js';
import { Garden } from '../dist/simulation.js';

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const campaign = read('../dist/content.json');
const { nursery, plants, portraits } = read('../dist/nursery.json');
const raw = read('../design/TUNING.json');
const moonwater = read('../design/expansion-moonwater/CONTENT.json');
const rooms = await buildAdventure(campaign, { plants, enemies: [...raw.enemies, ...moonwater.enemies] }, portraits);
const routes = read('./adventure-routes.json');

test('the two slice rooms use the original ordered rosters and distinct legacy-independent IDs', () => {
  const spec = read('../design/greenhouse-expedition/CONTENT.json');
  assert.equal(Object.keys(campaign).length, 13);
  for (const [id, room] of Object.entries(rooms)) {
    const source = spec.rooms.find((entry) => entry.id === id);
    assert.equal(campaign[id], undefined);
    assert.equal(room.preparationSeconds, 10);
    assert.equal(room.level.title, source.titleVi);
    assert.deepEqual(room.level.waves.map(({ groups }) => groups.map(({ enemy }) => enemy)),
      source.waves.map((wave) => wave.split(',').flatMap((group) => {
        const [id, count] = group.split(':');
        return Array(Number(count)).fill(id);
      })));
  }
});

for (const [id, stage] of Object.entries(rooms)) {
  test(`${id} clears all four waves with legal actions and full Hạt Tim`, () => {
    const cards = stage.level.suggestedDeck.map((key) => rankedCard(stage.cards.find((card) => card.id === key),
      key === 'fern' && id === 'exp-burrow' ? 3 : 1, nursery));
    const game = new Garden({ ...stage, cards });
    const events = new Set();
    const commands = new Map(routes[id].map(([second, kind, lane, col]) => [
      Math.round(second * HZ), kind === 'water' ? { kind, lane } : kind === 'skill' ? { kind: 'keeper-skill' }
        : { kind: 'plant', card: kind, lane, col },
    ]));
    while (!game.result && game.now < 300 * HZ) {
      const command = commands.get(game.now);
      if (command) {
        assert.equal(game.check(command), '', `legal command at ${game.now / HZ}s: ${JSON.stringify(command)}`);
        game.queue(command);
      }
      game.step();
      for (const effect of game.effects) if (effect.at === game.now) events.add(effect.kind);
    }
    assert.equal(game.result, 'victory');
    assert.equal(game.core, 3);
    assert.equal(game.wave, 4);
    assert.equal(game.remainingEnemies, 0);
    assert.ok((game.now - game.prep) / HZ >= 180);
    for (const cue of ['keeper-skill', 'fern', 'shell-break', 'bite', id === 'exp-courtyard' ? 'column-hit' : 'burrow-up']) {
      assert.ok(events.has(cue), cue);
    }
  });
}

test('Keeper spends a cooldown only on a valid action and retry rebuilds all adventure terrain', () => {
  const stage = rooms['exp-courtyard'];
  const game = new Garden(stage);
  game.queue({ kind: 'keeper-skill' });
  game.step();
  assert.equal(game.skillReady, 0);
  while (game.now < game.prep) game.step();
  game.queue({ kind: 'keeper-skill' });
  game.step();
  assert.equal(game.skillReady, 0);
  assert.match(game.check({ kind: 'plant', card: 'fern', lane: 1, col: 5 }), /Cột Gốm/);
  game.queue({ kind: 'plant', card: 'fern', lane: 1, col: 4 });
  game.queue({ kind: 'keeper-skill' });
  game.step();
  assert.equal(game.placementReady.get('fern') - game.now, 15);
  assert.equal(game.skillReady - game.now, 42 * HZ);
  while (!game.result) game.step();
  assert.equal(game.result, 'defeat');
  const retry = new Garden(stage);
  assert.equal(retry.core, 3);
  assert.equal(retry.skillReady, 0);
  assert.equal(retry.columnAt(1, 5).hp, 4);
  assert.equal(retry.remainingEnemies, 54);
});

test('the Borer shows its two positions and can be interrupted by a real Bramble action', () => {
  const stage = rooms['exp-burrow'];
  const probe = {
    ...stage, preparationSeconds: 0, level: { ...stage.level, waves: [
      { number: 1, atSeconds: 1, announceLeadSeconds: 0, groups: [
        { lane: 1, enemy: 'borer', count: 1, gapSeconds: 0, offsetSeconds: 0 },
      ] },
    ] },
  };
  for (const card of ['moss', 'bramble']) {
    const game = new Garden(probe);
    game.queue({ kind: 'plant', card, lane: 0, col: 4 });
    while (!game.enemies[0]?.special && game.now < 22 * HZ) game.step();
    const enemy = game.enemies[0];
    assert.equal(enemy.special?.kind, 'drill');
    assert.equal(enemy.special.end - enemy.special.start, 36);
    assert.equal(enemy.special.x, 3.5);
    const start = enemy.x;
    while (enemy.special) game.step();
    assert.equal(enemy.x, card === 'moss' ? 3.5 : start);
  }
});

test('serialized receipts award once, accept a later mastery, and preserve corrupt and unrelated keys', async () => {
  const legacyKey = 'midnight-greenhouse.progress.v1';
  const values = new Map([[legacyKey, 'legacy bytes']]);
  let blocked = false;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => {
      if (blocked) throw new Error('quota');
      values.set(key, value);
    },
  } });
  let pending = Promise.resolve();
  Object.defineProperty(globalThis.navigator, 'locks', { configurable: true, value: {
    request: (key, run) => {
      assert.equal(key, adventureKey);
      const current = pending.then(run);
      pending = current.catch(() => {});
      return current;
    },
  } });
  const improve = { ticks: 5400, core: 3 };
  const first = new AdventureSave(rooms), second = new AdventureSave(rooms);
  assert.ok((await first.win('exp-burrow', improve)).error);
  const duplicate = await Promise.all([first.win('exp-courtyard', improve), second.win('exp-courtyard', improve)]);
  assert.equal(duplicate.filter((receipt) => receipt.first).length, 1);
  blocked = true;
  const before = values.get(adventureKey);
  assert.ok((await first.win('exp-burrow', improve)).error);
  assert.equal(values.get(adventureKey), before);
  assert.equal(first.shards, 14);
  blocked = false;
  assert.deepEqual(await first.win('exp-burrow', { ticks: 5490, core: 2 }), { first: true, mission: false });
  assert.deepEqual(await second.win('exp-burrow', improve), { first: false, mission: true });
  assert.deepEqual(await first.win('exp-burrow', { ticks: 5550, core: 1 }), { first: false, mission: false });
  assert.equal(first.shards, 34);
  assert.equal(first.xp, 26);
  assert.deepEqual(new AdventureSave(rooms).record('exp-burrow'), improve);
  assert.equal(values.get(legacyKey), 'legacy bytes');
  values.set(adventureKey, '{"version":12}');
  assert.ok((await first.win('exp-courtyard', improve)).error);
  assert.equal(values.get(adventureKey), '{"version":12}');
  Object.defineProperty(globalThis.navigator, 'locks', { configurable: true, value: undefined });
  values.delete(adventureKey);
  assert.match((await first.win('exp-courtyard', improve)).error, /chỉ đọc/);
  assert.equal(values.has(adventureKey), false);
});
