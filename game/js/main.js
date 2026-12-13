// Entry point: wires screens, input (mouse + keys) and screenshot states.

const app = document.getElementById('app');
const floaters = document.getElementById('floaters');

function screenHtml() {
  switch (S.screen) {
    case 'title': return titleHtml();
    case 'map': return mapHtml();
    case 'combat': return combatHtml();
    case 'reward': return rewardHtml();
    case 'rest': return restHtml();
    case 'shop': return shopHtml(cardHtml);
    case 'event': return eventHtml();
    case 'victory': return endHtml(true);
    case 'death': return endHtml(false);
    default: return titleHtml();
  }
}

function render() {
  app.innerHTML = (S.screen === 'title' ? '' : hudHtml()) + screenHtml();
  drainFloaters();
}

function drainFloaters() {
  while (events.length) {
    const e = events.shift();
    const anchor = document.getElementById(e.target);
    const x = anchor ? anchor.getBoundingClientRect().left + anchor.offsetWidth / 2 : innerWidth / 2;
    const y = anchor ? anchor.getBoundingClientRect().top + 70 : innerHeight / 3;
    const el = document.createElement('div');
    el.className = `floater ${e.kind}${e.still ? ' still' : ''}`;
    el.textContent = e.text;
    el.style.left = `${x + (Math.random() * 44 - 22)}px`;
    el.style.top = `${y}px`;
    floaters.appendChild(el);
    if (anchor && (e.kind === 'dmg' || e.kind === 'hurt')) {
      anchor.classList.remove('shake'); void anchor.offsetWidth; anchor.classList.add('shake');
    }
    setTimeout(() => el.remove(), 1250);
  }
}

function afterAction(result) {
  if (result === 'victory' || result === 'reward') { /* screen already set */ }
  render();
}

app.addEventListener('click', async (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const a = el.dataset.action;
  if (a === 'start') { newRun(); render(); }
  else if (a === 'new-run') { S.screen = 'title'; render(); }
  else if (a === 'mute') { S.muted = !S.muted; render(); }
  else if (a === 'node') { enterNode(el.dataset.id); render(); }
  else if (a === 'card') { afterAction(playCard(Number(el.dataset.i))); }
  else if (a === 'target') {
    const c = S.combat;
    if (c && c.selected >= 0) afterAction(playCard(c.selected, Number(el.dataset.uid)));
  }
  else if (a === 'end-turn') { await endTurn(render); }
  else if (a === 'reward') { takeReward(el.dataset.id || null); sfx.gold(); render(); }
  else if (a === 'rest-heal') {
    S.hp = Math.min(S.maxHp, S.hp + Math.round(S.maxHp * 0.3));
    S.message = 'Hull mended under the palms. You feel almost seaworthy.';
    S.screen = 'map'; sfx.win(); render();
  }
  else if (a === 'rest-upgrade') {
    document.getElementById('upgrade-list').innerHTML = upgradeListHtml(cardHtml);
  }
  else if (a === 'upgrade') {
    const c = S.deck[Number(el.dataset.i)]; c.up = true;
    S.message = `${cardView(c).name} — sharper folds, deeper cuts.`;
    S.screen = 'map'; sfx.play(); render();
  }
  else if (a === 'buy-card') {
    const item = S.shop.cards[Number(el.dataset.i)];
    if (S.gold >= item.price && !item.sold) { S.gold -= item.price; item.sold = true; S.deck.push({ id:item.id, up:false }); sfx.gold(); }
    render();
  }
  else if (a === 'buy-relic') {
    const r = S.shop.relic;
    if (r && !r.sold && S.gold >= r.price) { S.gold -= r.price; r.sold = true; S.relics.push(r.id); sfx.gold(); }
    render();
  }
  else if (a === 'remove-card') {
    const list = document.getElementById('remove-list');
    list.innerHTML = `<p class="screen-sub">Remove which card forever?</p><div class="mini-row">${
      S.deck.map((c, i) => `<button class="mini-card" data-action="remove" data-i="${i}">${cardHtml(c, { mini:true })}</button>`).join('')
    }</div>`;
  }
  else if (a === 'remove') {
    if (S.gold >= S.shop.removePrice && !S.shop.removed) {
      S.gold -= S.shop.removePrice; S.shop.removed = true;
      S.deck.splice(Number(el.dataset.i), 1); sfx.play();
    }
    render();
  }
  else if (a === 'leave-shop') { S.message = 'The shopkeeper waves a paper flag as you sail on.'; S.screen = 'map'; render(); }
  else if (a === 'event') { resolveEvent(Number(el.dataset.i)); render(); }
});

