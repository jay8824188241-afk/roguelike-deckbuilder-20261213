// Rendering: every screen of Emberbound as DOM, rebuilt from run state.
// Screens: title, map, combat, reward, shop, rest, event, treasure,
// victory and defeat, plus deck / map / help / upgrade overlays.
import { CARD_LIBRARY, RELIC_LIBRARY, POTION_LIBRARY, cardDef, cardName, cardText } from './cards.js';
import { NODE_TYPES, FLOORS, availableNodes, nodeById } from './run.js';
import { intentText, canPlay } from './combat.js';

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function hpBar(hp, maxHp, cls = '') {
  const pct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
  return `<div class="hpbar ${cls}"><div class="hpfill" style="width:${pct}%"></div><span>${Math.max(0, hp)} / ${maxHp}</span></div>`;
}

export function cardHtml(card, { action = '', index = null, selected = false, playable = true, price = null, sold = false } = {}) {
  const def = cardDef(card);
  const rarity = CARD_LIBRARY[card.id].rarity;
  return `<button class="card rarity-${rarity} type-${def.type.toLowerCase()} ${selected ? 'selected' : ''} ${playable ? '' : 'unplayable'} ${sold ? 'sold' : ''}"
    ${action ? `data-action="${action}" data-uid="${card.uid}"` : 'disabled'} title="${esc(cardName(card))}: ${esc(cardText(card))}">
    <span class="card-cost">${def.cost}</span>
    ${index !== null ? `<span class="card-key">${index + 1}</span>` : ''}
    <span class="card-name">${esc(cardName(card))}</span>
    <span class="card-art">${def.icon}</span>
    <span class="card-type">${def.type} · ${rarity}</span>
    <span class="card-text">${esc(cardText(card))}</span>
    ${price !== null ? `<span class="card-price">${sold ? 'SOLD' : `🪙 ${price}`}</span>` : ''}
  </button>`;
}

function relicRow(run) {
  return `<div class="relics">${run.relics.map((id) => {
    const r = RELIC_LIBRARY[id];
    return `<span class="relic" title="${esc(r.name)} — ${esc(r.text)}">${r.icon}</span>`;
  }).join('')}</div>`;
}

function potionRow(run, inCombat) {
  return `<div class="potions">${run.potions.map((id, i) => {
    if (!id) return `<span class="potion empty" title="Empty potion slot">·</span>`;
    const p = POTION_LIBRARY[id];
    const armed = inCombat && run.combat.targetingPotion === i;
    return `<button class="potion ${armed ? 'armed' : ''}" data-action="potion" data-slot="${i}"
      title="${esc(p.name)} — ${esc(p.text)}${inCombat ? ' (click to use)' : ''}">${p.icon}</button>`;
  }).join('')}</div>`;
}

export function topBar(run) {
  const inCombat = run.screen === 'combat';
  return `<header class="topbar">
    <div class="brand">🔥 EMBERBOUND</div>
    <div class="top-hp">❤️ ${hpBar(run.hp, run.maxHp, 'small')}</div>
    <div class="top-stat" title="Gold">🪙 ${run.gold}</div>
    <div class="top-stat" title="Floor">🗼 Floor ${Math.min(run.floor + 1, FLOORS)} / ${FLOORS}</div>
    ${relicRow(run)}
    ${potionRow(run, inCombat)}
    <div class="top-actions">
      <button data-action="open-deck" title="View deck (D)">🂠 Deck ${run.deck.length}</button>
      <button data-action="open-map" title="View map (M)">🗺️ Map</button>
      <button data-action="open-help" title="How to play (H)">? Help</button>
    </div>
  </header>`;
}

function statusBadges(list) {
  const shown = list.filter(([, v]) => v > 0);
  if (!shown.length) return '';
  return `<div class="badges">${shown.map(([label, v, cls]) =>
    `<span class="badge ${cls}" title="${label}">${label} ${v}</span>`).join('')}</div>`;
}

