/* publik.js — beranda, menu, keranjang & checkout, lacak pesanan, berita. */
(function () {
  'use strict';
  const R = window.RFD, { html, ik, $, $$, isi, rp, tgl, jam, lalu, hp62, wa, uid, simpan, baca, tulis, roti, gagal, dialog, AKSI, foto, B, json, ya, toko } = R;
  const app = () => $('#app'), S = { rute: [], kat: 'Semua', cari: '', katB: 'Semua', cariB: '', halB: 1, testi: 0 };
  const menuId = id => B.menu.find(m => m.id === id);
  const ikonKat = m => /kopi|teh|jeruk|es |jus/i.test(m.nama) || m.kat === 'Minuman' ? 'cup-soda' : /mie|seblak|bakso|soto/i.test(m.nama) ? 'soup' : 'utensils';
  const adaWa = () => !!B.set.no_wa_admin;
  const merek = () => html`<span class="bulat">${B.set.logo_url ? html`<img src="${R.urlFoto(B.set.logo_url, 160)}" alt="">` : ik('leaf')}</span><span><b>${B.set.nama_warung}</b><small>${B.set.tagline}</small></span>`;
  const daun = k => html`<svg class="daun ${k || ''}" viewBox="0 0 120 120" aria-hidden="true" fill="currentColor"><path d="M60 116C58 84 62 60 78 36c2 30-2 54-18 80Z"/><path d="M60 112C44 92 22 82 4 82c12 20 32 32 56 30Z" opacity=".8"/><path d="M61 108c12-20 32-32 54-34-10 22-30 34-54 34Z" opacity=".85"/><path d="M58 92C42 74 34 52 36 24c18 16 26 40 22 68Z" opacity=".65"/><path d="M63 84c6-24 20-42 42-54 0 24-16 44-42 54Z" opacity=".6"/></svg>`;
  const bintang = n => html`<span class="bintang" role="img" aria-label="${n} dari 5 bintang">${[1, 2, 3, 4, 5].map(i => ik('star', i <= n ? 'penuhi' : 'penuhi mati'))}</span>`;

  /* ================= kerangka ================= */
  const MENU_NAV = [['#/', 'Beranda', 'house'], ['#/menu', 'Menu', 'utensils'], ['#/tentang', 'Tentang', 'leaf'], ['#/berita', 'Berita', 'newspaper'], ['#/lacak', 'Lacak Pesanan', 'bike'], ['#/kontak', 'Kontak', 'phone']];
  const kiniDi = h => (h === '#/' ? !S.rute[0] : S.rute[0] === h.slice(2)) ? R.html`aria-current="page"` : '';
  function nav() {
    const t = toko(), n = jumlah();
    isi('#nav', html`<div class="wadah"><a class="merek" href="#/" aria-label="${B.set.nama_warung}, ke beranda">${merek()}</a>
      <nav aria-label="Navigasi utama">${MENU_NAV.map(m => html`<a href="${m[0]}" ${kiniDi(m[0])}>${m[1]}</a>`)}</nav>
      <div class="kanan">${t.teks ? html`<span class="status-toko ${t.buka ? '' : 'tutup'}"><i></i>${t.teks}</span>` : ''}
        <button class="tbi" data-aksi="buka-cari" aria-label="Cari menu">${ik('search')}</button>
        <a class="tbi" href="#/keranjang" aria-label="Keranjang, ${n} item">${ik('shopping-bag')}<span class="lencana" id="lencana" ${n ? '' : html`hidden`}>${n}</span></a>
        <a class="tb p pesan" href="#/menu">Pesan Sekarang</a>
        <button class="tbi burger" data-aksi="laci" aria-label="Buka navigasi">${ik('menu')}</button></div></div>`);
  }
  AKSI['buka-cari'] = () => { S.fokusCari = true; if (S.rute[0] === 'menu') { $('#cari-menu').focus(); } else location.hash = '#/menu'; };
  AKSI.laci = () => {
    const t = toko(), l = document.createElement('div'); l.className = 'laci'; l.setAttribute('role', 'dialog'); l.setAttribute('aria-label', 'Navigasi'); l.setAttribute('aria-modal', 'true');
    isi(l, html`<div class="tirai" data-aksi="tutup-laci"></div><div class="panel"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">${t.teks ? html`<span class="status-toko ${t.buka ? '' : 'tutup'}"><i></i>${t.teks}</span>` : html`<span></span>`}<button class="tbi" data-aksi="tutup-laci" aria-label="Tutup navigasi">${ik('x')}</button></div>${MENU_NAV.map(m => html`<a class="mn" href="${m[0]}" ${kiniDi(m[0])}>${ik(m[2])}${m[1]}</a>`)}<a class="tb p penuh" style="margin-top:14px" href="#/menu">Pesan Sekarang</a></div>`);
    document.body.appendChild(l); $('button', l).focus();
    l.addEventListener('click', e => { if (e.target.closest('a')) l.remove(); }); l.addEventListener('keydown', e => { if (e.key === 'Escape') l.remove(); });
  };
  AKSI['tutup-laci'] = el => el.closest('.laci').remove();

  function kaki() {
    const s = B.set, j = json('jam_buka', {}), sama = R.HARI.every(h => JSON.stringify(j[h]) === JSON.stringify(j.senin));
    const urut = ['senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu', 'minggu'], jm = x => !x ? '' : x.libur ? 'Libur' : x.buka + '–' + x.tutup;
    isi('#kaki', html`${daun('ki')}${daun('ka')}<div class="wadah"><div class="atas">
      <div class="tumpuk" style="justify-items:start"><div class="merek">${merek()}</div>${s.alamat ? html`<p class="redup kecil">${s.alamat}${s.maps_url ? html` <a href="${s.maps_url}" target="_blank" rel="noopener" style="text-decoration:underline">Lihat peta</a>` : ''}</p>` : ''}${adaWa() ? html`<a class="tb trans" href="${wa(s.no_wa_admin, 'Halo ' + s.nama_warung + ', saya mau bertanya.')}" target="_blank" rel="noopener">${ik('message-circle')}Chat WhatsApp</a>` : ''}
        <div class="sos">${[['instagram_url', 'instagram', 'Instagram'], ['facebook_url', 'facebook', 'Facebook'], ['tiktok_url', 'music-2', 'TikTok']].filter(x => s[x[0]]).map(x => html`<a class="tbi" href="${s[x[0]]}" target="_blank" rel="noopener" aria-label="${x[2]}">${ik(x[1])}</a>`)}</div></div>
      <div class="tumpuk"><h2 style="font-size:17px;font-weight:600">Jam buka</h2>${j.senin ? html`<div class="jam redup">${sama ? html`<span>Setiap hari</span><span>${jm(j.senin)} WIB</span>` : urut.map(h => html`<span style="text-transform:capitalize">${h}</span><span>${jm(j[h])}</span>`)}</div>` : html`<div class="kerangka" style="height:20px;opacity:.15"></div>`}</div>
      <div class="tumpuk"><h2 style="font-size:17px;font-weight:600">Info promo</h2><p class="redup kecil">Dapatkan kabar menu baru dan penawaran lewat email.</p><form id="f-langganan"><label class="sr" for="em-l">Email Anda</label><input class="in" id="em-l" type="email" required placeholder="Email Anda" autocomplete="email"><button class="tb">Langganan</button></form></div></div>
      <div class="bawah redup"><span>© ${new Date().getFullYear()} ${s.nama_warung}</span><nav aria-label="Tautan kebijakan"><a href="#/privasi">Kebijakan Privasi</a><a href="#/syarat">Syarat & Ketentuan</a><a href="#/lacak">Lacak Pesanan</a></nav></div></div>`);
    $('#f-langganan').onsubmit = e => { e.preventDefault(); const i = $('#em-l'), v = i.value; i.value = ''; roti('Terima kasih, email Anda dicatat'); tulis('langganan', { email: v }).catch(x => { i.value = v; gagal(x); }); };
  }

  /* ================= keranjang ================= */
  let K = simpan.baca('keranjang', []); if (!Array.isArray(K)) K = [];
  const jumlah = () => K.reduce((a, x) => a + x.qty, 0);
  const addonUntuk = m => json('add_on_daftar', []).filter(a => a.untuk === 'Semua' || a.untuk === m.kat || m.kat === 'Promo');
  function hargaSatuan(it, m) { // cermin dari hitung_() di server; angka final tetap dari server
    m = m || menuId(it.id); if (!m) return 0;
    let h = m.harga;
    if (m.dinamis) { const t = it.topping || []; t.forEach(x => { const y = m.topping.find(z => z.n === x.n); if (y) h += y.h * x.q; }); if (!t.length && it.est) h = Math.min(200000, Math.max(m.harga, it.est)); }
    const ad = addonUntuk(m); (it.addon || []).forEach(id => { const a = ad.find(x => x.id === id); if (a) h += a.harga; });
    return h;
  }
  const rincian = it => { const m = menuId(it.id) || {}, ad = m.id ? addonUntuk(m) : []; return [it.level, ...(it.topping || []).map(t => t.n + (t.q > 1 ? ' ×' + t.q : '')), ...(it.addon || []).map(id => (ad.find(a => a.id === id) || {}).nama), it.catatan && '“' + it.catatan + '”'].filter(Boolean).join(' • '); };
  function diskon(v, sub) { if (!v || sub < v.min) return 0; let p = v.tipe === 'persen' ? Math.floor(sub * Math.min(100, v.nilai) / 100) : v.nilai; if (v.maks > 0) p = Math.min(p, v.maks); return Math.max(0, Math.min(p, sub)); }
  function total() {
    const sub = K.reduce((a, x) => a + hargaSatuan(x) * x.qty, 0), ar = json('tarif_ongkir', []).find(a => a.id === C.area), ong = C.metode === 'antar' && ar ? ar.tarif : 0, d = diskon(C.voucher, sub);
    return { sub, ong, d, total: sub - d + ong, est: K.some(x => (menuId(x.id) || {}).dinamis) };
  }
  function simpanK() { simpan.tulis('keranjang', K); const l = $('#lencana'); if (l) { const n = jumlah(); l.textContent = n; l.hidden = !n; l.parentElement.setAttribute('aria-label', 'Keranjang, ' + n + ' item'); l.classList.remove('lompat'); void l.offsetWidth; l.classList.add('lompat'); } ambang(); }
  function tambah(it) {
    const sidik = x => JSON.stringify([x.id, x.level, x.addon, x.topping, x.est, x.catatan]), a = K.find(x => sidik(x) === sidik(it));
    if (a) a.qty = Math.min(99, a.qty + it.qty); else K.push(Object.assign({ uid: uid() }, it));
    simpanK(); roti((menuId(it.id) || {}).nama + ' masuk keranjang');
  }
  function ambang() { // bilah keranjang mengambang di halaman menu
    const el = $('#ambang'); if (!el) return; const n = jumlah();
    isi(el, n ? html`<a class="tb p besar penuh" href="#/keranjang"><span style="display:flex;gap:10px;align-items:center">${ik('shopping-bag')}${n} item</span><span>${rp(K.reduce((a, x) => a + hargaSatuan(x) * x.qty, 0))} ${ik('arrow-right')}</span></a>` : '');
    $$('.mengambang a>span:last-child', el.parentNode).forEach(s => { s.style.cssText = 'display:flex;gap:8px;align-items:center'; });
  }

  /* ================= kartu & lembar menu ================= */
  const kartuMenu = m => html`<article class="kartu km ${m.habis ? 'habis' : ''}">${foto(m.foto, m.nama, { ikon: ikonKat(m), w: 480, dalam: html`<div class="tanda">${m.best ? html`<span class="len kuning">Best Seller</span>` : ''}${m.kat === 'Promo' ? html`<span class="len merah">Promo</span>` : ''}</div>${m.habis ? html`<div class="tutup"><span class="len" style="background:#fff">Habis</span></div>` : ''}` })}
    <div class="isi-km"><h3>${m.habis ? m.nama : html`<button data-aksi="lihat-menu" data-id="${m.id}">${m.nama}</button>`}</h3><div class="bwh"><span class="${m.habis ? 'redup' : 'harga'}">${m.dinamis ? html`<span class="mini redup" style="font-weight:400">mulai </span>` : ''}${rp(m.harga)}</span><button class="tbi p" data-aksi="cepat" data-id="${m.id}" aria-label="Tambah ${m.nama}" ${m.habis ? html`disabled` : ''}>${ik('plus')}</button></div></div></article>`;
  AKSI['lihat-menu'] = el => lembarMenu(menuId(el.dataset.id), it => tambah(it));
  AKSI.cepat = el => { const m = menuId(el.dataset.id); if (m.pedas || m.dinamis) return lembarMenu(m, it => tambah(it)); tambah({ id: m.id, qty: 1, level: '', addon: [], topping: [], catatan: '' }); };

  const LV = ['Tidak Pedas', 'Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5'];
  /* Lembar pilihan menu. Dipakai juga oleh kasir (o.kasir) */
  function lembarMenu(m, selesai, o) {
    o = o || {}; const it = Object.assign({ id: m.id, qty: 1, level: m.pedas ? '' : '', addon: [], topping: [], est: 0, catatan: '' }, o.awal), ad = o.addon || addonUntuk(m);
    const harga = () => { let h = m.harga; if (m.dinamis) { if (o.kasir && it.harga !== undefined && it.harga !== '') h = +it.harga || 0; else { it.topping.forEach(t => { h += (m.topping.find(x => x.n === t.n) || {}).h * t.q; }); if (!it.topping.length && it.est) h = Math.min(200000, Math.max(m.harga, it.est)); } } it.addon.forEach(id => { h += (ad.find(a => a.id === id) || { harga: 0 }).harga; }); return h; };
    const d = dialog(html`<div class="badan"><div style="position:relative">${foto(m.foto, m.nama, { kelas: 'atas', ikon: ikonKat(m), w: 900, segera: true })}<button class="tbi tutup-x" data-aksi="tutup-dialog" aria-label="Tutup">${ik('x')}</button></div>
      <div style="display:flex;gap:14px;justify-content:space-between;align-items:start"><div><h2 class="j3">${m.nama}</h2>${m.desk ? html`<p class="redup kecil" style="margin-top:4px">${m.desk}</p>` : ''}</div><span class="harga" style="font-size:18px">${m.dinamis ? html`<small class="mini redup">mulai</small> ` : ''}${rp(m.harga)}</span></div>
      ${m.pedas ? html`<fieldset class="opsi" style="border:0;padding:0;margin:0"><legend class="kpl" style="width:100%;margin-bottom:10px;padding:0"><b>Level Pedas</b><span class="mini redup">Pilih 1</span></legend><div class="chips" id="lv">${LV.map(l => html`<button type="button" class="chip" data-lv="${l}" aria-pressed="${l === it.level ? 'true' : 'false'}">${l.replace('Level', 'Lv')}${l === 'Level 5' ? ik('flame') : ''}</button>`)}</div><p class="salah" id="lv-salah" hidden>Pilih level pedas dulu</p></fieldset>` : ''}
      ${m.dinamis ? html`<div class="opsi"><div class="kpl"><b>Pilih Topping</b><span class="mini redup">Harga mengikuti isian</span></div>${m.topping.map(t => html`<div class="brs" data-tp="${t.n}"><span>${t.n}<br><small class="redup">+${rp(t.h)}</small></span><span class="langkah kcl"><button type="button" data-t="-1" aria-label="Kurangi ${t.n}">${ik('minus')}</button><output>0</output><button type="button" data-t="1" aria-label="Tambah ${t.n}">${ik('plus')}</button></span></div>`)}
        ${o.kasir ? html`<label class="bd"><span>Harga akhir per porsi (kasir)</span><input class="in" id="hk" inputmode="numeric" placeholder="Kosongkan bila ikut topping"></label>` : html`<label class="bd" id="w-est"><span>Atau isi perkiraan harga per porsi</span><input class="in" id="est" inputmode="numeric" placeholder="Contoh: 12000"><small>Total masih estimasi, kasir mengonfirmasi harga akhir.</small></label>`}</div>` : ''}
      ${ad.length ? html`<div class="opsi"><div class="kpl"><b>Tambahan</b><span class="mini redup">Opsional</span></div>${ad.map(a => html`<label class="brs cek"><input type="checkbox" value="${a.id}" data-ad><span>${a.nama}</span><span class="redup kecil">+${rp(a.harga)}</span></label>`)}</div>` : ''}
      <label class="bd"><span>Catatan</span><textarea class="in" id="ct" maxlength="200" rows="2" placeholder="Contoh: sambal dipisah"></textarea></label></div>
      <div class="kakid"><span class="langkah"><button type="button" data-q="-1" aria-label="Kurangi jumlah">${ik('minus')}</button><output id="qt">1</output><button type="button" data-q="1" aria-label="Tambah jumlah">${ik('plus')}</button></span><button class="tb p besar" id="ok"></button></div>`, { label: m.nama });
    const baru = () => { $('#qt', d).textContent = it.qty; isi($('#ok', d), html`Tambah • ${m.dinamis && !o.kasir ? '± ' : ''}${rp(harga() * it.qty)}`); };
    d.addEventListener('click', e => {
      const q = e.target.closest('[data-q]'), l = e.target.closest('[data-lv]'), t = e.target.closest('[data-t]');
      if (q) { it.qty = Math.min(99, Math.max(1, it.qty + +q.dataset.q)); baru(); }
      if (l) { it.level = l.dataset.lv; $$('[data-lv]', d).forEach(x => x.setAttribute('aria-pressed', x === l)); $('#lv-salah', d).hidden = true; }
      if (t) { const b = t.closest('[data-tp]'), n = b.dataset.tp, y = it.topping.find(x => x.n === n), j = Math.min(20, Math.max(0, (y ? y.q : 0) + +t.dataset.t)); if (y) y.q = j; else if (j) it.topping.push({ n, q: j }); it.topping = it.topping.filter(x => x.q); $('output', b).textContent = j; b.classList.toggle('ada', j > 0); const w = $('#w-est', d); if (w) w.hidden = it.topping.length > 0; baru(); }
    });
    d.addEventListener('input', e => { if (e.target.dataset.ad !== undefined) it.addon = $$('[data-ad]:checked', d).map(x => x.value); if (e.target.id === 'est') it.est = +e.target.value.replace(/\D/g, '') || 0; if (e.target.id === 'hk') it.harga = e.target.value.replace(/\D/g, ''); baru(); });
    $('#ok', d).onclick = () => { if (m.pedas && !it.level) { const s = $('#lv-salah', d); s.hidden = false; $('#lv', d).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } it.catatan = $('#ct', d).value.trim(); if (it.topping.length) it.est = 0; const h = harga(); d.close(); selesai(it, h); };
    baru(); return d;
  }

  const gagalMuat = () => html`<div class="kartu kosong">${ik(S.galat.kode === 'CONFIG' || S.galat.kode === 'SETUP' ? 'settings' : 'wifi-off')}<h3 class="j3">Menu belum bisa dimuat</h3><p>${S.galat.message}</p><button class="tb p" data-aksi="muat-boot">Coba lagi</button></div>`;
  AKSI['muat-boot'] = el => { el.disabled = true; muatBoot(); };
  const muatBoot = () => R.segarkan().then(() => { S.galat = null; }, e => { if (B.siap || document.body.classList.contains('staf')) return; S.galat = e; arahkan(); });

  /* ================= beranda ================= */
  function beranda() {
    const s = B.set, t = toko(), judul = String(s.teks_hero).split('|').map((b, i) => html`${i ? html`<br>` : ''}${b.split(/(\*[^*]+\*)/).map(x => x[0] === '*' && x.length > 2 ? html`<em>${x.slice(1, -1)}</em>` : x)}`);
    const pop = B.menu.filter(m => m.best && !m.habis).concat(B.menu.filter(m => !m.best && !m.habis)).slice(0, 3), st = B.stat || {}, th = +s.tahun_berdiri, umur = th ? new Date().getFullYear() - th : 0;
    const angka = [umur > 0 && ['utensils', umur + '+', 'Tahun Pengalaman'], st.pelanggan > 0 && ['users', st.pelanggan.toLocaleString('id-ID'), 'Pelanggan'], st.rating > 0 && ['star', st.rating.toLocaleString('id-ID'), 'Rating dari ' + st.ulasan + ' ulasan'], B.menu.length > 0 && ['soup', B.menu.length, 'Pilihan Menu'], ['clock', (s.estimasi_menit || 15) + ' mnt', 'Perkiraan Siap']].filter(Boolean).slice(0, 3);
    isi(app(), html`
    <section class="hero"><div class="wadah"><div class="teks"><span class="label">${s.label_hero}</span><h1 class="j1 judul">${judul}<svg class="percik" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M6 16 10 4M16 22 28 10M20 32l14-4"/></svg></h1><p>${s.sub_hero}</p>
      <div class="aksi"><a class="tb p besar" href="#/menu">Pesan Sekarang ${ik('arrow-right')}</a>${t.teks ? html`<span class="status-toko ${t.buka ? '' : 'tutup'}"><i></i>${t.teks}</span>` : ''}</div>${!t.buka ? html`<p class="kecil">${ya('preorder_aktif') ? 'Anda tetap bisa memesan sekarang sebagai pre-order.' : 'Pemesanan online dibuka kembali saat jam buka.'}</p>` : ''}</div>
      <div class="gbr"><div class="bentuk"><img src="${R.urlFoto(s.hero_foto_url, 1200)}" ${s.hero_foto_url === 'img/hero.webp' ? html`srcset="img/hero-s.webp 640w, img/hero.webp 1100w" sizes="(min-width:900px) 53vw, 100vw"` : ''} alt="Hidangan andalan ${s.nama_warung}" fetchpriority="high"></div><span class="tunas">${ik('sprout')}</span></div></div></section>
    <section class="unggul wadah" aria-label="Keunggulan"><ul class="kartu">${[['leaf', 'Bahan Segar'], ['award', 'Rasa Juara'], ['wallet', 'Harga Bersahabat'], ['bike', 'Antar Cepat']].map(x => html`<li><span class="bl">${ik(x[0])}</span>${x[1]}</li>`)}</ul></section>
    <section class="bag populer"><div class="wadah"><div class="intro"><span class="label">Menu kami</span><h2 class="j2">Menu <em>Populer</em></h2><p class="redup">Hidangan yang paling sering dipesan, diracik dengan bumbu segar setiap hari.</p><a class="tb p" href="#/menu">Lihat Menu Lengkap ${ik('arrow-right')}</a></div><div class="rel3" ${S.galat && !B.siap ? html`style="display:block"` : ''}>${S.galat && !B.siap ? gagalMuat() : B.siap ? pop.map(kartuMenu) : [1, 2, 3].map(() => html`<div class="kartu km"><div class="kerangka" style="aspect-ratio:4/3;border-radius:14px"></div><div class="isi-km"><div class="kerangka" style="height:20px"></div><div class="kerangka" style="height:20px;width:50%"></div></div></div>`)}</div></div></section>
    <section class="bag tentang" id="tentang"><div class="wadah"><div class="gb">${foto(s.tentang_foto_url, 'Suasana ' + s.nama_warung, { w: 1000 })}${daun()}</div><div class="tx"><span class="label">Tentang ${s.nama_warung}</span><h2 class="j2">${s.tentang_judul}</h2><p class="redup" style="white-space:pre-line">${s.tentang_isi}</p>${s.maps_url ? html`<a class="tb g" href="${s.maps_url}" target="_blank" rel="noopener">${ik('map-pin')}Kunjungi Kami</a>` : ''}</div><ul class="angka3">${angka.map(a => html`<li><span class="bl">${ik(a[0])}</span><span><b class="angka">${a[1]}</b><small class="redup">${a[2]}</small></span></li>`)}</ul></div></section>
    ${ya('promo_aktif') && s.promo_judul ? html`<section class="bag promo"><div class="wadah"><div class="kotak"><div class="tx"><span class="label">${s.promo_label}</span><h2 class="j2">${s.promo_judul}</h2><a class="tb k besar" href="#/menu">Pesan Sekarang ${ik('arrow-right')}</a></div>${foto(s.promo_foto_url, '', { w: 1000, ikon: 'gift' })}</div></div></section>` : ''}
    ${B.ulasan.length ? html`<section class="bag testi" style="padding-top:0"><div class="wadah"><div class="tumpuk"><span class="label">Testimoni</span><h2 class="j2">Kata <em>Pelanggan</em> Kami</h2></div><div class="kartu isi" id="testi" aria-live="polite"></div></div></section>` : ''}
    ${B.berita.length ? html`<section class="bag" style="padding-top:0"><div class="wadah"><div class="kepala-bag"><div><span class="label">Berita & pengumuman</span><h2 class="j2">Kabar <em>Terbaru</em></h2></div><a class="taut" href="#/berita">Semua berita ${ik('arrow-right')}</a></div><div class="kisi-b">${B.berita.slice(0, 3).map(kartuBerita)}</div></div></section>` : ''}`);
    testi();
  }
  function testi() { const el = $('#testi'); if (!el) return; const n = B.ulasan.length, u = B.ulasan[S.testi = (S.testi + n) % n]; isi(el, html`<span class="inisial" aria-hidden="true">${u.nama[0]}</span><blockquote><p>“${u.isi}”</p><footer class="kecil"><b>${u.nama}</b></footer>${bintang(u.bintang)}</blockquote>${n > 1 ? html`<div class="pan"><button class="tbi b" data-aksi="testi" data-n="-1" aria-label="Ulasan sebelumnya">${ik('arrow-left')}</button><button class="tbi p" data-aksi="testi" data-n="1" aria-label="Ulasan berikutnya">${ik('arrow-right')}</button></div>` : ''}`); }
  AKSI.testi = el => { S.testi += +el.dataset.n; testi(); };

  /* ================= katalog ================= */
  function katalog() {
    const kat = ['Semua'].concat(['Makanan', 'Minuman', 'Promo'].filter(k => B.menu.some(m => m.kat === k)));
    isi(app(), html`<div class="hal" style="padding-top:14px"><div class="wadah" style="gap:14px"><h1 class="j2">Menu <em>${B.set.nama_warung}</em></h1>${tutupCat()}<div class="lengket"><div class="cari">${ik('search')}<label class="sr" for="cari-menu">Cari menu</label><input class="in" id="cari-menu" type="search" placeholder="Cari ayam geprek, es teh…" value="${S.cari}" autocomplete="off"></div><div class="gulir" role="group" aria-label="Kategori menu">${kat.map(k => html`<button class="chip" data-aksi="kat" data-k="${k}" aria-pressed="${k === S.kat ? 'true' : 'false'}">${k}</button>`)}</div></div><div id="daftar" style="padding-bottom:60px"></div></div></div><div class="mengambang" id="ambang"></div>`);
    $('#cari-menu').oninput = e => { S.cari = e.target.value; daftarMenu(); };
    if (S.fokusCari) { S.fokusCari = false; $('#cari-menu').focus(); }
    daftarMenu(); ambang();
  }
  const tutupCat = () => { const t = toko(); return t.buka ? '' : html`<div class="catat awas">${ik('clock')}<span><b>${t.teks}.</b> ${ya('preorder_aktif') ? 'Pesanan sekarang dicatat sebagai pre-order dan diproses saat buka.' : 'Anda bisa melihat menu, pemesanan dibuka lagi saat jam buka.'}</span></div>`; };
  function daftarMenu() {
    const q = S.cari.trim().toLowerCase(), d = B.menu.filter(m => (S.kat === 'Semua' || m.kat === S.kat) && (!q || (m.nama + ' ' + m.desk).toLowerCase().includes(q)));
    isi('#daftar', S.galat && !B.siap ? gagalMuat() : !B.siap ? html`<div class="kisi">${[1, 2, 3, 4, 5, 6, 7, 8].map(() => html`<div class="kartu km"><div class="kerangka" style="aspect-ratio:4/3;border-radius:14px"></div><div class="isi-km"><div class="kerangka" style="height:20px"></div><div class="kerangka" style="height:20px;width:50%"></div></div></div>`)}</div>` : d.length ? html`<div class="kisi">${d.map(kartuMenu)}</div>` : html`<div class="kosong">${ik('utensils')}<h3 class="j3">Menu tidak ditemukan</h3><p>Coba kata kunci lain atau pilih kategori Semua.</p><button class="tb g" data-aksi="kat" data-k="Semua">Tampilkan semua menu</button></div>`);
  }
  AKSI.kat = el => { S.kat = el.dataset.k; if (!el.classList.contains('chip')) { S.cari = ''; $('#cari-menu').value = ''; } $$('.lengket .chip').forEach(c => c.setAttribute('aria-pressed', c.dataset.k === S.kat)); daftarMenu(); };

  /* ================= checkout ================= */
  const C = Object.assign({ metode: 'antar', bayar: 'QRIS', nama: '', hp: '', alamat: '', maps: '', area: '', promo: false, voucher: null, catatan: '' }, simpan.baca('profil', {}));
  C.voucher = null; C.catatan = '';
  const simpanC = () => simpan.tulis('profil', { metode: C.metode, nama: C.nama, hp: C.hp, alamat: C.alamat, maps: C.maps, area: C.area, promo: C.promo });
  const radio = (grup, v, ikon, t, s, mati) => html`<button type="button" class="pilih" role="radio" data-aksi="pilih-c" data-g="${grup}" data-v="${v}" aria-checked="${C[grup] === v ? 'true' : 'false'}" ${mati ? html`disabled` : ''}>${ik(ikon)}${ik('circle-check', 'cen')}<b style="font-weight:600">${t}</b><small class="redup">${s}</small></button>`;
  function keranjang() {
    if (!K.length) return isi(app(), html`<div class="hal"><div class="wadah sempit"><h1 class="j2">Keranjang</h1><div class="kosong">${ik('shopping-bag')}<h2 class="j3">Keranjang masih kosong</h2><p>Pilih menu favorit Anda dulu.</p><a class="tb p" href="#/menu">Lihat Menu</a></div></div></div>`);
    const area = json('tarif_ongkir', []); if (!area.some(a => a.id === C.area)) C.area = area.length === 1 ? area[0].id : '';
    if (C.bayar === 'COD' && (C.metode !== 'antar' || !ya('cod_aktif'))) C.bayar = 'QRIS';
    isi(app(), html`<div class="hal"><div class="wadah"><div style="display:flex;align-items:center;gap:12px"><a class="tbi b" href="#/menu" aria-label="Kembali ke menu">${ik('arrow-left')}</a><h1 class="j2">Keranjang & <em>Checkout</em></h1></div>${tutupCat()}<form class="ckt" id="f-ck" novalidate><div class="tumpuk">
      <section class="tumpuk" style="gap:10px" aria-label="Daftar pesanan" id="isi-k"></section>
      <section class="tumpuk" style="gap:10px"><h2 class="label">Metode pemesanan</h2><div class="dua" role="radiogroup" aria-label="Metode pemesanan">${radio('metode', 'takeaway', 'store', 'Ambil di Tempat', 'Siap ±' + (B.set.estimasi_menit || 15) + ' mnt')}${radio('metode', 'antar', 'bike', 'Pesan Antar', 'Kurir ' + B.set.nama_warung)}</div></section>
      <section class="kartu isi tumpuk"><h2 class="label">${C.metode === 'antar' ? 'Detail pengiriman' : 'Data pemesan'}</h2>
        <label class="bd"><span>Nama lengkap</span><input class="in" name="nama" autocomplete="name" maxlength="80" value="${C.nama}" required></label>
        <div class="bd"><label class="lb" for="hp">No. HP (WhatsApp)</label><div class="hp62"><span>+62</span><input class="in" id="hp" name="hp" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="81234567890" value="${C.hp}" required></div></div>
        ${C.metode === 'antar' ? html`<label class="bd"><span>Alamat lengkap</span><textarea class="in" name="alamat" autocomplete="street-address" maxlength="300" placeholder="Nama jalan, nomor rumah, patokan" required>${C.alamat}</textarea></label>
        <label class="bd"><span>Area pengiriman</span><select class="in" name="area" required><option value="">Pilih area</option>${area.map(a => html`<option value="${a.id}" ${a.id === C.area ? html`selected` : ''}>${a.nama} — Ongkir ${rp(a.tarif)}</option>`)}</select></label>
        <label class="bd"><span>Tautan Google Maps <small>(opsional)</small></span><input class="in" name="maps" type="url" maxlength="300" placeholder="https://maps.app.goo.gl/…" value="${C.maps}"></label>` : ''}
        <label class="bd"><span>Catatan pesanan <small>(opsional)</small></span><input class="in" name="catatan" maxlength="300" value="${C.catatan}"></label>
        <label class="cek kecil"><input type="checkbox" name="promo" ${C.promo ? html`checked` : ''}><span>Kirimi saya info promo lewat WhatsApp</span></label></section>
      <section class="tumpuk" style="gap:10px"><h2 class="label">Metode pembayaran</h2><div class="dua" role="radiogroup" aria-label="Metode pembayaran">${radio('bayar', 'QRIS', 'qr-code', 'QRIS / Transfer', 'Unggah bukti bayar')}${ya('cod_aktif') ? radio('bayar', 'COD', 'banknote', 'COD', C.metode === 'antar' ? 'Bayar saat tiba' : 'Khusus Pesan Antar', C.metode !== 'antar') : ''}</div></section></div>
      <aside class="samping tumpuk"><section class="kartu isi tumpuk" style="gap:12px"><h2 class="label">Voucher promo</h2><div style="display:flex;gap:8px"><label class="sr" for="vc">Kode voucher</label><input class="in" id="vc" placeholder="Kode voucher" maxlength="20" autocapitalize="characters" autocomplete="off" value="${C.voucher ? C.voucher.kode : ''}"><button type="button" class="tb p" data-aksi="voucher">Terapkan</button></div><div id="vc-info" aria-live="polite"></div></section>
      <section class="kartu isi tumpuk"><h2 class="label">Ringkasan</h2><div id="ringkas"></div><button class="tb p besar penuh" data-kirim>Buat Pesanan</button>${adaWa() ? html`<button class="tb g penuh" data-kirim="wa">${ik('message-circle')}Pesan via WhatsApp</button>` : ''}<p class="mini redup">Dengan memesan, Anda menyetujui <a class="taut" href="#/syarat">syarat</a> dan <a class="taut" href="#/privasi">kebijakan privasi</a> kami.</p></section></aside></form></div></div>
      <div class="bayar-bar"><div><small class="redup">Total</small><b class="angka" id="tot-bar"></b></div><button class="tb p besar" form="f-ck" data-kirim>Buat Pesanan</button></div>`);
    isiK(); ringkas();
    const f = $('#f-ck');
    f.addEventListener('input', e => { const n = e.target.name; if (!n) return; C[n] = n === 'promo' ? e.target.checked : e.target.value; e.target.removeAttribute('aria-invalid'); const s = e.target.closest('.bd') && $('.salah', e.target.closest('.bd')); if (s) s.remove(); simpanC(); if (n === 'area') ringkas(); });
    f.addEventListener('submit', e => { e.preventDefault(); kirimPesanan((e.submitter || {}).dataset && e.submitter.dataset.kirim === 'wa'); });
  }
  function isiK() {
    isi('#isi-k', K.map(x => { const m = menuId(x.id), h = hargaSatuan(x, m); return html`<div class="kartu kr" data-uid="${x.uid}">${foto(m && m.foto, '', { ikon: m ? ikonKat(m) : 'utensils', w: 160 })}<div><h3>${m ? m.nama : 'Menu sudah tidak tersedia'}</h3><p class="mini redup">${rincian(x)}</p>${m && m.habis ? html`<p class="salah">Sedang habis, hapus untuk melanjutkan</p>` : ''}</div><button type="button" class="tbi hps" data-aksi="hapus-k" aria-label="Hapus ${m ? m.nama : 'item'}">${ik('trash-2')}</button><div class="bw"><span class="harga">${m && m.dinamis ? '± ' : ''}${rp(h * x.qty)}</span><span class="langkah kcl"><button type="button" data-aksi="qty" data-n="-1" aria-label="Kurangi jumlah">${ik('minus')}</button><output>${x.qty}</output><button type="button" data-aksi="qty" data-n="1" aria-label="Tambah jumlah">${ik('plus')}</button></span></div></div>`; }));
  }
  function ringkas() {
    const t = total(); if (!$('#ringkas')) return;
    isi('#ringkas', html`<div class="hitung"><div><span class="redup">Subtotal (${jumlah()} item)</span><span>${rp(t.sub)}</span></div>${t.d ? html`<div><span class="redup">Diskon ${C.voucher.kode}</span><span style="color:var(--aksen)">−${rp(t.d)}</span></div>` : ''}${C.metode === 'antar' ? html`<div><span class="redup">Ongkos kirim</span><span>${C.area ? rp(t.ong) : 'Pilih area'}</span></div>` : ''}<div class="tot"><span>Total${t.est ? ' (estimasi)' : ''}</span><b class="angka">${rp(t.total)}</b></div></div>${t.est ? html`<div class="catat" style="margin-top:12px">${ik('info')}<span>Ada menu harga dinamis. Kasir menetapkan total akhir sebelum Anda membayar.</span></div>` : ''}`);
    $('#tot-bar').textContent = rp(t.total);
    isi('#vc-info', !C.voucher ? '' : t.d ? html`<span class="len hijau">${ik('tag')}${C.voucher.kode} (−${rp(t.d)})</span> <button type="button" class="taut kecil" data-aksi="lepas-v">Lepas</button>` : html`<span class="salah">Belanja minimal ${rp(C.voucher.min)} untuk memakai ${C.voucher.kode}</span>`);
  }
  const itemDari = el => K.find(x => x.uid === el.closest('[data-uid]').dataset.uid);
  AKSI.qty = el => { const x = itemDari(el); x.qty = Math.min(99, x.qty + +el.dataset.n); if (x.qty < 1) return AKSI['hapus-k'](el); simpanK(); const w = el.closest('[data-uid]'), m = menuId(x.id); $('output', w).textContent = x.qty; $('.harga', w).textContent = (m && m.dinamis ? '± ' : '') + rp(hargaSatuan(x) * x.qty); ringkas(); };
  AKSI['hapus-k'] = el => { const x = itemDari(el); K = K.filter(y => y !== x); simpanK(); K.length ? (isiK(), ringkas()) : keranjang(); };
  AKSI['pilih-c'] = el => { C[el.dataset.g] = el.dataset.v; simpanC(); const y = scrollY; keranjang(); scrollTo(0, y); const b = $(`[data-g="${el.dataset.g}"][data-v="${el.dataset.v}"]`); if (b) b.focus({ preventScroll: true }); };
  AKSI['lepas-v'] = () => { C.voucher = null; $('#vc').value = ''; ringkas(); };
  AKSI.voucher = async el => { const kode = $('#vc').value.trim().toUpperCase(); if (!kode) return $('#vc').focus(); el.disabled = true; isi('#vc-info', html`<span class="kecil redup">Memeriksa…</span>`); try { C.voucher = await baca('voucher.cek', { kode, subtotal: total().sub }); ringkas(); } catch (e) { C.voucher = null; ringkas(); isi('#vc-info', html`<span class="salah">${e.message}</span>`); } el.disabled = false; };

  function salahIsian() {
    $$('#f-ck .salah').forEach(x => { if (!x.closest('.kr')) x.remove(); });
    const s = []; if (C.nama.trim().length < 2) s.push(['nama', 'Isi nama Anda']); if (!hp62(C.hp)) s.push(['hp', 'Nomor HP belum benar, contoh 81234567890']);
    if (C.metode === 'antar') { if (C.alamat.trim().length < 8) s.push(['alamat', 'Isi alamat lengkap']); if (!C.area) s.push(['area', 'Pilih area pengiriman']); if (C.maps && !/^https:\/\//.test(C.maps)) s.push(['maps', 'Tautan harus diawali https://']); }
    s.forEach(([n, t], i) => { const el = $(`#f-ck [name=${n}]`); el.setAttribute('aria-invalid', 'true'); const p = document.createElement('p'); p.className = 'salah'; p.textContent = t; el.closest('.bd').appendChild(p); if (!i) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } });
    return s.length > 0;
  }
  let mengirim = false;
  async function kirimPesanan(viaWa) {
    if (mengirim) return; const t = toko();
    if (!t.buka && !ya('preorder_aktif')) return roti(t.teks + '. Pemesanan dibuka saat jam buka.', 'galat');
    if (salahIsian()) return;
    if (K.some(x => !menuId(x.id) || menuId(x.id).habis)) return roti('Hapus menu yang habis dari keranjang', 'galat');
    const h = total(), sid = simpan.baca('idem', null), tubuh = { nama: C.nama.trim(), no_hp: C.hp, metode: C.metode, alamat: C.alamat, maps_link: C.maps, area: C.area, catatan: C.catatan, voucher: h.d ? C.voucher.kode : '', metode_bayar: C.bayar, izin_promo: C.promo, total_klien: h.total, items: K.map(x => ({ id: x.id, qty: x.qty, level: x.level, addon: x.addon, topping: x.topping, est: x.est, catatan: x.catatan })) };
    const cap = JSON.stringify(tubuh); tubuh.idem = sid && sid.cap === cap ? sid.id : uid(); simpan.tulis('idem', { cap, id: tubuh.idem }); // kirim ulang setelah sinyal putus tidak membuat pesanan ganda
    mengirim = true; isi(app(), html`<div class="proses"><div class="putar" role="status" aria-label="Mengirim"></div><h1 class="j3">Mengirim pesanan Anda…</h1><p class="redup">Total ${rp(h.total)} • ${jumlah()} item. Jangan tutup halaman ini.</p></div>`); scrollTo(0, 0);
    try {
      const r = await tulis('pesanan.buat', tubuh); catatPesanan(r); K = []; C.voucher = null; C.catatan = ''; simpan.hapus('idem'); simpanK(); nav();
      P = { kode: r.pesanan.kode, kunci: r.kunci, d: r.pesanan }; S.baru = true; mengirim = false;
      history.replaceState(null, '', '#/lacak/' + r.pesanan.kode + '/' + r.kunci); arahkan();
      if (viaWa) { const u = wa(B.set.no_wa_admin, teksWa(r.pesanan, r.kunci)); if (!window.open(u, '_blank')) dialog(html`${R.kepala('Pesanan tersimpan')}<div class="badan"><p>Kirim rincian pesanan ${r.pesanan.kode} ke WhatsApp kami.</p><a class="tb wa besar" href="${u}" target="_blank" rel="noopener">${ik('message-circle')}Buka WhatsApp</a></div>`); }
    } catch (e) {
      mengirim = false;
      if (e.kode === 'DUPLIKAT' && e.data) { K = []; simpanK(); history.replaceState(null, '', '#/lacak/' + e.data.kode + '/' + e.data.kunci); roti(e.message); return arahkan(); }
      if (['HARGA', 'HABIS', 'MENU', 'VOUCHER', 'COD', 'TUTUP'].includes(e.kode)) { if (e.kode === 'VOUCHER') C.voucher = null; try { await R.segarkan(); } catch (x) { } if (e.kode === 'HARGA' && C.voucher) { try { C.voucher = await baca('voucher.cek', { kode: C.voucher.kode, subtotal: total().sub }); } catch (x) { C.voucher = null; } } }
      keranjang(); gagal(e);
    }
  }
  function catatPesanan(r) { const d = simpan.baca('pesanan', []).filter(x => x.kode !== r.pesanan.kode); d.unshift({ kode: r.pesanan.kode, kunci: r.kunci, waktu: r.pesanan.waktu, total: r.pesanan.total }); simpan.tulis('pesanan', d.slice(0, 10)); }
  const alamatSitus = () => (B.set.app_url || location.href.split('#')[0]).replace(/\/(index\.html)?$/, '');
  function teksWa(p, kunci) { return ['Halo ' + B.set.nama_warung + ', saya ingin konfirmasi pesanan *' + p.kode + '*', '', ...p.items.map(x => '• ' + x.qty + '× ' + x.nama + (x.level ? ' (' + x.level + ')' : '') + (x.add ? '\n   + ' + x.add : '') + (x.catatan ? '\n   Catatan: ' + x.catatan : '') + ' — ' + rp(x.sub)), '', 'Subtotal: ' + rp(p.subtotal), p.diskon ? 'Diskon: -' + rp(p.diskon) : null, p.ongkir ? 'Ongkir: ' + rp(p.ongkir) : null, '*Total: ' + rp(p.total) + (p.estimasi ? ' (estimasi)' : '') + '*', 'Metode: ' + (p.metode === 'antar' ? 'Pesan Antar' : 'Ambil di Tempat') + ' • ' + p.metode_bayar, p.nama ? 'Nama: ' + p.nama : null, p.alamat ? 'Alamat: ' + p.alamat + (p.area ? ' (' + p.area + ')' : '') : null, p.catatan ? 'Catatan: ' + p.catatan : null, '', 'Lacak: ' + alamatSitus() + '/#/lacak/' + p.kode + (kunci ? '/' + kunci : '')].filter(x => x !== null).join('\n'); }

  /* ================= lacak ================= */
  let P = { kode: '', kunci: '', d: null }, jamPoll = 0, gerak = Date.now();
  ['pointerdown', 'keydown', 'scroll'].forEach(e => addEventListener(e, () => { gerak = Date.now(); }, { passive: true }));
  const KELAS = { 'Menunggu Konfirmasi': 's-tunggu', 'Sedang Dimasak': 's-masak', 'Menunggu Kurir': 's-kurir', 'Siap Diambil': 's-siap', 'Sedang Diantar': 's-antar', 'Selesai': 's-selesai', 'Dibatalkan': 's-batal' };
  const lencana = s => html`<span class="len ${KELAS[s]}">${s}</span>`;
  const TAHAP = p => p.metode === 'antar' ? [['Menunggu Konfirmasi', 'receipt', 'Pesanan masuk ke warung'], ['Sedang Dimasak', 'cooking-pot', 'Dapur menyiapkan hidangan Anda'], ['Menunggu Kurir', 'package', 'Dikemas dan siap diantar'], ['Sedang Diantar', 'bike', 'Kurir menuju alamat Anda'], ['Selesai', 'house', 'Pesanan tiba di tujuan']] : [['Menunggu Konfirmasi', 'receipt', 'Pesanan masuk ke warung'], ['Sedang Dimasak', 'cooking-pot', 'Dapur menyiapkan hidangan Anda'], ['Siap Diambil', 'store', 'Silakan ambil di warung'], ['Selesai', 'circle-check', 'Pesanan sudah diambil']];
  function lacak(kode, kunci) {
    const milik = simpan.baca('pesanan', []); if (kode) kode = kode.toUpperCase(); if (kode && !kunci) kunci = (milik.find(x => x.kode === kode) || {}).kunci || '';
    if (kode !== P.kode) P = { kode: kode || '', kunci: kunci || '', d: null }; else if (kunci) P.kunci = kunci;
    isi(app(), html`<div class="hal"><div class="wadah sempit"><div class="tumpuk" style="gap:8px"><span class="label">Lacak pesanan</span><h1 class="j2">Status <em>Pesanan</em></h1></div>
      <form class="kartu isi tumpuk" id="f-lacak" style="gap:12px"><label class="bd"><span>Kode pesanan atau No. HP</span><input class="in" id="q-lacak" autocomplete="off" placeholder="RFD-261218-7K3Q atau 0812…" value="${P.kode}"></label><button class="tb p">Lacak ${ik('arrow-right')}</button></form><div id="hasil" class="tumpuk" aria-live="polite"></div></div></div>`);
    $('#f-lacak').onsubmit = e => { e.preventDefault(); const q = $('#q-lacak').value.trim(); if (!q) return; /^[A-Za-z]{2,5}-/.test(q) ? (location.hash = '#/lacak/' + q.toUpperCase()) : cariHp(q); };
    if (P.kode) { if (P.d) gambar(); else isi('#hasil', html`<div class="kartu isi tumpuk"><div class="kerangka" style="height:28px;width:60%"></div><div class="kerangka" style="height:90px"></div></div>`); ambil(); }
    else if (milik.length) isi('#hasil', html`<section class="kartu isi"><h2 class="label" style="margin-bottom:8px">Pesanan terakhir di perangkat ini</h2>${milik.map(x => html`<a class="baris-pesanan" href="#/lacak/${x.kode}/${x.kunci}"><span><b style="font-weight:600">${x.kode}</b><br><small class="redup">${tgl(x.waktu)} ${jam(x.waktu)}</small></span><span>${rp(x.total)}</span>${ik('chevron-right')}</a>`)}</section>`);
  }
  async function cariHp(q) {
    if (!hp62(q)) return roti('Masukkan kode pesanan atau nomor HP yang benar', 'galat'); clearTimeout(jamPoll); P = { kode: '', kunci: '', d: null };
    isi('#hasil', html`<div class="kartu isi"><div class="kerangka" style="height:60px"></div></div>`);
    try { const r = await baca('lacak.hp', { no_hp: q }); isi('#hasil', r.pesanan.length ? html`<section class="kartu isi"><h2 class="label" style="margin-bottom:8px">Pesanan terbaru nomor ini</h2>${r.pesanan.map(x => html`<a class="baris-pesanan" href="#/lacak/${x.kode}"><span><b style="font-weight:600">${x.kode}</b><br><small class="redup">${tgl(x.waktu)} • ${x.metode === 'antar' ? 'Antar' : 'Ambil'} • ${rp(x.total)}</small></span>${lencana(x.status)}</a>`)}</section>` : html`<div class="kosong">${ik('receipt')}<h2 class="j3">Belum ada pesanan</h2><p>Tidak ada pesanan terbaru untuk nomor ini.</p></div>`); } catch (e) { isi('#hasil', ''); gagal(e); }
  }
  async function ambil(diam) {
    const k = P.kode; clearTimeout(jamPoll);
    try {
      const r = await baca('lacak', { kode: k, kunci: P.kunci, v: diam && P.d ? P.d.diperbarui : undefined }); if (P.kode !== k) return;
      if (r.pesanan) { const l = P.d; P.d = r.pesanan; if (r.kunci) P.kunci = r.kunci; gambar(); if (l && l.status !== P.d.status) roti('Status: ' + P.d.status); }
    } catch (e) { if (P.kode !== k) return; if (!P.d) { isi('#hasil', html`<div class="kosong">${ik('search')}<h2 class="j3">${e.kode === 'JARINGAN' ? 'Koneksi terputus' : 'Pesanan tidak ditemukan'}</h2><p>${e.message}</p><button class="tb g" data-aksi="muat-lacak">Coba lagi</button></div>`); return; } }
    jadwal();
  }
  function jadwal() { clearTimeout(jamPoll); if (S.rute[0] !== 'lacak' || !P.d || document.hidden || ['Selesai', 'Dibatalkan'].includes(P.d.status)) return; jamPoll = setTimeout(() => ambil(true), Date.now() - gerak > 600000 ? 60000 : 15000); }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.rute[0] === 'lacak' && P.d) ambil(true); else clearTimeout(jamPoll); });
  AKSI['muat-lacak'] = () => ambil();
  function gambar() {
    const p = P.d, th = TAHAP(p), w = {}; (p.riwayat || []).forEach(x => { w[x[0]] = x[1]; }); const di = th.findIndex(x => x[0] === p.status), batal = p.status === 'Dibatalkan', lunas = p.status_bayar === 'lunas';
    const perluBayar = p.metode_bayar === 'QRIS' && !lunas && !batal;
    isi('#hasil', html`
      ${S.baru && p.status === 'Menunggu Konfirmasi' ? html`<div class="catat">${ik('circle-check')}<span><b>Pesanan berhasil dibuat.</b> Simpan kode ${p.kode} untuk melacaknya kapan saja.</span></div>` : ''}
      <section class="kartu isi tumpuk" style="gap:12px"><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><button class="kode" data-aksi="salin-kode">${p.kode}${ik('copy')}</button>${lencana(p.status)}${p.preorder ? html`<span class="len">Pre-order</span>` : ''}</div><div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap"><div><small class="redup">Total pembayaran${p.estimasi ? ' (estimasi)' : ''}</small><div class="angka" style="font-size:28px;line-height:1.2">${rp(p.total)}</div></div><div style="text-align:right" class="kecil redup">${tgl(p.waktu)} • ${jam(p.waktu)} WIB<br>${p.metode_bayar} • ${lunas ? html`<b style="color:var(--aksen)">Lunas</b>` : p.status_bayar === 'menunggu verifikasi' ? 'Bukti sedang diperiksa' : p.metode_bayar === 'COD' ? 'Bayar saat tiba' : 'Belum dibayar'}</div></div></section>
      ${p.estimasi && !batal ? html`<div class="catat awas">${ik('clock')}<span>Kasir sedang menetapkan harga akhir. Pembayaran bisa dilakukan setelah total dikonfirmasi; halaman ini diperbarui otomatis.</span></div>` : perluBayar ? bayar(p) : ''}
      ${batal ? html`<div class="catat galat">${ik('circle-x')}<span>Pesanan ini dibatalkan.${adaWa() ? ' Hubungi kami bila ada pertanyaan.' : ''}</span></div>` : html`<section class="kartu isi"><h2 class="label" style="margin-bottom:18px">Progres pesanan</h2><ol class="tahap">${th.map((x, i) => { const ok = i < di || p.status === 'Selesai', now = i === di && !ok; return html`<li class="${ok ? 'ok' : now ? 'kini' : 'nanti'}" ${now ? html`aria-current="step"` : ''}><span class="bl">${ik(ok ? 'check' : x[1])}</span><div><b>${x[0]}</b><small class="redup">${w[x[0]] ? jam(w[x[0]]) + ' WIB — ' : ''}${x[2]}</small></div></li>`; })}</ol></section>`}
      ${p.kurir ? html`<section class="kartu isi" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="inisial">${p.kurir.nama[0]}</span><div style="flex:1;min-width:130px"><small class="redup">Kurir pengantar</small><br><b>${p.kurir.nama}</b></div>${p.kurir.hp ? html`<a class="tb wa" href="${wa(p.kurir.hp, 'Halo, saya pemesan ' + p.kode + '.')}" target="_blank" rel="noopener">${ik('message-circle')}WhatsApp Kurir</a>` : ''}</section>` : ''}
      ${p.status === 'Selesai' ? (p.rating ? html`<section class="kartu isi" style="display:flex;gap:12px;align-items:center;justify-content:space-between"><span>Terima kasih atas ulasan Anda</span>${bintang(p.rating)}</section>` : html`<section class="kartu isi tumpuk" id="w-rating" style="gap:12px"><h2 class="j3">Bagaimana pesanan Anda?</h2><div class="pilih-bintang" role="radiogroup" aria-label="Beri bintang">${[1, 2, 3, 4, 5].map(i => html`<button type="button" data-aksi="bintang" data-n="${i}" role="radio" aria-checked="false" aria-label="${i} bintang">${ik('star')}</button>`)}</div><label class="bd"><span>Ulasan singkat <small>(opsional)</small></span><textarea class="in" id="ul" maxlength="300"></textarea></label>${p.penuh ? '' : hp4()}<button class="tb p" data-aksi="kirim-rating">Kirim Ulasan</button><p class="mini redup">Ulasan bisa tampil di beranda dengan nama depan Anda.</p></section>`) : ''}
      <section class="kartu isi tumpuk" style="gap:10px"><h2 class="label">Rincian</h2>${p.items.map(x => html`<div style="display:flex;justify-content:space-between;gap:12px" class="kecil"><span><b>${x.qty}× ${x.nama}</b>${[x.level, x.add, x.catatan].filter(Boolean).map(y => html`<br><span class="redup">${y}</span>`)}</span><span>${rp(x.sub)}</span></div>`)}<div class="hitung kecil" style="border-top:1px solid var(--garis);padding-top:10px"><div><span class="redup">Subtotal</span><span>${rp(p.subtotal)}</span></div>${p.diskon ? html`<div><span class="redup">Diskon ${p.kode_voucher}</span><span>−${rp(p.diskon)}</span></div>` : ''}${p.ongkir ? html`<div><span class="redup">Ongkos kirim</span><span>${rp(p.ongkir)}</span></div>` : ''}<div><b>Total</b><b>${rp(p.total)}</b></div></div>${p.alamat ? html`<p class="kecil redup">${ik('map-pin')} ${p.alamat}</p>` : ''}</section>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center"><button class="tb g" data-aksi="struk">${ik('receipt')}Lihat Struk Digital</button>${adaWa() ? html`<a class="tb l" href="${wa(B.set.no_wa_admin, teksWa(p, P.kunci))}" target="_blank" rel="noopener">${ik('message-circle')}Hubungi Warung</a>` : ''}</div><div id="w-struk"></div>`);
    $$('#hasil p .ik').forEach(x => { x.style.cssText = 'display:inline;vertical-align:-4px;width:17px'; });
  }
  const hp4 = () => html`<label class="bd" style="max-width:240px;text-align:left"><span>4 digit terakhir No. HP pemesan</span><input class="in" id="hp4" inputmode="numeric" maxlength="4" autocomplete="off"></label>`;
  function bayar(p) {
    const q = B.set.qris_url, cek = p.status_bayar === 'menunggu verifikasi';
    return html`<section class="kartu isi qris" id="w-bayar">${cek ? html`<div class="catat" style="width:100%;text-align:left">${ik('clock')}<span><b>Bukti pembayaran sudah kami terima.</b> Kasir sedang memverifikasi. Anda bisa mengunggah ulang bila salah gambar.</span></div>` : html`<div><h2 class="label" style="justify-content:center">Pembayaran</h2><div class="angka nominal" style="margin-top:8px">${rp(p.total)}</div><p class="harga kecil">Bayar tepat sesuai nominal ini</p></div>${q ? html`<div class="bingkai"><img src="${R.urlFoto(q, 800)}" alt="Kode QRIS ${B.set.nama_warung}"></div><button class="tb g penuh" data-aksi="unduh-qris">${ik('download')}Download QRIS</button>` : ''}${B.set.info_transfer ? html`<div class="catat" style="width:100%;text-align:left;white-space:pre-line">${ik('credit-card')}<span>${B.set.info_transfer}</span></div>` : ''}${!q && !B.set.info_transfer ? html`<div class="catat awas" style="text-align:left">${ik('info')}<span>Kode QRIS belum tersedia di situs. Minta kode pembayaran lewat WhatsApp atau di kasir, lalu unggah buktinya di sini.</span></div>` : ''}`}
      ${p.penuh ? '' : hp4()}<label class="unggah"><input type="file" accept="image/jpeg,image/png,image/webp" class="sr" id="berkas">${ik('cloud-upload')}<b id="u-teks">${cek ? 'Unggah Ulang Bukti' : 'Unggah Bukti Transfer'}</b><small class="redup">JPG, PNG, atau WebP. Dikompres otomatis.</small></label>
      ${adaWa() ? html`<a class="tb g penuh" href="${wa(B.set.no_wa_admin, teksWa(p, P.kunci))}" target="_blank" rel="noopener">${ik('message-circle')}Konfirmasi via WhatsApp</a>` : ''}</section>`;
  }
  document.addEventListener('change', async e => {
    if (e.target.id !== 'berkas') return; const f = e.target.files[0], k = P.kode; e.target.value = ''; if (!f) return; const t = $('#u-teks'), h = $('#hp4'), semula = t.textContent;
    if (h && !/^\d{4}$/.test(h.value)) { h.focus(); return roti('Isi 4 digit terakhir nomor HP', 'galat'); }
    try { t.textContent = 'Mengompres gambar…'; const g = await R.kompres(f, 1500); t.textContent = 'Mengunggah…'; const r = await tulis('pesanan.unggahBukti', { kode: k, kunci: P.kunci, hp4: h ? h.value : '', gambar: g }); if (P.kode !== k) return; P.d = r.pesanan; gambar(); roti('Bukti pembayaran terkirim'); jadwal(); } catch (x) { const u = $('#u-teks'); if (u) u.textContent = semula; gagal(x); }
  });
  AKSI['salin-kode'] = () => R.salin(P.kode, 'Kode pesanan disalin');
  AKSI['unduh-qris'] = async () => { const u = R.urlFoto(B.set.qris_url, 1200); try { const r = await fetch(u); if (!r.ok) throw 0; R.unduh('QRIS-' + B.set.nama_warung.replace(/\W+/g, '-') + '.png', await r.blob()); } catch (e) { window.open(u, '_blank', 'noopener'); } };
  AKSI.bintang = el => { S.bt = +el.dataset.n; $$('[data-aksi=bintang]').forEach(b => { const on = +b.dataset.n <= S.bt; b.classList.toggle('on', on); b.setAttribute('aria-checked', +b.dataset.n === S.bt); }); };
  AKSI['kirim-rating'] = async el => { if (!S.bt) return roti('Pilih jumlah bintang dulu', 'galat'); const h = $('#hp4'); el.disabled = true; try { const r = await tulis('pesanan.rating', { kode: P.kode, kunci: P.kunci, hp4: h ? h.value : '', bintang: S.bt, ulasan: $('#ul').value }); P.d = r.pesanan; S.bt = 0; gambar(); roti('Terima kasih atas ulasannya'); } catch (e) { el.disabled = false; gagal(e); } };
  const muatStruk = () => Promise.all([R.muat('js/vendor/qrcode.js'), R.muat('js/struk-engine.js')]).then(() => Promise.all([R.muat('js/struk-printer.js'), R.muat('js/struk-ui.js')]));
  R.muatStruk = muatStruk;
  AKSI.struk = async el => { el.disabled = true; try { await muatStruk(); const p = P.d; StrukUI.sisip($('#w-struk'), { jenis: 'STRUK', isi: B.struk, data: StrukUI.dataPesanan(p, B.set, alamatSitus()), nomor: p.kode }); $('#w-struk').scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { gagal(e); } el.disabled = false; };

  /* ================= berita ================= */
  const warnaK = k => k === 'Promo' ? 'kuning' : k === 'Event' ? 'merah' : 'hijau';
  const kartuBerita = b => html`<article class="kartu kb">${b.potret && b.gambar ? html`<div class="foto potret" data-ikon="newspaper"><img class="kabur" src="${R.urlFoto(b.gambar, 200)}" alt="" loading="lazy"><img class="utama" src="${R.urlFoto(b.gambar, 600)}" alt="" loading="lazy"></div>` : foto(b.gambar, '', { ikon: 'newspaper', w: 700 })}<div class="tx"><div class="atas"><span class="len ${warnaK(b.kategori)}">${b.kategori}</span><time class="mini redup" datetime="${b.tanggal}">${tgl(b.tanggal)}</time></div><h3><a href="#/berita/${b.slug}">${b.judul}</a></h3><p class="kecil redup">${b.ringkasan}</p><span class="taut kecil" aria-hidden="true">Baca Selengkapnya ${ik('arrow-right')}</span></div></article>`;
  function berita() {
    const kat = ['Semua'].concat([...new Set(B.berita.map(b => b.kategori))]);
    isi(app(), html`<div class="hal"><div class="wadah"><div class="tumpuk" style="gap:10px"><span class="label">Berita & pengumuman</span><h1 class="j2">Kabar Terbaru <em>${B.set.nama_warung}</em></h1><p class="redup">Cerita dapur, promo, dan pengumuman terbaru dari kami.</p></div><div class="lengket" style="position:static"><div class="cari">${ik('search')}<label class="sr" for="cari-b">Cari berita</label><input class="in" id="cari-b" type="search" placeholder="Cari berita atau pengumuman…" value="${S.cariB}"></div><div class="gulir" role="group" aria-label="Kategori berita">${kat.map(k => html`<button class="chip" data-aksi="kat-b" data-k="${k}" aria-pressed="${k === S.katB ? 'true' : 'false'}">${k}</button>`)}</div></div><div id="daftar-b"></div></div></div>`);
    $('#cari-b').oninput = e => { S.cariB = e.target.value; S.halB = 1; daftarB(); }; daftarB();
  }
  function daftarB() {
    const q = S.cariB.trim().toLowerCase(), d = B.berita.filter(b => (S.katB === 'Semua' || b.kategori === S.katB) && (!q || (b.judul + ' ' + b.ringkasan).toLowerCase().includes(q))), n = Math.ceil(d.length / 9);
    isi('#daftar-b', !B.siap ? html`<div class="kisi-b">${[1, 2, 3].map(() => html`<div class="kartu kb"><div class="kerangka" style="aspect-ratio:16/9;border-radius:0"></div><div class="tx"><div class="kerangka" style="height:24px"></div><div class="kerangka" style="height:44px"></div></div></div>`)}</div>` : d.length ? html`<div class="kisi-b">${d.slice((S.halB - 1) * 9, S.halB * 9).map(kartuBerita)}</div>${n > 1 ? html`<nav class="halaman" aria-label="Halaman berita">${Array.from({ length: n }, (_, i) => html`<button data-aksi="hal-b" data-n="${i + 1}" ${S.halB === i + 1 ? html`aria-current="page"` : ''}>${i + 1}</button>`)}</nav>` : ''}` : html`<div class="kosong">${ik('newspaper')}<h2 class="j3">Tidak ada berita ditemukan</h2><p>Coba kata kunci lain atau pilih kategori Semua.</p></div>`);
  }
  AKSI['kat-b'] = el => { S.katB = el.dataset.k; S.halB = 1; $$('[data-aksi=kat-b]').forEach(c => c.setAttribute('aria-pressed', c === el)); daftarB(); };
  AKSI['hal-b'] = el => { S.halB = +el.dataset.n; daftarB(); scrollTo({ top: 0, behavior: 'smooth' }); };
  /* teks berita: paragraf, - daftar, ### judul, **tebal**, tautan https */
  function prosa(t) {
    const baris = s => s.split(/(\*\*[^*]+\*\*|https:\/\/[^\s<>"']+)/).map(x => /^\*\*/.test(x) ? html`<strong>${x.slice(2, -2)}</strong>` : /^https:/.test(x) ? html`<a href="${x}" target="_blank" rel="noopener nofollow">${x}</a>` : x);
    return String(t || '').split(/\n\s*\n/).filter(x => x.trim()).map(p => { const l = p.split('\n'); return l.every(x => /^\s*[-•]\s/.test(x)) ? html`<ul>${l.map(x => html`<li>${baris(x.replace(/^\s*[-•]\s/, ''))}</li>`)}</ul>` : /^###?\s/.test(p) ? html`<h3>${p.replace(/^#+\s/, '')}</h3>` : html`<p>${l.map((x, i) => html`${i ? html`<br>` : ''}${baris(x)}`)}</p>`; });
  }
  R.prosa = prosa;
  const isiB = {};
  async function beritaDetail(slug) {
    const b = B.berita.find(x => x.slug === slug), c = isiB[slug];
    if (!b && B.siap) return isi(app(), html`<div class="hal"><div class="kosong">${ik('newspaper')}<h1 class="j3">Berita tidak ditemukan</h1><a class="tb p" href="#/berita">Lihat semua berita</a></div></div>`);
    if (!b) return isi(app(), html`<div class="hal"><div class="wadah"><div class="artikel"><div class="kerangka" style="height:40px"></div><div class="kerangka" style="height:260px"></div></div></div></div>`);
    const teks = b.isi !== undefined ? b.isi : c && c.isi, link = alamatSitus() + '/#/berita/' + b.slug; S.link = link;
    isi(app(), html`<div class="hal"><div class="wadah"><article class="artikel"><a class="taut" href="#/berita">${ik('arrow-left')}Semua berita</a><div style="display:flex;gap:12px;align-items:center"><span class="len ${warnaK(b.kategori)}">${b.kategori}</span><time class="kecil redup" datetime="${b.tanggal}">${tgl(b.tanggal)}</time></div><h1 class="j2">${b.judul}</h1>${b.gambar ? html`<div class="utama-b ${b.potret ? 'potret' : 'lans'}"><img src="${R.urlFoto(b.gambar, 1200)}" alt=""></div>` : ''}<div class="prosa">${teks === undefined ? html`<div class="kerangka" style="height:120px"></div>` : prosa(teks)}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="tb g" data-aksi="salin-link">${ik('copy')}Salin Link</button><a class="tb wa" href="https://wa.me/?text=${encodeURIComponent(b.judul + '\n' + link)}" target="_blank" rel="noopener">${ik('share-2')}Bagikan ke WhatsApp</a></div>
      <section class="kartu isi tumpuk"><h2 class="j3">Komentar</h2><div id="komen">${b.komentar ? html`<div class="kerangka" style="height:54px"></div>` : html`<div class="catat">${ik('lock')}<span>Komentar dinonaktifkan oleh admin</span></div>`}</div></section></article></div></div>`);
    if (c) komentar(slug);
    if (!b.komentar && teks !== undefined) return;
    try { isiB[slug] = await baca('berita.detail', { slug }, { get: true }); if (S.rute[1] === slug) { if (teks === undefined) beritaDetail(slug); else komentar(slug); } } catch (e) { if (S.rute[1] === slug && $('#komen')) isi('#komen', html`<p class="kecil redup">Komentar belum bisa dimuat.</p>`); }
  }
  function komentar(slug) {
    const d = isiB[slug], s = sesi(); if (!d || !$('#komen')) return; if (!d.komentarAktif) return isi('#komen', html`<div class="catat">${ik('lock')}<span>Komentar dinonaktifkan oleh admin</span></div>`);
    isi('#komen', html`<div class="tumpuk">${d.komentar.length ? html`<ul class="komen">${d.komentar.map(k => html`<li><span class="inisial" aria-hidden="true">${(k.nama || '?')[0]}</span><div><b class="kecil">${k.nama}</b> <small class="redup">${k.kirim ? 'mengirim…' : lalu(k.waktu)}</small><p class="kecil">${k.isi}</p></div></li>`)}</ul>` : html`<p class="redup kecil">Belum ada komentar. Jadilah yang pertama.</p>`}
      ${s ? html`<form id="f-kom" class="tumpuk" style="gap:10px"><label class="bd"><span>Tulis sebagai ${s.user.nama}</span><textarea class="in" maxlength="500" required></textarea></label><div style="display:flex;gap:10px;align-items:center"><button class="tb p">${ik('send')}Kirim</button><button type="button" class="taut kecil" data-aksi="keluar-c">Keluar</button></div></form>` : html`<button class="tb g" data-aksi="masuk-kom">${ik('log-in')}Masuk dengan Google untuk berkomentar</button>`}</div>`);
    const f = $('#f-kom'); if (f) f.onsubmit = async e => { e.preventDefault(); const t = $('textarea', f), v = t.value.trim(); if (v.length < 2) return; const sem = { nama: s.user.nama, isi: v, waktu: '', kirim: true }; d.komentar.push(sem); komentar(slug); try { const r = await tulis('komentar.kirim', { slug, isi: v }, { token: s.token }); Object.assign(sem, r.komentar, { kirim: false }); } catch (x) { d.komentar.splice(d.komentar.indexOf(sem), 1); gagal(x); } if (S.rute[1] === slug) { komentar(slug); } };
  }
  AKSI['salin-link'] = () => R.salin(S.link, 'Link berita disalin');
  AKSI['masuk-kom'] = () => masukGoogle(() => { if (S.rute[0] === 'berita') komentar(S.rute[1]); });
  AKSI['keluar-c'] = () => { simpan.hapus('sesi'); komentar(S.rute[1]); };

  /* ================= sesi & Google ================= */
  function sesi() { const s = simpan.baca('sesi', null); return s && s.token && s.sampai > Date.now() ? s : null; }
  function simpanSesi(r) { const s = { token: r.token, user: r.user, sampai: Date.now() + 11.8 * 3600e3 }; simpan.tulis('sesi', s); return s; }
  R.sesi = sesi; R.simpanSesi = simpanSesi;
  R.tombolGoogle = async (el, selesai) => {
    if (!B.clientId) return isi(el, html`<div class="catat awas">${ik('info')}<span>Login Google belum diaktifkan oleh admin.</span></div>`);
    isi(el, html`<div class="kerangka" style="height:44px;border-radius:99px"></div>`);
    try { await R.muat('https://accounts.google.com/gsi/client'); } catch (e) { return isi(el, html`<p class="salah">Login Google gagal dimuat. Periksa koneksi.</p>`); }
    google.accounts.id.initialize({ client_id: B.clientId, callback: async c => { isi(el, html`<div style="display:flex;gap:12px;align-items:center;justify-content:center"><div class="putar" style="width:26px;height:26px"></div>Memeriksa akun…</div>`); try { selesai(simpanSesi(await tulis('auth.google', { credential: c.credential }))); } catch (e) { gagal(e); R.tombolGoogle(el, selesai); } } });
    el.innerHTML = ''; google.accounts.id.renderButton(el, { theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', locale: 'id', width: 280 });
  };
  function masukGoogle(ok) { const d = dialog(html`${R.kepala('Masuk')}<div class="badan" style="justify-items:center;text-align:center"><p class="redup">Gunakan akun Google untuk berkomentar. Hanya nama Anda yang ditampilkan.</p><div id="g-btn" style="min-height:44px;min-width:280px"></div></div>`, { label: 'Masuk' }); R.tombolGoogle($('#g-btn', d), () => { d.close(); roti('Berhasil masuk'); ok(); }); }

  /* ================= halaman kecil ================= */
  const dok = (j, p) => isi(app(), html`<div class="hal"><div class="wadah"><article class="artikel"><h1 class="j2">${j}</h1><div class="prosa">${prosa(p)}</div></article></div></div>`);
  const n = () => B.set.nama_warung;
  const privasi = () => dok('Kebijakan Privasi', `${n()} hanya mengumpulkan data yang diperlukan untuk memproses pesanan.\n\n### Data yang kami simpan\n\n- Nama, nomor HP, dan alamat pengantaran yang Anda isi saat memesan\n- Rincian pesanan, bukti pembayaran, dan ulasan\n- Nama dan email akun Google bila Anda berkomentar\n\n### Siapa yang bisa melihatnya\n\nAlamat dan nomor HP hanya terlihat oleh staf dan kurir yang mengantar pesanan Anda. Pencarian lewat nomor HP hanya menampilkan kode, status, dan total. Bukti pembayaran hanya bisa dibuka staf.\n\n### Info promo\n\nKami hanya mengirim promo kepada pelanggan yang mencentang persetujuan saat memesan atau mendaftar lewat formulir. Anda bisa berhenti kapan saja dengan menghubungi kami.\n\n### Menghapus data\n\nHubungi kami lewat kontak di bagian bawah halaman untuk meminta data Anda dihapus.`);
  const syarat = () => dok('Syarat & Ketentuan', `Dengan memesan di ${n()}, Anda menyetujui ketentuan berikut.\n\n- Harga mengikuti yang tampil saat pesanan dibuat. Menu harga dinamis dikonfirmasi kasir sebelum dibayar.\n- Pesanan QRIS atau transfer diproses setelah pembayaran diverifikasi.\n- Pesanan COD dibayar tunai kepada kurir saat pesanan tiba.\n- Pastikan alamat dan nomor HP benar agar kurir bisa menemukan Anda.\n- Pesanan yang sudah dimasak tidak bisa dibatalkan secara sepihak. Hubungi kami bila ada kendala.`);
  async function verifikasi(kode, sig) {
    isi(app(), html`<div class="hal"><div class="wadah sempit"><h1 class="j2">Verifikasi <em>Struk</em></h1><div id="vf" class="kartu isi"><div class="kerangka" style="height:80px"></div></div></div></div>`);
    try { const r = await baca('verifikasi', { kode, sig }, { get: true }); isi('#vf', r.asli ? html`<div class="tumpuk"><div class="catat">${ik('badge-check')}<span><b>Struk asli.</b> Data cocok dengan catatan ${n()}.</span></div><div class="hitung"><div><span class="redup">Kode</span><b>${r.kode}</b></div><div><span class="redup">Tanggal</span><span>${tgl(r.waktu)} ${jam(r.waktu)}</span></div><div><span class="redup">Atas nama</span><span>${r.nama}</span></div><div><span class="redup">Pembayaran</span><span>${r.status_bayar}</span></div><div class="tot"><span>Total</span><b class="angka">${rp(r.total)}</b></div></div></div>` : html`<div class="catat galat">${ik('triangle-alert')}<span><b>Struk tidak cocok.</b> Total atau kode pada struk ini berbeda dengan catatan kami.</span></div>`); }
    catch (e) { isi('#vf', html`<div class="catat galat">${ik('triangle-alert')}<span>${e.message}</span></div>`); }
  }

  /* ================= router ================= */
  const gulir = {}; let hashLama = '';
  function arahkan() {
    const h = location.hash, staf = h.match(/^#\/?(admin|kasir|kurir)(\/.*)?$/);
    if (staf) { clearTimeout(jamPoll); document.body.classList.add('staf'); return bukaStaf(staf[1], (staf[2] || '').split('/').filter(Boolean)); }
    if (document.body.classList.contains('staf')) { document.body.classList.remove('staf'); if (R.tutupStaf) R.tutupStaf(); if (!B.siap) R.segarkan().catch(gagal); }
    const a = h.replace(/^#\/?/, '').split('/').map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } }), jangkar = { tentang: 1, kontak: 1 }[a[0]];
    S.rute = a[0] ? a : []; clearTimeout(jamPoll);
    if (a[0] !== 'lacak') S.baru = false;
    const f = { menu: katalog, keranjang, lacak: () => lacak(a[1], a[2]), berita: () => a[1] ? beritaDetail(a[1]) : berita(), privasi, syarat, verifikasi: () => verifikasi(a[1], a[2]) }[a[0]] || beranda;
    f(); $$('#nav nav a').forEach(x => x.toggleAttribute('aria-current', false)); nav();
    document.title = ({ menu: 'Menu — ', keranjang: 'Checkout — ', lacak: 'Lacak Pesanan — ', berita: 'Berita — ' }[a[0]] || '') + B.set.nama_warung;
    if (h !== hashLama) { if (jangkar) { const el = a[0] === 'kontak' ? $('#kaki') : $('#tentang'); setTimeout(() => el && el.scrollIntoView({ behavior: 'smooth' }), 30); } else scrollTo(0, kembali ? gulir[h] || 0 : 0); hashLama = h; }
    kembali = false;
  }
  let kembali = false; addEventListener('popstate', () => { kembali = true; });
  addEventListener('scroll', () => { gulir[location.hash] = scrollY; $('#nav').classList.toggle('turun', scrollY > 8); }, { passive: true });
  function bukaStaf(peran, sisa) {
    const buka = () => { if (location.hash.replace(/^#\/?/, '').indexOf(peran) === 0) R.staf(peran, sisa); }; if (R.staf && (peran !== 'admin' || R.HAL.dashboard)) return buka();
    isi(app(), html`<div class="proses"><div class="putar"></div><p class="redup">Membuka panel…</p></div>`);
    Promise.all([R.muat('css/staf.css', true), R.muat('js/staf.js'), peran === 'admin' ? R.muat('js/admin.js') : 0]).then(buka, e => { isi(app(), html`<div class="proses"><p>${e.message}</p><button class="tb p" onclick="location.reload()">Muat ulang</button></div>`); });
  }
  Object.assign(R, { lembarMenu, ikonKat, merek, lencanaStatus: lencana, bintang, hargaSatuan, addonUntuk, alamatSitus });

  /* ================= mulai ================= */
  R.saatData(() => { if (document.body.classList.contains('staf')) return; nav(); kaki(); if (mengirim) return; const r = S.rute[0]; if (r === 'keranjang') { const el = document.activeElement; if (el && el.closest && el.closest('#f-ck') && el.name) { isiK(); ringkas(); return; } } if (r === 'lacak') { if (P.d) gambar(); return; } if (r === 'verifikasi') return; if (r === 'menu' && $('#cari-menu')) { const fokus = document.activeElement === $('#cari-menu'); if (fokus) { daftarMenu(); ambang(); return; } } const y = scrollY; arahkan(); scrollTo(0, y); });
  document.addEventListener('toggle', () => { }, true);
  addEventListener('hashchange', arahkan);
  const luring = () => { const el = $('#luring'); el.hidden = navigator.onLine !== false; }; addEventListener('online', luring); addEventListener('offline', luring); luring();
  nav(); kaki(); arahkan();
  muatBoot();
  setInterval(() => { if (!document.hidden && !document.body.classList.contains('staf')) { const t = toko(); $$('.status-toko').forEach(x => { x.classList.toggle('tutup', !t.buka); x.lastChild.textContent = t.teks; }); } }, 60000);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !R.transport) { navigator.serviceWorker.register('sw.js').catch(() => { }); navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'versi-baru' && !$('#versi') && !$('#f-ck') && !$('dialog[open]')) { const b = document.createElement('div'); b.id = 'versi'; b.className = 'luring'; b.style.background = 'var(--primer)'; isi(b, html`Tampilan terbaru tersedia. <button style="text-decoration:underline;font-weight:600;min-height:32px" onclick="location.reload()">Muat ulang</button>`); $('#luring').after(b); } }); }
})();
