// Card rendering: one DOM builder used by hand, banks, draft and codex.
// Power and cost numerals are huge; suit is colour + shape + name together.
(function () {
  'use strict';
  var FG = window.FG = window.FG || {};

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  FG.esc = esc;

  // opts: {size:'hand'|'bank'|'mini'|'draft'|'codex', power, cost, selected,
  //        playable, dim, combo, anchor, uid, badge}
  FG.cardHtml = function (card, opts) {
    opts = opts || {};
    var suit = FG.SUITS[card.suit];
    var power = opts.power == null ? card.power : opts.power;
    var cost = opts.cost == null ? card.cost : opts.cost;
    var cls = 'card suit-' + card.suit + ' size-' + (opts.size || 'hand');
    if (opts.selected) cls += ' selected';
    if (opts.playable) cls += ' playable';
    if (opts.dim) cls += ' dim';
    if (opts.combo) cls += ' comboed';
    var powerCls = power > card.power ? 'power up' : power < card.power ? 'power down' : 'power';
    return '<div class="' + cls + '"' +
      (opts.uid != null ? ' data-uid="' + opts.uid + '"' : '') +
      ' style="--suit:' + suit.color + ';--suit-dark:' + suit.dark + ';--suit-soft:' + suit.soft + '">' +
      '<div class="card-top">' +
        '<div class="cost" title="Energy cost">' + cost + '</div>' +
        '<div class="card-name">' + esc(card.name) + '</div>' +
        '<div class="suit-mark" title="' + suit.name + '">' + suit.glyph + '</div>' +
      '</div>' +
      '<div class="card-art"><span class="art-glyph">' + suit.glyph + '</span>' +
        '<span class="art-waves">\u224B\u224B\u224B</span>' +
        (opts.anchor ? '<span class="anchor-tag">\u2693 ANCHOR</span>' : '') +
        (opts.combo ? '<span class="combo-tag">COMBO +1</span>' : '') +
      '</div>' +
      '<div class="card-mid"><span class="' + powerCls + '">' + power + '</span>' +
        '<span class="power-label">POWER</span>' +
        '<span class="suit-name">' + suit.glyph + ' ' + suit.name.toUpperCase() + '</span></div>' +
      '<div class="card-text">' + esc(card.text) + '</div>' +
      (opts.badge ? '<div class="card-badge">' + esc(opts.badge) + '</div>' : '') +
    '</div>';
  };

  FG.instCardHtml = function (m, who, inst, bankIdx, opts) {
    opts = opts || {};
    opts.uid = inst.uid;
    opts.power = bankIdx == null ? FG.cardOf(inst).power + inst.bonus
      : FG.effectivePower(m, who, inst, bankIdx);
    opts.cost = FG.cardCost(m, who, inst);
    opts.combo = inst.combo;
    opts.anchor = FG.isAnchor(m, who, inst);
    return FG.cardHtml(FG.cardOf(inst), opts);
  };

  FG.relicHtml = function (relic, owned) {
    return '<div class="relic' + (owned ? ' owned' : '') + '">' +
      '<div class="relic-glyph">' + relic.glyph + '</div>' +
      '<div class="relic-name">' + esc(relic.name) + '</div>' +
      '<div class="relic-text">' + esc(relic.text) + '</div></div>';
  };
})();
