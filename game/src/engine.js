// MOONFERRY — pure match engine (no DOM), so Node tests can soak it.
import { CARD_BY_ID, CARDS, RIVALS } from './cards.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(arr, rng) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

let uid = 1;
export function inst(cardId) {
  return { uid: uid++, cardId };
}

export function rivalDeck(rivalIndex, rng) {
  const rival = RIVALS[rivalIndex];
  const suited = CARDS.filter((c) => c.suit === rival.deckSuit).map((c) => c.id);
  const others = CARDS.filter((c) => c.suit !== rival.deckSuit).map((c) => c.id);
  const deck = [];
  // Two copies of the rival's suit, one splash of everything else,
  // trimmed to 24 — later rivals keep their expensive cards.
  for (const id of suited) deck.push(id, id);
  for (const id of shuffle(others, rng).slice(0, 10)) deck.push(id);
  return shuffle(deck.slice(0, 24), rng);
}

export function synergyBonus(card, water, side, state) {
  let bonus = 0;
  if (card.suit === 'shell' && water >= 2) bonus = 2;
  else if (card.suit === 'kelp') bonus = Math.min(water, 2);
  else if (card.suit === 'pearl' && water <= 1) bonus = 2;
  else if (card.suit === 'storm') bonus = water >= 3 ? 3 : water === 2 ? 1 : 0;
  if (side === 'player' && state.charms.includes('deep-keel') &&
      (card.suit === 'shell' || card.suit === 'storm') && bonus > 0) bonus += 1;
  if (side === 'rival' && state.rivalIndex === 4 && card.suit === 'storm' && bonus > 0) bonus += 1;
  return bonus;
}

export function lanePower(state, laneIndex, side) {
  const lane = state.lanes[laneIndex];
  const mine = lane[side];
  const theirs = lane[side === 'player' ? 'rival' : 'player'];
  const raw = (list) => list.reduce((sum, p) => {
    const card = CARD_BY_ID[p.cardId];
    return sum + card.power + synergyBonus(card, lane.water, side, state);
  }, 0);
  let total = raw(mine);
  const otherTotal = theirs.reduce((sum, p) => {
    const card = CARD_BY_ID[p.cardId];
    const otherSide = side === 'player' ? 'rival' : 'player';
    return sum + card.power + synergyBonus(card, lane.water, otherSide, state);
  }, 0);
  for (const p of mine) {
    if (CARD_BY_ID[p.cardId].effect === 'surge' && total < otherTotal) total += 2;
  }
  return total;
}

export function createMatch({ deckIds, rivalIndex, charms = [], playerHull = 20, maxHull = 20, seed = 1 }) {
  const rng = makeRng(seed);
  const rival = RIVALS[rivalIndex];
  const state = {
    rng, rivalIndex, charms: [...charms],
    round: 1, phase: 'player', winner: null,
    player: { hull: playerHull, maxHull, energy: 0, hand: [], deck: shuffle(deckIds, rng).map(inst), discard: [] },
    rival: { hull: rival.hull, maxHull: rival.hull, energy: 0, hand: [], deck: rivalDeck(rivalIndex, rng).map(inst), discard: [] },
    lanes: [
      { water: 0, player: [], rival: [] },
      { water: rivalIndex === 2 ? 3 : 1, player: [], rival: [] },
      { water: rivalIndex === 4 ? 3 : 2, player: [], rival: [] },
    ],
    log: [`${rival.name} waits at the far bank. “${rival.quote}”`],
    intent: '',
    stats: { lanesWon: 0, lanesLost: 0, damageDealt: 0, damageTaken: 0, cardsPlayed: 0 },
  };
  draw(state, 'player', 5);
  draw(state, 'rival', 5);
  startRound(state, true);
  return state;
}

export function draw(state, side, n) {
  const s = state[side];
  for (let i = 0; i < n; i++) {
    if (s.hand.length >= 8) return;
    if (!s.deck.length) {
      if (!s.discard.length) return;
      s.deck = shuffle(s.discard, state.rng);
      s.discard = [];
    }
    s.hand.push(s.deck.pop());
  }
}

function energyFor(state, side) {
  let e = 3 + Math.min(state.round - 1, 4);
  if (side === 'rival' && state.rivalIndex === 3) e += 1;
  if (side === 'player' && state.round === 1 && state.charms.includes('tide-compass')) e += 1;
  return e;
}

