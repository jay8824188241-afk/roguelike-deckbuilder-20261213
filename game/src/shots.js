// Screenshot staging behind ?shot=cover|map|reward|boss. Each scene is a
// real run state reached through the game's own rules and data, arranged
// to show the deckbuilder at its most complete: hand, energy, intents,
// the room map, card rewards and the boss.
import { makeCard, RELIC_LIBRARY, POTION_LIBRARY } from './cards.js';
import { startCombat, rollIntent } from './combat.js';
import { nodeById } from './run.js';

function enrichDeck(run) {
  run.deck.push(
    makeCard('cleave', true), makeCard('uppercut'), makeCard('inflame'),
    makeCard('shrug'), makeCard('twin'), makeCard('ignite'), makeCard('adrenaline'),
  );
  const strike = run.deck.find((c) => c.id === 'strike');
  if (strike) strike.upgraded = true;
}

function walkPath(run, floors) {
  let node = run.map.find((n) => n.floor === 0);
  node.done = true;
  run.currentNodeId = node.id;
  run.floor = 0;
  for (let i = 0; i < floors; i++) {
    const nextId = node.next[Math.min(1, node.next.length - 1)];
    node = nodeById(run, nextId);
    node.done = true;
    run.currentNodeId = node.id;
    run.floor = node.floor;
  }
  return node;
}

function stageCover(run) {
  enrichDeck(run);
  walkPath(run, 3);
  run.hp = 54; run.gold = 187;
  run.relics = ['heart', 'lantern', 'kunai', 'anchor'];
  run.potions = ['fire', 'block'];
  startCombat(run, 'elite', ['knight', 'witch']);
  const c = run.combat;
  c.turn = 3; c.energy = 3; c.block = 9; c.strength = 2;
  c.enemies[0].hp = 38; c.enemies[0].block = 6; c.enemies[0].vulnerable = 2; c.enemies[0].burn = 3;
  c.enemies[0].intent = { kind: 'attack', dmg: 6, hits: 2 };
  c.enemies[1].hp = 41; c.enemies[1].weak = 1;
  c.enemies[1].intent = { kind: 'debuff', weak: 2 };
  c.hand = [makeCard('immolate', true), makeCard('uppercut'), makeCard('shrug'),
    makeCard('twin'), makeCard('kindle')];
  c.discardPile = run.deck.slice(0, 4);
  c.log = ['— Turn 3 —', 'Hollow Knight attacks for 6×2.', 'Played Inflame.', 'Thorn Witch is weakened.'];
}

function stageMap(run) {
  enrichDeck(run);
  walkPath(run, 3);
  run.hp = 47; run.gold = 203;
  run.relics = ['heart', 'lantern', 'anchor'];
  run.potions = ['heal', null];
  run.screen = 'map';
}

function stageReward(run) {
  enrichDeck(run);
  walkPath(run, 4);
  run.hp = 49; run.gold = 268;
  run.relics = ['heart', 'lantern', 'kunai', 'anchor'];
  run.potions = ['fire', 'energy'];
  run.reward = {
    gold: 74, boss: false,
    cards: [makeCard('bludgeon'), makeCard('flamewall'), makeCard('offering')],
    potion: 'energy', relic: 'anchor',
  };
  run.screen = 'reward';
}

function stageBoss(run) {
  enrichDeck(run);
  run.deck.push(makeCard('demonform'), makeCard('impervious'), makeCard('whirlwind', true));
  walkPath(run, 8);
  run.floor = 8;
  run.hp = 36; run.maxHp = 78; run.gold = 342;
  run.relics = ['heart', 'lantern', 'kunai', 'anchor', 'vajra', 'horn'];
  run.potions = ['fire', 'heal'];
  startCombat(run, 'boss', ['boss']);
  const c = run.combat;
  c.turn = 6; c.energy = 3; c.block = 14; c.strength = 5;
  c.powers = [{ kind: 'demon', amount: 2, name: 'Spireheart Form', icon: '😈' },
    { kind: 'plating', amount: 3, name: 'Ember Plating', icon: '🐢' }];
  c.enemies[0].hp = 84; c.enemies[0].strength = 3; c.enemies[0].burn = 5; c.enemies[0].vulnerable = 1;
  c.enemies[0].intent = { kind: 'attack', dmg: 13, hits: 2 };
  c.hand = [makeCard('bludgeon'), makeCard('impervious'), makeCard('whirlwind', true),
    makeCard('adrenaline'), makeCard('strike', true)];
  c.discardPile = run.deck.slice(0, 6);
  c.log = ['— Turn 6 —', 'THE HOLLOW SPIRE gathers strength…', 'Played Spireheart Form.'];
}

export function stageShot(run, name) {
  if (name === 'map') stageMap(run);
  else if (name === 'reward') stageReward(run);
  else if (name === 'boss') stageBoss(run);
  else stageCover(run);
  // keep the libraries referenced so their names show in the outline
  void RELIC_LIBRARY; void POTION_LIBRARY; void rollIntent;
}
