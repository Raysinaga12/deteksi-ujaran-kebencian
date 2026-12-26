/* Efek tampilan dan bagian kode. Tidak mempengaruhi mesin prediksi. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Bayangan header saat halaman digulir */
  var bar = document.querySelector('.topbar');
  function onScroll() { if (bar) bar.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Muncul perlahan saat terlihat (hanya jika JS dan gerakan diizinkan) */
  if (!reduce && 'IntersectionObserver' in window) {
    root.classList.add('js');
    var targets = document.querySelectorAll('.s > h2, .s > .intro, .card, .steps li, .prep, .limit, .codebox, .strip, .cta');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    targets.forEach(function (t) { t.classList.add('rv'); io.observe(t); });
    setTimeout(function () { document.querySelectorAll('.rv:not(.in)').forEach(function (t) { t.classList.add('in'); }); }, 4000);
  }


  /* ===== Latar: gelembung pesan yang dipindai ===== */
  var cv = document.getElementById('bgc');
  var anim = true, raf = 0, last = 0, W = 0, H = 0, bubbles = [], ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function make(initial) {
    var d = rnd(0.45, 1), w = rnd(90, 210) * d + 40, h = rnd(54, 100) * d + 26, lines = [], n = 2 + Math.floor(Math.random() * 2);
    for (var i = 0; i < n; i++) lines.push(rnd(0.35, 0.9));
    return { x: rnd(-20, Math.max(40, W - w + 20)), y: initial ? rnd(-h, H) : H + rnd(20, H * 0.3) + h, w: w, h: h, d: d, lines: lines,
      vy: -rnd(8, 17) * d, ph: rnd(0, 6.28), wob: rnd(6, 16), tail: Math.random() < 0.5 ? 1 : -1, hl: 0 };
  }
  function size() {
    if (!ctx) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var count = W < 700 ? 9 : 17;
    bubbles = []; for (var i = 0; i < count; i++) bubbles.push(make(true));
  }
  function path(x, y, w, h, r, tail) {
    var tx = tail > 0 ? x + w * 0.2 : x + w * 0.8;
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    if (tail > 0) { ctx.lineTo(tx + 16, y + h); ctx.lineTo(tx - 6, y + h + 14); ctx.lineTo(tx - 6, y + h); }
    else { ctx.lineTo(tx + 6, y + h); ctx.lineTo(tx + 6, y + h + 14); ctx.lineTo(tx - 16, y + h); }
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r); ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r); ctx.closePath();
  }
  function draw(t, dt) {
    ctx.clearRect(0, 0, W, H);
    var beam = ((t * 62) % (W + 500)) - 250;
    var g = ctx.createLinearGradient(beam - 130, 0, beam + 130, 0);
    g.addColorStop(0, 'rgba(52,211,153,0)'); g.addColorStop(0.5, 'rgba(52,211,153,0.085)'); g.addColorStop(1, 'rgba(52,211,153,0)');
    ctx.fillStyle = g; ctx.fillRect(beam - 130, 0, 260, H);
    ctx.fillStyle = 'rgba(110,231,183,0.14)'; ctx.fillRect(beam - 0.5, 0, 1, H);
    for (var i = 0; i < bubbles.length; i++) {
      var b = bubbles[i];
      if (dt) { b.y += b.vy * dt; if (b.y + b.h + 24 < 0) { bubbles[i] = b = make(false); } }
      var x = b.x + Math.sin(t * 0.35 + b.ph) * b.wob, cx = x + b.w / 2, dd = Math.abs(cx - beam), f = dd < 120 ? 1 - dd / 120 : 0;
      b.hl += (f - b.hl) * Math.min(1, (dt || 1) * 6);
      var r = Math.min(14, b.h / 3), a = 0.13 + 0.16 * b.d + 0.40 * b.hl;
      path(x, b.y, b.w, b.h, r, b.tail);
      ctx.fillStyle = 'rgba(16,185,129,' + (0.04 + 0.09 * b.hl) + ')'; ctx.fill();
      ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(110,231,183,' + a + ')'; ctx.stroke();
      var pad = 10 + 8 * b.d, lh = 3 + 2.5 * b.d, gap = lh + 7 + 3 * b.d, iw = b.w - pad * 2, ly = b.y + pad + 2;
      ctx.fillStyle = 'rgba(167,243,208,' + (0.12 + 0.10 * b.d + 0.30 * b.hl) + ')';
      for (var k = 0; k < b.lines.length; k++) {
        var lw = iw * b.lines[k]; if (ly + lh > b.y + b.h - pad + 4) break;
        path2(x + pad, ly, lw, lh); ly += gap;
      }
      if (b.hl > 0.12) {
        ctx.globalAlpha = Math.min(1, b.hl * 1.3);
        ctx.beginPath(); ctx.arc(x + b.w - 6, b.y + 2, 10, 0, 6.2832); ctx.fillStyle = '#34D399'; ctx.fill();
        ctx.beginPath(); ctx.moveTo(x + b.w - 10.5, b.y + 2.5); ctx.lineTo(x + b.w - 7, b.y + 6); ctx.lineTo(x + b.w - 1.5, b.y - 1.5);
        ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#03150F'; ctx.stroke();
        ctx.globalAlpha = 1;
      }
    }
  }
  function path2(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x + h / 2, y); ctx.lineTo(x + w - h / 2, y); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -1.5708, 1.5708); ctx.lineTo(x + h / 2, y + h); ctx.arc(x + h / 2, y + h / 2, h / 2, 1.5708, 4.7124); ctx.closePath(); ctx.fill(); }
  function loop(ts) {
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts;
    draw(ts / 1000, dt);
    if (anim) raf = requestAnimationFrame(loop);
  }
  function setAnim(on, btn) {
    anim = on; root.classList.toggle('calm', !on);
    if (btn) { btn.setAttribute('aria-pressed', on ? 'true' : 'false'); btn.lastChild.textContent = on ? 'Animasi latar: nyala' : 'Animasi latar: mati'; }
    cancelAnimationFrame(raf); last = 0;
    if (ctx) { if (on) raf = requestAnimationFrame(loop); else draw(12, 0); }
  }
  if (ctx) {
    size();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { size(); if (!anim) draw(12, 0); }, 150); });
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'animtoggle';
    btn.innerHTML = '<i aria-hidden="true"></i><span></span>';
    document.body.appendChild(btn);
    var saved = null; try { saved = localStorage.getItem('anim-latar'); } catch (e) {}
    var start = saved === 'off' ? false : saved === 'on' ? true : !reduce;
    setAnim(start, btn);
    btn.addEventListener('click', function () {
      var next = !anim; setAnim(next, btn);
      try { localStorage.setItem('anim-latar', next ? 'on' : 'off'); } catch (e) {}
    });
  }

  /* ===== Potongan kode ===== */
  var SNIP = [
    { tab: 'Pembersihan teks', file: 'notebook.ipynb  (Python)', lang: 'py', code:
"def preprocess(text):\n" +
"    t = str(text)\n" +
"    t = re.sub(r'\\\\x[0-9a-fA-F]{2}', ' ', t)      # sisa kode byte pada teks\n" +
"    t = re.sub(r'\\\\[nrt]', ' ', t)                 # \\n \\r \\t yang tertulis literal\n" +
"    t = t.lower()\n" +
"    t = re.sub(r'http\\S+|www\\.\\S+', ' ', t)         # tautan\n" +
"    t = re.sub(r'\\b(rt|user|url)\\b', ' ', t)        # token anonim dataset\n" +
"    t = re.sub(r'@\\w+|#\\w+', ' ', t)                # mention dan hashtag\n" +
"    t = re.sub(r'\\d+', ' ', t)\n" +
"    t = re.sub(r'[^a-z\\s]', ' ', t)\n" +
"    t = re.sub(r'(.)\\1{2,}', r'\\1', t)              # \"banget\" tapi \"bangeeet\"\n" +
"    toks = ' '.join(KAMUS.get(w, w) for w in t.split()).split()   # bakukan bahasa gaul\n" +
"    toks = [w for w in toks if w not in STOPWORDS and len(w) > 1]\n" +
"    return ' '.join(toks)\n" },
    { tab: 'TF-IDF dan model', file: 'notebook.ipynb  (Python)', lang: 'py', code:
"def make_vectorizer():\n" +
"    return TfidfVectorizer(ngram_range=(1, 2), min_df=2, max_df=0.95, sublinear_tf=True)\n\n" +
"def make_models():\n" +
"    return {\n" +
"        'Naive Bayes':         MultinomialNB(alpha=0.5),\n" +
"        'Logistic Regression': LogisticRegression(max_iter=2000, C=2, class_weight='balanced', random_state=RANDOM_STATE),\n" +
"        'Linear SVM':          LinearSVC(C=0.5, class_weight='balanced', random_state=RANDOM_STATE),\n" +
"        'Random Forest':       RandomForestClassifier(n_estimators=150, class_weight='balanced', n_jobs=-1, random_state=RANDOM_STATE),\n" +
"    }\n\n" +
"# bagi data 80/20, seimbang menurut empat jenis tweet\n" +
"idx_train, idx_test = train_test_split(data.index, test_size=0.2, random_state=RANDOM_STATE, stratify=data['kategori'])\n" },
    { tab: 'Validasi dan tuning', file: 'notebook.ipynb  (Python)', lang: 'py', code:
"skf = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)\n\n" +
"# validasi silang 5-fold untuk tiap model dan tiap tugas\n" +
"for task, (ytr, _) in tasks.items():\n" +
"    for name, clf in make_models().items():\n" +
"        pipe = Pipeline([('tfidf', make_vectorizer()), ('clf', clf)])\n" +
"        sc = cross_val_score(pipe, X_train, ytr, cv=skf, scoring='f1_macro')\n\n" +
"# menyetel parameter C dan rentang n-gram\n" +
"param_grids = {\n" +
"    'Logistic Regression': {'tfidf__ngram_range': [(1, 1), (1, 2)], 'clf__C': [0.5, 1, 2, 5, 10]},\n" +
"    'Linear SVM':          {'tfidf__ngram_range': [(1, 1), (1, 2)], 'clf__C': [0.1, 0.3, 0.5, 1, 2]},\n" +
"}\n" +
"gs = GridSearchCV(base, grid, cv=skf, scoring='f1_macro', n_jobs=-1).fit(X_train, ytr)\n" },
    { tab: 'Prediksi di browser', file: 'assets/engine.js  (JavaScript)', lang: 'js', code:
"/* TF-IDF (sublinear tf, norma L2) sama seperti TfidfVectorizer di scikit-learn. */\n" +
"Engine.prototype.vectorize = function (clean, key) {\n" +
"  var task = this.tasks[key], t = task.t, index = task.index;\n" +
"  var toks = clean.toLowerCase().match(/[\\p{L}\\p{N}_]{2,}/gu) || [];\n" +
"  var counts = new Map();\n" +
"  for (var n = t.ngram[0]; n <= t.ngram[1]; n++) {\n" +
"    for (var i = 0; i + n <= toks.length; i++) {\n" +
"      var j = index.get(toks.slice(i, i + n).join(' '));\n" +
"      if (j !== undefined) counts.set(j, (counts.get(j) || 0) + 1);\n" +
"    }\n" +
"  }\n" +
"  /* ... hitung bobot tf * idf lalu normalkan ... */\n" +
"};\n\n" +
"/* Skor = bobot model dikali fitur, lalu diubah jadi peluang. */\n" +
"var pYa = t.type === 'svm' ? sigmoid(t.platt[0] * d + t.platt[1]) : sigmoid(d);\n" +
"var label = d > 0 ? 'Ya' : 'Tidak';\n" }
  ];

  var KW = {
    py: 'def return for in if else import from not and or None True False class lambda with as',
    js: 'var let const function return for if else new this true false null undefined typeof'
  };
  function esc(x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function highlight(code, lang) {
    var kw = {}; KW[lang].split(' ').forEach(function (k) { kw[k] = 1; });
    var re = lang === 'py'
      ? /(#[^\n]*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(?=\()|([A-Za-z_][A-Za-z0-9_]*)/g
      : /(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|('(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)(?=\()|([A-Za-z_][A-Za-z0-9_]*)/g;
    var out = '', last = 0, m;
    while ((m = re.exec(code))) {
      out += esc(code.slice(last, m.index)); last = re.lastIndex;
      var w = m[0];
      if (m[1]) out += '<span class="tk-c">' + esc(w) + '</span>';
      else if (m[2]) out += '<span class="tk-s">' + esc(w) + '</span>';
      else if (m[3]) out += '<span class="tk-n">' + esc(w) + '</span>';
      else if (m[4]) out += kw[w] ? '<span class="tk-k">' + w + '</span>' : '<span class="tk-f">' + w + '</span>';
      else out += kw[w] ? '<span class="tk-k">' + w + '</span>' : esc(w);
    }
    return out + esc(code.slice(last));
  }

  var box = document.getElementById('codebox');
  if (!box) return;
  var tabs = box.querySelector('.tabs'), pre = box.querySelector('code'), fname = box.querySelector('.fname'), copy = box.querySelector('.copy');
  var cur = 0, btns = [];
  function show(i) {
    cur = i; var s = SNIP[i];
    pre.innerHTML = highlight(s.code, s.lang); fname.textContent = s.file;
    btns.forEach(function (b, k) { b.setAttribute('aria-selected', k === i ? 'true' : 'false'); b.tabIndex = k === i ? 0 : -1; });
    copy.textContent = 'Salin kode';
  }
  SNIP.forEach(function (s, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.textContent = s.tab;
    b.addEventListener('click', function () { show(i); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        var n = (cur + (e.key === 'ArrowRight' ? 1 : SNIP.length - 1)) % SNIP.length; show(n); btns[n].focus();
      }
    });
    tabs.appendChild(b); btns.push(b);
  });
  copy.addEventListener('click', function () {
    var txt = SNIP[cur].code;
    function done() { copy.textContent = 'Tersalin'; setTimeout(function () { copy.textContent = 'Salin kode'; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () {});
    else { var ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) {} document.body.removeChild(ta); }
  });
  show(0);
})();
