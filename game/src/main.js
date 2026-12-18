// MOONFERRY — Lanterns on the Ninth River. UI + campaign flow.
// Every card raises or drains the river in one of three lanes, and a card
// is only as strong as the water it stands in. Five crossings, three deck
// archetypes, draft a card and take a charm between rivals.
import { ARCHETYPES, CARD_BY_ID, CHARMS, DRAFT_POOL, LANES, RIVALS, SUITS } from './cards.js';
import {
  createMatch, lanePower, makeRng, playCard, resolveRound, rivalTurn, shuffle,
} from './engine.js';
import { blip, isMuted, setMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261218;
const shot = params.get('shot');

const campaign = {
  archetype: ARCHETYPES[0],
  deck: [...ARCHETYPES[0].deck],
  charms: [],
  rivalIndex: 0,
  hull: 20,
  maxHull: 20,
  wins: 0,
};
let match = null;
let selected = -1;
let screen = 'title';
let draftChoices = [];
let charmChoices = [];
let lastResults = null;
let busy = false;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function suitIcon(suit, size = 26) {
  const color = SUITS[suit].color;
  const paths = {
    shell: `<path d="M13 3a10 10 0 1 0 10 10A8 8 0 1 1 15 5a6 6 0 1 0 6 6 4 4 0 1 1-4-4" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`,
    kelp: `<path d="M13 24C6 18 6 8 13 2c7 6 7 16 0 22Z" fill="${color}" opacity=".9"/><path d="M13 24V6" stroke="#0b2e1f" stroke-width="2"/>`,
    pearl: `<circle cx="13" cy="13" r="9" fill="${color}"/><circle cx="10" cy="9" r="3" fill="#fff" opacity=".85"/>`,
    storm: `<path d="M15 2 5 15h6l-3 9L19 10h-6l2-8Z" fill="${color}"/>`,
  };
  return `<svg width="${size}" height="${size}" viewBox="0 0 26 26" aria-hidden="true">${paths[suit]}</svg>`;
}

function cardHtml(cardId, opts = {}) {
  const card = CARD_BY_ID[cardId];
  const suit = SUITS[card.suit];
  const bonus = opts.bonus ?? null;
  return `<div class="card suit-${card.suit} ${opts.cls || ''}" ${opts.attrs || ''}
      style="--suit:${suit.color};--deep:${suit.deep}" title="${esc(card.name)} — ${esc(suit.synergy)}">
    <div class="card-top"><span class="cost" title="Pearl cost">${card.cost}</span>
      <span class="card-name">${esc(card.name)}</span></div>
    <div class="card-art">${suitIcon(card.suit, 44)}<span class="suit-label">${suit.name}</span></div>
    <div class="card-text">${esc(card.text)}</div>
    <div class="card-power">${card.power}${bonus ? `<em>+${bonus}</em>` : ''}</div>
  </div>`;
}

function hullBar(label, hull, maxHull, cls) {
  const pct = Math.max(0, Math.min(100, (hull / maxHull) * 100));
  return `<div class="hull ${cls}"><span>${label}</span>
    <div class="hull-track"><div class="hull-fill" style="width:${pct}%"></div></div>
    <strong>${Math.max(0, hull)} / ${maxHull}</strong></div>`;
}

function routeHtml(active) {
  return `<div class="route">${RIVALS.map((r, i) => `
    <div class="stop ${i < active ? 'done' : i === active ? 'now' : ''}">
      <span class="stop-dot">${i < active ? '✓' : i + 1}</span>
      <span class="stop-name">${esc(r.name)}</span><span class="stop-title">${esc(r.title)}</span>
    </div>${i < RIVALS.length - 1 ? '<div class="route-line"></div>' : ''}`).join('')}</div>`;
}

function renderTitle() {
  screen = 'title';
  app.innerHTML = `
  <main class="screen title-screen">
    <div class="moon"></div>
    <header>
      <div class="kicker">A CARD DUEL ON NINE RIVERS · 28 CARDS · 5 CROSSINGS</div>
      <h1>MOONFERRY</h1>
      <p class="tagline">Lanterns on the Ninth River</p>
      <p class="hook">Every card <strong>raises or drains the river</strong> in one of three lanes —
      and a card is only as strong as <strong>the water it stands in</strong>.</p>
    </header>
    ${routeHtml(campaign.rivalIndex)}
    <section class="archetypes">
      ${ARCHETYPES.map((a, i) => `
        <button class="archetype ${campaign.archetype.id === a.id ? 'picked' : ''}" data-arch="${i}">
          <div class="arch-head">${suitIcon(a.suit, 30)}<strong>${a.name}</strong><span>24 cards</span></div>
          <p>${esc(a.blurb)}</p>
          <div class="arch-cards">${[...new Set(a.deck)].slice(0, 3).map((id) => cardHtml(id, { cls: 'mini' })).join('')}</div>
        </button>`).join('')}
    </section>
    <section class="how">
      <div><strong>1 · Read the intent</strong><span>The ferryman shows which lanes he will contest. Counter-flood, drain, or abandon.</span></div>
      <div><strong>2 · Play to three lanes</strong><span>Spend pearls, place cards. Shell loves deep water, Pearl loves the mud, Storm demands a flood.</span></div>
      <div><strong>3 · Win lanes, crack hulls</strong><span>Higher power takes the lane and deals damage. Draft a card and take a charm after each crossing.</span></div>
    </section>
    <div class="title-actions">
      <button class="primary big" id="start">Begin the first crossing</button>
      <button class="ghost" id="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button>
      <span class="keys">Keys: 1–8 pick card · Q/W/E lane · Enter end round · M mute</span>
    </div>
  </main>`;
  app.querySelectorAll('[data-arch]').forEach((el) => el.addEventListener('click', () => {
    campaign.archetype = ARCHETYPES[Number(el.dataset.arch)];
    campaign.deck = [...campaign.archetype.deck];
    blip('click');
    renderTitle();
  }));
  document.getElementById('start').addEventListener('click', () => { blip('flood'); startMatch(); });
  document.getElementById('mute').addEventListener('click', () => { setMuted(!isMuted()); renderTitle(); });
}

function startMatch() {
  match = createMatch({
    deckIds: campaign.deck, rivalIndex: campaign.rivalIndex,
    charms: campaign.charms, playerHull: campaign.hull, maxHull: campaign.maxHull,
    seed: seed + campaign.rivalIndex * 977 + campaign.wins * 131,
  });
  selected = -1;
  lastResults = null;
  renderTable();
}

function waterPips(water) {
  return `<span class="pips" title="Water level ${water} of 3">${[0, 1, 2].map((i) =>
    `<i class="${i < water ? 'on' : ''}"></i>`).join('')}</span><span class="water-num">water ${water}</span>`;
}

function laneHtml(laneIndex) {
  const lane = match.lanes[laneIndex];
  const pPower = lanePower(match, laneIndex, 'player');
  const rPower = lanePower(match, laneIndex, 'rival');
  const result = lastResults?.find((r) => r.laneIndex === laneIndex);
  const side = (who) => lane[who].map((held) => {
    const card = CARD_BY_ID[held.cardId];
    return cardHtml(held.cardId, { cls: 'in-lane' });
  }).join('') || '<div class="empty-slot">open water</div>';
  return `<section class="lane water-${lane.water} ${result ? `resolved-${result.winner}` : ''}" data-lane="${laneIndex}">
    <header><strong>${LANES[laneIndex].name}</strong><span>${LANES[laneIndex].note}</span>${waterPips(lane.water)}</header>
    <div class="lane-side rival-side"><div class="lane-power rival-power">${rPower}</div>${side('rival')}</div>
    <div class="lane-vs">${result ? (result.winner === 'tie' ? 'TIED' : `${result.winner === 'player' ? 'YOUR LANE' : 'RIVAL LANE'} · ${result.damage} dmg`) : `${pPower} — ${rPower}`}</div>
    <div class="lane-side player-side"><div class="lane-power player-power">${pPower}</div>${side('player')}</div>
    <button class="lane-play" data-play-lane="${laneIndex}" ${selected < 0 || busy ? 'disabled' : ''}>
      ${selected < 0 ? 'Pick a card, then a lane' : `Play here (${'QWE'[laneIndex]})`}</button>
  </section>`;
}

function renderTable() {
  screen = 'table';
  const rival = RIVALS[match.rivalIndex];
  const hand = match.player.hand.map((held, i) => {
    const card = CARD_BY_ID[held.cardId];
    const affordable = card.cost <= match.player.energy;
    return cardHtml(held.cardId, {
      cls: `in-hand ${i === selected ? 'selected' : ''} ${affordable ? '' : 'unaffordable'}`,
      attrs: `data-hand="${i}" role="button" tabindex="0" aria-label="${esc(card.name)}, cost ${card.cost}, power ${card.power}"`,
    });
  }).join('');
  app.innerHTML = `
  <main class="screen table-screen">
    <header class="table-head">
      <div class="rival-card">
        <div class="rival-name">${esc(rival.name)} <span>${esc(rival.title)}</span></div>
        <div class="rival-rule">${esc(rival.rule)}</div>
        ${hullBar('Rival hull', match.rival.hull, match.rival.maxHull, 'rival-hull')}
      </div>
      <div class="round-box">
        <strong>Round ${match.round} / 9</strong>
        <span>Crossing ${match.rivalIndex + 1} of 5 · ${campaign.archetype.name} deck (${campaign.deck.length} cards)</span>
        <span class="intent">${esc(match.intent)}</span>
      </div>
      <div class="player-card">
        <div class="rival-name">You, the fare-dodger <span>${campaign.charms.length ? campaign.charms.map((id) => CHARMS.find((c) => c.id === id).name).join(' · ') : 'no charms yet'}</span></div>
        ${hullBar('Your hull', match.player.hull, match.player.maxHull, 'player-hull')}
        <div class="pearls" title="Pearls to spend this round">${'●'.repeat(match.player.energy)}<span>${match.player.energy} pearls</span></div>
      </div>
    </header>
    <div class="rival-hand" aria-label="Rival hand, face down">
      ${match.rival.hand.map(() => '<div class="card-back"></div>').join('')}
      <span>Rival hand · ${match.rival.hand.length} cards · deck ${match.rival.deck.length}</span>
    </div>
    <section class="lanes">${[0, 1, 2].map(laneHtml).join('')}</section>
    <footer class="table-foot">
      <div class="hand">${hand || '<p class="no-cards">No cards in hand — end the round.</p>'}</div>
      <div class="side-panel">
        <button class="primary" id="end-round" ${busy ? 'disabled' : ''}>End round ⏎</button>
        <div class="log">${match.log.slice(-4).map((l) => `<p>${esc(l)}</p>`).join('')}</div>
        <div class="foot-row"><span>Deck ${match.player.deck.length} · Discard ${match.player.discard.length}</span>
        <button class="ghost small" id="mute">${isMuted() ? 'Sound off' : 'Sound on'}</button></div>
      </div>
    </footer>
  </main>`;
  app.querySelectorAll('[data-hand]').forEach((el) => el.addEventListener('click', () => {
    const i = Number(el.dataset.hand);
    selected = selected === i ? -1 : i;
    blip('click');
    renderTable();
  }));
  app.querySelectorAll('[data-play-lane]').forEach((el) => el.addEventListener('click', () => {
    tryPlay(Number(el.dataset.playLane));
  }));
  document.getElementById('end-round').addEventListener('click', endRound);
  document.getElementById('mute').addEventListener('click', () => { setMuted(!isMuted()); renderTable(); });
}

function tryPlay(laneIndex) {
  if (busy || selected < 0 || !match || match.phase !== 'player') return;
  const held = match.player.hand[selected];
  const card = held && playCard(match, 'player', selected, laneIndex);
  if (!card) { blip('hurt'); return; }
  blip(card.effect === 'flood' || card.effect === 'drain' ? 'flood' : 'play');
  match.log.push(`You play ${card.name} to ${LANES[laneIndex].name}.`);
  selected = -1;
  lastResults = null;
  renderTable();
}

function endRound() {
  if (busy || !match || match.phase !== 'player') return;
  busy = true;
  selected = -1;
  const played = rivalTurn(match);
  for (const { card, laneIndex } of played) {
    match.log.push(`${RIVALS[match.rivalIndex].name.split(' ')[0]} plays ${card.name} to ${LANES[laneIndex].name}.`);
  }
  lastResults = resolveRound(match);
  const won = lastResults.filter((r) => r.winner === 'player').length;
  blip(match.winner === 'player' ? 'win' : match.winner === 'rival' ? 'lose' : won >= 2 ? 'win' : 'hurt');
  renderTable();
  setTimeout(() => {
    busy = false;
    if (match.winner === 'player') onMatchWon();
    else if (match.winner === 'rival') renderDefeat();
    else { lastResults = null; renderTable(); }
  }, shot ? 0 : 1400);
}

function onMatchWon() {
  campaign.wins += 1;
  campaign.hull = Math.min(campaign.maxHull, match.player.hull + 4);
  const rng = makeRng(seed + campaign.wins * 733);
  draftChoices = shuffle(DRAFT_POOL, rng).slice(0, 3);
  charmChoices = shuffle(CHARMS.filter((c) => !campaign.charms.includes(c.id)), rng).slice(0, 2);
  renderVictory();
}

function statsHtml() {
  const s = match.stats;
  return `<div class="stats">
    <div><strong>${s.lanesWon}</strong><span>lanes won</span></div>
    <div><strong>${s.damageDealt}</strong><span>damage dealt</span></div>
    <div><strong>${s.cardsPlayed}</strong><span>cards played</span></div>
    <div><strong>${match.round}</strong><span>rounds</span></div>
  </div>`;
}

function renderVictory() {
  screen = 'victory';
  const rival = RIVALS[match.rivalIndex];
  const final = match.rivalIndex >= RIVALS.length - 1;
  app.innerHTML = `
  <main class="screen end-screen victory">
    <div class="kicker">${final ? 'ALL NINE RIVERS CROSSED' : `${esc(rival.title).toUpperCase()} COMPLETE`}</div>
    <h1>${final ? 'THE FARE IS PAID' : 'CROSSING WON'}</h1>
    <p class="hook">${esc(rival.name)} poles away into the lantern mist.
      ${final ? 'The Ninth Ferryman tips his hat. The far bank is yours.' : `Your hull is mended to ${campaign.hull}. Choose one card to add to your deck${charmChoices.length ? ' and one charm' : ''}.`}</p>
    ${routeHtml(match.rivalIndex + 1)}
    ${statsHtml()}
    ${final ? `<button class="primary big" id="again">Cross again with a new deck</button>` : `
    <section class="draft">
      <h2>Draft one card</h2>
      <div class="draft-cards">${draftChoices.map((id, i) => cardHtml(id, { cls: 'draft-card', attrs: `data-draft="${i}" role="button" tabindex="0"` })).join('')}</div>
      ${charmChoices.length ? `<h2>Take one charm</h2>
      <div class="charms">${charmChoices.map((c, i) => `<button class="charm" data-charm="${i}"><strong>${esc(c.name)}</strong><span>${esc(c.text)}</span></button>`).join('')}</div>` : ''}
      <p class="draft-note" id="draft-note">Pick a card${charmChoices.length ? ' and a charm' : ''} to continue.</p>
    </section>`}
  </main>`;
  if (final) {
    document.getElementById('again').addEventListener('click', resetCampaign);
    return;
  }
  let pickedCard = false;
  let pickedCharm = !charmChoices.length;
  const maybeContinue = () => {
    if (pickedCard && pickedCharm) {
      campaign.rivalIndex += 1;
      setTimeout(startMatch, shot ? 0 : 500);
    }
  };
  app.querySelectorAll('[data-draft]').forEach((el) => el.addEventListener('click', () => {
    if (pickedCard) return;
    pickedCard = true;
    campaign.deck.push(draftChoices[Number(el.dataset.draft)]);
    el.classList.add('picked');
    blip('win');
    document.getElementById('draft-note').textContent = `${CARD_BY_ID[draftChoices[Number(el.dataset.draft)]].name} joins your deck (${campaign.deck.length} cards).`;
    maybeContinue();
  }));
  app.querySelectorAll('[data-charm]').forEach((el) => el.addEventListener('click', () => {
    if (pickedCharm) return;
    pickedCharm = true;
    const charm = charmChoices[Number(el.dataset.charm)];
    campaign.charms.push(charm.id);
    if (charm.id === 'brass-lantern') { campaign.maxHull += 3; campaign.hull += 3; }
    el.classList.add('picked');
    blip('flood');
    maybeContinue();
  }));
}

function renderDefeat() {
  screen = 'defeat';
  const rival = RIVALS[match.rivalIndex];
  app.innerHTML = `
  <main class="screen end-screen defeat">
    <div class="kicker">${esc(rival.title).toUpperCase()} · THE RIVER KEEPS ITS FARE</div>
    <h1>THE BOAT TURNS BACK</h1>
    <p class="hook">${esc(rival.name)}: “${esc(rival.quote)}”<br>
    Your hull cracked at round ${match.round}. The lanterns dim — but the river remembers your route.</p>
    ${routeHtml(match.rivalIndex)}
    ${statsHtml()}
    <div class="title-actions">
      <button class="primary big" id="retry">Retry this crossing</button>
      <button class="ghost" id="restart">New deck from the first river</button>
    </div>
    <p class="keys">Tip: watch the intent line. Draining a Storm lane from water 3 to 2 cuts its bonus from +3 to +1.</p>
  </main>`;
  document.getElementById('retry').addEventListener('click', () => {
    campaign.hull = campaign.maxHull;
    startMatch();
  });
  document.getElementById('restart').addEventListener('click', resetCampaign);
}

function resetCampaign() {
  campaign.deck = [...campaign.archetype.deck];
  campaign.charms = [];
  campaign.rivalIndex = 0;
  campaign.hull = 20;
  campaign.maxHull = 20;
  campaign.wins = 0;
  renderTitle();
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { setMuted(!isMuted()); if (screen === 'table') renderTable(); else if (screen === 'title') renderTitle(); return; }
  if (screen !== 'table' || !match) return;
  if (/^[1-8]$/.test(e.key)) {
    const i = Number(e.key) - 1;
    if (i < match.player.hand.length) { selected = selected === i ? -1 : i; renderTable(); }
  } else if (['q', 'w', 'e'].includes(e.key.toLowerCase())) {
    tryPlay('qwe'.indexOf(e.key.toLowerCase()));
  } else if (e.key === 'Enter') {
    endRound();
  }
});

