import { topContributors } from './engine.mjs';
import { AURA_FALLEN } from './fallen-source.mjs';

const seconds = ms => `${ms / 1000}s`;
const frame = (x, y, w, h, c = 4) => `M${x + c} ${y}h${w - 2 * c}v${c}h${c}v${h - 2 * c}h-${c}v${c}H${x + c}v-${c}h-${c}V${y + c}h${c}z`;
const gold = '#c8a76a';
const ivory = '#fff0cb';

export const ENDING_STYLE = `
    .ending-live .ending-stage { animation: ending-stage 1ms steps(1,start) var(--ending-at) 1 both; }
    .ending-live .ending-wash { animation: ending-wash 900ms ease-out var(--ending-at) 1 both; }
    .ending-live .ending-ribbon { animation: ending-ribbon 380ms cubic-bezier(.2,.8,.2,1) var(--ending-at) 1 both; }
    .ending-live .ending-title { animation: ending-title 520ms cubic-bezier(.16,.9,.3,1.25) calc(var(--ending-at) + 120ms) 1 both; }
    .ending-live .ending-subtitle { animation: ending-rise 420ms ease-out calc(var(--ending-at) + 420ms) 1 both; }
    .ending-live .ending-card { animation: ending-rise 460ms ease-out calc(var(--ending-at) + 680ms) 1 both; }
    .ending-live .ending-row { animation: ending-rise 360ms ease-out var(--row-at) 1 both; }
    .ending-glint { animation: ending-glint 4.8s ease-in-out infinite; }
    @keyframes ending-stage { from { opacity: 0; } to { opacity: 1; } }
    @keyframes ending-wash { from { opacity: 0; } to { opacity: 1; } }
    @keyframes ending-ribbon { from { opacity: 0; transform: scaleY(0); } to { opacity: 1; transform: scaleY(1); } }
    @keyframes ending-title { from { opacity: 0; transform: scale(1.35); } 60% { opacity: 1; } to { opacity: 1; transform: scale(1); } }
    @keyframes ending-rise { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes ending-glint { 0%,70%,100% { opacity: 0; transform: translateX(0); } 78% { opacity: .55; } 90% { opacity: 0; transform: translateX(180px); } }
    @media (prefers-reduced-motion: reduce) {
      .ending-stage,.ending-wash,.ending-ribbon,.ending-title,.ending-subtitle,.ending-card,.ending-row,.ending-glint { animation: none !important; }
      .ending-stage,.ending-wash { opacity: 1 !important; }
      .ending-glint { opacity: 0 !important; }
    }`;

function medal(rank, x, y) {
  const [rim, face, shine] = [['#8a6a2f', '#e9c46a', '#fff2b8'], ['#5d6878', '#c4ccd8', '#f4f7fb'], ['#6b3f22', '#c98a52', '#f3cfa6']][rank];
  return `<g transform="translate(${x} ${y})" aria-hidden="true">
      <path d="M3 0h4v1h2v2h1v4h-1v2H7v1H3V9H1V7H0V3h1V1h2z" fill="${rim}"/>
      <path d="M3 1h4v1h1v1h1v4H8v1H7v1H3V8H2V7H1V3h1V2h1z" fill="${face}"/>
      <path d="M3 2h2v1H3zM2 3h1v2H2z" fill="${shine}"/>
    </g>`;
}

/**
 * The finale shown after a finishing blow: a GTA-style wash and title, then a scorecard.
 * endingAt: ms when the card starts, or null to show the finished card immediately.
 */
