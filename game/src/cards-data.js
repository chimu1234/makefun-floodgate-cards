// Floodgate card pool: 44 distinct cards, 11 per suit. A suit is a colour AND a shape,
// so a card reads at thumbnail size without relying on its name.
// effect codes are resolved in rules.js (applyOnPlay / effectivePower).
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  FG.SUITS = {
    reed:  { name: 'Reed',  glyph: '\u25B2', color: '#2fae5f', dark: '#14532d', soft: '#bbf7d0',
             bonus: 'Rooted: flood points +1 each' },
    stone: { name: 'Stone', glyph: '\u25A0', color: '#8b93a7', dark: '#374151', soft: '#e5e7eb',
             bonus: 'Bulwark: +2 Shield when combo fires' },
    ember: { name: 'Ember', glyph: '\u25C6', color: '#f97316', dark: '#7c2d12', soft: '#fed7aa',
             bonus: 'Kindle: 1 damage to the rival' },
    gale:  { name: 'Gale',  glyph: '\u25CF', color: '#38bdf8', dark: '#0c4a6e', soft: '#bae6fd',
             bonus: 'Tailwind: draw a card' }
  };

  // [id, name, suit, cost, power, effect, rules text]
  var ROWS = [
    // REED — grow low, love the flood, survive it
    ['reed-sprout',   'Sprout Raft',    'reed', 0, 1, 'draw',   'Draw a card.'],
    ['reed-keeper',   'Reed Keeper',    'reed', 1, 2, 'anchor', 'Anchor: survives floods, stays after the clash.'],
    ['reed-heron',    'Heron Watch',    'reed', 1, 3, 'root',   '+2 power on the Low Bank.'],
    ['reed-ferry',    'Ferry Bell',     'reed', 2, 2, 'ferry',  'Draw 2 cards.'],
    ['reed-willow',   'Willow Shade',   'reed', 2, 4, 'mend',   'Heal 2 life.'],
    ['reed-snare',    'Silt Snare',     'reed', 2, 3, 'silt',   'Strongest rival card here: -3 power.'],
    ['reed-barge',    'Moss Barge',     'reed', 3, 5, 'anchor', 'Anchor: survives floods, stays after the clash.'],
    ['reed-dam',      'Beaver Dam',     'reed', 2, 3, 'dam',    'Dam: tide falls by 2 instead of rising.'],
    ['reed-choir',    'Frog Choir',     'reed', 3, 4, 'rally',  '+1 power for each ally on this bank.'],
    ['reed-elder',    'Elder of Reeds', 'reed', 4, 6, 'floodkin','Flood points count triple for this card.'],
    ['reed-heart',    'Heartwood',      'reed', 4, 7, 'anchor', 'Anchor. The river cannot take it.'],
    // STONE — hold banks, shield life, blunt the tide
    ['stone-pebble',  'Pebble Guard',   'stone', 0, 2, 'none',  'Small. Stubborn.'],
    ['stone-levee',   'Levee Crew',     'stone', 1, 2, 'levee', 'Gain 3 Shield.'],
    ['stone-mill',    'Millstone',      'stone', 2, 4, 'mill',  '+2 power on the Millrace.'],
    ['stone-arch',    'Old Arch',       'stone', 2, 3, 'anchor','Anchor: survives floods, stays after the clash.'],
    ['stone-sluice',  'Sluice Gate',    'stone', 3, 4, 'dam',   'Dam: tide falls by 2 instead of rising.'],
    ['stone-bastion', 'Bastion',        'stone', 3, 6, 'levee', 'Gain 3 Shield.'],
    ['stone-quarry',  'Quarry Crew',    'stone', 3, 5, 'energy','Gain 1 energy this round.'],
    ['stone-warden',  'Bank Warden',    'stone', 4, 6, 'guard', 'Gain Shield equal to half its power.'],
    ['stone-colossus','River Colossus', 'stone', 4, 8, 'none',  'It simply stands there. Winning.'],
    ['stone-cairn',   'Cairn Marker',   'stone', 1, 2, 'peak',  '+3 power on the High Bank.'],
    ['stone-bedrock', 'Bedrock',        'stone', 5, 9, 'anchor','Anchor. Older than the river.'],
    // EMBER — burn banks down before the water comes
    ['ember-spark',   'Spark Skiff',    'ember', 0, 2, 'none',  'Fast, bright, brief.'],
    ['ember-lantern', 'Lantern Boat',   'ember', 1, 3, 'splash','Rival cards on this bank: -1 power.'],
    ['ember-coal',    'Coal Runner',    'ember', 2, 4, 'none',  'It carries fire across water.'],
    ['ember-forge',   'Forge Barge',    'ember', 3, 5, 'energy','Gain 1 energy this round.'],
    ['ember-flare',   'Signal Flare',   'ember', 1, 2, 'draw',  'Draw a card.'],
    ['ember-pyro',    'Pyre Keeper',    'ember', 3, 4, 'surge', 'Power grows with the tide: +1 per tide pip.'],
    ['ember-wildfire','Wildfire Reed',  'ember', 3, 6, 'silt',  'Strongest rival card here: -3 power.'],
    ['ember-dragon',  'Kiln Dragon',    'ember', 4, 7, 'splash','Rival cards on this bank: -1 power.'],
    ['ember-ash',     'Ash Diver',      'ember', 2, 3, 'lone',  '+3 power if it is alone on this bank.'],
    ['ember-sun',     'Sunken Sun',     'ember', 5, 9, 'none',  'The river boils where it lands.'],
    ['ember-torch',   'Torch Parade',   'ember', 2, 3, 'rally', '+1 power for each ally on this bank.'],
    // GALE — move, swap, outrun the flood
    ['gale-kite',     'Kite Fisher',    'gale', 0, 1, 'energy', 'Gain 1 energy this round.'],
    ['gale-current',  'Crosscurrent',   'gale', 1, 2, 'current','Your other cards climb one bank higher.'],
    ['gale-eddy',     'Eddy Trick',     'gale', 2, 3, 'eddy',   'Swap this bank\u2019s weakest rival card to the next bank.'],
    ['gale-sail',     'Sailcloth',      'gale', 2, 4, 'draw',   'Draw a card.'],
    ['gale-storm',    'Storm Herald',   'gale', 3, 5, 'splash', 'Rival cards on this bank: -1 power.'],
    ['gale-rapids',   'Rapids Runner',  'gale', 3, 6, 'root',   '+2 power on the Low Bank.'],
    ['gale-whirl',    'Whirlpool',      'gale', 3, 4, 'surge',  'Power grows with the tide: +1 per tide pip.'],
    ['gale-albatross','Albatross',      'gale', 4, 7, 'peak',   '+3 power on the High Bank.'],
    ['gale-mist',     'Mist Veil',      'gale', 2, 3, 'levee',  'Gain 3 Shield.'],
    ['gale-tempest',  'Tempest Gate',   'gale', 5, 8, 'current','Your other cards climb one bank higher.'],
    ['gale-feather',  'Feather Post',   'gale', 1, 2, 'ferry',  'Draw 2 cards.']
  ];

  FG.CARDS = ROWS.map(function (r) {
    return { id: r[0], name: r[1], suit: r[2], cost: r[3], power: r[4], effect: r[5], text: r[6] };
  });
  FG.CARD_BY_ID = {};
  FG.CARDS.forEach(function (c) { FG.CARD_BY_ID[c.id] = c; });
  FG.cardsOfSuit = function (suit) { return FG.CARDS.filter(function (c) { return c.suit === suit; }); };

  // The deck every run starts with: 18 cards, every suit represented, flood tools included.
  FG.STARTER_DECK = [
    'reed-sprout', 'reed-keeper', 'reed-heron', 'reed-ferry', 'reed-barge',
    'stone-pebble', 'stone-levee', 'stone-mill', 'stone-arch', 'stone-bastion',
    'ember-spark', 'ember-lantern', 'ember-coal', 'ember-ash',
    'gale-kite', 'gale-current', 'gale-sail', 'gale-rapids'
  ];
})();
