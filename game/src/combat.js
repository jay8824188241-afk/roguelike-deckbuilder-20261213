// Combat: draw pile, hand, energy, enemy intents, statuses and powers.
// The player plays cards from hand; ending the turn lets every living
// enemy act on the intent it showed, then a new hand is drawn.
import { ENEMY_LIBRARY, POTION_LIBRARY, cardDef, rollCardChoices } from './cards.js';
import { hasRelic, gainRelic, gainPotion } from './run.js';

const ENCOUNTERS = {
  early: [['imp'], ['slime'], ['bat', 'bat'], ['imp', 'bat'], ['cultist']],
  mid: [['knight'], ['witch', 'imp'], ['slime', 'cultist'], ['bat', 'bat', 'imp'], ['reaper']],
  late: [['golem'], ['knight', 'witch'], ['reaper', 'bat'], ['golem', 'imp'], ['knight', 'knight']],
  elite: [['golem'], ['knight', 'witch'], ['reaper', 'cultist']],
  boss: [['boss']],
};

export function encounterFor(run, nodeType) {
  if (nodeType === 'boss') return ENCOUNTERS.boss[0];
  if (nodeType === 'elite') return run.rng.pick(ENCOUNTERS.elite);
  const tier = run.floor <= 2 ? 'early' : run.floor <= 5 ? 'mid' : 'late';
  return run.rng.pick(ENCOUNTERS[tier]);
}

export function makeEnemy(run, kind, hpScale = 1) {
  const def = ENEMY_LIBRARY[kind];
  const hp = Math.round(run.rng.int(def.hp[0], def.hp[1]) * hpScale);
  const enemy = {
    kind, name: def.name, icon: def.icon, hp, maxHp: hp, block: 0,
    strength: 0, vulnerable: 0, weak: 0, burn: 0, intent: null, lastMove: -1,
    flash: 0,
  };
  rollIntent(run, enemy);
  return enemy;
}

export function rollIntent(run, enemy) {
  const moves = ENEMY_LIBRARY[enemy.kind].moves;
  let idx = run.rng.int(0, moves.length - 1);
  if (moves.length > 1 && idx === enemy.lastMove && run.rng.chance(0.7)) {
    idx = (idx + 1) % moves.length;
  }
  enemy.lastMove = idx;
  enemy.intent = { ...moves[idx] };
  return enemy.intent;
}

