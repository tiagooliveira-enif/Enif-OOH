'use strict';
/* Faturação: o que a contabilidade recebe no dia 1, por cliente. Sem preços e sem passagens reais: só o que está na campanha.
   data() junta as campanhas de um mês por cliente (a mesma lógica do separador «Faturação» da plataforma);
   pdf() gera o PDF (A4 horizontal, Montserrat, o desenho aprovado: um cliente nunca parte de uma página para a outra). */
const S = require('./schedule');
const { Pdf } = require('./pdf');
const fs = require('node:fs'), path = require('node:path');
const LOGO = (() => { try { return fs.readFileSync(path.join(__dirname, 'logo.jpg')); } catch (e) { return null; } })();

const NB = '\u00A0';
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const pad = n => String(n).padStart(2, '0');
const kOf = iso => +iso.slice(0, 4) * 12 + (+iso.slice(5, 7) - 1);                 // mês como número (ano × 12 + mês de 0 a 11), igual ao da plataforma
const firstDay = k => Math.floor(k / 12) + '-' + pad(k % 12 + 1) + '-01';
const lastDay = k => Math.floor(k / 12) + '-' + pad(k % 12 + 1) + '-' + pad(new Date(Date.UTC(Math.floor(k / 12), k % 12 + 1, 0)).getUTCDate());
const monthName = k => MES[k % 12] + ' de ' + Math.floor(k / 12);
const dm = iso => (+iso.slice(8, 10)) + NB + MS[+iso.slice(5, 7) - 1];
const dLong = iso => (+iso.slice(8, 10)) + ' de ' + MES[+iso.slice(5, 7) - 1] + ' de ' + iso.slice(0, 4);
const fmtPpm = x => String(Math.round(x * 100) / 100).replace('.', ',');
const anKey = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const pt = (a, b) => String(a).localeCompare(String(b), 'pt');

/* os meses que se podem ver e enviar: o em curso e os 3 anteriores */
const months = todayIso => { const c = kOf(todayIso), l = []; for (let k = c; k >= c - 3; k--) l.push(k); return l; };

function rate(c) {
  const x = c.ppm;
  if (x >= 1) return fmtPpm(x) + NB + (x === 1 ? 'passagem' : 'passagens') + ' por' + NB + 'minuto';
  return '1' + NB + 'passagem a cada ' + fmtPpm(Math.round(1 / x * 10) / 10) + NB + 'minutos';
}

/* campanhas (com datas em 'AAAA-MM-DD') e ecrãs → dados do mês k. upTo: só até esse dia (exportar a meio do mês). */
function data(k, campaigns, screens, upTo, extraOf, contents) {
  const f = firstDay(k), full = lastDay(k), t = upTo && upTo < full ? upTo : full, names = {};
  const raw = {};
  campaigns.forEach(c => {                                                          // o nome mais usado de cada cliente (maiúsculas e espaços a mais não separam clientes)
    const r = String(c.client || '').replace(/\s+/g, ' ').trim(), key = anKey(r); if (!key || key === 'sem cliente') return;
    const o = raw[key] || (raw[key] = {}); o[r] = (o[r] || 0) + 1;
  });
  Object.keys(raw).forEach(key => { const o = raw[key]; names[key] = Object.keys(o).sort((a, b) => o[b] - o[a] || pt(a, b))[0]; });
  const cname = {}; (contents || []).forEach(x => { cname[x.id] = String(x.name || '').replace(/\.[A-Za-z0-9]{2,5}$/, ''); });
  const by = {}; let semCli = 0, nC = 0;
  campaigns.forEach(c => {
    if (c.start > t || c.end < f) return;
    const a = c.start > f ? c.start : f, b = c.end < t ? c.end : t; let on = false;
    for (let d = a; d <= b; d = S.addDay(d, 1)) { if (!S.pausedOn(c, d)) { on = true; break; } }
    if (!on) return;                                                                // parada o mês inteiro: não aparece
    const key = anKey(c.client);
    if (!key || key === 'sem cliente') { semCli++; return; }
    const o = by[key] || (by[key] = { k: key, n: names[key] || c.client, rows: [] }), vs = {};
    screens.filter(s => (c.venues || []).indexOf(s.venue) > -1).forEach(s => { (vs[s.venue] = vs[s.venue] || []).push(s.id); });
    const vids = [];                                                                // os vídeos da campanha que passaram neste mês (só para «Ofertas»)
    (c.items || []).forEach(i => { const i0 = i.d0 && i.d0 > c.start ? i.d0 : c.start, i1 = i.d1 && i.d1 < c.end ? i.d1 : c.end; if (i1 >= f && i0 <= t && cname[i.f] && vids.indexOf(cname[i.f]) < 0) vids.push(cname[i.f]); });
    o.rows.push({ name: c.name, sales: c.sales || '', vs: Object.keys(vs).map(v => ({ v, ids: vs[v] })), rate: rate(c), a, b, s0: c.start, s1: c.end, noEnd: !!c.noEnd, vids });
    nC++;
  });
  const extra = new Set((extraOf || []).map(anKey));
  const isOf = x => /^ofertas?( |$)/.test(x) || extra.has(x);                                   // «Ofertas», «Ofertas Marquês/Boavista»…: tudo junto no fim, sem faturação
  const ofKeys = Object.keys(by).filter(isOf);
  if (ofKeys.length) { const g = { k: 'ofertas', n: 'Ofertas', rows: [] }; ofKeys.forEach(x => { by[x].rows.forEach(r => g.rows.push(Object.assign({ cli: by[x].n }, r))); delete by[x]; }); by.ofertas = g; }
  const cl = Object.keys(by).filter(x => x !== 'ofertas').map(x => by[x]).sort((p, q) => pt(p.n, q.n));
  Object.keys(by).forEach(x => by[x].rows.sort((p, q) => pt(p.name, q.name)));
  return { k, f, t, full, partial: t < full, cl, of: by.ofertas || null, semCli, nC, n: cl.length + (by.ofertas ? 1 : 0) };
}

