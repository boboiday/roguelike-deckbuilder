// Rendering: HUD, cards, combat stage, title / reward / ending screens.

function hudHtml() {
  const relics = S.relics.map((id) => {
    const r = RELICS.find((x) => x.id === id);
    return `<span class="relic" title="${r.name}: ${r.text}">${r.icon}</span>`;
  }).join('');
  return `<header class="hud">
    <div class="hud-brand">🐋 PAPER LEVIATHAN</div>
    <div class="hud-stat hp">❤ ${S.hp}<small>/${S.maxHp}</small></div>
    <div class="hud-stat gold">🪙 ${S.gold}</div>
    <div class="hud-stat">🗺 Floor ${S.floor || '—'}/7</div>
    <div class="hud-stat">🂠 Deck ${S.deck.length}</div>
    <div class="hud-relics">${relics || '<span class="relic-none">no relics yet</span>'}</div>
    <div class="hud-seed">seed ${S.seed}</div>
    <button class="hud-btn" data-action="mute" title="Toggle sound">${S.muted ? '🔇' : '🔊'}</button>
    <button class="hud-btn" data-action="new-run" title="Abandon run, chart a new sea">↻ New run</button>
  </header>`;
}

function cardHtml(inst, opts = {}) {
  const c = cardView(inst);
  const cost = opts.cost ?? c.cost;
  const afford = opts.afford !== false;
  return `<div class="card rarity-${c.rarity} ${opts.selected ? 'selected' : ''} ${afford ? '' : 'unaffordable'} ${opts.mini ? 'mini' : ''}"
      style="--hue:${c.hue}" ${opts.attrs || ''}>
    <div class="card-cost" title="Ink cost">${cost}</div>
    <div class="card-name">${c.name}</div>
    <div class="card-art">${c.icon}</div>
    <div class="card-type">${c.type} · ${c.rarity}${c.target === 'all' ? ' · ALL' : c.target === 'enemy' ? ' · target' : ''}</div>
    <div class="card-text">${c.text}</div>
  </div>`;
}

function statusChips(e) {
  const chips = [];
  if (e.block) chips.push(`<span class="chip block">🛡 ${e.block}</span>`);
  if (e.soak) chips.push(`<span class="chip soak">💧 Soaked ${e.soak}</span>`);
  if (e.mark) chips.push(`<span class="chip mark">◎ Marked ${e.mark}</span>`);
  if (e.weak) chips.push(`<span class="chip weak">▼ Weak ${e.weak}</span>`);
  if (e.fold) chips.push(`<span class="chip fold">⬆ Folded ${e.fold}</span>`);
  return chips.join('');
}

function enemyHtml(e, selectable) {
  if (e.dead) return `<div class="enemy dead" id="enemy-${e.uid}"><div class="enemy-art">${e.art}</div><div class="enemy-name">${e.name}</div><div class="sunk">SUNK ✓</div></div>`;
  const pct = Math.max(0, (e.hp / e.maxHp) * 100);
  const intent = e.intent;
  const intentCls = intent.kind === 'attack' || intent.kind === 'multi' ? 'danger' : intent.kind === 'defend' ? 'guard' : 'trick';
  return `<div class="enemy ${e.boss ? 'boss' : ''} ${selectable ? 'targetable' : ''}" id="enemy-${e.uid}"
      data-action="target" data-uid="${e.uid}" title="${selectable ? 'Click to target' : e.name}">
    <div class="intent ${intentCls}"><b>${intentText(e)}</b><small>${intent.label}</small></div>
    <div class="enemy-art">${e.art}</div>
    <div class="enemy-name">${e.name}</div>
    <div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span>${e.hp} / ${e.maxHp} HP</span></div>
    <div class="chips">${statusChips(e)}</div>
  </div>`;
}

