// Combat rules: turns, Ink, Hull, statuses, intents, rewards.
// Rendering lives in render.js; this file only changes state and reports events.

const events = []; // {kind, text, target} drained by render for floaters
const ev = (kind, text, target) => events.push({ kind, text, target });

function startCombat(nodeType) {
  const pool = ENCOUNTERS[nodeType] || ENCOUNTERS.battle;
  const kinds = S.rng.pick(pool);
  const enemies = kinds.map((kind, i) => {
    const def = ENEMIES[kind];
    const hp = S.rng.int(def.hp[0], def.hp[1]) + (nodeType === 'elite' ? 8 : 0);
    return { uid: i, kind, name: def.name, art: def.art, boss: !!def.boss,
      hp, maxHp: hp, block: 0, soak: hasRelic('lens') ? 1 : 0, mark: 0, weak: 0, fold: 0,
      intent: null, dead: false, hitFlash: 0 };
  });
  S.combat = {
    nodeType, enemies, turn: 0, ink: 3, maxInk: 3, nextInk: 0,
    drawPile: S.rng.shuffle(S.deck.map((c) => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    block: hasRelic('keel') ? 8 : 0, fold: 0, weak: 0, hullPerTurn: 0,
    playedThisTurn: 0, firstCardFree: hasRelic('bell'), selected: -1, busy: false,
    log: nodeType === 'boss' ? 'The Paper Kraken unfolds from the deep!' :
         nodeType === 'elite' ? 'Something dangerous guards this strait…' : 'Hostile sails on the chart!',
  };
  S.screen = 'combat';
  startPlayerTurn(true);
}

function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = S.rng.shuffle(c.discard); c.discard = [];
      ev('info', 'Discard shuffled into deck', 'player');
    }
    if (c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
  sfx.draw();
}

function rollIntent(e) {
  const moves = ENEMIES[e.kind].moves;
  const total = moves.reduce((a, m) => a + m.w, 0);
  let r = S.rng.next() * total;
  for (const m of moves) { r -= m.w; if (r <= 0) { e.intent = m; return; } }
  e.intent = moves[0];
}

function intentText(e) {
  const m = e.intent; if (!m) return '';
  const dmg = Math.max(0, Math.floor(((m.dmg || 0) + e.fold) * (e.weak > 0 ? 0.75 : 1)));
  switch (m.kind) {
    case 'attack': return `⚔ ${dmg} dmg${m.soak ? ` +${m.soak} Soaked` : ''}`;
    case 'multi': return `⚔ ${dmg}×${m.hits} dmg`;
    case 'defend': return `🛡 +${m.block} Block`;
    case 'buff': return `⬆ +${m.n} Folded`;
    case 'debuff': return `▼ ${m.n} Weak on you`;
    default: return m.label;
  }
}

function startPlayerTurn(first = false) {
  const c = S.combat;
  c.turn++; c.playedThisTurn = 0; c.selected = -1;
  if (!first) c.block = 0;
  if (c.hullPerTurn) c.block += c.hullPerTurn;
  c.ink = c.maxInk + c.nextInk + (first && hasRelic('inkwell') ? 1 : 0);
  c.nextInk = 0;
  drawCards(5 + (first && hasRelic('sextant') ? 1 : 0));
  for (const e of c.enemies) if (!e.dead) rollIntent(e);
  if (S.hp > 0) c.log = first ? c.log : `Turn ${c.turn} — read the intents, then fold your plan.`;
}

function cardCost(inst) {
  const c = S.combat;
  if (c && c.firstCardFree && c.playedThisTurn === 0 && c.turn === 1) return 0;
  return cardView(inst).cost;
}

function damageEnemy(e, base, opts = {}) {
  const c = S.combat;
  let dmg = Math.floor((base + c.fold) * (c.weak > 0 ? 0.75 : 1));
  if (opts.perSoak) dmg += opts.perSoak * e.soak;
  if (e.soak > 0) dmg += e.soak;               // Soaked: takes extra damage
  if (e.mark > 0) dmg += e.mark;               // Marked: every hit bites deeper
  dmg = Math.max(0, dmg);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const dealt = dmg - blocked;
  e.hp -= dealt; e.hitFlash = Date.now();
  ev(blocked && !dealt ? 'block' : 'dmg', blocked && !dealt ? `Blocked ${blocked}` : `-${dealt}`, `enemy-${e.uid}`);
  sfx.hit();
  if (e.hp <= 0 && !e.dead) { e.dead = true; S.kills++; ev('info', `${e.name} sunk!`, `enemy-${e.uid}`); }
  return dealt;
}

function damagePlayer(base, source) {
  const c = S.combat;
  let dmg = Math.max(0, base);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const dealt = dmg - blocked;
  S.hp -= dealt;
  ev(dealt ? 'hurt' : 'block', dealt ? `-${dealt} HP` : `Hull blocks ${blocked}`, 'player');
  if (dealt) sfx.hurt(); else sfx.block();
  c.log = dealt ? `${source} hits for ${dealt}.` : `${source} breaks against your Hull.`;
}

function playCard(handIdx, targetUid = null) {
  const c = S.combat;
  if (!c || c.busy) return false;
  const inst = c.hand[handIdx]; if (!inst) return false;
  const card = cardView(inst);
  const cost = cardCost(inst);
  if (cost > c.ink) { c.log = `Not enough Ink for ${card.name} (needs ${cost}).`; ev('info', 'Not enough Ink!', 'player'); return false; }
  const alive = c.enemies.filter((e) => !e.dead);
  let targets = [];
  if (card.target === 'enemy') {
    const t = alive.find((e) => e.uid === targetUid) || (alive.length === 1 ? alive[0] : null);
    if (!t) { c.selected = handIdx; c.log = `Choose a target for ${card.name}.`; return 'select'; }
    targets = [t];
  } else if (card.target === 'all') targets = alive;

  c.ink -= cost; c.playedThisTurn++; S.cardsPlayedRun++;
  c.hand.splice(handIdx, 1); c.selected = -1;
  const fx = card.fx;
  const repeats = fx.repeatPerPlayed ? Math.max(1, c.playedThisTurn) : 1;
  for (let r = 0; r < repeats; r++) {
    for (const e of targets) {
      if (e.dead) continue;
      const hits = fx.hits || (fx.dmg ? 1 : 0);
      for (let h = 0; h < hits; h++) if (!e.dead) damageEnemy(e, fx.dmg, { perSoak: fx.dmgPerSoak });
      if (fx.soak) { e.soak += fx.soak; ev('status', `+${fx.soak} Soaked`, `enemy-${e.uid}`); }
      if (fx.mark) { e.mark += fx.mark; ev('status', `+${fx.mark} Marked`, `enemy-${e.uid}`); }
      if (fx.weak) { e.weak += fx.weak; ev('status', `+${fx.weak} Weak`, `enemy-${e.uid}`); }
    }
  }
  if (fx.block) { c.block += fx.block; ev('block', `+${fx.block} Hull`, 'player'); sfx.block(); }
  if (fx.blockPerHand) { const b = fx.blockPerHand * c.hand.length; c.block += b; ev('block', `+${b} Hull`, 'player'); }
  if (fx.heal) { const h = Math.min(fx.heal, S.maxHp - S.hp); S.hp += h; ev('heal', `+${h} HP`, 'player'); }
  if (fx.fold) { c.fold += fx.fold; ev('status', `+${fx.fold} Folded`, 'player'); }
  if (fx.hullPerTurn) { c.hullPerTurn += fx.hullPerTurn; ev('status', 'Dry Dock online', 'player'); }
  if (fx.energy) c.ink += fx.energy;
  if (fx.nextEnergy) c.nextInk += fx.nextEnergy;
  if (fx.gold) { S.gold += fx.gold; ev('gold', `+${fx.gold} gold`, 'player'); sfx.gold(); }
  if (fx.exhaustRandom && c.hand.length) {
    const i = S.rng.int(0, c.hand.length - 1);
    ev('info', `Burned ${cardView(c.hand[i]).name}`, 'player');
    c.exhaust.push(c.hand.splice(i, 1)[0]);
  }
  if (fx.draw) drawCards(fx.draw);
  if (fx.drawIfMarked && targets[0] && targets[0].mark > 0) drawCards(fx.drawIfMarked);
  sfx.play();
  c.log = `Played ${card.name}.`;
  if (fx.exhaustSelf) c.exhaust.push(inst); else c.discard.push(inst);
  if (c.enemies.every((e) => e.dead)) return finishCombat();
  return true;
}

async function endTurn(render) {
  const c = S.combat;
  if (!c || c.busy) return;
  c.busy = true; c.selected = -1;
  const kept = [];
  for (const inst of c.hand) (cardView(inst).fx.retain ? kept : c.discard).push(inst);
  c.hand = kept;
  c.log = 'Enemy turn…'; render();
  for (const e of c.enemies) {
    if (e.dead || S.hp <= 0) continue;
    await new Promise((r) => setTimeout(r, 520));
    const m = e.intent;
    e.block = 0;
    if (m.kind === 'attack' || m.kind === 'multi') {
      const hits = m.hits || 1;
      for (let h = 0; h < hits && S.hp > 0; h++) {
        damagePlayer(Math.floor((m.dmg + e.fold) * (e.weak > 0 ? 0.75 : 1)), `${e.name} — ${m.label}`);
        render(); await new Promise((r) => setTimeout(r, 300));
      }
      if (m.soak && S.hp > 0) { c.weak += 0; ev('status', 'Soaked!', 'player'); }
    } else if (m.kind === 'defend') { e.block += m.block; ev('block', `+${m.block} Block`, `enemy-${e.uid}`); c.log = `${e.name} hardens its shell.`; }
    else if (m.kind === 'buff') { e.fold += m.n; ev('status', `+${m.n} Folded`, `enemy-${e.uid}`); c.log = `${e.name} sharpens itself (+${m.n} damage).`; }
    else if (m.kind === 'debuff') { c.weak += m.n; ev('status', `+${m.n} Weak`, 'player'); c.log = `${e.name} clouds your charts — Weak ${m.n}.`; }
    render();
  }
  // Statuses tick down at end of the round.
  for (const e of c.enemies) { e.soak = Math.max(0, e.soak - 1); e.weak = Math.max(0, e.weak - 1); e.mark = Math.max(0, e.mark - 1); }
  c.weak = Math.max(0, c.weak - 1);
  c.busy = false;
  if (S.hp <= 0) { S.screen = 'death'; sfx.lose(); render(); return; }
  startPlayerTurn();
  render();
}

function finishCombat() {
  const c = S.combat;
  let gold = c.enemies.reduce((a, e) => a + S.rng.int(ENEMIES[e.kind].gold[0], ENEMIES[e.kind].gold[1]), 0);
  if (hasRelic('coin')) gold = Math.round(gold * 1.25);
  S.gold += gold;
  if (hasRelic('sail')) S.hp = Math.min(S.maxHp, S.hp + 6);
  const node = S.map.find((n) => n.id === S.currentNode);
  if (node) node.done = true;
  sfx.win(); sfx.gold();
  if (c.nodeType === 'boss') { S.screen = 'victory'; return 'victory'; }
  const pool = CARDS.filter((x) => x.rarity !== 'starter');
  const choices = [];
  while (choices.length < 3) {
    const pick = S.rng.pick(pool);
    if (!choices.includes(pick.id)) choices.push(pick.id);
  }
  let relic = null;
  if (c.nodeType === 'elite') {
    const unowned = RELICS.filter((r) => !hasRelic(r.id));
    if (unowned.length) { relic = S.rng.pick(unowned); S.relics.push(relic.id); }
  }
  S.reward = { gold, choices, relic, elite: c.nodeType === 'elite' };
  S.screen = 'reward';
  return 'reward';
}

function takeReward(cardId) {
  if (cardId) S.deck.push({ id: cardId, up:false });
  S.reward = null; S.combat = null; S.screen = 'map';
  S.message = cardId ? `${cardView({id:cardId}).name} folded into your deck.` : 'You sail on, deck unchanged.';
}
