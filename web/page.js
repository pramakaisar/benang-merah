/* Demo page only: loads the sample data, mounts the reader, handles the language switch.
 * Changes you make are kept in this browser (on the wiki they are page revisions). */
(function () {
  'use strict';
  var ID = {
    nav_reader: 'Pembaca', nav_measured: 'Yang kami ukur', nav_wiki: 'Di dalam wiki', nav_questions: 'Pertanyaan terbuka',
    h1: 'Enam puluh lima anak muda menulis tentang sampah, dalam lima bahasa. Apa yang mereka sepakati?',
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
    how_h: 'Maka pembaca ini bersandar pada manusia di empat tempat',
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
    if (data) { questions(); evalTable(); }
    if (app) app.setLang(l);
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.addEventListener('click', function () { setLang(b.getAttribute('data-lang')); });
  });

  function questions() {
    var ul = document.getElementById('questions-list');
    ul.textContent = '';
    ['bali', 'sulsel', 'kalsel', 'ntb'].forEach(function (w) {
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = BenangMerah.WIKI_SHORT[w][lang];
      s.textContent = data.wikis[w].question[lang];
      li.appendChild(b); li.appendChild(s); ul.appendChild(li);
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
  setLang(lang);
  window.bmPage = { dyn: dyn, setLang: setLang };
})();
