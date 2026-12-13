// Enemy roster: original paper-sea creatures, drawn as inline SVG.
// moves: weighted intents. kind: attack | defend | buff | debuff | multi
const svg = (body) => `<svg viewBox="0 0 200 170" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`;

const ENEMIES = {
  squid: { name:'Ink Squid', hp:[26,32], gold:[10,16], art: svg(`
    <path d="M100 12 C58 12 40 52 44 92 L156 92 C160 52 142 12 100 12Z" fill="#7b5ea7"/>
    <path d="M100 12 C78 40 74 66 76 92 L124 92 C126 66 122 40 100 12Z" fill="#9575c4"/>
    <circle cx="76" cy="70" r="11" fill="#fff"/><circle cx="124" cy="70" r="11" fill="#fff"/>
    <circle cx="78" cy="72" r="5.5" fill="#1d3557"/><circle cx="122" cy="72" r="5.5" fill="#1d3557"/>
    <path d="M52 92 q-14 34 4 52 M78 94 q-6 36 8 56 M104 94 q2 38 16 54 M130 94 q10 34 26 44 M150 90 q18 26 12 48"
      stroke="#7b5ea7" stroke-width="13" fill="none" stroke-linecap="round"/>
    <circle cx="62" cy="40" r="6" fill="#c9b6e4"/><circle cx="138" cy="34" r="5" fill="#c9b6e4"/><circle cx="112" cy="24" r="4" fill="#c9b6e4"/>`),
    moves:[ {kind:'attack',dmg:7,w:3,label:'Spray Ink'}, {kind:'debuff',status:'weak',n:1,w:2,label:'Cloud the Water'},
            {kind:'multi',dmg:3,hits:3,w:2,label:'Tentacle Flurry'} ] },
  shark: { name:'Origami Shark', hp:[34,42], gold:[12,18], art: svg(`
    <polygon points="18,96 96,58 182,84 118,104 150,140 92,116 44,132" fill="#8ecae6"/>
    <polygon points="18,96 96,58 118,104 44,132" fill="#bde0f2"/>
    <polygon points="96,58 118,20 132,66" fill="#5fa8c9"/>
    <polygon points="118,104 182,84 150,140" fill="#5fa8c9"/>
    <circle cx="66" cy="88" r="6" fill="#1d3557"/>
    <path d="M30 102 l10 8 8-9 9 9 8-10" stroke="#fff" stroke-width="5" fill="none" stroke-linejoin="round"/>
    <path d="M96 58 L118 104 M44 132 L92 116" stroke="#3d7ea6" stroke-width="3"/>`),
    moves:[ {kind:'attack',dmg:11,w:3,label:'Paper Bite'}, {kind:'buff',status:'fold',n:2,w:1,label:'Sharpen Folds'},
            {kind:'attack',dmg:8,soak:1,w:2,label:'Splash Charge'} ] },
  golem: { name:'Barnacle Golem', hp:[48,58], gold:[14,20], art: svg(`
    <rect x="52" y="34" width="96" height="92" rx="20" fill="#6a8eae"/>
    <rect x="52" y="34" width="96" height="34" rx="17" fill="#87a9c4"/>
    <circle cx="80" cy="82" r="8" fill="#ffd166"/><circle cx="120" cy="82" r="8" fill="#ffd166"/>
    <rect x="82" y="104" width="36" height="8" rx="4" fill="#35586e"/>
    <circle cx="62" cy="48" r="12" fill="#e9d8a6"/><circle cx="140" cy="52" r="10" fill="#e9d8a6"/>
    <circle cx="100" cy="40" r="9" fill="#f4ead2"/><circle cx="66" cy="118" r="9" fill="#e9d8a6"/>
    <circle cx="136" cy="116" r="11" fill="#f4ead2"/>
    <rect x="18" y="66" width="34" height="62" rx="16" fill="#5b7f9c"/><rect x="148" y="66" width="34" height="62" rx="16" fill="#5b7f9c"/>
    <circle cx="62" cy="48" r="5" fill="#b08968"/><circle cx="140" cy="52" r="4" fill="#b08968"/>`),
    moves:[ {kind:'attack',dmg:9,w:2,label:'Barnacle Slam'}, {kind:'defend',block:14,w:2,label:'Harden Shell'},
            {kind:'attack',dmg:16,w:1,label:'Anchor Fist'} ] },
  siren: { name:'Siren of Static', hp:[38,46], gold:[16,24], art: svg(`
    <path d="M100 14 C74 14 62 38 64 62 L136 62 C138 38 126 14 100 14Z" fill="#ef476f"/>
    <circle cx="100" cy="52" r="24" fill="#ffd6a5"/>
    <path d="M76 44 q24-20 48 0 l-4-18 q-20-12-40 0Z" fill="#c9184a"/>
    <circle cx="90" cy="52" r="4" fill="#1d3557"/><circle cx="110" cy="52" r="4" fill="#1d3557"/>
    <ellipse cx="100" cy="66" rx="6" ry="8" fill="#c9184a"/>
    <path d="M78 76 C70 108 84 128 62 156 C92 146 108 146 138 156 C116 128 130 108 122 76Z" fill="#118ab2"/>
    <path d="M84 104 q16 10 32 0 M80 126 q20 12 40 0" stroke="#7fd1e8" stroke-width="5" fill="none"/>
    <path d="M40 40 q-10 20 0 40 M160 40 q10 20 0 40" stroke="#ffd166" stroke-width="5" fill="none" stroke-linecap="round"/>`),
    moves:[ {kind:'debuff',status:'weak',n:2,w:2,label:'Static Lullaby'}, {kind:'attack',dmg:8,w:2,label:'Sonic Shriek'},
            {kind:'multi',dmg:4,hits:2,w:2,label:'Echo Chorus'}, {kind:'buff',status:'fold',n:2,w:1,label:'Tune the Storm'} ] },
  crab: { name:'Compass Crab', hp:[30,38], gold:[11,17], art: svg(`
    <ellipse cx="100" cy="104" rx="56" ry="36" fill="#e76f51"/>
    <ellipse cx="100" cy="94" rx="44" ry="26" fill="#f4a261"/>
    <circle cx="100" cy="94" r="17" fill="#fff3d6"/><polygon points="100,80 106,94 100,108 94,94" fill="#e4572e"/>
    <circle cx="76" cy="64" r="9" fill="#fff"/><circle cx="124" cy="64" r="9" fill="#fff"/>
    <circle cx="76" cy="65" r="4.5" fill="#1d3557"/><circle cx="124" cy="65" r="4.5" fill="#1d3557"/>
    <path d="M48 92 C22 84 14 58 30 44 C48 52 54 72 52 92Z" fill="#e76f51"/>
    <path d="M152 92 C178 84 186 58 170 44 C152 52 146 72 148 92Z" fill="#e76f51"/>
    <path d="M56 132 l-26 18 M76 140 l-16 20 M144 132 l26 18 M124 140 l16 20" stroke="#c7512f" stroke-width="9" stroke-linecap="round"/>`),
    moves:[ {kind:'defend',block:10,w:2,label:'Shell Guard'}, {kind:'attack',dmg:10,w:3,label:'Pincer Snap'},
            {kind:'multi',dmg:4,hits:2,w:2,label:'Double Pinch'} ] },
  kraken: { name:'The Paper Kraken', hp:[128,140], gold:[90,110], boss:true, art: svg(`
    <path d="M100 6 C52 6 34 50 40 96 L160 96 C166 50 148 6 100 6Z" fill="#5a189a"/>
    <path d="M100 6 C72 36 66 66 68 96 L132 96 C134 66 128 36 100 6Z" fill="#7b2cbf"/>
    <path d="M52 40 l18 14 M148 40 l-18 14 M100 18 v26" stroke="#e0aaff" stroke-width="4"/>
    <circle cx="72" cy="72" r="13" fill="#ffd166"/><circle cx="128" cy="72" r="13" fill="#ffd166"/>
    <polygon points="72,60 77,72 72,84 67,72" fill="#10002b"/><polygon points="128,60 133,72 128,84 123,72" fill="#10002b"/>
    <path d="M40 96 q-26 30-8 58 M70 100 q-12 38 6 62 M100 102 q0 40 14 60 M130 100 q12 38 30 52 M160 94 q24 28 12 56"
      stroke="#5a189a" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="100" cy="38" r="9" fill="#ffd166"/><polygon points="100,26 106,38 100,50 94,38" fill="#e4572e"/>`),
    moves:[ {kind:'multi',dmg:6,hits:3,w:2,label:'Eightfold Grasp'}, {kind:'attack',dmg:19,w:2,label:'Hull Crusher'},
            {kind:'debuff',status:'weak',n:2,w:1,label:'Ink Deluge'}, {kind:'buff',status:'fold',n:3,w:1,label:'Unfold the Deep'},
            {kind:'defend',block:18,w:1,label:'Paper Armour'} ] },
};

const ENCOUNTERS = {
  battle: [['squid'], ['shark'], ['crab','squid'], ['shark','crab'], ['squid','squid'], ['golem']],
  elite:  [['siren','squid'], ['golem','crab'], ['siren'], ['shark','shark']],
  boss:   [['kraken']],
};
