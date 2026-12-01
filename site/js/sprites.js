// Pixel art, drawn as text. Each letter is one pixel; PAL says which colour.
export const PAL = {
  k: '#1a1423', w: '#ffffff', y: '#f8d84a', Y: '#d9a520', s: '#f6c9a0', S: '#d79a6e',
  b: '#3b7dd8', B: '#27498f', r: '#e04848', R: '#8f1f2c', g: '#3fae5a', G: '#1f6e3a',
  n: '#8a5a2b', N: '#5a3718', o: '#f08a2e', p: '#f29ac0', l: '#c9d0dc', d: '#5c6475',
  e: '#e9cf96', E: '#b89455', t: '#2fc0b5', u: '#7a4bc2', c: '#fff1cf', m: '#ffd23e', M: '#c98f12',
};

function make(rows, swap) {
  const h = rows.length, w = Math.max(...rows.map((r) => r.length));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) {
    let ch = row[i]; if (swap && swap[ch]) ch = swap[ch];
    if (ch === '.' || !PAL[ch]) continue; x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1);
  } });
  return c;
}
function flip(src) {
  const c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
  const x = c.getContext('2d'); x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c;
}
const withLegs = (rows, legs) => [...rows.slice(0, rows.length - legs.length), ...legs];

const HERO_FRONT = [
  '....kkkkkk....',
  '..kkyyyyyykk..',
  '.kyyyyyyyyyyk.',
  '.kyyyyyyyyyyk.',
  'kyyyYyyyyYyyyk',
  'kyysssssssyyyk',
  'kyssksssskssyk',
  '.kssksssskssk.',
  '.kssssssssssk.',
  '..kssSSSSssk..',
  '...kkrrrrkk...',
  '..kbbrrrrbbk..',
  '.kbbbbbbbbbbk.',
  'kbbbbbbbbbbbbk',
  'ksbbbbbbbbbbsk',
  'kskbbbbbbbbksk',
  '.k.kBBBBBBk.k.',
  '...kBBkkBBk...',
  '..kBBk..kBBk..',
  '..knnk..knnk..',
];
const HERO_BACK = [
  ...HERO_FRONT.slice(0, 5),
  'kyyyyyyyyyyyyk',
  'kyyyyyyyyyyyyk',
  '.kyyyyyyyyyyk.',
  '.kyyYyyyyYyyk.',
  '..kyyyyyyyyk..',
  ...HERO_FRONT.slice(10),
];
const HERO_SIDE = [
  '....kkkkkk....',
  '..kkyyyyyykk..',
  '.kyyyyyyyyyyk.',
  '.kyyyyyyyyyyk.',
  'kyyyyyyyyYyyyk',
  'kyyyyyysssssk.',
  'kyyyyyssskssk.',
  '.kyyyyssskssk.',
  '.kyyysssssssk.',
  '..kyssssssSk..',
  '...kkrrrrkk...',
  '..kbbrrrrbbk..',
  '..kbbbbbbbbk..',
  '..kbbbsbbbbk..',
  '..kbbbsbbbbk..',
  '..kbbbbbbbbk..',
  '...kBBBBBBk...',
  '...kBBBBBBk...',
  '...kBBkkBBk...',
  '...knnk.knnk..',
];
const LEGS_A = ['..kBBk..knnk..', '..knnk...kk...'];
const LEGS_B = ['..knnk..kBBk..', '...kk...knnk..'];
const SIDE_STEP = ['..kBBk..kBBk..', '..knnk...knnk.'];

