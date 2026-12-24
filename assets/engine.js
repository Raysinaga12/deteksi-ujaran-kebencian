/* Mesin prediksi ujaran kebencian dan bahasa kasar pada tweet berbahasa Indonesia.
 * Menjalankan pipeline yang sama dengan notebook (praproses -> TF-IDF -> model linear)
 * langsung di browser, tanpa server. Bobot model ada di model.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TweetEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  function sigmoid(z) { return 1 / (1 + Math.exp(-z)); }

  function Engine(model) {
    this.model = model;
    this.stop = new Set(model.stop);
    this.kamus = new Map(model.kamus);
    this.mask = new Set(model.mask);
    this.tasks = {};
    var self = this;
    Object.keys(model.tasks).forEach(function (key) {
      var t = model.tasks[key], index = new Map();
      t.terms.forEach(function (w, i) { index.set(w, i); });
      self.tasks[key] = { t: t, index: index };
    });
  }

  /* Langkah praproses identik dengan fungsi preprocess() di notebook. */
  Engine.prototype.preprocess = function (text) {
    var s = String(text == null ? '' : text);
    s = s.replace(/\\x[0-9a-fA-F]{2}/g, ' ');
    s = s.replace(/\\[nrt]/g, ' ');
    s = s.toLowerCase();
    s = s.replace(/http\S+|www\.\S+/g, ' ');
    s = s.replace(/\b(rt|user|url)\b/g, ' ');
    s = s.replace(/@[\p{L}\p{N}_]+|#[\p{L}\p{N}_]+/gu, ' ');
    s = s.replace(/\p{Nd}+/gu, ' ');
    s = s.replace(/[^a-z\s]/g, ' ');
    s = s.replace(/(.)\1{2,}/g, '$1');
    var kamus = this.kamus, stop = this.stop;
    var toks = s.split(/\s+/).filter(Boolean).map(function (w) { return kamus.has(w) ? kamus.get(w) : w; });
    toks = toks.join(' ').split(/\s+/).filter(Boolean);
    return toks.filter(function (w) { return !stop.has(w) && w.length > 1; }).join(' ');
  };

  /* TF-IDF (sublinear tf, norma L2) sama seperti TfidfVectorizer di scikit-learn. */
  Engine.prototype.vectorize = function (clean, key) {
    var task = this.tasks[key], t = task.t, index = task.index;
    var toks = clean.toLowerCase().match(/[\p{L}\p{N}_]{2,}/gu) || [];
    var counts = new Map();
    for (var n = t.ngram[0]; n <= t.ngram[1]; n++) {
      for (var i = 0; i + n <= toks.length; i++) {
        var j = index.get(toks.slice(i, i + n).join(' '));
        if (j !== undefined) counts.set(j, (counts.get(j) || 0) + 1);
      }
    }
    var feats = [], norm = 0;
    counts.forEach(function (c, j) {
      var tf = t.sublinear_tf ? 1 + Math.log(c) : c, v = tf * t.idf[j];
      feats.push([j, v]); norm += v * v;
    });
    norm = Math.sqrt(norm);
    if (norm > 0) feats.forEach(function (f) { f[1] /= norm; });
    return feats;
  };

  /* Semua tugas di sini biner: kelas "Tidak" dan "Ya". */
  Engine.prototype.predictTask = function (clean, key) {
    var t = this.tasks[key].t, feats = this.vectorize(clean, key), row = t.coef[0], d = t.intercept[0];
    for (var i = 0; i < feats.length; i++) d += row[feats[i][0]] * feats[i][1];
    var pYa = t.type === 'svm' ? sigmoid(t.platt[0] * d + t.platt[1]) : sigmoid(d);
    var label = d > 0 ? 'Ya' : 'Tidak', sign = d > 0 ? 1 : -1, terms = t.terms;
    var contrib = feats.map(function (f) { return { term: terms[f[0]], score: sign * row[f[0]] * f[1] }; })
      .filter(function (c) { return c.score > 0; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
    return { label: label, pYa: pYa, margin: d, nFeatures: feats.length, top: contrib };
  };

  Engine.prototype.predict = function (text) {
    var clean = this.preprocess(text), out = { clean: clean, tasks: {} }, self = this;
    Object.keys(this.tasks).forEach(function (key) { out.tasks[key] = self.predictTask(clean, key); });
    return out;
  };

  /* Sensor untuk tampilan: huruf pertama dipertahankan, vokal diganti * */
  Engine.prototype.maskWord = function (w) {
    if (w.length <= 2) return w;
    return w[0] + w.slice(1).replace(/[aiueo]/g, '*');
  };
  Engine.prototype.maskPhrase = function (p) {
    var self = this;
    return p.split(' ').map(function (w) { return self.mask.has(w) ? self.maskWord(w) : w; }).join(' ');
  };

  return Engine;
});
