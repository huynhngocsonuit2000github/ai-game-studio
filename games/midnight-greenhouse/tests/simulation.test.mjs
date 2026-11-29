import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { URL } from "node:url";
import { rankedCard, ticks } from '../dist/content.js';
import { bodyMotion, enemyPose, frameOf, plantPose, poseFrame } from '../dist/motion.js';
import { Save } from '../dist/save.js';
import { Garden } from '../dist/simulation.js';

const campaign = JSON.parse(readFileSync(new URL('../dist/content.json', import.meta.url)));
function durable(stage) {
  return { ...stage, level: { ...stage.level, coreHealth: 100 } };
}

const atlas = JSON.parse(readFileSync(new URL('../dist/art/retro/combat-sprites/atlas.json', import.meta.url)));
const step = (garden, n = 1) => { for (let i = 0; i < n; i++) garden.step(); };
const finish = (garden, at) => step(garden, at - garden.now);
const put = (garden, card, lane, col) => {
  const cmd = { kind: 'plant', card, lane, col };
  assert.equal(garden.check(cmd), '');
  garden.queue(cmd);
  step(garden);
  return garden.plants.find((plant) => plant.lane === lane && plant.col === col);
};
const enemy = (garden, id, lane, x, overrides = {}) => {
  const spec = garden.content.hostiles.find((unit) => unit.id === id);
  assert.ok(spec, id);
  const hostile = { id: 90 + garden.enemies.length, spec, lane, x, hp: spec.hp, rootedUntil: 0, stunnedUntil: 0,
    biteAt: 0, acted: -30, hurt: -30, gait: 0, moving: false, healed: -30, braced: -30, insulated: -30, ...overrides };
  garden.enemies.push(hostile);
  return hostile;
};

test('the first campaign stage gives six seconds of prep and spawns at combat second four', () => {
  const garden = new Garden(campaign.raincourt);
  const fern = put(garden, 'fern', 1, 3);
  assert.equal(garden.prep, 180);
  assert.match(garden.cardStatus('orchid'), /đợt 3/);
  assert.notEqual(garden.check({ kind: 'water', lane: 1 }), '');
  finish(garden, ticks(9));
  assert.equal(garden.drops[0].value, 28);
  finish(garden, ticks(10) - 1);
  assert.equal(garden.enemies.length, 0);
  step(garden);
  assert.equal(garden.enemies[0].spec.id, 'walker');
  assert.equal(garden.enemies[0].lane, 1);
  assert.equal(plantPose(fern, garden).clip, 'windup');
  assert.equal(garden.shots.length, 0);
  step(garden, 12);
  assert.equal(plantPose(fern, garden).clip, 'fire');
  assert.equal(garden.shots.length, 1);
  assert.ok(garden.shots[0].target.moving);
  assert.notEqual(enemyPose(garden.enemies[0], garden).age, 0);
});

test('manual, bulk and automatic credit cannot award the same token twice', () => {
  const garden = new Garden(campaign.raincourt);
  const stock = garden.stock;
  finish(garden, ticks(12) - 1);
  const [first] = garden.drops;
  assert.equal(garden.stock, stock);
  assert.equal(first.expires, garden.now + 1);
  garden.queue({ kind: 'collect', id: first.id });
  garden.queue({ kind: 'collect', id: first.id });
  garden.queue({ kind: 'collect' });
  step(garden);
  assert.equal(garden.stock, stock + 28);
  assert.equal(garden.drops.length, 0);
  assert.equal(garden.effects.filter(({ kind }) => kind === 'collect').length, 1);
  finish(garden, ticks(22));
  assert.equal(garden.stock, stock + 56);
  const restarted = new Garden(campaign.raincourt);
  restarted.queue({ kind: 'collect', id: first.id });
  step(restarted);
  assert.equal(restarted.stock, stock);
  assert.equal(restarted.bell, 1);
});

