// Twinlight Atelier — data. Every count the HUD bricks show is computed from
// these tables, so the totals are the game's real content, not copy.

export const SEASONS = [
  { id: 'spring', name: 'Spring', particle: '#ffd7e8', tint: 'rgba(255,183,213,0.10)' },
  { id: 'summer', name: 'Summer', particle: '#fff3a6', tint: 'rgba(255,214,90,0.08)' },
  { id: 'autumn', name: 'Autumn', particle: '#ffb26b', tint: 'rgba(255,140,60,0.12)' },
  { id: 'winter', name: 'Winter', particle: '#ffffff', tint: 'rgba(190,220,255,0.14)' },
];

export const LIGHTS = [
  { id: 'dawn', name: 'Dawn', sky: ['#ffd9a0', '#ffb7c5', '#8ec9e8'], sun: '#fff2c4', sunY: 0.30, shade: 'rgba(255,170,120,0.10)' },
  { id: 'noon', name: 'Noon', sky: ['#7ec8f2', '#bfe9ff', '#e8fbff'], sun: '#fffbe0', sunY: 0.16, shade: 'rgba(255,255,255,0.02)' },
  { id: 'dusk', name: 'Dusk', sky: ['#3b3f7a', '#b45a8c', '#ffb26b'], sun: '#ffd9a0', sunY: 0.44, shade: 'rgba(40,30,90,0.16)' },
];

// 12 named worlds. far: silhouette family, ground: foreground family.
export const WORLDS = [
  { name: 'Harbour of Paper Boats', far: 'town', ground: 'water', accent: '#ff6b6b', roof: '#c94f4f', wall: '#ffe8c9', keeper: 'Pell the harbour cat', motto: 'Every boat sails twice.' },
  { name: 'Lantern Market', far: 'town', ground: 'stone', accent: '#ffb020', roof: '#7a3b8f', wall: '#fff0d6', keeper: 'Old Saffron', motto: 'Count the lights, then count again.' },
  { name: 'Pinewhisper Forest', far: 'pines', ground: 'grass', accent: '#2fae72', roof: '#5b4636', wall: '#f2e4c8', keeper: 'Bramble the fox', motto: 'The trees remember both pictures.' },
  { name: 'Oasis of Brass Bells', far: 'dunes', ground: 'sand', accent: '#e08a2e', roof: '#b85c38', wall: '#ffe9c4', keeper: 'Yara of the bells', motto: 'Sand keeps no two shadows alike.' },
  { name: 'Snowbell Village', far: 'pines', ground: 'snow', accent: '#5aa9e6', roof: '#8c4a56', wall: '#fff6ea', keeper: 'Marta Snowbell', motto: 'Fresh snow, old footprints.' },
  { name: 'The Clockwork Garden', far: 'hills', ground: 'grass', accent: '#e65aa0', roof: '#4a7a8c', wall: '#fdf3d8', keeper: 'Tick the gardener', motto: 'Every flower opens on time.' },
  { name: 'Lighthouse Reach', far: 'cliffs', ground: 'water', accent: '#ffd23f', roof: '#d64545', wall: '#ffffff', keeper: 'Wren the lightkeeper', motto: 'One beam tells the truth.' },
  { name: 'Mountain Inn of Clouds', far: 'peaks', ground: 'snow', accent: '#7a6ff0', roof: '#5b4a8c', wall: '#f6ecd9', keeper: 'Hostess Cumulus', motto: 'Guests arrive in pairs.' },
  { name: 'River Festival', far: 'hills', ground: 'water', accent: '#ff8c42', roof: '#2e7a8c', wall: '#fff1d6', keeper: 'Drummer Lio', motto: 'The river repeats the song.' },
  { name: 'Autumn Orchard', far: 'hills', ground: 'grass', accent: '#d64545', roof: '#8c5a2e', wall: '#fbe8c8', keeper: 'Pomona the picker', motto: 'Two apples, one is lying.' },
  { name: 'Night Bazaar', far: 'town', ground: 'stone', accent: '#ffd23f', roof: '#3b3f7a', wall: '#e8ddff', keeper: 'Vesper the moth', motto: 'Bargains hide in the second picture.' },
  { name: 'Cloud Observatory', far: 'peaks', ground: 'stone', accent: '#6be3ff', roof: '#2e4a7a', wall: '#eaf6ff', keeper: 'Astronomer Noa', motto: 'Stars come in twins here.' },
];