const plural = (n, um, varios) => n + NB + (n === 1 ? um : varios);
function summary(D) {
  const nOf = D.of ? D.of.rows.length : 0, nF = D.nC - nOf, nm = monthName(D.k);
  return (D.partial ? 'Até dia ' + (+D.t.slice(8, 10)) + ' de ' + nm : 'Em ' + nm) + ' passaram ' + plural(D.cl.length, 'cliente', 'clientes') + ', com ' + plural(nF, 'campanha', 'campanhas') + ' a faturar' + (nOf ? ', e ' + plural(nOf, 'campanha', 'campanhas') + ' em «Ofertas», que não se fatura' : '') + '.';
}

/* ------------------------------------------------------------ PDF ------------------------------------------------------------ */
const C = { ink: '#151a22', mute: '#3e4654', acc: '#ffe651', zeb: '#fff8d6', line: '#e0e3e8', strong: '#bfc2cc', band: '#f0f0f0' };
const M = 40, PW = 841.89, PH = 595.28, BOTTOM = PH - 44, TW = PW - 2 * M;
const COLS = [135, 160, 175, 118, 70, TW - 658];
const XS = COLS.map((w, i) => M + COLS.slice(0, i).reduce((a, b) => a + b, 0));
const PADX = 12, PADY = 6;
const sp = s => String(s).replace(/\u00A0/g, ' ');                                  // o espaço que não parte conta como espaço normal na largura e no desenho

