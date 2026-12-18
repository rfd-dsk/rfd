/* struk-ui.js — kamus data pesanan, pratinjau, dan tombol cetak. */
window.StrukUI = (function () {
  'use strict';
  const R = window.RFD, { html, ik, $, isi, roti, gagal } = R;
  /* Satu kamus untuk struk, tiket dapur, dan label antar. Menerima bentuk data pelanggan maupun panel. */
  function dataPesanan(p, set, situs, kurir) {
    const lunas = p.status_bayar === 'lunas', batal = p.status === 'Dibatalkan', logo = set.logo_url || '';
    return {
      TOKO_NAMA: set.nama_warung, TOKO_TAGLINE: set.tagline, TOKO_ALAMAT: set.alamat || '', TOKO_WA: set.no_wa_admin ? R.hpLokal(set.no_wa_admin) : '', LOGO_URL: logo && /^https/.test(logo) ? R.urlFoto(logo, 200) : logo,
      KODE: p.kode, TANGGAL: p.waktu, JAM: R.jam(p.waktu), PELANGGAN: p.nama, HP: p.no_hp ? R.hpLokal(p.no_hp) : '', ALAMAT: p.alamat || '', AREA: p.area || '-', METODE: p.metode === 'antar' ? 'Antar' : p.sumber === 'kasir' ? 'Di tempat' : 'Ambil', BAYAR: p.metode_bayar,
      ITEM: p.items.map(x => ({ NAMA: x.nama, QTY: x.qty, HARGA: x.harga, SUB: x.sub, LEVEL: x.level, TAMBAHAN: x.add, CATATAN_ITEM: x.catatan, DETAIL: [x.level, x.add, x.catatan].filter(Boolean).join(', ') })),
      JUMLAH_ITEM: p.items.reduce((a, x) => a + x.qty, 0), SUBTOTAL: p.subtotal, DISKON: p.diskon, VOUCHER: p.kode_voucher, ONGKIR: p.ongkir, TOTAL: p.total, ESTIMASI: p.estimasi ? 'YA' : '',
      STATUS_BAYAR: batal ? 'DIBATALKAN' : lunas ? 'LUNAS' : p.metode_bayar === 'COD' ? 'COD - BAYAR SAAT TIBA' : 'BELUM LUNAS', LUNAS: lunas ? 'YA' : '', COD: !lunas && p.metode_bayar === 'COD' ? 'YA' : '', KURIR: kurir || '-', CATATAN: p.catatan || '',
      URL_VERIFIKASI: p.sig && /^https?:/.test(situs) ? situs + '/#/verifikasi/' + p.kode + '/' + p.sig : ''
    };
  }
  const gaya = () => { if ($('#gaya-struk')) return; const s = document.createElement('style'); s.id = 'gaya-struk'; s.textContent = '.kertas{background:#fff;color:#111;width:fit-content;max-width:100%;margin-inline:auto;padding:18px 14px;box-shadow:0 4px 20px rgba(31,61,36,.14);border-radius:4px;overflow-x:auto}.kertas .w{font:13px/1.36 "Courier New",ui-monospace,monospace;white-space:pre;width:32ch}.kertas .w.k48{width:48ch;font-size:11.5px}.kertas .rC,.kertas .sg{text-align:center}.kertas .rR{text-align:right}.kertas .tb-{font-weight:700}.kertas .xh span{display:inline-block;transform:scaleY(1.6);line-height:1.9}.kertas .x2 span{display:inline-block;font-size:2em;line-height:1.25}.kertas .ktk{background:#111;color:#fff;text-align:center;font-weight:700;padding:2px 0;margin:3px 0}.kertas .ptg{border-top:1px dashed #999;margin-top:8px}.kertas .sg svg,.kertas .sg img{display:block;margin:6px auto;max-width:100%}.kertas .sg path{fill:#111}'; document.head.appendChild(s); };
  const kertas = r => html`<div class="kertas"><div class="w k${r.kol}">${new R.Aman(StrukEngine.keHtml(r))}</div></div>`;
  function isiPratinjau(el, o, penuh) {
    gaya(); let P = StrukPrinter.setel(), r; const gbr = () => { r = StrukEngine.render(o.isi, o.data, P); isi($('.pv', el), kertas(r)); };
    isi(el, html`<div class="tumpuk">${penuh ? html`<div class="gulir" style="justify-content:center;margin:0"><button class="chip" data-l="58" aria-pressed="${P.lebar === 58 ? 'true' : 'false'}">58 mm</button><button class="chip" data-l="80" aria-pressed="${P.lebar === 80 ? 'true' : 'false'}">80 mm</button><button class="chip" data-rk>Rangkap ${P.rangkap}</button></div>` : ''}${penuh ? "" : html`<div class="pv"></div>`}<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${penuh && StrukPrinter.bisaBt() ? html`<button class="tb p" data-c="bt">${ik('bluetooth')}Printer Bluetooth</button>` : ''}${penuh && StrukPrinter.android() ? html`<button class="tb g" data-c="rawbt">${ik('smartphone')}RawBT</button>` : ''}<button class="tb ${penuh && StrukPrinter.bisaBt() ? 'g' : 'p'}" data-c="print">${ik('printer')}Cetak / Simpan PDF</button><button class="tb l" data-c="png">${ik('image')}Simpan Gambar</button>${penuh && o.wa ? html`<button class="tb l" data-c="wa">${ik('message-circle')}Kirim WA</button>` : ''}</div>${penuh ? html`<div class="pv"></div>` : ''}</div>`);
    gbr();
    el.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.l) { P = StrukPrinter.setel({ lebar: +b.dataset.l }); el.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); gbr(); }
      if (b.dataset.rk !== undefined) { P = StrukPrinter.setel({ rangkap: P.rangkap % 3 + 1 }); b.textContent = 'Rangkap ' + P.rangkap; }
      const c = b.dataset.c; if (!c) return; b.disabled = true;
      try {
        if (c === 'bt') roti('Tercetak di ' + await StrukPrinter.bluetooth(r, P)); if (c === 'rawbt') await StrukPrinter.rawbt(r, P); if (c === 'print') StrukPrinter.browser(r, penuh ? P : { rangkap: 1 });
        if (c === 'png') { const k = await StrukEngine.keKanvas(r); R.unduh((o.jenis || 'struk').toLowerCase() + '-' + o.nomor + '.png', await new Promise(x => k.toBlob(x, 'image/png'))); }
        if (c === 'wa') window.open(R.wa(o.wa, '```' + StrukEngine.keTeks(r) + '```'), '_blank', 'noopener');
      } catch (x) { if (x.name !== 'NotFoundError') { gagal(x.name === 'NetworkError' ? new Error('Printer tidak terhubung. Pastikan menyala dan dekat.') : x); if (c === 'bt') { StrukPrinter.lupa(); } } }
      b.disabled = false;
    };
  }
  /* pilihan: [{jenis, nama, isi}] → tab di dalam dialog */
  function pratinjau(o) {
    const d = R.dialog(html`${R.kepala('Cetak ' + o.nomor)}<div class="badan">${o.pilihan.length > 1 ? html`<div class="gulir" style="margin:0;padding:0" role="group" aria-label="Jenis cetakan">${o.pilihan.map((p, i) => html`<button class="chip" data-j="${i}" aria-pressed="${i ? 'false' : 'true'}">${p.nama}</button>`)}</div>` : ''}<div class="isi-pv"></div></div>`, { label: 'Cetak struk' });
    const tampil = i => isiPratinjau($('.isi-pv', d), Object.assign({}, o, o.pilihan[i]), true); tampil(0);
    d.addEventListener('click', e => { const b = e.target.closest('[data-j]'); if (b) { d.querySelectorAll('[data-j]').forEach(x => x.setAttribute('aria-pressed', x === b)); tampil(+b.dataset.j); } });
  }
  return { dataPesanan, pratinjau, sisip: (el, o) => isiPratinjau(el, o, false), kertas, gaya };
})();