export function intentText(enemy) {
  const m = enemy.intent;
  if (!m) return '';
  if (m.kind === 'attack') {
    const dmg = Math.max(0, Math.floor((m.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
    return `⚔️ ${dmg}${m.hits > 1 ? `×${m.hits}` : ''}`;
  }
  if (m.kind === 'defend') return `🛡️ ${m.block}`;
  if (m.kind === 'buff') return `💪 +${m.strength} STR`;
  const bits = [];
  if (m.weak) bits.push(`Weak ${m.weak}`);
  if (m.vulnerable) bits.push(`Vuln ${m.vulnerable}`);
  return `🌀 ${bits.join(' ')}`;
}

export function startCombat(run, nodeType, enemyKinds = null) {
  const kinds = enemyKinds || encounterFor(run, nodeType);
  const scale = nodeType === 'elite' ? 1.12 : 1 + run.floor * 0.015;
  const combat = {
    nodeType,
    enemies: kinds.map((k) => makeEnemy(run, k, k === 'boss' ? 1 : scale)),
    drawPile: run.rng.shuffle(run.deck),
    hand: [], discardPile: [], exhaustPile: [],
    energy: 3, maxEnergy: 3, block: 0, turn: 0,
    strength: 0, dexterity: 0, weak: 0, vulnerable: 0,
    powers: [], attacksThisTurn: 0,
    selectedUid: null, targetingPotion: null, busy: false,
    log: [], floaters: [],
  };
  run.combat = combat;
  run.screen = 'combat';
  if (hasRelic(run, 'anchor')) combat.block += 10;
  if (hasRelic(run, 'vajra')) combat.strength += 1;
  if (hasRelic(run, 'smooth')) combat.dexterity += 1;
  if (hasRelic(run, 'vial')) run.hp = Math.min(run.maxHp, run.hp + 3);
  if (hasRelic(run, 'horn')) combat.enemies.forEach((e) => { e.vulnerable += 2; });
  beginPlayerTurn(run, true);
  return combat;
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) break;
    if (!c.drawPile.length) {
      if (!c.discardPile.length) break;
      c.drawPile = run.rng.shuffle(c.discardPile);
      c.discardPile = [];
      log(run, 'Discard pile shuffled into draw pile.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn += 1;
  run.stats.turns += 1;
  c.attacksThisTurn = 0;
  if (!first) c.block = 0;
  c.energy = c.maxEnergy + (first && hasRelic(run, 'lantern') ? 1 : 0);
  for (const power of c.powers) {
    if (power.kind === 'demon') { c.strength += power.amount; floater(run, 'player', `+${power.amount} STR`, 'buff'); }
  }
  drawCards(run, 5 + (first && hasRelic(run, 'satchel') ? 2 : 0));
  log(run, `— Turn ${c.turn} —`);
}

function log(run, text) {
  run.combat.log.push(text);
  if (run.combat.log.length > 30) run.combat.log.shift();
}

export function floater(run, target, text, cls = 'dmg') {
  run.combat.floaters.push({ id: Math.random().toString(36).slice(2), target, text, cls });
}

function damageEnemy(run, enemy, raw) {
  const c = run.combat;
  let dmg = Math.max(0, Math.floor(raw * (enemy.vulnerable > 0 ? 1.5 : 1)));
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  dmg -= blocked;
  enemy.hp -= dmg;
  enemy.flash = Date.now();
  run.stats.damageDealt += dmg;
  floater(run, enemy, blocked && !dmg ? 'Blocked' : `−${dmg}`, dmg ? 'dmg' : 'block');
  if (enemy.hp <= 0 && !enemy.countedDead) {
    enemy.countedDead = true;
    run.stats.kills += 1;
    log(run, `${enemy.name} crumbles to ash!`);
  }
  return dmg;
}

function damagePlayer(run, raw, ignoreBlock = false) {
  const c = run.combat;
  let dmg = Math.max(0, Math.floor(raw * (c.vulnerable > 0 ? 1.5 : 1)));
  if (!ignoreBlock) {
    const blocked = Math.min(c.block, dmg);
    c.block -= blocked;
    dmg -= blocked;
  }
  run.hp -= dmg;
  floater(run, 'player', dmg ? `−${dmg}` : 'Blocked', dmg ? 'hurt' : 'block');
  return dmg;
}

export function livingEnemies(run) {
  return run.combat.enemies.filter((e) => e.hp > 0);
}

export function canPlay(run, card) {
  const c = run.combat;
  return !c.busy && cardDef(card).cost <= c.energy;
}

// Play a card from hand. `target` is an enemy object for single-target
// cards, otherwise null. Returns true when the card was played.
export function playCard(run, card, target = null) {
  const c = run.combat;
  const def = cardDef(card);
  if (!canPlay(run, card)) return false;
  if (def.target === 'enemy' && (!target || target.hp <= 0)) return false;
  c.energy -= def.cost;
  c.hand = c.hand.filter((h) => h.uid !== card.uid);
  run.stats.cardsPlayed += 1;
  if (def.type === 'Attack') {
    c.attacksThisTurn += 1;
    if (hasRelic(run, 'kunai') && c.attacksThisTurn % 3 === 0) {
      c.strength += 1;
      floater(run, 'player', '+1 STR (Kunai)', 'buff');
    }
  }
  const targets = def.target === 'all' ? livingEnemies(run) : def.target === 'enemy' ? [target] : [];
  if (def.dmg) {
    const per = Math.max(0, Math.floor((def.dmg + c.strength) * (c.weak > 0 ? 0.75 : 1)));
    for (const enemy of targets) {
      for (let hit = 0; hit < (def.hits || 1); hit++) {
        if (enemy.hp > 0) damageEnemy(run, enemy, per);
      }
    }
  }
  for (const enemy of targets) {
    if (enemy.hp <= 0) continue;
    if (def.burn) { enemy.burn += def.burn; floater(run, enemy, `🔥${def.burn}`, 'burn'); }
    if (def.vulnerable) enemy.vulnerable += def.vulnerable;
    if (def.weak) enemy.weak += def.weak;
  }
  if (def.block) { c.block += def.block + c.dexterity; floater(run, 'player', `🛡️${def.block + c.dexterity}`, 'block'); }
  if (def.blockPerCard) {
    const gained = def.blockPerCard * (c.hand.length + 1) + c.dexterity;
    c.block += gained; floater(run, 'player', `🛡️${gained}`, 'block');
  }
  if (def.strength) c.strength += def.strength;
  if (def.doubleStrength) c.strength *= 2;
  if (def.power) {
    if (def.power === 'strength') c.strength += def.amount;
    else c.powers.push({ kind: def.power, amount: def.amount, name: def.name, icon: def.icon });
  }
  if (def.energy) c.energy += def.energy;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.selfDamage) damagePlayer(run, def.selfDamage, true);
  if (def.draw) drawCards(run, def.draw);
  log(run, `Played ${def.name}.`);
  if (def.type === 'Power' || def.exhaust) c.exhaustPile.push(card);
  else c.discardPile.push(card);
  c.selectedUid = null;
  return true;
}

export function usePotion(run, slot, target = null) {
  const c = run.combat;
  const id = run.potions[slot];
  if (!id || c.busy) return false;
  const def = POTION_LIBRARY[id];
  if (def.target === 'enemy' && (!target || target.hp <= 0)) return false;
  run.potions[slot] = null;
  if (id === 'fire') damageEnemy(run, target, 20);
  if (id === 'block') c.block += 12;
  if (id === 'energy') c.energy += 2;
  if (id === 'heal') run.hp = Math.min(run.maxHp, run.hp + 12);
  log(run, `Used ${def.name}.`);
  c.targetingPotion = null;
  return true;
}

// Enemy phase, run as a sequence of steps so the UI can animate each act.
// Returns a list of step functions; call them with a delay between.
export function enemyPhaseSteps(run) {
  const c = run.combat;
  const steps = [];
  steps.push(() => {
    for (const power of c.powers) {
      if (power.kind === 'plating') c.block += power.amount;
    }
    c.discardPile.push(...c.hand);
    c.hand = [];
    c.selectedUid = null;
  });
  for (const enemy of c.enemies) {
    steps.push(() => {
      if (enemy.hp <= 0 || run.hp <= 0) return;
      if (enemy.burn > 0) {
        enemy.hp -= enemy.burn;
        floater(run, enemy, `🔥−${enemy.burn}`, 'burn');
        log(run, `${enemy.name} burns for ${enemy.burn}.`);
        enemy.burn = Math.max(0, enemy.burn - 1);
        if (enemy.hp <= 0) { enemy.countedDead = true; run.stats.kills += 1; return; }
      }
      enemy.block = 0;
      const m = enemy.intent;
      if (m.kind === 'attack') {
        const per = Math.max(0, Math.floor((m.dmg + enemy.strength) * (enemy.weak > 0 ? 0.75 : 1)));
        for (let hit = 0; hit < (m.hits || 1); hit++) damagePlayer(run, per);
        log(run, `${enemy.name} attacks for ${per}${m.hits > 1 ? `×${m.hits}` : ''}.`);
      } else if (m.kind === 'defend') {
        enemy.block += m.block;
        floater(run, enemy, `🛡️${m.block}`, 'block');
      } else if (m.kind === 'buff') {
        enemy.strength += m.strength;
        floater(run, enemy, `+${m.strength} STR`, 'buff');
      } else {
        if (m.weak) c.weak += m.weak;
        if (m.vulnerable) c.vulnerable += m.vulnerable;
        floater(run, 'player', '🌀 Debuffed', 'hurt');
      }
      if (enemy.vulnerable > 0) enemy.vulnerable -= 1;
      if (enemy.weak > 0) enemy.weak -= 1;
      rollIntent(run, enemy);
    });
  }
  steps.push(() => {
    if (c.weak > 0) c.weak -= 1;
    if (c.vulnerable > 0) c.vulnerable -= 1;
  });
  return steps;
}

export function combatOutcome(run) {
  if (run.hp <= 0) return 'defeat';
  if (livingEnemies(run).length === 0) return 'victory';
  return null;
}

// After a won combat: gold, a choice of cards, maybe a potion or relic.
export function buildReward(run) {
  const c = run.combat;
  const gold = c.nodeType === 'boss' ? 200
    : c.nodeType === 'elite' ? run.rng.int(60, 85) : run.rng.int(18, 38);
  const bonus = hasRelic(run, 'boots') && (c.nodeType === 'elite' || c.nodeType === 'boss') ? 25 : 0;
  run.gold += gold + bonus;
  run.stats.goldEarned += gold + bonus;
  if (hasRelic(run, 'heart')) run.hp = Math.min(run.maxHp, run.hp + 6);
  const reward = {
    gold: gold + bonus,
    cards: c.nodeType === 'boss' ? [] : rollCardChoices(run.rng, 3),
    potion: run.rng.chance(0.4) ? gainPotion(run) : null,
    relic: c.nodeType === 'elite' ? gainRelic(run) : null,
    boss: c.nodeType === 'boss',
  };
  run.reward = reward;
  run.screen = 'reward';
  return reward;
}