export function startRound(state, first = false) {
  state.phase = 'player';
  state.player.energy = energyFor(state, 'player');
  state.rival.energy = energyFor(state, 'rival');
  if (!first) {
    draw(state, 'player', 2 + (state.charms.includes('second-oar') ? 1 : 0));
    draw(state, 'rival', 2);
  }
  state.intent = planIntent(state);
}

export function canPlay(state, side, handIndex, laneIndex) {
  const s = state[side];
  const held = s.hand[handIndex];
  if (!held) return false;
  const card = CARD_BY_ID[held.cardId];
  return card.cost <= s.energy && state.lanes[laneIndex][side].length < 4;
}

export function playCard(state, side, handIndex, laneIndex) {
  if (!canPlay(state, side, handIndex, laneIndex)) return null;
  const s = state[side];
  const [held] = s.hand.splice(handIndex, 1);
  const card = CARD_BY_ID[held.cardId];
  s.energy -= card.cost;
  state.lanes[laneIndex][side].push(held);
  if (side === 'player') state.stats.cardsPlayed += 1;
  applyEffect(state, side, card, laneIndex);
  return card;
}

function applyEffect(state, side, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const who = side === 'player' ? 'You' : RIVALS[state.rivalIndex].name.split(' ')[0];
  switch (card.effect) {
    case 'flood':
      lane.water = Math.min(3, lane.water + 1);
      state.log.push(`${who} floods lane ${laneIndex + 1} to water ${lane.water}.`);
      break;
    case 'drain':
      lane.water = Math.max(0, lane.water - 1);
      state.log.push(`${who} drains lane ${laneIndex + 1} to water ${lane.water}.`);
      break;
    case 'draw': draw(state, side, 1); break;
    case 'pearl': state[side].energy += 1; break;
    case 'mend':
      state[side].hull = Math.min(state[side].maxHull, state[side].hull + 2);
      break;
    case 'calm':
      for (const l of state.lanes) l.water += Math.sign(1 - l.water);
      state.log.push(`${who} calms the river toward water 1.`);
      break;
    default: break;
  }
}

// The rival plans openly: intent text is derived from the real plan, so the
// player can counter-flood or abandon a lane. Skill = how greedily it
// values synergy and lane wins over raw power.
export function planRival(state) {
  const rival = RIVALS[state.rivalIndex];
  const sim = {
    energy: state.rival.energy,
    hand: state.rival.hand.map((h, i) => ({ ...h, handIndex: i })),
    lanes: state.lanes.map((l) => ({ water: l.water, rival: [...l.rival], player: [...l.player] })),
  };
  const plays = [];
  for (;;) {
    let best = null;
    for (const held of sim.hand) {
      const card = CARD_BY_ID[held.cardId];
      if (card.cost > sim.energy) continue;
      for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
        if (sim.lanes[laneIndex].rival.length >= 4) continue;
        const waterAfter = card.effect === 'flood' ? Math.min(3, sim.lanes[laneIndex].water + 1)
          : card.effect === 'drain' ? Math.max(0, sim.lanes[laneIndex].water - 1)
          : sim.lanes[laneIndex].water;
        const value = card.power + synergyBonus(card, waterAfter, 'rival', state) * (0.5 + rival.skill);
        const playerPower = lanePower(state, laneIndex, 'player');
        const rivalPower = sim.lanes[laneIndex].rival.reduce((sum, p) => {
          const c = CARD_BY_ID[p.cardId];
          return sum + c.power + synergyBonus(c, sim.lanes[laneIndex].water, 'rival', state);
        }, 0);
        const flip = rivalPower <= playerPower && rivalPower + value > playerPower ? 4 * rival.skill : 0;
        const score = value + flip - card.cost * 0.4 + state.rng() * (1 - rival.skill) * 3;
        if (!best || score > best.score) best = { held, laneIndex, score };
      }
    }
    if (!best) break;
    const card = CARD_BY_ID[best.held.cardId];
    sim.energy -= card.cost;
    sim.hand = sim.hand.filter((h) => h.uid !== best.held.uid);
    sim.lanes[best.laneIndex].rival.push(best.held);
    if (card.effect === 'flood') sim.lanes[best.laneIndex].water = Math.min(3, sim.lanes[best.laneIndex].water + 1);
    if (card.effect === 'drain') sim.lanes[best.laneIndex].water = Math.max(0, sim.lanes[best.laneIndex].water - 1);
    plays.push({ uid: best.held.uid, laneIndex: best.laneIndex });
    if (plays.length >= 5) break;
  }
  return plays;
}

