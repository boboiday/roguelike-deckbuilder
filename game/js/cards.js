// Card catalogue: every card the cartographer can fold, ink or drown.
// fx keys are interpreted by combat.js. target: enemy | all | self.
const CARDS = [
  { id:'crease', name:'Crease Cut', cost:1, type:'Attack', rarity:'starter', target:'enemy', icon:'✂', hue:'#e4572e',
    text:'Deal 6 damage.', fx:{ dmg:6 } },
  { id:'crease2', name:'Double Crease', cost:1, type:'Attack', rarity:'common', target:'enemy', icon:'✕', hue:'#e4572e',
    text:'Deal 4 damage twice.', fx:{ dmg:4, hits:2 } },
  { id:'hull', name:'Hull Plating', cost:1, type:'Skill', rarity:'starter', target:'self', icon:'⛵', hue:'#2a9d8f',
    text:'Gain 5 Hull (Block).', fx:{ block:5 } },
  { id:'splash', name:'Ink Splash', cost:1, type:'Attack', rarity:'common', target:'enemy', icon:'💧', hue:'#4361ee',
    text:'Deal 4 damage. Apply 2 Soaked.', fx:{ dmg:4, soak:2 } },
  { id:'soakall', name:'Breaking Wave', cost:2, type:'Attack', rarity:'uncommon', target:'all', icon:'🌊', hue:'#4361ee',
    text:'Deal 7 damage to ALL enemies. Apply 1 Soaked to all.', fx:{ dmg:7, soak:1 } },
  { id:'mark', name:'Chart the Weak Point', cost:0, type:'Skill', rarity:'common', target:'enemy', icon:'◎', hue:'#9b5de5',
    text:'Apply 2 Marked. Draw 1 card.', fx:{ mark:2, draw:1 } },
  { id:'fold', name:'Origami Fold', cost:1, type:'Power', rarity:'uncommon', target:'self', icon:'🦢', hue:'#f4a261',
    text:'Gain 2 Folded: your attacks deal +2 damage.', fx:{ fold:2 } },
  { id:'tide', name:'Turn the Tide', cost:1, type:'Skill', rarity:'common', target:'self', icon:'↻', hue:'#2a9d8f',
    text:'Draw 2 cards. Gain 1 Ink next turn.', fx:{ draw:2, nextEnergy:1 } },
  { id:'anchor', name:'Drop Anchor', cost:2, type:'Attack', rarity:'uncommon', target:'enemy', icon:'⚓', hue:'#e4572e',
    text:'Deal 14 damage. Gain 6 Hull.', fx:{ dmg:14, block:6 } },
  { id:'gull', name:'Gull Barrage', cost:1, type:'Attack', rarity:'common', target:'all', icon:'🕊', hue:'#e9c46a',
    text:'Deal 3 damage to ALL enemies, twice.', fx:{ dmg:3, hits:2 } },
  { id:'lantern', name:'Storm Lantern', cost:0, type:'Skill', rarity:'uncommon', target:'self', icon:'🏮', hue:'#f4a261',
    text:'Gain 2 Ink this turn. Exhaust.', fx:{ energy:2, exhaustSelf:true } },
  { id:'patch', name:'Patch the Sails', cost:1, type:'Skill', rarity:'common', target:'self', icon:'🩹', hue:'#2a9d8f',
    text:'Heal 4. Gain 4 Hull.', fx:{ heal:4, block:4 } },
  { id:'reef', name:'Reef Ambush', cost:2, type:'Attack', rarity:'rare', target:'enemy', icon:'🪸', hue:'#e4572e',
    text:'Deal 9 damage. +3 per Soaked on the target.', fx:{ dmg:9, dmgPerSoak:3 } },
  { id:'current', name:'Riding the Current', cost:1, type:'Skill', rarity:'uncommon', target:'self', icon:'➰', hue:'#4361ee',
    text:'Draw 1 card. Gain 1 Ink. Retain.', fx:{ draw:1, energy:1, retain:true } },
  { id:'kraken', name:'Kraken Grasp', cost:2, type:'Attack', rarity:'rare', target:'enemy', icon:'🐙', hue:'#9b5de5',
    text:'Deal 8 damage 3 times. Apply 1 Weak.', fx:{ dmg:8, hits:3, weak:1 } },
  { id:'fog', name:'Fog Bank', cost:1, type:'Skill', rarity:'common', target:'all', icon:'🌫', hue:'#8ecae6',
    text:'Apply 2 Weak to ALL enemies. Gain 5 Hull.', fx:{ weak:2, block:5 } },
  { id:'harpoon', name:'Harpoon Line', cost:1, type:'Attack', rarity:'common', target:'enemy', icon:'🎯', hue:'#e4572e',
    text:'Deal 5 damage. If target is Marked, draw 2.', fx:{ dmg:5, drawIfMarked:2 } },
  { id:'ballast', name:'Heavy Ballast', cost:1, type:'Skill', rarity:'uncommon', target:'self', icon:'🪨', hue:'#2a9d8f',
    text:'Gain 4 Hull per card in hand.', fx:{ blockPerHand:4 } },
  { id:'compass', name:'True Compass', cost:0, type:'Skill', rarity:'rare', target:'self', icon:'🧭', hue:'#f4a261',
    text:'Draw 3 cards. Exhaust.', fx:{ draw:3, exhaustSelf:true } },
  { id:'burnchart', name:'Burn the Chart', cost:0, type:'Skill', rarity:'uncommon', target:'self', icon:'🔥', hue:'#e4572e',
    text:'Exhaust a random card in hand. Gain 2 Ink.', fx:{ exhaustRandom:1, energy:2 } },
  { id:'salvage', name:'Salvage Rights', cost:1, type:'Skill', rarity:'uncommon', target:'self', icon:'🪙', hue:'#e9c46a',
    text:'Gain 12 gold. Draw 1 card. Exhaust.', fx:{ gold:12, draw:1, exhaustSelf:true } },
  { id:'leviathan', name:'Paper Leviathan', cost:3, type:'Attack', rarity:'rare', target:'all', icon:'🐋', hue:'#9b5de5',
    text:'Deal 16 damage to ALL enemies. Apply 2 Soaked to all.', fx:{ dmg:16, soak:2 } },
  { id:'squall', name:'Squall Line', cost:1, type:'Attack', rarity:'uncommon', target:'enemy', icon:'⛈', hue:'#4361ee',
    text:'Deal 3 damage. Repeat for each card played this turn.', fx:{ dmg:3, repeatPerPlayed:true } },
  { id:'drydock', name:'Dry Dock', cost:2, type:'Power', rarity:'rare', target:'self', icon:'🛠', hue:'#2a9d8f',
    text:'At the start of each turn, gain 4 Hull.', fx:{ hullPerTurn:4 } },
  { id:'broadside', name:'Broadside!', cost:2, type:'Attack', rarity:'uncommon', target:'all', icon:'💥', hue:'#e4572e',
    text:'Deal 10 damage to ALL enemies.', fx:{ dmg:10 } },
];

