// Motor de receitas da Lulu: acha a mistura das tintas dela que chega mais perto de uma cor.
// Usa o modelo Kubelka-Munk do spectral.js (mistura de pigmento, nao de luz).
// ts = forca de tingimento aproximada de cada tinta (o quanto ela "domina" a mistura).
var PAINTS = [
  { id: 'tw', name: 'Titanium White', pt: 'branco titânio', hex: '#F5F5F0', ts: 1.0, white: true },
  { id: 'zw', name: 'Branco Zinco', pt: 'branco mais transparente', hex: '#EEF1EE', ts: 0.55, white: true, pen: 0.004 },
  { id: 'ly', name: 'Lemon Yellow', pt: 'amarelo limão', hex: '#F2DC1E', ts: 0.55 },
  { id: 'yo', name: 'Yellow Ochre', pt: 'ocre amarelo', hex: '#C38F2C', ts: 0.6 },
  { id: 'sc', name: 'Scarlet', pt: 'vermelho escarlate', hex: '#D9381E', ts: 0.9 },
  { id: 'cr', name: 'Crimson Red', pt: 'vermelho carmim', hex: '#9E1B32', ts: 1.1 },
  { id: 'lr', name: 'Laca Rosa', pt: 'rosa', hex: '#C2346B', ts: 1.0 },
  { id: 'vp', name: 'Violeta Permanente Escuro', pt: 'violeta', hex: '#3B1F5A', ts: 1.2 },
  { id: 'ub', name: 'Ultramarine Blue', pt: 'azul ultramar', hex: '#22379A', ts: 1.0 },
  { id: 'pb', name: 'Phthalo Blue', pt: 'azul ftalo (muito forte)', hex: '#0E3378', ts: 2.6, strong: true },
  { id: 'vi', name: 'Viridian', pt: 'verde viridian', hex: '#136B57', ts: 0.9 },
  { id: 'gg', name: 'Grass Green', pt: 'verde grama', hex: '#3F8C2B', ts: 1.0 },
  { id: 'bs', name: 'Burnt Sienna', pt: 'terra de siena queimada', hex: '#8C3E1E', ts: 0.85 },
  { id: 'bu', name: 'Burnt Umber', pt: 'terra de sombra queimada', hex: '#4B2E1F', ts: 0.9 },
  { id: 'cb', name: 'Carbon Black', pt: 'preto', hex: '#1C1C1C', ts: 1.4, pen: 0.003 },
];

function prepPaints(sp) {
  return PAINTS.map(function (p) {
    var c = new sp.Color(p.hex);
    return Object.assign({}, p, { KS: Float64Array.from(c.KS), lab: c.OKLab });
  });
}

function solveColor(sp, P, hex) {
  var T = new sp.Color(hex).OKLab;
  var R = new Array(38);
  var best = {}; // melhor receita por conjunto de tintas
  var N = 38;

  function score(items) {
    var tc = 0, i, k, it;
    for (k = 0; k < items.length; k++) tc += items[k][1] * items[k][0].ts;
    for (i = 0; i < N; i++) {
      var ks = 0;
      for (k = 0; k < items.length; k++) { it = items[k]; ks += it[0].KS[i] * it[1] * it[0].ts; }
      ks /= tc;
      R[i] = 1 + ks - Math.sqrt(ks * ks + 2 * ks);
    }
    var col = new sp.Color(R.slice());
    var L = col.OKLab;
    var dE = Math.sqrt((L[0] - T[0]) ** 2 + (L[1] - T[1]) ** 2 + (L[2] - T[2]) ** 2);
    var total = 0, pen = 0;
    for (k = 0; k < items.length; k++) { total += items[k][1]; pen += items[k][0].pen || 0; }
    var s = dE + 0.008 * (items.length - 1) + 0.00015 * total + pen;
    var key = items.map(function (x) { return x[0].id; }).sort().join('+');
    var cur = best[key];
    if (!cur || s < cur.s) best[key] = { s: s, dE: dE, items: items.map(function (x) { return [x[0], x[1]]; }), col: col };
  }

  var whites = P.filter(function (p) { return p.white; });
  var colors = P.filter(function (p) { return !p.white; });
  var WP = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40];
  var a, b, c, i, j, k, w, x, y, z;

  for (i = 0; i < P.length; i++) score([[P[i], 1]]);
  // branco + 1 cor
  for (a = 0; a < whites.length; a++) for (b = 0; b < colors.length; b++)
    for (i = 0; i < WP.length; i++) for (y = 1; y <= 6; y++) score([[whites[a], WP[i]], [colors[b], y]]);
  // 2 cores
  for (a = 0; a < colors.length; a++) for (b = a + 1; b < colors.length; b++)
    for (x = 1; x <= 8; x++) for (y = 1; y <= 8; y++) score([[colors[a], x], [colors[b], y]]);
  // branco + 2 cores
  for (w = 0; w < whites.length; w++) for (a = 0; a < colors.length; a++) for (b = a + 1; b < colors.length; b++)
    for (i = 0; i < WP.length; i++) for (x = 1; x <= 5; x++) for (y = 1; y <= 5; y++)
      score([[whites[w], WP[i]], [colors[a], x], [colors[b], y]]);
  // 3 cores
  for (a = 0; a < colors.length; a++) for (b = a + 1; b < colors.length; b++) for (c = b + 1; c < colors.length; c++)
    for (x = 1; x <= 5; x++) for (y = 1; y <= 5; y++) for (z = 1; z <= 5; z++)
      score([[colors[a], x], [colors[b], y], [colors[c], z]]);

  var list = Object.keys(best).map(function (k) { return best[k]; }).sort(function (p, q) { return p.s - q.s; });

  // simplifica proporcoes (6:4 -> 3:2)
  function gcd(p, q) { return q ? gcd(q, p % q) : p; }
  list.forEach(function (r) {
    var g = r.items.reduce(function (acc, it) { return gcd(acc, it[1]); }, 0);
    r.items.forEach(function (it) { it[1] = it[1] / g; });
  });

  return list.slice(0, 4).map(function (r) {
    return {
      dE: r.dE,
      hex: r.col.toString({ format: 'hex' }),
      items: r.items
        .slice()
        .sort(function (p, q) { return p[0].lab[0] === q[0].lab[0] ? q[1] - p[1] : q[0].lab[0] - p[0].lab[0]; })
        .map(function (it) { return { id: it[0].id, name: it[0].name, pt: it[0].pt, hex: it[0].hex, parts: it[1] }; }),
    };
  });
}

if (typeof module !== 'undefined') module.exports = { PAINTS: PAINTS, prepPaints: prepPaints, solveColor: solveColor };
