// Floodgate flow control: screens, input (mouse + keyboard), turning rule
// events into sound/floaters/particles, and the ?shot= screenshot seeder.
(function () {
  'use strict';
  var FG = window.FG;
  var app = document.getElementById('app');
  var stage = document.getElementById('stage');

  var saved = FG.loadCampaign();
  var ui = {
    screen: 'title',
    campaign: saved || FG.newCampaign('normal'),
    hasSave: !!saved,
    match: null, selectedUid: null, busy: false,
    message: '', draftOffer: [], relicOffer: null, codexReturn: 'title',
    rng: FG.makeRng((Date.now() % 2147483647) || 424242)
  };

  function fitStage() {
    var scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
    stage.style.transform = 'scale(' + scale + ')';
  }
  window.addEventListener('resize', fitStage);
  fitStage();
  FG.fxInit(stage);

  function selectedInst() {
    if (!ui.match || ui.selectedUid == null) return null;
    var found = null;
    ui.match.player.hand.forEach(function (o) { if (o.uid === ui.selectedUid) found = o; });
    return found;
  }

  function render() {
    if (ui.screen === 'title') app.innerHTML = FG.renderTitle(ui.campaign, ui.hasSave);
    else if (ui.screen === 'battle')
      app.innerHTML = FG.renderBattle(ui.match, {
        selectedUid: ui.selectedUid, selectedInst: selectedInst(),
        busy: ui.busy, message: ui.message
      });
    else if (ui.screen === 'draft')
      app.innerHTML = FG.renderDraft(ui.campaign, ui.draftOffer, ui.relicOffer);
    else if (ui.screen === 'codex') app.innerHTML = FG.renderCodex(ui.campaign);
    else if (ui.screen === 'end') app.innerHTML = FG.renderMatchEnd(ui.match, ui.campaign);
  }

  var BANK_X = [235, 640, 1045];
  function announce(events, fallback) {
    var notes = [];
    events.forEach(function (e) {
      if (e.type === 'play') {
        FG.sound.play();
        var c = FG.CARD_BY_ID[e.cardId];
        if (c.suit === 'ember') FG.fxEmbers(BANK_X[e.bank], e.who === 'player' ? 520 : 300);
        else FG.fxSplash(BANK_X[e.bank], e.who === 'player' ? 540 : 320, false);
      }
      if (e.type === 'combo') {
        FG.sound.combo();
        FG.fxFloater(BANK_X[1], 430, FG.SUITS[e.suit].glyph + ' COMBO +1', 'gold');
        notes.push(FG.SUITS[e.suit].name + ' combo! ' + FG.SUITS[e.suit].bonus + '.');
      }
      if (e.type === 'crosscurrent') {
        FG.fxFloater(640, 400, 'CROSSCURRENT!', 'gold');
        notes.push('Crosscurrent: 3 suits in one round, +2 Shield and a draw.');
      }
      if (e.type === 'dam') { FG.sound.dam(); notes.push('Dam holds: the tide falls back.'); }
      if (e.type === 'anchorSave') notes.push('An Anchor climbs out of the flood!');
      if (e.type === 'flood') {
        FG.sound.flood();
        FG.fxShake(stage, true);
        FG.fxSplash(BANK_X[e.bank], 430, true);
        FG.fxFloater(BANK_X[e.bank], 380,
          'FLOOD! You +' + e.playerPoints + ' \u00B7 Rival +' + e.foePoints, 'flood');
        notes.push(ui.match.banks[e.bank].name + ' flooded: you scored ' + e.playerPoints +
          ' pts, rival ' + e.foePoints + ' pts. That bank is gone.');
      }
      if (e.type === 'clash') {
        FG.sound.clash();
        if (e.winner) notes.push(ui.match.banks[e.bank].name + ' ' + e.playerPower + '\u2013' +
          e.foePower + ': ' + (e.winner === 'player' ? 'you deal ' : 'rival deals ') + e.diff + '.');
      }
      if (e.type === 'damage' && e.amount > 0) {
        FG.sound.damage();
        if (e.amount >= 6) FG.fxShake(stage, false);
        FG.fxFloater(e.who === 'player' ? 190 : 360, e.who === 'player' ? 585 : 70,
          '-' + e.amount + ' \u2764', 'hurt');
      }
      if (e.type === 'shield') FG.sound.shield();
      if (e.type === 'draw' && e.who === 'player') FG.sound.draw();
    });
    if (notes.length) ui.message = notes[notes.length - 1];
    else if (fallback) ui.message = fallback;
  }

  function startMatch() {
    var rival = FG.RIVALS[ui.campaign.rivalIdx];
    ui.match = FG.newMatch(ui.campaign, rival, ui.rng);
    FG.startRound(ui.match);
    ui.selectedUid = null; ui.busy = false; ui.screen = 'battle';
    ui.message = rival.name + ': \u201C' + rival.line + '\u201D Their hand and plan are face-up \u2014 counter it.';
    FG.saveCampaign(ui.campaign);
    render();
  }

  function finishMatchIfOver() {
    if (!ui.match.winner) return false;
    ui.busy = true; render();
    setTimeout(function () {
      if (ui.match.winner === 'player') {
        ui.campaign.wins++;
        FG.sound.win(); FG.fxConfetti();
      } else {
        ui.campaign.losses++;
        FG.sound.lose();
      }
      ui.screen = 'end'; ui.busy = false;
      FG.saveCampaign(ui.campaign);
      render();
    }, 1100);
    return true;
  }

  function playSelectedTo(bankIdx) {
    var inst = selectedInst();
    if (!inst || ui.busy) return;
    var cardEl = app.querySelector('.my-hand .card[data-uid="' + inst.uid + '"]');
    var bankEl = app.querySelector('.bank[data-bank="' + bankIdx + '"]');
    var fromRect = cardEl && cardEl.getBoundingClientRect();
    var toRect = bankEl && bankEl.getBoundingClientRect();
    var stageRect = stage.getBoundingClientRect();
    var scale = stageRect.width / 1280;
    var events = FG.playCard(ui.match, 'player', inst.uid, bankIdx);
    if (!events) { ui.message = 'Cannot play there \u2014 bank full, flooded, or not enough energy.'; render(); return; }
    ui.selectedUid = null;
    announce(events, 'Played ' + FG.cardOf(inst).name + '. The tide rises\u2026');
    render();
    if (cardEl && fromRect && toRect) {
      var ghostHost = document.createElement('div');
      ghostHost.innerHTML = FG.cardHtml(FG.cardOf(inst), { size: 'hand' });
      var adj = function (r, w, h) {
        return { left: stageRect.left + (r.left - stageRect.left) / scale,
                 top: stageRect.top + (r.top - stageRect.top) / scale, width: w, height: h };
      };
      FG.fxFlyCard(adj(fromRect, 148, 208),
        { left: stageRect.left + BANK_X[bankIdx] - 52, top: stageRect.top + 470, width: 104, height: 146 },
        ghostHost.firstChild, stageRect, null);
    }
    finishMatchIfOver();
  }

  function endRound() {
    if (ui.busy || !ui.match || ui.match.winner) return;
    ui.busy = true; ui.selectedUid = null;
    ui.message = ui.match.rival.name + ' plays exactly the plan they showed\u2026';
    render();
    setTimeout(function () {
      var events = FG.executeIntent(ui.match);
      announce(events, 'Rival plan played.');
      render();
      if (finishMatchIfOver()) return;
      setTimeout(function () {
        var clash = FG.resolveClash(ui.match);
        announce(clash, 'Banks clash!');
        render();
        if (finishMatchIfOver()) return;
        setTimeout(function () {
          FG.startRound(ui.match);
          ui.busy = false;
          ui.message = 'Round ' + ui.match.round + '. Flood in ' + FG.cardsUntilFlood(ui.match) +
            ' cards \u2014 ' + ui.match.banks[FG.lowestDryBank(ui.match)].name + ' goes under, scoring \u00D72.';
          render();
        }, 950);
      }, 850);
    }, 650);
  }

  function makeDraft() {
    ui.campaign.rivalIdx = Math.min(ui.campaign.rivalIdx + 1, FG.RIVALS.length - 1);
    var pool = FG.shuffle(FG.CARDS.slice(), ui.rng);
    // Offer real choices: one heavy hitter, one trick, one flood tool when possible.
    var heavy = pool.filter(function (c) { return c.power >= 6; })[0];
    var trick = pool.filter(function (c) { return c !== heavy && ['dam', 'eddy', 'current', 'silt'].indexOf(c.effect) >= 0; })[0];
    var third = pool.filter(function (c) { return c !== heavy && c !== trick; })[0];
    ui.draftOffer = [heavy, trick, third].filter(Boolean);
    ui.relicOffer = null;
    if (ui.campaign.wins % 2 === 0) {
      var unowned = FG.RELICS.filter(function (r) { return ui.campaign.relics.indexOf(r.id) < 0; });
      FG.shuffle(unowned, ui.rng);
      if (unowned.length) ui.relicOffer = unowned.slice(0, 2);
    }
    ui.screen = 'draft';
    FG.saveCampaign(ui.campaign);
    render();
  }

  var actions = {
    'start': function () { FG.sound.unlock(); startMatch(); },
    'new-run': function () {
      ui.campaign = FG.newCampaign(ui.campaign.difficulty);
      ui.hasSave = false; FG.clearSave(); ui.screen = 'title'; render();
    },
    'difficulty': function (el) { ui.campaign.difficulty = el.getAttribute('data-diff'); render(); },
    'codex': function () { ui.codexReturn = ui.screen; ui.screen = 'codex'; render(); },
    'close-codex': function () { ui.screen = ui.codexReturn === 'codex' ? 'title' : ui.codexReturn; render(); },
    'mute': function () { FG.sound.toggleMute(); render(); },
    'quit': function () { ui.screen = 'title'; ui.match = null; render(); },
    'title': function () { ui.screen = 'title'; render(); },
    'end-turn': endRound,
    'retry': function () { startMatch(); },
    'to-draft': makeDraft,
    'draft': function (el) {
      var card = ui.draftOffer[Number(el.getAttribute('data-index'))];
      if (!card) return;
      ui.campaign.deck.push(card.id);
      ui.draftOffer = [];
      FG.sound.draft();
      if (!ui.relicOffer) { FG.saveCampaign(ui.campaign); startMatch(); }
      else { ui.message = 'Now choose a relic.'; render(); }
    },
    'relic': function (el) {
      if (!ui.relicOffer || ui.draftOffer.length) return;
      var relic = ui.relicOffer[Number(el.getAttribute('data-index'))];
      if (!relic) return;
      ui.campaign.relics.push(relic.id);
      ui.relicOffer = null;
      FG.sound.draft();
      FG.saveCampaign(ui.campaign);
      startMatch();
    }
  };

  app.addEventListener('click', function (ev) {
    FG.sound.unlock();
    var actionEl = ev.target.closest('[data-action]');
    if (actionEl && actions[actionEl.getAttribute('data-action')]) {
      actions[actionEl.getAttribute('data-action')](actionEl);
      return;
    }
    if (ui.screen !== 'battle' || ui.busy) return;
    var handCard = ev.target.closest('.my-hand .card');
    if (handCard) {
      var uid = Number(handCard.getAttribute('data-uid'));
      ui.selectedUid = ui.selectedUid === uid ? null : uid;
      FG.sound.select();
      var inst = selectedInst();
      if (inst) ui.message = FG.cardOf(inst).name + ': pick a bank \u2014 outcomes are labelled on each bank.';
      render();
      return;
    }
    var bankEl = ev.target.closest('.bank');
    if (bankEl && ui.selectedUid != null) playSelectedTo(Number(bankEl.getAttribute('data-bank')));
  });

  document.addEventListener('keydown', function (ev) {
    if (ui.screen !== 'battle' || ui.busy) return;
    var n = Number(ev.key);
    if (n >= 1 && n <= ui.match.player.hand.length) {
      ui.selectedUid = ui.match.player.hand[n - 1].uid;
      FG.sound.select(); render();
    } else if (ev.key === 'q' || ev.key === 'Q') playSelectedTo(0);
    else if (ev.key === 'w' || ev.key === 'W') playSelectedTo(1);
    else if (ev.key === 'e' || ev.key === 'E') playSelectedTo(2);
    else if (ev.key === ' ') { ev.preventDefault(); endRound(); }
    else if (ev.key === 'Escape') { ui.selectedUid = null; render(); }
  });

  // ---- deterministic screenshot states (?shot=battle|title|draft|victory|loss)
  function seedShot(kind) {
    var rng = FG.makeRng(20261218);
    ui.rng = rng;
    var campaign = FG.newCampaign('normal');
    campaign.rivalIdx = 3; campaign.wins = 3;
    campaign.deck = FG.STARTER_DECK.concat(['ember-dragon', 'reed-elder', 'gale-tempest', 'stone-bedrock']);
    campaign.relics = ['deep-bell', 'ember-heart'];
    campaign.floodPoints = 47; campaign.biggestFlood = 26; campaign.cardsPlayed = 61;
    ui.campaign = campaign;
    if (kind === 'title') { campaign.rivalIdx = 2; campaign.wins = 2; ui.screen = 'title'; render(); return; }
    if (kind === 'draft') {
      campaign.rivalIdx = 2; campaign.wins = 2;
      ui.draftOffer = [FG.CARD_BY_ID['stone-colossus'], FG.CARD_BY_ID['gale-eddy'], FG.CARD_BY_ID['reed-elder']];
      ui.relicOffer = [FG.RELIC_BY_ID['brass-key'], FG.RELIC_BY_ID['root-charm']];
      ui.screen = 'draft'; render(); return;
    }
    var rival = kind === 'victory' || kind === 'loss' ? FG.RIVALS[4] : FG.RIVALS[3];
    if (kind === 'victory' || kind === 'loss') { campaign.rivalIdx = 4; campaign.wins = 4; }
    var m = FG.newMatch(campaign, rival, rng);
    ui.match = m;
    FG.startRound(m);
    m.round = 4; m.tide = 5; // flood in 2 cards
    m.player.life = 21; m.player.shield = 4; m.player.score = 38;
    m.foe.life = 17; m.foe.shield = 2; m.foe.score = 31;
    m.player.energy = 5; m.player.maxEnergy = 6;
    var put = function (who, cardId, bankIdx) {
      var inst = FG.newInstance(cardId);
      m.banks[bankIdx][who].push(inst);
      return inst;
    };
    put('foe', 'gale-storm', 0); put('foe', 'ember-coal', 0);
    put('player', 'reed-barge', 0); put('player', 'ember-torch', 0);
    put('foe', 'gale-albatross', 1);
    put('player', 'stone-mill', 1); put('player', 'gale-sail', 1);
    put('foe', 'stone-bastion', 2);
    put('player', 'reed-keeper', 2);
    m.player.hand = ['ember-dragon', 'reed-elder', 'gale-current', 'stone-sluice', 'ember-pyro']
      .map(FG.newInstance);
    m.foe.hand = ['gale-tempest', 'ember-wildfire', 'gale-mist', 'ember-flare'].map(FG.newInstance);
    m.intent = [{ uid: m.foe.hand[0].uid, bank: 1 }, { uid: m.foe.hand[1].uid, bank: 1 }];
    m.suitsThisRound.player = { reed: 1, ember: 1 };
    ui.selectedUid = m.player.hand[1].uid; // Elder of Reeds: flood decision labelled
    ui.message = 'Elder of Reeds selected: stack the Low Bank before it floods in 2 cards (triple points!), or hold the Millrace?';
    if (kind === 'victory' || kind === 'loss') {
      m.winner = kind === 'victory' ? 'player' : 'foe';
      m.endReason = kind === 'victory' ? 'A life total hit zero.' : 'Every bank is under water.';
      m.banks[0].flooded = true; m.banks[1].flooded = true; // board shrank 3 -> 1
      if (kind === 'victory') { campaign.wins = 5; m.foe.life = 0; }
      else { m.player.life = 0; m.banks[2].flooded = true; }
      ui.screen = 'end';
    } else ui.screen = 'battle';
    render();
  }

  var shot = new URLSearchParams(window.location.search).get('shot');
  if (shot) seedShot(shot); else render();
  window.FG.ui = ui; // handy for playtesting in the console
})();
