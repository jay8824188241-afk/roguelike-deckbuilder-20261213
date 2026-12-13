// Emberbound boot and input: mouse clicks and keyboard drive the run
// through title, map, combat, reward, shop, rest, event and the boss.
import { seedFromUrl } from './rng.js';
import { cardDef, cardName, RELIC_LIBRARY, POTION_LIBRARY } from './cards.js';
import { createRun, nodeById, makeShop, gainRelic, gainPotion, EVENTS } from './run.js';
import { startCombat, playCard, usePotion, enemyPhaseSteps, beginPlayerTurn, combatOutcome, buildReward, livingEnemies } from './combat.js';
import { renderApp } from './render.js';
import { stageShot } from './shots.js';

const stage = document.getElementById('stage');
const app = document.getElementById('app');
let run = createRun(seedFromUrl());
let targetCursor = 0;
let audioCtx = null;

function fitStage() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

function render() { renderApp(app, run); }

function toast(text) {
  run.message = text;
  render();
  setTimeout(() => { if (run.message === text) { run.message = ''; render(); } }, 2600);
}

function beep(freq, dur = 0.09, type = 'triangle', gain = 0.05) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const amp = audioCtx.createGain();
    osc.type = type; osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audioCtx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + dur);
    osc.connect(amp).connect(audioCtx.destination);
    osc.start(); osc.stop(audioCtx.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

function clearFloatersSoon() {
  setTimeout(() => {
    if (run.combat) { run.combat.floaters = []; render(); }
  }, 1150);
}

function afterCombatAction() {
  render();
  clearFloatersSoon();
  const outcome = combatOutcome(run);
  if (outcome === 'defeat') {
    beep(110, 0.5, 'sawtooth', 0.06);
    setTimeout(() => { run.screen = 'defeat'; render(); }, 900);
  } else if (outcome === 'victory' && !run.combat.busy) {
    beep(660, 0.16); setTimeout(() => beep(880, 0.22), 140);
    setTimeout(() => { buildReward(run); render(); }, 900);
  }
}

function enterNode(node) {
  run.currentNodeId = node.id;
  run.floor = node.floor;
  node.done = true;
  beep(440, 0.08);
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(run, node.type);
  } else if (node.type === 'shop') {
    run.shop = makeShop(run); run.screen = 'shop';
  } else if (node.type === 'rest') {
    run.screen = 'rest';
  } else if (node.type === 'event') {
    run.event = { def: run.rng.pick(EVENTS), result: null };
    run.screen = 'event';
  } else if (node.type === 'treasure') {
    const relic = gainRelic(run);
    const gold = run.rng.int(35, 70);
    run.gold += gold;
    run.treasure = { relic, gold };
    run.screen = 'treasure';
  }
  render();
}

function leaveRoom() {
  run.screen = 'map';
  run.overlay = null;
  render();
}

function tryPlayCard(card) {
  const c = run.combat;
  const def = cardDef(card);
  if (def.cost > c.energy) { toast(`Not enough energy for ${cardName(card)} (needs ${def.cost} ⚡).`); beep(160, 0.12, 'square'); return; }
  if (def.target === 'enemy') {
    c.selectedUid = c.selectedUid === card.uid ? null : card.uid;
    c.targetingPotion = null;
    targetCursor = 0;
    beep(520, 0.06);
    render();
    return;
  }
  if (playCard(run, card)) { beep(def.type === 'Attack' ? 300 : 480, 0.1); afterCombatAction(); }
}

function strikeTarget(enemy) {
  const c = run.combat;
  if (c.targetingPotion !== null) {
    if (usePotion(run, c.targetingPotion, enemy)) { beep(720, 0.12); afterCombatAction(); }
    return;
  }
  const card = c.hand.find((h) => h.uid === c.selectedUid);
  if (card && playCard(run, card, enemy)) { beep(260, 0.12, 'sawtooth', 0.04); afterCombatAction(); }
}

function endTurn() {
  const c = run.combat;
  if (!c || c.busy) return;
  c.busy = true;
  c.selectedUid = null;
  render();
  const steps = enemyPhaseSteps(run);
  let i = 0;
  const next = () => {
    if (i < steps.length) {
      steps[i++]();
      beep(200, 0.08, 'square', 0.03);
      render();
      clearFloatersSoon();
      if (run.hp <= 0) { c.busy = false; afterCombatAction(); return; }
      setTimeout(next, 620);
      return;
    }
    c.busy = false;
    if (combatOutcome(run) === 'victory') { afterCombatAction(); return; }
    beginPlayerTurn(run);
    render();
  };
  setTimeout(next, 350);
}

const helpers = {
  gainRelic: () => gainRelic(run),
  gainPotion: () => gainPotion(run),
  relicName: (id) => RELIC_LIBRARY[id].name,
  potionName: (id) => POTION_LIBRARY[id].name,
};

