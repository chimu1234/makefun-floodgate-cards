// The battle table: rival hand face-up at the top (their intent is public),
// three banks in the middle, your hand fanned at the bottom, tide forecast
// always visible. Selecting a card labels every bank with its outcome.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  function lifeBar(side, cls) {
    var pct = Math.max(0, Math.min(100, side.life / side.maxLife * 100));
    return '<div class="life-wrap ' + cls + '">' +
      '<div class="life-num">\u2764 ' + Math.max(0, side.life) + '</div>' +
      '<div class="life-track"><div class="life-fill" style="width:' + pct + '%"></div></div>' +
      (side.shield > 0 ? '<div class="shield-num">\u26E8 ' + side.shield + '</div>' : '') +
      '<div class="score-num">\u2605 ' + side.score + ' pts</div></div>';
  }

  function tideGauge(m) {
    var total = FG.FLOOD_AT[Math.min(m.floodsDone, 2)], until = FG.cardsUntilFlood(m);
    var lowest = FG.lowestDryBank(m);
    var pips = '';
    for (var i = 0; i < total; i++)
      pips += '<span class="tide-pip' + (i < m.tide ? ' full' : '') + '"></span>';
    var label = lowest < 0 ? 'ALL BANKS UNDER WATER'
      : 'FLOOD IN ' + until + (until === 1 ? ' CARD' : ' CARDS') + ' \u2014 ' +
        m.banks[lowest].name + ' washes away, scoring \u00D72';
    return '<div class="tide-box' + (until <= 2 && lowest >= 0 ? ' danger' : '') + '">' +
      '<div class="tide-title">\u224B TIDE ' + m.tide + '/' + total + '</div>' +
      '<div class="tide-pips">' + pips + '</div>' +
      '<div class="tide-label">' + label + '</div></div>';
  }

  function intentPill(m) {
    var s = FG.intentSummary(m);
    if (!s.count) return '<div class="intent-pill quiet">' + FG.esc(m.rival.name) +
      ' is watching the water\u2026</div>';
    var parts = [];
    s.byBank.forEach(function (p, bi) {
      if (p > 0) parts.push(m.banks[bi].name + ' +' + p);
    });
    return '<div class="intent-pill"><span class="intent-eye">\u25C9 INTENT (binding):</span> ' +
      s.count + ' cards \u2192 ' + parts.join(' \u00B7 ') + '</div>';
  }

  function bankColumn(m, bi, ui) {
    var bank = m.banks[bi];
    // Anticipation staging: the bank about to drown pulses before the flood,
    // so the stack-it-or-dam-it decision reads first at any size.
    var doomed = !bank.flooded && FG.lowestDryBank(m) === bi && FG.cardsUntilFlood(m) <= 2;
    var pp = FG.bankPower(m, 'player', bi), fp = FG.bankPower(m, 'foe', bi);
    var foeCards = bank.foe.map(function (inst) {
      return FG.instCardHtml(m, 'foe', inst, bi, { size: 'bank' });
    }).join('') || '<div class="empty-slot">no cards</div>';
    var myCards = bank.player.map(function (inst) {
      return FG.instCardHtml(m, 'player', inst, bi, { size: 'bank' });
    }).join('') || '<div class="empty-slot">click a card, then this bank</div>';
    var outcome = '';
    if (ui.selectedInst && !ui.busy)
      outcome = '<div class="bank-outcome">' + FG.projectedOutcome(m, ui.selectedInst, bi) + '</div>';
    var verdict = bank.flooded ? 'UNDER WATER'
      : pp > fp ? 'YOU LEAD +' + (pp - fp) : fp > pp ? 'RIVAL LEADS +' + (fp - pp) : 'TIED';
    return '<section class="bank bank-' + bi + (bank.flooded ? ' flooded' : '') +
      (doomed ? ' doomed' : '') +
      (ui.selectedInst && !bank.flooded ? ' targetable' : '') + '" data-bank="' + bi + '">' +
      '<header><div class="bank-name">' + bank.name + '</div>' +
      '<div class="bank-sub">' + (bank.flooded ? 'gone for this match'
        : doomed ? '\u224B FLOODS IN ' + FG.cardsUntilFlood(m) + ' \u2014 scores \u00D72, then gone'
        : bank.sub) + '</div></header>' +
      '<div class="bank-row foe-row">' + foeCards + '</div>' +
      '<div class="bank-vs"><span class="vs-foe">' + fp + '</span>' +
      '<span class="vs-verdict">' + verdict + '</span>' +
      '<span class="vs-you">' + pp + '</span></div>' +
      '<div class="bank-row my-row">' + myCards + '</div>' + outcome +
      (bank.flooded ? '<div class="flood-overlay">\u224B FLOODED \u224B</div>' : '') +
      '</section>';
  }

  function suitTracker(m) {
    var seen = m.suitsThisRound.player;
    var chips = Object.keys(FG.SUITS).map(function (key) {
      var s = FG.SUITS[key], n = seen[key] || 0;
      return '<span class="suit-chip' + (n >= 2 ? ' combo-on' : n === 1 ? ' warm' : '') +
        '" style="--suit:' + s.color + '">' + s.glyph + ' ' + s.name +
        (n ? ' \u00D7' + n : '') + (n >= 2 ? ' COMBO' : '') + '</span>';
    }).join('');
    var distinct = Object.keys(seen).length;
    return '<div class="suit-tracker">' + chips +
      '<span class="cross-chip' + (m.crosscurrentDone.player ? ' done' : '') +
      '">Crosscurrent ' + Math.min(distinct, 3) + '/3 suits' +
      (m.crosscurrentDone.player ? ' \u2713 +2\u26E8 draw' : ' \u2192 +2\u26E8, draw 1') + '</span></div>';
  }

  FG.renderBattle = function (m, ui) {
    var rival = m.rival;
    var plannedUids = {};
    (m.intent || []).forEach(function (s) { plannedUids[s.uid] = s.bank; });
    var foeHand = m.foe.hand.map(function (inst) {
      var planned = plannedUids[inst.uid] != null;
      return FG.instCardHtml(m, 'foe', inst, planned ? plannedUids[inst.uid] : null, {
        size: 'mini', dim: !planned && (m.intent || []).length > 0,
        badge: planned ? '\u2192 ' + m.banks[plannedUids[inst.uid]].name : null
      });
    }).join('') || '<div class="empty-hand">rival hand empty</div>';

    var myHand = m.player.hand.map(function (inst) {
      var playable = !ui.busy && FG.cardCost(m, 'player', inst) <= m.player.energy;
      return FG.instCardHtml(m, 'player', inst, null, {
        size: 'hand', playable: playable, dim: !playable,
        selected: ui.selectedUid === inst.uid
      });
    }).join('') || '<div class="empty-hand">hand empty \u2014 end the round</div>';

    var energyPips = '';
    for (var i = 0; i < m.player.maxEnergy; i++)
      energyPips += '<span class="energy-pip' + (i < m.player.energy ? ' full' : '') + '">\u25C6</span>';

    return '<div class="battle">' +
      '<div class="top-bar">' +
        '<div class="rival-id"><div class="portrait" style="--suit:' + rival.color + '">' + rival.face + '</div>' +
        '<div><div class="rival-name">' + FG.esc(rival.name) +
        ' <span class="rival-step">RIVAL ' + (FG.RIVALS.indexOf(rival) + 1) +
        ' OF ' + FG.RIVALS.length + '</span></div>' +
        '<div class="rival-title">' + FG.esc(rival.title) + '</div></div>' +
        lifeBar(m.foe, 'foe-life') + '</div>' +
        '<div class="top-spacer"></div>' + tideGauge(m) +
        '<div class="top-tools"><div class="round-tag">ROUND ' + m.round + '/' + m.maxRounds + '</div>' +
        '<button class="tool-btn" data-action="codex">Cards</button>' +
        '<button class="tool-btn" data-action="mute">' + (FG.sound.isMuted() ? 'Sound off' : 'Sound on') + '</button>' +
        '<button class="tool-btn" data-action="quit">Quit</button></div>' +
      '</div>' +
      '<div class="foe-hand-row"><div class="hand-label">RIVAL HAND (face-up)</div>' + foeHand + intentPill(m) +
        '<div class="deck-counts">deck ' + m.foe.deck.length + ' \u00B7 discard ' + m.foe.discard.length + '</div></div>' +
      '<div class="banks">' + [0, 1, 2].map(function (bi) { return bankColumn(m, bi, ui); }).join('') + '</div>' +
      '<div class="player-zone">' +
        '<div class="player-side">' + lifeBar(m.player, 'my-life') +
          '<div class="energy-row"><span class="energy-label">ENERGY</span>' + energyPips +
          '<span class="energy-num">' + m.player.energy + '/' + m.player.maxEnergy + '</span></div>' +
          suitTracker(m) +
          '<div class="deck-counts">your deck ' + m.player.deck.length +
          ' \u00B7 discard ' + m.player.discard.length + '</div></div>' +
        '<div class="my-hand">' + myHand + '</div>' +
        '<div class="turn-side"><div class="message-line">' + FG.esc(ui.message || '') + '</div>' +
          '<button class="end-turn" data-action="end-turn"' + (ui.busy ? ' disabled' : '') +
          '>END ROUND \u25B6<span>rival plays their plan, then banks clash</span></button>' +
          '<div class="hint-line">Keys 1\u20138 pick a card \u00B7 Q/W/E play to a bank \u00B7 Space ends round</div></div>' +
      '</div></div>';
  };
})();
