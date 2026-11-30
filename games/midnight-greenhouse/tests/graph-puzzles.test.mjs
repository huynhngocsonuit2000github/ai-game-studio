import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTrajectory } from '../dist/graph-expression.js';
import { GraphRound, graphTrials, hitRadius, phaseSeconds, planShot, shotSpeed } from '../dist/graph-puzzles.js';
import { GraphProgress } from '../dist/graph-progress.js';
import advancedRoutes from './graph-advanced-routes.json' with { type: 'json' };

const [straight, arch, split, mirror] = graphTrials;
const near = (actual, expected, epsilon = 1e-8) => assert.ok(Math.abs(actual - expected) < epsilon, `${actual} != ${expected}`);
const plan = (round, expression) => planShot(expression, round.live, round.trial.pot);
const ids = (shot) => shot.hits.map(({ id }) => id);

test('formula uses Vietnamese decimals, normal precedence, literal powers and finite constant division', () => {
  for (const [input, expected] of [
    ['+.25*x', 1], ['0,25*x', 1], ['-,25*x', -1], ['−x^2/8', -2],
    ['(-x)^2/8', 2], ['x^3/(2*16)', 2], ['2*x^0-2', 0],
    ['0*x + 1. - 1,', 0], ['x*2/(4+4)', 1], ['x*(10-x)/16', 1.5],
    ['8*x/4/2', 4], ['x-(2*x-3*x)', 8],
  ]) near(parseTrajectory(input).value(4), expected);
  assert.equal(parseTrajectory('('.repeat(12) + 'x' + ')'.repeat(12)).value(3), 3);
  assert.equal(parseTrajectory('+.000001').value(0), .000001);
  assert.equal(parseTrajectory(' '.repeat(79) + 'x').value(3), 3);
});

test('formula rejects malformed input, disallowed tokens, denominators, powers and structural bounds', () => {
  for (const input of [
    '', ' ', 'x;', 'x()', 'y', 'Math.pow(x,2)', 'x.constructor', '1e2*x', '2x', 'x2',
    'x^4', 'x^-1', 'x^+1', 'x^1.0', 'x^x', 'x^(1)', 'x^2^2', 'x^01',
    'x/0', 'x/(2-2)', 'x/(1+x)', 'x/x', 'x/(x-x+2)', 'x/(-0)',
    'x+1', 'x+.00000101', '1..2*x', '(x', 'x)', 'x +', 'x ** 2', '<img src=x>',
    '('.repeat(13) + 'x' + ')'.repeat(13), '-'.repeat(13) + 'x',
    'x+'.repeat(32) + 'x', ' '.repeat(80) + 'x',
  ]) assert.throws(() => planShot(input, []), Error, input);
});

test('full domain is bounded, including extrema between sample points and beyond the first board exit', () => {
  const peak = '10000.001*x*(8.025-x)/16.10015625';
  assert.ok(parseTrajectory(peak).value(4) < 10_000);
  assert.ok(parseTrajectory(peak).value(4.025) < 10_000);
  assert.throws(() => planShot(peak, []), /10.000/);
  assert.throws(() => planShot('1250.001*x', []), /10.000/);
  assert.throws(() => planShot('((((9999999999999999999*x)^3)^3)^3)^3', []), /10.000/);
  near(planShot('1250*x', []).stop.x, .0016);
  assert.equal(planShot('625*x*(8-x)', []).stop.kind, 'edge');
  near(planShot('25000*x/100', []).stop.x, .008);
});

