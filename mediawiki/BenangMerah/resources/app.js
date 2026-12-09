/* Benang Merah reader.
 * One file, no build step, no dependencies. The same file runs on the static
 * demo page and inside MediaWiki (loaded by the BenangMerah extension).
 *
 * BenangMerah.mount(element, {
 *   data,                    // output of core/build.py
 *   lang: 'en' | 'id',
 *   loadEdits(): Promise<edit[]>,
 *   saveEdits(edits, summary): Promise,   // wiki: saves a page revision
 *   entryUrl(entry): string | null,       // link to the entry on the wiki
 *   editor: string                        // name shown in the history
 * })
 */
(function (root) {
  'use strict';

  var LANGS = {
    ban: { en: 'Balinese', id: 'Bali' },
    bug: { en: 'Bugis', id: 'Bugis' },
    mak: { en: 'Makassarese', id: 'Makassar' },
    bjn: { en: 'Banjar', id: 'Banjar' },
    sas: { en: 'Sasak', id: 'Sasak' }
  };
  var WIKI_ORDER = ['bali', 'sulsel', 'kalsel', 'ntb'];
  var WIKI_SHORT = {
    bali: { en: 'Bali', id: 'Bali' },
    sulsel: { en: 'South Sulawesi', id: 'Sulawesi Selatan' },
    kalsel: { en: 'South Kalimantan', id: 'Kalimantan Selatan' },
    ntb: { en: 'West Nusa Tenggara', id: 'Nusa Tenggara Barat' }
  };

  var T = {
    en: {
      tabs: { threads: 'Common threads', lone: 'Lone voices', read: 'Reading order', brief: 'Check a brief', search: 'Search', history: 'History' },
      sample: 'Sample entries',
      entries: function (n) { return n + (n === 1 ? ' entry' : ' entries'); },
      inAll: 'Said in all four regions',
      inSome: 'Said in two or three regions',
      inOne: 'Said in one region',
      loomHelp: 'Each mark is one entry. Its colour is the language it was written in. Choose a row to read the entries.',
      unnamed: 'Not named yet',
      hint: 'Words that stand out',
      voices: 'One voice from each region',
      allEntries: 'All entries in this group',
      original: 'As written',
      writers: "Writer's own English version",
      writersShort: 'English',
      showOriginalOnly: 'Hide translation',
      near: 'Closest in other languages',
      check: 'Loose fit. Please check that this entry belongs here.',
      move: 'Move to',
      moveLone: 'Lone voices (no group)',
      rename: 'Rename group',
      save: 'Save name',
      cancel: 'Cancel',
      nameId: 'Name in Indonesian',
      nameEn: 'Name in English',
      namedBy: 'Groups proposed by the machine. Names written by people.',
      loneIntro: 'These entries fit no group. They are not less important. A summary would lose them, so they get their own page and come early in the reading order.',
      readIntro: function (k, n) { return 'Short on time? The first ' + k + ' entries below touch every group, every region and every language. All ' + n + ' are listed, none is ranked by quality.'; },
      markRead: 'Read',
      coverage: 'What you have read so far',
      groups: 'Groups', regions: 'Regions', languages: 'Languages', loneLabel: 'Lone voices',
      briefIntro: 'Paste a draft policy brief. See which groups of entries it speaks to, and which it leaves out. Matching looks for shared words only, in your browser, so treat it as a prompt to look and not as a verdict. Nothing is sent anywhere.',
      briefButton: 'Check the brief',
      briefSample: 'Load a sample brief',
      covered: 'Mentioned', maybe: 'Maybe. Please check', notCovered: 'Not found in the brief',
      briefMatch: 'Closest sentence in the brief',
      briefLeft: function (a, b) { return a + ' of ' + b + ' groups were not found in this brief.'; },
      briefAll: 'Every group is mentioned in this brief.',
      briefLone: 'Lone voices the brief does not mention',
      searchPh: 'Search in any language, for example: sungai, siri\', plastic ban',
      searchIntro: 'Search reads the original text and the writer\'s Indonesian and English versions together, so a word in one language finds entries written in another.',
      noResults: 'No entry matches. Try a different word.',
      matched: 'Matched in',
      fields: { text: 'original', text_id: 'Indonesian version', text_en: 'English version', title: 'title' },
      historyIntro: 'Every change a person makes is kept here. On the wiki each one is a page revision that anyone can see and undo.',
      historyEmpty: 'No changes yet. Rename a group or move an entry to see it logged here.',
      undo: 'Undo',
      renamed: function (a, b) { return 'renamed "' + a + '" to "' + b + '"'; },
      moved: function (a, b, c) { return 'moved "' + a + '" from "' + b + '" to "' + c + '"'; },
      open: 'Open on the wiki',
      terms: 'Words the writers kept',
      termsHelp: 'Writers left these words untranslated and explained them in their own words.',
      by: 'by',
      close: 'Close',
      shownIn: 'Translations shown in'
    },
    id: {
      tabs: { threads: 'Benang merah', lone: 'Suara tunggal', read: 'Urutan baca', brief: 'Periksa risalah', search: 'Cari', history: 'Riwayat' },
      sample: 'Entri contoh',
      entries: function (n) { return n + ' entri'; },
      inAll: 'Disuarakan di keempat wilayah',
      inSome: 'Disuarakan di dua atau tiga wilayah',
      inOne: 'Disuarakan di satu wilayah',
      loomHelp: 'Setiap tanda adalah satu entri. Warnanya menunjukkan bahasa yang dipakai penulis. Pilih satu baris untuk membaca entrinya.',
      unnamed: 'Belum diberi nama',
      hint: 'Kata yang menonjol',
      voices: 'Satu suara dari tiap wilayah',
      allEntries: 'Semua entri dalam kelompok ini',
      original: 'Seperti ditulis',
      writers: 'Versi bahasa Indonesia dari penulis',
      writersShort: 'Indonesia',
      showOriginalOnly: 'Sembunyikan terjemahan',
      near: 'Paling dekat dalam bahasa lain',
      check: 'Kurang pas. Mohon periksa apakah entri ini cocok di sini.',
      move: 'Pindahkan ke',
      moveLone: 'Suara tunggal (tanpa kelompok)',
      rename: 'Ganti nama kelompok',
      save: 'Simpan nama',
      cancel: 'Batal',
      nameId: 'Nama dalam bahasa Indonesia',
      nameEn: 'Nama dalam bahasa Inggris',
      namedBy: 'Kelompok diusulkan mesin. Nama ditulis manusia.',
      loneIntro: 'Entri berikut tidak cocok dengan kelompok mana pun. Bukan berarti kurang penting. Ringkasan akan menghilangkannya, maka entri ini punya halaman sendiri dan muncul lebih awal dalam urutan baca.',
      readIntro: function (k, n) { return 'Waktu terbatas? ' + k + ' entri pertama di bawah ini menyentuh semua kelompok, semua wilayah, dan semua bahasa. Seluruh ' + n + ' entri tetap tercantum, tidak ada yang diperingkat menurut mutu.'; },
      markRead: 'Sudah dibaca',
      coverage: 'Yang sudah Anda baca',
      groups: 'Kelompok', regions: 'Wilayah', languages: 'Bahasa', loneLabel: 'Suara tunggal',
      briefIntro: 'Tempel draf risalah kebijakan. Lihat kelompok entri mana yang sudah disinggung dan mana yang tertinggal. Pencocokan hanya mencari kata yang sama, di peramban Anda, jadi anggaplah sebagai ajakan memeriksa dan bukan putusan. Tidak ada yang dikirim ke mana pun.',
      briefButton: 'Periksa risalah',
      briefSample: 'Muat contoh risalah',
      covered: 'Disebut', maybe: 'Mungkin. Mohon periksa', notCovered: 'Tidak ditemukan di risalah',
      briefMatch: 'Kalimat terdekat dalam risalah',
      briefLeft: function (a, b) { return a + ' dari ' + b + ' kelompok belum ada di risalah ini.'; },
      briefAll: 'Semua kelompok sudah disebut dalam risalah ini.',
      briefLone: 'Suara tunggal yang belum disebut risalah',
      searchPh: 'Cari dalam bahasa apa pun, misalnya: sungai, siri\', larangan plastik',
      searchIntro: 'Pencarian membaca teks asli beserta versi Indonesia dan Inggris dari penulis, sehingga satu kata dalam satu bahasa menemukan entri yang ditulis dalam bahasa lain.',
      noResults: 'Tidak ada entri yang cocok. Coba kata lain.',
      matched: 'Cocok di',
      fields: { text: 'teks asli', text_id: 'versi Indonesia', text_en: 'versi Inggris', title: 'judul' },
      historyIntro: 'Setiap perubahan oleh manusia tercatat di sini. Di wiki, tiap perubahan adalah revisi halaman yang bisa dilihat dan dibatalkan siapa saja.',
      historyEmpty: 'Belum ada perubahan. Ganti nama kelompok atau pindahkan entri untuk melihat catatannya di sini.',
      undo: 'Batalkan',
      renamed: function (a, b) { return 'mengganti nama "' + a + '" menjadi "' + b + '"'; },
      moved: function (a, b, c) { return 'memindahkan "' + a + '" dari "' + b + '" ke "' + c + '"'; },
      open: 'Buka di wiki',
      terms: 'Kata yang dipertahankan penulis',
      termsHelp: 'Penulis membiarkan kata-kata ini tanpa terjemahan dan menjelaskannya dengan kata-kata sendiri.',
      by: 'oleh',
      close: 'Tutup',
      shownIn: 'Terjemahan ditampilkan dalam'
    }
  };

  var SAMPLE_BRIEF = {
    id: 'Risalah Kebijakan: Mengurangi Sampah\n\nPemuda mengusulkan agar setiap orang membawa wadah sendiri, seperti sokasi, tumbler, dan tas dari rumah, sebagai pengganti plastik sekali pakai.\n\nPemuda meminta sampah dipilah dari rumah dan bank sampah dibuka di sekolah dan tempat ibadah. Sampah organik dijadikan kompos.\n\nPemuda mendorong aturan adat seperti perarem dan awik-awik, dengan denda bagi yang membuang sampah sembarangan.\n\nPemuda mengajak guru mengajarkan pemilahan sampah kepada anak-anak dengan bahasa daerah.',
    en: 'Policy Brief: Reducing Waste\n\nYouth propose that everyone bring their own containers, such as a sokasi basket, a tumbler and a bag from home, in place of single-use plastic.\n\nYouth ask that waste be sorted at home and that waste banks open in schools and places of worship. Organic waste becomes compost.\n\nYouth support customary rules such as perarem and awik-awik, with fines for people who dump trash.\n\nYouth invite teachers to teach children waste sorting in the local language.'
  };

  /* ---------- small helpers ---------- */
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v == null || v === false) return;
      if (k === 'class') el.className = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  }
  function append(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(function (x) { append(el, x); });
    else el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function norm(s) {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'");
  }
  function tokens(s) { return norm(s).match(/[a-z0-9']{2,}/g) || []; }
  function grams(s) {
    var out = [], words = tokens(s);
    words.forEach(function (w) {
      out.push('w:' + w);
      var p = ' ' + w + ' ';
      for (var n = 3; n <= 4; n++) for (var i = 0; i + n <= p.length; i++) out.push(p.substr(i, n));
    });
    return out;
  }
  /* TF-IDF vectors over character and word n-grams. Small, exact, runs anywhere. */
  function Tfidf(docs) {
    var df = {}, n = docs.length, self = this;
    this.raw = docs.map(function (d) {
      var tf = {};
      grams(d).forEach(function (g) { tf[g] = (tf[g] || 0) + 1; });
      Object.keys(tf).forEach(function (g) { df[g] = (df[g] || 0) + 1; });
      return tf;
    });
    this.idf = function (g) { return Math.log((1 + n) / (1 + (df[g] || 0))) + 1; };
    this.vec = function (tf) {
      var v = {}, len = 0;
      Object.keys(tf).forEach(function (g) { var x = (1 + Math.log(tf[g])) * self.idf(g); v[g] = x; len += x * x; });
      len = Math.sqrt(len) || 1;
      Object.keys(v).forEach(function (g) { v[g] /= len; });
      return v;
    };
    this.vecs = this.raw.map(this.vec);
    this.query = function (text) {
      var tf = {};
      grams(text).forEach(function (g) { tf[g] = (tf[g] || 0) + 1; });
      return self.vec(tf);
    };
  }
  function dot(a, b) {
    var s = 0, ka = Object.keys(a);
    for (var i = 0; i < ka.length; i++) { var y = b[ka[i]]; if (y) s += a[ka[i]] * y; }
    return s;
  }

  /* ---------- the app ---------- */
  function mount(el, opt) {
    var data = opt.data;
    var st = {
      lang: opt.lang || 'en', tab: 'threads', open: null, edits: [], read: {},
      query: '', brief: '', briefResult: null, showTr: true
    };
    var byId = {};
    data.entries.forEach(function (e) { byId[e.id] = e; });
    var searchIndex = null;

    function t() { return T[st.lang]; }
    function trField() { return st.lang === 'id' ? 'text_id' : 'text_en'; }

    /* base data + human edits = what is shown */
    function view() {
      var themes = data.themes.map(function (th) {
        return { id: th.id, name: th.name, hint: th.hint_words, entries: th.entries.slice(), check: th.check, base: th };
      });
      var tmap = {}; themes.forEach(function (x) { tmap[x.id] = x; });
      var lone = data.lone.slice();
      st.edits.forEach(function (ed) {
        if (ed.type === 'rename' && tmap[ed.theme]) tmap[ed.theme].name = ed.name;
        if (ed.type === 'move') {
          themes.forEach(function (x) { x.entries = x.entries.filter(function (i) { return i !== ed.entry; }); });
          lone = lone.filter(function (i) { return i !== ed.entry; });
          if (ed.to && tmap[ed.to]) tmap[ed.to].entries.push(ed.entry); else lone.push(ed.entry);
        }
      });
      var themeOf = {};
      themes.forEach(function (x) {
        x.wikis = {};
        x.entries.forEach(function (i) { themeOf[i] = x; (x.wikis[byId[i].wiki] = x.wikis[byId[i].wiki] || []).push(i); });
        x.spread = Object.keys(x.wikis).length;
      });
      themes = themes.filter(function (x) { return x.entries.length; });
      themes.sort(function (a, b) { return b.spread - a.spread || b.entries.length - a.entries.length; });
      return { themes: themes, lone: lone, themeOf: themeOf, tmap: tmap };
    }
    function themeName(th) {
      if (!th) return t().tabs.lone;
      if (th.name && (th.name[st.lang] || th.name.id || th.name.en)) return th.name[st.lang] || th.name.id || th.name.en;
      return t().unnamed + ': ' + th.hint.slice(0, 3).join(', ');
    }

    function pushEdit(ed, summary) {
      ed.when = new Date().toISOString();
      ed.who = opt.editor || 'you';
      st.edits.push(ed);
      opt.saveEdits(st.edits, summary);
      render();
    }

    /* ----- pieces ----- */
    function langChip(code) {
      return h('span', { class: 'bm-chip bm-l-' + code }, h('i', {}), LANGS[code][st.lang]);
    }
    function stitches(ids) {
      return h('span', { class: 'bm-stitches' }, ids.map(function (i) {
        return h('i', { class: 'bm-l-' + byId[i].lang, title: byId[i].title });
      }));
    }

    function entryCard(e, v, o) {
      o = o || {};
      var th = v.themeOf[e.id];
      var url = opt.entryUrl && opt.entryUrl(e);
      var flag = th && th.check.indexOf(e.id) >= 0;
      var select = h('select', {
        'aria-label': t().move,
        onchange: function (ev) {
          var to = ev.target.value || null;
          pushEdit({ type: 'move', entry: e.id, from: th ? th.id : null, to: to },
            'Move "' + e.title + '" to ' + (to ? themeName(v.tmap[to]) : 'lone voices'));
        }
      }, [h('option', { value: '', selected: !th }, t().moveLone)].concat(v.themes.map(function (x) {
        return h('option', { value: x.id, selected: th && th.id === x.id }, themeName(x));
      })));
      return h('article', { class: 'bm-entry', id: 'bm-e-' + e.id },
        h('header', {},
          langChip(e.lang),
          h('span', { class: 'bm-where' }, WIKI_SHORT[e.wiki][st.lang]),
          o.showTheme ? h('button', { class: 'bm-link bm-themelink', onclick: function () { if (th) { st.tab = 'threads'; st.open = th.id; render(); } else { st.tab = 'lone'; render(); } } }, themeName(th)) : null
        ),
        h('h4', {}, e.title),
        h('p', { class: 'bm-original', lang: e.lang }, o.mark ? o.mark(e.text, 'text') : e.text),
        st.showTr ? h('p', { class: 'bm-tr' }, o.mark ? o.mark(e[trField()], trField()) : e[trField()]) : null,
        flag ? h('p', { class: 'bm-flag' }, t().check) : null,
        o.extra || null,
        h('footer', {},
          h('span', { class: 'bm-user' }, t().by + ' ' + e.user),
          url ? h('a', { href: url }, t().open) : null,
          o.near !== false && e.near_other_languages.length ? h('span', { class: 'bm-near' }, t().near + ': ',
            e.near_other_languages.map(function (nb, k) {
              var x = byId[nb.id];
              return [k ? ', ' : '', h('button', { class: 'bm-link', onclick: function () { jump(x.id); } }, x.title + ' (' + LANGS[x.lang][st.lang] + ')')];
            })) : null,
          h('label', { class: 'bm-move' }, t().move + ' ', select)
        )
      );
    }
    function jump(id) {
      var v = view(), th = v.themeOf[id];
      if (th) { st.tab = 'threads'; st.open = th.id; } else st.tab = 'lone';
      render();
      var node = el.querySelector('#bm-e-' + id);
      if (node) { node.scrollIntoView({ block: 'center' }); node.classList.add('bm-hit'); }
    }

    function trToggle() {
      return h('label', { class: 'bm-toggle' },
        h('input', { type: 'checkbox', checked: st.showTr, onchange: function (e) { st.showTr = e.target.checked; render(); } }),
        ' ' + t().writers);
    }

    /* ----- Common threads (the loom) ----- */
    function threadsView(v) {
      var wrap = h('div', { class: 'bm-loom' });
      wrap.appendChild(h('p', { class: 'bm-help' }, t().loomHelp));
      var legend = h('div', { class: 'bm-legend' }, Object.keys(LANGS).map(langChip));
      wrap.appendChild(legend);
      var head = h('div', { class: 'bm-row bm-head', 'aria-hidden': 'true' }, h('span', {}),
        WIKI_ORDER.map(function (w) { return h('span', { class: 'bm-col' }, WIKI_SHORT[w][st.lang]); }));
      wrap.appendChild(head);
      var bands = [[4, t().inAll], [2, t().inSome], [1, t().inOne]];
      bands.forEach(function (b) {
        var rows = v.themes.filter(function (x) { return b[0] === 4 ? x.spread === 4 : b[0] === 2 ? (x.spread === 2 || x.spread === 3) : x.spread === 1; });
        if (!rows.length) return;
        wrap.appendChild(h('h3', { class: 'bm-band' }, b[1]));
        rows.forEach(function (x) {
          var open = st.open === x.id;
          var row = h('button', {
            class: 'bm-row bm-theme' + (x.spread === 4 ? ' bm-shared' : '') + (open ? ' bm-open' : ''),
            'aria-expanded': open ? 'true' : 'false',
            onclick: function () { st.open = open ? null : x.id; render(); }
          },
            h('span', { class: 'bm-name' }, themeName(x), h('small', {}, t().entries(x.entries.length))),
            WIKI_ORDER.map(function (w) { return h('span', { class: 'bm-col' }, stitches(x.wikis[w] || [])); })
          );
          wrap.appendChild(row);
          if (open) wrap.appendChild(themeDetail(x, v));
        });
      });
      wrap.appendChild(h('p', { class: 'bm-note' }, t().namedBy));
      if (data.kept_terms && data.kept_terms.length) wrap.appendChild(termsBlock());
      return wrap;
    }

    function themeDetail(x, v) {
      var box = h('section', { class: 'bm-detail' });
      var renaming = st.renaming === x.id;
      if (renaming) {
        var cur = x.name || { id: '', en: '' };
        var inId = h('input', { type: 'text', value: cur.id || '', id: 'bm-n-id' });
        var inEn = h('input', { type: 'text', value: cur.en || '', id: 'bm-n-en' });
        box.appendChild(h('form', {
          class: 'bm-rename', onsubmit: function (ev) {
            ev.preventDefault();
            var name = { id: inId.value.trim(), en: inEn.value.trim() };
            if (!name.id && !name.en) return;
            st.renaming = null;
            pushEdit({ type: 'rename', theme: x.id, old: x.name, name: name }, 'Rename group to "' + (name.id || name.en) + '"');
          }
        },
          h('label', { for: 'bm-n-id' }, t().nameId), inId,
          h('label', { for: 'bm-n-en' }, t().nameEn), inEn,
          h('div', {}, h('button', { class: 'bm-btn', type: 'submit' }, t().save),
            h('button', { class: 'bm-btn bm-quiet', type: 'button', onclick: function () { st.renaming = null; render(); } }, t().cancel))));
      }
      box.appendChild(h('div', { class: 'bm-detail-top' },
        h('p', { class: 'bm-hint' }, t().hint + ': ', h('em', {}, x.hint.join(', '))),
        h('div', {}, trToggle(),
          renaming ? null : h('button', { class: 'bm-btn bm-quiet', onclick: function () { st.renaming = x.id; render(); } }, t().rename))));
      var voiceIds = [];
      WIKI_ORDER.forEach(function (w) { if (x.wikis[w]) voiceIds.push(x.wikis[w][0]); });
      box.appendChild(h('h4', { class: 'bm-sub' }, t().voices));
      box.appendChild(h('div', { class: 'bm-cards' }, voiceIds.map(function (i) { return entryCard(byId[i], v); })));
      var rest = x.entries.filter(function (i) { return voiceIds.indexOf(i) < 0; });
      if (rest.length) {
        box.appendChild(h('h4', { class: 'bm-sub' }, t().allEntries + ' (' + x.entries.length + ')'));
        box.appendChild(h('div', { class: 'bm-cards' }, rest.map(function (i) { return entryCard(byId[i], v); })));
      }
      return box;
    }

    function termsBlock() {
      return h('section', { class: 'bm-terms' },
        h('h3', {}, t().terms), h('p', { class: 'bm-help' }, t().termsHelp),
        h('dl', {}, data.kept_terms.map(function (k) {
          var gloss = st.lang === 'en' && k.gloss_en ? k.gloss_en : k.gloss_id;
          return [h('dt', { lang: k.lang }, h('button', { class: 'bm-link', onclick: function () { jump(k.entries[0]); } }, k.term), ' ', langChip(k.lang)),
            h('dd', {}, gloss)];
        })));
    }

    /* ----- Lone voices ----- */
    function loneView(v) {
      return h('div', {}, h('p', { class: 'bm-help bm-wide' }, t().loneIntro), trToggle(),
        h('div', { class: 'bm-cards' }, v.lone.map(function (i) { return entryCard(byId[i], v); })));
    }

    /* ----- Reading order: cover every group, region and language early ----- */
    function readingOrder(v) {
      var left = data.entries.map(function (e) { return e.id; });
      var need = {};
      function keys(id) {
        var e = byId[id], th = v.themeOf[id];
        return ['t:' + (th ? th.id : 'lone:' + id), 'w:' + e.wiki, 'l:' + e.lang, th ? 'tw:' + th.id + e.wiki : 'x'];
      }
      left.forEach(function (id) { keys(id).forEach(function (k) { need[k] = true; }); });
      var order = [], firstPass = 0, weight = { t: 3, w: 1, l: 1 };
      while (left.length) {
        var best = 0, bi = 0;
        left.forEach(function (id, i) {
          var s = 0;
          keys(id).forEach(function (k) { if (need[k]) s += weight[k.split(':')[0]] || 0.5; });
          if (s > best) { best = s; bi = i; }
        });
        var pick = left.splice(bi, 1)[0];
        keys(pick).forEach(function (k) { delete need[k]; });
        order.push(pick);
        if (!firstPass && !Object.keys(need).some(function (k) { return k[0] === 't' && k[1] === ':' || k[0] === 'w' || k[0] === 'l'; })) firstPass = order.length;
      }
      return { order: order, firstPass: firstPass || order.length };
    }
    function readView(v) {
      var ro = readingOrder(v);
      var readIds = ro.order.filter(function (i) { return st.read[i]; });
      function meter(label, have, total) {
        return h('div', { class: 'bm-meter' }, h('span', {}, label), h('b', {}, have + ' / ' + total),
          h('span', { class: 'bm-bar' }, h('i', { style: 'width:' + (total ? 100 * have / total : 0) + '%' })));
      }
      function uniq(f) { var s = {}; readIds.forEach(function (i) { var k = f(i); if (k) s[k] = 1; }); return Object.keys(s).length; }
      var wrap = h('div', {},
        h('p', { class: 'bm-help bm-wide' }, t().readIntro(ro.firstPass, ro.order.length)),
        h('section', { class: 'bm-meters', 'aria-label': t().coverage },
          meter(t().groups, uniq(function (i) { return v.themeOf[i] && v.themeOf[i].id; }), v.themes.length),
          meter(t().loneLabel, readIds.filter(function (i) { return !v.themeOf[i]; }).length, v.lone.length),
          meter(t().regions, uniq(function (i) { return byId[i].wiki; }), WIKI_ORDER.length),
          meter(t().languages, uniq(function (i) { return byId[i].lang; }), Object.keys(LANGS).length)),
        trToggle());
      var list = h('ol', { class: 'bm-reading' });
      ro.order.forEach(function (id, n) {
        var e = byId[id];
        var cb = h('label', { class: 'bm-readbox' }, h('input', {
          type: 'checkbox', checked: !!st.read[id],
          onchange: function (ev) { st.read[id] = ev.target.checked; render(); }
        }), ' ' + t().markRead);
        list.appendChild(h('li', { class: (st.read[id] ? 'bm-done ' : '') + (n === ro.firstPass - 1 ? 'bm-cut' : '') },
          entryCard(e, v, { showTheme: true, near: false, extra: cb })));
      });
      wrap.appendChild(list);
      return wrap;
    }

    /* ----- Check a brief ----- */
    function checkBrief(v) {
      var sentences = st.brief.split(/(?<=[.!?])\s+|\n+/).map(function (s) { return s.trim(); }).filter(function (s) { return tokens(s).length >= 4; });
      var docs = data.entries.map(function (e) { return e.text_id + ' ' + e.text_en + ' ' + e.text; });
      var idx = new Tfidf(docs.concat(sentences));
      var pos = {}; data.entries.forEach(function (e, i) { pos[e.id] = i; });
      var sv = sentences.map(function (s) { return idx.query(s); });
      function score(ids) {
        var best = { s: 0, sentence: null };
        sv.forEach(function (q, k) {
          var sims = ids.map(function (i) { return dot(q, idx.vecs[pos[i]]); }).sort(function (a, b) { return b - a; });
          var top = sims.slice(0, Math.min(3, sims.length));
          var s = top.reduce(function (a, b) { return a + b; }, 0) / top.length;
          if (s > best.s) best = { s: s, sentence: sentences[k] };
        });
        return best;
      }
      // Word matching is rough, so there are three answers, and the middle one asks a person to look.
      var YES = 0.15, MAYBE = 0.095;
      function grade(x) { return x >= YES ? 'ok' : x >= MAYBE ? 'maybe' : 'miss'; }
      st.briefResult = {
        themes: v.themes.map(function (x) { var r = score(x.entries); return { theme: x, s: r.s, sentence: r.sentence, g: grade(r.s) }; }),
        lone: v.lone.map(function (i) { var r = score([i]); return { id: i, s: r.s, g: grade(r.s / 1.3) }; })
      };
    }
    function briefView(v) {
      var ta = h('textarea', { rows: 9, 'aria-label': t().tabs.brief, oninput: function (e) { st.brief = e.target.value; } });
      ta.value = st.brief;
      var wrap = h('div', {}, h('p', { class: 'bm-help bm-wide' }, t().briefIntro), ta,
        h('div', { class: 'bm-actions' },
          h('button', { class: 'bm-btn', onclick: function () { if (st.brief.trim()) { checkBrief(v); render(); } } }, t().briefButton),
          h('button', { class: 'bm-btn bm-quiet', onclick: function () { st.brief = SAMPLE_BRIEF[st.lang]; checkBrief(v); render(); } }, t().briefSample)));
      var r = st.briefResult;
      if (r) {
        var missing = r.themes.filter(function (x) { return x.g === 'miss'; });
        wrap.appendChild(h('p', { class: 'bm-verdict' + (missing.length ? ' bm-warn' : '') },
          missing.length ? t().briefLeft(missing.length, r.themes.length) : t().briefAll));
        var list = h('ul', { class: 'bm-brief' });
        var rank = { miss: 0, maybe: 1, ok: 2 }, word = { miss: t().notCovered, maybe: t().maybe, ok: t().covered };
        r.themes.slice().sort(function (a, b) { return rank[a.g] - rank[b.g] || b.theme.entries.length - a.theme.entries.length; }).forEach(function (x) {
          list.appendChild(h('li', { class: 'bm-' + x.g },
            h('b', {}, word[x.g]),
            h('button', { class: 'bm-link', onclick: function () { st.tab = 'threads'; st.open = x.theme.id; render(); } }, themeName(x.theme)),
            h('span', { class: 'bm-count' }, t().entries(x.theme.entries.length), ' ', stitches(x.theme.entries)),
            x.g !== 'miss' ? h('q', {}, t().briefMatch + ': ' + x.sentence) : null));
        });
        wrap.appendChild(list);
        var lm = r.lone.filter(function (x) { return x.g === 'miss'; });
        if (lm.length) {
          wrap.appendChild(h('h3', { class: 'bm-band' }, t().briefLone));
          wrap.appendChild(h('div', { class: 'bm-cards' }, lm.map(function (x) { return entryCard(byId[x.id], v, { near: false }); })));
        }
      }
      return wrap;
    }

    /* ----- Search ----- */
    function searchView(v) {
      if (!searchIndex) {
        searchIndex = {};
        ['text', 'text_id', 'text_en', 'title'].forEach(function (f) { searchIndex[f] = new Tfidf(data.entries.map(function (e) { return e[f]; })); });
      }
      var input = h('input', {
        type: 'search', class: 'bm-search', placeholder: t().searchPh, 'aria-label': t().tabs.search, value: st.query,
        oninput: function (e) { st.query = e.target.value; drawResults(); }
      });
      var results = h('div', {});
      function drawResults() {
        results.textContent = '';
        var q = st.query.trim();
        if (tokens(q).length === 0) return;
        var qt = tokens(q);
        var hits = data.entries.map(function (e, i) {
          var best = 0, field = null;
          Object.keys(searchIndex).forEach(function (f) {
            var s = dot(searchIndex[f].query(q), searchIndex[f].vecs[i]) * (f === 'title' ? 0.9 : 1);
            if (s > best) { best = s; field = f; }
          });
          return { e: e, s: best, field: field };
        }).sort(function (a, b) { return b.s - a.s; });
        var floor = Math.max(0.06, (hits[0] ? hits[0].s : 0) * 0.45);
        hits = hits.filter(function (x) { return x.s >= floor; }).slice(0, 12);
        if (!hits.length) { results.appendChild(h('p', { class: 'bm-help' }, t().noResults)); return; }
        function mark(text) {
          var parts = text.split(/([A-Za-zÀ-ÿ0-9'’]+)/), out = [];
          parts.forEach(function (p) {
            var n = norm(p);
            var hit = n.length > 2 && qt.some(function (w) { return w.length > 2 && (n === w || (w.length > 3 && n.indexOf(w) >= 0) || (n.length > 3 && w.indexOf(n) >= 0)); });
            out.push(hit ? h('mark', {}, p) : p);
          });
          return out;
        }
        results.appendChild(h('div', { class: 'bm-cards' }, hits.map(function (x) {
          return entryCard(x.e, v, { showTheme: true, near: false, mark: mark, extra: h('p', { class: 'bm-matched' }, t().matched + ' ' + t().fields[x.field]) });
        })));
      }
      var wrap = h('div', {}, h('p', { class: 'bm-help bm-wide' }, t().searchIntro), input, results);
      drawResults();
      setTimeout(function () { if (st.tab === 'search' && st.focusSearch) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); st.focusSearch = false; } }, 0);
      return wrap;
    }

    /* ----- History ----- */
    function historyView(v) {
      var wrap = h('div', {}, h('p', { class: 'bm-help bm-wide' }, t().historyIntro));
      if (!st.edits.length) { wrap.appendChild(h('p', { class: 'bm-empty' }, t().historyEmpty)); return wrap; }
      var nameOf = function (id) { return id && v.tmap[id] ? themeName(v.tmap[id]) : t().tabs.lone; };
      var list = h('ol', { class: 'bm-history', reversed: true });
      st.edits.slice().reverse().forEach(function (ed, k) {
        var idx = st.edits.length - 1 - k;
        var oldName = ed.old ? (ed.old[st.lang] || ed.old.id || ed.old.en) : t().unnamed;
        var text = ed.type === 'rename' ? t().renamed(oldName, ed.name[st.lang] || ed.name.id || ed.name.en)
          : t().moved(byId[ed.entry].title, nameOf(ed.from), nameOf(ed.to));
        list.appendChild(h('li', {}, h('time', {}, new Date(ed.when).toLocaleString(st.lang === 'id' ? 'id-ID' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' })),
          h('span', {}, h('b', {}, ed.who), ' ' + text),
          h('button', { class: 'bm-btn bm-quiet', onclick: function () { st.edits.splice(idx, 1); opt.saveEdits(st.edits, 'Undo a change'); render(); } }, t().undo)));
      });
      wrap.appendChild(list);
      return wrap;
    }

    /* ----- frame ----- */
    function render() {
      var v = view();
      var keepY = root.scrollY;
      el.textContent = '';
      el.className = 'bm';
      var counts = { threads: v.themes.length, lone: v.lone.length, history: st.edits.length || null };
      var tabs = h('div', { class: 'bm-tabs', role: 'tablist' }, Object.keys(t().tabs).map(function (k) {
        return h('button', {
          role: 'tab', 'aria-selected': st.tab === k ? 'true' : 'false', class: st.tab === k ? 'bm-on' : '',
          onclick: function () { st.tab = k; if (k === 'search') st.focusSearch = true; render(); }
        }, t().tabs[k], counts[k] != null ? h('sup', {}, String(counts[k])) : null);
      }));
      el.appendChild(tabs);
      var body = { threads: threadsView, lone: loneView, read: readView, brief: briefView, search: searchView, history: historyView }[st.tab](v);
      el.appendChild(h('div', { class: 'bm-body', role: 'tabpanel' }, body));
      root.scrollTo(0, keepY);
    }

    (opt.loadEdits ? opt.loadEdits() : Promise.resolve([])).then(function (ed) { st.edits = ed || []; render(); }, function () { render(); });
    render();
    return {
      setLang: function (l) { st.lang = l; if (st.briefResult && st.brief === SAMPLE_BRIEF[l === 'id' ? 'en' : 'id']) { st.brief = SAMPLE_BRIEF[l]; } render(); },
      go: function (tab, open) { st.tab = tab; st.open = open || null; render(); },
      state: st
    };
  }

  root.BenangMerah = { mount: mount, LANGS: LANGS, WIKI_SHORT: WIKI_SHORT };
})(typeof window !== 'undefined' ? window : this);
