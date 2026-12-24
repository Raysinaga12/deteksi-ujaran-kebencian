(function () {
  'use strict';
  var R = window.RESEARCH, M = window.MODEL;
  var engine = new window.TweetEngine(M);

  var CAT = {
    'Bersih': { color: '#9DB8AB', sub: 'Tidak ada tanda ujaran kebencian maupun bahasa kasar.' },
    'Kasar saja': { color: '#FBBF24', sub: 'Ada bahasa kasar, tetapi tidak terdeteksi sebagai ujaran kebencian.' },
    'Kebencian saja': { color: '#C4B5FD', sub: 'Terdeteksi ujaran kebencian tanpa kata kasar yang menonjol.' },
    'Kebencian dan kasar': { color: '#FB7185', sub: 'Terdeteksi ujaran kebencian dan bahasa kasar sekaligus.' }
  };
  var KAT_ORDER = ['Bersih', 'Kasar saja', 'Kebencian saja', 'Kebencian dan kasar'];

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function pct(x, d) { return (x * 100).toFixed(d == null ? 2 : d).replace('.', ',') + '%'; }
  function num(n) { return Number(n).toLocaleString('id-ID'); }
  function dot(color) { var i = el('i'); i.style.background = color; return i; }
  function maskText(t) {
    return String(t).replace(/[\p{L}]+/gu, function (w) {
      var lw = w.toLowerCase();
      return engine.mask.has(lw) ? engine.maskWord(lw) : w;
    });
  }

  /* ---------------------------------------------------------------- angka di teks */
  var S = R.summary, best = S.model_terbaik, D = R.detail;
  var after = S.jumlah_data;
  var bind = {
    jumlah: num(S.jumlah_data), data_uji: num(S.data_uji), n_kamus: num(R.n_kamus),
    u_acc_t: pct(best.ujaran.akurasi), k_acc_t: pct(best.kasar.akurasi),
    u_model: best.ujaran.model, k_model: best.kasar.model,
    u_err: pct(1 - best.ujaran.akurasi, 0).replace('%', ' dari 100'),
    k_err: pct(1 - best.kasar.akurasi, 0).replace('%', ' dari 100')
  };
  document.querySelectorAll('[data-b]').forEach(function (n) { var k = n.getAttribute('data-b'); if (bind[k] != null) n.textContent = bind[k]; });

  function setBig(id, b) {
    var c = $(id).querySelector('.big').children;
    c[0].firstChild.nodeValue = pct(b.akurasi);
    c[1].firstChild.nodeValue = pct(b.f1_macro);
    c[2].firstChild.nodeValue = pct(b.presisi_macro);
    c[3].firstChild.nodeValue = pct(b.recall_macro);
    c[4].firstChild.nodeValue = pct(b.f1_kelas_ya);
  }
  setBig('card-u', best.ujaran); setBig('card-k', best.kasar);

  /* ---------------------------------------------------------------- bar helper */
  function barRow(box, name, color, value, max, valueText, withDot) {
    var r = el('div', 'erow'), nm = el('div', 'nm');
    if (withDot !== false) nm.appendChild(dot(color));
    nm.appendChild(el('span', null, name));
    var bar = el('div', 'bar'), b = el('b'); b.style.width = (value / max * 100).toFixed(1) + '%'; b.style.background = color;
    bar.appendChild(b); r.appendChild(nm); r.appendChild(bar); r.appendChild(el('div', 'pct', valueText));
    box.appendChild(r);
  }

  /* ---------------------------------------------------------------- data */
  (function () {
    var dk = S.distribusi_kategori, mx = Math.max.apply(null, KAT_ORDER.map(function (k) { return dk[k]; }));
    KAT_ORDER.forEach(function (k) { barRow($('d-kat'), k, CAT[k].color, dk[k], mx, num(dk[k])); });

    $('d-hs-sub').textContent = 'Dari ' + num(D.total) + ' tweet berlabel kebencian. Satu tweet boleh punya beberapa jenis.';
    var box = $('d-hs'), c = '#C4B5FD';
    function group(title, items) {
      box.appendChild(el('div', 'gh', title));
      var m = Math.max.apply(null, items.map(function (x) { return x[1]; }));
      items.forEach(function (x) { barRow(box, x[0], c, x[1], D.total, num(x[1]), false); });
    }
    group('Sasaran', [['Individu', D.individu], ['Kelompok', D.kelompok]]);
    group('Topik', [['Hinaan lain', D.lain], ['Agama', D.agama], ['Ras atau etnis', D.ras], ['Fisik', D.fisik], ['Gender', D.gender]]);
    group('Tingkat', [['Lemah', D.lemah], ['Sedang', D.sedang], ['Kuat', D.kuat]]);

    var lbox = $('d-len'), lm = Math.max.apply(null, KAT_ORDER.map(function (k) { return R.panjang[k].mean; }));
    KAT_ORDER.forEach(function (k) { barRow(lbox, k, CAT[k].color, R.panjang[k].mean, lm, String(R.panjang[k].mean).replace('.', ',') + ' kata'); });

    var cl = $('d-clean');
    function line(label, val, cls) { var d = el('div', cls); d.appendChild(el('span', null, label)); d.appendChild(el('b', null, val)); cl.appendChild(d); }
    var kosong = S.jumlah_data - 0; // diisi di bawah
    var dibersih = S.data_awal - S.dibuang_bertentangan - S.dibuang_duplikat;
    line('Tweet mentah', num(S.data_awal));
    line('Duplikat dengan label bertentangan', '− ' + num(S.dibuang_bertentangan), 'minus');
    line('Duplikat biasa', '− ' + num(S.dibuang_duplikat), 'minus');
    line('Kosong setelah dibersihkan', '− ' + num(dibersih - S.jumlah_data), 'minus');
    line('Tweet dipakai', num(S.jumlah_data), 'tot');
    line('Data latih (80%)', num(S.data_latih));
    line('Data uji (20%)', num(S.data_uji));
  })();

  /* ---------------------------------------------------------------- perbandingan model */
  function renderCompare(task, target, bestName) {
    var rows = R.models.filter(function (m) { return m.Tugas === task; }).sort(function (a, b) { return b['F1 (macro)'] - a['F1 (macro)']; });
    var box = $(target);
    rows.forEach(function (m) {
      var r = el('div', 'mrow' + (m.Model === bestName ? ' best' : ''));
      r.appendChild(el('span', null, m.Model));
      var bar = el('div', 'bar'), b = el('b'); b.style.width = (m['F1 (macro)'] * 100).toFixed(1) + '%'; bar.appendChild(b); r.appendChild(bar);
      r.appendChild(el('span', 'v', pct(m['F1 (macro)'], 1)));
      r.setAttribute('title', 'Akurasi ' + pct(m.Akurasi) + ' · F1 macro ' + pct(m['F1 (macro)']));
      box.appendChild(r);
    });
  }
  renderCompare('Ujaran kebencian', 'cmp-u', best.ujaran.model);
  renderCompare('Bahasa kasar', 'cmp-k', best.kasar.model);

  /* ---------------------------------------------------------------- matriks konfusi (jumlah) */
  function renderCM(key, target, hue) {
    var c = R.confusion[key], box = $(target), L = ['Tidak', 'Ya'];
    box.style.gridTemplateColumns = '88px 1fr 1fr';
    box.appendChild(el('div', 'h', ''));
    L.forEach(function (l) { box.appendChild(el('div', 'h', 'Tebakan ' + l)); });
    L.forEach(function (rl, i) {
      box.appendChild(el('div', 'r', 'Sebenarnya ' + rl));
      L.forEach(function (cl, j) {
        var v = c.norm[i][j], cell = el('div', null, num(c.counts[i][j]));
        cell.appendChild(el('small', null, pct(v, 0)));
        cell.style.background = 'rgba(' + hue + ',' + (0.06 + v * 0.94).toFixed(3) + ')';
        cell.style.color = v > 0.45 ? '#04120D' : '#E9F7EF';
        box.appendChild(cell);
      });
    });
  }
  renderCM('ujaran', 'cm-u', '196,181,253');
  renderCM('kasar', 'cm-k', '251,191,36');
  function errText(id, e, noun) {
    var f = $(id); f.textContent = '';
    f.appendChild(document.createTextNode('Dari ' + num(e.total) + ' tweet uji, ' + num(e.salah) + ' salah ditebak: '));
    f.appendChild(el('b', null, num(e.fn) + ' ' + noun + ' lolos'));
    f.appendChild(document.createTextNode(' dan '));
    f.appendChild(el('b', null, num(e.fp) + ' tweet biasa dituduh'));
    f.appendChild(document.createTextNode('.'));
  }
  errText('err-u', R.errors.ujaran, 'kebencian'); errText('err-k', R.errors.kasar, 'tweet kasar');

  /* ---------------------------------------------------------------- kata berpengaruh (disensor) */
  (function () {
    var box = $('words');
    function group(title, color, list) {
      var c = el('div', 'card'), h = el('h3'); h.appendChild(dot(color)); h.appendChild(document.createTextNode(title));
      var l = el('div', 'l'); list.forEach(function (w) { l.appendChild(el('span', 'tok', engine.maskPhrase(w))); });
      c.appendChild(h); c.appendChild(l); box.appendChild(c);
    }
    group('Ujaran kebencian: Ya', '#C4B5FD', R.top_words.ujaran.Ya);
    group('Ujaran kebencian: Tidak', '#9DB8AB', R.top_words.ujaran.Tidak);
    group('Bahasa kasar: Ya', '#FBBF24', R.top_words.kasar.Ya);
    group('Bahasa kasar: Tidak', '#9DB8AB', R.top_words.kasar.Tidak);
  })();

  /* ---------------------------------------------------------------- contoh praproses */
  (function () {
    var box = $('prep'), ex = R.prep_examples, use = [1, 3, 5, 6].filter(function (i) { return ex[i]; });
    use.forEach(function (i) {
      var p = ex[i], d = el('div', 'p'), a = el('div'), b = el('div');
      a.appendChild(el('small', null, 'Tweet asli')); a.appendChild(document.createTextNode(maskText(p.before)));
      b.appendChild(el('small', null, 'Setelah dibersihkan')); b.appendChild(el('code', null, maskText(p.after)));
      d.appendChild(a); d.appendChild(b); box.appendChild(d);
    });
  })();

  /* ---------------------------------------------------------------- demo */
  var ta = $('tweet'), oU = $('o-u'), oK = $('o-k'), why = $('why'), oCat = $('o-cat'), oSub = $('o-catsub');
  $('demo-note').textContent = 'Akurasi demo pada data uji: ujaran kebencian ' + pct(best.ujaran.akurasi) + ', bahasa kasar ' + pct(best.kasar.akurasi) +
    '. Teks yang kamu tulis tidak dikirim ke mana pun. Jika tweetmu berisi kata kasar, tampilan di bawah menyensornya.';

  function answerBlock(res, color, label) {
    var wrap = document.createDocumentFragment();
    var a = el('div', 'ans', res.label); a.style.color = res.label === 'Ya' ? color : '#8FB0A0';
    a.appendChild(el('small', null, 'Skor ' + pct(res.pYa, 0) + ': seberapa yakin model bahwa jawabannya Ya'));
    var m = el('div', 'meter'), mt = el('div', 'mt'), b = el('b'); b.style.width = (res.pYa * 100).toFixed(1) + '%'; b.style.background = color;
    mt.appendChild(b); mt.appendChild(el('i'));
    mt.setAttribute('role', 'img'); mt.setAttribute('aria-label', label + ': skor ' + pct(res.pYa, 0));
    var ml = el('div', 'ml'); ml.appendChild(el('span', null, 'Tidak')); ml.appendChild(el('span', null, 'batas 50%')); ml.appendChild(el('span', null, 'Ya'));
    m.appendChild(mt); m.appendChild(ml);
    wrap.appendChild(a); wrap.appendChild(m);
    return wrap;
  }

  function reset(msg) {
    oCat.textContent = '–'; oCat.style.color = ''; oSub.textContent = msg;
    oU.replaceChildren(el('p', 'empty', 'Hasil muncul di sini.')); oK.replaceChildren(el('p', 'empty', 'Hasil muncul di sini.'));
    why.hidden = true;
  }

  function render() {
    var text = ta.value.trim();
    if (!text) return reset('Tulis atau pilih tweet di atas.');
    var r = engine.predict(text);
    if (!r.clean) return reset('Belum ada kata yang dikenali model. Coba tulis tweet dengan kata-kata biasa.');
    var u = r.tasks.ujaran, k = r.tasks.kasar;
    var cat = u.label === 'Ya' ? (k.label === 'Ya' ? 'Kebencian dan kasar' : 'Kebencian saja') : (k.label === 'Ya' ? 'Kasar saja' : 'Bersih');
    oCat.textContent = cat; oCat.style.color = CAT[cat].color; oSub.textContent = CAT[cat].sub;
    oU.replaceChildren(answerBlock(u, '#C4B5FD', 'Ujaran kebencian'));
    oK.replaceChildren(answerBlock(k, '#FBBF24', 'Bahasa kasar'));

    var kw = [];
    u.top.concat(k.top).forEach(function (c) { if (kw.indexOf(c.term) < 0) kw.push(c.term); });
    var r1 = el('div', 'row'); r1.appendChild(el('b', null, 'Kata yang paling berpengaruh:'));
    if (kw.length) kw.slice(0, 8).forEach(function (w) { r1.appendChild(el('span', 'tok', engine.maskPhrase(w))); });
    else r1.appendChild(el('span', null, 'tidak ada yang menonjol'));
    var r2 = el('div', 'row'); r2.appendChild(el('b', null, 'Teks yang dibaca model:')); r2.appendChild(el('span', null, engine.maskPhrase(r.clean)));
    why.replaceChildren(r1, r2); why.hidden = false;
  }

  [
    'Terima kasih banyak infonya, sangat bermanfaat untuk kita semua',
    'Besok kita rapat jam sepuluh di kampus ya, jangan telat',
    'Kamu goblok banget sih, kerja gitu aja nggak becus',
    'Pemerintah ini isinya penipu semua, dasar pejabat dungu'
  ].forEach(function (t) {
    var c = el('button', 'chip', maskText(t).length > 52 ? maskText(t).slice(0, 50).trim() + '…' : maskText(t)); c.type = 'button';
    c.addEventListener('click', function () { ta.value = t; render(); });
    $('chips').appendChild(c);
  });
  ta.value = 'Besok kita rapat jam sepuluh di kampus ya, jangan telat';
  render();

  var timer = null;
  ta.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(render, 120); });
})();
