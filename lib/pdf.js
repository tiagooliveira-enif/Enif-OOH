'use strict';
/* Gerador de PDF mínimo, sem dependências: A4 (vertical ou horizontal), texto (Helvetica, com acentos), retângulos, linhas, imagens JPEG. */
const zlib = require('node:zlib');
const fs = require('node:fs');
const path = require('node:path');

const WR = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const WB = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];
const CP = { '–': 0x96, '—': 0x97, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '€': 0x80, '…': 0x85 };
/* texto → bytes WinAnsi */
function enc(s) {
  const out = [];
  for (const ch of String(s)) {
    const c = ch.codePointAt(0);
    if (CP[ch]) out.push(CP[ch]); else if (c >= 32 && c < 127) out.push(c); else if (c >= 160 && c < 256) out.push(c); else if (ch === ' ') out.push(32); else out.push(63);
  }
  return Buffer.from(out);
}
function cw(ch, bold) {
  const c = ch.codePointAt(0), t = bold ? WB : WR;
  if (c >= 32 && c <= 126) return t[c - 32];
  const base = ch.normalize('NFD')[0], b = base.codePointAt(0);
  if (b >= 32 && b <= 126 && base !== ch) return t[b - 32];
  return 556;
}
const widthOf = (s, size, bold) => { let w = 0; for (const ch of String(s)) w += cw(ch, bold); return w * size / 1000; };
const hex2 = h => { const n = parseInt(String(h).replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const f2 = n => (Math.round(n * 100) / 100).toString();
const esc = b => Buffer.from(b.toString('latin1').replace(/([\\()])/g, '\\$1'), 'latin1');

function jpegInfo(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), comps: b[i + 9] };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/* ---------- Montserrat (OFL, a letra da Enif): os mesmos ficheiros do PDF exportado na plataforma, embebidos no PDF ---------- */
const WEIGHTS = ['Thin', 'Light', 'Regular', 'Medium', 'SemiBold', 'Bold', 'Italic'];
const FONT_CACHE = {};
function loadFont(w) {
  if (w in FONT_CACHE) return FONT_CACHE[w];
  let F = null;
  try {
    const b = fs.readFileSync(path.join(__dirname, 'fonts', w + '.ttf')), tabs = {};
    for (let i = 0, n = b.readUInt16BE(4); i < n; i++) { const o = 12 + 16 * i; tabs[b.toString('latin1', o, o + 4)] = b.readUInt32BE(o + 8); }
    const head = tabs.head, hhea = tabs.hhea, upem = b.readUInt16BE(head + 18), nhm = b.readUInt16BE(hhea + 34), hmtx = tabs.hmtx, nGlyphs = b.readUInt16BE(tabs.maxp + 4);
    const adv = g => b.readUInt16BE(hmtx + 4 * Math.min(g, nhm - 1));
    const cmap = new Map(); const co = tabs.cmap;
    for (let i = 0, n = b.readUInt16BE(co + 2); i < n; i++) {                  // subtabela Unicode formato 4
      const p = b.readUInt16BE(co + 4 + 8 * i), off = co + b.readUInt32BE(co + 8 + 8 * i);
      if (b.readUInt16BE(off) !== 4 || !(p === 0 || p === 3)) continue;
      const sc = b.readUInt16BE(off + 6) / 2, ends = off + 14, starts = ends + 2 * sc + 2, deltas = starts + 2 * sc, ranges = deltas + 2 * sc;
      for (let k = 0; k < sc; k++) {
        const e = b.readUInt16BE(ends + 2 * k), st = b.readUInt16BE(starts + 2 * k), dl = b.readInt16BE(deltas + 2 * k), ro = b.readUInt16BE(ranges + 2 * k);
        for (let c = st; c <= e && c !== 0xffff; c++) {
          let g = ro === 0 ? (c + dl) & 0xffff : b.readUInt16BE(ranges + 2 * k + ro + 2 * (c - st));
          if (g && ro !== 0) g = (g + dl) & 0xffff;
          if (g && g < nGlyphs) cmap.set(c, g);
        }
      }
      break;
    }
    F = { w, buf: b, upem, adv, cmap, asc: b.readInt16BE(hhea + 4), desc: b.readInt16BE(hhea + 6), bbox: [b.readInt16BE(head + 36), b.readInt16BE(head + 38), b.readInt16BE(head + 40), b.readInt16BE(head + 42)], italic: b.readInt32BE(tabs.post + 4) / 65536, cap: tabs['OS/2'] ? b.readInt16BE(tabs['OS/2'] + 88) : 700 };
  } catch (e) { F = null; }
  return (FONT_CACHE[w] = F);
}
const glyphOf = (F, ch) => {
  const c = ch.codePointAt(0); let g = F.cmap.get(c);
  if (g) return g;
  const base = ch.normalize('NFD').codePointAt(0); g = F.cmap.get(base);
  return g || F.cmap.get(63) || 0;
};
const wtName = v => (typeof v === 'string' && WEIGHTS.indexOf(v) > -1 ? v : v === true ? 'Bold' : 'Regular');

class Pdf {
  constructor(opts) {
    this.W = opts && opts.landscape ? 841.89 : 595.28; this.H = opts && opts.landscape ? 595.28 : 841.89; this.pages = []; this.imgs = []; this.title = (opts && opts.title) || 'Documento';
    this.footer = opts && opts.footer; this.used = {}; this.addPage();
  }
  addPage() { this.cur = { ops: [], imgs: [] }; this.pages.push(this.cur); return this.cur; }
  _y(y) { return this.H - y; }
  _push(s) { this.cur.ops.push(Buffer.isBuffer(s) ? s : Buffer.from(s, 'latin1')); }
  rect(x, y, w, h, fill, stroke) {
    const parts = [];
    if (fill) parts.push(hex2(fill).map(f2).join(' ') + ' rg');
    if (stroke) parts.push(hex2(stroke).map(f2).join(' ') + ' RG 0.5 w');
    parts.push(f2(x) + ' ' + f2(this._y(y + h)) + ' ' + f2(w) + ' ' + f2(h) + ' re ' + (fill && stroke ? 'B' : fill ? 'f' : 'S'));
    this._push(parts.join('\n') + '\n');
  }
  line(x1, y1, x2, y2, color, w) { this._push(hex2(color || '#cccccc').map(f2).join(' ') + ' RG ' + f2(w || 0.5) + ' w ' + f2(x1) + ' ' + f2(this._y(y1)) + ' m ' + f2(x2) + ' ' + f2(this._y(y2)) + ' l S\n'); }
  /* (x, y) = linha de base do texto; align: 'l' | 'r' | 'c' relativo a x */
  text(x, y, s, o) {
    o = o || {}; const size = o.size || 10, bold = !!o.bold; s = String(s);
    const wn = wtName(o.w || bold), F = loadFont(wn);
    const w = this.width(s, size, o.w || bold); if (o.align === 'r') x -= w; else if (o.align === 'c') x -= w / 2;
    if (F) {                                                          // Montserrat embebida: glifos em Identity-H
      const u = this.used[wn] = this.used[wn] || new Map(); let hex = '';
      for (const ch of s) { const g = glyphOf(F, ch); if (!u.has(g)) u.set(g, ch.codePointAt(0)); hex += g.toString(16).padStart(4, '0'); }
      this._push(hex2(o.color || '#1a1f36').map(f2).join(' ') + ' rg BT /FM' + wn + ' ' + f2(size) + ' Tf ' + f2(x) + ' ' + f2(this._y(y)) + ' Td <' + hex + '> Tj ET\n');
      return w;
    }
    this._push(hex2(o.color || '#1a1f36').map(f2).join(' ') + ' rg BT /' + (bold ? 'F2' : 'F1') + ' ' + f2(size) + ' Tf ' + f2(x) + ' ' + f2(this._y(y)) + ' Td (');
    this._push(esc(enc(s))); this._push(') Tj ET\n');
    return w;
  }
  /* largura de um texto (em pontos) com o tipo de letra que vai ser usado; w: true (negrito) ou o nome do peso */
  width(s, size, w) {
    const F = loadFont(wtName(w));
    if (!F) return widthOf(s, size, w === true || w === 'Bold');
    let t = 0; for (const ch of String(s)) t += F.adv(glyphOf(F, ch)); return t * size / F.upem;
  }
  wrap(s, maxW, size, bold) {
    const out = []; const self = this; String(s).split('\n').forEach(par => {
      let line = '';
      par.split(/\s+/).forEach(w => {
        if (!w) return;
        const t = line ? line + ' ' + w : w;
        if (self.width(t, size, bold) <= maxW || !line) line = t; else { out.push(line); line = w; }
      });
      out.push(line);
    });
    return out;
  }
  para(x, y, s, maxW, o) {
    o = o || {}; const size = o.size || 10, lh = o.lh || size * 1.35, ls = this.wrap(s, maxW, size, o.bold);
    ls.forEach((l, i) => this.text(x, y + i * lh, l, o)); return ls.length * lh;
  }
  image(jpg, x, y, w, h) {
    const info = jpegInfo(jpg); if (!info) return false;
    let id = this.imgs.findIndex(i => i.buf === jpg);
    if (id < 0) { this.imgs.push({ buf: jpg, info }); id = this.imgs.length - 1; }
    if (this.cur.imgs.indexOf(id) < 0) this.cur.imgs.push(id);
    this._push('q ' + f2(w) + ' 0 0 ' + f2(h) + ' ' + f2(x) + ' ' + f2(this._y(y + h)) + ' cm /Im' + id + ' Do Q\n');
    return true;
  }
  dims(jpg) { return jpegInfo(jpg); }
  build() {
    const objs = []; const add = b => { objs.push(Buffer.isBuffer(b) ? b : Buffer.from(b, 'latin1')); return objs.length; };
    add('');                                                         // 1: catálogo (preenchido no fim)
    add('');                                                         // 2: páginas
    const f1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    const f2o = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    const total = this.pages.length;
    this.pages.forEach((pg, n) => { if (this.footer) { this.cur = pg; this.footer(this, n + 1, total); } });   // o rodapé também usa letra: tem de vir antes das fontes
    const fontRes = Object.keys(this.used).map(wn => {
      const F = loadFont(wn), u = this.used[wn], gids = [...u.keys()].sort((a, b) => a - b), name = 'Montserrat-' + wn;
      const ff = zlib.deflateSync(F.buf), ffId = add(Buffer.concat([Buffer.from('<< /Filter /FlateDecode /Length ' + ff.length + ' /Length1 ' + F.buf.length + ' >>\nstream\n', 'latin1'), ff, Buffer.from('\nendstream', 'latin1')]));
      const fdId = add('<< /Type /FontDescriptor /FontName /' + name + ' /Flags 32 /FontBBox [' + F.bbox.join(' ') + '] /ItalicAngle ' + f2(F.italic) + ' /Ascent ' + F.asc + ' /Descent ' + F.desc + ' /CapHeight ' + F.cap + ' /StemV 80 /FontFile2 ' + ffId + ' 0 R >>');
      const wArr = gids.map(g => g + ' [' + Math.round(F.adv(g) * 1000 / F.upem) + ']').join(' ');
      const cidId = add('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /' + name + ' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor ' + fdId + ' 0 R /CIDToGIDMap /Identity /DW 0 /W [' + wArr + '] >>');
      let cm = '/CIDInit /ProcSet findresource begin 12 dict begin begincmap /CMapName /Adobe-Identity-UCS def /CMapType 2 def 1 begincodespacerange <0000> <FFFF> endcodespacerange\n';
      for (let i = 0; i < gids.length; i += 100) {
        const ch = gids.slice(i, i + 100); cm += ch.length + ' beginbfchar\n';
        ch.forEach(g => { const cp = u.get(g), u16 = cp > 0xffff ? String.fromCharCode(0xd800 + ((cp - 0x10000) >> 10), 0xdc00 + ((cp - 0x10000) & 0x3ff)) : String.fromCharCode(cp); cm += '<' + g.toString(16).padStart(4, '0') + '> <' + [...u16].map(c => c.charCodeAt(0).toString(16).padStart(4, '0')).join('') + '>\n'; });
        cm += 'endbfchar\n';
      }
      cm += 'endcmap CMapName currentdict /CMap defineresource pop end end';
      const tu = zlib.deflateSync(Buffer.from(cm, 'latin1')), tuId = add(Buffer.concat([Buffer.from('<< /Filter /FlateDecode /Length ' + tu.length + ' >>\nstream\n', 'latin1'), tu, Buffer.from('\nendstream', 'latin1')]));
      const t0 = add('<< /Type /Font /Subtype /Type0 /BaseFont /' + name + ' /Encoding /Identity-H /DescendantFonts [' + cidId + ' 0 R] /ToUnicode ' + tuId + ' 0 R >>');
      return '/FM' + wn + ' ' + t0 + ' 0 R';
    }).join(' ');
    const imgIds = this.imgs.map(im => add(Buffer.concat([Buffer.from('<< /Type /XObject /Subtype /Image /Width ' + im.info.w + ' /Height ' + im.info.h + ' /ColorSpace /' + (im.info.comps === 1 ? 'DeviceGray' : im.info.comps === 4 ? 'DeviceCMYK' : 'DeviceRGB') + ' /BitsPerComponent 8 /Filter /DCTDecode /Length ' + im.buf.length + ' >>\nstream\n', 'latin1'), im.buf, Buffer.from('\nendstream', 'latin1')])));
    const pageIds = [];
    this.pages.forEach((pg, n) => {
      const content = zlib.deflateSync(Buffer.concat(pg.ops));
      const cid = add(Buffer.concat([Buffer.from('<< /Filter /FlateDecode /Length ' + content.length + ' >>\nstream\n', 'latin1'), content, Buffer.from('\nendstream', 'latin1')]));
      const xo = pg.imgs.map(i => '/Im' + i + ' ' + imgIds[i] + ' 0 R').join(' ');
      pageIds.push(add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f2(this.W) + ' ' + f2(this.H) + '] /Resources << /Font << /F1 ' + f1 + ' 0 R /F2 ' + f2o + ' 0 R ' + fontRes + ' >> /XObject << ' + xo + ' >> >> /Contents ' + cid + ' 0 R >>'));
    });
    const info = add('<< /Title (' + esc(enc(this.title)).toString('latin1') + ') /Producer (Enif DOOH) /CreationDate (D:' + new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14) + 'Z) >>');
    objs[0] = Buffer.from('<< /Type /Catalog /Pages 2 0 R >>', 'latin1');
    objs[1] = Buffer.from('<< /Type /Pages /Kids [' + pageIds.map(i => i + ' 0 R').join(' ') + '] /Count ' + pageIds.length + ' >>', 'latin1');
    const parts = [Buffer.from('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n', 'latin1')], offs = []; let pos = parts[0].length;
    objs.forEach((o, i) => { offs.push(pos); const b = Buffer.concat([Buffer.from((i + 1) + ' 0 obj\n', 'latin1'), o, Buffer.from('\nendobj\n', 'latin1')]); parts.push(b); pos += b.length; });
    let x = 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n'; offs.forEach(o => { x += String(o).padStart(10, '0') + ' 00000 n \n'; });
    x += 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R /Info ' + info + ' 0 R >>\nstartxref\n' + pos + '\n%%EOF\n';
    parts.push(Buffer.from(x, 'latin1')); return Buffer.concat(parts);
  }
}
module.exports = { Pdf, widthOf, jpegInfo };