const cardById = (id) => CARDS.find((c) => c.id === id);

// An upgraded copy: bigger numbers, same identity. Stored as {id, up:true}.
function cardView(inst) {
  const base = cardById(inst.id);
  if (!inst.up) return { ...base, up:false };
  const fx = { ...base.fx };
  for (const k of ['dmg','block','heal','soak','mark','fold','weak','gold','blockPerHand','dmgPerSoak','hullPerTurn']) {
    if (fx[k]) fx[k] += k === 'dmg' && (fx.hits || 1) > 1 ? 1 : Math.ceil(fx[k] / 2);
  }
  if (fx.draw && base.rarity !== 'rare') fx.draw += 0;
  const text = base.text
    .replace(/Deal (\d+)/, (_, n) => `Deal ${fx.dmg}`)
    .replace(/Gain (\d+) Hull/, (_, n) => `Gain ${fx.block ?? n} Hull`)
    .replace(/Heal (\d+)/, (_, n) => `Heal ${fx.heal ?? n}`)
    .replace(/(\d+) Soaked/g, (_, n) => `${fx.soak ?? n} Soaked`)
    .replace(/(\d+) Marked/, (_, n) => `${fx.mark ?? n} Marked`)
    .replace(/(\d+) Folded/, (_, n) => `${fx.fold ?? n} Folded`)
    .replace(/(\d+) Weak/g, (_, n) => `${fx.weak ?? n} Weak`)
    .replace(/(\d+) gold/, (_, n) => `${fx.gold ?? n} gold`)
    .replace(/\+(\d+) per Soaked/, (_, n) => `+${fx.dmgPerSoak ?? n} per Soaked`)
    .replace(/(\d+) Hull per card/, (_, n) => `${fx.blockPerHand ?? n} Hull per card`)
    .replace(/gain (\d+) Hull\./, (_, n) => `gain ${fx.hullPerTurn ?? n} Hull.`);
  return { ...base, fx, text, name: `${base.name}+`, up:true };
}

const RELICS = [
  { id:'inkwell', name:'Brass Inkwell', icon:'🖋', text:'Start each combat with +1 Ink on turn 1.' },
  { id:'keel', name:'Iron Keel', icon:'⚙', text:'Start each combat with 8 Hull.' },
  { id:'sextant', name:'Cracked Sextant', icon:'🔭', text:'Draw +1 card on turn 1.' },
  { id:'coin', name:'Doubloon Compass', icon:'🧭', text:'Gain 25% more gold from battles.' },
  { id:'sail', name:'Mended Sail', icon:'⛵', text:'Heal 6 HP after each battle.' },
  { id:'lens', name:'Storm Lens', icon:'🔍', text:'Enemies start combat with 1 Soaked.' },
  { id:'bell', name:'Harbour Bell', icon:'🔔', text:'The first card you play each combat costs 0.' },
];

const STARTER_DECK = ['crease','crease','crease','crease','hull','hull','hull','hull','splash','mark'];