test('pitcher timing is water-independent and a fourth pitcher cannot spend or reset the cooldown', () => {
  const garden = new Garden(campaign['pump-gallery']);
  const first = put(garden, 'pitcher', 0, 0);
  assert.equal(first.ready, garden.prep + ticks(10));
  garden.queue({ kind: 'water', lane: 0 });
  finish(garden, ticks(6) + 1);
  put(garden, 'pitcher', 1, 0);
  finish(garden, ticks(12) + 3);
  put(garden, 'pitcher', 2, 0);
  finish(garden, ticks(16) - 1);
  assert.equal(plantPose(first, garden).clip, 'gather');
  step(garden);
  assert.equal(plantPose(first, garden).clip, 'release');
  assert.ok(garden.drops.some((drop) => drop.lane === 0 && drop.value === 18));
  const before = garden.stock;
  const ready = garden.placementReady.get('pitcher');
  const attempt = { kind: 'plant', card: 'pitcher', lane: 3, col: 0 };
  assert.match(garden.check(attempt), /Đã đủ 3/);
  garden.queue(attempt);
  step(garden);
  assert.equal(garden.stock, before);
  assert.equal(garden.placementReady.get('pitcher'), ready);
});

test('Orchid unlocks on the third warning and dry chain only hits eligible neighbors', () => {
  const garden = new Garden(durable(campaign.raincourt));
  const wave = garden.content.level.waves[2];
  const unlock = garden.prep + ticks(wave.atSeconds - wave.announceLeadSeconds);
  finish(garden, unlock - 1);
  assert.match(garden.cardStatus('orchid'), /đợt 3/);
  step(garden);
  assert.ok(!garden.cardStatus('orchid'));
  garden.enemies.splice(0);
  const orchid = put(garden, 'orchid', 0, 1);
  const targets = [
    enemy(garden, 'walker', 0, 4.2), enemy(garden, 'raincoat', 0, 4.4),
    enemy(garden, 'walker', 0, 4.6), enemy(garden, 'porter', 0, 4.8),
  ];
  step(garden, 25);
  assert.equal(plantPose(orchid, garden).clip, 'charge');
  step(garden, 13);
  const hit = garden.effects.find(({ kind }) => kind === 'shock');
  assert.equal(hit.targets.length, 2);
  assert.equal(garden.bestChain, 2);
  assert.equal(targets[1].hp, targets[1].spec.hp);
  assert.equal(enemyPose(targets[1], garden).clip, 'insulated');
  assert.equal(targets[3].hp, targets[3].spec.hp);
});

test('an Orchid cues isolated Raincoat immunity without firing or harming the enemy', () => {
  const garden = new Garden(campaign['pump-gallery']);
  const orchid = put(garden, 'orchid', 2, 1);
  finish(garden, 181);
  const raincoat = enemy(garden, 'raincoat', 2, 4.2);
  step(garden);
  assert.equal(raincoat.hp, raincoat.spec.hp);
  assert.equal(enemyPose(raincoat, garden).clip, 'insulated');
  assert.equal(plantPose(orchid, garden).clip, 'idle');
  assert.ok(garden.effects.some(({ kind }) => kind === 'insulated'));
  assert.ok(!garden.effects.some(({ kind }) => kind === 'shock'));
});

test('wet regeneration and wet chain work alongside independent pump lock and reroute', () => {
  const garden = new Garden(durable(campaign['pump-gallery']));
  const moss = put(garden, 'moss', 3, 2);
  put(garden, 'orchid', 3, 1);
  garden.queue({ kind: 'water', lane: 3 });
  finish(garden, 181);
  moss.hp -= 100;
  moss.hurt = garden.now - ticks(4);
  const mixed = ['walker', 'courier', 'mender', 'porter'].map((id, i) => enemy(garden, id, 3, 5 + i * 0.23));
  step(garden, 19);
  assert.ok(moss.hp > moss.card.hp - 100);
  assert.equal(plantPose(moss, garden).clip, 'mend');
  assert.equal(garden.bestChain, 4);
  assert.ok(mixed.every((unit) => unit.hp < unit.spec.hp));
  finish(garden, ticks(6 + 52));
  assert.ok(Number.isFinite(garden.valveState(3).closesAt));
  garden.queue({ kind: 'water', lane: 2 });
  finish(garden, ticks(6 + 55));
  assert.equal(garden.wet, 2);
  assert.ok(garden.valveState(3).opensAt > garden.now);
  assert.match(garden.check({kind:'water',lane:3}), /đang đóng/);
});

