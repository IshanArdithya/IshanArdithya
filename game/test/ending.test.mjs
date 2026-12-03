import test from 'node:test';
import assert from 'node:assert/strict';
import { initialState, transition, migrateState, tallyContributors, topContributors } from '../engine.mjs';
import { renderScene, renderSection } from '../render.mjs';
import { turnPlayback } from '../playback.mjs';
import { FRIEREN_FALLEN, AURA_FALLEN, FALLEN_LAYOUT } from '../fallen-source.mjs';
import { fallKeyframes } from '../fallen.mjs';

const roll = (min, max) => max === 10 ? 1 : min;
const take = (state, action, login, issue = state.revision + 1) =>
  transition(state, { encounter: state.encounter, revision: state.revision, action }, { issue, login }, roll).state;

test('contributors count turns and damage for the current encounter only', () => {
  let state = take(initialState(), 'focus', 'alpha');
  state = take(state, 'attack', 'beta');
  state = take(state, 'attack', 'alpha');
  // Aura guards a focused attack, so beta's 14 lands as 7.
  assert.deepEqual(state.contributors, { alpha: { turns: 2, damage: 5 }, beta: { turns: 1, damage: 7 } });
  const ended = take({ ...state, bossHp: 1 }, 'attack', 'gamma');
  assert.equal(ended.status, 'victory');
  const restarted = take(ended, 'restart', 'delta');
  assert.deepEqual(restarted.contributors, {}, 'Play Again starts a fresh scorecard and is not a battle turn');
  assert.equal(restarted.players.delta, 1, 'lifetime turns still count Play Again');
});

test('top contributors rank by turns, then damage, then login', () => {
  const state = { ...initialState(), contributors: {
    zed: { turns: 3, damage: 10 }, amy: { turns: 3, damage: 10 }, bob: { turns: 3, damage: 22 }, cat: { turns: 5, damage: 0 }, dan: { turns: 1, damage: 99 } } };
  assert.deepEqual(topContributors(state).map(entry => entry.login), ['cat', 'bob', 'amy']);
});

test('version 6 saves rebuild the current scorecard from the event log', () => {
  const events = [
    { encounter: 5, action: 'attack', player: 'old', damage: 6 },
    { encounter: 6, action: 'restart', player: 'opener', damage: 0 },
    { encounter: 6, action: 'attack', player: 'a', damage: 5 },
    { encounter: 6, action: 'focus', player: 'b', damage: 0 },
    { encounter: 6, action: 'attack', player: 'a', damage: 9 },
  ];
  const saved = { ...initialState(), version: 6, encounter: 6, revision: 5, turn: 3 };
  delete saved.contributors;
  const upgraded = migrateState(saved, events);
  assert.equal(upgraded.version, 7);
  assert.equal(upgraded.revision, 5, 'upgrading keeps current issue links valid');
  assert.deepEqual(upgraded.contributors, { a: { turns: 2, damage: 14 }, b: { turns: 1, damage: 0 } });
  assert.deepEqual(tallyContributors([{ encounter: 1, action: 'attack', player: 'not a login', damage: 4 }], 1), {});
  const withoutLog = { ...saved };
  assert.deepEqual(migrateState(withoutLog).contributors, {}, 'falls back to recent turns when no log is given');
});