const TANGLE = [
  '..kk....kk..',
  '.keEk..kEek.',
  '.keEkkkkEek.',
  '..keeeeeek..',
  '.keeEeeEeek.',
  '.kewkeewkek.',
  '.kekkeekkek.',
  '.keeeeeeeek.',
  '.kEeeppeeEk.',
  '..kEEeeEEk..',
  '...kkmmkk...',
  '....kmmk....',
];
const SAL = [
  '....kkkkkk....',
  '..kkttttttkk..',
  '.kttttttttttk.',
  '.ktwttttwtttk.',
  'kttttttttttttk',
  'knnsssssssnnk.',
  'knsskssssksnk.',
  'knsskssssksnk.',
  '.kssssssssssk.',
  '..kssSrrSssk..',
  '...kkwwwwkk...',
  '..kwwrwwrwwk..',
  '.kwrwwrwwrwwk.',
  'kswwrwwrwwrwsk',
  'kskwwrwwrwwksk',
  '.k.knnnnnnk.k.',
  '...knnnnnnk...',
  '...knnkknnk...',
  '..knnk..knnk..',
  '..kddk..kddk..',
];
const CHEF = [
  '....kkkkkkkk....',
  '...kwwwwwwwwk...',
  '..kwwwwwwwwwwk..',
  '..kwwwwwwwwwwk..',
  '...kwwwwwwwwk...',
  '...kllllllllk...',
  '..kssssssssssk..',
  '..ksskssssksSk..',
  '..ksssssssssSk..',
  '..kNNNNssNNNNk..',
  '..ksNNssssNNsk..',
  '...kssssssssk...',
  '..kkwwwwwwwwkk..',
  '.kwwwwwwwwwwwwk.',
  'kswwwwrwwrwwwwsk',
  'kswwwwwwwwwwwwsk',
  'kkkwwwwrwwrwwkkk',
  '..kwwwwwwwwwwk..',
  '..kddddddddddk..',
  '..kdddkkkkdddk..',
  '..kdddk..kdddk..',
  '..kkkkk..kkkkk..',
];
const CAPTAIN = [
  '......kkkkkkkk......',
  '....kkRRRRRRRRkk....',
  '..kkRRRRRwwRRRRRkk..',
  '.kRRRRRRwkkwRRRRRRk.',
  'kmmmmmmmmmmmmmmmmmmk',
  '.kkkkkkkkkkkkkkkkkk.',
  '...kssssssssssssk...',
  '...kskkkssssksssk...',
  '...kskkkssssssssk...',
  '...koossssssssook...',
  '...kooooossoooook...',
  '...kooooooooooook...',
  '..kkkooooooooookkk..',
  '.kggkkooooooookkggk.',
  'kgggggkkooookkgggggk',
  'kggggggwkkkkwggggggk',
  'kwwwkggggggggggkwwwk',
  'kwwwwkggggggggkwwwwk',
  'kwwwwkggggggggkwwwwk',
  '.kkkkkggggggggkkkkk.',
  '.....kkkkkkkkkk.....',
  '.....kdddkkdddk.....',
  '.....kdddkkdddk.....',
  '....kkkkk..kkkkk....',
];
const HEART = [
  '.kk...kk.',
  'krrk.krrk',
  'krwrkrrrk',
  'krrrrrrrk',
  'krrrrrrrk',
  '.krrrrrk.',
  '..krrrk..',
  '...krk...',
  '....k....',
];
const BALL = [
  '..kkkk..',
  '.kwwkwk.',
  'kwwwwkkk',
  'kkwwwwwk',
  'kkkwwkwk',
  'kwwwwkkk',
  '.kwkwwk.',
  '..kkkk..',
];
const TROPHY = [
  '..kkkkkkkkkk..',
  'kkkmmmmmmmmkkk',
  'kmkmcmmmmmmkmk',
  'kmkmcmmmmmmkmk',
  '.kkmcmmmmmmkk.',
  '...kmcmmmMk...',
  '....kmmmMk....',
  '.....kmMk.....',
  '.....kmMk.....',
  '....kmmmMk....',
  '...kMMMMMMk...',
  '...kkkkkkkk...',
];
const PIE = [
  '..kkkkkk..',
  '.knnnnnnk.',
  'knNnwwnNnk',
  'knnnwwnnnk',
  'kNNNNNNNNk',
  '.kNNNNNNk.',
  '..kkkkkk..',
];
const GLOVE = [
  '.kk.kk.kk...',
  'kwwkwwkwwk..',
  'kwwkwwkwwkk.',
  'kwwwwwwwwkwk',
  'kwmmmmmwwwwk',
  'kwmmmmmwwwk.',
  'kwwwwwwwwk..',
  '.kkkkkkkk...',
  '.kggggggk...',
  '.kkkkkkkk...',
];

export let SPR = null;
export function buildSprites() {
  const side = [make(HERO_SIDE), make(withLegs(HERO_SIDE, SIDE_STEP))];
  SPR = {
    hero: {
      down: [make(HERO_FRONT), make(withLegs(HERO_FRONT, LEGS_A)), make(HERO_FRONT), make(withLegs(HERO_FRONT, LEGS_B))],
      up: [make(HERO_BACK), make(withLegs(HERO_BACK, LEGS_A)), make(HERO_BACK), make(withLegs(HERO_BACK, LEGS_B))],
      right: [side[0], side[1], side[0], side[1]],
      left: [flip(side[0]), flip(side[1]), flip(side[0]), flip(side[1])],
    },
    tangle: make(TANGLE), sal: make(SAL), chef: make(CHEF), captain: make(CAPTAIN),
    heart: make(HEART), heartHit: make(HEART, { r: 'w' }), heartGold: make(HEART, { r: 'm' }),
    ball: make(BALL), ballGold: make(BALL, { w: 'm' }), trophy: make(TROPHY), pie: make(PIE),
    glove: make(GLOVE), gloveGold: make(GLOVE, { w: 'm', m: 'M' }),
  };
  return SPR;
}