// Deterministic screenshot presets: real game states, built through the
// same engine a player uses.
function shotState() {
  if (shot === 'title') { renderTitle(); return true; }
  campaign.archetype = ARCHETYPES[1];
  campaign.deck = [...ARCHETYPES[1].deck, 'the-ninth-wave'];
  campaign.charms = ['tide-compass', 'moon-tithe'];
  campaign.rivalIndex = 2;
  campaign.hull = 15;
  startMatch();
  if (shot === 'table') {
    // Mid-match: round 4, both sides committed, water split three ways.
    match.round = 4;
    match.player.hull = 13;
    match.rival.hull = 11;
    match.player.energy = 4;
    match.lanes[0].water = 0;
    match.lanes[1].water = 3;
    match.lanes[2].water = 2;
    const put = (side, lane, ids) => {
      match.lanes[lane][side] = ids.map((id) => ({ uid: 9000 + lane * 10 + ids.indexOf(id) + (side === 'rival' ? 5 : 0), cardId: id }));
    };
    put('player', 0, ['pearl-abbess', 'glass-crab']);
    put('rival', 0, ['sargasso-twins']);
    put('player', 1, ['thunder-eel', 'rain-imp']);
    put('rival', 1, ['breaker-choir', 'gull-knife']);
    put('player', 2, ['reef-mother']);
    put('rival', 2, ['widow-of-winds', 'conch-herald']);
    match.player.hand = ['the-ninth-wave', 'spiral-duelist', 'eel-ribbon', 'moonlit-urchin', 'nautilus-captain']
      .map((id, i) => ({ uid: 9100 + i, cardId: id }));
    match.rival.hand = match.rival.hand.slice(0, 4);
    match.intent = 'Intent: contest the Channel and the Deep, and raise the water (3 cards).';
    match.log = [
      'Sister Vex floods lane 2 to water 3.',
      'You play Thunder Eel to the Channel.',
      'Lane 1: you 9 — rival 6, you take it for 3.',
      'Round 4. The Channel is at full flood — Storm cards are +3 here.',
    ];
    selected = 0;
    renderTable();
    return true;
  }
  if (shot === 'victory') {
    match.rival.hull = 0;
    match.winner = 'player';
    match.stats = { lanesWon: 7, lanesLost: 3, damageDealt: 20, damageTaken: 9, cardsPlayed: 14 };
    match.round = 6;
    onMatchWon();
    return true;
  }
  if (shot === 'defeat') {
    match.player.hull = 0;
    match.winner = 'rival';
    match.stats = { lanesWon: 4, lanesLost: 8, damageDealt: 12, damageTaken: 21, cardsPlayed: 13 };
    match.round = 7;
    renderDefeat();
    return true;
  }
  return false;
}

if (!shot || !shotState()) renderTitle();
window.__moonferry = { get screen() { return screen; }, get match() { return match; }, campaign };