function handleAction(action, el) {
  const c = run.combat;
  switch (action) {
    case 'start-run': run.screen = 'map'; beep(523, 0.12); render(); break;
    case 'new-run': run = createRun(Math.floor(Math.random() * 90000000) + 10000000); run.screen = 'map'; render(); break;
    case 'retry-seed': { const seed = run.seed; run = createRun(seed); run.screen = 'map'; render(); break; }
    case 'choose-node': enterNode(nodeById(run, el.dataset.node)); break;
    case 'leave-room': leaveRoom(); break;
    case 'play-card': {
      const card = c.hand.find((h) => h.uid === Number(el.dataset.uid));
      if (card) tryPlayCard(card);
      break;
    }
    case 'target-enemy': strikeTarget(c.enemies[Number(el.dataset.enemy)]); break;
    case 'end-turn': endTurn(); break;
    case 'potion': {
      const slot = Number(el.dataset.slot);
      const id = run.potions[slot];
      if (!id) break;
      if (run.screen !== 'combat') { toast('Potions are for combat — save it for a fight.'); break; }
      if (POTION_LIBRARY[id].target === 'enemy') {
        c.targetingPotion = c.targetingPotion === slot ? null : slot;
        c.selectedUid = null;
        render();
      } else if (usePotion(run, slot)) { beep(720, 0.12); afterCombatAction(); }
      break;
    }
    case 'take-card': {
      const card = run.reward.cards.find((h) => h.uid === Number(el.dataset.uid));
      if (card) { run.deck.push(card); toast(`${cardName(card)} added to your deck.`); }
      leaveRoom();
      break;
    }
    case 'skip-card': leaveRoom(); break;
    case 'finish-run': run.screen = 'victory'; beep(784, 0.3); render(); break;
    case 'buy-card': {
      const item = run.shop.cards.find((h) => h.card.uid === Number(el.dataset.uid));
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true; run.deck.push(item.card);
        beep(880, 0.1); toast(`${cardName(item.card)} added to your deck.`);
      }
      break;
    }
    case 'buy-relic': {
      const item = run.shop.relics[Number(el.dataset.index)];
      if (item && !item.sold && run.gold >= item.price) {
        run.gold -= item.price; item.sold = true; run.relics.push(item.id);
        beep(880, 0.12); toast(`${RELIC_LIBRARY[item.id].name} acquired.`);
      }
      break;
    }
    case 'buy-potion': {
      const item = run.shop.potions[Number(el.dataset.index)];
      const slot = run.potions.indexOf(null);
      if (item && !item.sold && run.gold >= item.price) {
        if (slot === -1) { toast('Potion belt is full.'); break; }
        run.gold -= item.price; item.sold = true; run.potions[slot] = item.id;
        beep(880, 0.1); render();
      }
      break;
    }
    case 'buy-heal':
      if (!run.shop.healed && run.gold >= run.shop.healPrice) {
        run.gold -= run.shop.healPrice; run.shop.healed = true;
        run.hp = Math.min(run.maxHp, run.hp + 18);
        beep(600, 0.14); render();
      }
      break;
    case 'rest-heal':
      run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * 0.3));
      beep(600, 0.18); leaveRoom();
      break;
    case 'event-choice': {
      const choice = run.event.def.choices[Number(el.dataset.index)];
      run.event.result = choice.apply(run, helpers);
      beep(560, 0.12); render();
      break;
    }
    case 'open-deck': run.overlay = 'deck'; render(); break;
    case 'open-map': run.overlay = 'map'; render(); break;
    case 'open-help': run.overlay = 'help'; render(); break;
    case 'open-upgrade': run.overlay = 'upgrade'; render(); break;
    case 'open-remove': run.overlay = 'remove'; render(); break;
    case 'close-overlay': run.overlay = null; render(); break;
    case 'upgrade-card': {
      const card = run.deck.find((h) => h.uid === Number(el.dataset.uid));
      if (card && !card.upgraded) {
        card.upgraded = true;
        beep(990, 0.16);
        run.overlay = null;
        if (run.screen === 'rest') { toast(`${cardName(card)} forged at the rest site.`); leaveRoom(); }
        else render();
      }
      break;
    }
    case 'remove-card': {
      const uid = Number(el.dataset.uid);
      if (run.gold >= run.removeCost) {
        run.gold -= run.removeCost;
        run.removeCost += 25;
        run.deck = run.deck.filter((h) => h.uid !== uid);
        run.overlay = null;
        beep(340, 0.12); toast('Card removed from your deck.');
      }
      break;
    }
    default: break;
  }
}

app.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) handleAction(el.dataset.action, el);
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'escape') {
    if (run.overlay) { run.overlay = null; render(); }
    else if (run.combat) { run.combat.selectedUid = null; run.combat.targetingPotion = null; render(); }
    return;
  }
  if (run.overlay) return;
  if (key === 'd') { run.overlay = 'deck'; render(); return; }
  if (key === 'm' && run.screen !== 'title') { run.overlay = 'map'; render(); return; }
  if (key === 'h') { run.overlay = 'help'; render(); return; }
  if (run.screen === 'title' && (key === 'enter' || key === ' ')) { run.screen = 'map'; render(); return; }
  if (run.screen !== 'combat' || run.combat.busy) return;
  const c = run.combat;
  if (key === 'e') { endTurn(); return; }
  if (/^[1-9]$/.test(key)) {
    const card = c.hand[Number(key) - 1];
    if (card) tryPlayCard(card);
    return;
  }
  if ((key === 'arrowleft' || key === 'arrowright') && (c.selectedUid !== null || c.targetingPotion !== null)) {
    const alive = livingEnemies(run);
    targetCursor = (targetCursor + (key === 'arrowright' ? 1 : alive.length - 1)) % alive.length;
    toast(`Aiming at ${alive[targetCursor].name} — Enter to strike.`);
    return;
  }
  if (key === 'enter' && (c.selectedUid !== null || c.targetingPotion !== null)) {
    const alive = livingEnemies(run);
    if (alive[targetCursor]) strikeTarget(alive[targetCursor]);
  }
});

// Ember particles drifting up the spire backdrop.
const emberLayer = document.getElementById('embers');
for (let i = 0; i < 42; i++) {
  const ember = document.createElement('span');
  ember.className = 'ember';
  ember.style.left = `${Math.random() * 100}%`;
  ember.style.animationDuration = `${7 + Math.random() * 9}s`;
  ember.style.animationDelay = `${-Math.random() * 12}s`;
  ember.style.width = ember.style.height = `${2 + Math.random() * 4}px`;
  emberLayer.appendChild(ember);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(run, shot);
render();
