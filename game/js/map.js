// The chart: branching map plus rest / shop / event rooms.

const NODE_META = {
  battle: { icon:'⚔', label:'Battle', cls:'battle' },
  elite:  { icon:'☠', label:'Elite', cls:'elite' },
  rest:   { icon:'🏝', label:'Rest Cove', cls:'rest' },
  shop:   { icon:'⚖', label:'Chart Shop', cls:'shop' },
  event:  { icon:'?', label:'Strange Waters', cls:'event' },
  boss:   { icon:'🐙', label:'PAPER KRAKEN', cls:'boss' },
};

const pos = (n) => ({ x: 70 + n.col * 158, y: 110 + n.row * 150 });

function mapHtml() {
  const avail = new Set(availableNodes().map((n) => n.id));
  let lines = '';
  for (const n of S.map) for (const t of n.next) {
    const a = pos(n), b = pos(S.map.find((x) => x.id === t));
    const live = n.id === S.currentNode || (!S.currentNode && n.col === 0);
    lines += `<path d="M${a.x} ${a.y} C ${a.x + 70} ${a.y}, ${b.x - 70} ${b.y}, ${b.x} ${b.y}"
      class="route ${n.done ? 'sailed' : ''} ${live && avail.has(t) ? 'open' : ''}"/>`;
  }
  const nodes = S.map.map((n) => {
    const p = pos(n), meta = NODE_META[n.type];
    const state = n.done ? 'done' : n.id === S.currentNode ? 'here' : avail.has(n.id) ? 'open' : 'locked';
    return `<button class="node ${meta.cls} ${state}" style="left:${p.x}px;top:${p.y}px"
      data-action="node" data-id="${n.id}" ${state !== 'open' ? 'disabled' : ''}
      title="${meta.label}">${n.done ? '✓' : meta.icon}<span>${meta.label}</span></button>`;
  }).join('');
  return `<section class="screen map-screen">
    <h2 class="screen-title">🗺 The Folded Sea — choose your next room</h2>
    <p class="screen-sub">${S.message || 'Every route ends at the Kraken. Elites guard relics; coves mend hulls.'}</p>
    <div class="chart"><svg class="routes" viewBox="0 0 1100 470" preserveAspectRatio="none">${lines}</svg>${nodes}
      <div class="compass-rose">✦<span>N</span></div>
      <div class="sea-label" style="left:196px;top:322px">the shallows</div>
      <div class="sea-label" style="left:560px;top:26px">here be folds</div>
      <div class="sea-label danger" style="left:872px;top:30px">the edge of the page →</div>
    </div>
    <p class="hint">Glowing rooms are reachable. ⚔ battle · ☠ elite (relic!) · 🏝 rest · ⚖ shop · ? strange waters · 🐙 boss</p>
  </section>`;
}

function enterNode(id) {
  const node = S.map.find((n) => n.id === id);
  if (!node || !availableNodes().includes(node)) return;
  S.currentNode = id; S.floor = node.col + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') { startCombat(node.type); return; }
  node.done = true;
  if (node.type === 'rest') S.screen = 'rest';
  if (node.type === 'shop') { makeShop(); S.screen = 'shop'; }
  if (node.type === 'event') { S.event = S.rng.pick(EVENTS); S.screen = 'event'; }
}

const EVENTS = [
  { title:'A Message in a Bottle', icon:'🍾',
    text:'Inside: a chart of a shortcut, drawn in confident red ink. Following it means rough water.',
    choices:[
      { label:'Sail the shortcut — lose 6 HP, gain a random card', run(){ S.hp -= 6; const c = S.rng.pick(CARDS.filter(x=>x.rarity!=='starter')); S.deck.push({id:c.id,up:false}); return `You gain ${c.name}. The hull groans, but the chart was true.`; } },
      { label:'Sell the chart — gain 45 gold', run(){ S.gold += 45; return 'A passing trader pays well for confident ink.'; } },
    ] },
  { title:'The Drowned Library', icon:'📚',
    text:'Waterlogged shelves rise from the waves. One book is still dry, humming faintly.',
    choices:[
      { label:'Read it — upgrade a random card', run(){ const c = S.rng.pick(S.deck.filter(x=>!x.up)); if (c) c.up = true; return c ? `${cardView(c).name} — the margins rewrite themselves.` : 'Every page is already perfect.'; } },
      { label:'Rest among the shelves — heal 12 HP', run(){ S.hp = Math.min(S.maxHp, S.hp + 12); return 'You nap to the sound of turning pages.'; } },
    ] },
  { title:'A Gull With a Crown', icon:'👑',
    text:'It demands tribute. Its court of lesser gulls watches, judging.',
    choices:[
      { label:'Pay 30 gold — gain a relic', run(){ if (S.gold < 30) return 'You cannot afford the tribute. The gull is unimpressed.'; S.gold -= 30; const un = RELICS.filter(r=>!hasRelic(r.id)); if (!un.length) return 'The gull bows. You own every treasure already.'; const r = S.rng.pick(un); S.relics.push(r.id); return `The gull grants you the ${r.name}.`; } },
      { label:'Refuse — fight the court! (next room is rougher)', run(){ S.hp -= 4; S.gold += 35; return 'Feathers everywhere. You escape with their shiny hoard (+35 gold, -4 HP).'; } },
    ] },
  { title:'Still Water', icon:'🪞',
    text:'The sea is a perfect mirror. Your reflection rows a different boat, and waves.',
    choices:[
      { label:'Wave back — heal to full, lose 40 gold', run(){ S.gold = Math.max(0, S.gold - 40); S.hp = S.maxHp; return 'Your reflection tosses your coin purse overboard, then mends your hull.'; } },
      { label:'Row on — gain 8 max HP', run(){ S.maxHp += 8; S.hp += 8; return 'The mirror sea makes you sturdier. Max HP +8.'; } },
    ] },
];