// 28 prop families the painter can draw; each can carry any difference kind.
export const PROPS = [
  'lantern', 'boat', 'cat', 'teapot', 'tree', 'umbrella', 'kite', 'balloon',
  'bird', 'fish', 'flower', 'mushroom', 'clock', 'signpost', 'barrel', 'chair',
  'lamp', 'owl', 'fox', 'kettle', 'book', 'hat', 'bell', 'candle',
  'pumpkin', 'crab', 'frog', 'house',
];

// 12 ways the twin can lie about a prop.
export const DIFF_KINDS = [
  { id: 'vanished', label: 'VANISHED', hint: 'something is simply gone' },
  { id: 'recoloured', label: 'RECOLOURED', hint: 'a colour changed its mind' },
  { id: 'grown', label: 'GROWN', hint: 'one twin is bigger' },
  { id: 'flipped', label: 'FLIPPED', hint: 'it faces the other way' },
  { id: 'shifted', label: 'SHIFTED', hint: 'it moved house' },
  { id: 'striped', label: 'STRIPED', hint: 'a pattern appeared' },
  { id: 'unlit', label: 'UNLIT', hint: 'a light went out — or on' },
  { id: 'doubled', label: 'DOUBLED', hint: 'there are two of it now' },
  { id: 'tilted', label: 'TILTED', hint: 'it leans' },
  { id: 'crowned', label: 'CROWNED', hint: 'something sits on top' },
  { id: 'shadowless', label: 'NO SHADOW', hint: 'its shadow stayed home' },
  { id: 'echoed', label: 'ECHOED', hint: 'a pale echo trails it' },
];

export const PALETTE = ['#ff6b6b', '#ffb020', '#2fae72', '#3a86ff', '#8338ec', '#ff5d8f', '#06b6a4', '#f15bb5'];

// 36 feats: 6 families x 6 rungs, each with a real check in the engine.
const FEAT_FAMILIES = [
  ['Sharp Eye', 'echoes found in all', [10, 40, 90, 160, 240, 324]],
  ['Unbroken', 'best streak', [3, 5, 7, 9, 11, 13]],
  ['No Lantern', 'scenes cleared with no hint', [1, 3, 6, 10, 16, 24]],
  ['Cartographer', 'worlds visited', [2, 4, 6, 8, 10, 12]],
  ['Swift Brush', 'scenes cleared with 60s+ left', [1, 2, 4, 7, 11, 16]],
  ['Twin Banker', 'points banked in all', [2000, 6000, 12000, 20000, 30000, 45000]],
];
export const FEATS = FEAT_FAMILIES.flatMap(([family, what, rungs], fi) =>
  rungs.map((need, ri) => ({
    id: `feat-${fi}-${ri}`,
    name: `${family} ${['I', 'II', 'III', 'IV', 'V', 'VI'][ri]}`,
    what, need, family: fi,
  })));

// Campaign: 12 worlds x 3 scenes; echoes per scene grow with the world.
export const SCENES_PER_WORLD = 3;
export const echoesInScene = (world, scene) => 7 + Math.min(5, Math.floor(world / 3)) + scene;
export const TOTAL_ECHOES = WORLDS.reduce(
  (sum, _w, wi) => sum + [0, 1, 2].reduce((s, si) => s + echoesInScene(wi, si), 0), 0);

export const TOTALS = {
  sceneForms: WORLDS.length * SEASONS.length * LIGHTS.length, // 144
  diffForms: PROPS.length * DIFF_KINDS.length,                 // 336
  feats: FEATS.length,                                          // 36
  worlds: WORLDS.length,                                        // 12
  echoes: TOTAL_ECHOES,                                         // campaign echoes
  props: PROPS.length,                                          // 28
};
