import { FRIEREN_FALLEN, AURA_FALLEN, FALLEN_LAYOUT } from './fallen-source.mjs';
import { TURN_TIMING as T } from './playback.mjs';

// Everything here is drawn in sprite pixels (inside each character's scale(2) group),
// so motion stays on the same pixel grid as the artwork.
const FEET = [64, 91];
const seconds = ms => `${ms / 1000}s`;
const round = value => Number(value.toFixed(2));

// The standing sprite tips over around an anchor that slides from the feet to the quarter-turn
// pivot. At the end it lines up exactly with the composed lying sprite, which then replaces it.
export function fallKeyframes(name) {
  const { pivot: [px, py], turn } = FALLEN_LAYOUT[name];
  const frames = [`0%,16% { transform: translate(${FEET[0]}px,${FEET[1]}px) rotate(0deg) translate(${-FEET[0]}px,${-FEET[1]}px); }`];
  for (let step = 1; step <= 8; step++) {
    const t = step / 8;
    const ax = round(FEET[0] + (px - FEET[0]) * t), ay = round(FEET[1] + (py - FEET[1]) * t);
    const at = step === 8 ? '63%,100%' : `${round(16 + 47 * t)}%`;
    frames.push(`${at} { transform: translate(${ax}px,${ay}px) rotate(${round(turn * t * t)}deg) translate(${-ax}px,${-ay}px); }`);
  }
  return `@keyframes fall-turn-${name} { ${frames.join(' ')} }`;
}

export const FALL_STYLE = `
    .fall-standing { opacity: 0; }
    .fall-dust,.scales-level,.scales-tilting,.fall-eyes { opacity: 0; }
    .falling .fall-eyes { animation: fall-eyes 1ms steps(1,start) var(--fall-at) 1 both; }
    .falling .fall-standing { animation: fall-standing ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-lying { animation: fall-lying ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-recoil-left { animation: fall-recoil-left ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-recoil-right { animation: fall-recoil-right ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-turn-frieren { animation: fall-turn-frieren ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-turn-aura { animation: fall-turn-aura ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-bounce { animation: fall-bounce ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-clatter { animation: fall-clatter ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .fall-dust { animation: fall-dust ${T.fall}ms ease-out var(--fall-at) 1 both; }
    .falling .scales-level { animation: scales-level ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .scales-tilting { animation: scales-tilting ${T.fall}ms linear var(--fall-at) 1 both; }
    .falling .scales-tipped { animation: scales-tipped ${T.fall}ms linear var(--fall-at) 1 both; }
    .demon-mote { opacity: 0; animation: demon-mote 3.2s ease-out infinite backwards; }
    .fall-bloom { animation: fall-bloom 420ms steps(3,end) 1 both; }
    @keyframes fall-eyes { from { opacity: 0; } to { opacity: 1; } }
    @keyframes fall-standing { 0%,62% { opacity: 1; } 63%,100% { opacity: 0; } }
    @keyframes fall-lying { 0%,62% { opacity: 0; } 63%,100% { opacity: 1; } }
    @keyframes fall-recoil-left { 0%,16%,100% { transform: translateX(0); } 4% { transform: translateX(-2px); } 8% { transform: translateX(1px); } 12% { transform: translateX(-1px); } }
    @keyframes fall-recoil-right { 0%,16%,100% { transform: translateX(0); } 4% { transform: translateX(2px); } 8% { transform: translateX(-1px); } 12% { transform: translateX(1px); } }
    @keyframes fall-bounce { 0%,63%,77%,88%,100% { transform: translateY(0); animation-timing-function: ease-out; } 70% { transform: translateY(-3px); animation-timing-function: ease-in; } 83% { transform: translateY(-1px); animation-timing-function: ease-in; } }
    @keyframes fall-clatter { 0%,66% { transform: translate(0,-4px); } 73%,84%,100% { transform: translate(0,0); } 79% { transform: translate(1px,-2px); } }
    @keyframes fall-dust { 0%,62% { opacity: 0; transform: translate(0,0); } 67% { opacity: .9; } 100% { opacity: 0; transform: translate(var(--dust-x),-3px); } }
    @keyframes scales-level { 0%,62% { opacity: 0; } 63%,71% { opacity: 1; } 72%,100% { opacity: 0; } }
    @keyframes scales-tilting { 0%,71% { opacity: 0; } 72%,78% { opacity: 1; } 79%,85% { opacity: 0; } 86%,91% { opacity: 1; } 92%,100% { opacity: 0; } }
    @keyframes scales-tipped { 0%,78% { opacity: 0; } 79%,85% { opacity: 1; } 86%,91% { opacity: 0; } 92%,100% { opacity: 1; } }
    @keyframes demon-mote { 0% { opacity: 0; transform: translate(0,0); } 15% { opacity: .85; } 100% { opacity: 0; transform: translate(var(--drift),-18px); } }
    @keyframes fall-bloom { from { opacity: 0; transform: translateY(2px); } to { opacity: 1; transform: translateY(0); } }
    ${fallKeyframes('frieren')}
    ${fallKeyframes('aura')}
    @media (prefers-reduced-motion: reduce) {
      .fall-standing,.fall-lying,.fall-recoil-left,.fall-recoil-right,.fall-turn-frieren,.fall-turn-aura,.fall-bounce,.fall-clatter,.fall-dust,.scales-level,.scales-tilting,.scales-tipped,.demon-mote,.fall-bloom,.fall-eyes { animation: none !important; }
      .fall-standing,.fall-dust,.scales-level,.scales-tilting,.demon-mote { opacity: 0 !important; }
      .fall-lying,.scales-tipped,.fall-bloom { opacity: 1 !important; }
    }`;

