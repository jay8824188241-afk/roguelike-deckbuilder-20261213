// The card, enemy, relic and potion libraries of Emberbound.
// A card definition is plain data; combat.js interprets the effect fields:
// dmg/hits, block, draw, energy, vulnerable, weak, burn, strength,
// dexterity, heal, selfDamage, power (a lasting effect), exhaust.
export const CARD_LIBRARY = {
  strike:      { name: 'Ember Strike', cost: 1, type: 'Attack', rarity: 'starter', icon: '⚔️', target: 'enemy', dmg: 6, up: { dmg: 9 } },
  guard:       { name: 'Stone Guard', cost: 1, type: 'Skill', rarity: 'starter', icon: '🛡️', target: 'self', block: 5, up: { block: 8 } },
  kindle:      { name: 'Kindle', cost: 0, type: 'Skill', rarity: 'starter', icon: '🔥', target: 'self', energy: 1, draw: 1, exhaust: true, up: { draw: 2 } },
  cleave:      { name: 'Cinder Cleave', cost: 1, type: 'Attack', rarity: 'common', icon: '🪓', target: 'all', dmg: 7, up: { dmg: 10 } },
  pommel:      { name: 'Pommel Jab', cost: 1, type: 'Attack', rarity: 'common', icon: '🥊', target: 'enemy', dmg: 6, draw: 1, up: { dmg: 8, draw: 2 } },
  shrug:       { name: 'Shrug It Off', cost: 1, type: 'Skill', rarity: 'common', icon: '🧱', target: 'self', block: 8, draw: 1, up: { block: 11 } },
  twin:        { name: 'Twin Fangs', cost: 1, type: 'Attack', rarity: 'common', icon: '🐍', target: 'enemy', dmg: 4, hits: 2, up: { dmg: 5 } },
  ignite:      { name: 'Ignite', cost: 1, type: 'Skill', rarity: 'common', icon: '🕯️', target: 'enemy', burn: 4, up: { burn: 6 } },
  trip:        { name: 'Ash Trip', cost: 0, type: 'Skill', rarity: 'common', icon: '💨', target: 'enemy', weak: 2, vulnerable: 1, exhaust: true, up: { weak: 3, vulnerable: 2 } },
  ironwave:    { name: 'Iron Wave', cost: 1, type: 'Attack', rarity: 'common', icon: '🌊', target: 'enemy', dmg: 5, block: 5, up: { dmg: 7, block: 7 } },
  quickstep:   { name: 'Quickstep', cost: 0, type: 'Skill', rarity: 'common', icon: '👟', target: 'self', draw: 2, exhaust: true, up: { draw: 3 } },
  headbutt:    { name: 'Headbutt', cost: 1, type: 'Attack', rarity: 'common', icon: '💥', target: 'enemy', dmg: 9, up: { dmg: 12 } },
  flex:        { name: 'Battle Flex', cost: 0, type: 'Skill', rarity: 'common', icon: '💪', target: 'self', strength: 2, exhaust: true, up: { strength: 3 } },
  uppercut:    { name: 'Uppercut', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '👊', target: 'enemy', dmg: 11, weak: 1, vulnerable: 2, up: { dmg: 14, weak: 2 } },
  flamewall:   { name: 'Flame Wall', cost: 2, type: 'Skill', rarity: 'uncommon', icon: '🧯', target: 'all', block: 12, burn: 2, up: { block: 16, burn: 3 } },
  adrenaline:  { name: 'Adrenaline', cost: 0, type: 'Skill', rarity: 'uncommon', icon: '⚡', target: 'self', energy: 2, draw: 1, exhaust: true, up: { draw: 2 } },
  inflame:     { name: 'Inflame', cost: 1, type: 'Power', rarity: 'uncommon', icon: '🌋', target: 'self', power: 'strength', amount: 2, up: { amount: 3 } },
  plating:     { name: 'Ember Plating', cost: 1, type: 'Power', rarity: 'uncommon', icon: '🐢', target: 'self', power: 'plating', amount: 3, up: { amount: 4 } },
  bloodlet:    { name: 'Bloodletting', cost: 0, type: 'Skill', rarity: 'uncommon', icon: '🩸', target: 'self', selfDamage: 3, energy: 2, up: { energy: 3 } },
  whirlwind:   { name: 'Whirlwind', cost: 2, type: 'Attack', rarity: 'uncommon', icon: '🌪️', target: 'all', dmg: 6, hits: 2, up: { dmg: 8 } },
  secondwind:  { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '🍃', target: 'self', blockPerCard: 3, up: { blockPerCard: 4 } },
  spotweak:    { name: 'Spot Weakness', cost: 1, type: 'Skill', rarity: 'uncommon', icon: '🎯', target: 'enemy', vulnerable: 3, draw: 1, up: { vulnerable: 4 } },
  immolate:    { name: 'Immolate', cost: 2, type: 'Attack', rarity: 'rare', icon: '☄️', target: 'all', dmg: 15, burn: 3, up: { dmg: 19, burn: 4 } },
  demonform:   { name: 'Spireheart Form', cost: 3, type: 'Power', rarity: 'rare', icon: '😈', target: 'self', power: 'demon', amount: 2, up: { amount: 3 } },
  offering:    { name: 'Offering', cost: 0, type: 'Skill', rarity: 'rare', icon: '🎁', target: 'self', selfDamage: 4, energy: 2, draw: 3, exhaust: true, up: { draw: 4 } },
  bludgeon:    { name: 'Spirebreaker', cost: 3, type: 'Attack', rarity: 'rare', icon: '🔨', target: 'enemy', dmg: 28, up: { dmg: 36 } },
  impervious:  { name: 'Impervious', cost: 2, type: 'Skill', rarity: 'rare', icon: '🏰', target: 'self', block: 28, exhaust: true, up: { block: 36 } },
  feast:       { name: 'Ember Feast', cost: 1, type: 'Attack', rarity: 'rare', icon: '🍖', target: 'enemy', dmg: 10, heal: 4, up: { dmg: 13, heal: 6 } },
  limitbreak:  { name: 'Limit Break', cost: 1, type: 'Skill', rarity: 'rare', icon: '🚀', target: 'self', doubleStrength: true, exhaust: true, up: { exhaust: false } },
};

