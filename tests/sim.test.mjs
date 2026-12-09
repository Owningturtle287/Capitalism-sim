import test from 'node:test';
import assert from 'node:assert/strict';
import { createWorld } from '../sim.mjs';

const advance = (world, days) => {
  for (let i = 0; i < days; i++) world.daily();
  return world.state;
};

test('a new world contains exactly two founders and no portable wealth or property', () => {
  const { state, audit } = createWorld();
  assert.equal(state.people.length, 2);
  assert.deepEqual(state.people.map(p => p.sex).sort(), ['female', 'male']);
  assert.equal(new Set(state.people.map(p => p.tribe)).size, 1);
  assert.equal(state.buildings.length, 0);
  assert.equal(state.firms.length, 0);
  assert.equal(state.tiles.filter(t => t.owner !== null).length, 0);
  assert.ok([...state.people, ...state.tribes].every(p => Object.values(p.inventory).every(n => n === 0)));
  assert.ok(state.tribes.every(t => !t.currency));
  assert.deepEqual(audit(), { money: 0, issued: 0, valid: true });
});

test('founders gather and share a shelter before agriculture, births, and markets', () => {
  const world = createWorld();
  const initialStock = world.state.tiles.map(t => t.stock);
  const state = advance(world, 1);
  assert.ok(state.people.every(p => p.action === 'Foraging' || p.action === 'Searching'));
  assert.ok(state.tiles.some((t, i) => t.stock < initialStock[i]));
  advance(world, 29);
  assert.equal(state.people[0].home, state.people[1].home);
  assert.equal(state.buildings.length, 1);
  assert.equal(state.tribes[0].phase, 'Agriculture');
  assert.ok(state.events.some(e => e.text.includes('first tool')));
  assert.equal(state.issued, 0);
  advance(world, 410);
  const child = state.people.find(p => p.parents.length === 2);
  assert.ok(child);
  assert.equal(child.home, state.people[0].home);
  assert.equal(state.issued, 0);
  advance(world, 2100);
  assert.ok(state.arrivals > 0);
  assert.ok(state.tribes[0].currency);
  assert.ok(state.firms.some(f => f.days > 0));
  assert.ok(state.people.some(p => p.earned > 0));
  assert.deepEqual(world.audit(), { money: state.issued, issued: state.issued, valid: true });
});

test('an established population conserves money and inventories as businesses hire', () => {
  const world = createWorld(1729, 48);
  let stableJobOnDayOff = false;
  for (let i = 0; i < 365; i++) {
    world.daily();
    const audit = world.audit();
    assert.equal(audit.money, audit.issued);
    assert.ok(audit.valid);
    assert.ok(world.state.firms.every(f => f.workers.length <= 4));
    if (world.state.people.some(p => p.alive && p.job && p.lastShift > 0 && p.lastShift < world.state.day)) {
      stableJobOnDayOff = true;
    }
  }
  assert.ok(stableJobOnDayOff);
  assert.ok(world.state.transactions.some(t => t.kind === 'Purchase food'));
  assert.ok(world.state.people.every(p => p.iq >= 55 && p.iq <= 145 && Object.keys(p.traits).length === 5));
});

test('same seed and actions reproduce results', () => {
  const a = createWorld(42);
  const b = createWorld(42);
  assert.deepEqual(advance(a, 120), advance(b, 120));
});

test('snapshot resumes exactly', () => {
  const a = createWorld(72);
  const b = createWorld();
  b.restore(JSON.parse(JSON.stringify(advance(a, 500))));
  a.daily();
  b.daily();
  assert.deepEqual(a.state, b.state);
});

test('version-one saves upgrade without replacing their residents, property, or money', () => {
  const a = createWorld(1729, 48);
  const legacy = JSON.parse(JSON.stringify(advance(a, 30)));
  delete legacy.founderStart;
  delete legacy.arrivals;
  for (const t of legacy.tribes) delete t.currency;
  for (const p of legacy.people) {
    for (const field of ['sex', 'partner', 'experience', 'ties', 'reason', 'jobSince', 'lastShift',
      'nextSearch', 'nextBusiness', 'nextChild', 'pregnancy']) delete p[field];
  }
  for (const f of legacy.firms) {
    for (const field of ['closed', 'idle', 'stockGoal']) delete f[field];
  }

  const migrated = createWorld();
  migrated.restore(legacy);
  assert.equal(migrated.state.founderStart, false);
  assert.equal(migrated.state.people.length, 48);
  assert.equal(migrated.state.issued, a.state.issued);
  assert.deepEqual(migrated.state.buildings, a.state.buildings);
  advance(migrated, 60);
  assert.deepEqual(migrated.audit(), { money: a.state.issued, issued: a.state.issued, valid: true });
});