test('bell resolves tied breaches in spawn order, stuns peers and never intercepts Keeper', () => {
  const garden = new Garden(campaign['lightning-dome']);
  finish(garden, 181);
  enemy(garden, 'courier', 1, -0.36);
  enemy(garden, 'walker', 1, -0.36);
  const peer = enemy(garden, 'porter', 1, 0.7);
  step(garden);
  assert.equal(garden.bell, 0);
  assert.equal(garden.core, 2);
  assert.equal(garden.fallen[0].id, 'courier');
  assert.equal(garden.drops.length, 0);
  assert.ok(peer.stunnedUntil > garden.now);
  const x = peer.x;
  step(garden, ticks(1));
  assert.equal(peer.x, x);
  assert.equal(enemyPose(peer, garden).clip, 'stunned');
  const newGarden = new Garden(campaign['lightning-dome']);
  finish(newGarden, 181);
  enemy(newGarden, 'keeper', 0, -0.36);
  step(newGarden);
  assert.equal(newGarden.result, 'defeat');
  assert.equal(newGarden.bell, 1);
});

test('a Pod arms, commits a burst on real contact and leaves exactly one visual record', () => {
  const garden = new Garden(campaign['lightning-dome']);
  const pod = put(garden, 'pod', 0, 4);
  assert.equal(plantPose(pod, garden).clip, 'enter');
  step(garden, 12);
  assert.equal(plantPose(pod, garden).clip, 'arm');
  finish(garden, 182);
  assert.equal(plantPose(pod, garden).clip, 'armed');
  const target = enemy(garden, 'walker', 0, 5.1);
  step(garden, 4);
  assert.equal(plantPose(pod, garden).clip, 'arm');
  assert.equal(target.hp, target.spec.hp);
  step(garden, 4);
  assert.ok(!garden.plants.includes(pod));
  assert.ok(!garden.enemies.includes(target));
  assert.equal(garden.fallen.filter((record) => record.id === 'pod').length, 1);
  assert.equal(garden.fallen.find((record) => record.id === 'pod').clip, 'burst');
  step(garden, 48);
  assert.equal(garden.fallen.length, 0);
});

test('ally heal, armored frontal recoil and Keeper phase use game state and maintain bounded visuals', () => {
  const garden = new Garden(campaign['lightning-dome']);
  put(garden, 'bramble', 0, 4);
  finish(garden, 181);
  const porter = enemy(garden, 'porter', 0, 5.1, { hp: 180 });
  const mender = enemy(garden, 'mender', 0, 5.3);
  const keeper = enemy(garden, 'keeper', 1, 7, { hp: 650 });
  step(garden);
  assert.equal(enemyPose(mender, garden).clip, 'heal');
  assert.equal(keeper.hp, 650);
  assert.equal(enemyPose(keeper, garden).clip, 'phase');
  assert.equal(garden.keeperSignal.lane, 1);
  step(garden, 8);
  assert.equal(enemyPose(porter, garden).clip, 'brace');
  step(garden, 28);
  assert.equal(enemyPose(keeper, garden).clip, 'signal');
  keeper.hp = 0;
  step(garden);
  assert.equal(garden.keeperSignal, undefined);
  assert.equal(garden.fallen.filter((record) => record.id === 'keeper').length, 1);
});

test('higher pose ages use different atlas columns while reduced motion uses the declared key frame', () => {
  for (const { clips } of Object.values(atlas.units)) for (const clip of Object.values(clips)) {
    assert.equal(frameOf(clip, 0, false), 0);
    assert.equal(frameOf(clip, clip.durationTicks - .001, false), clip.frameCount - 1);
    assert.equal(frameOf(clip, clip.durationTicks * 4, true), clip.reducedFrame);
    assert.equal(frameOf(clip, clip.durationTicks, false), clip.loop ? 0 : clip.frameCount - 1);
  }
});