let cardUid = 1;
export function makeCard(id, upgraded = false) {
  return { uid: cardUid++, id, upgraded };
}

export function cardDef(card) {
  const base = CARD_LIBRARY[card.id];
  if (!card.upgraded || !base.up) return base;
  return { ...base, ...base.up };
}

export function cardName(card) {
  return CARD_LIBRARY[card.id].name + (card.upgraded ? '+' : '');
}

export function cardText(card) {
  const d = cardDef(card);
  const parts = [];
  if (d.dmg) parts.push(`Deal ${d.dmg}${d.hits > 1 ? ` damage ${d.hits} times` : ' damage'}${d.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (d.block) parts.push(`Gain ${d.block} Block.`);
  if (d.blockPerCard) parts.push(`Gain ${d.blockPerCard} Block for each card in hand.`);
  if (d.burn) parts.push(`Apply ${d.burn} Burn${d.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (d.vulnerable) parts.push(`Apply ${d.vulnerable} Vulnerable.`);
  if (d.weak) parts.push(`Apply ${d.weak} Weak.`);
  if (d.strength) parts.push(`Gain ${d.strength} Strength.`);
  if (d.doubleStrength) parts.push('Double your Strength.');
  if (d.power === 'strength') parts.push(`Gain ${d.amount} Strength.`);
  if (d.power === 'plating') parts.push(`At end of turn, gain ${d.amount} Block.`);
  if (d.power === 'demon') parts.push(`At start of turn, gain ${d.amount} Strength.`);
  if (d.selfDamage) parts.push(`Lose ${d.selfDamage} HP.`);
  if (d.energy) parts.push(`Gain ${d.energy} Energy.`);
  if (d.draw) parts.push(`Draw ${d.draw} card${d.draw > 1 ? 's' : ''}.`);
  if (d.heal) parts.push(`Heal ${d.heal} HP.`);
  if (d.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export function starterDeck() {
  const deck = [];
  for (let i = 0; i < 5; i++) deck.push(makeCard('strike'));
  for (let i = 0; i < 4; i++) deck.push(makeCard('guard'));
  deck.push(makeCard('kindle'));
  return deck;
}

export function rewardPool() {
  return Object.keys(CARD_LIBRARY).filter((id) => CARD_LIBRARY[id].rarity !== 'starter');
}

export function rollCardChoices(rng, count = 3) {
  const pool = rewardPool();
  const chosen = [];
  while (chosen.length < count) {
    const roll = rng.next();
    const rarity = roll < 0.62 ? 'common' : roll < 0.9 ? 'uncommon' : 'rare';
    const ofRarity = pool.filter((id) => CARD_LIBRARY[id].rarity === rarity && !chosen.includes(id));
    if (ofRarity.length) chosen.push(rng.pick(ofRarity));
  }
  return chosen.map((id) => makeCard(id));
}

// Enemy moves: attack (dmg x hits), defend (block), buff (strength),
// debuff (weak/vulnerable on the player), burnPlayer is folded into debuff.
export const ENEMY_LIBRARY = {
  imp:      { name: 'Cinder Imp', icon: '👺', hp: [24, 30], moves: [
    { kind: 'attack', dmg: 6 }, { kind: 'attack', dmg: 4, hits: 2 }, { kind: 'debuff', weak: 1 } ] },
  slime:    { name: 'Ash Slime', icon: '🟢', hp: [30, 38], moves: [
    { kind: 'attack', dmg: 8 }, { kind: 'defend', block: 8 }, { kind: 'attack', dmg: 5, hits: 2 } ] },
  cultist:  { name: 'Spire Cultist', icon: '🧎', hp: [34, 42], moves: [
    { kind: 'buff', strength: 2 }, { kind: 'attack', dmg: 7 }, { kind: 'attack', dmg: 10 } ] },
  bat:      { name: 'Ember Bat', icon: '🦇', hp: [20, 26], moves: [
    { kind: 'attack', dmg: 3, hits: 3 }, { kind: 'attack', dmg: 7 }, { kind: 'debuff', vulnerable: 1 } ] },
  knight:   { name: 'Hollow Knight', icon: '🤺', hp: [46, 56], moves: [
    { kind: 'attack', dmg: 11 }, { kind: 'defend', block: 12 }, { kind: 'attack', dmg: 6, hits: 2 }, { kind: 'buff', strength: 2 } ] },
  witch:    { name: 'Thorn Witch', icon: '🦹‍♀️', hp: [40, 48], moves: [
    { kind: 'debuff', weak: 2 }, { kind: 'attack', dmg: 9 }, { kind: 'attack', dmg: 5, hits: 2 }, { kind: 'debuff', vulnerable: 2 } ] },
  golem:    { name: 'Magma Golem', icon: '🗿', hp: [60, 72], moves: [
    { kind: 'attack', dmg: 14 }, { kind: 'defend', block: 16 }, { kind: 'attack', dmg: 8, hits: 2 } ] },
  reaper:   { name: 'Grave Reaper', icon: '💀', hp: [50, 60], moves: [
    { kind: 'attack', dmg: 12 }, { kind: 'debuff', weak: 1, vulnerable: 1 }, { kind: 'attack', dmg: 5, hits: 3 } ] },
  boss:     { name: 'THE HOLLOW SPIRE', icon: '🗼', hp: [132, 132], moves: [
    { kind: 'attack', dmg: 12, hits: 2 }, { kind: 'buff', strength: 3 }, { kind: 'attack', dmg: 20 },
    { kind: 'debuff', weak: 2, vulnerable: 1 }, { kind: 'defend', block: 20 }, { kind: 'attack', dmg: 8, hits: 3 } ] },
};

export const RELIC_LIBRARY = {
  heart:    { name: 'Ember Heart', icon: '❤️‍🔥', text: 'Heal 6 HP after each combat.' },
  anchor:   { name: 'Iron Anchor', icon: '⚓', text: 'Start each combat with 10 Block.' },
  lantern:  { name: 'Spire Lantern', icon: '🏮', text: 'Gain 1 Energy on turn 1.' },
  vajra:    { name: 'Vajra Shard', icon: '🔱', text: 'Start each combat with 1 Strength.' },
  smooth:   { name: 'Smooth Stone', icon: '🪨', text: 'Start each combat with 1 Dexterity.' },
  satchel:  { name: 'Deep Satchel', icon: '🎒', text: 'Draw 2 extra cards on turn 1.' },
  vial:     { name: 'Blood Vial', icon: '🧪', text: 'Heal 3 HP at the start of combat.' },
  kunai:    { name: 'Ember Kunai', icon: '🗡️', text: 'Every 3 Attacks in a turn: +1 Strength.' },
  horn:     { name: 'War Horn', icon: '📯', text: 'Enemies start combat with 2 Vulnerable.' },
  boots:    { name: 'Ashen Boots', icon: '🥾', text: 'Gain 25 Gold after elites and the boss.' },
};

export const POTION_LIBRARY = {
  fire:   { name: 'Fire Potion', icon: '🧨', text: 'Deal 20 damage to an enemy.', target: 'enemy' },
  block:  { name: 'Stone Potion', icon: '🫙', text: 'Gain 12 Block.', target: 'self' },
  energy: { name: 'Spark Potion', icon: '🔋', text: 'Gain 2 Energy.', target: 'self' },
  heal:   { name: 'Ember Tonic', icon: '🍶', text: 'Heal 12 HP.', target: 'self' },
};