function floatersFor(run, target) {
  if (!run.combat) return '';
  return run.combat.floaters.filter((f) => f.target === target)
    .map((f, i) => `<span class="floater ${f.cls}" style="left:${38 + i * 14}%">${esc(f.text)}</span>`).join('');
}

function renderTitle(run) {
  const preview = ['immolate', 'uppercut', 'inflame', 'adrenaline']
    .map((id) => ({ uid: -1, id, upgraded: id === 'immolate' }));
  return `<section class="screen title-screen">
    <div class="title-hero">
      <div class="title-flame">🔥</div>
      <h1>EMBERBOUND</h1>
      <p class="subtitle">Deck of the Hollow Spire — a roguelike deckbuilder</p>
      <p class="title-blurb">Climb nine floors of ash and stone. Draft a deck card by card,
      read every enemy's intent, spend your energy wisely — and break the Spire at the top.</p>
      <div class="title-buttons">
        <button class="big-btn primary" data-action="start-run">▶ Start the Climb</button>
        <button class="big-btn" data-action="open-help">How to Play</button>
      </div>
      <p class="seed-line">Run seed <b>${run.seed}</b> · keyboard + mouse · one full run, boss included</p>
      <ul class="feature-list">
        <li>🂠 28 cards to draft, upgrade and exhaust</li>
        <li>🗺️ Branching map: elites, shops, rests, events</li>
        <li>👹 Enemies telegraph every intent</li>
        <li>💎 Relics &amp; potions bend the rules</li>
      </ul>
    </div>
    <div class="title-cards">${preview.map((c) => cardHtml(c)).join('')}</div>
  </section>`;
}