function dust(points) {
  return points.map(([x, y, drift]) => `<g class="fall-dust" style="--dust-x:${drift}px">
      <path d="M${x} ${y}h2v1h-2zM${x + Math.round(drift / 2)} ${y - 2}h1v1h-1zM${x - Math.round(drift / 4)} ${y - 1}h1v1h-1z" fill="#d9d1b6"/>
      <path d="M${x + 1} ${y - 1}h1v1h-1z" fill="#a59d84"/>
    </g>`).join('');
}

// Frieren's favourite spell makes a field of flowers; a few bloom beside her after she falls.
function flowers(start) {
  const spots = [[14, 88, '#8fb3ff'], [24, 92, '#c6d8ff'], [72, 92, '#8fb3ff'], [92, 89, '#a9c4ff'], [104, 93, '#c6d8ff']];
  return spots.map(([x, y, petal], index) => `<g class="fall-bloom" style="animation-delay:${seconds(start + index * 140)}">
      <path d="M${x} ${y + 1}h1v2h-1z" fill="#3e6b3d"/>
      <path d="M${x} ${y - 2}h1v1h-1zM${x - 1} ${y - 1}h1v1h-1zM${x + 1} ${y - 1}h1v1h-1zM${x} ${y}h1v1h-1z" fill="${petal}"/>
      <path d="M${x} ${y - 1}h1v1h-1z" fill="#fff4ce"/>
    </g>`).join('');
}

// Slain demons crumble into motes; these drift up from Aura's body for as long as the ending shows.
function motes(start) {
  const spots = [[30, 66, -2], [38, 52, 1], [48, 62, -1], [58, 60, 2], [66, 66, -2], [74, 58, 1], [82, 62, 2], [90, 60, -1], [70, 74, 1], [52, 72, 2], [40, 70, -1], [86, 72, 1]];
  return spots.map(([x, y, drift], index) => `<path class="demon-mote" style="--drift:${drift}px;animation-delay:${seconds(start + index * 270)}" d="M${x} ${y}h${index % 3 ? 1 : 2}v1h-${index % 3 ? 1 : 2}z" fill="${['#f4e8ff', '#c9a6ff', '#ffd0ec'][index % 3]}"/>`).join('');
}

/**
 * standing: the upright sprite markup (already in sprite pixels).
 * fallAt: ms when the killing blow lands, or null for a still image of the lying pose.
 */
export function frierenFallen(standing, fallAt = null) {
  const settle = (fallAt ?? -T.fall) + T.fall;
  return `<g class="${fallAt === null ? '' : 'falling'}" data-fall="frieren"${fallAt === null ? '' : ` style="--fall-at:${seconds(fallAt)}"`}>
    <g class="fall-standing"><g class="fall-recoil-left"><g class="fall-turn-frieren">${standing}</g></g></g>
    <g class="fall-lying" data-pose-detail="lying">
      <g data-fallen-layer="shadow">${FRIEREN_FALLEN.shadow}</g>
      <g class="fall-clatter" data-fallen-layer="staff">${FRIEREN_FALLEN.staff}</g>
      <g class="fall-bounce">
        <g data-fallen-layer="tail">${FRIEREN_FALLEN.tail}</g>
        <g data-fallen-layer="body">${FRIEREN_FALLEN.body}</g>
      </g>
      ${dust([[16, 90, -4], [40, 91, -2], [78, 91, 3]])}
      <g data-effect="flower-field">${flowers(settle + 300)}</g>
    </g>
  </g>`;
}

export function auraFallen(standing, fallAt = null) {
  const settle = (fallAt ?? -T.fall) + T.fall;
  return `<g class="${fallAt === null ? '' : 'falling'}" data-fall="aura"${fallAt === null ? '' : ` style="--fall-at:${seconds(fallAt)}"`}>
    <g class="fall-standing"><g class="fall-recoil-right"><g class="fall-turn-aura">${standing}</g></g></g>
    <g class="fall-lying" data-pose-detail="lying">
      <g data-fallen-layer="scales" data-effect="scales-tipped-to-frieren">
        <g class="scales-level">${AURA_FALLEN.scalesLevel}</g>
        <g class="scales-tilting">${AURA_FALLEN.scalesTilting}</g>
        <g class="scales-tipped">${AURA_FALLEN.scalesTipped}</g>
      </g>
      <g data-fallen-layer="shadow">${AURA_FALLEN.shadow}</g>
      <g class="fall-clatter" data-fallen-layer="sword">${AURA_FALLEN.sword}</g>
      <g class="fall-bounce"><g data-fallen-layer="body">${AURA_FALLEN.body}</g></g>
      ${dust([[24, 90, -4], [56, 90, 2], [94, 91, 4]])}
      <g data-effect="demon-dissolve">${motes(settle + 200)}</g>
    </g>
  </g>`;
}