function pdf(D, now, info) {
  const doc = new Pdf({ landscape: true, title: 'Faturação · ' + monthName(D.k), footer: (d, n) => {
    d.rect(M, PH - 34, TW, 2, C.acc);
    d.text(M, PH - 18, 'Enif DOOH', { size: 8, w: 'Light', color: C.mute });
    d.text(PW / 2, PH - 18, 'Faturação · ' + monthName(D.k), { size: 8, w: 'Light', color: C.mute, align: 'c' });
    d.text(PW - M, PH - 18, 'Página ' + n, { size: 8, w: 'Light', color: C.mute, align: 'r' });
  } });
  const wd = (s, size, w) => doc.width(sp(s), size, w);
  const wrap = (s, maxW, size, w) => {
    const out = []; let cur = '';
    String(s).split(' ').forEach(word => { const t = cur ? cur + ' ' + word : word; if (wd(t, size, w) <= maxW || !cur) cur = t; else { out.push(cur); cur = word; } });
    out.push(cur); return out;
  };
  const next = D.k % 12 === 11 ? MES[0] : MES[D.k % 12 + 1];

  /* uma linha = { segs:[{t, size, w, color}], lh }; uma célula = lista de linhas (e folgas {gap}) */
  const L = (t, size, w, color, lh) => ({ segs: [{ t, size, w, color: color || C.ink }], lh: lh || size * 1.35 });
  const cellH = c => c.reduce((a, l) => a + (l.gap || l.lh), 0);
  const buildRow = (r, o) => {
    const cells = [[], [], [], [], [], []];
    if (o.name) { wrap(o.name, COLS[0] - 2 * PADX, 10.5, 'SemiBold').forEach(t => cells[0].push(L(t, 10.5, 'SemiBold', C.ink, 13))); if (o.one) cells[0].push(L(o.one, 8, 'Light', C.mute, 13)); }
    wrap(r.name, COLS[1] - 2 * PADX, 9, 'Medium').forEach(t => cells[1].push(L(t, 9, 'Medium', C.ink, 12.15)));
    if (r.sales && !o.one) cells[1].push(L(r.sales, 8, 'Light', C.mute, 12.15));
    const mw = COLS[2] - 2 * PADX;
    if (o.same) cells[2].push(L('Mesmos ecrãs', 8, 'Light', C.mute, 12)); else r.vs.forEach((x, q) => {
      const w = r.vs.length > 1 && q % 2 === 1 ? 'Medium' : 'Regular', ls = wrap(x.v, mw, 9, w);
      ls.forEach((t, i) => cells[2].push(L(t, 9, w, C.ink, 12)));
      if (x.ids.length > 1) {
        const suf = '(' + x.ids.length + NB + 'ecrãs)', lastW = wd(ls[ls.length - 1], 9, w);
        if (lastW + wd(' ', 9, w) + wd(suf, 8, 'Light') <= mw) cells[2][cells[2].length - 1].segs.push({ t: ' ' + suf, size: 8, w: 'Light', color: C.mute });
        else cells[2].push(L(suf, 8, 'Light', C.mute, 12));
      }
      if (q < r.vs.length - 1) cells[2].push({ gap: 3 });
    });
    wrap(r.rate, COLS[3] - 2 * PADX, 9, 'Regular').forEach(t => cells[3].push(L(t, 9, 'Regular', C.ink, 12.15)));
    cells[4].push(L(dm(r.a), 9, 'Medium', C.ink, 12.15));
    cells[5].push(L(dm(r.b), 9, 'Medium', C.ink, 12.15));
    const goes = r.noEnd || r.s1 > D.t;
    if (goes) cells[5].push(L(D.partial ? 'ainda decorre' : 'continua em ' + next, 7.5, 'Light', C.mute, 12.15));
    return { cells, h: Math.max.apply(null, cells.map(cellH)) + 2 * PADY };
  };
  const drawCells = (cells, y) => cells.forEach((c, i) => {
    let ty = y + PADY;
    c.forEach(l => {
      if (l.gap) { ty += l.gap; return; }
      const size = Math.max.apply(null, l.segs.map(s => s.size)); let x = XS[i] + PADX;
      l.segs.forEach(s => { x += doc.text(x, ty + l.lh / 2 + size * 0.35, sp(s.t), { size: s.size, w: s.w, color: s.color }); });
      ty += l.lh;
    });
  });

  /* blocos: um por cliente (nunca se parte a meio de uma campanha) */
  const block = (o, band) => {
    const one = band ? '' : (() => { const s = new Set(o.rows.map(r => r.sales)); return s.size === 1 && o.rows[0].sales ? o.rows[0].sales : ''; })();   // e-mail do comercial igual em todas as campanhas: aparece só uma vez, debaixo do cliente
    const sig = r => r.vs.map(x => x.v + ':' + x.ids.join()).join('|');
    const rows = o.rows.map((r, i) => buildRow(r, { name: i === 0 && !band ? o.n : '', one, same: i > 0 && r.vs.length > 0 && sig(r) === sig(o.rows[i - 1]) }));
    return { n: band ? 'Ofertas' : o.n, rows, band: band || '', bandH: band ? 13 + 2 * PADY + 4 : 0, init: o.n.trim().charAt(0).normalize('NFD').charAt(0).toUpperCase() };
  };
  const blocks = D.cl.map(o => block(o));
  const ofB = D.of ? block(D.of, 'Ofertas (sem faturação)') : null;
  const hdrCells = ['Cliente', 'Campanha', 'Ecrãs', 'Passagens contratadas', 'Início', 'Fim'].map((t, i) => wrap(t, COLS[i] - 2 * PADX, 8.5, 'SemiBold').map(x => L(x, 8.5, 'SemiBold', C.ink, 8.5 * 1.35)));
  const hdrH = Math.max.apply(null, hdrCells.map(cellH)) + 2 * PADY;

  /* cabeçalho da 1.ª página */
  if (LOGO) doc.image(LOGO, M, 43, 92, 92);
  doc.text(PW - M, 87, 'Relatório de faturação', { size: 22, w: 'Bold', color: C.ink, align: 'r' });
  const s1 = 'Enif DOOH - ', s2 = 'Visibilidade com Inteligência', w1 = wd(s1, 11, 'Medium'), w2 = wd(s2, 11, 'Italic');
  doc.text(PW - M - w1 - w2, 108, s1, { size: 11, w: 'Medium', color: C.ink }); doc.text(PW - M - w2, 108, s2, { size: 11, w: 'Italic', color: C.ink });
  const line = (y, lab, val) => { const w = doc.text(M, y, lab, { size: 10, w: 'Light', color: C.mute }); doc.text(M + w, y, val, { size: 10, w: 'Medium', color: C.ink }); };
  line(162, 'Mês: ', monthName(D.k));
  line(176, 'Período: ', dLong(D.f) + ' a ' + dLong(D.t));
  const g = now || {}, gd = g.date ? dLong(g.date) + ' às ' + pad(g.h || 0) + ':' + pad(g.m || 0) : '';
  if (gd) doc.text(M, 190, 'Gerado em ' + gd, { size: 10, w: 'Light', color: C.mute });
  wrap(summary(D), TW, 10.5, 'Medium').forEach((t, i) => doc.text(M, 216.5 + i * 15, sp(t), { size: 10.5, w: 'Medium', color: C.ink }));

  /* cabeçalho da tabela (repete-se em cada página) */
  const drawHeader = y => {
    doc.rect(M, y, TW, hdrH, C.acc);
    hdrCells.forEach((c, i) => { let ty = y + PADY; c.forEach(l => { doc.text(XS[i] + PADX, ty + l.lh / 2 + 8.5 * 0.35, l.segs[0].t, { size: 8.5, w: 'SemiBold', color: C.ink }); ty += l.lh; }); });
    doc.line(M, y + hdrH, M + TW, y + hdrH, C.line, 0.5);
    return y + hdrH;
  };
  let y = drawHeader(235), flow = 0;
  const newPage = () => { doc.addPage(); y = drawHeader(M); };
  const room = () => BOTTOM - y;
  const drawRows = (b, from, to, tint) => {                                          // desenha as linhas from..to-1 do bloco
    if (b.band && from === 0) {
      doc.rect(M, y, TW, b.bandH - 4, C.band); const bw = doc.text(XS[0] + PADX, y + PADY + 13 / 2 + 10 * 0.35, b.band, { size: 10, w: 'SemiBold', color: C.ink }); doc.text(XS[0] + PADX + bw + 8, y + PADY + 13 / 2 + 8 * 0.35, 'parcerias, permutas e ofertas', { size: 8, w: 'Light', color: C.mute }); y += b.bandH - 4;
    }
    for (let i = from; i < to; i++) {
      const r = b.rows[i];
      if (tint) doc.rect(M, y, TW, r.h, C.zeb);
      drawCells(r.cells, y); y += r.h;
      if (i === b.rows.length - 1) doc.line(M, y, M + TW, y, C.strong, 0.9); else doc.line(XS[1], y, M + TW, y, C.line, 0.4);
    }
  };
  const need = (b, from, to) => (b.band && from === 0 ? b.bandH - 4 : 0) + b.rows.slice(from, to).reduce((a, r) => a + r.h, 0);
  /* coloca um bloco: inteiro se couber; se for maior do que uma página, só parte entre campanhas */
  const place = (b, tint) => {
    let from = 0;
    while (from < b.rows.length) {
      let to = from, h = b.band && from === 0 ? b.bandH - 4 : 0;
      while (to < b.rows.length && h + b.rows[to].h <= room()) { h += b.rows[to].h; to++; }
      if (to === from) { newPage(); if (need(b, from, from + 1) > room()) { to = from + 1; } else continue; }
      drawRows(b, from, to, tint); if (info) (info.log = info.log || []).push({ p: doc.pages.length, n: b.n, from, to, of: b.rows.length }); from = to;
      if (from < b.rows.length) newPage();
    }
  };
  const fits = b => need(b, 0, b.rows.length) <= room();
  const full = BOTTOM - M - hdrH;
  const queue = blocks.slice();
  while (queue.length) {
    const b = queue[0];
    if (fits(b)) { place(b, flow++ % 2 === 1); queue.shift(); continue; }
    const j = queue.findIndex((x, i) => i > 0 && x.init === b.init && fits(x));      // enche o espaço com outro cliente da mesma letra inicial, para não perder a ordem alfabética
    if (j > 0) { const x = queue.splice(j, 1)[0]; place(x, flow++ % 2 === 1); continue; }
    if (need(b, 0, b.rows.length) <= full) { newPage(); continue; }                  // cabe numa página inteira: o cliente passa todo para a seguinte
    place(b, flow++ % 2 === 1); queue.shift();                                       // maior do que uma página: parte entre campanhas
  }
  if (ofB) {
    if (!fits(ofB) && need(ofB, 0, ofB.rows.length) <= full) newPage();
    place(ofB, false);
    const vl = D.of.rows.filter(r => (r.vids || []).length);
    if (vl.length) {                                                                 // por baixo das ofertas: os vídeos que passaram neste mês, duas colunas lado a lado, para a contabilidade saber que clientes há dentro das ofertas
      const GAP = 18, CW = (TW - GAP) / 2, HH = 20, LH = 14;
      const groups = vl.map(r => ({ name: r.name, cli: r.cli && r.cli !== 'Ofertas' ? r.cli : '', lines: r.vids.reduce((a, v) => a.concat(wrap(v, CW - 2 * PADX, 8.5, 'Light')), []) }));
      const gh = g => HH + g.lines.length * LH + 6;
      const pairs = []; for (let n = 0; n < groups.length; n += 2) pairs.push(groups.slice(n, n + 2));
      y += 18;
      if (room() < 24 + Math.max.apply(null, pairs[0].map(gh))) { doc.addPage(); y = M; }
      doc.text(M, y + 9, 'Vídeos em ofertas neste mês', { size: 10, w: 'SemiBold', color: C.ink });
      doc.text(M + wd('Vídeos em ofertas neste mês', 10, 'SemiBold') + 8, y + 8.6, 'o que passou em cada campanha', { size: 8, w: 'Light', color: C.mute }); y += 20;
      pairs.forEach(pr => {
        const h = Math.max.apply(null, pr.map(gh));
        if (room() < h) { doc.addPage(); y = M; }
        pr.forEach((g, c) => {
          const x0 = M + c * (CW + GAP);
          doc.rect(x0, y, CW, HH, C.band);
          const w1 = doc.text(x0 + PADX, y + HH / 2 + 9 * 0.35, sp(g.name), { size: 9, w: 'SemiBold', color: C.ink });
          if (g.cli) doc.text(x0 + PADX + w1 + 6, y + HH / 2 + 8 * 0.35, sp(g.cli), { size: 8, w: 'Light', color: C.mute });
          let ty = y + HH;
          g.lines.forEach(t => { doc.text(x0 + PADX, ty + LH / 2 + 8.5 * 0.35, sp(t), { size: 8.5, w: 'Light', color: C.ink }); ty += LH; doc.line(x0, ty, x0 + CW, ty, C.line, 0.3); });
        });
        y += h;
      });
    }
  }
  return doc.build();
}

/* texto do e-mail */
function mailText(D) {
  return 'Bom dia,\n\nSegue em anexo o relatório de faturação de ' + monthName(D.k) + (D.partial ? ' (até dia ' + (+D.t.slice(8, 10)) + ')' : '') + ', com os clientes que tiveram campanhas e as datas em que passaram.\n\nEnif DOOH - Visibilidade com Inteligência';
}
const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
const mailSubject = D => 'Relatório de Faturação Digitais - ' + cap(monthName(D.k));
const MES3 = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const fileName = D => 'Faturacao-' + Math.floor(D.k / 12) + '-' + MES3[D.k % 12] + (D.partial ? '-ate-dia-' + (+D.t.slice(8, 10)) : '') + '.pdf';

module.exports = { anKey, data, pdf, months, monthName, kOf, firstDay, lastDay, summary, mailText, mailSubject, fileName, rate };