function mapHtml(run, interactive) {
  const available = new Set(availableNodes(run).map((n) => n.id));
  const W = 880, H = 456, padY = 40;
  const pos = (n) => ({ x: 60 + n.x * (W - 120), y: H - padY - (n.floor / (FLOORS - 1)) * (H - padY * 2) });
  let lines = '';
  for (const node of run.map) {
    const a = pos(node);
    for (const nextId of node.next) {
      const b = pos(nodeById(run, nextId));
      const lit = node.id === run.currentNodeId && available.has(nextId);
      const walked = node.done && nodeById(run, nextId).done;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="map-line ${lit ? 'lit' : ''} ${walked ? 'walked' : ''}"/>`;
    }
  }
  const nodes = run.map.map((node) => {
    const p = pos(node);
    const isAvailable = interactive && available.has(node.id);
    const isCurrent = node.id === run.currentNodeId;
    const meta = NODE_TYPES[node.type];
    return `<button class="map-node type-${node.type} ${node.done ? 'done' : ''} ${isAvailable ? 'available' : ''} ${isCurrent ? 'current' : ''}"
      style="left:${p.x}px;top:${p.y}px" ${isAvailable ? `data-action="choose-node" data-node="${node.id}"` : 'disabled'}
      title="${meta.label} — floor ${node.floor + 1}${isAvailable ? ' (click to enter)' : ''}">
      <span class="node-icon">${node.done && !isCurrent ? '✓' : meta.icon}</span>
      <span class="node-label">${meta.label}</span>
    </button>`;
  }).join('');
  return `<div class="map-board" style="width:${W}px;height:${H}px">
    <svg width="${W}" height="${H}">${lines}</svg>${nodes}
    <div class="map-floor-label" style="bottom:6px">Floor 1 — the ash gates</div>
    <div class="map-floor-label" style="top:6px">Floor ${FLOORS} — the Hollow Spire</div>
  </div>`;
}

function renderMap(run) {
  return `<section class="screen map-screen">
    <h2>🗺️ Choose your next room</h2>
    <p class="screen-hint">Glowing rooms are reachable. Elites guard relics; rests heal or upgrade;
    the merchant sells cards. The Spire waits at the top.</p>
    ${mapHtml(run, true)}
    <div class="map-legend">${Object.values(NODE_TYPES).map((t) => `<span>${t.icon} ${t.label}</span>`).join('')}</div>
  </section>`;
}

function enemyHtml(run, enemy, index) {
  const c = run.combat;
  const dead = enemy.hp <= 0;
  const targetable = !dead && (c.selectedUid !== null || c.targetingPotion !== null);
  const intent = dead ? '' : `<div class="intent intent-${enemy.intent.kind}" title="Enemy intent: what it will do after your turn">${intentText(enemy)}</div>`;
  return `<div class="enemy ${dead ? 'dead' : ''} ${targetable ? 'targetable' : ''}" data-enemy="${index}"
      ${targetable ? `data-action="target-enemy" data-enemy="${index}" role="button"` : ''}>
    ${floatersFor(run, enemy)}
    ${intent}
    <div class="enemy-art ${enemy.kind === 'boss' ? 'boss-art' : ''}">${dead ? '💨' : enemy.icon}</div>
    <div class="enemy-name">${esc(enemy.name)}</div>
    ${hpBar(enemy.hp, enemy.maxHp)}
    <div class="entity-meta">
      ${enemy.block > 0 ? `<span class="badge block">🛡️ Block ${enemy.block}</span>` : ''}
      ${statusBadges([['💪 STR', enemy.strength, 'buff'], ['🎯 Vuln', enemy.vulnerable, 'debuff'],
        ['🌀 Weak', enemy.weak, 'debuff'], ['🔥 Burn', enemy.burn, 'burn']])}
    </div>
  </div>`;
}

function renderCombat(run) {
  const c = run.combat;
  const selected = c.hand.find((h) => h.uid === c.selectedUid);
  const hint = c.busy ? 'Enemies are acting…'
    : c.targetingPotion !== null ? 'Choose an enemy for the potion (Esc to cancel).'
    : selected ? `Choose a target for ${esc(cardName(selected))} — click an enemy, or ←/→ + Enter. Esc cancels.`
    : 'Click a card (or press 1–9). Targeted cards then ask for an enemy. E ends the turn.';
  const hand = c.hand.map((card, i) => cardHtml(card, {
    action: 'play-card', index: i, selected: card.uid === c.selectedUid,
    playable: canPlay(run, card),
  })).join('');
  return `<section class="screen combat-screen">
    <div class="battlefield">
      <div class="player">
        ${floatersFor(run, 'player')}
        <div class="player-art">🧙</div>
        <div class="enemy-name">Ember Knight — you</div>
        ${hpBar(run.hp, run.maxHp)}
        <div class="entity-meta">
          ${c.block > 0 ? `<span class="badge block">🛡️ Block ${c.block}</span>` : ''}
          ${statusBadges([['💪 STR', c.strength, 'buff'], ['🪨 DEX', c.dexterity, 'buff'],
            ['🌀 Weak', c.weak, 'debuff'], ['🎯 Vuln', c.vulnerable, 'debuff']])}
          ${c.powers.map((p) => `<span class="badge power" title="${esc(p.name)}">${p.icon} ${esc(p.name)} ${p.amount}</span>`).join('')}
        </div>
      </div>
      <div class="versus">⚔️<span>Turn ${c.turn}</span></div>
      <div class="enemies">${c.enemies.map((e, i) => enemyHtml(run, e, i)).join('')}</div>
      <aside class="combat-log"><h3>Battle log</h3>${c.log.slice(-7).map((l) => `<p>${esc(l)}</p>`).join('')}</aside>
    </div>
    <div class="combat-hint">${hint}</div>
    <div class="hand-row">
      <div class="energy-orb" title="Energy: spend it to play cards; refills each turn">
        <span class="energy-num">${c.energy}</span><span class="energy-max">/ ${c.maxEnergy} ⚡</span>
      </div>
      <div class="pile" title="Draw pile">🂠<b>${c.drawPile.length}</b><span>Draw</span></div>
      <div class="hand">${hand || '<p class="empty-hand">Hand empty — end the turn to draw.</p>'}</div>
      <div class="pile" title="Discard pile">♻️<b>${c.discardPile.length}</b><span>Discard</span></div>
      <div class="pile" title="Exhausted cards are gone for this combat">🔥<b>${c.exhaustPile.length}</b><span>Exhaust</span></div>
      <button class="end-turn" data-action="end-turn" ${c.busy ? 'disabled' : ''}>End Turn ⏭<span>E</span></button>
    </div>
  </section>`;
}

function renderReward(run) {
  const r = run.reward;
  const gains = [`🪙 +${r.gold} gold`];
  if (r.potion) gains.push(`${POTION_LIBRARY[r.potion].icon} ${POTION_LIBRARY[r.potion].name}`);
  if (r.relic) gains.push(`${RELIC_LIBRARY[r.relic].icon} Relic: ${RELIC_LIBRARY[r.relic].name}`);
  if (run.relics.includes('heart')) gains.push('❤️‍🔥 Ember Heart healed 6');
  return `<section class="screen reward-screen">
    <h2>${r.boss ? '🗼 THE SPIRE FALLS!' : '🏆 Victory!'}</h2>
    <p class="reward-gains">${gains.join(' &nbsp;·&nbsp; ')}</p>
    ${r.boss ? `<p class="screen-hint">The Hollow Spire cracks open and dawn pours through.</p>
      <button class="big-btn primary" data-action="finish-run">Claim the Dawn →</button>`
    : `<p class="screen-hint">Choose a card to add to your deck — or skip to keep it lean.</p>
      <div class="choice-row">${r.cards.map((card) => cardHtml(card, { action: 'take-card' })).join('')}</div>
      <button class="big-btn" data-action="skip-card">Skip — take no card</button>`}
  </section>`;
}

function renderShop(run) {
  const s = run.shop;
  return `<section class="screen shop-screen">
    <h2>🛒 The Ash Merchant</h2>
    <p class="screen-hint">"Cards, relics, tonics — everything must burn." You carry 🪙 ${run.gold}.</p>
    <div class="choice-row shop-cards">${s.cards.map((item) => cardHtml(item.card, {
      action: item.sold ? '' : 'buy-card', price: item.price, sold: item.sold,
      playable: run.gold >= item.price && !item.sold,
    })).join('')}</div>
    <div class="shop-shelf">
      ${s.relics.map((item, i) => `<button class="shelf-item" data-action="buy-relic" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        <span class="shelf-icon">${RELIC_LIBRARY[item.id].icon}</span><b>${RELIC_LIBRARY[item.id].name}</b>
        <small>${RELIC_LIBRARY[item.id].text}</small><span class="card-price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</span></button>`).join('')}
      ${s.potions.map((item, i) => `<button class="shelf-item" data-action="buy-potion" data-index="${i}" ${item.sold || run.gold < item.price ? 'disabled' : ''}>
        <span class="shelf-icon">${POTION_LIBRARY[item.id].icon}</span><b>${POTION_LIBRARY[item.id].name}</b>
        <small>${POTION_LIBRARY[item.id].text}</small><span class="card-price">${item.sold ? 'SOLD' : `🪙 ${item.price}`}</span></button>`).join('')}
      <button class="shelf-item" data-action="buy-heal" ${s.healed || run.gold < s.healPrice || run.hp >= run.maxHp ? 'disabled' : ''}>
        <span class="shelf-icon">🍲</span><b>Hot Stew</b><small>Heal 18 HP now.</small>
        <span class="card-price">${s.healed ? 'EATEN' : `🪙 ${s.healPrice}`}</span></button>
      <button class="shelf-item" data-action="open-remove" ${run.gold < run.removeCost ? 'disabled' : ''}>
        <span class="shelf-icon">✂️</span><b>Card Removal</b><small>Remove a card from your deck forever.</small>
        <span class="card-price">🪙 ${run.removeCost}</span></button>
    </div>
    <button class="big-btn primary" data-action="leave-room">Leave the shop →</button>
  </section>`;
}

function renderRest(run) {
  const heal = Math.round(run.maxHp * 0.3);
  return `<section class="screen rest-screen">
    <h2>🏕️ Rest Site</h2>
    <p class="screen-hint">A sheltered alcove, a low fire, a moment to breathe. Choose one:</p>
    <div class="choice-row">
      <button class="choice-card" data-action="rest-heal">
        <span class="choice-icon">🛌</span><b>Rest</b>
        <small>Heal ${heal} HP (30% of max).<br>Now ❤️ ${run.hp} / ${run.maxHp}</small>
      </button>
      <button class="choice-card" data-action="open-upgrade">
        <span class="choice-icon">⚒️</span><b>Smith</b>
        <small>Upgrade a card in your deck —<br>more damage, more block, forever.</small>
      </button>
    </div>
  </section>`;
}

function renderEvent(run) {
  const ev = run.event;
  return `<section class="screen event-screen">
    <div class="event-icon">${ev.def.icon}</div>
    <h2>${esc(ev.def.title)}</h2>
    <p class="event-text">${esc(ev.def.text)}</p>
    ${ev.result ? `<p class="event-result">${esc(ev.result)}</p>
      <button class="big-btn primary" data-action="leave-room">Continue →</button>`
    : `<div class="event-choices">${ev.def.choices.map((choice, i) => `
      <button class="big-btn" data-action="event-choice" data-index="${i}"
        ${choice.needsGold && run.gold < choice.needsGold ? 'disabled' : ''}>${esc(choice.label)}</button>`).join('')}
      </div>`}
  </section>`;
}

function renderTreasure(run) {
  const t = run.treasure;
  return `<section class="screen treasure-screen">
    <div class="event-icon">💎</div>
    <h2>Treasure Room</h2>
    <p class="event-text">A chest of black iron sits open, still warm.</p>
    <p class="event-result">${t.relic ? `${RELIC_LIBRARY[t.relic].icon} <b>${RELIC_LIBRARY[t.relic].name}</b> — ${RELIC_LIBRARY[t.relic].text}` : '🪙 A pile of gold coins.'}
    <br>🪙 +${t.gold} gold</p>
    <button class="big-btn primary" data-action="leave-room">Take it and climb →</button>
  </section>`;
}

function statsHtml(run) {
  const s = run.stats;
  const score = run.floor * 100 + s.kills * 25 + run.deck.length * 5 + run.relics.length * 40
    + Math.max(0, run.hp) * 2 + (run.screen === 'victory' ? 1000 : 0);
  return `<div class="stats-grid">
    <div><b>${Math.min(run.floor + 1, FLOORS)} / ${FLOORS}</b><span>Floors climbed</span></div>
    <div><b>${s.kills}</b><span>Enemies felled</span></div>
    <div><b>${s.cardsPlayed}</b><span>Cards played</span></div>
    <div><b>${s.damageDealt}</b><span>Damage dealt</span></div>
    <div><b>${run.deck.length}</b><span>Final deck size</span></div>
    <div><b>${run.relics.length}</b><span>Relics held</span></div>
    <div><b>${s.turns}</b><span>Turns taken</span></div>
    <div><b>${score}</b><span>Run score</span></div>
  </div>`;
}

function renderEnd(run) {
  const won = run.screen === 'victory';
  return `<section class="screen end-screen">
    <div class="event-icon">${won ? '🌅' : '💀'}</div>
    <h2>${won ? 'DAWN OVER THE ASHES' : 'THE SPIRE CLAIMS ANOTHER'}</h2>
    <p class="event-text">${won
      ? 'The Hollow Spire is broken, your deck is legend, and the embers finally rest.'
      : `You fell on floor ${Math.min(run.floor + 1, FLOORS)}. The deck remembers. Climb again.`}</p>
    ${statsHtml(run)}
    ${relicRow(run)}
    <div class="title-buttons">
      <button class="big-btn primary" data-action="new-run">↻ New Run (new seed)</button>
      <button class="big-btn" data-action="retry-seed">Retry seed ${run.seed}</button>
    </div>
  </section>`;
}

function overlayHtml(run) {
  if (!run.overlay) return '';
  if (run.overlay === 'help') {
    return `<div class="overlay"><div class="overlay-box help-box">
      <h2>How to play Emberbound</h2>
      <div class="help-cols">
        <div><h3>🗺️ The climb</h3><p>Pick a glowing room on the map each floor. Battles earn gold and a choice of
        3 cards; elites also drop relics. Rests heal or upgrade, shops sell cards and remove weak ones,
        mysteries gamble. Floor ${FLOORS} is the boss — beat it to win the run. Death ends the run.</p>
        <h3>🂠 Building the deck</h3><p>You start with 10 cards. Every card you add is drawn again and again,
        so a lean deck of strong cards beats a bloated one. Upgrades (Smith, forge events) are permanent.</p></div>
        <div><h3>⚔️ Combat</h3><p>Each turn: draw 5, gain <b>3 ⚡ Energy</b>. Cards cost energy; Block absorbs
        damage but fades next turn. The bubble over each enemy is its <b>intent</b> — exactly what it will do
        after you end your turn. <b>Vulnerable</b> = +50% damage taken, <b>Weak</b> = −25% damage dealt,
        <b>Burn</b> ticks down each enemy turn, <b>Strength</b> adds to every hit.</p>
        <h3>⌨️ Controls</h3><p>Mouse: click cards, enemies, rooms. Keys: <b>1–9</b> play a card,
        <b>←/→ + Enter</b> aim it, <b>E</b> end turn, <b>Esc</b> cancel, <b>D</b> deck, <b>M</b> map, <b>H</b> help.</p></div>
      </div>
      <button class="big-btn primary" data-action="close-overlay">Close</button>
    </div></div>`;
  }
  if (run.overlay === 'map') {
    return `<div class="overlay"><div class="overlay-box">
      <h2>🗺️ The Hollow Spire</h2>${mapHtml(run, false)}
      <button class="big-btn primary" data-action="close-overlay">Close</button>
    </div></div>`;
  }
  if (run.overlay === 'deck' || run.overlay === 'upgrade' || run.overlay === 'remove') {
    const mode = run.overlay;
    const title = mode === 'deck' ? `🂠 Your deck (${run.deck.length} cards)`
      : mode === 'upgrade' ? '⚒️ Choose a card to upgrade' : '✂️ Choose a card to remove forever';
    const sorted = [...run.deck].sort((a, b) => cardName(a).localeCompare(cardName(b)));
    return `<div class="overlay"><div class="overlay-box deck-box">
      <h2>${title}</h2>
      <div class="deck-grid">${sorted.map((card) => cardHtml(card, {
        action: mode === 'deck' ? '' : mode === 'upgrade' ? 'upgrade-card' : 'remove-card',
        playable: mode !== 'upgrade' || !card.upgraded,
      })).join('')}</div>
      <button class="big-btn" data-action="close-overlay">${mode === 'deck' ? 'Close' : 'Cancel'}</button>
    </div></div>`;
  }
  return '';
}

export function renderApp(root, run) {
  const screens = {
    title: renderTitle, map: renderMap, combat: renderCombat, reward: renderReward,
    shop: renderShop, rest: renderRest, event: renderEvent, treasure: renderTreasure,
    victory: renderEnd, defeat: renderEnd,
  };
  const showTop = run.screen !== 'title';
  root.innerHTML = `${showTop ? topBar(run) : ''}${screens[run.screen](run)}
    ${run.message ? `<div class="toast">${esc(run.message)}</div>` : ''}${overlayHtml(run)}`;
}