function eventHtml() {
  const e = S.event;
  return `<section class="screen center-screen">
    <div class="event-icon">${e.icon}</div>
    <h2 class="screen-title">${e.title}</h2>
    <p class="event-text">${e.text}</p>
    <div class="choice-col">${e.choices.map((c, i) =>
      `<button class="big-choice" data-action="event" data-i="${i}">${c.label}</button>`).join('')}</div>
  </section>`;
}

function resolveEvent(i) {
  const msg = S.event.choices[i].run();
  S.message = msg; S.event = null;
  if (S.hp <= 0) S.screen = 'death'; else S.screen = 'map';
}

function restHtml() {
  const upgradable = S.deck.map((c, i) => ({ c, i })).filter(({ c }) => !c.up);
  return `<section class="screen center-screen">
    <div class="event-icon">🏝</div>
    <h2 class="screen-title">Rest Cove</h2>
    <p class="event-text">Palm shade, fresh water, and time to work on the chart. Choose one:</p>
    <div class="choice-row">
      <button class="big-choice" data-action="rest-heal">🩹 Mend the hull<br><b>Heal ${Math.round(S.maxHp * 0.3)} HP</b> (${S.hp}/${S.maxHp})</button>
      <button class="big-choice" data-action="rest-upgrade" ${upgradable.length ? '' : 'disabled'}>✒ Sharpen a fold<br><b>Upgrade a card</b> permanently</button>
    </div>
    <div id="upgrade-list"></div>
  </section>`;
}

function upgradeListHtml(cardHtml) {
  return `<p class="screen-sub">Pick a card to upgrade:</p><div class="mini-row">${
    S.deck.map((c, i) => c.up ? '' :
      `<button class="mini-card" data-action="upgrade" data-i="${i}">${cardHtml(c, { mini:true })}</button>`).join('')
  }</div>`;
}

function makeShop() {
  const pool = CARDS.filter((c) => c.rarity !== 'starter');
  const cards = [];
  while (cards.length < 3) {
    const c = S.rng.pick(pool);
    if (!cards.some((x) => x.id === c.id)) cards.push({ id: c.id, price: c.rarity === 'rare' ? 130 : c.rarity === 'uncommon' ? 85 : 55 });
  }
  const unowned = RELICS.filter((r) => !hasRelic(r.id));
  S.shop = { cards, relic: unowned.length ? { ...S.rng.pick(unowned), price: 150 } : null, removePrice: 60, removed: false };
}

function shopHtml(cardHtml) {
  const sh = S.shop;
  return `<section class="screen center-screen shop-screen">
    <h2 class="screen-title">⚖ The Chart Shop</h2>
    <p class="screen-sub">“Fine folds, honest ink.” You carry <b class="gold">🪙 ${S.gold} gold</b>.</p>
    <div class="reward-row">${sh.cards.map((c, i) => c.sold
      ? `<div class="sold-slot">SOLD</div>`
      : `<div class="shop-slot">${cardHtml({ id:c.id, up:false })}
         <button class="buy-btn" data-action="buy-card" data-i="${i}" ${S.gold < c.price ? 'disabled' : ''}>Buy · 🪙 ${c.price}</button></div>`).join('')}
    </div>
    <div class="choice-row">
      ${sh.relic ? `<button class="big-choice" data-action="buy-relic" ${S.gold < sh.relic.price || sh.relic.sold ? 'disabled' : ''}>
        ${sh.relic.icon} ${sh.relic.name}<br><small>${sh.relic.text}</small><br><b>${sh.relic.sold ? 'SOLD' : `🪙 ${sh.relic.price}`}</b></button>` : ''}
      <button class="big-choice" data-action="remove-card" ${S.gold < sh.removePrice || sh.removed ? 'disabled' : ''}>
        🗑 Thin the deck<br><small>Remove a card forever</small><br><b>${sh.removed ? 'Done' : `🪙 ${sh.removePrice}`}</b></button>
      <button class="big-choice leave" data-action="leave-shop">⛵ Sail on →</button>
    </div>
    <div id="remove-list"></div>
  </section>`;
}
