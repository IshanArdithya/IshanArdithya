export const TURN_TIMING = Object.freeze({ player: 0, actionDuration: 700, bossDamage: 750,
  enemy: 1700, heroDamage: 2450, popupDuration: 850, finish: 3400, victoryFinish: 1700,
  assaultDuration: 4000, knightDuration: 3400, knightWalkDuration: 2200,
  fall: 950, endingIntro: 1500 });
export function turnPlayback(state) {
  const event = state.recent[0];
  if (!event || event.action === 'restart' || event.revision !== state.revision) return null;
  const enemyActs = state.status !== 'victory';
  const enemyDuration = !enemyActs ? TURN_TIMING.actionDuration
    : event.enemyAction === 'attack' ? TURN_TIMING.knightDuration
    : event.enemyAction === 'cast' ? TURN_TIMING.assaultDuration : TURN_TIMING.actionDuration;
  const heroDamageAt = TURN_TIMING.heroDamage + enemyDuration - TURN_TIMING.actionDuration;
  // A finishing blow knocks the loser down, then the ending card plays.
  const fallAt = state.status === 'victory' ? TURN_TIMING.bossDamage : state.status === 'defeat' ? heroDamageAt : null;
  const endingAt = fallAt === null ? null : fallAt + TURN_TIMING.fall;
  const settled = enemyActs ? heroDamageAt + TURN_TIMING.popupDuration + 100 : TURN_TIMING.victoryFinish;
  return { event, enemyActs, enemyDuration, heroDamageAt, fallAt, endingAt,
    duration: endingAt === null ? settled : Math.max(settled, endingAt + TURN_TIMING.endingIntro),
    playerPose: event.ultimatePhase === 'prepare' ? 'preparing' : { attack: 'attacking', ultimate: 'ultimate', guard: 'guarding', focus: 'charged', charge: 'charged' }[event.action],
    enemyPose: event.enemyAction };
}