export function renderEnding(state, text, endingAt = null) {
  if (state.status === 'active') return '';
  const victory = state.status === 'victory';
  const last = state.recent.find(event => event.encounter === state.encounter && event.action !== 'restart');
  const top = topContributors(state, 3);
  const accent = victory ? '#ebbb76' : '#e0485a';
  const title = victory ? 'DEMON SLAIN' : 'EXECUTED';
  const subtitle = victory ? 'FRIEREN HOLDS THE WALLS' : 'AURA THE GUILLOTINE TAKES THE WALLS';
  const live = endingAt !== null;
  const rowAt = index => live ? ` style="--row-at:${seconds(endingAt + 900 + index * 140)}"` : '';
  const stroke = 'stroke="#0b0f18" stroke-linejoin="round" paint-order="stroke"';
  // Lower-third scorecard: the flower strip under both fighters is the only space they never cover.
  const card = { x: 22, y: 310, w: 596, h: 44 };
  const column = 150, first = card.x + 146;
  const rows = top.length ? top.map(({ login, turns, damage }, index) => {
    const x = first + index * column;
    return `<g class="ending-row"${rowAt(index)} data-contributor="${index + 1}">
      ${index ? `<path d="M${x - 6} ${card.y + 12}h1v24h-1z" fill="#2c3646"/>` : ''}
      ${medal(index, x, card.y + 14)}
      ${text(x + 14, card.y + 23, `@${login.toUpperCase()}`, 11, index ? '#e6dcc4' : ivory, '', column - 24)}
      ${text(x + 14, card.y + 36, `${turns} ${turns === 1 ? 'TURN' : 'TURNS'} | ${damage} DMG`, 8, '#a9b4c4', '', column - 24)}
    </g>`;
  }).join('') : `<g class="ending-row"${rowAt(0)}>${text(first + column * 1.5, card.y + 29, 'NO TURNS RECORDED', 10, '#a9b4c4', 'text-anchor="middle"')}</g>`;
  // The Scales of Obedience weigh both souls; they tip toward whoever won.
  const scales = `<g transform="translate(${card.x + 10} ${card.y + 12})${victory ? '' : ' translate(22 0) scale(-1 1)'} translate(-100 -78)" shape-rendering="crispEdges" aria-hidden="true" data-effect="verdict-scales">${AURA_FALLEN.scalesTipped}</g>`;
  return `<g class="ending ${live ? 'ending-live' : ''}" data-battle-result="${state.status}"${live ? ` style="--ending-at:${seconds(endingAt)}"` : ''} role="img" aria-label="${victory ? 'Victory' : 'Defeat'}: ${title}">
  <defs>
      <linearGradient id="ending-ribbon-fill" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="#05070c" stop-opacity="0"/><stop offset=".22" stop-color="#05070c" stop-opacity=".82"/>
        <stop offset=".78" stop-color="#05070c" stop-opacity=".82"/><stop offset="1" stop-color="#05070c" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="ending-ribbon-edge" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stop-color="${accent}" stop-opacity="0"/><stop offset=".5" stop-color="${accent}" stop-opacity=".9"/><stop offset="1" stop-color="${accent}" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="ending-vignette" cx=".5" cy=".55" r=".75">
        <stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="${victory ? '#1a1206' : '#12030a'}" stop-opacity=".7"/>
      </radialGradient>
    </defs>
  <!-- Blend layers sit outside any group opacity, so they mix with the battlefield instead of an isolated layer. -->
  ${victory
    ? '<rect class="ending-wash" width="640" height="360" fill="#ffcf7a" fill-opacity=".14" style="mix-blend-mode:soft-light"/>'
    : '<rect class="ending-wash" width="640" height="360" fill="#808080" style="mix-blend-mode:saturation"/><rect class="ending-wash" width="640" height="360" fill="#5a0d1a" fill-opacity=".16"/>'}
  <rect class="ending-wash" width="640" height="360" fill="url(#ending-vignette)"/>
  <g class="ending-stage">
    <g transform="translate(0 146)"><g class="ending-ribbon">
      <rect x="0" y="-28" width="640" height="56" fill="url(#ending-ribbon-fill)"/>
      <rect x="0" y="-28" width="640" height="1" fill="url(#ending-ribbon-edge)"/>
      <rect x="0" y="27" width="640" height="1" fill="url(#ending-ribbon-edge)"/>
    </g></g>
    <g transform="translate(320 156)"><g class="ending-title" data-ending-title="${title}">
      ${text(0, 0, title, 40, accent, `text-anchor="middle" letter-spacing="3" stroke="#0b0f18" stroke-width="5" stroke-linejoin="round" paint-order="stroke"`, 420)}
    </g></g>
    <g class="ending-subtitle">${text(320, 170, subtitle, 9, '#d9d0bd', `text-anchor="middle" letter-spacing="1.6" ${stroke} stroke-width="2"`, 380)}</g>
    <g class="ending-card" data-scorecard="encounter-${state.encounter}">
      <path d="${frame(card.x - 2, card.y - 2, card.w + 4, card.h + 4, 6)}" fill="#05090f" opacity=".9"/>
      <path d="${frame(card.x, card.y, card.w, card.h, 4)}" fill="${gold}"/>
      <path d="${frame(card.x + 2, card.y + 2, card.w - 4, card.h - 4, 4)}" fill="#3d3328"/>
      <path d="${frame(card.x + 3, card.y + 3, card.w - 6, card.h - 6, 2)}" fill="#0d1520" opacity=".95"/>
      <path d="M${card.x + 8} ${card.y + 2}h${card.w - 16}v1H${card.x + 8}z" fill="${ivory}" opacity=".8"/>
      <defs><clipPath id="ending-card-clip"><path d="${frame(card.x + 3, card.y + 3, card.w - 6, card.h - 6, 2)}"/></clipPath></defs>
      <g clip-path="url(#ending-card-clip)"><path class="ending-glint" d="M${card.x - 30} ${card.y}h14l-16 ${card.h}h-14z" fill="#fff6dc"/></g>
      <path d="${frame(first + column - 62, card.y - 10, 112, 14, 3)}" fill="${gold}"/>
      <path d="${frame(first + column - 61, card.y - 9, 110, 12, 2)}" fill="#0d1520"/>
      ${text(first + column - 6, card.y, 'TOP CONTRIBUTORS', 7, '#e2cfa3', 'text-anchor="middle" letter-spacing="1.2"', 100)}
      ${scales}
      ${text(card.x + 38, card.y + 15, `ENCOUNTER ${String(state.encounter).padStart(3, '0')}`, 9, '#c9b48a', '', 96)}
      ${text(card.x + 38, card.y + 24, `${state.turn} ${state.turn === 1 ? 'TURN' : 'TURNS'} | ${victory ? 'VICTORY' : 'DEFEAT'}`, 7, '#8e99ab', '', 96)}
      ${last ? `${text(card.x + 10, card.y + 37, victory ? 'FINAL BLOW' : 'LAST STAND', 6, '#8e99ab', '', 40)}${text(card.x + 54, card.y + 37, `@${last.player.toUpperCase()}`, 9, accent, '', 80)}` : ''}
      <path d="M${first - 8} ${card.y + 8}h1v28h-1z" fill="#4a5568"/>
      ${rows}
    </g>
  </g>
</g>`;
}