document.addEventListener('keydown', async (ev) => {
  if (S.screen !== 'combat' || !S.combat || S.combat.busy) return;
  if (ev.key >= '1' && ev.key <= '9') afterAction(playCard(Number(ev.key) - 1));
  else if (ev.key.toLowerCase() === 'e') await endTurn(render);
  else if (ev.key === 'Escape' && S.combat.selected >= 0) { S.combat.selected = -1; render(); }
});

// ---- Deterministic showcase states for screenshots (?shot=...) ----
// Built through the game's own rules so the shots show real mid-run states.
function setupShot(kind) {
  newRun(424242);
  S.hp = 54; S.gold = 137; S.floor = 3;
  S.relics = ['inkwell', 'keel', 'lens'];
  S.deck.push({ id:'soakall', up:false }, { id:'fold', up:true }, { id:'tide', up:false },
              { id:'anchor', up:false }, { id:'gull', up:false }, { id:'lantern', up:false });
  if (kind === 'map') {
    S.map[0].done = true; S.map[4].done = true; S.currentNode = S.map[4].id;
    S.message = 'Two rooms behind you. The elite strait glows red — relics hide there.';
    S.screen = 'map'; return;
  }
  if (kind === 'reward') {
    S.reward = { gold: 34, choices: ['leviathan', 'reef', 'compass'], relic: null, elite: false };
    S.screen = 'reward'; return;
  }
  if (kind === 'boss') {
    S.floor = 7; S.hp = 47; S.currentNode = 'boss';
    S.deck.push({ id:'kraken', up:false }, { id:'leviathan', up:true });
    startCombat('boss');
    const c = S.combat;
    c.enemies[0].hp = 96; c.enemies[0].soak = 3; c.enemies[0].mark = 2; c.enemies[0].fold = 3;
    c.enemies[0].intent = { kind:'multi', dmg:6, hits:3, w:1, label:'Eightfold Grasp' };
    c.block = 11; c.fold = 2; c.turn = 4; c.ink = 3;
    c.hand = [{id:'kraken',up:false},{id:'soakall',up:false},{id:'fold',up:true},{id:'tide',up:false},{id:'hull',up:false}];
    c.drawPile = c.drawPile.slice(0, 8); c.discard = [{id:'crease',up:false},{id:'splash',up:false},{id:'mark',up:false}];
    c.log = 'The Kraken winds up Eightfold Grasp — 9×3 incoming. Soak it, then strike!';
    return;
  }
  // default: rich mid-combat cover state
  S.currentNode = S.map[7].id;
  startCombat('elite');
  const c = S.combat;
  // Force the classic trio for a readable cover.
  while (c.enemies.length < 3) c.enemies.push({ ...c.enemies[0], uid: c.enemies.length });
  const kinds = [['siren', 31, { kind:'debuff', status:'weak', n:2, w:1, label:'Static Lullaby' }],
                 ['shark', 28, { kind:'attack', dmg:11, w:1, label:'Paper Bite' }],
                 ['squid', 19, { kind:'multi', dmg:3, hits:3, w:1, label:'Tentacle Flurry' }]];
  kinds.forEach(([kind, hp, intent], i) => {
    const e = c.enemies[i];
    e.kind = kind; e.uid = i; e.hp = hp; e.intent = intent; e.dead = false; e.boss = false;
    e.soak = i === 1 ? 2 : 1; e.mark = i === 1 ? 2 : 0; e.weak = i === 2 ? 1 : 0; e.block = i === 0 ? 6 : 0; e.fold = 0;
  });
  c.enemies.forEach((e) => { e.name = ENEMIES[e.kind].name; e.art = ENEMIES[e.kind].art; e.maxHp = ENEMIES[e.kind].hp[1] + 8; });
  c.block = 9; c.fold = 2; c.turn = 3; c.ink = 3;
  c.hand = [{id:'soakall',up:false},{id:'crease2',up:false},{id:'mark',up:false},{id:'anchor',up:false},{id:'tide',up:false}];
  c.drawPile = c.drawPile.slice(0, 7);
  c.discard = [{id:'hull',up:false},{id:'crease',up:false},{id:'splash',up:false},{id:'hull',up:false}];
  c.exhaust = [{id:'lantern',up:false}];
  c.log = 'Shark is Soaked + Marked: every hit bites +4 deeper. Wave first, then anchor it!';
  // Float a fresh damage number over the shark for the cover shot; the
  // render() after setupShot anchors it, so defer one frame.
  setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => { events.push({ kind:'dmg', text:'-14', target:'enemy-1', still:true }); drainFloaters(); })), 2820);
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
render();
