import test from 'node:test';
import assert from 'node:assert/strict';
import { visitAt, clockAt, END_HOUR, HANDOVER_HOUR, handovers, chooseRoute } from './model.js';

test('Friday in sun makes the exact shoulder-only exchange fit', () => {
  const state = visitAt(HANDOVER_HOUR);
  assert.equal(state.weekday, 'Friday');
  assert.equal(state.value, '15:00');
  assert.equal(state.headroom, 2.5);
  assert.equal(state.shoulderDestination, 'algae');
  assert.equal(state.backDestination, 'clinic');
  assert.equal(state.active, true);
});

test('the same time in cloud changes both the available energy and the route', () => {
  const state = visitAt(HANDOVER_HOUR, 'cloud');
  assert.ok(state.headroom >= 5);
  assert.equal(state.shoulderDestination, 'algae');
  assert.equal(state.backDestination, 'algae');
});

test('capacity never assigns a configuration above its heat budget', () => {
  assert.equal(chooseRoute(-0.1).name, 'Neither panel');
  assert.equal(chooseRoute(3).name, 'Back only');
  for (const condition of ['sun', 'cloud']) {
    for (let hour = 0; hour < END_HOUR; hour += 0.25) {
      const state = visitAt(hour, condition);
      assert.ok(state.route.heat <= state.headroom + 1e-8);
      if (state.active) assert.ok(state.shoulderDestination !== 'off' && state.backDestination !== 'off');
    }
  }
});

test('both weather conditions wake Lin on Saturday at the agreed time', () => {
  assert.equal(clockAt(END_HOUR).value, '18:00');
  for (const condition of ['sun', 'cloud']) {
    const state = visitAt(END_HOUR, condition);
    assert.equal(state.day, 3);
    assert.equal(state.active, false);
    assert.equal(state.phase, 'return');
  }
  assert.ok(handovers('sun').length > handovers('cloud').length);
});