test('essential playback holds idle while continuing steps and attacks', () => {
  const sequence = (unit, clip, style) => {
    const action = atlas.units[unit].clips[clip];
    return new Set(Array.from({ length: action.durationTicks }, (_, age) => poseFrame(action, { clip, age }, style)));
  };
  assert.equal(sequence('fern', 'idle', 'essential').size, 1);
  assert.equal(sequence('fern', 'fire', 'essential').size, 3);
  assert.equal(sequence('walker', 'walk', 'essential').size, 4);
  assert.equal(sequence('walker', 'walk', 'still').size, 1);
  assert.equal(atlas.units.fern.designHeight, 156);
  assert.ok(atlas.units.fern.cell[0] > 104 && atlas.units.fern.cell[1] > 104);
});

test('a bite loads away from the plant and snaps forward on the same tick as damage', () => {
  const garden = new Garden(campaign['lightning-dome']);
  const plant = put(garden, 'moss', 0, 4);
  const walker = enemy(garden, 'walker', 0, plant.x + .46);
  finish(garden, garden.prep);
  while (!walker.biteWindup && garden.now < garden.prep + 30) step(garden);
  assert.ok(walker.biteWindup);
  const beforeHit = walker.biteWindup.fires - 1;
  finish(garden, beforeHit);
  assert.equal(enemyPose(walker, garden).clip, 'biteWindup');
  assert.ok(bodyMotion('walker', enemyPose(walker, garden)).lean > .20);
  assert.equal(plant.hp, plant.card.hp);
  assert.ok(!garden.effects.some(({ kind }) => kind === 'bite'));
  step(garden);
  assert.equal(enemyPose(walker, garden).clip, 'bite');
  assert.ok(bodyMotion('walker', enemyPose(walker, garden)).lean < -.50);
  assert.equal(plant.hp, plant.card.hp - walker.spec.biteDamage);
  assert.deepEqual(garden.effects.find(({ kind }) => kind === 'bite')?.targets, [plant.x]);
  step(garden, 9);
  assert.equal(enemyPose(walker, garden).clip, 'biteRecovery');
});

test('expanded atlas exposes all registered foot and combat sequences', () => {
  const original = JSON.parse(readFileSync(new URL('../assets/runtime/art/retro/motion/atlas.json', import.meta.url)));
  const count = (manifest) => Object.values(manifest.units).flatMap(({ clips }) => Object.values(clips))
    .reduce((sum, clip) => sum + clip.frameCount, 0);
  assert.ok(count(atlas) >= 5 * count(original));
  for (const { id } of campaign['lightning-dome'].hostiles) {
    const unit = atlas.units[id];
    assert.ok(unit.feet[0] < unit.feet[1]);
    for (const clip of ['walk', 'limp', 'biteWindup', 'bite', 'biteRecovery', 'hurt', 'hitHeavy', 'stunned', 'fall']) {
      assert.ok(unit.clips[clip], id + ' ' + clip);
    }
  }
});

