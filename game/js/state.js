// Run state: one object holds the whole voyage; screens read it, rules mutate it.

function makeRng(seed) {
  let s = seed >>> 0 || 1;
  const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  };
}

const S = {
  screen: 'title', seed: 0, rng: null,
  hp: 72, maxHp: 72, gold: 60, deck: [], relics: [], floor: 0,
  map: [], currentNode: null, combat: null, reward: null, shop: null,
  message: '', muted: false, kills: 0, cardsPlayedRun: 0,
};

function newRun(seed) {
  S.seed = seed ?? Math.floor(Math.random() * 900000 + 100000);
  S.rng = makeRng(S.seed);
  S.hp = S.maxHp = 72; S.gold = 60; S.floor = 0; S.kills = 0; S.cardsPlayedRun = 0;
  S.deck = STARTER_DECK.map((id) => ({ id, up:false }));
  S.relics = []; S.combat = null; S.reward = null; S.shop = null; S.currentNode = null;
  S.map = buildMap(S.rng);
  S.screen = 'map';
  S.message = 'Chart a course. The Paper Kraken waits at the edge of the map.';
}

// Branching chart: 6 columns of rooms, then the boss. Edges only go forward.
function buildMap(rng) {
  const cols = [
    ['battle','battle','battle'],
    ['battle','event','battle'],
    ['elite','battle','shop'],
    ['battle','rest','battle'],
    ['elite','event','battle'],
    ['rest','shop','battle'],
  ];
  const nodes = [];
  cols.forEach((types, col) => {
    const shuffled = rng.shuffle(types);
    shuffled.forEach((type, row) => nodes.push({ id:`${col}-${row}`, col, row, type, done:false, next:[] }));
  });
  const boss = { id:'boss', col:6, row:1, type:'boss', done:false, next:[] };
  nodes.push(boss);
  const at = (col, row) => nodes.find((n) => n.col === col && n.row === row);
  for (const n of nodes) {
    if (n.col >= 6) continue;
    if (n.col === 5) { n.next = ['boss']; continue; }
    const targets = new Set();
    targets.add(at(n.col + 1, Math.min(2, Math.max(0, n.row + rng.int(-1, 1)))).id);
    if (rng.next() < 0.55) targets.add(at(n.col + 1, rng.int(0, 2)).id);
    n.next = [...targets];
  }
  // Guarantee every node is reachable from column 0.
  for (let col = 1; col < 6; col++) {
    for (let row = 0; row < 3; row++) {
      const n = at(col, row);
      if (!nodes.some((p) => p.next.includes(n.id))) at(col - 1, row).next.push(n.id);
    }
  }
  return nodes;
}

function availableNodes() {
  if (!S.currentNode) return S.map.filter((n) => n.col === 0);
  const cur = S.map.find((n) => n.id === S.currentNode);
  return S.map.filter((n) => cur.next.includes(n.id) && !n.done);
}

const hasRelic = (id) => S.relics.includes(id);
