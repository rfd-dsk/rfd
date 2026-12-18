/* staf.js — masuk, kerangka panel, antrean kasir, walk-in, kas, portal kurir. */
(function () {
  'use strict';
  const R = window.RFD, { html, ik, $, $$, isi, rp, tgl, jam, lalu, hpLokal, wa, uid, simpan, baca, tulis, roti, gagal, dialog, kepala, tanya, AKSI, B, foto } = R;
  const T = R.T = { siap: false, user: null, token: '', pesanan: [], kurir: [], menu: [], v: '', filter: 'aktif', q: '', pilih: '', baru: {}, bukti: {}, bunyi: simpan.baca('bunyi', true) };
  const app = () => $('#app'), opt = () => ({ token: T.token });
  R.opt = opt;
  let peran = '', hal = [], jamPoll = 0, sejak = '', edit = '';
  const HAL = R.HAL = { antrean: ['Pesanan', 'clipboard-list', halAntrean], baru: ['Walk-in', 'plus', halWalkin], kas: ['Kas Hari Ini', 'banknote', halKas], tugas: ['Tugas Antar', 'bike', halTugas] };
  const NAVI = { kasir: ['antrean', 'baru', 'kas'], kurir: ['tugas'], admin: ['dashboard', 'antrean', 'baru', 'menu', 'laporan', 'voucher', 'berita', 'pelanggan', 'struk', 'staf', 'pengaturan'] };
  const FINAL = s => s === 'Selesai' || s === 'Dibatalkan';
  const hariIni = () => new Date(R.kini() + 7 * 3600e3).toISOString().slice(0, 10);

  /* ================= masuk ================= */
  R.sesiHabis = () => { if (!T.token) return; simpan.hapus('sesi'); keluarBersih(); if (document.body.classList.contains('staf')) masuk('Sesi berakhir. Silakan masuk lagi.'); };
  function keluarBersih() { clearTimeout(jamPoll); try { sessionStorage.removeItem('rfd_staf'); } catch (e) { } Object.assign(T, { siap: false, pernah: false, user: null, token: '', pesanan: [], v: '', pilih: '', baru: {}, bukti: {}, dash: null, set: null }); }
  R.tutupStaf = () => { clearTimeout(jamPoll); $$('dialog[open]').forEach(d => d.close()); document.title = B.set.nama_warung; };
  function masuk(pesan) {
    isi(app(), html`<div class="msk"><div class="kartu"><div class="merek">${R.merek()}</div><div><h1 class="j3">Masuk ke Panel ${peran[0].toUpperCase() + peran.slice(1)}</h1><p class="redup kecil">Gunakan akun Google yang didaftarkan admin.</p></div>${pesan ? html`<div class="catat awas" style="width:100%;text-align:left">${ik('info')}<span>${pesan}</span></div>` : ''}<div id="g-staf" style="min-height:44px;width:100%;display:grid;justify-items:center"></div>
      <details style="width:100%"><summary>Akses darurat</summary><form id="f-dar" style="margin-top:8px"><label class="bd"><span>Nama pengguna</span><input class="in" name="user" autocomplete="username" value="darurat"></label><label class="bd"><span>Kata sandi</span><input class="in" name="sandi" type="password" autocomplete="current-password" required></label><button class="tb p penuh">Masuk</button></form></details><a class="taut kecil" href="#/">${ik('arrow-left')}Kembali ke situs</a></div></div>`);
    const f = $('#f-dar'); f.onsubmit = async e => { e.preventDefault(); const b = $('button', f); b.disabled = true; b.textContent = 'Memeriksa…'; try { R.simpanSesi(await tulis('auth.darurat', { user: f.user.value, sandi: f.sandi.value })); R.staf(peran, hal); } catch (x) { gagal(x); b.disabled = false; b.textContent = 'Masuk'; } };
    const tg = () => R.tombolGoogle($('#g-staf'), () => R.staf(peran, hal));
    if (B.clientId) tg(); else { isi('#g-staf', html`<div class="kerangka" style="height:44px;width:280px;border-radius:99px"></div>`); R.segarkan().catch(() => { }).then(() => { if ($('#g-staf')) tg(); if (!B.clientId) { const d = $('.msk details'); if (d) d.open = true; } }); }
  }
  AKSI.keluar = async () => { if (!await tanya('Keluar', 'Keluar dari panel di perangkat ini?', 'Keluar')) return; tulis('auth.keluar', {}, opt()).catch(() => { }); simpan.hapus('sesi'); keluarBersih(); masuk(); };

  /* ================= kerangka & router ================= */
  R.staf = function (p, sisa) {
    peran = p; hal = sisa; const s = R.sesi();
    if (!s) { keluarBersih(); return masuk(); }
    if (T.token && T.token !== s.token) keluarBersih();
    T.token = s.token; const role = s.user.role;
    if (role === 'customer') return masuk('Akun ' + s.user.email + ' tidak terdaftar sebagai staf. Minta admin menambahkannya di menu Akun Staf.');
    if (p === 'admin' && role !== 'admin') { roti('Halaman admin khusus untuk admin', 'galat'); return location.replace('#' + role); }
    if (p === 'kasir' && role === 'kurir') return location.replace('#kurir');
    if (!T.siap) {
      let l = null; try { l = JSON.parse(sessionStorage.getItem('rfd_staf')); } catch (e) { }
      if (l && l.user && l.user.email === s.user.email) terimaBoot(l, true); // tampil seketika, disegarkan di latar
      else { T.user = s.user; kerangka(); isi('#sf-isi', html`<div class="tumpuk"><div class="stat">${[1, 2, 3, 4].map(() => html`<div class="kartu"><div class="kerangka" style="height:58px"></div></div>`)}</div><div class="kartu isi"><div class="kerangka" style="height:260px"></div></div></div>`); }
      baca('staf.boot', {}, opt()).then(d => { terimaBoot(d); gambarHal(); jadwal(); if (T.user.role === 'admin' && R.dashAmbil) R.dashAmbil(); }, e => { if (e.kode !== 'SESI' && !T.siap) isi('#sf-isi', html`<div class="kosong">${ik('wifi-off')}<h2 class="j3">Data belum bisa dimuat</h2><p>${e.message}</p><button class="tb p" data-aksi="muat-staf">Coba lagi</button></div>`); });
      if (!T.siap) return;
    }
    gambarHal(); jadwal();
  };
  AKSI['muat-staf'] = () => R.staf(peran, hal);
  function terimaBoot(d, lokal) {
    Object.assign(T, { siap: true, user: d.user, kurir: d.kurir || [], menu: d.menu || [], struk: d.struk || [], printer: d.printer || {}, set: d.set || null, voucher: d.voucher || [], staf: d.staf || [], berita: d.berita || [], kesiapan: d.siap || [], events: d.events || {} });
    if (d.set) { Object.assign(B.set, d.set); R.tema(B.set); }
    terimaAntrean(d.antrean, !T.pernah); T.pernah = true; if (!lokal) { try { sessionStorage.setItem('rfd_staf', JSON.stringify(d)); } catch (e) { } }
  }
  const halKini = () => { const b = peran === 'kurir' ? 'tugas' : peran === 'kasir' ? 'antrean' : 'dashboard', h = hal[0] === 'pesanan' ? 'antrean' : hal[0]; return (NAVI[peran] || []).includes(h) && HAL[h] ? h : b; };
  const tunggu = () => T.pesanan.filter(p => p.status === 'Menunggu Konfirmasi' || (p.status_bayar === 'menunggu verifikasi' && !FINAL(p.status))).length;
  const lk = h => '#' + peran + '/' + h;
  function kerangka() {
    const n = NAVI[peran].filter(x => HAL[x]), h = halKini(), bd = x => x === 'antrean' && tunggu() ? html`<span class="titik">${tunggu()}</span>` : '', utama = n.length > 5 ? ['dashboard', 'antrean', 'baru', 'menu'] : n;
    document.title = (tunggu() && peran !== 'kurir' ? '(' + tunggu() + ') ' : '') + HAL[h][0] + ' — ' + B.set.nama_warung;
    isi(app(), html`<div class="sf"><aside class="sf-sisi"><div class="merek">${R.merek()}</div><nav aria-label="Navigasi panel">${n.map(x => html`<a href="${lk(x)}" ${x === h ? html`aria-current="page"` : ''}>${ik(HAL[x][1])}${HAL[x][0]}${bd(x)}</a>`)}</nav><div class="akun"><p class="kecil"><b>${T.user.nama}</b><br><span class="mini" style="opacity:.8">${T.user.role}</span></p>${T.user.role === 'admin' ? html`<a class="klr" href="${peran === 'admin' ? '#kasir' : '#admin'}">${ik('store')}${peran === 'admin' ? 'Buka panel kasir' : 'Buka panel admin'}</a>` : ''}<a class="klr" href="#/">${ik('eye')}Lihat situs</a><button class="klr" data-aksi="keluar">${ik('log-out')}Keluar</button></div></aside>
      <div class="sf-utama"><header class="sf-atas"><h1>${HAL[h][0]}</h1><div id="sf-alat" class="alat"></div></header><div id="sf-isi"></div></div>
      <nav class="sf-bawah" aria-label="Navigasi panel">${utama.map(x => html`<a href="${lk(x)}" ${x === h ? html`aria-current="page"` : ''}>${ik(HAL[x][1])}${HAL[x][0].replace(' Hari Ini', '').replace(' Antar', '')}${bd(x)}</a>`)}<button data-aksi="lainnya" ${utama.includes(h) ? '' : html`aria-current="page"`}>${ik('menu')}Lainnya</button></nav></div>`);
  }
  AKSI.lainnya = () => { const n = NAVI[peran].filter(x => HAL[x]), d = dialog(html`${kepala(T.user.nama)}<div class="badan laci" style="position:static;gap:4px"><div>${n.length > 5 ? n.filter(x => !['dashboard', 'antrean', 'baru', 'menu'].includes(x)).map(x => html`<a class="mn" href="${lk(x)}">${ik(HAL[x][1])}${HAL[x][0]}</a>`) : ''}${T.user.role === 'admin' ? html`<a class="mn" href="${peran === 'admin' ? '#kasir' : '#admin'}">${ik('store')}${peran === 'admin' ? 'Buka panel kasir' : 'Buka panel admin'}</a>` : ''}<a class="mn" href="#/">${ik('eye')}Lihat situs</a><button class="tb m penuh" style="margin-top:10px" data-aksi="keluar">${ik('log-out')}Keluar</button></div></div>`, { label: 'Menu lain' }); d.addEventListener('click', e => { if (e.target.closest('a')) d.close(); }); };
  let halLama = '';
  function gambarHal() { const h = halKini(); kerangka(); HAL[h][2](hal.slice(1)); if (h !== halLama) scrollTo(0, 0); halLama = h; }
  R.gambarHal = gambarHal; R.halKini = halKini; R.alat = t => isi('#sf-alat', t);
  const judulTunggu = () => { const n = tunggu(); $$('.titik').forEach(x => { x.textContent = n; x.hidden = !n; }); if (peran !== 'kurir') document.title = (n ? '(' + n + ') ' : '') + HAL[halKini()][0] + ' — ' + B.set.nama_warung; };

  /* ================= data antrean: polling delta ================= */
  function terimaAntrean(a, awal) {
    if (!a || a.sama) return false; const lama = {}; T.pesanan.forEach(p => { lama[p.kode] = p; }); let bunyi = 0;
    const kunci = p => lama[p.kode] && lama[p.kode]._t ? lama[p.kode] : p; // sedang diubah di layar ini: jangan ditimpa data lama
    if (a.delta) { const ada = new Set(a.ada); T.pesanan = T.pesanan.filter(p => ada.has(p.kode)); a.pesanan.forEach(p => { const i = T.pesanan.findIndex(x => x.kode === p.kode); if (i > -1) T.pesanan[i] = kunci(p); else T.pesanan.push(p); }); }
    else T.pesanan = a.pesanan.map(kunci);
    a.pesanan.forEach(p => { const l = lama[p.kode], tugas = peran === 'kurir' && p.status === 'Menunggu Kurir'; if (!awal && !l && (tugas || (peran !== 'kurir' && p.status === 'Menunggu Konfirmasi'))) { T.baru[p.kode] = 1; bunyi++; } else if (l && l.status_bayar !== p.status_bayar && p.status_bayar === 'menunggu verifikasi') { T.baru[p.kode] = 1; bunyi++; } });
    T.v = a.v; edit = a.e; sejak = a.jam;
    if (bunyi) { bel(); roti(bunyi === 1 ? 'Ada pesanan yang perlu diproses' : bunyi + ' pesanan perlu diproses'); if (navigator.vibrate) navigator.vibrate(200); }
    return true;
  }
  async function poll() {
    if (!T.siap || !document.body.classList.contains('staf')) return;
    try { const a = await baca('antrean', { v: T.v, e: edit, sejak }, opt()); if (terimaAntrean(a)) segarkanLayar(); } catch (e) { if (e.kode === 'SESI') return; }
    jadwal();
  }
  function jadwal() { clearTimeout(jamPoll); if (T.siap) jamPoll = setTimeout(poll, document.hidden ? 45000 : 15000); } // tab kasir di latar tetap berbunyi, hanya lebih jarang
  document.addEventListener('visibilitychange', () => { if (!document.hidden && T.siap && document.body.classList.contains('staf')) poll(); });
  function segarkanLayar() { judulTunggu(); const h = halKini(); if (h === 'antrean') { daftar(); detail(true); } else if (h === 'kas') halKas(); else if (h === 'tugas') halTugas(); else if (h === 'dashboard' && R.dashAmbil) R.dashAmbil(); }

  let ac; function bel() { if (!T.bunyi) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); [[880, 0], [1175, .16], [1568, .32]].forEach(([f, t]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(.0001, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.4, ac.currentTime + t + .02); g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + t + .42); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .45); }); } catch (e) { } }
  document.addEventListener('pointerdown', () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) { } }, { once: true });
  AKSI.bunyi = el => { T.bunyi = !T.bunyi; simpan.tulis('bunyi', T.bunyi); isi(el, ik(T.bunyi ? 'volume-2' : 'volume-x')); el.setAttribute('aria-pressed', T.bunyi); roti(T.bunyi ? 'Bunyi notifikasi aktif' : 'Bunyi notifikasi mati'); bel(); };

  /* Perubahan optimistis: layar berubah seketika, dikembalikan bila server menolak */
  async function ubah(kode, tempel, aksi, data, pesan) {
    const cari = () => T.pesanan.findIndex(p => p.kode === kode), i = cari(), lama = T.pesanan[i]; if (!lama) return;
    delete T.baru[kode]; T.pesanan[i] = Object.assign({}, lama, tempel, { _t: 1 }); segarkanLayar(); if (pesan) roti(pesan);
    try { const r = await tulis(aksi, Object.assign({ kode }, data), opt()); const j = cari(); if (j > -1) T.pesanan[j] = r.kartu; if (r.info) roti(r.info, 'galat'); segarkanLayar(); return r; }
    catch (e) { const j = cari(); if (j > -1) T.pesanan[j] = (e.data && e.data.kartu) || lama; segarkanLayar(); gagal(e); }
  }
  R.ubahPesanan = ubah;

  /* ================= antrean ================= */
  const SARING = { aktif: ['Aktif', p => !FINAL(p.status)], konfirmasi: ['Konfirmasi', p => p.status === 'Menunggu Konfirmasi' || (p.status_bayar === 'menunggu verifikasi' && !FINAL(p.status))], masak: ['Dimasak', p => p.status === 'Sedang Dimasak'], siap: ['Siap & Antar', p => ['Siap Diambil', 'Menunggu Kurir', 'Sedang Diantar'].includes(p.status)], selesai: ['Selesai', p => FINAL(p.status)] };
  const labelMetode = p => p.sumber === 'kasir' ? 'Walk-in' : p.metode === 'antar' ? 'Antar' : 'Ambil';
  const lenBayar = p => html`<span class="len ${p.status_bayar === 'lunas' ? 'hijau' : p.status_bayar === 'menunggu verifikasi' ? 'kuning' : ''}">${p.metode_bayar}${p.status_bayar === 'lunas' ? ' • Lunas' : p.status_bayar === 'menunggu verifikasi' ? ' • Cek bukti' : p.metode_bayar === 'COD' ? '' : ' • Belum'}</span>`;
  const luas = matchMedia('(min-width: 1024px)'); luas.addEventListener('change', () => { if (document.body.classList.contains('staf') && T.siap) gambarHal(); });
  function halAntrean() {
    R.alat(html`${strip()}<button class="tbi b" data-aksi="bunyi" aria-label="Bunyi notifikasi" aria-pressed="${T.bunyi ? 'true' : 'false'}">${ik(T.bunyi ? 'volume-2' : 'volume-x')}</button><a class="tb p lg" href="${lk('baru')}">${ik('plus')}Walk-in</a>`);
    isi('#sf-isi', html`<div class="ant"><section class="tumpuk" style="gap:12px" aria-label="Daftar pesanan"><div class="cari">${ik('search')}<label class="sr" for="q-ps">Cari pesanan</label><input class="in" id="q-ps" type="search" placeholder="Cari kode, nama, atau HP" value="${T.q}"></div><div class="gulir" id="sar" role="group" aria-label="Saring status"></div><div id="dft" class="tumpuk" style="gap:10px"></div></section><section class="detail kartu isi" id="det" aria-label="Detail pesanan" aria-live="polite"></section></div>`);
    $('#q-ps').oninput = e => { T.q = e.target.value; daftar(); }; daftar(); detail();
  }
  function strip() { const k = kas(); return html`<span class="kecil redup" id="strip" style="display:flex;gap:14px;flex-wrap:wrap"><span>Tunai/COD <b style="color:var(--teks)">${rp(k.tunai)}</b></span><span>QRIS <b style="color:var(--teks)">${rp(k.qris)}</b></span></span>`; }
  function daftar() {
    const q = T.q.trim().toLowerCase(), hp = q.replace(/\D/g, '').replace(/^0/, '62'), d = T.pesanan.filter(p => q ? p.kode.toLowerCase().includes(q) || p.nama.toLowerCase().includes(q) || (hp.length > 4 && String(p.no_hp).includes(hp)) : SARING[T.filter][1](p));
    d.sort((a, b) => T.filter === 'selesai' && !q ? b.waktu.localeCompare(a.waktu) : a.waktu.localeCompare(b.waktu)); // antrean: yang paling lama menunggu di atas
    isi('#sar', Object.keys(SARING).map(k => { const n = T.pesanan.filter(SARING[k][1]).length; return html`<button class="chip" data-aksi="saring" data-k="${k}" aria-pressed="${T.filter === k && !q ? 'true' : 'false'}">${SARING[k][0]} ${n ? n : ''}</button>`; }));
    isi('#dft', d.length ? d.map(p => html`<button class="kartu ps ${T.baru[p.kode] ? 'baru' : ''} ${p._t ? 'mngg' : ''}" data-aksi="pilih-ps" data-k="${p.kode}" aria-pressed="${p.kode === T.pilih && luas.matches ? 'true' : 'false'}"><span><b>${p.kode}</b>${R.lencanaStatus(p.status)}</span><span class="kecil redup"><span>${p.nama} • ${labelMetode(p)}${p.preorder ? ' • Pre-order' : ''}</span><span>${lalu(p.waktu)}</span></span><span class="bw"><b>${p.estimasi ? '± ' : ''}${rp(p.total)}</b>${lenBayar(p)}</span></button>`) : html`<div class="kosong">${ik('clipboard-list')}<h2 class="j3">${q ? 'Tidak ada di antrean' : 'Belum ada pesanan'}</h2>${q ? html`<button class="tb g" data-aksi="cari-server">Cari di semua data</button>` : html`<p>Pesanan baru muncul otomatis di sini.</p>`}</div>`);
    const s = $('#strip'); if (s) s.outerHTML = strip().s;
  }
  AKSI.saring = el => { T.filter = el.dataset.k; T.q = ''; $('#q-ps').value = ''; daftar(); };
  AKSI['cari-server'] = async el => { el.disabled = true; try { const r = await baca('pesanan.cari', { q: T.q }, opt()); if (!r.pesanan.length) return roti('Tidak ditemukan', 'galat'); r.pesanan.forEach(p => { if (p.items.length && !T.pesanan.some(x => x.kode === p.kode)) T.pesanan.push(p); }); if (r.pesanan[0].items.length) { daftar(); AKSI['pilih-ps']({ dataset: { k: r.pesanan[0].kode } }); } else isi('#dft', r.pesanan.map(p => html`<button class="kartu ps" data-aksi="buka-kode" data-k="${p.kode}"><span><b>${p.kode}</b>${R.lencanaStatus(p.status)}</span><span class="kecil redup"><span>${p.nama}</span><span>${tgl(p.waktu)}</span></span></button>`)); } catch (e) { gagal(e); } el.disabled = false; };
  AKSI['buka-kode'] = el => { T.q = el.dataset.k; $('#q-ps').value = T.q; AKSI['cari-server'](el); };
  let dlgDet = null;
  AKSI['pilih-ps'] = el => { T.pilih = el.dataset.k; delete T.baru[T.pilih]; daftar(); if (luas.matches) detail(); else { dlgDet = dialog(html`${kepala(T.pilih)}<div class="badan" id="det-d"></div>`, { label: 'Detail pesanan', kelas: 'lebar', tutup: () => { dlgDet = null; } }); detail(); } };
  const ketik = el => el && document.activeElement && el.contains(document.activeElement) && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName);
  function detail(diam) {
    const el = dlgDet ? $('#det-d') : $('#det'); if (!el || (diam && ketik(el))) return; let p = T.pesanan.find(x => x.kode === T.pilih);
    if (!p && !dlgDet && !diam) { p = T.pesanan.filter(SARING[T.filter][1]).sort((a, b) => a.waktu.localeCompare(b.waktu))[0]; if (p && luas.matches) { T.pilih = p.kode; daftar(); } }
    if (!p) return isi(el, html`<div class="kosong">${ik('receipt')}<h2 class="j3">Pilih pesanan</h2><p>Detail dan tombol aksi tampil di sini.</p></div>`);
    const f = FINAL(p.status), admin = T.user.role === 'admin', dpt = (s, t, i, k) => html`<button class="tb ${k || 'p'} besar" data-aksi="ke" data-s="${s}">${ik(i)}${t}</button>`, kur = T.kurir.find(k => k.email === p.kurir);
    const tb = [];
    if (p.estimasi && !f) tb.push('');
    else if (p.status === 'Menunggu Konfirmasi') tb.push(dpt('Sedang Dimasak', 'Terima & Masak', 'cooking-pot'));
    else if (p.status === 'Sedang Dimasak') tb.push(p.metode === 'antar' ? dpt('Menunggu Kurir', 'Siap, Tunggu Kurir', 'package') : dpt('Siap Diambil', 'Siap Diambil', 'store'));
    else if (p.status === 'Siap Diambil') tb.push(dpt('Selesai', 'Sudah Diambil', 'circle-check'));
    else if (admin && p.status === 'Menunggu Kurir' && p.kurir) tb.push(html`<button class="tb p besar" data-aksi="kurir-ke" data-k="${p.kode}" data-s="Sedang Diantar">${ik('bike')}Mulai Antar</button>`);
    else if (admin && p.status === 'Sedang Diantar') tb.push(html`<button class="tb p besar" data-aksi="kurir-ke" data-k="${p.kode}" data-s="Selesai">${ik('circle-check')}Pesanan Diterima</button>`);
    isi(el, html`<div class="dt ${p._t ? 'mngg' : ''}"><div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap"><div><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${dlgDet ? '' : html`<h2 class="angka" style="font-size:24px">${p.kode}</h2>`}${R.lencanaStatus(p.status)}${p.preorder ? html`<span class="len">Pre-order</span>` : ''}</div><p class="kecil redup">${tgl(p.waktu)} • ${jam(p.waktu)} WIB • ${labelMetode(p)}</p></div><div style="text-align:right"><div class="angka" style="font-size:24px">${p.estimasi ? '± ' : ''}${rp(p.total)}</div>${lenBayar(p)}</div></div>
      <div class="info2"><div>${ik('user-round')}<div><small class="redup">Pelanggan</small><br><b>${p.nama}</b>${p.no_hp ? html`<br><a class="taut kecil" href="${wa(p.no_hp, 'Halo ' + p.nama + ', kami dari ' + B.set.nama_warung + ' mengenai pesanan ' + p.kode + '.')}" target="_blank" rel="noopener">${ik('message-circle')}${hpLokal(p.no_hp)}</a>` : ''}</div></div>${p.metode === 'antar' ? html`<div>${ik('map-pin')}<div><small class="redup">Alamat (${p.area})</small><br>${p.alamat}<br><a class="taut kecil" href="${peta(p)}" target="_blank" rel="noopener">Buka peta</a></div></div>` : html`<div>${ik('store')}<div><small class="redup">Pengambilan</small><br>${p.sumber === 'kasir' ? 'Pesanan di kasir' : 'Diambil pelanggan'}</div></div>`}</div>
      <div><h3 class="label" style="margin-bottom:4px">Daftar menu</h3>${p.items.map(x => html`<div class="it"><div><b>${x.qty}× ${x.nama}</b><div class="chips">${x.level ? html`<span class="len ${/[45]/.test(x.level) ? 'merah' : ''}">${x.level}</span>` : ''}${x.add ? html`<span class="len" style="white-space:normal">+ ${x.add}</span>` : ''}${x.catatan ? html`<span class="len kuning" style="white-space:normal">${x.catatan}</span>` : ''}</div></div><span style="white-space:nowrap">${x.dinamis && p.estimasi ? '± ' : ''}${rp(x.sub)}</span></div>`)}${p.catatan ? html`<div class="catat awas" style="margin-top:8px">${ik('info')}<span>${p.catatan}</span></div>` : ''}<div class="hitung kecil" style="margin-top:12px"><div><span class="redup">Subtotal</span><span>${rp(p.subtotal)}</span></div>${p.diskon ? html`<div><span class="redup">Diskon ${p.kode_voucher}</span><span>−${rp(p.diskon)}</span></div>` : ''}${p.ongkir ? html`<div><span class="redup">Ongkir</span><span>${rp(p.ongkir)}</span></div>` : ''}</div></div>
      ${p.estimasi && !f ? html`<form id="f-final" class="kartu isi tumpuk" style="gap:12px;background:#FFF8E5;box-shadow:none"><h3 style="font-size:16px;font-weight:600">Tetapkan harga akhir</h3>${p.items.filter(x => x.dinamis).map(x => html`<label class="bd"><span>${x.nama} (per porsi${x.qty > 1 ? ', ' + x.qty + ' porsi' : ''})</span><input class="in" inputmode="numeric" data-b="${x.baris}" value="${x.harga}"></label>`)}<button class="tb p">Simpan Total Akhir</button></form>` : ''}
      ${p.bukti ? html`<div><h3 class="label" style="margin-bottom:8px">Bukti pembayaran</h3><button class="bukti" data-aksi="zoom" aria-label="Perbesar bukti pembayaran" id="w-bukti"><div class="kerangka" style="width:100%;height:220px"></div></button></div>` : ''}
      ${!f ? html`<div class="aksi-g utama">${tb}${p.status_bayar !== 'lunas' && !p.estimasi && p.metode_bayar === 'QRIS' ? html`<button class="tb ${p.bukti ? 'wa' : 'g'} besar" data-aksi="lunas" data-m="QRIS">${ik('badge-check')}${p.bukti ? 'Verifikasi Pembayaran' : 'Tandai Lunas QRIS'}</button>` : ''}</div>
      ${p.metode === 'antar' && p.status !== 'Sedang Diantar' ? html`<label class="bd"><span>Kurir</span><select class="in" id="pilih-kurir"><option value="">${T.kurir.length ? 'Tugaskan kurir…' : 'Belum ada kurir. Tambahkan di Akun Staf.'}</option>${T.kurir.map(k => { const n = T.pesanan.filter(x => x.kurir === k.email && x.status === 'Sedang Diantar').length; return html`<option value="${k.email}" ${k.email === p.kurir ? html`selected` : ''}>${k.nama}${n ? ' (mengantar ' + n + ')' : ''}</option>`; })}</select></label>` : p.metode === 'antar' ? html`<p class="kecil">${ik('bike')} Kurir: <b>${kur ? kur.nama : p.kurir}</b></p>` : ''}` : p.metode === 'antar' && p.kurir ? html`<p class="kecil redup">Kurir: ${kur ? kur.nama : p.kurir}</p>` : ''}
      <div class="aksi-g"><button class="tb g" data-aksi="cetak">${ik('printer')}Cetak</button>${!f && p.status_bayar !== 'lunas' && !p.estimasi && p.metode !== 'antar' ? html`<button class="tb g" data-aksi="lunas" data-m="Tunai">${ik('banknote')}Bayar Tunai</button>` : ''}${p.status_bayar === 'menunggu verifikasi' && !f ? html`<button class="tb m" data-aksi="tolak-bukti">Tolak Bukti</button>` : ''}${!f && p.status !== 'Sedang Diantar' ? html`<button class="tb m" data-aksi="batal">${ik('circle-x')}${p.status === 'Menunggu Konfirmasi' ? 'Tolak Pesanan' : 'Batalkan'}</button>` : ''}</div></div>`);
    $$('p .ik', el).forEach(x => { x.style.cssText = 'display:inline;vertical-align:-4px'; });
    if (p.bukti) tampilBukti(p);
    const ff = $('#f-final', el); if (ff) ff.onsubmit = e => { e.preventDefault(); const h = $$('[data-b]', ff).map(i => ({ baris: +i.dataset.b, harga: +i.value.replace(/\D/g, '') || 0 })); document.activeElement.blur(); const items = p.items.map(x => { const y = h.find(z => z.baris === x.baris); return y ? Object.assign({}, x, { harga: y.harga, sub: y.harga * x.qty }) : x; }), sub = items.reduce((a, x) => a + x.sub, 0); ubah(p.kode, { items, subtotal: sub, total: sub - p.diskon + p.ongkir, estimasi: false }, 'pesanan.final', { harga: h }, 'Total akhir disimpan'); };
    const sk = $('#pilih-kurir', el); if (sk) sk.onchange = () => { if (!sk.value) return; const k = T.kurir.find(x => x.email === sk.value); sk.blur(); ubah(p.kode, { kurir: sk.value }, 'pesanan.kurir', { email: sk.value }, k.nama + ' ditugaskan'); };
  }
  const peta = p => p.maps || 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(p.alamat + ' ' + p.area);
  async function tampilBukti(p) {
    const c = T.bukti[p.kode], pas = g => { const w = $('#w-bukti'); if (w && T.pilih === p.kode) isi(w, html`<img src="${g}" alt="Bukti pembayaran ${p.kode}"><span class="len">${ik('zoom-in')}Perbesar</span>`); };
    if (c && (c.d === p.diperbarui || p.status_bayar !== 'menunggu verifikasi')) return pas(c.g);
    try { const r = await baca('pesanan.bukti', { kode: p.kode, d: p.diperbarui }, opt()); T.bukti[p.kode] = { d: p.diperbarui, g: r.gambar }; pas(r.gambar); } catch (e) { const w = $('#w-bukti'); if (w) isi(w, html`<span class="kecil redup">${e.message}</span>`); }
  }
  AKSI.zoom = () => { const c = T.bukti[T.pilih], p = T.pesanan.find(x => x.kode === T.pilih); if (c) dialog(html`${kepala('Bukti ' + T.pilih)}<div class="badan" style="justify-items:center"><p>Nominal yang harus cocok: <b>${rp(p.total)}</b></p><img src="${c.g}" alt="Bukti pembayaran" style="max-height:66dvh"></div>`, { label: 'Bukti pembayaran', kelas: 'lebar' }); };
  AKSI.ke = el => { const s = el.dataset.s, p = T.pesanan.find(x => x.kode === T.pilih); if (s === 'Selesai' && p.status_bayar !== 'lunas') return roti('Catat pembayaran dulu (QRIS atau tunai)', 'galat'); ubah(p.kode, { status: s, riwayat: p.riwayat.concat([[s, '']]) }, 'pesanan.status', { ke: s, dari: p.status }, p.kode + ': ' + s); };
  AKSI.lunas = el => { const p = T.pesanan.find(x => x.kode === T.pilih); ubah(p.kode, { status_bayar: 'lunas', metode_bayar: el.dataset.m }, 'pesanan.bayar', { aksi: 'lunas', metode: el.dataset.m }, 'Pembayaran ' + rp(p.total) + ' lunas'); };
  AKSI['tolak-bukti'] = async () => { const k = T.pilih; if (await tanya('Tolak bukti', 'Bukti pembayaran ini akan dihapus dan pelanggan diminta mengunggah ulang.', 'Tolak Bukti', { bahaya: 1 })) ubah(k, { status_bayar: 'belum', bukti: false }, 'pesanan.bayar', { aksi: 'tolak' }, 'Bukti ditolak'); };
  AKSI.batal = async () => { const k = T.pilih, p = T.pesanan.find(x => x.kode === k), r = await tanya(p.status === 'Menunggu Konfirmasi' ? 'Tolak pesanan' : 'Batalkan pesanan', 'Pesanan ' + k + ' atas nama ' + p.nama + ' akan dibatalkan.' + (p.status_bayar === 'lunas' ? ' Pembayaran sudah lunas, kembalikan dana secara manual.' : ''), 'Ya, Batalkan', { bahaya: 1, isian: 'Alasan (terlihat di catatan)' }); if (r) ubah(k, { status: 'Dibatalkan' }, 'pesanan.status', { ke: 'Dibatalkan', dari: p.status, alasan: r.isian }, 'Pesanan dibatalkan'); };
  AKSI.cetak = () => cetak(T.pesanan.find(x => x.kode === T.pilih));
  async function cetak(p) {
    try { await R.muatStruk(); StrukPrinter.pasang(T.printer); const k = T.kurir.find(x => x.email === p.kurir), m = T.struk, pil = m.filter(x => x.jenis !== 'RESI' || p.metode === 'antar').map(x => ({ jenis: x.jenis, nama: x.nama, isi: x.isi })); StrukUI.pratinjau({ pilihan: pil, data: StrukUI.dataPesanan(p, B.set, R.alamatSitus(), k && k.nama), nomor: p.kode, wa: p.no_hp }); } catch (e) { gagal(e); }
  }
  R.cetak = cetak;

  /* ================= kas ================= */
  function kas() { const t = hariIni(), r = { tunai: 0, qris: 0, rinci: {}, belum: 0, nBelum: 0 }; T.pesanan.filter(p => p.waktu.slice(0, 10) === t && p.status !== 'Dibatalkan').forEach(p => { if (p.status_bayar !== 'lunas') { r.belum += p.total; r.nBelum++; return; } const x = r.rinci[p.metode_bayar] = r.rinci[p.metode_bayar] || { n: 0, o: 0 }; x.n++; x.o += p.total; if (p.metode_bayar === 'QRIS') r.qris += p.total; else r.tunai += p.total; }); return r; }
  function halKas() {
    const k = kas(), n = Object.values(k.rinci).reduce((a, x) => a + x.n, 0); R.alat(html`<button class="tb l" onclick="window.print()">${ik('printer')}Cetak</button>`);
    isi('#sf-isi', html`<div class="tumpuk"><div class="stat"><div class="kartu"><small>Total lunas</small><b>${rp(k.tunai + k.qris)}</b><small>${n} pesanan</small></div><div class="kartu"><small>Tunai + COD</small><b>${rp(k.tunai)}</b><small>Uang fisik yang harus ada</small></div><div class="kartu"><small>QRIS / transfer</small><b>${rp(k.qris)}</b><small>Cocokkan dengan mutasi</small></div><div class="kartu"><small>Belum lunas</small><b>${rp(k.belum)}</b><small>${k.nBelum} pesanan</small></div></div><section class="kartu tbl"><table><thead><tr><th>Metode</th><th class="n">Jumlah</th><th class="n">Total</th></tr></thead><tbody>${['Tunai', 'COD', 'QRIS'].map(m => html`<tr><td>${m}</td><td class="n">${(k.rinci[m] || { n: 0 }).n}</td><td class="n">${rp((k.rinci[m] || { o: 0 }).o)}</td></tr>`)}</tbody></table></section><p class="kecil redup">Dihitung dari pesanan bertanggal ${tgl(hariIni())} yang sudah lunas dan tidak dibatalkan.</p></div>`);
  }

  /* ================= walk-in ================= */
  const W = { kat: 'Semua', q: '', items: [], nama: '', hp: '', catatan: '', bayar: 'Tunai', uang: '', langsung: false, voucher: null };
  const kePublik = m => ({ id: m.id, nama: m.nama, kat: m.kategori, harga: m.harga, dinamis: m.tipe_harga === 'dinamis', desk: m.deskripsi, foto: m.foto_url, habis: m.status === 'habis', best: m.best_seller === 'YA', pedas: m.pakai_level_pedas === 'YA', topping: m.tipe_harga === 'dinamis' ? String(m.topping).split(/[;\n]/).map(x => { const i = x.lastIndexOf(':'); return i < 1 ? null : { n: x.slice(0, i).trim(), h: +x.slice(i + 1).replace(/\D/g, '') || 0 }; }).filter(Boolean) : [] });
  R.kePublik = kePublik;
  const totW = () => { const s = W.items.reduce((a, x) => a + x.h * x.it.qty, 0); let d = 0; if (W.voucher && s >= W.voucher.min) { d = W.voucher.tipe === 'persen' ? Math.floor(s * W.voucher.nilai / 100) : W.voucher.nilai; if (W.voucher.maks) d = Math.min(d, W.voucher.maks); d = Math.min(d, s); } return { s, d, t: s - d }; };
  function halWalkin() {
    const kat = ['Semua', 'Makanan', 'Minuman', 'Promo'].filter(k => k === 'Semua' || T.menu.some(m => m.kategori === k)); R.alat('');
    isi('#sf-isi', html`<div class="pos"><div class="tumpuk" style="gap:12px"><div class="alat"><div class="cari">${ik('search')}<label class="sr" for="q-w">Cari menu</label><input class="in" id="q-w" type="search" placeholder="Cari menu" value="${W.q}"></div><div class="gulir" style="margin:0;padding:0">${kat.map(k => html`<button class="chip" data-aksi="w-kat" data-k="${k}" aria-pressed="${k === W.kat ? 'true' : 'false'}">${k}</button>`)}</div></div><div class="pos-m" id="pos-m"></div></div><section class="kr2 kartu isi" id="w-panel" aria-label="Pesanan walk-in"></section></div><div class="mengambang" id="w-bar" style="bottom:calc(62px + env(safe-area-inset-bottom))"></div>`);
    $('#q-w').oninput = e => { W.q = e.target.value; gridW(); }; gridW(); panelW();
  }
  function gridW() { const q = W.q.trim().toLowerCase(); isi('#pos-m', T.menu.filter(m => (W.kat === 'Semua' || m.kategori === W.kat) && (!q || m.nama.toLowerCase().includes(q))).map(m => html`<button class="kartu pos-b" data-aksi="w-tambah" data-id="${m.id}" ${m.status === 'habis' ? html`disabled` : ''}><b>${m.nama}</b><span class="kecil ${m.status === 'habis' ? 'redup' : 'harga'}">${m.status === 'habis' ? 'Habis' : (m.tipe_harga === 'dinamis' ? 'mulai ' : '') + rp(m.harga)}</span></button>`)); }
  AKSI['w-kat'] = el => { W.kat = el.dataset.k; $$('[data-aksi=w-kat]').forEach(x => x.setAttribute('aria-pressed', x === el)); gridW(); };
  AKSI['w-tambah'] = el => { const m = kePublik(T.menu.find(x => x.id === el.dataset.id)), ad = R.json('add_on_daftar', []).filter(a => a.untuk === 'Semua' || a.untuk === m.kat || m.kat === 'Promo'), masuk = (it, h) => { const s = x => JSON.stringify([x.id, x.level, x.addon, x.topping, x.harga, x.catatan]), a = W.items.find(x => s(x.it) === s(it)); if (a) a.it.qty += it.qty; else W.items.push({ u: uid(), it, h, nama: m.nama, ad }); panelW(); }; if (m.pedas || m.dinamis) R.lembarMenu(m, masuk, { kasir: true, addon: ad }); else masuk({ id: m.id, qty: 1, level: '', addon: [], topping: [], catatan: '' }, m.harga); };
  function isiPanelW() {
    const t = totW(), u = +String(W.uang).replace(/\D/g, '') || 0;
    return html`<div class="tumpuk" style="gap:12px"><h2 class="j3">Pesanan</h2>${W.items.length ? html`<div>${W.items.map(x => html`<div class="pos-k" data-u="${x.u}"><div><b style="font-weight:600">${x.nama}</b><p class="mini redup">${[x.it.level, ...x.it.topping.map(y => y.n + ' ×' + y.q), ...x.it.addon.map(i => (x.ad.find(a => a.id === i) || {}).nama), x.it.catatan].filter(Boolean).join(', ')}</p><span class="kecil">${rp(x.h * x.it.qty)}</span></div><span class="langkah kcl"><button type="button" data-aksi="w-qty" data-n="-1" aria-label="Kurangi ${x.nama}">${ik(x.it.qty > 1 ? 'minus' : 'trash-2')}</button><output>${x.it.qty}</output><button type="button" data-aksi="w-qty" data-n="1" aria-label="Tambah ${x.nama}">${ik('plus')}</button></span></div>`)}</div>
      <label class="bd"><span>Nama / nomor meja <small>(opsional)</small></span><input class="in" data-w="nama" maxlength="80" value="${W.nama}" placeholder="Meja 4"></label><details ${W.hp || W.catatan || W.voucher ? html`open` : ''}><summary>No. HP, catatan, voucher</summary><div class="tumpuk" style="gap:10px;padding-top:6px"><label class="bd"><span>No. HP <small>(untuk kirim struk)</small></span><input class="in" data-w="hp" inputmode="tel" value="${W.hp}"></label><label class="bd"><span>Catatan</span><input class="in" data-w="catatan" maxlength="300" value="${W.catatan}"></label>
      <div style="display:flex;gap:8px"><label class="sr" for="w-vc">Voucher</label><input class="in" id="w-vc" placeholder="Voucher" value="${W.voucher ? W.voucher.kode : ''}"><button class="tb l" data-aksi="w-voucher">Pakai</button></div></div></details>
      <div class="hitung"><div><span class="redup">Subtotal</span><span>${rp(t.s)}</span></div>${t.d ? html`<div><span class="redup">Diskon ${W.voucher.kode}</span><span>−${rp(t.d)}</span></div>` : ''}<div class="tot"><span>Total</span><b class="angka">${rp(t.t)}</b></div></div>
      <div class="dua" role="radiogroup" aria-label="Pembayaran">${[['Tunai', 'banknote'], ['QRIS', 'qr-code']].map(x => html`<button class="chip" role="radio" data-aksi="w-bayar" data-v="${x[0]}" aria-checked="${W.bayar === x[0] ? 'true' : 'false'}" aria-pressed="${W.bayar === x[0] ? 'true' : 'false'}">${ik(x[1])}${x[0]}</button>`)}</div>
      ${W.bayar === 'Tunai' ? html`<label class="bd"><span>Uang diterima</span><input class="in" data-w="uang" inputmode="numeric" value="${W.uang}" placeholder="${t.t}"></label><div class="chips">${[...new Set([t.t, ...[20000, 50000, 100000].filter(x => x > t.t)])].map(x => html`<button class="chip" data-aksi="w-uang" data-v="${x}">${x === t.t ? 'Uang pas' : rp(x)}</button>`)}</div><p id="w-kembali" class="kecil" aria-live="polite">${u ? (u >= t.t ? html`Kembalian <b>${rp(u - t.t)}</b>` : html`<span class="salah">Kurang ${rp(t.t - u)}</span>`) : ''}</p>` : html`<p class="kecil redup">Pastikan pembayaran QRIS sudah masuk sebelum menyimpan.</p>`}
      <label class="sak"><input type="checkbox" data-w="langsung" ${W.langsung ? html`checked` : ''}>Langsung selesai (tanpa antre dapur)</label><button class="tb p besar penuh" data-aksi="w-simpan">Bayar & Simpan</button>` : html`<div class="kosong" style="padding:28px 8px">${ik('shopping-bag')}<p>Ketuk menu untuk menambahkan.</p></div>`}</div>`;
  }
  let dlgW = null;
  function panelW() { const n = W.items.reduce((a, x) => a + x.it.qty, 0), w = dlgW ? $('#w-dlg') : null; isi('#w-panel', dlgW ? '' : isiPanelW()); if (w) { if (!n) dlgW.close(); else isi(w, isiPanelW()); } isi('#w-bar', n && !luas.matches ? html`<button class="tb p besar penuh" data-aksi="w-buka"><span>${n} item</span><span>Bayar ${rp(totW().t)}</span></button>` : ''); }
  AKSI['w-buka'] = () => { dlgW = dialog(html`${kepala('Walk-in')}<div class="badan" id="w-dlg"></div>`, { label: 'Pesanan walk-in', tutup: () => { dlgW = null; } }); panelW(); };
  AKSI['w-qty'] = el => { const x = W.items.find(y => y.u === el.closest('[data-u]').dataset.u); x.it.qty += +el.dataset.n; if (x.it.qty < 1) W.items = W.items.filter(y => y !== x); panelW(); };
  AKSI['w-bayar'] = el => { W.bayar = el.dataset.v; panelW(); }; AKSI['w-uang'] = el => { W.uang = el.dataset.v; panelW(); };
  AKSI['w-voucher'] = async el => { const k = $('#w-vc', el.closest('.tumpuk')).value.trim(); if (!k) { W.voucher = null; return panelW(); } el.disabled = true; try { W.voucher = await baca('voucher.cek', { kode: k, subtotal: totW().s }); roti('Voucher ' + W.voucher.kode + ' dipakai'); } catch (e) { W.voucher = null; gagal(e); } panelW(); };
  document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.w; if (!k) return; W[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; if (k === 'uang') { const t = totW().t, u = +W.uang.replace(/\D/g, '') || 0; isi($('#w-kembali', e.target.closest('.tumpuk')), u ? (u >= t ? html`Kembalian <b>${rp(u - t)}</b>` : html`<span class="salah">Kurang ${rp(t - u)}</span>`) : ''); } });
  AKSI['w-simpan'] = async el => {
    const t = totW(), u = +String(W.uang).replace(/\D/g, '') || 0; if (W.bayar === 'Tunai' && u && u < t.t) return roti('Uang diterima kurang', 'galat'); if (W.hp && !R.hp62(W.hp)) return roti('Nomor HP tidak valid', 'galat');
    el.disabled = true; el.textContent = 'Menyimpan…'; W.idem = W.idem || uid();
    try { const r = await tulis('pesanan.walkin', { idem: W.idem, items: W.items.map(x => x.it), nama: W.nama, no_hp: W.hp, catatan: W.catatan, voucher: t.d ? W.voucher.kode : '', metode_bayar: W.bayar, langsung: W.langsung }, opt()); if (!T.pesanan.some(p => p.kode === r.kartu.kode)) T.pesanan.push(r.kartu); Object.assign(W, { items: [], nama: '', hp: '', catatan: '', uang: '', voucher: null, idem: '' }); if (dlgW) dlgW.close(); panelW(); judulTunggu(); roti(r.kartu.kode + ' tersimpan' + (u > t.t ? '. Kembalian ' + rp(u - t.t) : '')); cetak(r.kartu); }
    catch (e) { el.disabled = false; el.textContent = 'Bayar & Simpan'; gagal(e); }
  };

  /* ================= kurir ================= */
  function halTugas() {
    const a = T.pesanan.filter(p => !FINAL(p.status)).sort((x, y) => (y.status === 'Sedang Diantar') - (x.status === 'Sedang Diantar') || x.waktu.localeCompare(y.waktu)), s = T.pesanan.filter(p => p.status === 'Selesai'), cod = s.filter(p => p.metode_bayar === 'COD').reduce((t, p) => t + p.total, 0);
    R.alat(html`<button class="tbi b" data-aksi="bunyi" aria-label="Bunyi notifikasi" aria-pressed="${T.bunyi ? 'true' : 'false'}">${ik(T.bunyi ? 'volume-2' : 'volume-x')}</button>`);
    isi('#sf-isi', html`<div class="tugas">${a.length ? a.map(p => html`<article class="kartu ${p._t ? 'mngg' : ''}"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:17px">${p.kode}</b>${R.lencanaStatus(p.status)}</div><div><b>${p.nama}</b><p class="alm">${p.alamat}</p><p class="kecil redup">${p.area}</p></div>${p.catatan ? html`<div class="catat awas">${ik('info')}<span>${p.catatan}</span></div>` : ''}<div class="tagih ${p.status_bayar === 'lunas' ? 'ln' : 'cod'}">${ik(p.status_bayar === 'lunas' ? 'badge-check' : 'banknote')}${p.status_bayar === 'lunas' ? 'LUNAS' : p.metode_bayar === 'COD' ? 'COD — Tagih ' + rp(p.total) : 'QRIS belum diverifikasi kasir'}</div><div class="dua"><a class="tb g" href="${peta(p)}" target="_blank" rel="noopener">${ik('navigation')}Peta</a><a class="tb wa" href="${wa(p.no_hp, 'Halo ' + p.nama + ', saya kurir ' + B.set.nama_warung + ' untuk pesanan ' + p.kode + '.')}" target="_blank" rel="noopener">${ik('message-circle')}WhatsApp</a></div><details><summary>Isi pesanan (${p.items.reduce((x, y) => x + y.qty, 0)} item)</summary><ul class="kecil">${p.items.map(x => html`<li>${x.qty}× ${x.nama}${x.level ? ' — ' + x.level : ''}</li>`)}</ul></details>${p.status === 'Menunggu Kurir' ? html`<button class="tb p penuh" data-aksi="kurir-ke" data-k="${p.kode}" data-s="Sedang Diantar">${ik('bike')}Mulai Antar</button>` : html`<button class="tb p penuh" data-aksi="kurir-ke" data-k="${p.kode}" data-s="Selesai">${ik('circle-check')}Pesanan Diterima</button>`}</article>`) : html`<div class="kartu"><div class="kosong">${ik('bike')}<h2 class="j3">Belum ada tugas antar</h2><p>Tugas baru muncul otomatis dan berbunyi.</p></div></div>`}${s.length ? html`<section class="kartu"><h2 style="font-size:17px;font-weight:600">Selesai hari ini (${s.length})</h2><p>Uang COD yang harus disetor: <b>${rp(cod)}</b></p>${s.map(p => html`<div class="baris-pesanan"><span><b style="font-weight:600">${p.kode}</b><br><small class="redup">${p.nama}</small></span><span class="kecil">${p.metode_bayar === 'COD' ? rp(p.total) : 'Lunas QRIS'}</span></div>`)}</section>` : ''}</div>`);
  }
  AKSI['kurir-ke'] = async el => {
    const p = T.pesanan.find(x => x.kode === el.dataset.k), s = el.dataset.s; let uang = false;
    if (s === 'Selesai' && p.status_bayar !== 'lunas') { if (p.metode_bayar !== 'COD') return roti('Minta kasir memverifikasi QRIS dulu', 'galat'); if (!await tanya('Uang sudah diterima?', 'Pastikan Anda sudah menerima ' + rp(p.total) + ' tunai dari ' + p.nama + '.', 'Ya, Sudah Diterima')) return; uang = true; }
    ubah(p.kode, Object.assign({ status: s }, uang ? { status_bayar: 'lunas' } : {}), 'kurir.status', { ke: s, uang }, s === 'Selesai' ? 'Pesanan selesai' : 'Selamat mengantar');
  };
})();