const LANE_SHORT = ['the Shallows', 'the Channel', 'the Deep'];
export function planIntent(state) {
  const plays = planRival(state);
  state.rivalPlan = plays;
  if (!plays.length) return `${RIVALS[state.rivalIndex].name} watches the water and holds.`;
  const lanesHit = [...new Set(plays.map((p) => LANE_SHORT[p.laneIndex]))];
  const floods = plays.some((p) => {
    const held = state.rival.hand.find((h) => h.uid === p.uid);
    return held && CARD_BY_ID[held.cardId].effect === 'flood';
  });
  return `Intent: contest ${lanesHit.join(' and ')}${floods ? ', and raise the water' : ''} (${plays.length} card${plays.length > 1 ? 's' : ''}).`;
}

export function rivalTurn(state) {
  const plan = state.rivalPlan && state.rivalPlan.length ? state.rivalPlan : planRival(state);
  const played = [];
  for (const step of plan) {
    const handIndex = state.rival.hand.findIndex((h) => h.uid === step.uid);
    if (handIndex === -1) continue;
    const card = playCard(state, 'rival', handIndex, step.laneIndex);
    if (card) played.push({ card, laneIndex: step.laneIndex });
  }
  // Spend leftover pearls on anything still playable.
  for (;;) {
    const idx = state.rival.hand.findIndex((h) => CARD_BY_ID[h.cardId].cost <= state.rival.energy);
    if (idx === -1) break;
    const laneIndex = [0, 1, 2].find((l) => state.lanes[l].rival.length < 4);
    if (laneIndex === undefined) break;
    const card = playCard(state, 'rival', idx, laneIndex);
    if (!card) break;
    played.push({ card, laneIndex });
  }
  return played;
}

export function resolveRound(state) {
  const results = [];
  let playerLanes = 0;
  for (let laneIndex = 0; laneIndex < 3; laneIndex++) {
    const p = lanePower(state, laneIndex, 'player');
    const r = lanePower(state, laneIndex, 'rival');
    let damage = 0;
    let winner = 'tie';
    if (p > r) {
      winner = 'player';
      damage = Math.min(6, 2 + Math.floor((p - r) / 3));
      state.rival.hull -= damage;
      state.stats.lanesWon += 1;
      state.stats.damageDealt += damage;
      playerLanes += 1;
      if (state.lanes[laneIndex].player.some((c) => CARD_BY_ID[c.cardId].effect === 'bounty')) {
        state.player.hull = Math.min(state.player.maxHull, state.player.hull + 2);
      }
    } else if (r > p) {
      winner = 'rival';
      damage = Math.min(6, 2 + Math.floor((r - p) / 3));
      if (state.charms.includes('salt-ward')) damage = Math.max(1, damage - 1);
      state.player.hull -= damage;
      state.stats.lanesLost += 1;
      state.stats.damageTaken += damage;
      if (state.rivalIndex === 1) {
        state.rival.hull = Math.min(state.rival.maxHull, state.rival.hull + 1);
      }
      if (state.lanes[laneIndex].rival.some((c) => CARD_BY_ID[c.cardId].effect === 'bounty')) {
        state.rival.hull = Math.min(state.rival.maxHull, state.rival.hull + 2);
      }
    }
    results.push({ laneIndex, playerPower: p, rivalPower: r, winner, damage });
    state.log.push(`Lane ${laneIndex + 1}: you ${p} — rival ${r}${winner === 'tie' ? ', tied.' : `, ${winner === 'player' ? 'you take' : 'rival takes'} it for ${damage}.`}`);
  }
  if (playerLanes >= 2 && state.charms.includes('moon-tithe')) {
    state.player.hull = Math.min(state.player.maxHull, state.player.hull + 2);
  }
  for (const lane of state.lanes) {
    state.player.discard.push(...lane.player);
    state.rival.discard.push(...lane.rival);
    lane.player = [];
    lane.rival = [];
  }
  if (state.rival.hull <= 0 && state.player.hull > 0) state.winner = 'player';
  else if (state.player.hull <= 0) state.winner = 'rival';
  else if (state.round >= 9) state.winner = state.player.hull > state.rival.hull ? 'player' : 'rival';
  if (state.winner) {
    state.phase = 'over';
  } else {
    state.round += 1;
    startRound(state);
  }
  return results;
}