function combatHtml() {
  const c = S.combat;
  const selectable = c.selected >= 0;
  const hand = c.hand.map((inst, i) => {
    const cost = cardCost(inst);
    const rot = (i - (c.hand.length - 1) / 2) * 4;
    const lift = Math.abs(i - (c.hand.length - 1) / 2) * 7;
    return `<div class="hand-slot" style="--rot:${rot}deg;--lift:${lift}px;z-index:${i + 1}">
      ${cardHtml(inst, { cost, afford: cost <= c.ink, selected: c.selected === i,
        attrs: `data-action="card" data-i="${i}" title="Play (key ${i + 1})"` })}
      <div class="key-hint">${i + 1}</div></div>`;
  }).join('');
  const playerChips = [
    c.block ? `<span class="chip block">🛡 Hull ${c.block}</span>` : '',
    c.fold ? `<span class="chip fold">⬆ Folded ${c.fold}</span>` : '',
    c.weak ? `<span class="chip weak">▼ Weak ${c.weak}</span>` : '',
    c.hullPerTurn ? `<span class="chip block">🛠 +${c.hullPerTurn} Hull/turn</span>` : '',
    c.nextInk ? `<span class="chip soak">🖋 +${c.nextInk} Ink next turn</span>` : '',
  ].join('');
  return `<section class="screen combat-screen">
    <div class="combat-top">
      <div class="turn-banner">${c.nodeType === 'boss' ? '🐙 BOSS' : c.nodeType === 'elite' ? '☠ ELITE' : '⚔ BATTLE'} · Turn ${c.turn}</div>
      <div class="combat-log">${c.log}</div>
    </div>
    <div class="stage">
      <div class="player-side" id="player">
        <div class="player-boat">⛵</div>
        <div class="player-name">You, the Cartographer</div>
        <div class="hpbar player-hp"><div class="hpfill" style="width:${Math.max(0, S.hp / S.maxHp * 100)}%"></div><span>❤ ${S.hp} / ${S.maxHp}</span></div>
        <div class="chips">${playerChips || '<span class="chip none">no status</span>'}</div>
        <div class="ink-orb" title="Ink: your energy this turn"><b>${c.ink}</b><small>INK</small></div>
      </div>
      <div class="enemies">${c.enemies.map((e) => enemyHtml(e, selectable)).join('')}</div>
    </div>
    <div class="combat-bottom">
      <div class="pile" title="Draw pile">🂠<b>${c.drawPile.length}</b><small>DECK</small></div>
      <div class="hand">${hand || '<div class="empty-hand">Hand empty — end the turn (E)</div>'}</div>
      <div class="pile" title="Discard pile">♻<b>${c.discard.length}</b><small>DISCARD</small></div>
      <div class="pile exhaust" title="Exhausted (gone this combat)">🔥<b>${c.exhaust.length}</b><small>EXHAUST</small></div>
      <button class="end-turn" data-action="end-turn" ${c.busy ? 'disabled' : ''}>END TURN ⏭<small>press E</small></button>
    </div>
    <p class="hint">${selectable ? '🎯 Now click a glowing enemy to strike it.' :
      'Click a card (or keys 1–5) to play it. Soaked/Marked enemies take extra damage. Read intents before you spend Ink!'}</p>
  </section>`;
}

function titleHtml() {
  return `<section class="screen center-screen title-screen">
    <div class="title-kraken">🐙</div>
    <h1 class="game-title">PAPER<br>LEVIATHAN</h1>
    <p class="tagline">A tide-chart deckbuilder. Fold cards, soak monsters,<br>and sail the branching chart to the edge of the page.</p>
    <div class="howto">
      <span>🂠 Draft a deck of folds &amp; ink</span><span>🖋 Spend 3 Ink a turn</span>
      <span>⚔ Read enemy intents, then plan</span><span>🗺 Choose your route to the Kraken</span>
    </div>
    <button class="start-btn" data-action="start">⛵ Set Sail — New Run</button>
    <p class="hint">Mouse or keys 1–5 + E. Every run is a new sea (random seed).</p>
  </section>`;
}

function rewardHtml() {
  const r = S.reward;
  return `<section class="screen center-screen">
    <h2 class="screen-title">${r.elite ? '☠ Elite sunk!' : '⚔ Victory!'}</h2>
    <p class="screen-sub">Salvage: <b class="gold">🪙 +${r.gold} gold</b>${r.relic ? ` · Relic found: <b>${r.relic.icon} ${r.relic.name}</b> — ${r.relic.text}` : ''}
      <br>Fold one card into your deck (deck: ${S.deck.length} cards):</p>
    <div class="reward-row">${r.choices.map((id) =>
      `<button class="reward-slot" data-action="reward" data-id="${id}">${cardHtml({ id, up:false })}</button>`).join('')}
    </div>
    <button class="big-choice" data-action="reward" data-id="">Skip — keep the deck lean →</button>
  </section>`;
}

function endHtml(won) {
  return `<section class="screen center-screen">
    <div class="event-icon">${won ? '🏆' : '🌊'}</div>
    <h2 class="screen-title">${won ? 'The chart is complete!' : 'The sea folds over you…'}</h2>
    <p class="event-text">${won
      ? 'The Paper Kraken unfolds into a harmless paper boat. You draw a small, smug island where it sank, and name it after yourself.'
      : 'Your chart drifts away, ink running. Somewhere, a squid is wearing your hat.'}</p>
    <div class="run-stats">
      <span>🗺 Floor reached <b>${S.floor}/7</b></span><span>☠ Foes sunk <b>${S.kills}</b></span>
      <span>🂠 Deck <b>${S.deck.length} cards</b></span><span>🪙 Gold <b>${S.gold}</b></span>
      <span>✒ Cards played <b>${S.cardsPlayedRun}</b></span><span>🎲 Seed <b>${S.seed}</b></span>
    </div>
    <button class="start-btn" data-action="start">↻ Chart a New Sea</button>
  </section>`;
}
