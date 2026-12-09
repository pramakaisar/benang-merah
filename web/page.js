/* Demo page only: loads the sample data, mounts the reader, handles the language switch.
 * Changes you make are kept in this browser (on the wiki they are page revisions). */
(function () {
  'use strict';
  var ID = {
    nav_reader: 'Pembaca', nav_measured: 'Yang kami ukur', nav_trained: 'Yang kami latih', nav_wiki: 'Di dalam wiki', nav_next: 'Setahun ke depan',
    go_reader: 'Buka pembaca', go_code: 'Baca kodenya',
    chart_b: 'Peta laut Nusantara, ditulis dalam bahasa Bugis sekitar tahun 1820.',
    chart_s: 'Pelaut Bugis memetakan pulau-pulau ini dalam bahasa mereka sendiri dua ratus tahun lalu. Dalam uji kami, sebuah model AI yang banyak dipakai hanya berhasil mencocokkan kalimat Bugis dengan padanan Indonesianya satu dari tiga kali.',
    chart_c: 'Perpustakaan Universitas Utrecht. Domain publik.',
    night_h: 'Satu wikithon di Bali bisa menghasilkan 850 entri. Juri membaca semuanya.',
    night_p1: 'Setiap tanda di sini adalah satu entri. Di balik tiap entri ada seorang anak muda yang duduk dan menulis, dalam bahasa ibunya, apa yang perlu berubah di tempat tinggalnya.',
    night_p2: 'Juri membacanya, sering di luar jam kerja. Lalu risalah kebijakan untuk pemerintah disusun dari entri pemenang.',
    night_p3: 'Benang Merah juga untuk semua entri lainnya: apa yang dikatakan semuanya bersama-sama, dengan kata-kata aslinya.',
    voices_h: 'Dengarkan dulu',
    voices_p: 'Lima entri dari kumpulan contoh, satu untuk tiap bahasa, masing-masing dengan terjemahan penulisnya sendiri. Beberapa kata dibiarkan apa adanya, karena penulisnya memilih untuk tidak menerjemahkannya.',
    pin_kalsel: 'Kalimantan Selatan', pin_sulsel: 'Sulawesi Selatan', pin_bali: 'Bali', pin_ntb: 'Nusa Tenggara Barat',
    langs_h: 'Bahasa-bahasa ini sudah ditulis selama berabad-abad',
    langs_p: 'Bahasa Bali di atas daun lontar. Bahasa Bugis dalam buku harian seorang raja. Bahasa Makassar dengan aksaranya sendiri. Perajin Banjar dan Sasak menuangkan polanya ke dalam kain. Hari ini anak muda menulis bahasa yang sama di wiki, tentang sampah, banjir, dan sekolah. Sebagian besar model AI tidak pernah diajari membacanya.',
    cap_ban_b: 'Bali', cap_ban: 'Naskah lontar dari Desa Sawan, Bali. Foto oleh Eka343, CC BY-SA 4.0, dipotong.',
    cap_bug_b: 'Bugis', cap_bug: 'Buku harian Sultan Ahmad as-Salih dari Bone, catatan Januari dan Februari 1789, beraksara Lontara. British Library. Domain publik.',
    cap_mak_b: 'Makassar', cap_mak: 'Hikayat Amir Hamzah beraksara Makassar, akhir abad ke-18 atau awal abad ke-19. British Library. Domain publik.',
    cap_bjn_b: 'Banjar', cap_bjn: 'Kain sasirangan dari Kalimantan Selatan. Foto oleh Ezagren, CC BY-SA 4.0, dipotong.',
    cap_sas_b: 'Sasak', cap_sas: 'Tenun dari Lombok. Foto oleh Rollan Budi, CC BY-SA 2.0, dipotong.',
    motto: 'Berbeda-beda tetapi tetap satu. Semboyan Indonesia ini ditulis dalam bahasa Jawa Kuno pada abad ke-14. Negeri ini punya lebih dari 700 bahasa daerah. Semuanya tidak perlu menjadi satu bahasa agar bisa didengar bersama.',
    n_h: 'Untuk apa satu tahun fellowship',
    n1_b: 'Mendengarkan', n1: 'Duduk bersama penulis, staf, dan juri di tiap wiki. Membawa enam pertanyaan di atas kepada mereka sebelum menulis kode lagi. Jawaban mereka yang menentukan apa yang dibuat.',
    n2_b: 'Mengukur bersama penutur', n2: 'Belum ada yang menguji seberapa baik mesin membaca bahasa Makassar atau Sasak. Menyusun kumpulan uji kecil bersama penutur asli, dengan izin mereka, lalu menerbitkannya agar bisa dipakai orang lain.',
    n3_b: 'Melatih dengan izin', n3: 'Setiap entri sudah berisi sepasang teks: teks bahasa daerah dan versi Indonesia dari penulisnya. Jika penulis setuju, pasangan itu bisa mengajari model terbuka yang kecil untuk membaca bahasa mereka dengan lebih baik.',
    n4_b: 'Menyerahkan', n4: 'Memasang ekstensi di wiki, menulis panduannya dalam bahasa Indonesia, dan membiarkannya berjalan di hosting BASAibu sendiri, dirawat oleh tim mereka sendiri.',
    f4: '<b>Gambar.</b> Peta Bugis Nusantara, sekitar 1820: Perpustakaan Universitas Utrecht, domain publik. Lontar dari Sawan: Eka343, CC BY-SA 4.0. Buku harian Sultan Bone dan Hikayat Amir Hamzah: British Library, domain publik. Sasirangan: Ezagren, CC BY-SA 4.0. Tenun Sasak: Rollan Budi, CC BY-SA 2.0. Semua lewat Wikimedia Commons, dipotong. Bentuk peta: Natural Earth, domain publik.',
    h1: 'Anak muda Indonesia menulis usulan kebijakan dalam bahasa ibu mereka. Siapa yang membaca semuanya?',
    lede: 'Menarik benang merah berarti menemukan hal yang menghubungkan banyak hal. Benang Merah melakukannya untuk entri wikithon. Entri berbahasa Bali, Bugis, Makassar, Banjar, dan Sasak disandingkan, gagasan yang muncul di semua wilayah diperlihatkan, dan gagasan yang hanya muncul sekali tetap dijaga. Manusia yang memberi nama kelompok dan manusia yang menilai.',
    fact1: 'Satu wikithon di Bali menghasilkan 300 sampai 850 entri. Juri membaca semuanya, sering di luar jam kerja. Risalah kebijakan untuk pemerintah lalu disusun dari entri pemenang.',
    fact2: 'Pembaca ini juga untuk entri lainnya: apa yang dikatakan semuanya bersama-sama, dengan kata-kata aslinya.',
    reader_h: 'Satu pertanyaan, diajukan di empat wiki',
    sample_h: 'Ini entri contoh',
    sample_p: 'Ke-65 entri ditulis untuk demo ini, berdasarkan pertanyaan yang pernah diajukan BASAibu Wiki secara terbuka. Ini bukan kiriman asli. Kata-kata bahasa Bali, Bugis, Makassar, dan Banjar sudah dicocokkan dengan tulisan penutur asli; bahasa Sasak belum bisa, dan semuanya masih perlu diperiksa penutur asli. Wiki yang asli meminta robot tidak masuk, jadi tidak ada yang disalin dari sana. Entri asli milik penulisnya dan tetap di wiki sampai komunitas memutuskan lain.',
    m_h: 'Yang kami ukur sebelum memercayai mesin',
    m_p1: 'Ujinya: ambil satu kalimat dalam satu bahasa. Dari 400 kalimat dalam bahasa lain, bisakah metode ini memilih kalimat yang artinya sama? Kalimatnya dari NusaX, tempat penutur asli menerjemahkan 400 teks yang sama. Setiap angka adalah bagian kalimat yang dicocokkan dengan benar.',
    m_p2: 'Ada tiga hal yang menonjol. Bahasa Bugis jauh lebih sulit daripada Bali, Banjar, atau Jawa bagi semua metode. Sebuah model kecil yang banyak dipakai hanya berhasil mencocokkan kalimat Bugis dengan padanan Indonesianya sekitar satu dari tiga kali. Dan dalam uji ini, sekadar menghitung huruf yang sama hasilnya setara atau lebih baik daripada semua model neural, karena terjemahan ini memakai nama dan kata serapan yang sama. Entri sungguhan dengan topik yang sama jauh lebih sedikit berbagi kata, jadi tidak ada satu metode pun yang bisa dipercaya sendirian.',
    m_p3: 'Bahasa Makassar dan Sasak tidak ada dalam uji ini, dan tidak ada model penerjemah terbuka yang mencakup keduanya. Untuk dua bahasa itu, jawaban jujurnya adalah belum ada yang mengukur. Mengukurnya bersama penutur adalah bagian dari pekerjaan ini.',
    m_note: 'Diukur di CPU laptop dengan core/evaluate_languages.py. Set uji NusaX, 400 kalimat per bahasa. Uji ini lebih mudah daripada entri sungguhan, jadi bacalah angkanya sebagai keadaan terbaik.',
    how_h: 'Pembaca ini bersandar pada manusia di empat tempat',
    how1_b: 'Jembatannya adalah terjemahan penulis sendiri.',
    how1: 'Setiap entri wikithon sudah memuat versi bahasa Indonesia dan Inggris dari penulisnya. Mesin membandingkan versi itu lebih dulu, lalu teks aslinya. Pada kumpulan contoh, pemilahan dengan teks asli saja menempatkan 43 dari 62 entri dengan benar. Pemilahan dengan versi Indonesia dari penulis menempatkan 56. Tidak ada terjemahan mesin yang ditampilkan.',
    how2_b: 'Manusia yang memberi nama kelompok.',
    how2: 'Pada putaran pertama mesin hanya mengusulkan draf. Seseorang menggabungkannya dan menulis satu kalimat sederhana untuk tiap kelompok. Pada putaran kedua mesin memilah setiap entri berdasarkan kalimat itu. Dari 65 entri contoh, 57 jatuh di tempat yang dimaksud penulisnya, 3 ditahan sebagai suara tunggal, 3 salah tempat tetapi ditandai untuk diperiksa, dan 2 salah tempat tanpa tanda.',
    how3_b: 'Keraguan diperlihatkan, tidak disembunyikan.',
    how3: 'Kecocokan yang lemah ditandai untuk diperiksa manusia. Entri yang tidak dekat dengan apa pun tetap menjadi suara tunggal dan ditaruh di awal urutan baca.',
    how4_b: 'Perubahan oleh manusia selalu menang.',
    how4: 'Pindahkan entri atau ganti nama kelompok, dan perubahan itu tersimpan sebagai revisi wiki atas nama Anda. Mesin tidak akan memindahkannya kembali.',
    w_h: 'Berjalan di dalam MediaWiki',
    w_p1: 'Pembaca di atas memakai kode yang sama dengan ekstensi MediaWiki-nya. Ekstensi ini menambah satu halaman istimewa dan satu tag yang bisa ditaruh di halaman wikithon mana pun. Tidak perlu server pencarian, GPU, atau layanan AI dari luar, karena wiki BASAibu berjalan di hosting biasa.',
    w_p2: 'Kelompok dan perubahan disimpan di halaman wiki biasa. Artinya riwayat, perbandingan revisi, pembatalan, daftar pantauan, dan perlindungan halaman langsung berfungsi, dan aturan komunitas tentang siapa yang boleh menyunting juga berlaku di sini.',
    w_p3: 'Teks entri dibaca lewat API wiki itu sendiri oleh skrip yang dijalankan staf wiki. Tidak ada yang dikirim ke pihak ketiga.',
    w_cap: 'Special:BenangMerah di MediaWiki 1.43 lokal. Setiap perubahan kelompok adalah revisi halaman biasa.',
    q_h: 'Pertanyaan yang hanya bisa dijawab para penulis dan pembaca',
    q_p: 'Demo ini menunjukkan apa yang bisa dibuat. Apa yang sebaiknya dibuat adalah keputusan penulis wikithon, staf, dan juri. Berikut pertanyaan yang perlu dibahas bersama mereka.',
    q1: 'Apakah penulis boleh melihat kelompok tempat entrinya ditaruh sebelum juri, dan boleh berkata "bukan itu maksud saya"?',
    q2: 'Siapa yang boleh memberi atau mengganti nama kelompok: staf, juri, atau semua penulis yang masuk log?',
    q3: 'Bahasa Bali punya tingkatan bahasa. Apakah usulan dalam basa alus bermakna lain dari yang biasa, dan perlukah pembaca diberi tahu?',
    q4: 'Apakah jumlah suara publik ditampilkan di samping kelompok, atau itu akan mengubah kegiatan membaca menjadi adu populer?',
    q5: 'Antarwiki, bolehkah Bali melihat tulisan Sulawesi Selatan tentang isu yang sama saat wikithonnya sendiri masih berjalan?',
    q6: 'Jika suatu saat entri dipakai melatih model bahasa, siapa yang memberi izin, dan apa yang kembali kepada penulis?',
    f1: 'Dibuat oleh Prama Kaisar sebagai bukti kerja untuk Mozilla Foundation Fellowship 2027, menjawab tantangan dari BASAibu Wiki. Ini proyek mandiri. BASAibu Wiki belum meninjau atau mendukungnya.',
    f2: 'Kode: © 2026 Prama Kaisar. Setiap penggunaan atau penyebutan wajib mencantumkan nama Prama Kaisar. Kode akan dirilis dengan GPL-2.0-or-later, lisensi yang sama dengan MediaWiki, saat lamaran fellowship dikirim. Fon: Besley dan Atkinson Hyperlegible Next, keduanya berlisensi SIL Open Font License.',
    f3: '<b>Sumber.</b> Proses dan angka wikithon: Laporan Tahunan BASAibu 2025; evaluasi akhir SMERU (2023); pemberitaan daerah tentang wikithon Bali Lestari, Wisya Wisata, Aguron-guron, dan Ngirangin Malanjaran. Uji bahasa: NusaX (Winata dkk., 2023). Model: multilingual-e5, LaBSE, BGE-M3. Tentang ringkasan yang menghilangkan suara minoritas: Small dkk. (2023); Zhu dkk. (2025).'
  };
  var EN = {};
  var nodes = document.querySelectorAll('[data-t]');
  nodes.forEach(function (n) { EN[n.getAttribute('data-t')] = n.innerHTML; });
  // paragraphs whose numbers are filled from the measured data
  var dyn = { en: {}, id: {} };

  var lang = 'en';
  try { lang = localStorage.getItem('bm-lang') || ((navigator.language || '').slice(0, 2) === 'id' ? 'id' : 'en'); } catch (e) {}
  var app = null, data = null;

  function setLang(l) {
    lang = l;
    try { localStorage.setItem('bm-lang', l); } catch (e) {}
    document.documentElement.lang = l;
    nodes.forEach(function (n) {
      var k = n.getAttribute('data-t');
      n.innerHTML = dyn[l][k] || (l === 'id' ? ID[k] : EN[k]) || EN[k];
    });
    document.querySelectorAll('.lang button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-lang') === l ? 'true' : 'false'); });
    if (data) { questions(); evalTable(); voices(); if (window.bmTrained) window.bmTrained(l); }
    if (app) app.setLang(l);
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  var WCOL = { bali: 'var(--l-ban)', sulsel: 'var(--l-bug)', kalsel: 'var(--l-bjn)', ntb: 'var(--l-sas)' };
  var LCOL = { ban: 'var(--l-ban)', bug: 'var(--l-bug)', mak: 'var(--l-mak)', bjn: 'var(--l-bjn)', sas: 'var(--l-sas)' };
  var LNAME = { en: { ban: 'Balinese', bug: 'Bugis', mak: 'Makassarese', bjn: 'Banjar', sas: 'Sasak' }, id: { ban: 'Bali', bug: 'Bugis', mak: 'Makassar', bjn: 'Banjar', sas: 'Sasak' } };
  var VOICES = ['bali-07', 'sulsel-02', 'sulsel-14', 'kalsel-13', 'ntb-08'];

  // 850 marks: one wikithon's entries. A few are lit: the ones a brief is usually drafted from.
  (function field() {
    var el = document.getElementById('field'), html = '', lit = { 137: 1, 402: 1, 688: 1 };
    for (var i = 0; i < 850; i++) html += lit[i] ? '<i class="w"></i>' : '<i></i>';
    el.innerHTML = html;
  })();

  function voices() {
    var box = document.getElementById('voices');
    box.textContent = '';
    VOICES.forEach(function (id) {
      var e = data.entries.filter(function (x) { return x.id === id; })[0];
      if (!e) return;
      var fig = document.createElement('figure'), q = document.createElement('blockquote'), p = document.createElement('p'), f = document.createElement('footer');
      fig.className = 'voice'; fig.style.setProperty('--c', LCOL[e.lang]);
      q.textContent = e.text; q.lang = e.lang;
      p.textContent = lang === 'id' ? e.text_id : e.text_en;
      f.innerHTML = '<i></i>' + LNAME[lang][e.lang] + ' <span>' + (lang === 'id' ? 'entri contoh' : 'sample entry') + '</span>';
      fig.appendChild(q); fig.appendChild(p); fig.appendChild(f); box.appendChild(fig);
    });
  }

  function questions() {
    var ul = document.getElementById('questions-list');
    ul.textContent = '';
    ['bali', 'sulsel', 'kalsel', 'ntb'].forEach(function (w) {
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = BenangMerah.WIKI_SHORT[w][lang];
      s.textContent = data.wikis[w].question[lang];
      li.style.setProperty('--c', WCOL[w]); li.appendChild(b); li.appendChild(s); ul.appendChild(li);
    });
  }

  var PAIRS = [['balinese', 'indonesian'], ['banjarese', 'indonesian'], ['buginese', 'indonesian'], ['balinese', 'buginese'], ['buginese', 'banjarese']];
  var LN = { en: { balinese: 'Balinese', banjarese: 'Banjar', buginese: 'Bugis', indonesian: 'Indonesian' }, id: { balinese: 'Bali', banjarese: 'Banjar', buginese: 'Bugis', indonesian: 'Indonesia' } };
  var METHOD = {
    'letters-only baseline': { en: ['Shared letters', 'no AI model'], id: ['Huruf yang sama', 'tanpa model AI'] },
    'intfloat/multilingual-e5-small': { en: ['multilingual-e5-small', 'open model, 118M'], id: ['multilingual-e5-small', 'model terbuka, 118 juta'] },
    'sentence-transformers/LaBSE': { en: ['LaBSE', 'open model, 471M'], id: ['LaBSE', 'model terbuka, 471 juta'] },
    'BAAI/bge-m3': { en: ['BGE-M3', 'open model, 568M'], id: ['BGE-M3', 'model terbuka, 568 juta'] }
  };
  function evalTable() {
    var ev = data.language_eval, table = document.getElementById('eval');
    if (!ev) return;
    var html = '<thead><tr><th></th>' + PAIRS.map(function (p) { return '<th>' + LN[lang][p[0]] + '<br>' + (lang === 'id' ? 'ke ' : 'to ') + LN[lang][p[1]] + '</th>'; }).join('') + '</tr></thead><tbody>';
    Object.keys(ev).forEach(function (m) {
      var name = (METHOD[m] || { en: [m, ''], id: [m, ''] })[lang];
      html += '<tr><th>' + name[0] + '<small>' + name[1] + '</small></th>' + PAIRS.map(function (p) {
        var v = ev[m].pairs[p[0]][p[1]];
        return '<td class="' + (v < 0.6 ? 'low' : v < 0.85 ? 'mid' : '') + '">' + Math.round(v * 100) + '%</td>';
      }).join('') + '</tr>';
    });
    table.innerHTML = html + '</tbody>';
  }

  fetch('data/waste.json').then(function (r) { return r.json(); }).then(function (d) {
    data = d;
    var KEY = 'bm-edits-waste-v1';
    app = BenangMerah.mount(document.getElementById('app'), {
      data: d, lang: lang, editor: lang === 'id' ? 'Anda' : 'You',
      entryUrl: function () { return null; },
      loadEdits: function () { try { return Promise.resolve(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch (e) { return Promise.resolve([]); } },
      saveEdits: function (edits) { try { localStorage.setItem(KEY, JSON.stringify(edits)); } catch (e) {} return Promise.resolve(); }
    });
    window.bmApp = app;
    setLang(lang);
    // deep links: #/brief, #/lone, #/threads/custom-and-shame
    var m = location.hash.match(/^#\/(threads|lone|read|brief|search|history)(?:\/([\w-]+))?/);
    if (m) {
      app.go(m[1], m[2]);
      if (m[1] === 'brief') { var b = document.querySelectorAll('#app .bm-actions .bm-btn')[1]; if (b) b.click(); }
      document.getElementById('app').scrollIntoView();
    }
  });
  // What we trained: numbers come from data/finetune.json (written by core/export_finetune.py)
  var ft = null;
  var pct = function (v) { return Math.round(v * 100) + '%'; };
  var pct1 = function (v) { return (Math.round(v * 1000) / 10) + '%'; };
  var FT = {
    en: {
      before: 'before training', after: 'after training',
      p1: function (d) { return 'We took the small model that matched Bugis correctly ' + pct(d.before.buginese) + ' of the time and trained it on ' + d.pairs_per_language + ' translated sentence pairs per language from NusaX. It took about ' + d.minutes + ' minutes on a laptop with no GPU. On ' + d.test_sentences + ' test sentences it had never seen, it now matches Bugis correctly ' + pct(d.after.buginese) + ' of the time. Three runs with different random seeds gave ' + d.after_bugis_seeds.map(pct1).join(', ') + '.'; },
      p2: function (d) { var c = d.curve.filter(function (x) { return x.pairs === 50; })[0]; return 'It did not need much Bugis. With no Bugis pairs at all, only Balinese, Banjar and Javanese, it reached ' + d.held_out_bugis.map(pct).join(' and ') + ' in two runs. With just 50 Bugis pairs and nothing else it reached ' + pct(c.bugis) + ', and those same 50 pairs lifted Balinese from ' + pct(d.curve[0].balinese) + ' to ' + pct(c.balinese) + '. So a large part of the gain is the model learning the matching task itself, and a smaller part is learning Bugis.'; },
      p3: 'That matters most for Makassarese and Sasak, which have no translated test set at all. A few hundred pairs go a long way, and every wikithon entry already carries one: the local text and its writer\'s own Indonesian.',
      p4: function (d) { return 'For scale: BGE-M3, a model about five times larger, scores ' + pct(d.bigger_models['BGE-M3']) + ' on the same Bugis test without training.'; },
      limits: 'Limits. The test sentences are reviews, the same kind of text the model trained on, so this is a best case. Wikithon entries are about policy. The reader on this page still uses BGE-M3, and the trained model is not published.',
      check: function (c) { return 'On the 65 sample entries about waste, which the model never trained on, matching each entry to its writer\'s own Indonesian version went from ' + c.before_top1 + ' of ' + c.n + ' before training to ' + c.after_top1 + ' of ' + c.n + ' after.'; },
      h_lang: 'Matching each language to Indonesian', h_curve: 'How many Bugis pairs does it take?',
      curve_note: 'Trained on Bugis pairs only. 0 is the untouched model.',
      pairs: function (n) { return n === 0 ? 'no training' : n + ' pairs'; },
      repro: 'Reproduce it: python core/finetune.py, then python tests/check_finetune.py.'
    },
    id: {
      before: 'sebelum dilatih', after: 'sesudah dilatih',
      p1: function (d) { return 'Kami mengambil model kecil yang hanya berhasil mencocokkan kalimat Bugis ' + pct(d.before.buginese) + ' dari seluruh percobaan, lalu melatihnya dengan ' + d.pairs_per_language + ' pasang kalimat terjemahan per bahasa dari NusaX. Pelatihannya memakan waktu sekitar ' + d.minutes + ' menit di laptop tanpa GPU. Pada ' + d.test_sentences + ' kalimat uji yang belum pernah dilihatnya, model itu kini mencocokkan kalimat Bugis dengan benar ' + pct(d.after.buginese) + '. Tiga kali pelatihan dengan angka acak berbeda menghasilkan ' + d.after_bugis_seeds.map(pct1).join(', ') + '.'; },
      p2: function (d) { var c = d.curve.filter(function (x) { return x.pairs === 50; })[0]; return 'Ternyata tidak perlu banyak data Bugis. Tanpa satu pun pasangan kalimat Bugis, hanya Bali, Banjar, dan Jawa, hasilnya ' + d.held_out_bugis.map(pct).join(' dan ') + ' dalam dua kali pelatihan. Dengan 50 pasang kalimat Bugis saja, hasilnya ' + pct(c.bugis) + ', dan 50 pasang yang sama menaikkan hasil bahasa Bali dari ' + pct(d.curve[0].balinese) + ' menjadi ' + pct(c.balinese) + '. Jadi sebagian besar kenaikan berasal dari model yang belajar tugas mencocokkan itu sendiri, dan sebagian kecil dari belajar bahasa Bugis.'; },
      p3: 'Ini paling penting bagi bahasa Makassar dan Sasak, yang sama sekali belum punya kumpulan uji terjemahan. Beberapa ratus pasang kalimat sudah sangat berarti, dan setiap entri wikithon sudah membawa satu pasang: teks bahasa daerah dan versi Indonesia dari penulisnya.',
      p4: function (d) { return 'Sebagai pembanding: BGE-M3, model yang sekitar lima kali lebih besar, mendapat ' + pct(d.bigger_models['BGE-M3']) + ' pada uji Bugis yang sama tanpa dilatih.'; },
      limits: 'Batasan. Kalimat ujinya berupa ulasan, jenis teks yang sama dengan data latihnya, jadi ini keadaan terbaik. Entri wikithon membahas kebijakan. Pembaca di halaman ini masih memakai BGE-M3, dan model hasil latihan belum diterbitkan.',
      check: function (c) { return 'Pada 65 entri contoh tentang sampah, yang tidak pernah dipakai untuk melatih, pencocokan tiap entri dengan versi Indonesia penulisnya naik dari ' + c.before_top1 + ' dari ' + c.n + ' sebelum dilatih menjadi ' + c.after_top1 + ' dari ' + c.n + ' sesudahnya.'; },
      h_lang: 'Mencocokkan tiap bahasa dengan bahasa Indonesia', h_curve: 'Berapa pasang kalimat Bugis yang dibutuhkan?',
      curve_note: 'Dilatih hanya dengan pasangan kalimat Bugis. Angka 0 adalah model yang belum disentuh.',
      pairs: function (n) { return n === 0 ? 'belum dilatih' : n + ' pasang'; },
      repro: 'Cara mengulanginya: python core/finetune.py, lalu python tests/check_finetune.py.'
    }
  };
  ID.t_h = 'Lalu kami mengajari sebuah model kecil membaca bahasa Bugis';
  function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
  window.bmTrained = function (l) {
    if (!ft) return;
    var t = FT[l] || FT.en, d = ft;
    var text = '<p class="ft-big"><b>' + pct(d.before.buginese) + '</b><span>' + t.before + '</span><b class="after">' + pct(d.after.buginese) + '</b><span>' + t.after + '</span></p>' +
      [t.p1(d), t.p2(d), t.p3, t.p4(d)].map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      (d.sample_check ? '<p>' + esc(t.check(d.sample_check)) + '</p>' : '') +
      '<p class="small">' + esc(t.limits) + ' ' + esc(t.repro) + '</p>';
    document.getElementById('ft-text').innerHTML = text;
    var rows = ['buginese', 'balinese', 'banjarese', 'javanese'].map(function (k) {
      return '<div class="ft-row"><span>' + LN[l][k] + '</span><div class="ft-bar"><i class="b" style="width:' + d.before[k] * 100 + '%"></i><i class="a" style="width:' + d.after[k] * 100 + '%"></i></div><b>' + pct(d.after[k]) + '</b></div>';
    }).join('');
    var curve = d.curve.map(function (c) {
      return '<div class="ft-row"><span>' + t.pairs(c.pairs) + '</span><div class="ft-bar"><i class="a full" style="width:' + c.bugis * 100 + '%"></i></div><b>' + pct(c.bugis) + '</b></div>';
    }).join('');
    document.getElementById('ft-charts').innerHTML =
      '<div class="ft-chart"><h3>' + t.h_lang + '</h3><p class="ft-key"><span><i style="background:var(--indigo-2);opacity:.45"></i>' + t.before + '</span><span><i style="background:var(--thread)"></i>' + t.after + '</span></p>' + rows + '</div>' +
      '<div class="ft-chart"><h3>' + t.h_curve + '</h3>' + curve + '<p class="small">' + t.curve_note + '</p></div>';
    document.getElementById('trained').hidden = false;
    var nav = document.querySelector('.top nav a[href="#trained"]'); if (nav) nav.hidden = false;
  };
  LN.en.javanese = 'Javanese'; LN.id.javanese = 'Jawa';
  fetch('data/finetune.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d) { ft = d; window.bmTrained(lang); } }).catch(function () {});

  setLang(lang);
  window.bmPage = { dyn: dyn, setLang: setLang };
})();
