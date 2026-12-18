// Ember Ledger card definitions: four suits told apart by colour AND shape.
// Flame burns, Tide mends and draws, Stone shields, Gale is cheap and quick.
// Every card can be read at thumbnail size: cost top-left, value huge centre.

export const SUITS = {
  flame: { name: 'FLAME', color: '#e4572e', deep: '#7c2410', paper: '#fdeeda' },
  tide:  { name: 'TIDE',  color: '#1d7f9e', deep: '#0c4257', paper: '#e2f2f5' },
  stone: { name: 'STONE', color: '#8a6d3b', deep: '#4c3a17', paper: '#f3ead3' },
  gale:  { name: 'GALE',  color: '#4c956c', deep: '#224d36', paper: '#e6f2e7' },
};

// kind: hit (damage), guard (shield), mend (heal), draw, ember (gain energy)
export const CARDS = [
  { id: 'cinder',   name: 'Cinder Jab',    suit: 'flame', cost: 1, value: 4,  kind: 'hit',   text: 'Deal 4.' },
  { id: 'brand',    name: 'Brand Strike',  suit: 'flame', cost: 2, value: 7,  kind: 'hit',   text: 'Deal 7.' },
  { id: 'pyre',     name: 'Pyre Verdict',  suit: 'flame', cost: 3, value: 11, kind: 'hit',   text: 'Deal 11.' },
  { id: 'spark',    name: 'Spark Tithe',   suit: 'flame', cost: 0, value: 2,  kind: 'hit',   text: 'Deal 2. Free.' },
  { id: 'pool',     name: 'Still Pool',    suit: 'tide',  cost: 1, value: 4,  kind: 'mend',  text: 'Heal 4.' },
  { id: 'current',  name: 'Crosscurrent',  suit: 'tide',  cost: 1, value: 2,  kind: 'draw',  text: 'Draw 2 cards.' },
  { id: 'flood',    name: 'Ledger Flood',  suit: 'tide',  cost: 2, value: 6,  kind: 'hit',   text: 'Deal 6, heal 2.', heal: 2 },
  { id: 'mist',     name: 'Mist Veil',     suit: 'tide',  cost: 1, value: 5,  kind: 'guard', text: 'Gain 5 shield.' },
  { id: 'wall',     name: 'Quarry Wall',   suit: 'stone', cost: 2, value: 9,  kind: 'guard', text: 'Gain 9 shield.' },
  { id: 'anvil',    name: 'Anvil Drop',    suit: 'stone', cost: 2, value: 6,  kind: 'hit',   text: 'Deal 6. +4 shield.', guard: 4 },
  { id: 'oath',     name: 'Stone Oath',    suit: 'stone', cost: 1, value: 4,  kind: 'guard', text: 'Gain 4 shield. Draw 1.', draw: 1 },
  { id: 'gust',     name: 'Gale Cut',      suit: 'gale',  cost: 1, value: 5,  kind: 'hit',   text: 'Deal 5.' },
  { id: 'tailwind', name: 'Tailwind',      suit: 'gale',  cost: 0, value: 1,  kind: 'ember', text: 'Gain 1 ember. Draw 1.', draw: 1 },
  { id: 'cyclone',  name: 'Cyclone Due',   suit: 'gale',  cost: 3, value: 9,  kind: 'hit',   text: 'Deal 9. Draw 1.', draw: 1 },
  { id: 'feather',  name: 'Feather Step',  suit: 'gale',  cost: 1, value: 3,  kind: 'guard', text: 'Gain 3 shield. +1 ember.', ember: 1 },
];

export const byId = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// Two copies of the 15-card ledger = a 30-card deck, shuffled with a seed.
export function buildDeck(rng) {
  const deck = [];
  for (const card of CARDS) deck.push(card.id, card.id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// The Keeper's intents are face-up: you always know what he will do next,
// so every hand is a decision about answering the number on the table.
export const INTENTS = [
  { name: 'Toll of Ash',   kind: 'hit',   value: 5,  text: 'Keeper deals 5' },
  { name: 'Heavy Toll',    kind: 'hit',   value: 8,  text: 'Keeper deals 8' },
  { name: 'Iron Reckoning', kind: 'hit',  value: 11, text: 'Keeper deals 11' },
  { name: 'Vault Door',    kind: 'guard', value: 8,  text: 'Keeper gains 8 shield' },
  { name: 'Second Ledger', kind: 'mend',  value: 5,  text: 'Keeper heals 5' },
  { name: 'Ashen Tithe',   kind: 'hit',   value: 6,  text: 'Keeper deals 6, heals 3', heal: 3 },
];
