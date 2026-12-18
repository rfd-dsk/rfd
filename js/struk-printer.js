/* struk-printer.js — ESC/POS lewat Web Bluetooth, RawBT (Android), atau dialog cetak browser. */
window.StrukPrinter = (function () {
  'use strict';
  const LAYANAN = [0x18f0, 0xff00, 0xffe0, 0xfee7, 'e7810a71-73ae-499d-8c15-faa9aef0c3f2', '49535343-fe7d-4ae5-8fa9-9fafd205e455'];
  const bawaan = { lebar: 58, rangkap: 1, potong: true, hemat: false };
  let server = {}, saluran = null, alat = null;
  const lokal = () => { try { return JSON.parse(localStorage.getItem('rfd_printer')) || {}; } catch (e) { return {}; } };
  const setel = o => { if (o) { try { localStorage.setItem('rfd_printer', JSON.stringify(Object.assign(lokal(), o))); } catch (e) { } } return Object.assign({}, bawaan, server, lokal()); };

  async function keEscpos(r, o) {
    const b = []; const t = s => { for (const c of s) b.push(c.charCodeAt(0) & 0xff); }; b.push(0x1b, 0x40, 0x1b, 0x33, o.hemat ? 24 : 30);
    for (const x of r.baris) {
      if (x.t === 'garis') { b.push(0x1b, 0x61, 0); t(x.s + '\n'); }
      else if (x.t === 'teks' || x.t === 'kotak') {
        b.push(0x1b, 0x61, x.t === 'kotak' || x.rata === 'C' ? 1 : x.rata === 'R' ? 2 : 0, 0x1b, 0x45, x.tebal ? 1 : 0, 0x1d, 0x21, x.sk === 2 ? 0x11 : x.sk === 'H' ? 0x01 : 0);
        if (x.t === 'kotak') { b.push(0x1d, 0x42, 1); t(' ' + x.s + ' '); b.push(0x1d, 0x42, 0, 0x0a); } else t(x.s + '\n');
        b.push(0x1b, 0x45, 0, 0x1d, 0x21, 0);
      } else if (x.t === 'qr') { const n = x.v.length + 3; b.push(0x1b, 0x61, 1, 0x1d, 0x28, 0x6b, 4, 0, 0x31, 0x41, 0x32, 0, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x43, r.kol === 48 ? 6 : 5, 0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x45, 0x31, 0x1d, 0x28, 0x6b, n & 255, n >> 8, 0x31, 0x50, 0x30); t(x.v); b.push(0x1d, 0x28, 0x6b, 3, 0, 0x31, 0x51, 0x30, 0x0a); }
      else if (x.t === 'bar') { const d = '{B' + x.v; b.push(0x1b, 0x61, 1, 0x1d, 0x68, 70, 0x1d, 0x77, 2, 0x1d, 0x48, 0, 0x1d, 0x6b, 73, d.length); t(d); b.push(0x0a); }
      else if (x.t === 'logo') { const g = await StrukEngine.gambar(x.u).catch(() => null); if (g) { const w = 160, h = Math.min(160, Math.round(g.height * w / g.width)), c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, w, h); k.drawImage(g, 0, 0, w, h); const p = k.getImageData(0, 0, w, h).data; b.push(0x1b, 0x61, 1, 0x1d, 0x76, 0x30, 0, w / 8, 0, h & 255, h >> 8); for (let y = 0; y < h; y++) for (let i = 0; i < w; i += 8) { let v = 0; for (let j = 0; j < 8; j++) { const q = (y * w + i + j) * 4; if (p[q] * .3 + p[q + 1] * .59 + p[q + 2] * .11 < 150) v |= 128 >> j; } b.push(v); } b.push(0x0a); } }
      else if (x.t === 'feed') { if (!o.hemat) b.push(0x0a); } else if (x.t === 'cut') { b.push(0x0a, 0x0a); if (o.potong) b.push(0x1d, 0x56, 66, 0); }
    }
    return Uint8Array.from(b);
  }
  const bisaBt = () => !!navigator.bluetooth, android = () => /Android/i.test(navigator.userAgent);
  async function sambung() {
    if (saluran && alat && alat.gatt.connected) return saluran;
    if (!alat) alat = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: LAYANAN });
    const g = await alat.gatt.connect();
    for (const s of await g.getPrimaryServices()) for (const c of await s.getCharacteristics()) if (c.properties.writeWithoutResponse || c.properties.write) { saluran = c; return c; }
    alat = null; throw new Error('Printer tidak dikenali. Coba cetak lewat RawBT atau dialog cetak.');
  }
  async function bluetooth(r, o) { const d = await keEscpos(r, o), c = await sambung(); for (let k = 0; k < (o.rangkap || 1); k++) for (let i = 0; i < d.length; i += 160) { const p = d.slice(i, i + 160); c.properties.writeWithoutResponse ? await c.writeValueWithoutResponse(p) : await c.writeValue(p); await new Promise(x => setTimeout(x, 18)); } return alat.name || 'printer'; }
  async function rawbt(r, o) { const d = await keEscpos(r, o); let s = ''; for (let k = 0; k < (o.rangkap || 1); k++) d.forEach(x => { s += String.fromCharCode(x); }); location.href = 'intent:base64,' + btoa(s) + '#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;'; }
  const GAYA = l => `@page{size:${l}mm auto;margin:0}*{box-sizing:border-box}body{margin:0;padding:2mm 0;width:${l}mm;font:${l === 80 ? '12.4px' : '12px'}/1.32 "Courier New",monospace;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}.w{width:${l === 80 ? 48 : 32}ch;margin:auto;white-space:pre;overflow:hidden}.rC,.sg{text-align:center}.rR{text-align:right}.tb-{font-weight:700}.xh span{display:inline-block;transform:scaleY(1.7);line-height:1.9}.x2 span{display:inline-block;font-size:2em;line-height:1.25}.ktk{background:#000;color:#fff;font-weight:700;text-align:center;padding:2px 0;margin:3px 0}.sg svg,.sg img{display:block;margin:4px auto}`;
  function browser(r, o) {
    const l = r.kol === 48 ? 80 : 58, f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f);
    const satu = '<div class="w">' + StrukEngine.keHtml(r) + '</div>'; f.contentDocument.write('<!doctype html><title>Struk</title><style>' + GAYA(l) + '.h{page-break-after:always}</style>' + Array.from({ length: o.rangkap || 1 }, (_, i, n) => i < (o.rangkap || 1) - 1 ? '<div class="h">' + satu + '</div>' : satu).join('')); f.contentDocument.close();
    setTimeout(() => { f.contentWindow.focus(); f.contentWindow.print(); setTimeout(() => f.remove(), 60000); }, 250);
  }
  return { pasang: s => { server = s || {}; }, setel, bisaBt, android, bluetooth, rawbt, browser, lupa: () => { alat = saluran = null; }, keEscpos };
})();