test('legacy bytes, settings and v1 values survive retro records and a rollback', () => {
  const legacyKey = 'midnight-greenhouse.progress.v1';
  const retroKey = 'midnight-greenhouse.retro.progress.v1';
  const legacy = '{ "version": 1, "raincourt": {"stars": 3, "fastest": 431}, "lightning-dome":{"stars":3,"fastest":20} }';
  const backing = new Map([[legacyKey, legacy], ['midnight-greenhouse.settings.v1', '{"version":1,"mute":true}']]);
  const priorStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const priorMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key) => backing.get(key),
    setItem: (key, value) => backing.set(key, value),
  } });
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  try {
    const save = new Save();
    assert.equal(save.settings.mute, true);
    assert.deepEqual(save.legacy('raincourt'), { stars: 3, fastest: 431 });
    assert.ok(save.unlocked('pump-gallery'));
    assert.ok(!save.unlocked('lightning-dome'));
    save.win('pump-gallery', 2, 288);
    save.win('pump-gallery', 3, 304);
    save.win('lightning-dome', 2, 320);
    assert.deepEqual(new Save().record('pump-gallery'), { stars: 3, fastest: 288 });
    assert.ok(new Save().unlocked('lightning-dome'));
    assert.equal(backing.get(legacyKey), legacy);
    backing.delete(retroKey);
    assert.ok(!new Save().unlocked('lightning-dome'));
  } finally {
    if (priorStorage) Object.defineProperty(globalThis, 'localStorage', priorStorage);
    else delete globalThis.localStorage;
    if (priorMedia) Object.defineProperty(globalThis, 'matchMedia', priorMedia);
    else delete globalThis.matchMedia;
  }
});

const routes = Object.fromEntries(JSON.parse(readFileSync(new URL('../design/expansion-moonwater/RANK1_PROBE_ROUTES.json', import.meta.url))).routes
  .map(({ route, actions }) => [route, actions]));
routes['lightning-dome'] = [...routes['lightning-dome'], [282, 'water', 1, null]];
function playRoute(name, lastAction = Infinity) {
  const stage = name.startsWith('raincourt-') ? 'raincourt' : name;
  const garden = new Garden(campaign[stage]);
  const commands = new Map(routes[name].filter(([second]) => second <= lastAction)
    .map(([second, card, lane, col]) => [ticks(second), card === 'water'
      ? { kind: 'water', lane } : { kind: 'plant', card, lane, col }]));
  let quiet = 0;
  let longestQuiet = 0;
  const locks = [];
  let bossDefeated = false;
  let cleanup = false;
  while (!garden.result && garden.now < ticks(440)) {
    const command = commands.get(garden.now);
    if (command) {
      assert.equal(garden.check(command), '', JSON.stringify(command));
      garden.queue(command);
    }
    garden.step();
    if (!garden.enemies.length && garden.now >= garden.spawns[0].at && garden.now <= garden.spawns.at(-1).at
      && (!garden.nextThreat || garden.nextThreat.at - garden.now > ticks(6))) {
      quiet++;
      longestQuiet = Math.max(quiet, longestQuiet);
    } else quiet = 0;
    for (const effect of garden.effects.filter(({ at }) => at === garden.now)) {
      if (effect.kind === 'keeper-down') bossDefeated = true;
      if (effect.kind === 'valve-lock' && garden.keeper) locks.push({ phase: garden.keeperPhase,
        lane: effect.lane, wet: garden.wet });
    }
    if (bossDefeated && garden.enemies.length > 0 && !garden.keeper) cleanup = true;
  }
  return { garden, locks, cleanup, longestQuiet };
}
for (const name of Object.keys(routes)) {
  test(`approved pacing and late pressure across route ${name}`, () => {
    const { garden, locks, cleanup, longestQuiet } = playRoute(name);
    assert.equal(garden.result, 'victory');
    assert.ok(garden.core >= 2);
    assert.ok(longestQuiet <= ticks(10));
    assert.ok(garden.spawns.every((spawn, index) => index === 0 || spawn.at - garden.spawns[index - 1].at <= ticks(18)));
    const elapsed = (garden.now - garden.prep) / 30;
    const [low, high] = name.startsWith('raincourt') ? [260, 340] : name === 'pump-gallery' ? [279, 365] : [310, 420];
    assert.ok(elapsed >= low && elapsed <= high, String(elapsed));
    if (name.startsWith('raincourt')) {
      assert.ok(garden.bestChain >= 2);
      const cut = playRoute(name, 105).garden;
      assert.equal(cut.bell, 0);
      assert.equal(cut.result, 'defeat');
    }
    if (name === 'lightning-dome') {
      assert.ok(locks.some(({ phase, wet, lane }) => phase === 1 && wet !== null && wet !== lane));
      assert.ok(locks.some(({ phase, wet }) => phase === 2 && wet === null));
      assert.ok(cleanup);
    }
  });
}

