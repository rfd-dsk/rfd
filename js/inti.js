/* inti.js — templat aman, penyimpanan lokal, API, router, dialog, tema. Dipakai semua halaman. */
(function () {
  'use strict';
  const RFD = window.RFD = window.RFD || {};
  RFD.VERSI = '1.0.0';

  /* ---------- 1. templat: semua nilai otomatis di-escape, kecuali hasil html`` lain */
  class Aman { constructor(s) { this.s = s; } toString() { return this.s; } }
  const PETA = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = v => String(v).replace(/[&<>"']/g, c => PETA[c]);
  const nilai = v => v === null || v === undefined || v === false || v === true ? '' : v instanceof Aman ? v.s : Array.isArray(v) ? v.map(nilai).join('') : esc(v);
  const html = (s, ...v) => { let o = s[0]; for (let i = 0; i < v.length; i++) o += nilai(v[i]) + s[i + 1]; return new Aman(o); };
  const ik = (n, k) => new Aman(`<svg class="ik${k ? ' ' + k : ''}" viewBox="0 0 24 24" aria-hidden="true">${RFD.IKON[n] || ''}</svg>`);
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const isi = (el, t) => { if (typeof el === 'string') el = $(el); if (el) el.innerHTML = nilai(t); return el; };

  /* ---------- 2. format */
  const rp = n => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const tgl = s => { const a = String(s || '').slice(0, 10).split('-'); return a.length === 3 ? +a[2] + ' ' + BLN[a[1] - 1] + ' ' + a[0] : ''; };
  const jam = s => String(s || '').slice(11, 16);
  const urai = s => Date.parse(String(s || '').slice(0, 19).replace(' ', 'T') + '+07:00');
  let selisih = 0; // beda jam perangkat dengan server
  const kini = () => Date.now() + selisih;
  const lalu = s => { const m = Math.max(0, Math.round((kini() - urai(s)) / 60000)); return m < 1 ? 'Baru saja' : m < 60 ? m + ' mnt lalu' : m < 1440 ? Math.floor(m / 60) + ' jam lalu' : tgl(s); };
  const hpLokal = s => String(s || '').replace(/^62/, '0').replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3');
  const hp62 = v => { let s = String(v || '').replace(/\D/g, ''); if (s[0] === '0') s = '62' + s.slice(1); else if (s[0] === '8') s = '62' + s; return /^628\d{7,12}$/.test(s) ? s : ''; };
  const wa = (no, t) => 'https://wa.me/' + no + (t ? '?text=' + encodeURIComponent(t) : '');
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  /* ---------- 3. simpan lokal (boleh gagal: mode privat) */
  const simpan = { baca: (k, d) => { try { const v = localStorage.getItem('rfd_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, tulis: (k, v) => { try { localStorage.setItem('rfd_' + k, JSON.stringify(v)); } catch (e) { } }, hapus: k => { try { localStorage.removeItem('rfd_' + k); } catch (e) { } } };

  /* ---------- 4. API: text/plain (tanpa preflight CORS), dedupe, batch, ulang otomatis */
  class Galat extends Error { constructor(r) { super(r.message || 'Terjadi kendala'); this.kode = r.kode; this.data = r.data; } }
  const url = () => (window.APP_CONFIG || {}).GAS_URL || '';
  const siap = () => !!RFD.transport || /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url());
  async function jaringan(action, data, token, get) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 45000);
    try {
      const q = get ? '?' + new URLSearchParams(Object.assign({ a: action }, data)) : '';
      const r = await fetch(url() + q, get ? { signal: ac.signal, redirect: 'follow' } : { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action, data, token }), signal: ac.signal, redirect: 'follow' });
      return await r.json();
    } finally { clearTimeout(t); }
  }
  const tunda = ms => new Promise(r => setTimeout(r, ms));
  async function kirim(action, data, o) {
    if (!siap()) throw new Galat({ message: 'Alamat server belum diisi. Buka js/config.js dan tempel URL /exec.', kode: 'CONFIG' });
    const coba = o.ulang ? 3 : 1;
    for (let i = 1; ; i++) {
      let r;
      try { r = await (RFD.transport || jaringan)(action, data, o.token, o.get); }
      catch (e) { if (i < coba) { await tunda(500 * i * i); continue; } throw new Galat({ message: navigator.onLine === false ? 'Anda sedang offline. Periksa koneksi internet.' : 'Server belum merespons. Coba lagi.', kode: 'JARINGAN' }); }
      if (r.success) { if (r.nq) setTimeout(() => (RFD.transport || jaringan)('notif.dorong', {}, '').catch(() => { }), 50); return r.data; } // pengiriman WA/email di latar
      if (r.kode === 'SIBUK' && i < 3) { await tunda(700 * i); continue; }
      if (r.kode === 'SESI' && o.token && RFD.sesiHabis) RFD.sesiHabis();
      throw new Galat(r);
    }
  }
  const terbang = {}; let epoch = 0;
  /* baca: permintaan kembar menumpang janji yang sama */
  function baca(action, data, o) {
    o = Object.assign({ ulang: true }, o); data = data || {};
    const k = [epoch, action, JSON.stringify(data), o.token || ''].join('|');
    if (!terbang[k]) { terbang[k] = kirim(action, data, o); terbang[k].then(() => delete terbang[k], () => delete terbang[k]); }
    return terbang[k];
  }
  /* tulis: hanya diulang otomatis bila membawa kunci idem (aman, tidak dobel) */
  function tulis(action, data, o) { epoch++; return kirim(action, data || {}, Object.assign({ ulang: !!(data && data.idem) }, o)); }

  /* ---------- 5. pesan singkat */
  function roti(t, jenis) {
    let w = $('.roti'); if (!w) { w = document.createElement('div'); w.className = 'roti'; w.setAttribute('role', 'status'); w.setAttribute('aria-live', 'polite'); if (w.showPopover) w.popover = 'manual'; document.body.appendChild(w); }
    if (w.showPopover) { try { w.hidePopover(); } catch (e) { } w.showPopover(); } // selalu di atas dialog
    const d = document.createElement('div'); if (jenis === 'galat') d.className = 'galat';
    isi(d, html`${ik(jenis === 'galat' ? 'triangle-alert' : 'circle-check')}<span>${t}</span>`); w.appendChild(d);
    while (w.children.length > 3) w.firstChild.remove();
    setTimeout(() => { d.remove(); if (!w.children.length && w.hidePopover) { try { w.hidePopover(); } catch (e) { } } }, jenis === 'galat' ? 5200 : 2600);
  }
  const gagal = e => { console.warn(e); roti(e.message || 'Terjadi kendala', 'galat'); };

  /* ---------- 6. dialog */
  function dialog(t, o) {
    o = o || {}; const d = document.createElement('dialog'); d.className = 'dlg ' + (o.kelas || ''); d.setAttribute('aria-label', o.label || 'Dialog'); isi(d, t);
    document.body.appendChild(d); document.documentElement.style.overflow = 'hidden'; d.showModal();
    const bersih = () => { d.remove(); if (!$('dialog[open]')) document.documentElement.style.overflow = ''; if (o.tutup) o.tutup(); };
    d.addEventListener('close', bersih, { once: true });
    d.addEventListener('mousedown', e => { if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) d.close(); } });
    return d;
  }
  const kepala = t => html`<div class="kep"><h2>${t}</h2><button class="tbi" data-aksi="tutup-dialog" aria-label="Tutup">${ik('x')}</button></div>`;
  function tanya(judul, teks, ya, o) {
    o = o || {};
    return new Promise(ok => {
      let hasil = null;
      const d = dialog(html`${kepala(judul)}<form method="dialog" class="badan"><p>${teks}</p>${o.isian ? html`<label class="bd"><span>${o.isian}</span><input class="in" name="x" maxlength="120"></label>` : ''}<div class="dua"><button type="button" class="tb l" data-aksi="tutup-dialog">Batal</button><button class="tb ${o.bahaya ? 'm' : 'p'}" value="ya">${ya}</button></div></form>`, { label: judul, tutup: () => ok(hasil) });
      $('form', d).addEventListener('submit', () => { hasil = { isian: $('[name=x]', d) ? $('[name=x]', d).value.trim() : '' }; });
    });
  }

  /* ---------- 7. delegasi klik: satu pendengar untuk seluruh aplikasi */
  const AKSI = { 'tutup-dialog': el => el.closest('dialog').close() };
  document.addEventListener('click', e => { const el = e.target.closest('[data-aksi]'); if (!el || el.disabled) return; const f = AKSI[el.dataset.aksi]; if (f) { if (el.tagName === 'A') e.preventDefault(); f(el, e); } });
  document.addEventListener('error', e => { // gambar gagal dimuat → cadangan Drive → ikon
    const g = e.target; if (g.tagName !== 'IMG') return;
    const m = g.src.match(/googleusercontent\.com\/d\/([\w-]+)/);
    if (m && !g.dataset.coba) { g.dataset.coba = 1; g.src = 'https://drive.google.com/thumbnail?id=' + m[1] + '&sz=w800'; return; }
    const w = g.closest('.foto'); if (w && !w.classList.contains('tanpa')) { w.classList.add('tanpa'); g.outerHTML = nilai(ik(w.dataset.ikon || 'image')); } else if (!w) g.hidden = true;
  }, true);

  const urlFoto = (u, w) => /googleusercontent\.com\/d\/[\w-]+$/.test(u) ? u + '=w' + (w || 640) : u;
  const foto = (u, alt, o) => { o = o || {}; return u ? html`<div class="foto ${o.kelas}" data-ikon="${o.ikon || 'image'}"><img src="${urlFoto(u, o.w)}" alt="${alt || ''}" ${o.segera ? new Aman('fetchpriority="high"') : new Aman('loading="lazy" decoding="async"')}>${o.dalam}</div>` : html`<div class="foto tanpa ${o.kelas}">${ik(o.ikon || 'image')}${o.dalam}</div>`; };

  /* Kompres di browser sebelum unggah (maks. 2 MB di server) */
  async function kompres(file, maks) {
    if (!file || !/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Pilih gambar JPG, PNG, atau WebP');
    const b = await createImageBitmap(file).catch(() => { throw new Error('Gambar tidak bisa dibaca'); });
    for (let s = Math.min(1, (maks || 1400) / Math.max(b.width, b.height)), q = .84, i = 0; i < 5; i++, s *= .8, q -= .06) {
      const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(b.width * s)); c.height = Math.max(1, Math.round(b.height * s));
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q); if (d.length < 1.6e6) return d;
    }
    throw new Error('Gambar terlalu besar');
  }
  const salin = async (t, pesan) => { try { await navigator.clipboard.writeText(t); roti(pesan || 'Tersalin'); } catch (e) { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; (document.querySelector('dialog[open]') || document.body).appendChild(a); a.select(); const ok = document.execCommand('copy'); a.remove(); roti(ok ? pesan || 'Tersalin' : 'Tidak bisa menyalin. Salin manual: ' + t, ok ? '' : 'galat'); } };
  function unduh(nama, isiBerkas, tipe) { const u = URL.createObjectURL(isiBerkas instanceof Blob ? isiBerkas : new Blob([isiBerkas], { type: tipe })), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  const muatan = {};
  const muat = (src, css) => muatan[src] || (muatan[src] = new Promise((ok, no) => { const e = document.createElement(css ? 'link' : 'script'); if (css) { e.rel = 'stylesheet'; e.href = src; } else { e.src = src; e.async = false; } e.onload = ok; e.onerror = () => { delete muatan[src]; e.remove(); no(new Error('Gagal memuat bagian aplikasi. Periksa koneksi.')); }; document.head.appendChild(e); }));

  /* ---------- 8. tema */
  function terang(h) { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; }
  function tema(s) {
    const r = document.documentElement.style, ok = c => /^#[0-9a-f]{6}$/i.test(c || '');
    if (ok(s.warna_primer)) { r.setProperty('--primer', s.warna_primer); r.setProperty('--di-primer', terang(s.warna_primer) > .3 ? '#16210F' : '#FFFFFF'); const m = $('meta[name=theme-color]'); if (m) m.content = '#FAF6EF'; }
    if (ok(s.warna_aksen)) r.setProperty('--aksen', s.warna_aksen);
  }

  /* ---------- 9. data publik: tampil dari simpanan dulu, segarkan di latar */
  const AWAL = { nama_warung: 'Warung RFD', tagline: 'Revalita Food & Drink', label_hero: 'SEGAR • NIKMAT • TERJANGKAU', teks_hero: 'Rasa Rumahan.|Suasana *Hangat.*', sub_hero: 'Nikmati masakan Indonesia dan minuman segar pilihan, dimasak hangat setiap hari untuk keluarga Anda.', hero_foto_url: 'img/hero.webp', tentang_foto_url: 'img/tentang.webp', tentang_judul: 'Tempat Rasa Rumahan Menyatukan Kebersamaan', tentang_isi: 'Kami menyajikan hidangan dari bahan segar pilihan, diracik dengan resep keluarga dalam suasana yang hangat dan bersahabat.', status_toko: 'otomatis', jam_buka: '{}', tarif_ongkir: '[]', add_on_daftar: '[]', promo_aktif: 'TIDAK' };
  const B = RFD.B = { siap: false, set: AWAL, menu: [], berita: [], ulasan: [], stat: {}, clientId: '' };
  const json = (k, d) => { try { return JSON.parse(B.set[k]) || d; } catch (e) { return d; } };
  const ya = k => B.set[k] === 'YA';
  const pendengar = [];
  let cap = '', waktuBoot = 0;
  function terima(d, lokal) {
    if (d.jam && !lokal) selisih = urai(d.jam) - Date.now();
    const c = JSON.stringify([d.set, d.menu, d.berita, d.ulasan, d.stat, d.clientId, d.struk]);
    if (c === cap) return; cap = c;
    Object.assign(B, { siap: true, set: Object.assign({}, AWAL, d.set), menu: d.menu || [], berita: d.berita || [], ulasan: d.ulasan || [], stat: d.stat || {}, clientId: d.clientId || '', struk: d.struk || '' });
    tema(B.set); if (!lokal) simpan.tulis('boot', d);
    pendengar.forEach(f => f());
  }
  function segarkan() {
    waktuBoot = Date.now();
    const awal = window.__boot; window.__boot = null; // permintaan yang sudah dimulai di <head>
    const p = awal && !RFD.transport ? awal.then(r => { if (!r.success) throw new Galat(r); return r.data; }).catch(() => baca('boot', {}, { get: true })) : baca('boot', {}, { get: true });
    return p.then(d => { terima(d); return d; });
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - waktuBoot > 60000 && !document.body.classList.contains('staf')) segarkan().catch(() => { }); });

  /* status buka/tutup dihitung di perangkat dari jam buka + jam server */
  const HARI = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];
  const mnt = s => { const m = String(s || '').match(/^(\d{1,2}):(\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
  function toko() {
    const st = B.set.status_toko, j = json('jam_buka', {});
    if (st === 'manual-buka') return { buka: true, teks: 'Buka sekarang' };
    if (st === 'manual-tutup') return { buka: false, teks: 'Sedang tutup' };
    if (!B.siap) return { buka: true, teks: '' };
    const w = new Date(kini() + 7 * 3600e3), h = w.getUTCDay(), m = w.getUTCHours() * 60 + w.getUTCMinutes();
    for (const [hr, x] of [[h, m], [(h + 6) % 7, m + 1440]]) { const a = j[HARI[hr]]; if (!a || a.libur) continue; const b = mnt(a.buka), t = mnt(a.tutup); if (b === null || t === null) continue; if (x >= b && x < (t <= b ? t + 1440 : t)) return { buka: true, teks: 'Buka s/d ' + a.tutup }; }
    for (let i = 0; i < 7; i++) { const a = j[HARI[(h + i) % 7]]; if (a && !a.libur && mnt(a.buka) !== null && (i || mnt(a.buka) > m)) return { buka: false, teks: 'Tutup, buka ' + (i === 0 ? '' : i === 1 ? 'besok ' : HARI[(h + i) % 7] + ' ') + a.buka }; }
    return { buka: false, teks: 'Sedang tutup' };
  }

  Object.assign(RFD, { Aman, esc, html, ik, $, $$, isi, rp, tgl, jam, urai, kini, lalu, hpLokal, hp62, wa, uid, simpan, Galat, baca, tulis, roti, gagal, dialog, kepala, tanya, AKSI, foto, urlFoto, kompres, salin, unduh, muat, tema, json, ya, toko, HARI, siap, segarkan, terima, saatData: f => pendengar.push(f) });
  const s0 = simpan.baca('boot', null); if (s0 && s0.set) terima(s0, true);
})();
