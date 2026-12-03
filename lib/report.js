'use strict';
/* Relatório final de uma campanha, em PDF (gerado no servidor, sem dependências), com o mesmo desenho do PDF que se exporta na plataforma: horizontal, amarelo, logótipo, resumo, gráfico, tabelas, imagens e registo de emissão. */
const { Pdf } = require('./pdf');
const AUD = require('./audience');

const INK = '#151a22', MUTED = '#3e4654', ACC = '#ffe651', PEAK = '#f4b800', BAR = '#ece2ac', ALT = '#fffbe8', LINE = '#d2d6dd';
const LOGO = (() => { try { return require('node:fs').readFileSync(require('node:path').join(__dirname, 'logo.jpg')); } catch (e) { return null; } })();
const fmtPpm = x => String(Math.round(x * 100) / 100).replace('.', ',');
const modTxt = x => (x >= 1 ? fmtPpm(x) + '×/min' : '1× a cada ' + fmtPpm(Math.round(60 / x / 60 * 10) / 10) + ' min');
const nf = new Intl.NumberFormat('pt-PT', { useGrouping: 'always' });
const dShort = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const pad2 = n => String(n).padStart(2, '0');
const lisbonDayHour = t => {
  const o = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Lisbon', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(t)).forEach(p => { o[p.type] = p.value; });
  return { d: o.year + '-' + o.month + '-' + o.day, h: +o.hour };
};
const LOG_MAX = 3000;
const lisbonStamp = t => new Intl.DateTimeFormat('pt-PT', { timeZone: 'Europe/Lisbon', dateStyle: 'long', timeStyle: 'short' }).format(new Date(t));
const isoDate = d => new Date(d + 'T12:00:00Z');
const dMesExt = d => new Intl.DateTimeFormat('pt-PT', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(isoDate(d));
const dRegisto = d => new Intl.DateTimeFormat('pt-PT', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(isoDate(d));
const STATUS = { online: 'Online', atencao: 'Atenção', offline: 'Offline', fora: 'Desligado · sem sinal', novo: 'Por emparelhar' };

/* c: campanha; rows: linhas de passagens de TODAS as campanhas nos ecrãs e dias da campanha ({s,c,f,d,h,n,bad,sec});
   screens: documentos dos ecrãs; files: { id: { name, type, jpg:Buffer|null } }; now: instante da geração */
function buildReport(c, rows, screens, files, now) {
  const w = AUD.weighRows(rows, screens), mine = w.filter(x => x.r.c === c.id);
  const scr = {}; screens.forEach(s => { scr[s.id] = s; });
  const sum = (arr, k) => arr.reduce((a, x) => a + k(x), 0);
  const plays = sum(mine, x => x.r.n), views = Math.round(sum(mine, x => x.impr));
  const byScr = {}, byFile = {};
  mine.forEach(x => {
    const s = byScr[x.r.s] = byScr[x.r.s] || { n: 0, v: 0 }; s.n += x.r.n; s.v += x.impr;
    const f = byFile[x.r.f] = byFile[x.r.f] || { n: 0, v: 0 }; f.n += x.r.n; f.v += x.impr; (f.scr = f.scr || {})[x.r.s] = 1;
  });
  const nScr = Object.keys(byScr).length, M = 40, ALL = screens.length;
  const doc = new Pdf({
    title: 'Relatório final · ' + c.name, landscape: true,
    footer: (d, n, t) => {
      d.rect(M, d.H - 32, d.W - 2 * M, 2, ACC);
      d.text(M, d.H - 18, 'Enif DOOH', { size: 8, color: MUTED, w: 'Light' });
      d.text(d.W - M, d.H - 18, 'Página ' + n + ' de ' + t, { size: 8, color: MUTED, align: 'r', w: 'Light' });
    }
  });
  const PW = doc.W, PH = doc.H, W = PW - 2 * M, BOT = PH - 34;
  const venue = id => (scr[id] ? scr[id].venue + ' (' + id + ')' : id);
  let y = 0;
  const title = t => {
    if (y > PH - 110) { doc.addPage(); y = M; }
    doc.rect(M, y - 10, 4, 14, PEAK);
    doc.text(M + 12, y, t, { size: 12, w: 'SemiBold', color: INK }); y += 8;
  };
  // tabela como a do PDF da plataforma: cabeçalho amarelo, linhas alternadas, cabeçalho repetido; colunas ao tamanho do conteúdo, as numéricas com largura fixa
  const table = (heads, aligns, data, o) => {
    o = o || {}; const size = o.size || 9, pad = o.pad || 5, rh = size * 1.15 + 2 * pad, fixed = o.fixed || {};
    const want = heads.map((h, i) => fixed[i] || Math.max(doc.width(h, size, 'SemiBold'), ...data.map(r => doc.width(r[i], size, 'Regular'))) + 2 * pad);
    const fx = heads.reduce((a, h, i) => a + (fixed[i] || 0), 0), au = heads.reduce((a, h, i) => a + (fixed[i] ? 0 : want[i]), 0), k = (W - fx) / au;
    const widths = want.map((w, i) => fixed[i] ? w : w * k);
    const cell = (x, yy, v, i, w) => {
      let t = String(v); while (t.length > 3 && doc.width(t, size, w) > widths[i] - 2 * pad) t = t.slice(0, -2) + '…';
      doc.text(aligns[i] === 'r' ? x + widths[i] - pad : x + pad, yy + pad + size * 0.85, t, { size, w, color: INK, align: aligns[i] === 'r' ? 'r' : 'l' });
    };
    const head = () => {
      doc.rect(M, y, W, rh, ACC);
      let x = M; heads.forEach((h, i) => { cell(x, y, h, i, 'SemiBold'); x += widths[i]; });
      y += rh;
    };
    if (y + 2 * rh > BOT) { doc.addPage(); y = M; }
    head();
    data.forEach((r, n) => {
      if (y + rh > BOT) { doc.addPage(); y = M; head(); }
      if (n % 2) doc.rect(M, y, W, rh, ALT);
      let x = M; r.forEach((v, i) => { cell(x, y, v, i, 'Regular'); x += widths[i]; });
      y += rh;
    });
    y += 22;
  };
  // cabeçalho: logótipo à esquerda, título à direita
  const LH = 92;
  if (LOGO) doc.image(LOGO, M, M, LH, LH);
  doc.text(PW - M, M + 40, 'Relatório de Insights', { size: 22, w: 'Bold', color: INK, align: 'r' });
  const sub = 'Visibilidade com Inteligência', pre = 'Enif DOOH - ';
  doc.text(PW - M, M + 62, sub, { size: 11, w: 'Italic', color: INK, align: 'r' });
  doc.text(PW - M - doc.width(sub, 11, 'Italic'), M + 62, pre, { size: 11, w: 'Medium', color: INK, align: 'r' });
  y = M + LH + 28;
  const days = c.noEnd ? 0 : Math.round((isoDate(c.end) - isoDate(c.start)) / 864e5) + 1;
  const infos = (c.client ? [['Cliente: ', c.client]] : []).concat([['Campanha: ', c.name],
    ['Ecrãs: ', nScr === ALL || ALL === 0 ? 'Todos os ecrãs (' + ALL + ')' : (nScr === 1 ? venue(Object.keys(byScr)[0]).replace(/ \(.*\)$/, '') + ' · ' + (scr[Object.keys(byScr)[0]].spot || '') : nScr + ' de ' + ALL + ' ecrãs')],
    ['Período: ', c.noEnd ? 'desde ' + dMesExt(c.start) + ' (sem data de fim)' : dMesExt(c.start) + ' a ' + dMesExt(c.end) + ' (' + days + (days === 1 ? ' dia' : ' dias') + ')']]);
  infos.forEach(l => {
    doc.text(M, y, l[0], { size: 10, color: MUTED, w: 'Light' });
    doc.text(M + doc.width(l[0], 10, 'Light'), y, l[1], { size: 10, color: INK, w: 'Medium' }); y += 13;
  });
  doc.text(M, y, 'Gerado automaticamente em ' + lisbonStamp(now), { size: 10, color: MUTED, w: 'Light' }); y += 13 + 8;
  if (!mine.length) doc.text(M, y + 10, 'Sem reproduções neste período para a seleção.', { size: 10, color: INK });
  // resumo
  if (mine.length) {
    const cw4 = W / 4, hd = ['Visualizações estimadas', 'Passagens', 'Ecrãs com reprodução', 'Média por ecrã'];
    const vals = [nf.format(views), nf.format(plays), nScr + ' de ' + ALL, nf.format(Math.round(views / nScr))];
    doc.rect(M, y, W, 27, ACC, LINE);
    hd.forEach((h, i) => doc.text(M + i * cw4 + cw4 / 2, y + 18, h, { size: 11, w: 'SemiBold', color: INK, align: 'c' }));
    y += 27; doc.rect(M, y, W, 41, ALT, LINE);
    vals.forEach((v, i) => doc.text(M + i * cw4 + cw4 / 2, y + 28, v, { size: 20, w: 'Regular', color: INK, align: 'c' }));
    for (let i = 1; i < 4; i++) doc.line(M + i * cw4, y - 27, M + i * cw4, y + 41, LINE, 0.5);
    y += 41 + 12;
    doc.text(M, y, 'Visualizações = pessoas que viram o ecrã (estimativa). Passagens = vezes que o vídeo passou no ecrã.', { size: 9, color: MUTED, w: 'Light' }); y += 22;
  }
  // gráfico: média diária de visualizações por hora do dia
  if (mine.length) {
    const nd = Math.max(1, new Set(mine.map(x => x.r.d)).size), hv = new Array(24).fill(0);
    mine.forEach(x => { hv[x.r.h] += x.impr / nd; });
    const mx = Math.max(...hv), peaks = hv.map((v, h) => [v, h]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(p => p[1]);
    if (y > PH - 190) { doc.addPage(); y = M; }
    title('Visualizações por hora do dia (média diária)');
    doc.text(M + 12, y + 10, 'Visualizações estimadas por hora, em média num dia do período.', { size: 9, color: MUTED, w: 'Light' }); y += 28;
    const x0 = M + 34, cw = W - 34, ch = 150, bw = cw / 24, yb = y + ch;
    doc.text(x0 - 6, y + 6, nf.format(Math.round(mx)), { size: 7, color: MUTED, align: 'r', w: 'Light' });
    doc.text(x0 - 6, y + ch / 2 + 2, nf.format(Math.round(mx / 2)), { size: 7, color: MUTED, align: 'r', w: 'Light' });
    doc.text(x0 - 6, yb, '0', { size: 7, color: MUTED, align: 'r', w: 'Light' });
    doc.line(x0, y + ch / 2, x0 + cw, y + ch / 2, '#e8ebf0', 0.5);
    doc.line(x0, yb, x0 + cw, yb, LINE, 0.5);
    hv.forEach((v, h) => {
      const bh = mx > 0 ? v / mx * ch : 0;
      if (bh > 0.2) doc.rect(x0 + h * bw + 2, yb - bh, bw - 4, bh, peaks.indexOf(h) > -1 ? PEAK : BAR);
      if (h % 3 === 0) doc.text(x0 + h * bw + bw / 2, yb + 11, pad2(h) + 'h', { size: 7, color: MUTED, align: 'c', w: 'Light' });
    });
    y = yb + 30;
  }
  // bloco da campanha
  const fIds = Object.keys(byFile).sort((a, b) => byFile[b].v - byFile[a].v);
  if (mine.length) {
    if (y > PH - 170) { doc.addPage(); y = M; }
    title('Campanha: ' + c.name); y += 6;
    const mt = c.ppm > 0 ? modTxt(c.ppm) + ' · ' : '';
    doc.text(M, y, (c.client ? c.client + ' · ' : '') + mt + nScr + (nScr === 1 ? ' ecrã' : ' ecrãs') + ' · ' + nf.format(plays) + ' passagens · ' + nf.format(views) + ' visualizações estimadas', { size: 10, color: MUTED, w: 'Light' });
    y += 13 + 6;
    table(['Conteúdo', 'Tipo', 'Passagens', 'Visualizações'], ['l', 'l', 'r', 'r'],
      fIds.map(id => [(files[id] && files[id].name) || 'Sem conteúdo associado', (files[id] && files[id].type) || '—', nf.format(byFile[id].n), nf.format(Math.round(byFile[id].v))]), { fixed: { 2: 72, 3: 84 } });
    const sIds = Object.keys(byScr).sort((a, b) => byScr[b].v - byScr[a].v);
    table(['Ecrã', 'Local', 'Cidade', 'Estado', 'Passagens', 'Visualizações'], ['l', 'l', 'l', 'l', 'r', 'r'],
      sIds.map(id => [id + (scr[id] && scr[id].spot ? ' · ' + scr[id].spot : ''), (scr[id] && scr[id].venue) || '—', (scr[id] && scr[id].city) || '—', (scr[id] && STATUS[scr[id].status]) || '—', nf.format(byScr[id].n), nf.format(Math.round(byScr[id].v))]), { fixed: { 4: 72, 5: 84 } });
    // imagem de cada conteúdo (o exemplo mais visto primeiro)
    const shots = fIds.filter(id => files[id] && files[id].jpg && doc.dims(files[id].jpg)).slice(0, 12);
    if (shots.length) {
      const imgH = (id, cw) => { const d = doc.dims(files[id].jpg); return Math.min(150, cw * d.h / d.w); };
      const cell = (id, x, y0, cw, draw, box) => {                                  // uma imagem com o texto por baixo; devolve a altura usada
        const f = files[id], d = doc.dims(f.jpg); let iw = cw, ih = iw * d.h / d.w;
        if (ih > 150) { ih = 150; iw = ih * d.w / d.h; }
        if (draw) { doc.image(f.jpg, x, y0, iw, ih); doc.rect(x, y0, iw, ih, null, LINE); }
        let ty = y0 + (box || ih) + 16; const nm = f.name || id;
        if (draw) doc.para(x, ty, nm, cw, { size: 11, w: 'Bold', color: INK, lh: 14 });
        ty += 14 * doc.wrap(nm, cw, 11, 'Bold').length;
        const onScr = Object.keys(byFile[id].scr || {}).sort().map(venue).join(', ') || venue(Object.keys(byScr)[0]);   // os ecrãs onde este conteúdo passou
        const sec = f.secs || parseInt(f.dur, 10) || '';
        const l1 = f.type + (f.res && f.res !== '3 formatos' ? ' · ' + f.res : '') + (f.dur ? ' · ' + f.dur : '');
        const l2 = f.type === 'Vídeo' ? (f.last ? 'Última imagem do vídeo (dura ' + sec + ' s; pediu o segundo 5)' : 'Imagem ao segundo 5') : '';
        [l1, l2].filter(Boolean).forEach(t => { if (draw) doc.para(x, ty, t, cw, { size: 9, color: MUTED, w: 'Light', lh: 12 }); ty += 12 * doc.wrap(t, cw, 9, 'Light').length; });
        const em = 'Emitido em: ' + onScr;
        if (draw) doc.para(x, ty, em, cw, { size: 9, color: MUTED, w: 'Light', lh: 12 });
        ty += 12 * doc.wrap(em, cw, 9, 'Light').length;
        return ty - y0;
      };
      const gap = 20, cw = (PW - 2 * M - gap) / 2;                              // duas imagens por linha
      const first = shots.slice(0, 2), fbox = Math.max(...first.map(id => imgH(id, cw)));
      if (y + 40 + Math.max(...first.map(id => cell(id, M, 0, cw, false, fbox))) > PH - 50) { doc.addPage(); y = M; }   // o título nunca fica sozinho no fim da página
      title(shots.length > 1 ? 'Imagens dos conteúdos' : 'Imagem do conteúdo'); y += 6;
      for (let i = 0; i < shots.length; i += 2) {
        const pair = shots.slice(i, i + 2), box = Math.max(...pair.map(id => imgH(id, cw))), hh = Math.max(...pair.map(id => cell(id, M, 0, cw, false, box)));
        if (y + hh > PH - 50) { doc.addPage(); y = M; }
        pair.forEach((id, k) => cell(id, M + k * (cw + gap), y, cw, true, box));
        y += hh + 14;
      }
    }
  }
  // registo de emissão: uma linha por conteúdo, ecrã e dia (horas seguidas somadas); sem as linhas de 1 ou 2 passagens (contam nos totais)
  if (mine.length) {
    const grp = {};
    rows.filter(r => r.c === c.id && r.n > 0).forEach(r => { const k = r.s + '|' + r.f + '|' + r.d; (grp[k] = grp[k] || []).push(r); });
    const log = [], nowD = lisbonDayHour(now);
    Object.keys(grp).forEach(k => {
      const l = grp[k].sort((a, b) => a.h - b.h); let cur = null;
      l.forEach(r => {
        if (cur && r.h === cur.b) { cur.b = r.h + 1; cur.n += r.n; }
        else { cur = { s: r.s, f: r.f, d: r.d, a: r.h, b: r.h + 1, n: r.n }; log.push(cur); }
      });
    });
    log.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0) || venue(a.s).localeCompare(venue(b.s), 'pt') || a.a - b.a);
    const all = log.length, big = log.filter(e => e.n >= 3), small = all > 20 ? all - big.length : 0, smallN = log.reduce((a, e) => a + (e.n < 3 ? e.n : 0), 0);
    const use = small ? big : log, shown = use.slice(0, LOG_MAX);
    if (y > PH - 140) { doc.addPage(); y = M; }
    title('Registo de emissão (' + nf.format(use.length) + ' registos' + (use.length > shown.length ? ', mostrados os ' + nf.format(shown.length) + ' mais recentes' : '') + ')'); y += 6;
    if (small) { doc.text(M, y + 4, nf.format(small) + (small === 1 ? ' registo com 1 ou 2 passagens (' : ' registos com 1 ou 2 passagens (') + nf.format(smallN) + ' no total) ' + (small === 1 ? 'não aparece aqui, mas conta' : 'não aparecem aqui, mas contam') + ' nos totais.', { size: 8, color: MUTED, w: 'Light' }); y += 16; }
    table(['Data', 'Local', 'Ecrã', 'Vídeo', 'Entrou', 'Saiu', 'Passagens'], ['l', 'l', 'l', 'l', 'r', 'r', 'r'],
      shown.map(e => [dRegisto(e.d), (scr[e.s] && scr[e.s].venue) || e.s, e.s + (scr[e.s] && scr[e.s].spot ? ' · ' + scr[e.s].spot : ''), (files[e.f] && files[e.f].name) || e.f || '—', pad2(e.a) + ':00',
        e.d === nowD.d && nowD.h >= e.a && nowD.h < e.b ? 'Em curso' : pad2(e.b) + ':00', nf.format(e.n)]), { size: 8, pad: 4, fixed: { 6: 62 } });
  }
  return doc.build();
}
module.exports = { buildReport };