const moonRoutes = JSON.parse(readFileSync(new URL('./moonwater-routes.json', import.meta.url)));
const nursery = JSON.parse(readFileSync(new URL('../dist/nursery.json', import.meta.url))).nursery;

test('campaign pressure retains canonical wave starts and first wave, with scenario-specific stats', () => {
  const original = JSON.parse(readFileSync(new URL('../design/TUNING.json', import.meta.url)));
  const raw = JSON.parse(readFileSync(new URL('../design/expansion-moonwater/CONTENT.json', import.meta.url)));
  const canonical = [...original.levels, ...raw.levels];
  const enemies = [...original.enemies, ...raw.enemies];
  const targets = [97, 126, 171, 117, 128, 146, 137, 151, 178];
  for (const [i, base] of canonical.entries()) {
    const scenario = campaign[base.id];
    assert.deepEqual(scenario.level.waves.map(({ atSeconds }) => atSeconds), base.waves.map(({ atSeconds }) => atSeconds));
    assert.deepEqual(scenario.level.waves[0], base.waves[0]);
    assert.equal(new Garden(scenario).spawns.length, targets[i]);
    for (const enemy of scenario.hostiles) {
      const authored = enemies.find(({ id }) => id === enemy.id);
      assert.equal(enemy.speedTilesPerSecond, authored.speedTilesPerSecond);
      assert.equal(enemy.biteSeconds, authored.biteSeconds);
      assert.ok(enemy.hp >= authored.hp && enemy.biteDamage >= authored.biteDamage);
    }
  }
  assert.equal(campaign['cross-arc'].hostiles.find(({ id }) => id === 'walker').hp, 100);
});

for (const [id, actions] of Object.entries(moonRoutes)) {
  test(`rank-one legal inputs solve ${id}`, () => {
    const scenario = campaign[id];
    const cards = scenario.level.suggestedDeck?.map((id) => scenario.cards.find((card) => card.id === id)) ?? scenario.cards;
    const garden = new Garden({ ...scenario, cards });
    const commands = new Map(actions.map(([at, card, lane, col]) => [ticks(at),
      card === 'water' ? { kind: 'water', lane } : { kind: 'plant', card, lane, col }]));
    let observedDive = false;
    let attempts = 0;
    while (!garden.result && garden.now < ticks(375)) {
      const action = commands.get(garden.now);
      if (action) {
        assert.equal(garden.check(action), '', JSON.stringify(action));
        garden.queue(action);
        attempts++;
      }
      garden.step();
      const koi = garden.koi;
      if (koi?.special?.kind === 'dive') {
        assert.equal(garden.targetable(koi), false);
        assert.equal(Math.abs(koi.special.toLane - koi.lane), 1);
        assert.equal(koi.special.end - koi.special.start, ticks(1.8));
        observedDive = true;
      }
    }
    assert.equal(attempts, commands.size);
    assert.equal(garden.result, 'victory');
    assert.equal(garden.core, 3);
    if (!scenario.level.puzzle) assert.equal(garden.zoneAction, true);
    if (id === 'glass-koi') assert.ok(observedDive);
  });
}