test('trigonometry uses radian angles, accepts pi, and verifies tangent continuity and sampling', () => {
  near(parseTrajectory('sin(π*x/4)').value(2), 1);
  near(parseTrajectory('cos(pi*x/4)-1').value(4), -2);
  near(parseTrajectory('1,2*tan(x/8)').value(8), 1.2 * Math.tan(1));
  near(parseTrajectory('sin(x)^2').value(Math.PI / 2), 1);
  near(parseTrajectory('x/(2+cos(pi))').value(2), 2);
  near(parseTrajectory('sin(cos(x)-1)').value(Math.PI), Math.sin(-2));
  for (const problem of ['tan(x)', '0*tan(pi*x/8)', 'tan(x+pi/2)', 'tan(pi*x/16)', 'tan(x)/10000']) {
    assert.throws(() => planShot(problem, []), /gián đoạn/, problem);
  }
  for (const problem of ['cos(x)', 'sin x', 'sinh(x)', 'cos()', 'sin(x, 1)', 'x/cos(x)', 'sin.constructor(x)']) {
    assert.throws(() => planShot(problem, []), Error, problem);
  }
  assert.throws(() => planShot('sin(1000*x)', []), /dao động quá nhanh/);
  assert.ok(planShot('sin(50*x)', []).samples.length > 1_000);
});

test('all twelve advanced routes clear with their assigned shots and preserve each unique target', () => {
  assert.deepEqual(graphTrials.slice(4).map(({ id }) => id), advancedRoutes.map(({ id }) => id));
  for (const { id, shots, hits } of advancedRoutes) {
    const trial = graphTrials.find((entry) => entry.id === id);
    const round = new GraphRound(trial);
    const authored = trial.phases.flat();
    assert.equal(new Set(authored.map((target) => target.id)).size, authored.length, id);
    assert.equal(authored.length, hits.reduce((sum, count) => sum + count, 0), id);
    assert.ok(trial.phases.every((phase) => phase.length >= 6), id);
    assert.ok(plan(round, '0*x').hits.length < round.live.length, id);
    for (const [index, formula] of shots.entries()) {
      const trajectory = plan(round, formula);
      assert.equal(trajectory.hits.length, hits[index], id + ' ' + formula);
      assert.ok(round.fire(trajectory), id);
      round.step(2);
      if (round.transition) {
        assert.equal(round.canFire, false, id);
        round.step(phaseSeconds);
      }
    }
    assert.equal(round.result, 'win', id);
    assert.equal(round.ammo, 0, id);
  }
});

test('sweep orders pierced targets by crossing and only hits once, including a tangency', () => {
  const shot = planShot('0*x', [{ id: 4, x: 4, y: 0 }, { id: 2, x: 2, y: hitRadius }, { id: 1, x: 1, y: 0 }]);
  assert.deepEqual(ids(shot), [1, 2, 4]);
  near(shot.hits[0].x, 1 - hitRadius);
  near(shot.hits[1].x, 2);
  near(shot.stop.x, 8);
  for (let i = 1; i < shot.samples.length; i++) assert.ok(shot.samples[i].x - shot.samples[i - 1].x <= .025 + 1e-12);
});

test('obstacle and board exit stop the preview and win ties against target entries', () => {
  const pot = { left: 3, right: 4, bottom: -.2, top: .2 };
  const same = { id: 1, x: 3 + hitRadius, y: 0 };
  assert.deepEqual(planShot('0*x', [same], pot).stop, { kind: 'pot', x: 3, y: 0 });
  assert.deepEqual(ids(planShot('0*x', [same], pot)), []);
  const before = { ...same, id: 2, x: same.x - .002 };
  assert.deepEqual(ids(planShot('0*x', [same, before], pot)), [2]);
  assert.deepEqual(ids(planShot('0*x', [{ ...same, x: 8 + hitRadius }])), []);
  const exit = planShot('-0.5*x', split.phases[0]);
  assert.deepEqual(exit.stop, { kind: 'edge', x: 4, y: -2 });
  assert.deepEqual(ids(exit), [1]);
  near(planShot('0*x', arch.phases[0], arch.pot).stop.x, 2.65);
  const excursion = planShot('2.00000001*x*(8.025-x)/16.10015625', []);
  near(excursion.stop.y, 2);
  assert.ok(excursion.stop.x > 4 && excursion.stop.x < 4.0125);
});

