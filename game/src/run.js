// Run state and the branching room map: nine floors of rooms that end
// at the boss, the Hollow Spire itself.
import { makeRng } from './rng.js';
import { starterDeck, CARD_LIBRARY, RELIC_LIBRARY, POTION_LIBRARY, rollCardChoices } from './cards.js';

export const NODE_TYPES = {
  battle:   { icon: '⚔️', label: 'Battle' },
  elite:    { icon: '👹', label: 'Elite' },
  rest:     { icon: '🏕️', label: 'Rest Site' },
  shop:     { icon: '🛒', label: 'Merchant' },
  event:    { icon: '❓', label: 'Mystery' },
  treasure: { icon: '💎', label: 'Treasure' },
  boss:     { icon: '🗼', label: 'THE BOSS' },
};

export const FLOORS = 9; // floors 0..7 of rooms, floor 8 is the boss

export function generateMap(rng) {
  const nodes = [];
  const byFloor = [];
  for (let floor = 0; floor < FLOORS; floor++) {
    const row = [];
    const count = floor === FLOORS - 1 ? 1 : floor === 0 ? 3 : rng.int(3, 4);
    for (let col = 0; col < count; col++) {
      let type;
      if (floor === FLOORS - 1) type = 'boss';
      else if (floor === 0) type = 'battle';
      else if (floor === FLOORS - 2) type = rng.pick(['rest', 'rest', 'shop', 'elite']);
      else {
        const roll = rng.next();
        type = roll < 0.44 ? 'battle' : roll < 0.56 ? 'elite' : roll < 0.68 ? 'event'
          : roll < 0.8 ? 'rest' : roll < 0.92 ? 'shop' : 'treasure';
      }
      const node = {
        id: `f${floor}c${col}`, floor, col, type,
        x: count === 1 ? 0.5 : 0.14 + (0.72 * col) / (count - 1) + (rng.next() - 0.5) * 0.04,
        next: [], done: false,
      };
      row.push(node); nodes.push(node);
    }
    byFloor.push(row);
  }
  for (let floor = 0; floor < FLOORS - 1; floor++) {
    const here = byFloor[floor], above = byFloor[floor + 1];
    for (const node of here) {
      const sorted = [...above].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // every room above must be reachable from somewhere below
    for (const up of above) {
      if (!here.some((n) => n.next.includes(up.id))) {
        const nearest = [...here].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
  }
  return nodes;
}

export function createRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng,
    screen: 'title', // title | map | combat | reward | shop | rest | event | treasure | victory | defeat
    hp: 72, maxHp: 72, gold: 99,
    deck: starterDeck(),
    relics: ['heart'],
    potions: [null, null],
    map: generateMap(rng),
    currentNodeId: null,
    floor: 0,
    combat: null,
    reward: null,
    shop: null,
    event: null,
    overlay: null, // deck | map | help | upgrade | remove
    message: '',
    stats: { turns: 0, damageDealt: 0, cardsPlayed: 0, kills: 0, goldEarned: 0 },
    removeCost: 75,
  };
}

export function nodeById(run, id) {
  return run.map.find((n) => n.id === id);
}

export function availableNodes(run) {
  if (!run.currentNodeId) return run.map.filter((n) => n.floor === 0);
  const current = nodeById(run, run.currentNodeId);
  return current.next.map((id) => nodeById(run, id)).filter((n) => !n.done);
}

export function hasRelic(run, id) { return run.relics.includes(id); }

export function gainRelic(run) {
  const owned = new Set(run.relics);
  const pool = Object.keys(RELIC_LIBRARY).filter((id) => !owned.has(id));
  if (!pool.length) { run.gold += 50; return null; }
  const id = run.rng.pick(pool);
  run.relics.push(id);
  return id;
}

export function gainPotion(run) {
  const slot = run.potions.indexOf(null);
  if (slot === -1) return null;
  const id = run.rng.pick(Object.keys(POTION_LIBRARY));
  run.potions[slot] = id;
  return id;
}

export function makeShop(run) {
  const cards = rollCardChoices(run.rng, 5).map((card) => ({
    card, price: cardPrice(run, card), sold: false,
  }));
  const relicPool = Object.keys(RELIC_LIBRARY).filter((id) => !run.relics.includes(id));
  const relics = run.rng.sample(relicPool, Math.min(2, relicPool.length))
    .map((id) => ({ id, price: run.rng.int(140, 190), sold: false }));
  const potions = run.rng.sample(Object.keys(POTION_LIBRARY), 2)
    .map((id) => ({ id, price: run.rng.int(45, 65), sold: false }));
  return { cards, relics, potions, healPrice: 40, healed: false };
}

export function cardPrice(run, card) {
  const base = { common: 55, uncommon: 85, rare: 150, starter: 40 };
  // rarity is read off the definition through the card id table in cards.js
  const rarity = CARD_LIBRARY[card.id].rarity;
  return Math.round((base[rarity] || 60) * (0.9 + run.rng.next() * 0.3));
}

export const EVENTS = [
  {
    id: 'shrine', icon: '⛩️', title: 'Shrine of Cinders',
    text: 'A soot-black shrine hums with banked heat. Offerings of ash and gold ring its base.',
    choices: [
      { label: 'Pray — heal 14 HP', apply: (run) => { run.hp = Math.min(run.maxHp, run.hp + 14); return 'Warmth knits your wounds. +14 HP.'; } },
      { label: 'Offer 40 gold — gain a relic', needsGold: 40, apply: (run, helpers) => { run.gold -= 40; const r = helpers.gainRelic(); return r ? `The shrine exhales. You receive ${helpers.relicName(r)}.` : 'The shrine takes your gold and gives coin back.'; } },
      { label: 'Leave', apply: () => 'You walk on, embers at your heels.' },
    ],
  },
  {
    id: 'fountain', icon: '⛲', title: 'Fountain of Ash',
    text: 'Grey water bubbles in a cracked basin. It smells of rain on hot stone.',
    choices: [
      { label: 'Drink deep — heal 22 HP, gain a Wound of ash (lose 4 max HP)', apply: (run) => { run.maxHp -= 4; run.hp = Math.min(run.maxHp, run.hp + 22); return 'Bitter, then sweet. +22 HP, −4 max HP.'; } },
      { label: 'Bottle it — gain a potion', apply: (run, helpers) => { const p = helpers.gainPotion(); return p ? `You bottle ${helpers.potionName(p)}.` : 'Your belt is full; the water stills.'; } },
      { label: 'Leave', apply: () => 'Some waters are best left grey.' },
    ],
  },
  {
    id: 'gambler', icon: '🎲', title: 'The Ash Gambler',
    text: 'A hooded figure rattles bone dice. "Double or nothing, ember-bearer?"',
    choices: [
      { label: 'Bet 50 gold — 55% to win 110', needsGold: 50, apply: (run) => {
          run.gold -= 50;
          if (run.rng.chance(0.55)) { run.gold += 110; return 'The bones love you. +110 gold.'; }
          return 'The bones do not. −50 gold.';
        } },
      { label: 'Trade blood — lose 8 HP, gain a relic', apply: (run, helpers) => { run.hp = Math.max(1, run.hp - 8); const r = helpers.gainRelic(); return r ? `A fair trade: ${helpers.relicName(r)}.` : 'You bleed for coin.'; } },
      { label: 'Leave', apply: () => 'The dice keep rattling behind you.' },
    ],
  },
  {
    id: 'forge', icon: '⚒️', title: 'Abandoned Forge',
    text: 'The bellows still breathe. One good strike could temper a card.',
    choices: [
      { label: 'Temper a card — upgrade a random card', apply: (run) => {
          const plain = run.deck.filter((c) => !c.upgraded);
          if (!plain.length) return 'Every card already gleams.';
          const card = run.rng.pick(plain); card.upgraded = true;
          return 'Sparks fly. A card is upgraded.';
        } },
      { label: 'Melt scrap — gain 70 gold', apply: (run) => { run.gold += 70; return 'Slag into coin. +70 gold.'; } },
      { label: 'Leave', apply: () => 'The forge sighs and cools.' },
    ],
  },
];