test('Digger lands once beside a blocker, and a killed carrier leaves no hatch', () => {
  const garden = new Garden(durable(campaign['lantern-festival']));
  put(garden, 'bramble', 1, 5);
  finish(garden, garden.prep);
  const digger = enemy(garden, 'digger', 1, 7.64);
  step(garden);
  assert.equal(enemyPose(digger, garden).clip, 'tunnel');
  assert.equal(garden.targetable(digger), false);
  finish(garden, digger.special.end);
  assert.equal(digger.x, 5.92);
  assert.equal(garden.targetable(digger), true);
  assert.equal(enemyPose(digger, garden).clip, 'surface');
  const carrier = enemy(garden, 'carrier', 3, 5.78);
  step(garden);
  finish(garden, carrier.special.end);
  assert.ok(carrier.egg);
  assert.ok(!garden.effects.some(({ kind }) => kind === 'basket-hatch'));
  const hatchAt = carrier.egg.at;
  carrier.hp = 0;
  step(garden);
  assert.ok(garden.effects.some(({ kind }) => kind === 'basket-puff'));
  finish(garden, hatchAt);
  assert.ok(!garden.effects.some(({ kind }) => kind === 'basket-hatch'));
  const mature = enemy(garden, 'carrier', 0, 5.79);
  step(garden);
  finish(garden, mature.special.end);
  finish(garden, mature.egg.at);
  assert.ok(garden.effects.some(({ kind }) => kind === 'basket-hatch'));
  assert.equal(garden.enemies.find(({ lane, spec }) => lane === 0 && spec.id === 'walker').spec.hp, 110);
});

test('nursery reward is derived once, validates purchases, and preserves denied writes', async (t) => {
  const legacyKey = 'midnight-greenhouse.progress.v1';
  const retroKey = 'midnight-greenhouse.retro.progress.v1';
  const expansionKey = 'midnight-greenhouse.moonwater.progress.v1';
  const profile = new Map();
  const mock = { getItem: (key) => profile.get(key) ?? null, setItem: (key, value) => profile.set(key, value) };
  t.mock.method(mock, 'setItem', (key, value) => {
    if (mock.denied) throw new Error('storage denied');
    profile.set(key, value);
  });
  const previousStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const previousMedia = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: mock });
  Object.defineProperty(globalThis, 'matchMedia', { configurable: true, value: () => ({ matches: false }) });
  try {
    const fresh = new Save();
    fresh.configureNursery(nursery);
    assert.equal(fresh.balance, 0);
    assert.match(await fresh.buy('fern', 1), /Chưa đủ/);
    assert.equal(fresh.win('raincourt', 1, 266), 24);
    assert.equal(fresh.win('raincourt', 1, 258), 0);
    assert.equal(fresh.win('raincourt', 3, 261), 10);
    assert.equal(fresh.record('raincourt').fastest, 258);
    fresh.clearPuzzle('unveil');
    assert.equal(fresh.balance, 34);
    const legacy = '{"version":1,"raincourt":{"stars":3,"fastest":230},"pump-gallery":{"stars":3,"fastest":270},"lightning-dome":{"stars":3,"fastest":290}}';
    profile.set(legacyKey, legacy);
    const save = new Save();
    save.configureNursery(nursery);
    assert.equal(save.balance, 102);
    assert.equal(save.unlocked('firefly-lane'), true);
    assert.match(await save.buy('lamp', 1), /chưa mở/);
    assert.deepEqual(await Promise.all([save.buy('fern', 1), save.buy('fern', 1)]), ['', 'Giao dịch đang xử lý.']);
    const reloaded = new Save();
    reloaded.configureNursery(nursery);
    assert.equal(reloaded.rank('fern'), 2);
    assert.equal(reloaded.balance, 84);
    assert.match(await reloaded.buy('fern', 1), /đã thay đổi/);
    mock.denied = true;
    assert.match(await reloaded.buy('fern', 2), /không lưu/);
    assert.equal(reloaded.rank('fern'), 2);
    assert.equal(reloaded.balance, 84);
    mock.denied = false;
    const stages = Object.keys(campaign).slice(3, 9);
    stages.forEach((id) => assert.equal(reloaded.win(id, 3, 300), 46));
    assert.equal(reloaded.entitlement, 378);
    assert.equal(reloaded.balance, 360);
    for (const { id } of nursery.plants) {
      if (id !== 'fern') assert.equal(await reloaded.buy(id, 1), '');
      assert.equal(await reloaded.buy(id, 2), '');
      assert.match(await reloaded.buy(id, 3), /tối đa/);
    }
    assert.equal(reloaded.balance, 0);
    assert.equal(profile.get(legacyKey), legacy);
    assert.deepEqual(Object.keys(JSON.parse(profile.get(retroKey))).sort(), ['raincourt', 'version']);
    assert.equal(Object.keys(JSON.parse(profile.get(expansionKey))).length, 7);
    profile.set(nursery.saveKey, '{"version":1,"ranks":{"fern":4}}');
    assert.match(await reloaded.buy('fern', 1), /Không đọc/);
    assert.equal(reloaded.rank('fern'), 3);
    profile.set(expansionKey, '{"version":1,"moon-canal":{"stars":3,"fastest":260}}');
    assert.equal(new Save().unlocked('tidal-crossing'), false);
  } finally {
    if (previousStorage) Object.defineProperty(globalThis, 'localStorage', previousStorage);
    else delete globalThis.localStorage;
    if (previousMedia) Object.defineProperty(globalThis, 'matchMedia', previousMedia);
    else delete globalThis.matchMedia;
  }
});

