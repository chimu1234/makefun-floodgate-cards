// Floodgate rules: play a card, the river rises. When the tide gauge fills,
// the lowest dry bank floods — everything standing there scores double as it
// goes under, that bank is gone for the match, and the board shrinks 3 -> 2 -> 1.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};
  var MAX_PER_BANK = 3;
  FG.MAX_PER_BANK = MAX_PER_BANK;

  FG.cardOf = function (inst) { return FG.CARD_BY_ID[inst.cardId]; };
  FG.isAnchor = function (m, who, inst) {
    var c = FG.cardOf(inst);
    if (inst.spentAnchor) return false;
    if (c.effect === 'anchor') return true;
    return who === 'player' && c.suit === 'reed' && FG.hasRelic(m, 'root-charm');
  };

  FG.effectivePower = function (m, who, inst, bankIdx) {
    var c = FG.cardOf(inst), p = c.power + inst.bonus;
    var bank = m.banks[bankIdx], allies = bank[who].length;
    if (c.effect === 'root' && bankIdx === 0) p += 2;
    if (c.effect === 'mill' && bankIdx === 1) p += 2;
    if (c.effect === 'peak' && bankIdx === 2) p += 3;
    if (c.effect === 'surge') p += m.tide;
    if (c.effect === 'rally') p += Math.max(0, allies - 1);
    if (c.effect === 'lone' && allies <= 1) p += 3;
    if (who === 'player' && c.suit === 'ember' && FG.hasRelic(m, 'ember-heart')) p += 1;
    return Math.max(0, p);
  };
  FG.bankPower = function (m, who, bankIdx) {
    return m.banks[bankIdx][who].reduce(function (sum, inst) {
      return sum + FG.effectivePower(m, who, inst, bankIdx);
    }, 0);
  };

  FG.cardCost = function (m, who, inst) {
    var cost = FG.cardOf(inst).cost;
    if (who === 'player' && !m.firstCardUsed && FG.hasRelic(m, 'gale-sail')) cost -= 1;
    return Math.max(0, cost);
  };

  FG.drawCards = function (m, who, n, events) {
    var s = m[who];
    for (var i = 0; i < n; i++) {
      if (!s.deck.length && s.discard.length) {
        s.deck = FG.shuffle(s.discard.splice(0), m.rng);
        if (events) events.push({ type: 'reshuffle', who: who });
      }
      if (!s.deck.length || s.hand.length >= 8) break;
      s.hand.push(s.deck.pop());
      if (events) events.push({ type: 'draw', who: who });
    }
  };

  FG.startRound = function (m) {
    m.round++;
    m.suitsThisRound = { player: {}, foe: {} };
    m.crosscurrentDone = { player: false, foe: false };
    m.firstCardUsed = false;
    var base = Math.min(3 + m.round - 1, 6);
    m.player.maxEnergy = base + (FG.hasRelic(m, 'brass-key') ? 1 : 0);
    m.foe.maxEnergy = base + m.rival.energyBonus;
    m.player.energy = m.player.maxEnergy;
    m.foe.energy = m.foe.maxEnergy;
    var handSize = FG.hasRelic(m, 'tide-chart') ? 6 : 5;
    FG.drawCards(m, 'player', Math.max(0, handSize - m.player.hand.length));
    FG.drawCards(m, 'foe', Math.max(0, 5 - m.foe.hand.length));
    m.phase = 'player';
    m.intent = FG.planIntent ? FG.planIntent(m) : [];
    return m;
  };

  FG.damage = function (m, who, amount, events, source) {
    if (amount <= 0 || m.winner) return;
    var s = m[who], blocked = Math.min(s.shield, amount);
    s.shield -= blocked;
    var dealt = amount - blocked;
    s.life -= dealt;
    if (events) events.push({ type: 'damage', who: who, amount: dealt, blocked: blocked, source: source });
    FG.checkEnd(m, events);
  };

  FG.checkEnd = function (m, events) {
    if (m.winner) return true;
    var p = m.player.life, f = m.foe.life;
    if (p <= 0 || f <= 0) {
      m.winner = p === f ? (m.player.score >= m.foe.score ? 'player' : 'foe') : (p > f ? 'player' : 'foe');
      m.endReason = 'A life total hit zero.';
    } else if (FG.lowestDryBank(m) < 0) {
      m.winner = p !== f ? (p > f ? 'player' : 'foe')
        : (m.player.score >= m.foe.score ? 'player' : 'foe');
      m.endReason = 'Every bank is under water.';
    }
    if (m.winner) {
      m.phase = 'over';
      if (events) events.push({ type: 'matchEnd', winner: m.winner });
      return true;
    }
    return false;
  };

  function moveCard(m, who, inst, fromIdx, toIdx) {
    var from = m.banks[fromIdx][who], at = from.indexOf(inst);
    if (at < 0 || m.banks[toIdx].flooded || m.banks[toIdx][who].length >= MAX_PER_BANK) return false;
    from.splice(at, 1); m.banks[toIdx][who].push(inst);
    return true;
  }

  function applyOnPlay(m, who, inst, bankIdx, events) {
    var c = FG.cardOf(inst), s = m[who], foe = FG.other(who), bank = m.banks[bankIdx];
    switch (c.effect) {
      case 'draw': FG.drawCards(m, who, 1, events); break;
      case 'ferry': FG.drawCards(m, who, 2, events); break;
      case 'energy': s.energy += 1; events.push({ type: 'energy', who: who }); break;
      case 'levee': s.shield += 3; events.push({ type: 'shield', who: who, amount: 3 }); break;
      case 'guard': {
        var g = Math.ceil(FG.effectivePower(m, who, inst, bankIdx) / 2);
        s.shield += g; events.push({ type: 'shield', who: who, amount: g }); break;
      }
      case 'mend':
        s.life = Math.min(s.maxLife, s.life + 2);
        events.push({ type: 'heal', who: who, amount: 2 }); break;
      case 'silt': {
        var target = null, best = -1;
        bank[foe].forEach(function (o) {
          var p = FG.effectivePower(m, foe, o, bankIdx);
          if (p > best) { best = p; target = o; }
        });
        if (target) { target.bonus -= 3; events.push({ type: 'silt', who: foe, uid: target.uid }); }
        break;
      }
      case 'splash':
        bank[foe].forEach(function (o) { o.bonus -= 1; });
        if (bank[foe].length) events.push({ type: 'splash', who: foe, bank: bankIdx });
        break;
      case 'current': { // every other ally climbs one bank, highest first so none climbs twice
        var climbers = [];
        m.banks.forEach(function (b, bi) {
          b[who].forEach(function (o) { if (o !== inst) climbers.push([o, bi]); });
        });
        climbers.sort(function (a, b) { return b[1] - a[1]; });
        var moved = 0;
        climbers.forEach(function (pair) {
          if (pair[1] < 2 && moveCard(m, who, pair[0], pair[1], pair[1] + 1)) moved++;
        });
        if (moved) events.push({ type: 'current', who: who, moved: moved });
        break;
      }
      case 'eddy': { // shove the weakest rival card here one bank up (or down at the top)
        var weak = null, low = Infinity;
        bank[foe].forEach(function (o) {
          var p = FG.effectivePower(m, foe, o, bankIdx);
          if (p < low) { low = p; weak = o; }
        });
        var dest = bankIdx < 2 ? bankIdx + 1 : bankIdx - 1;
        if (weak && dest >= 0 && moveCard(m, foe, weak, bankIdx, dest))
          events.push({ type: 'eddy', who: foe, uid: weak.uid, to: dest });
        break;
      }
    }
  }

  function suitCombo(m, who, inst, events) {
    var c = FG.cardOf(inst), seen = m.suitsThisRound[who];
    var isCombo = (seen[c.suit] || 0) >= 1;
    seen[c.suit] = (seen[c.suit] || 0) + 1;
    if (isCombo) {
      inst.bonus += 1; inst.combo = true;
      events.push({ type: 'combo', who: who, suit: c.suit, uid: inst.uid });
      if (c.suit === 'stone') { m[who].shield += 2; events.push({ type: 'shield', who: who, amount: 2 }); }
      if (c.suit === 'ember') FG.damage(m, FG.other(who), 1, events, 'Kindle');
      if (c.suit === 'gale') FG.drawCards(m, who, 1, events);
      // reed combo pays out in flood points, counted in floodBank
    }
    var distinct = Object.keys(seen).length;
    if (distinct >= 3 && !m.crosscurrentDone[who]) {
      m.crosscurrentDone[who] = true;
      m[who].shield += 2;
      FG.drawCards(m, who, 1, events);
      events.push({ type: 'crosscurrent', who: who });
    }
  }

  // The flood: lowest dry bank goes under. Cards there score double (triple
  // for Floodkin / first flood with the Deepwater Bell); half the points land
  // as damage. Anchors climb to the next dry bank instead of drowning.
  FG.floodBank = function (m, events) {
    var idx = FG.lowestDryBank(m);
    if (idx < 0) return;
    var bank = m.banks[idx], points = { player: 0, foe: 0 };
    ['player', 'foe'].forEach(function (who) {
      bank[who].slice().forEach(function (inst) {
        var c = FG.cardOf(inst);
        if (FG.isAnchor(m, who, inst) && idx < 2 && !m.banks[idx + 1].flooded &&
            bank[who].length && m.banks[idx + 1][who].length < MAX_PER_BANK) {
          inst.spentAnchor = true;
          moveCard(m, who, inst, idx, idx + 1);
          events.push({ type: 'anchorSave', who: who, uid: inst.uid, to: idx + 1 });
          return;
        }
        var mult = c.effect === 'floodkin' ? 3
          : (who === 'player' && m.floodsDone === 0 && FG.hasRelic(m, 'deep-bell') ? 3 : 2);
        var pts = FG.effectivePower(m, who, inst, idx) * mult;
        if (c.suit === 'reed' && inst.combo) pts += 1;
        points[who] += pts;
        m[who].discard.push(inst);
      });
      bank[who] = bank[who].filter(function (inst) {
        return m.banks.some(function (b) { return b[who].indexOf(inst) >= 0; });
      });
      m[who].score += points[who];
    });
    bank.flooded = true;
    m.floodsDone++;
    m.tide = 0;
    if (points.player > m.campaign.biggestFlood) m.campaign.biggestFlood = points.player;
    m.campaign.floodPoints += points.player;
    events.push({ type: 'flood', bank: idx, playerPoints: points.player, foePoints: points.foe });
    FG.damage(m, 'foe', Math.ceil(points.player / 2), events, 'Flood');
    FG.damage(m, 'player', Math.ceil(points.foe / 2), events, 'Flood');
    FG.checkEnd(m, events);
  };

  FG.canPlay = function (m, who, inst, bankIdx) {
    if (m.winner || bankIdx < 0 || bankIdx > 2) return false;
    var bank = m.banks[bankIdx];
    return !bank.flooded && bank[who].length < MAX_PER_BANK &&
      m[who].hand.indexOf(inst) >= 0 && FG.cardCost(m, who, inst) <= m[who].energy;
  };

  FG.playCard = function (m, who, uid, bankIdx) {
    var events = [];
    var inst = null;
    m[who].hand.forEach(function (o) { if (o.uid === uid) inst = o; });
    if (!inst || !FG.canPlay(m, who, inst, bankIdx)) return null;
    m[who].energy -= FG.cardCost(m, who, inst);
    if (who === 'player') { m.firstCardUsed = true; m.campaign.cardsPlayed++; }
    m[who].hand.splice(m[who].hand.indexOf(inst), 1);
    m.banks[bankIdx][who].push(inst);
    events.push({ type: 'play', who: who, uid: uid, bank: bankIdx, cardId: inst.cardId });
    applyOnPlay(m, who, inst, bankIdx, events);
    suitCombo(m, who, inst, events);
    // Every card opens a sluice — except a Dam, which holds the river back.
    if (FG.cardOf(inst).effect === 'dam') {
      m.tide = Math.max(0, m.tide - 2);
      events.push({ type: 'dam', who: who, tide: m.tide });
    } else {
      m.tide++;
      events.push({ type: 'tide', tide: m.tide, untilFlood: FG.cardsUntilFlood(m) });
      if (FG.cardsUntilFlood(m) <= 0) FG.floodBank(m, events);
    }
    FG.checkEnd(m, events);
    return events;
  };

  // End of round: banks clash, the stronger side deals the difference.
  // Non-anchor cards wash into the discard; anchors hold for one more round.
  FG.resolveClash = function (m) {
    var events = [];
    m.banks.forEach(function (bank, bi) {
      if (bank.flooded) return;
      var pp = FG.bankPower(m, 'player', bi), fp = FG.bankPower(m, 'foe', bi);
      if (pp !== fp) {
        var winner = pp > fp ? 'player' : 'foe', diff = Math.abs(pp - fp);
        m[winner].score += diff;
        events.push({ type: 'clash', bank: bi, playerPower: pp, foePower: fp, winner: winner, diff: diff });
        FG.damage(m, FG.other(winner), diff, events, bank.name);
      } else if (pp > 0) {
        events.push({ type: 'clash', bank: bi, playerPower: pp, foePower: fp, winner: null, diff: 0 });
      }
    });
    ['player', 'foe'].forEach(function (who) {
      m.banks.forEach(function (bank) {
        bank[who] = bank[who].filter(function (inst) {
          if (FG.isAnchor(m, who, inst)) { inst.spentAnchor = true; inst.combo = false; return true; }
          m[who].discard.push(inst);
          return false;
        });
      });
    });
    if (!FG.checkEnd(m, events) && m.round >= m.maxRounds) {
      var p = m.player.life, f = m.foe.life;
      m.winner = p !== f ? (p > f ? 'player' : 'foe')
        : (m.player.score >= m.foe.score ? 'player' : 'foe');
      m.endReason = 'Nine rounds gone: life, then score, decides.';
      m.phase = 'over';
      events.push({ type: 'matchEnd', winner: m.winner });
    }
    return events;
  };

  // What the UI prints on a bank while a card is selected: the decision, labelled.
  FG.projectedOutcome = function (m, inst, bankIdx) {
    var bank = m.banks[bankIdx];
    if (bank.flooded) return 'UNDER WATER';
    var mine = FG.bankPower(m, 'player', bankIdx) + FG.effectivePower(m, 'player', inst, bankIdx);
    var theirs = FG.bankPower(m, 'foe', bankIdx);
    var triggersFlood = FG.cardOf(inst).effect !== 'dam' && FG.cardsUntilFlood(m) <= 1;
    if (triggersFlood && bankIdx === FG.lowestDryBank(m))
      return 'FLOODS NOW: scores \u00D72 = ' + mine * 2 + ' pts';
    if (triggersFlood)
      return m.banks[FG.lowestDryBank(m)].name + ' floods \u00D72 first!';
    if (mine > theirs) return 'WIN bank by ' + (mine - theirs) + ' \u2192 ' + (mine - theirs) + ' dmg';
    if (mine === theirs) return 'TIED bank \u2014 no damage';
    return 'LOSE bank by ' + (theirs - mine) + ' \u2014 add more or flood it';
  };
})();
