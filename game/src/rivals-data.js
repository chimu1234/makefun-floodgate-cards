// The five-rival ladder and the relics drafted between matches.
// Each rival has a home suit, a temperament the AI follows, and a line they say.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  FG.RIVALS = [
    { id: 'pip', name: 'Pip the Spark', title: 'Lantern-rat of the Low Bank', suit: 'ember',
      life: 30, energyBonus: 0, skill: 0.8, face: '\u25C6', color: '#f97316',
      style: 'Aggressive Ember: stacks one bank and dares you to answer.',
      line: 'Catch me before the water does!' },
    { id: 'marta', name: 'Marta Stonehand', title: 'Warden of the Millrace', suit: 'stone',
      life: 33, energyBonus: 0, skill: 0.82, face: '\u25A0', color: '#8b93a7',
      style: 'Defensive Stone: shields up, anchors down, never hurries.',
      line: 'The river breaks on me, child.' },
    { id: 'sedge', name: 'Sedge', title: 'Flood-rusher of the Reeds', suit: 'reed',
      life: 34, energyBonus: 1, skill: 0.9, face: '\u25B2', color: '#2fae5f',
      style: 'Flood-rusher: floods the Low Bank early and scores double in the wreck.',
      line: 'Why fight the river? Ride it.' },
    { id: 'vesper', name: 'Vesper Gale', title: 'Trickster of the Crosscurrent', suit: 'gale',
      life: 37, energyBonus: 1, skill: 0.96, face: '\u25CF', color: '#38bdf8',
      style: 'Trickster Gale: swaps your plans to the wrong bank at the wrong time.',
      line: 'You were standing there? How unfortunate.' },
    { id: 'keeper', name: 'The Floodkeeper', title: 'Keeper of the Last Gate', suit: 'ember',
      life: 42, energyBonus: 1, skill: 1, face: '\u2726', color: '#e879f9',
      style: 'Final keeper: every suit, every trick, and the river itself on their side.',
      line: 'Three banks. I have drowned them all before.' }
  ];

  FG.RELICS = [
    { id: 'brass-key',   name: 'Brass Sluice Key', glyph: '\u2699',
      text: '+1 energy every round.' },
    { id: 'deep-bell',   name: 'Deepwater Bell',   glyph: '\u25CE',
      text: 'The first flood each match scores triple instead of double.' },
    { id: 'root-charm',  name: 'Root Charm',       glyph: '\u25B2',
      text: 'Your Reed cards all gain Anchor.' },
    { id: 'iron-levee',  name: 'Iron Levee',       glyph: '\u25A0',
      text: 'Start each match with 6 Shield.' },
    { id: 'tide-chart',  name: 'Tide Chart',       glyph: '\u224B',
      text: 'Draw 6 cards a round instead of 5.' },
    { id: 'ember-heart', name: 'Ember Heart',      glyph: '\u25C6',
      text: 'Your Ember cards have +1 power.' },
    { id: 'gale-sail',   name: 'Storm Sail',       glyph: '\u25CF',
      text: 'Your first card each round costs 1 less.' },
    { id: 'second-bell', name: 'Second Bell',      glyph: '\u2726',
      text: '+6 life at the start of each match.' }
  ];
  FG.RELIC_BY_ID = {};
  FG.RELICS.forEach(function (r) { FG.RELIC_BY_ID[r.id] = r; });

  FG.BANKS = [
    { id: 'low',  name: 'LOW BANK',  sub: 'floods first \u00B7 scores \u00D72 going under' },
    { id: 'mill', name: 'MILLRACE',  sub: 'the middle water' },
    { id: 'high', name: 'HIGH BANK', sub: 'last dry ground' }
  ];
})();