test('rank snapshots change real damage and HP without contaminating fixed puzzle cards', () => {
  const scenario = durable(campaign.raincourt);
  const fernBase = scenario.cards.find(({ id }) => id === 'fern');
  for (const rank of [1, 2, 3]) {
    const card = rankedCard(fernBase, rank, nursery);
    assert.ok(Object.isFrozen(card));
    const garden = new Garden({ ...scenario, cards: [card] });
    const fern = put(garden, 'fern', 0, 1);
    finish(garden, garden.prep);
    const target = enemy(garden, 'walker', 0, 5.8);
    finish(garden, garden.prep + ticks(1));
    assert.equal(target.spec.hp - target.hp, [28, 30, 32][rank - 1]);
    assert.equal(fern.card.rank, rank);
  }
  const anchorBase = campaign['moon-canal'].cards.find(({ id }) => id === 'anchor');
  assert.equal(rankedCard(anchorBase, 3, nursery).hp, 389);
  assert.equal(rankedCard(anchorBase, 3, nursery).protectTiles, 2.35);
  assert.equal(campaign['dry-foot'].cards.find(({ id }) => id === 'anchor').hp, 330);
  assert.equal(fernBase.damage, 28);
});

test('tide slows recovery in flooded tiles only and an Anchor restores the normal rate', () => {
  const basis = durable(campaign['moon-canal']);
  const planted = (protectedByAnchor) => {
    const garden = new Garden(basis);
    const attacker = put(garden, 'fern', 1, 3);
    if (protectedByAnchor) put(garden, 'anchor', 1, 4);
    finish(garden, ticks(17) - 1);
    attacker.ready = garden.now + ticks(5);
    step(garden, 30);
    return { time: attacker.ready, flooded: garden.flooded(1, 3.5) };
  };
  assert.deepEqual(planted(true), { time: ticks(22) - 1, flooded: true });
  assert.deepEqual(planted(false), { time: ticks(22) + 8, flooded: true });
});

test('clearing every puzzle enemy still fails when the teaching objective is missed', () => {
  const garden = new Garden(campaign['dry-foot']);
  put(garden, 'fern', 2, 0);
  finish(garden, ticks(4));
  put(garden, 'fern', 2, 1);
  for (let i = 0; i < ticks(100) && !garden.result; i++) garden.step();
  assert.equal(garden.core, 3);
  assert.equal(garden.enemies.length, 0);
  assert.equal(garden.result, 'defeat');
  assert.equal(garden.puzzleFailure, campaign['dry-foot'].level.puzzle.objective);
});

test('Cá Kính shows its restrained pose when Gai Cuộn actually slows it', () => {
  const garden = new Garden(durable(campaign['glass-koi']));
  put(garden, 'bramble', 2, 4);
  finish(garden, garden.prep);
  const koi = enemy(garden, 'glass-koi', 2, 5.8);
  step(garden, 9);
  assert.ok(koi.slowedUntil > garden.now);
  step(garden, 14);
  assert.equal(enemyPose(koi, garden).clip, 'restrained');
  assert.equal(koi.rootedUntil, 0);
});
