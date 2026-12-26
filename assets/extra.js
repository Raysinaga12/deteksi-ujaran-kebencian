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