test('all reference solves use the assigned ammo and the last shot resolves before its result', () => {
  for (const [trial, expressions] of [
    [straight, ['0.25*x']], [arch, ['x*(10-x)/16']],
    [split, ['−0,5*x', '0.25*x']], [split, ['0.25*x', '-0.5*x']],
    [mirror, ['0.25*x', '-x*(10-x)/16']],
  ]) {
    const round = new GraphRound(trial);
    for (const expression of expressions) {
      const preview = plan(round, expression);
      const cost = round.ammo;
      assert.ok(round.fire(preview));
      assert.equal(round.ammo, cost - 1);
      assert.equal(round.fire(preview), false);
      const duration = preview.stop.x / shotSpeed;
      round.step(duration - .001);
      assert.ok(round.shot);
      assert.equal(round.result, undefined);
      assert.equal(round.step(.002)[0].type, 'stop');
      if (round.transition) round.step(phaseSeconds);
    }
    assert.equal(round.result, 'win', trial.id);
    assert.equal(round.ammo, 0, trial.id);
  }
  const miss = new GraphRound(arch);
  assert.throws(() => plan(miss, 'x/x'));
  assert.equal(miss.ammo, 1);
  assert.ok(miss.fire(plan(miss, '0*x')));
  assert.equal(miss.ammo, 0);
  assert.deepEqual(miss.step(.5), []);
  assert.deepEqual(miss.step(.5).map(({ type }) => type), ['stop', 'lose']);
});

test('Cá Kính phase two waits for a fresh shot and restarting restores phase one', () => {
  const round = new GraphRound(mirror);
  assert.ok(round.fire(plan(round, '0.25*x')));
  const impacts = round.step(1.3);
  assert.deepEqual(impacts.map(({ id }) => id), [1, 2]);
  assert.equal(round.phase, 0);
  assert.equal(round.canFire, false);
  assert.deepEqual(round.step(.35).map(({ type }) => type), ['stop', 'phase']);
  assert.deepEqual(round.live.map(({ id }) => id), [3, 4, 5]);
  assert.equal(round.fire(plan(round, '-x*(10-x)/16')), false);
  assert.deepEqual(round.step(phaseSeconds).map(({ type }) => type), ['ready']);
  assert.equal(round.canFire, true);
  const replay = new GraphRound(mirror);
  assert.equal(replay.ammo, 2);
  assert.equal(replay.phase, 0);
  assert.deepEqual(replay.live.map(({ id }) => id), [1, 2]);
});

test('trajectory save merges valid IDs, keeps corrupt bytes, and retains a session on denied access', () => {
  let data = JSON.stringify({ version: 1, completed: ['graph-arch'] });
  const key = 'midnight-greenhouse.graph-puzzles.v1';
  const store = () => ({
    getItem(name) { assert.equal(name, key); return data; },
    setItem(name, value) { assert.equal(name, key); data = value; },
  });
  const progress = new GraphProgress(store);
  assert.equal(progress.refresh(), true);
  assert.equal(progress.cleared('graph-arch'), true);
  data = JSON.stringify({ version: 1, completed: ['graph-arch', 'graph-mirror'] });
  progress.clear('graph-straight');
  assert.deepEqual(JSON.parse(data).completed, ['graph-arch', 'graph-straight', 'graph-mirror']);
  data = JSON.stringify({ version: 1, completed: ['graph-arch', 'raincourt'] });
  const corrupt = new GraphProgress(store);
  assert.equal(corrupt.refresh(), false);
  assert.equal(corrupt.cleared('graph-arch'), false);
  corrupt.clear('graph-split');
  assert.equal(corrupt.cleared('graph-split'), true);
  assert.match(data, /raincourt/);
  assert.match(corrupt.message, /phiên/);
  const blocked = new GraphProgress(() => { throw new Error('Denied'); });
  blocked.clear('graph-mirror');
  assert.equal(blocked.cleared('graph-mirror'), true);
  assert.match(blocked.message, /phiên/);
  const readOnly = new GraphProgress(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('Quota'); },
  }));
  readOnly.clear('graph-straight');
  assert.equal(readOnly.cleared('graph-straight'), true);
  assert.match(readOnly.message, /Không lưu/);
});
