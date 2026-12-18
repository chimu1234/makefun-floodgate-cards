// Campaign + match state. Pure data and factories: no DOM here, so the same
// files drive the browser game and the headless balance simulation.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  // Seeded RNG so screenshot states and simulations are reproducible.
  FG.makeRng = function (seed) {
    var s = (seed >>> 0) || 123456789;
    return function () {
      s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0;
      return s / 4294967296;
    };
  };
  FG.shuffle = function (arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1)), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  };

  var uid = 1;
  FG.newInstance = function (cardId) {
    return { uid: uid++, cardId: cardId, bonus: 0, spentAnchor: false, combo: false };
  };

  FG.newCampaign = function (difficulty) {
    return {
      difficulty: difficulty || 'normal', // calm | normal | deluge
      rivalIdx: 0, deck: FG.STARTER_DECK.slice(), relics: [],
      wins: 0, losses: 0, floodPoints: 0, cardsPlayed: 0, biggestFlood: 0
    };
  };

  // A rival deck leans on its home suit but borrows from the whole river.
  FG.buildRivalDeck = function (rival, rng) {
    var home = FG.cardsOfSuit(rival.suit).map(function (c) { return c.id; });
    var others = FG.CARDS.filter(function (c) { return c.suit !== rival.suit; })
      .map(function (c) { return c.id; });
    FG.shuffle(home, rng); FG.shuffle(others, rng);
    var deck = home.slice(0, 9).concat(home.slice(0, 3)).concat(others.slice(0, 8));
    if (rival.id === 'keeper') { // the keeper holds one of everything dangerous
      var heavy = FG.CARDS.filter(function (c) { return c.cost >= 3; }).map(function (c) { return c.id; });
      var cheap = FG.CARDS.filter(function (c) { return c.cost <= 2; }).map(function (c) { return c.id; });
      FG.shuffle(heavy, rng); FG.shuffle(cheap, rng);
      deck = heavy.slice(0, 12).concat(cheap.slice(0, 8));
    }
    return FG.shuffle(deck, rng);
  };

  function side(name, life, deckIds, rng) {
    return {
      name: name, life: life, maxLife: life, shield: 0,
      deck: FG.shuffle(deckIds.slice(), rng).map(FG.newInstance),
      hand: [], discard: [], energy: 0, maxEnergy: 0, score: 0
    };
  }

  FG.FLOOD_AT = [7, 9, 11]; // cards played before each bank goes under

  FG.newMatch = function (campaign, rival, rng) {
    var lifeBonus = campaign.relics.indexOf('second-bell') >= 0 ? 6 : 0;
    var diffLife = campaign.difficulty === 'calm' ? -4 : campaign.difficulty === 'deluge' ? 5 : 0;
    var m = {
      rival: rival, campaign: campaign, rng: rng,
      player: side('You', 30 + lifeBonus, campaign.deck, rng),
      foe: side(rival.name, Math.max(18, rival.life + diffLife), FG.buildRivalDeck(rival, rng), rng),
      banks: FG.BANKS.map(function (b) {
        return { id: b.id, name: b.name, sub: b.sub, flooded: false, player: [], foe: [] };
      }),
      round: 0, maxRounds: 9, tide: 0, floodsDone: 0,
      phase: 'player', intent: null, log: [],
      suitsThisRound: { player: {}, foe: {} },
      crosscurrentDone: { player: false, foe: false },
      firstCardUsed: false, winner: null, endReason: ''
    };
    if (campaign.relics.indexOf('iron-levee') >= 0) m.player.shield = 6;
    return m;
  };

  FG.hasRelic = function (m, id) { return m.campaign.relics.indexOf(id) >= 0; };
  FG.other = function (who) { return who === 'player' ? 'foe' : 'player'; };
  FG.lowestDryBank = function (m) {
    for (var i = 0; i < m.banks.length; i++) if (!m.banks[i].flooded) return i;
    return -1;
  };
  FG.cardsUntilFlood = function (m) {
    return Math.max(0, FG.FLOOD_AT[Math.min(m.floodsDone, 2)] - m.tide);
  };

  // Autosave the run (not mid-match) so a refresh keeps the ladder climb.
  FG.saveCampaign = function (c) {
    try { localStorage.setItem('floodgate-run', JSON.stringify(c)); } catch (e) { /* private mode */ }
  };
  FG.loadCampaign = function () {
    try {
      var raw = localStorage.getItem('floodgate-run');
      if (!raw) return null;
      var c = JSON.parse(raw);
      return (c && c.deck && c.deck.length) ? c : null;
    } catch (e) { return null; }
  };
  FG.clearSave = function () { try { localStorage.removeItem('floodgate-run'); } catch (e) {} };
})();
