/* struk-engine.js — mengubah model teks ([C], [LR], {{KUNCI}}) + data menjadi baris cetak.
   Pratinjau, ESC/POS, PNG, dan teks WhatsApp berasal dari baris yang sama. */
window.StrukEngine = (function () {
  'use strict';
  const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const rp = n => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
  const SAT = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  function terbilang(n) { n = Math.floor(Math.abs(n)); const t = n < 12 ? SAT[n] : n < 20 ? terbilang(n - 10) + ' belas' : n < 100 ? terbilang(n / 10) + ' puluh ' + terbilang(n % 10) : n < 200 ? 'seratus ' + terbilang(n - 100) : n < 1000 ? terbilang(n / 100) + ' ratus ' + terbilang(n % 100) : n < 2000 ? 'seribu ' + terbilang(n - 1000) : n < 1e6 ? terbilang(n / 1000) + ' ribu ' + terbilang(n % 1000) : terbilang(n / 1e6) + ' juta ' + terbilang(n % 1e6); return t.replace(/\s+/g, ' ').trim(); }
  const UBAH = {
    rp: v => v === '' ? '' : rp(v), angka: v => Number(v || 0).toLocaleString('id-ID'), kapital: v => String(v).toUpperCase(), kecil: v => String(v).toLowerCase(),
    tgl: v => { const a = String(v).slice(0, 10).split('-'); return a.length === 3 ? +a[2] + ' ' + BLN[a[1] - 1] + ' ' + a[0] : v; }, kosong0: v => Number(v) ? v : '', terbilang: (v, x) => terbilang(Number(v) || 0) + (x ? ' ' + x : '')
  };
  const ada = v => Array.isArray(v) ? v.length > 0 : !(v === undefined || v === null || v === '' || v === 0 || v === false || v === '0');
  function isi(t, d) {
    t = t.replace(/\{\{#(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, (m, k, b) => (Array.isArray(d[k]) ? d[k] : []).map(x => isi(b, Object.assign({}, d, x))).join(''));
    for (let i = 0; i < 4; i++) t = t.replace(/\{\{\?(\w+)\}\}\n?([\s\S]*?)\{\{\/\1\}\}\n?/g, (m, k, b) => ada(d[k]) ? b : '');
    return t.replace(/\{\{(\w+)((?:\|[\w:]+)*)\}\}/g, (m, k, f) => { let v = d[k]; if (v === undefined || v === null) v = ''; f.split('|').filter(Boolean).forEach(x => { const a = x.split(':'); if (UBAH[a[0]] && v !== '') v = UBAH[a[0]](v, a[1]); }); return String(v).replace(/\s*\n\s*/g, ' '); });
  }
  const bersih = s => String(s).replace(/[×✕]/g, 'x').replace(/[–—−]/g, '-').replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/[•·]/g, '-').replace(/…/g, '...').replace(/\u00a0/g, ' ').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\x20-\x7e]/g, '');
  function bungkus(s, n) { const out = []; let b = (s.match(/^ +/) || [''])[0]; const ind = b; s.trim().split(/ +/).forEach(w => { while (w.length > n - ind.length) { if (b.trim()) { out.push(b); b = ind; } out.push(ind + w.slice(0, n - ind.length)); w = w.slice(n - ind.length); } if (!b.trim()) b = ind + w; else if ((b + ' ' + w).length <= n) b += ' ' + w; else { out.push(b); b = ind + w; } }); if (b.trim() || !out.length) out.push(b); return out; }
  function render(model, data, o) {
    const kol = (o && o.lebar) === 80 ? 48 : 32, out = [];
    isi(String(model || '').replace(/\r/g, ''), data).split('\n').forEach(b => {
      if (/^\s*\/\//.test(b)) return;
      const g = { rata: 'L', tebal: false, sk: 1 }; let m, jenis = '';
      while ((m = b.match(/^\[(C|L|R|B|2|H|LR|-|=|BOX|QR|BAR|LOGO|FEED|CUT)\]/))) { b = b.slice(m[0].length); const x = m[1]; if ('CLR'.includes(x) && x.length === 1) g.rata = x; else if (x === 'B') g.tebal = true; else if (x === '2') g.sk = 2; else if (x === 'H') g.sk = 'H'; else jenis = x; }
      if (jenis === '-' || jenis === '=') return out.push({ t: 'garis', s: jenis.repeat(kol) });
      if (jenis === 'LOGO') return data.LOGO_URL && out.push({ t: 'logo', u: data.LOGO_URL });
      if (jenis === 'QR') { const v = b.trim() || data.URL_VERIFIKASI; return v && out.push({ t: 'qr', v }); }
      if (jenis === 'BAR') return b.trim() && out.push({ t: 'bar', v: bersih(b.trim()) });
      if (jenis === 'FEED') return out.push({ t: 'feed' });
      if (jenis === 'CUT') return out.push({ t: 'cut' });
      const n = g.sk === 2 ? kol / 2 : kol; b = bersih(b);
      if (jenis === 'LR') {
        const [ki, ka] = b.split('||').map(x => x || ''), r = ka.trim(), sisa = n - r.length - 1;
        if (sisa < 8) { bungkus(ki, n).forEach(x => out.push(Object.assign({ t: 'teks', s: x }, g))); out.push(Object.assign({ t: 'teks', s: r.slice(0, n).padStart(n) }, g)); return; }
        const l = bungkus(ki, sisa); l.forEach((x, i) => out.push(Object.assign({ t: 'teks', s: i === 0 ? x.padEnd(n - r.length) + r : x }, g))); return;
      }
      if (jenis === 'BOX') return bungkus(b, n - 2).forEach(x => out.push({ t: 'kotak', s: x.trim(), tebal: true, sk: 1 }));
      if (!b.trim() && !jenis) return;
      bungkus(b, n).forEach(x => out.push(Object.assign({ t: 'teks', s: x }, g)));
    });
    return { kol, baris: out };
  }

  /* ---------- Code128-B */
  const P = '212222222122222221121223121322131222122213122312132212221213221312231212112232122132122231113222123122123221223211221132221231213212223112312131311222321122321221312212322112322211212123212321232121111323131123131321112313132113132311211313231113231311112133112331132131113123113321133121313121211331231131213113213311213131311123311321331121312113312311332111314111221411431111111224111422121124121421141122141221112214112412122114122411142112142211241211221114413111241112134111111242121142121241114212124112124211411212421112421211212141214121412121111143111341131141114113114311411113411311113141114131311141411131211412211214211232';
  function code128(s) { const c = [104]; for (const x of s) c.push(x.charCodeAt(0) - 32); c.push(c.reduce((a, b, i) => a + b * (i || 1), 0) % 103); let w = c.map(i => P.substr(i * 6, 6)).join('') + '2331112', out = '', on = true; for (const d of w) { out += (on ? '1' : '0').repeat(+d); on = !on; } return out; }
  function qr(v) { const q = qrcode(0, 'M'); q.addData(v); q.make(); return q; }

  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function keHtml(r) {
    return r.baris.map(b => {
      if (b.t === 'garis') return `<div>${b.s}</div>`;
      if (b.t === 'logo') return `<div class="sg"><img src="${esc(b.u)}" alt="" style="width:${r.kol === 48 ? 22 : 18}ch"></div>`;
      if (b.t === 'qr') { const q = qr(b.v), n = q.getModuleCount(); let p = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`; return `<div class="sg"><svg viewBox="-2 -2 ${n + 4} ${n + 4}" style="width:16ch" shape-rendering="crispEdges"><path d="${p}"/></svg></div>`; }
      if (b.t === 'bar') { const c = code128(b.v); let p = ''; for (let i = 0; i < c.length; i++) if (c[i] === '1') p += `M${i} 0h1v30h-1z`; return `<div class="sg"><svg viewBox="-6 0 ${c.length + 12} 30" preserveAspectRatio="none" style="width:90%;height:3.4em" shape-rendering="crispEdges"><path d="${p}"/></svg></div>`; }
      if (b.t === 'feed') return '<div>&nbsp;</div>'; if (b.t === 'cut') return '<div class="ptg"></div>';
      if (b.t === 'kotak') return `<div class="ktk">${esc(b.s)}</div>`;
      return `<div class="r${b.rata}${b.tebal ? ' tb-' : ''}${b.sk === 2 ? ' x2' : b.sk === 'H' ? ' xh' : ''}"><span>${esc(b.s)}</span></div>`;
    }).join('');
  }
  const keTeks = r => r.baris.filter(b => b.s !== undefined).map(b => { const n = b.sk === 2 ? r.kol / 2 : r.kol; return b.t === 'kotak' || b.rata === 'C' ? ' '.repeat(Math.max(0, Math.floor((n - b.s.length) / 2))) + b.s : b.rata === 'R' ? b.s.padStart(n) : b.s; }).join('\n');

  /* Dipakai untuk PNG dan raster logo */
  async function keKanvas(r) {
    const W = r.kol === 48 ? 576 : 384, cw = W / r.kol, lh = Math.round(cw * 2), H = b => b.t === 'qr' ? 230 : b.t === 'bar' ? 90 : b.t === 'logo' ? 130 : b.t === 'cut' ? 6 : b.t === 'kotak' ? lh + 12 : b.sk === 2 || b.sk === 'H' ? lh * 2 - 4 : lh;
    const c = document.createElement('canvas'); c.width = W + 40; c.height = r.baris.reduce((a, b) => a + H(b), 0) + 48; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; x.textBaseline = 'middle'; let y = 24;
    for (const b of r.baris) {
      const h = H(b);
      if (b.t === 'qr') { const q = qr(b.v), n = q.getModuleCount(), s = Math.floor(210 / n), o = (c.width - s * n) / 2; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect(o + j * s, y + 8 + i * s, s, s); }
      else if (b.t === 'bar') { const d = code128(b.v), s = Math.max(1, Math.floor((W - 20) / d.length)), o = (c.width - s * d.length) / 2; for (let i = 0; i < d.length; i++) if (d[i] === '1') x.fillRect(o + i * s, y + 6, s, 74); }
      else if (b.t === 'logo') { const g = await gambar(b.u).catch(() => null); if (g) { const s = Math.min(200 / g.width, 116 / g.height); x.drawImage(g, (c.width - g.width * s) / 2, y, g.width * s, g.height * s); } }
      else if (b.s !== undefined) {
        const sx = b.sk === 2 ? 2 : 1, sy = b.sk === 2 || b.sk === 'H' ? 1.85 : 1, lebar = b.s.length * cw * sx, o = 20 + (b.t === 'kotak' || b.rata === 'C' ? (W - lebar) / 2 : b.rata === 'R' ? W - lebar : 0);
        if (b.t === 'kotak') { x.fillRect(20, y, W, h - 4); x.fillStyle = '#fff'; }
        x.save(); x.translate(o, y + h / 2); x.scale(sx, sy); x.font = (b.tebal ? '700 ' : '500 ') + Math.round(cw * 1.62) + 'px "Courier New", monospace'; for (let i = 0; i < b.s.length; i++) x.fillText(b.s[i], i * cw, 0); x.restore(); x.fillStyle = '#000';
      }
      y += h;
    }
    return c;
  }
  const gambar = u => new Promise((ok, no) => { const g = new Image(); g.crossOrigin = 'anonymous'; g.onload = () => ok(g); g.onerror = no; g.src = u; });
  return { render, keHtml, keTeks, keKanvas, gambar, code128 };
})();
