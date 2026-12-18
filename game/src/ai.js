// Rival AI. At the start of each round the rival commits to a plan — the
// intent pill shows exactly which bank they will hit and for how much, and
// they keep that promise. You can read it, counter it, or flood it away.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  function cloneMatch(m) {
    var copy = JSON.parse(JSON.stringify(m, function (k, v) {
      return typeof v === 'function' ? undefined : v;
    }));
    copy.rng = FG.makeRng(987654321);
    return copy;
  }

  // How good the position looks for `who`: life first, then bank control,
  // with the lowest dry bank worth more as the flood approaches.
  FG.evaluatePosition = function (m, who) {
    var foe = FG.other(who), value = 0;
    value += (m[who].life - m[foe].life) * 3;
    value += (m[who].score - m[foe].score) * 0.35;
    value += (m[who].shield - m[foe].shield) * 0.5;
    value += (m[who].hand.length - m[foe].hand.length) * 0.25;
    var lowest = FG.lowestDryBank(m), until = FG.cardsUntilFlood(m);
    m.banks.forEach(function (bank, bi) {
      if (bank.flooded) return;
      var diff = FG.bankPower(m, who, bi) - FG.bankPower(m, foe, bi);
      var weight = bi === lowest ? 1 + Math.max(0, (4 - until)) * 0.45 : 1;
      value += Math.max(-9, Math.min(9, diff)) * weight;
      if (diff > 0) value += 0.6; // winning a bank at all is worth something
    });
    if (m.winner === who) value += 500;
    if (m.winner === foe) value -= 500;
    return value;
  };

  // Greedy plan on a cloned match: try every card on every bank, keep the
  // best, repeat until energy or good ideas run out. Skill < 1 sometimes
  // takes a merely-decent line instead of the best one.
  FG.planFor = function (m, who, skill) {
    var sim = cloneMatch(m), plan = [], guard = 0;
    while (guard++ < 12 && !sim.winner) {
      var base = FG.evaluatePosition(sim, who), options = [];
      sim[who].hand.forEach(function (inst) {
        for (var bi = 0; bi < 3; bi++) {
          if (!FG.canPlay(sim, who, inst, bi)) continue;
          var trial = cloneMatch(sim);
          FG.playCard(trial, who, inst.uid, bi);
          options.push({ uid: inst.uid, bank: bi, gain: FG.evaluatePosition(trial, who) - base });
        }
      });
      if (!options.length) break;
      options.sort(function (a, b) { return b.gain - a.gain; });
      var pick = options[0];
      if (skill < 1 && options.length > 2 && m.rng() > skill)
        pick = options[Math.min(options.length - 1, 1 + Math.floor(m.rng() * 3))];
      if (pick.gain < 0.15 && plan.length) break; // hold the rest for next round
      if (pick.gain < -2) break;
      FG.playCard(sim, who, pick.uid, pick.bank);
      plan.push({ uid: pick.uid, bank: pick.bank });
    }
    return plan;
  };

  FG.planIntent = function (m) {
    return FG.planFor(m, 'foe', m.rival.skill);
  };

  // Human-readable intent: total planned power per bank.
  FG.intentSummary = function (m) {
    var byBank = [0, 0, 0], names = [];
    (m.intent || []).forEach(function (step) {
      var inst = null;
      m.foe.hand.forEach(function (o) { if (o.uid === step.uid) inst = o; });
      if (!inst) return;
      byBank[step.bank] += FG.effectivePower(m, 'foe', inst, step.bank);
      names.push(FG.cardOf(inst).name);
    });
    return { byBank: byBank, names: names, count: names.length };
  };

  // The rival plays exactly the plan they showed. If you flooded their bank
  // first, the card lands on the lowest dry bank instead — still readable.
  FG.executeIntent = function (m) {
    var events = [];
    (m.intent || []).forEach(function (step) {
      if (m.winner) return;
      var inst = null;
      m.foe.hand.forEach(function (o) { if (o.uid === step.uid) inst = o; });
      if (!inst) return;
      var bank = step.bank;
      if (!FG.canPlay(m, 'foe', inst, bank)) {
        bank = -1;
        for (var bi = 0; bi < 3; bi++) if (FG.canPlay(m, 'foe', inst, bi)) { bank = bi; break; }
      }
      if (bank < 0) return;
      var ev = FG.playCard(m, 'foe', step.uid, bank);
      if (ev) events = events.concat(ev);
    });
    m.intent = [];
    return events;
  };
})();
