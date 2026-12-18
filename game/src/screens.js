// Non-battle screens: title + rival ladder, draft reward, card codex,
// match win/loss, and the campaign victory summary.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  function ladderHtml(campaign) {
    return '<div class="ladder">' + FG.RIVALS.map(function (r, i) {
      var state = i < campaign.rivalIdx ? 'beaten' : i === campaign.rivalIdx ? 'next' : 'locked';
      var mark = state === 'beaten' ? '\u2713 BEATEN' : state === 'next' ? '\u25B6 NEXT' : 'LOCKED';
      return '<div class="ladder-rung ' + state + '" style="--suit:' + r.color + '">' +
        '<div class="portrait">' + r.face + '</div>' +
        '<div class="rung-text"><div class="rung-name">' + (i + 1) + '. ' + FG.esc(r.name) +
        ' <span class="rung-life">\u2764 ' + r.life + '</span></div>' +
        '<div class="rung-style">' + FG.esc(r.style) + '</div></div>' +
        '<div class="rung-mark">' + mark + '</div></div>';
    }).join('') + '</div>';
  }

  FG.renderTitle = function (campaign, hasSave) {
    var suits = Object.keys(FG.SUITS).map(function (k) {
      var s = FG.SUITS[k];
      return '<span class="title-suit" style="--suit:' + s.color + '">' + s.glyph + ' ' +
        s.name + '</span>';
    }).join('');
    return '<div class="screen title-screen">' +
      '<div class="title-left">' +
        '<div class="title-kicker">A LANE-DUEL CARD GAME ON A RISING RIVER</div>' +
        '<h1 class="game-title">FLOOD<span>GATE</span></h1>' +
        '<p class="title-mechanism">Every card you play opens a sluice. The river rises \u2014 ' +
        'and when the tide gauge fills, the lowest bank <b>floods</b>: every card standing ' +
        'there scores <b>double</b> as it goes under, and that bank is gone. ' +
        'The board shrinks 3 \u2192 2 \u2192 1 banks. Win before the water takes the last one.</p>' +
        '<div class="title-suits">' + suits + '</div>' +
        '<div class="title-counts">' + FG.CARDS.length + ' cards \u00B7 4 suits \u00B7 ' +
        FG.RIVALS.length + ' rivals \u00B7 ' + FG.RELICS.length + ' relics \u00B7 3 banks that wash away</div>' +
        '<div class="how-row">' +
          '<div><b>1</b> Read the rival\u2019s face-up hand and binding intent.</div>' +
          '<div><b>2</b> Play cards to banks; same-suit pairs combo, 3 suits trigger Crosscurrent.</div>' +
          '<div><b>3</b> Stack the doomed bank to score \u00D72 \u2014 or dam the tide and hold it dry.</div>' +
        '</div>' +
        '<div class="difficulty-row"><span>Difficulty</span>' +
          ['calm', 'normal', 'deluge'].map(function (d) {
            return '<button class="diff-btn' + (campaign.difficulty === d ? ' on' : '') +
              '" data-action="difficulty" data-diff="' + d + '">' +
              d[0].toUpperCase() + d.slice(1) + '</button>';
          }).join('') + '</div>' +
        '<div class="title-buttons">' +
          '<button class="big-btn primary" data-action="start">' +
            (campaign.rivalIdx > 0 ? 'CONTINUE: FACE ' + FG.esc(FG.RIVALS[campaign.rivalIdx].name.toUpperCase())
                                   : 'START THE CLIMB \u25B6') + '</button>' +
          (hasSave || campaign.rivalIdx > 0
            ? '<button class="big-btn" data-action="new-run">New run</button>' : '') +
          '<button class="big-btn" data-action="codex">Card codex (' + FG.CARDS.length + ')</button>' +
        '</div>' +
        '<div class="title-foot">Mouse or keyboard (1\u20138, Q/W/E, Space) \u00B7 sound synthesized live \u00B7 run autosaves</div>' +
      '</div>' +
      '<div class="title-right"><div class="ladder-title">THE RIVER LADDER</div>' +
        ladderHtml(campaign) +
        (campaign.relics.length
          ? '<div class="owned-relics">' + campaign.relics.map(function (id) {
              return FG.relicHtml(FG.RELIC_BY_ID[id], true);
            }).join('') + '</div>' : '') +
      '</div></div>';
  };

  FG.renderDraft = function (campaign, offer, relicOffer) {
    return '<div class="screen draft-screen">' +
      '<div class="draft-head"><div class="draft-kicker">RIVAL BEATEN \u2014 ' +
        campaign.wins + ' of ' + FG.RIVALS.length + ' down</div>' +
      '<h2>' + (offer.length ? 'Draft one card into your deck' : 'Card drafted \u2014 now the relic') + '</h2>' +
      '<p>Your deck grows from ' + campaign.deck.length + ' to ' + (campaign.deck.length + 1) +
      ' cards. Next: <b>' + FG.esc(FG.RIVALS[campaign.rivalIdx].name) + '</b> \u2014 ' +
      FG.esc(FG.RIVALS[campaign.rivalIdx].style) + '</p></div>' +
      '<div class="draft-cards">' + offer.map(function (card, i) {
        return '<button class="draft-pick" data-action="draft" data-index="' + i + '">' +
          FG.cardHtml(card, { size: 'draft' }) + '<span class="pick-label">TAKE THIS CARD</span></button>';
      }).join('') + '</div>' +
      (relicOffer
        ? '<div class="relic-offer"><div class="relic-offer-title">\u2726 A relic washes ashore \u2014 take one:</div>' +
          '<div class="relic-row">' + relicOffer.map(function (r, i) {
            return '<button class="relic-pick" data-action="relic" data-index="' + i + '">' +
              FG.relicHtml(r, false) + '</button>';
          }).join('') + '</div></div>'
        : '<div class="draft-foot">Relics wash ashore after every second rival.</div>') +
      '</div>';
  };

  FG.renderCodex = function (campaign) {
    var owned = {};
    if (campaign) campaign.deck.forEach(function (id) { owned[id] = (owned[id] || 0) + 1; });
    var groups = Object.keys(FG.SUITS).map(function (key) {
      var s = FG.SUITS[key];
      var cards = FG.cardsOfSuit(key).map(function (card) {
        return FG.cardHtml(card, { size: 'codex',
          badge: owned[card.id] ? 'IN DECK \u00D7' + owned[card.id] : null,
          dim: campaign && !owned[card.id] });
      }).join('');
      return '<div class="codex-group"><div class="codex-suit" style="--suit:' + s.color + '">' +
        s.glyph + ' ' + s.name.toUpperCase() + ' \u2014 combo: ' + s.bonus + '</div>' +
        '<div class="codex-cards">' + cards + '</div></div>';
    }).join('');
    return '<div class="screen codex-screen"><div class="codex-head">' +
      '<h2>Card Codex \u2014 all ' + FG.CARDS.length + ' cards</h2>' +
      '<button class="big-btn" data-action="close-codex">Back \u25B6</button></div>' +
      '<div class="codex-scroll">' + groups + '</div></div>';
  };

  function runSummary(campaign) {
    return '<div class="run-summary">' +
      '<div><b>' + campaign.wins + '</b><span>rivals beaten</span></div>' +
      '<div><b>' + campaign.deck.length + '</b><span>cards in deck</span></div>' +
      '<div><b>' + campaign.relics.length + '</b><span>relics held</span></div>' +
      '<div><b>' + campaign.floodPoints + '</b><span>flood points scored</span></div>' +
      '<div><b>' + campaign.biggestFlood + '</b><span>biggest single flood</span></div>' +
      '<div><b>' + campaign.cardsPlayed + '</b><span>cards played</span></div></div>';
  }

  // The board-shrink proof on every end screen: which banks drowned,
  // which still stand. Staggered entrance, dry banks land last.
  function bankStrip(m) {
    return '<div class="bank-strip">' + m.banks.map(function (b, i) {
      return '<div class="bank-chip' + (b.flooded ? ' drowned' : ' dry') +
        '" style="animation-delay:' + (i * 0.12) + 's"><b>' + b.name + '</b><span>' +
        (b.flooded ? '\u224B UNDER WATER' : 'STILL DRY') + '</span></div>';
    }).join('') + '</div>';
  }

  FG.renderMatchEnd = function (m, campaign) {
    var won = m.winner === 'player';
    var campaignWon = won && campaign.rivalIdx >= FG.RIVALS.length - 1;
    if (campaignWon) {
      return '<div class="screen end-screen victory">' +
        '<div class="end-kicker">THE LAST GATE OPENS</div>' +
        '<h2 class="end-title">RIVER CHAMPION!</h2>' +
        '<p class="end-line">\u201C' + FG.esc(m.rival.line) + '\u201D \u2014 and still the water chose you. ' +
        'All ' + FG.RIVALS.length + ' rivals beaten on ' + campaign.difficulty + '.</p>' +
        bankStrip(m) + runSummary(campaign) +
        (campaign.relics.length ? '<div class="owned-relics">' + campaign.relics.map(function (id) {
          return FG.relicHtml(FG.RELIC_BY_ID[id], true);
        }).join('') + '</div>' : '') +
        '<div class="title-buttons"><button class="big-btn primary" data-action="new-run">Play a new run \u25B6</button>' +
        '<button class="big-btn" data-action="title">Title</button></div></div>';
    }
    return '<div class="screen end-screen ' + (won ? 'victory' : 'defeat') + '">' +
      '<div class="end-kicker">' + (won ? 'MATCH WON' : 'MATCH LOST') + ' \u00B7 ' + FG.esc(m.endReason) + '</div>' +
      '<h2 class="end-title">' + (won ? 'THE RIVER IS YOURS' : 'WASHED AWAY') + '</h2>' +
      '<p class="end-line">' + FG.esc(m.rival.name) + ': \u201C' + FG.esc(m.rival.line) + '\u201D</p>' +
      '<div class="end-score"><span>You \u2764 ' + Math.max(0, m.player.life) +
      ' \u00B7 \u2605 ' + m.player.score + ' pts</span><span>' + FG.esc(m.rival.name) +
      ' \u2764 ' + Math.max(0, m.foe.life) + ' \u00B7 \u2605 ' + m.foe.score + ' pts</span></div>' +
      bankStrip(m) + runSummary(campaign) +
      '<div class="title-buttons">' +
      (won
        ? '<button class="big-btn primary" data-action="to-draft">Draft your reward \u25B6</button>'
        : '<button class="big-btn primary" data-action="retry">Retry this rival \u25B6</button>' +
          '<button class="big-btn" data-action="new-run">New run</button>') +
      '<button class="big-btn" data-action="title">Title</button></div></div>';
  };
})();