test('a finishing blow knocks the loser down, then shows the ending card', () => {
  let state = take(initialState(), 'focus', 'alpha');
  state = take(state, 'attack', 'beta');
  const win = take({ ...state, bossHp: 1 }, 'attack', 'roscoe-sincero-sys');
  const svg = renderScene(win);
  const playback = turnPlayback(win);
  assert.match(svg, /data-fall="aura" style="--fall-at:0.75s"/);
  assert.match(svg, /data-pose-detail="lying"/);
  assert.match(svg, /data-effect="scales-tipped-to-frieren"/);
  assert.match(svg, /data-effect="demon-dissolve"/);
  assert.match(svg, new RegExp(`--ending-at:${playback.endingAt / 1000}s`));
  // Chrome turns a delay like 1.7s into 1699.999…ms, so a 1ms switch can finish at progress 0.9999…;
  // steps(1,end) would round that back to the hidden start value. Switches must jump at the start.
  assert.doesNotMatch(svg, /1ms steps\(1,end\)/);
  assert.match(svg, /data-battle-result="victory"/);
  assert.match(svg, /data-ending-title="DEMON SLAIN"/);
  assert.match(svg, /data-lettering="FRIEREN HOLDS THE WALLS"/);
  assert.match(svg, /data-lettering="1 TURN \| 7 DMG"/);
  assert.match(svg, /data-fallen-layer="sword"/);
  assert.match(svg, /data-lettering="@ROSCOE-SINCERO-SYS"/, 'logins are shown in the HUD capitals');
  assert.match(svg, /data-lettering="FINAL BLOW"/);
  assert.match(svg, /data-lettering="TOP CONTRIBUTORS"/);
  assert.equal((svg.match(/data-contributor="/g) || []).length, 3);
  assert.doesNotMatch(svg, /data-fall="frieren"/);
  assert.match(svg, /Top contributors: 1\. @beta, 1 turn, 7 damage; 2\. @roscoe-sincero-sys, 1 turn, 5 damage; 3\. @alpha, 1 turn, 0 damage\./);
});

test('defeat lays Frieren down and plays the executed card', () => {
  const lose = take({ ...initialState(), heroHp: 1, bossUltimatePrepared: true }, 'attack', 'visitor');
  const svg = renderScene(lose);
  assert.match(svg, /data-fall="frieren" style="--fall-at:5.75s"/);
  assert.match(svg, /data-effect="flower-field"/);
  assert.match(svg, /data-fallen-layer="shadow"/);
  // Eyes stay open and blinking until the killing hit; they close only when the fall starts.
  const standing = svg.slice(svg.indexOf('class="fall-standing"'), svg.indexOf('class="fall-lying"'));
  assert.match(standing, /class="blink" data-eyes="closed"/);
  assert.match(standing, /class="fall-eyes" data-eyes="closed-on-hit"/);
  assert.doesNotMatch(standing, /<g data-eyes="closed">/);
  assert.match(svg, /\.falling \.fall-eyes \{ animation: fall-eyes 1ms steps\(1,start\) var\(--fall-at\)/);
  assert.match(svg, /data-ending-title="EXECUTED"/);
  assert.match(svg, /data-lettering="LAST STAND"/);
  assert.match(svg, /mix-blend-mode:saturation/);
  assert.match(svg, /data-pose="aura-ready"/, 'the winner stays standing');
});

test('still images show the lying pose and the finished card without playback', () => {
  const lose = take({ ...initialState(), heroHp: 1 }, 'attack', 'visitor');
  const svg = renderScene(lose, { animate: false });
  assert.doesNotMatch(svg, /class="falling"|class="ending ending-live"|style="--fall-at|style="--ending-at/);
  assert.match(svg, /data-battle-result="defeat"/);
  assert.match(svg, /\.fall-standing \{ opacity: 0; \}/);
  for (const name of ['fall-standing', 'fall-lying', 'ending-stage', 'ending-wash'])
    assert.match(svg, new RegExp(`prefers-reduced-motion: reduce\\)[^@]*\\.${name}`), `${name} has a reduced-motion rule`);
  assert.equal(renderScene(initialState()).includes('data-battle-result'), false);
});

test('fallen sprites stay on the pixel grid and line up with the fall', () => {
  for (const markup of [...Object.values(FRIEREN_FALLEN), ...Object.values(AURA_FALLEN)]) {
    assert.doesNotMatch(markup, /<image|data:/);
    for (const [, d] of markup.matchAll(/ d="([^"]+)"/g)) assert.doesNotMatch(d, /\./, 'whole-pixel coordinates only');
    for (const [, x, y] of markup.matchAll(/M(-?\d+) (-?\d+)/g)) {
      assert.ok(+x >= 0 && +x < 128 && +y >= 0 && +y < 96, 'inside the 128 × 96 sprite canvas');
    }
  }
  for (const [name, { turn }] of Object.entries(FALLEN_LAYOUT)) {
    const frames = fallKeyframes(name);
    assert.match(frames, new RegExp(`63%,100% \\{ transform: [^}]*rotate\\(${turn}deg\\)`));
  }
});

test('the README names the encounter scorecard after an ending', () => {
  let state = take(initialState(), 'focus', 'alpha');
  state = take({ ...state, bossHp: 1 }, 'attack', 'beta');
  const section = renderSection(state);
  assert.match(section, /Top contributors this encounter: 1\. <a href="https:\/\/github.com\/beta">@beta<\/a> \(1 turn, 7 damage\) 2\. <a href="https:\/\/github.com\/alpha">@alpha<\/a> \(1 turn, 0 damage\)<\/p>/);
  assert.doesNotMatch(renderSection(initialState()), /Top contributors this encounter/);
});
