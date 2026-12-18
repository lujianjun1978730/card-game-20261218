// MOONFERRY — card pool, suits, rivals, archetypes, charms.
// Original game: every card raises or drains the river in one of three
// lanes, and a card is only as strong as the water it stands in.

export const SUITS = {
  shell: { name: 'Shell', color: '#ff8fa3', deep: '#7a2440', synergy: 'Shell +2 power in water 2–3' },
  kelp:  { name: 'Kelp',  color: '#7fe0a8', deep: '#14532d', synergy: 'Kelp +1 power per water (max +2)' },
  pearl: { name: 'Pearl', color: '#ffe9b8', deep: '#7a5a12', synergy: 'Pearl +2 power in water 0–1' },
  storm: { name: 'Storm', color: '#b79cff', deep: '#3b2a7a', synergy: 'Storm +3 power in water 3, +1 in water 2' },
};

export const LANES = [
  { id: 'shallows', name: 'The Shallows', note: 'Pearl water' },
  { id: 'channel',  name: 'The Channel',  note: 'Kelp water' },
  { id: 'deep',     name: 'The Deep',     note: 'Storm water' },
];

// effect codes: flood/drain (lane water ±1 on play), draw, pearl (+1 energy
// now), mend (heal hull), calm (every lane moves 1 toward water 1),
// bounty (heal 2 if this card's lane is won), surge (+2 power if your side
// is behind in the lane when the round resolves).
export const CARDS = [
  // Shell — hold high water
  { id: 'barnacle-bruiser', name: 'Barnacle Bruiser', suit: 'shell', cost: 1, power: 2, text: 'A fist with a reef for a glove.' },
  { id: 'conch-herald', name: 'Conch Herald', suit: 'shell', cost: 2, power: 3, effect: 'flood', text: 'Flood this lane +1.' },
  { id: 'oyster-warden', name: 'Oyster Warden', suit: 'shell', cost: 2, power: 4, effect: 'mend', text: 'Mend your hull 2.' },
  { id: 'spiral-duelist', name: 'Spiral Duelist', suit: 'shell', cost: 3, power: 5, effect: 'surge', text: 'Surge: +2 if behind in lane.' },
  { id: 'reef-mother', name: 'Reef Mother', suit: 'shell', cost: 4, power: 7, effect: 'flood', text: 'Flood this lane +1.' },
  { id: 'nautilus-captain', name: 'Nautilus Captain', suit: 'shell', cost: 5, power: 8, effect: 'bounty', text: 'Bounty: win lane, mend 2.' },
  { id: 'tidewall-leviathan', name: 'Tidewall Leviathan', suit: 'shell', cost: 6, power: 11, text: 'The river stands up.' },
  // Kelp — thrive mid-water
  { id: 'kelp-pickpocket', name: 'Kelp Pickpocket', suit: 'kelp', cost: 1, power: 2, effect: 'pearl', text: 'Gain 1 pearl now.' },
  { id: 'eel-ribbon', name: 'Eel Ribbon', suit: 'kelp', cost: 2, power: 3, effect: 'draw', text: 'Draw a card.' },
  { id: 'sargasso-twins', name: 'Sargasso Twins', suit: 'kelp', cost: 2, power: 4, text: 'Two shadows, one knot.' },
  { id: 'netmender', name: 'Netmender', suit: 'kelp', cost: 3, power: 4, effect: 'mend', text: 'Mend your hull 2.' },
  { id: 'current-thief', name: 'Current Thief', suit: 'kelp', cost: 3, power: 5, effect: 'drain', text: 'Drain this lane −1.' },
  { id: 'forest-of-hands', name: 'Forest of Hands', suit: 'kelp', cost: 4, power: 7, effect: 'draw', text: 'Draw a card.' },
  { id: 'old-man-kelp', name: 'Old Man Kelp', suit: 'kelp', cost: 6, power: 10, effect: 'calm', text: 'Calm: all lanes toward water 1.' },
  // Pearl — shine in low water
  { id: 'pearl-diver', name: 'Pearl Diver', suit: 'pearl', cost: 1, power: 2, effect: 'pearl', text: 'Gain 1 pearl now.' },
  { id: 'moonlit-urchin', name: 'Moonlit Urchin', suit: 'pearl', cost: 2, power: 3, effect: 'drain', text: 'Drain this lane −1.' },
  { id: 'glass-crab', name: 'Glass Crab', suit: 'pearl', cost: 2, power: 4, text: 'You can see its heart working.' },
  { id: 'diver-of-ninth', name: 'Diver of the Ninth', suit: 'pearl', cost: 3, power: 5, effect: 'draw', text: 'Draw a card.' },
  { id: 'lighthouse-moth', name: 'Lighthouse Moth', suit: 'pearl', cost: 3, power: 5, effect: 'bounty', text: 'Bounty: win lane, mend 2.' },
  { id: 'pearl-abbess', name: 'Pearl Abbess', suit: 'pearl', cost: 4, power: 7, effect: 'mend', text: 'Mend your hull 2.' },
  { id: 'the-first-pearl', name: 'The First Pearl', suit: 'pearl', cost: 6, power: 10, effect: 'pearl', text: 'Gain 1 pearl now.' },
  // Storm — demand the flood
  { id: 'rain-imp', name: 'Rain Imp', suit: 'storm', cost: 1, power: 2, effect: 'flood', text: 'Flood this lane +1.' },
  { id: 'gull-knife', name: 'Gull Knife', suit: 'storm', cost: 2, power: 3, effect: 'surge', text: 'Surge: +2 if behind in lane.' },
  { id: 'thunder-eel', name: 'Thunder Eel', suit: 'storm', cost: 3, power: 5, effect: 'flood', text: 'Flood this lane +1.' },
  { id: 'widow-of-winds', name: 'Widow of Winds', suit: 'storm', cost: 3, power: 5, effect: 'draw', text: 'Draw a card.' },
  { id: 'breaker-choir', name: 'Breaker Choir', suit: 'storm', cost: 4, power: 7, effect: 'flood', text: 'Flood this lane +1.' },
  { id: 'captain-brinehook-card', name: 'Brinehook', suit: 'storm', cost: 5, power: 8, effect: 'surge', text: 'Surge: +2 if behind in lane.' },
  { id: 'the-ninth-wave', name: 'The Ninth Wave', suit: 'storm', cost: 7, power: 12, effect: 'flood', text: 'Flood this lane +1.' },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const ARCHETYPES = [
  {
    id: 'shellguard', name: 'Shellguard', suit: 'shell',
    blurb: 'Raise the water, then stand in it. Shell cards hit +2 in deep lanes and mend the hull.',
    deck: ['barnacle-bruiser','barnacle-bruiser','conch-herald','conch-herald','oyster-warden','oyster-warden',
      'spiral-duelist','spiral-duelist','reef-mother','reef-mother','nautilus-captain','tidewall-leviathan',
      'kelp-pickpocket','eel-ribbon','sargasso-twins','netmender','rain-imp','thunder-eel',
      'pearl-diver','glass-crab','lighthouse-moth','gull-knife','breaker-choir','forest-of-hands'],
  },
  {
    id: 'stormcaller', name: 'Stormcaller', suit: 'storm',
    blurb: 'Flood everything. Storm cards are ordinary in the shallows and terrifying at water 3.',
    deck: ['rain-imp','rain-imp','gull-knife','gull-knife','thunder-eel','thunder-eel',
      'widow-of-winds','widow-of-winds','breaker-choir','breaker-choir','captain-brinehook-card','the-ninth-wave',
      'conch-herald','reef-mother','barnacle-bruiser','spiral-duelist','kelp-pickpocket','current-thief',
      'pearl-diver','moonlit-urchin','eel-ribbon','sargasso-twins','oyster-warden','nautilus-captain'],
  },
  {
    id: 'pearldiver', name: 'Pearl Diver', suit: 'pearl',
    blurb: 'Drain the river and shine in the mud. Extra pearls and cards, Pearl power in low water.',
    deck: ['pearl-diver','pearl-diver','moonlit-urchin','moonlit-urchin','glass-crab','glass-crab',
      'diver-of-ninth','diver-of-ninth','lighthouse-moth','lighthouse-moth','pearl-abbess','the-first-pearl',
      'kelp-pickpocket','kelp-pickpocket','eel-ribbon','current-thief','forest-of-hands','netmender',
      'barnacle-bruiser','oyster-warden','rain-imp','gull-knife','sargasso-twins','old-man-kelp'],
  },
];

export const RIVALS = [
  { name: 'Pippa the Pole-Girl', title: 'First Crossing', hull: 16, skill: 0.55,
    rule: 'No tricks yet — she poles, you learn the water.',
    deckSuit: 'kelp', quote: 'Mind the shallows, fare-dodger.' },
  { name: 'Old Tam Netmender', title: 'Second Crossing', hull: 18, skill: 0.65,
    rule: 'Tam mends 1 hull whenever he wins a lane.',
    deckSuit: 'kelp', quote: 'Every knot holds. Every debt too.' },
  { name: 'Sister Vex, Storm-Reader', title: 'Third Crossing', hull: 20, skill: 0.75,
    rule: 'The Channel starts flooded at water 3.',
    deckSuit: 'storm', quote: 'I read your crossing in the rain. It ends wet.' },
  { name: 'Captain Brinehook', title: 'Fourth Crossing', hull: 22, skill: 0.85,
    rule: 'Brinehook starts each round with +1 pearl.',
    deckSuit: 'shell', quote: 'Pay the fare or swim the ledger.' },
  { name: 'The Ninth Ferryman', title: 'Final Crossing', hull: 26, skill: 0.95,
    rule: 'His Storm cards gain +1 extra power. The Deep starts at water 3.',
    deckSuit: 'storm', quote: 'Nine rivers. You are the ninth fare.' },
];

export const CHARMS = [
  { id: 'brass-lantern', name: 'Brass Lantern', text: '+3 max hull, mend 3 now.' },
  { id: 'tide-compass', name: 'Tide Compass', text: 'Start each match with +1 pearl in round 1.' },
  { id: 'second-oar', name: 'Second Oar', text: 'Draw 1 extra card each round.' },
  { id: 'salt-ward', name: 'Salt Ward', text: 'Take 1 less damage from each lost lane (min 1).' },
  { id: 'moon-tithe', name: 'Moon Tithe', text: 'Mend 2 whenever you win two or more lanes in a round.' },
  { id: 'deep-keel', name: 'Deep Keel', text: 'Your Shell and Storm synergy is +1 stronger.' },
];

export const DRAFT_POOL = ['tidewall-leviathan','the-ninth-wave','the-first-pearl','old-man-kelp',
  'nautilus-captain','captain-brinehook-card','pearl-abbess','reef-mother','breaker-choir','forest-of-hands'];
