'use strict';
/* Testes da Faturação: dados por cliente, PDF (um cliente nunca parte de uma página para a outra), e-mails editáveis, envio manual e do dia 1 (servidor SMTP falso). */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), net = require('node:net'), crypto = require('node:crypto'), zlib = require('node:zlib');
const FAT = require('../lib/faturacao');
let passed = 0; const ok = (n, c) => { assert.ok(c, n); passed++; console.log('PASS ' + n); };

/* ---------- dados ---------- */
const scr = [['ECR-001', 'Centro Comercial'], ['ECR-002', 'Centro Comercial'], ['ECR-003', 'Aeroporto'], ['ECR-004', 'Fórum']].map(([id, venue]) => ({ id, venue }));
const C = (name, client, venues, ppm, start, end, o) => Object.assign({ id: name, name, client, venues, ppm, start, end, sales: '', pauses: [] }, o || {});
const dez = 2026 * 12 + 11;
{
  const cs = [
    C('B1', 'Banco  Meridiano', ['Fórum', 'Aeroporto'], 1, '2026-12-27', '2027-01-24', { sales: 'a@x.pt' }),
    C('B2', 'banco meridiano', ['Fórum'], 0.5, '2026-12-01', '2026-12-31', { sales: 'a@x.pt' }),
    C('B3', 'Banco Meridiano', ['Centro Comercial'], 2, '2026-12-02', '2026-12-20'),
    C('Café', 'Café Estrela', ['Aeroporto'], 1, '2026-11-01', '2027-02-01', { noEnd: true }),
    C('Sem cliente', '', ['Fórum'], 1, '2026-12-01', '2026-12-31'),
    C('Parada', 'Zeta', ['Fórum'], 1, '2026-12-01', '2026-12-31', { pauses: [{ from: '2026-11-20', to: '2027-01-05' }] }),
    C('Parada metade', 'Zeta', ['Fórum'], 1, '2026-12-01', '2026-12-31', { pauses: [{ from: '2026-12-10', to: '2026-12-12' }] }),
    C('Passada', 'Antiga', ['Fórum'], 1, '2026-10-01', '2026-11-30'),
    C('Natal', 'Ofertas', ['Fórum'], 1, '2026-12-21', '2027-01-11'),
    C('Natal Marquês', 'Ofertas Marquês/Boavista', ['Fórum'], 1, '2026-12-21', '2027-01-11'),
  ];
  const D = FAT.data(dez, cs, scr);
  ok('clientes escritos de maneiras parecidas contam como um só (mostra-se o nome mais usado)', D.cl.length === 3 && D.cl[0].n === 'Banco Meridiano' && D.cl[0].rows.length === 3);
  ok('por ordem alfabética, sem «Ofertas», sem campanhas sem cliente, sem as paradas o mês inteiro, sem as que já acabaram', D.cl.map(c => c.n).join() === 'Banco Meridiano,Café Estrela,Zeta' && D.semCli === 1 && D.cl[2].rows.length === 1 && D.cl[2].rows[0].name === 'Parada metade');
  { const De = FAT.data(dez, cs, scr, null, ['café  estrela']); ok('um cliente posto à mão em «Ofertas» vai para lá (sem maiúsculas nem espaços a mais)', De.of.rows.length === 3 && De.cl.map(c => c.n).join() === 'Banco Meridiano,Zeta' && De.of.rows.some(r => r.cli === 'Café Estrela')); }
  { const cs2 = cs.map(c => Object.assign({}, c, { items: c.client === 'Ofertas' ? [{ f: 'v1', d0: null, d1: null }, { f: 'v2', d0: '2027-02-01', d1: null }, { f: 'v3', d0: null, d1: null }] : [{ f: 'v1', d0: null, d1: null }] }));
    const Dv = FAT.data(dez, cs2, scr, null, null, [{ id: 'v1', name: 'Natal_Camara.mp4' }, { id: 'v2', name: 'Janeiro.mp4' }, { id: 'v3', name: 'Outro.mov' }]);
    ok('vídeos das ofertas: os que passaram neste mês, sem extensão; o que só começa depois fica de fora; só as ofertas os levam no PDF', Dv.of.rows[0].vids.join() === 'Natal_Camara,Outro' && !Dv.of.rows[0].vids.includes('Janeiro')); }
  ok('«Ofertas» fica à parte e não conta como cliente', D.of && D.of.rows.length === 2 && D.n === 4 && D.nC === 7);
  const b1 = D.cl[0].rows.find(r => r.name === 'B1');
  ok('início e fim dentro do mês; a campanha que continua traz as datas reais', b1.a === '2026-12-27' && b1.b === '2026-12-31' && b1.s1 === '2027-01-24' && D.cl[1].rows[0].a === '2026-12-01' && D.cl[1].rows[0].noEnd === true);
  ok('ecrãs agrupados por local e ritmo contratado por extenso', b1.vs.length === 2 && b1.vs[0].v === 'Aeroporto' && b1.vs[1].v === 'Fórum' && D.cl[0].rows.find(r => r.name === 'B3').vs[0].ids.join() === 'ECR-001,ECR-002' && b1.rate === '1\u00A0passagem por\u00A0minuto' && D.cl[0].rows.find(r => r.name === 'B2').rate === '1\u00A0passagem a cada 2\u00A0minutos' && D.cl[0].rows.find(r => r.name === 'B3').rate === '2\u00A0passagens por\u00A0minuto');
  ok('o resumo da frase', FAT.summary(D) === 'Em dezembro de 2026 passaram 3\u00A0clientes, com 5\u00A0campanhas a faturar, e 2\u00A0campanhas em «Ofertas», que não se fatura.');
  const Dm = FAT.data(dez, cs, scr, '2026-12-15');
  ok('a meio do mês: só até ao dia pedido e o que começa depois fica de fora', Dm.partial && Dm.t === '2026-12-15' && Dm.full === '2026-12-31' && Dm.cl[0].rows.every(r => r.b <= '2026-12-15') && !Dm.cl[0].rows.some(r => r.name === 'B1') && !Dm.of);
  ok('os meses que se podem ver: o em curso e os 3 anteriores', FAT.months('2027-01-15').join() === [2027 * 12, 2026 * 12 + 11, 2026 * 12 + 10, 2026 * 12 + 9].join() && FAT.monthName(dez) === 'dezembro de 2026');
  const pdf = FAT.pdf(D, { date: '2026-12-30', h: 15, m: 20 });
  ok('o PDF é válido (A4 horizontal)', pdf.slice(0, 5).toString() === '%PDF-' && /MediaBox \[0 0 841\.89 595\.28\]/.test(pdf.toString('latin1')) && pdf.length > 5000);
}

/* ---------- regra das páginas ---------- */
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
function gen(seed, n) {
  let x = seed; const rnd = m => { x = (x * 1103515245 + 12345) & 0x7fffffff; return x % m; };
  const cs = []; const names = [];
  for (let i = 0; i < n; i++) names.push(letters[rnd(8)] + String.fromCharCode(97 + rnd(26)) + String.fromCharCode(97 + rnd(26)) + ' ' + i);
  names.sort((a, b) => a.localeCompare(b, 'pt')).forEach(cn => { const k = 1 + rnd(5); for (let j = 0; j < k; j++) cs.push(C(cn + ' campanha ' + j, cn, rnd(2) ? ['Fórum'] : ['Fórum', 'Aeroporto', 'Centro Comercial'], [1, 0.5, 2][rnd(3)], '2026-12-0' + (1 + rnd(8)), '2027-01-20', { sales: rnd(3) ? '' : 'v@x.pt' })); });
  return cs;
}
let pulled = 0;
for (let seed = 1; seed <= 60; seed++) {
  const D = FAT.data(dez, gen(seed, 14 + seed % 9), scr), info = {};
  FAT.pdf(D, { date: '2026-12-30', h: 9, m: 0 }, info);
  const L = info.log, byClient = {};
  L.forEach((e, i) => { (byClient[e.n] = byClient[e.n] || []).push(i); });
  const whole = Object.keys(byClient).every(n => byClient[n].length === 1 && L[byClient[n][0]].from === 0 && L[byClient[n][0]].to === L[byClient[n][0]].of);   // cada cliente numa só página, inteiro
  const order = L.map(e => e.n === 'Ofertas' ? '~' : e.n.charAt(0));
  const monotonic = order.every((c, i) => !i || order[i - 1] <= c);                                                                                               // a letra inicial nunca recua: a ordem alfabética mantém-se
  const alpha = D.cl.map(c => c.n), placed = L.map(e => e.n);
  if (placed.join() !== alpha.join()) pulled++;
  assert.ok(whole && monotonic && placed.length === alpha.length, 'regra das páginas (semente ' + seed + ')');
}
ok('60 relatórios de teste: cada cliente fica inteiro numa só página e a ordem alfabética (por letra) mantém-se', true);
ok('quando um cliente não cabe, outro da mesma letra sobe para ocupar o espaço (aconteceu em pelo menos um caso)', pulled > 0);
{
  const cs = []; for (let j = 0; j < 40; j++) cs.push(C('Grande ' + String(j).padStart(2, '0'), 'Grande Cliente', ['Fórum', 'Aeroporto'], 1, '2026-12-01', '2026-12-31'));
  cs.push(C('Pequena', 'Zeta', ['Fórum'], 1, '2026-12-01', '2026-12-31'), C('Oferta', 'Ofertas', ['Fórum'], 1, '2026-12-01', '2026-12-31'));
  const info = {}; FAT.pdf(FAT.data(dez, cs, scr), { date: '2026-12-30', h: 9, m: 0 }, info);
  const g = info.log.filter(e => e.n === 'Grande Cliente');
  ok('um cliente maior do que uma página só parte entre campanhas (nunca a meio de uma)', g.length >= 2 && g.reduce((a, e) => a + e.to - e.from, 0) === 40 && g.every((e, i) => !i || e.from === g[i - 1].to) && info.log[info.log.length - 1].n === 'Ofertas');
}

/* ---------- servidor: e-mails, envio manual e envio do dia 1 ---------- */
const inbox = [];
const smtp = net.createServer(sock => {
  let mode = 'cmd', buf = '', from = '', tos = [];
  sock.write('220 fake ESMTP\r\n');
  sock.on('data', d => {
    buf += d.toString('latin1');
    for (;;) {
      if (mode === 'data') { const i = buf.indexOf('\r\n.\r\n'); if (i < 0) return; inbox.push({ from, tos, raw: buf.slice(0, i) }); buf = buf.slice(i + 5); mode = 'cmd'; sock.write('250 2.0.0 Ok: queued as FAKE' + inbox.length + '\r\n'); continue; }
      const i = buf.indexOf('\r\n'); if (i < 0) return; const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (/^EHLO/i.test(line)) sock.write('250-fake\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
      else if (/^AUTH PLAIN/i.test(line)) sock.write('235 2.7.0 ok\r\n');
      else if (/^MAIL FROM/i.test(line)) { from = line; tos = []; sock.write('250 ok\r\n'); }
      else if (/^RCPT TO/i.test(line)) { const t = /<([^>]+)>/.exec(line)[1]; tos.push(t); sock.write(/^recusa@/.test(t) ? '550 5.1.1 <' + t + '>: destinatário inexistente\r\n' : '250 ok\r\n'); }
      else if (/^DATA/i.test(line)) { mode = 'data'; sock.write('354 go\r\n'); }
      else if (/^QUIT/i.test(line)) { sock.write('221 bye\r\n'); sock.end(); } else sock.write('500 ?\r\n');
    }
  });
  sock.on('error', () => { });
});
const attachment = m => { const a = /filename="([^"]+)"\r\nContent-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n--/.exec(m.raw); return a ? { name: a[1], data: Buffer.from(a[2].replace(/\s+/g, ''), 'base64') } : null; };

async function main() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'enif-fat-'));
  await new Promise(r => smtp.listen(0, '127.0.0.1', r));
  Object.assign(process.env, { DATA_DIR: tmp, ADMIN_NAME: 'Tiago', ADMIN_EMAIL: 'tiago@enif.pt', ADMIN_PASS: 'segredo-inicial', PORT: '0', CONFIG_FILE: path.join(tmp, 'sem.json'),
    SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.address().port), SMTP_PLAIN: '1', SMTP_USER: 'u', SMTP_PASS: 'p', SMTP_FROM: 'Enif DOOH <relatorios@enif.pt>' });
  const { server, db, fatTick, fatPending } = require('../server');
  const S = require('../lib/schedule');
  await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (m, p, body, tok) => {
    const r = await fetch(base + p, { method: m, headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body === undefined ? undefined : JSON.stringify(body) });
    let j = null; try { j = await r.clone().json(); } catch (e) { /* sem ação */ }
    return { s: r.status, j, r };
  };
  const today = S.lisbonNow('Europe/Lisbon').date, plus = n => S.addDay(today, n), kNow = FAT.kOf(today);
  const adm = (await call('POST', '/api/login', { email: 'tiago@enif.pt', pass: 'segredo-inicial' })).j.token;
  const op = (coll, id, doc) => ({ op: 'put', coll, id, doc });
  const scrDoc = id => ({ id, venue: 'Fórum', city: 'Braga', spot: 'Átrio ' + id, type: 'Painel horizontal', res: '1920×1080', limit: 5, order: [], draft: null, loc: { addr: '', lat: null, lng: null, env: 'centro', pop: null } });
  const camp = (id, o) => op('campaigns', id, Object.assign({ id, name: 'Camp ' + id, client: 'Cliente ' + id, venues: ['Fórum'], start: plus(-10), end: plus(5), h0: 0, h1: 24, ppm: 1, dur: 10, priority: 'Normal', manual: false, color: 1, sales: '', items: [] }, o || {}));
  let st = (await call('GET', '/api/state', undefined, adm)).j;
  ok('o estado do administrador traz a faturação (sem e-mails e sem envios)', st.fat && st.fat.to.length === 0 && st.fat.log.length === 0 && st.fat.months.length === 4 && st.fat.months[0] === kNow);

  // sem campanhas e sem e-mails: não envia
  let r = await call('POST', '/api/faturacao/send', { k: kNow }, adm);
  ok('sem campanhas no mês: não envia nada', r.s === 400 && /Sem campanhas/.test(r.j.error) && inbox.length === 0);
  const put = (coll, id, doc) => db.prepare("INSERT OR REPLACE INTO docs(coll,id,json,seq) VALUES(?,?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM docs))").run(coll, id, JSON.stringify(doc));
  put('screens', 'ECR-001', scrDoc('ECR-001')); put('screens', 'ECR-002', scrDoc('ECR-002'));
  [camp('CA', { client: 'Banco Meridiano', sales: 'comercial@x.pt' }), camp('CB', { client: 'Banco  Meridiano', sales: 'comercial@x.pt' }), camp('CC', { client: 'Ofertas' })].forEach(o => put('campaigns', o.id, o.doc));
  r = await call('POST', '/api/faturacao/send', { k: kNow }, adm);
  ok('sem e-mails da contabilidade definidos: não envia', r.s === 400 && /e-mails da contabilidade/.test(r.j.error) && inbox.length === 0);

  // e-mails editáveis
  r = await call('POST', '/api/faturacao/mails', { to: 'mau', cc: '' }, adm); ok('e-mail inválido recusado', r.s === 400 && /inválido: mau/.test(r.j.error));
  r = await call('POST', '/api/faturacao/mails', { to: '', cc: 'cc@enif.pt' }, adm); ok('pelo menos um e-mail da contabilidade', r.s === 400);
  r = await call('POST', '/api/faturacao/mails', { to: 'Conta@X.pt; faturas@x.pt, conta@x.pt', cc: 'tiago@enif.pt' }, adm);
  ok('guarda os e-mails (minúsculas, sem repetidos, vírgula ou ponto e vírgula)', r.s === 200 && r.j.to.join() === 'conta@x.pt,faturas@x.pt' && r.j.cc.join() === 'tiago@enif.pt');
  st = (await call('GET', '/api/state', undefined, adm)).j;
  ok('os e-mails aparecem no estado e a alteração fica na auditoria', st.fat.to.join() === 'conta@x.pt,faturas@x.pt' && st.auditLog.some(a => a.what === 'Alterou os e-mails da faturação'));
  r = await call('POST', '/api/faturacao/ofertas', { list: ['Banco Meridiano', 'banco  meridiano', ' Clube X '] }, adm);
  ok('lista manual de ofertas: guarda sem repetidos nem espaços a mais', r.s === 200 && r.j.list.join() === 'Banco Meridiano,Clube X');
  st = (await call('GET', '/api/state', undefined, adm)).j;
  ok('a lista aparece no estado, a auditoria regista, e o servidor passa o cliente para «Ofertas»', st.fat.of.join() === 'Banco Meridiano,Clube X' && st.auditLog.some(a => a.what === 'Alterou os clientes de ofertas da faturação') && (await call('GET', '/api/faturacao/data?k=' + kNow, undefined, adm)).j.of.rows.some(x => x.cli === 'Banco Meridiano'));
  ok('lista inválida recusada', (await call('POST', '/api/faturacao/ofertas', { list: 'x' }, adm)).s === 400);
  await fatTick({ date: today, h: 3, m: 0 });
  st = (await call('GET', '/api/state', undefined, adm)).j;
  ok('sai sozinho da lista o cliente que já não tem campanhas; o que tem, fica', st.fat.of.join() === 'Banco Meridiano');
  await call('POST', '/api/faturacao/ofertas', { list: [] }, adm);
  await call('POST', '/api/sync', { ops: [op('users', 'uop', { id: 'uop', name: 'Op', email: 'op@x.pt', admin: false, perms: ['relatorios.ver', 'relatorios.exportar'], active: true, pass: 'abcdef-segredo' })] }, adm);
  const otok = (await call('POST', '/api/login', { email: 'op@x.pt', pass: 'abcdef-segredo' })).j.token;
  ok('quem não é administrador não vê nem mexe na faturação', !!otok && (await call('GET', '/api/state', undefined, otok)).j.fat === undefined && (await call('POST', '/api/faturacao/mails', { to: 'a@x.pt' }, otok)).s === 403 && (await call('POST', '/api/faturacao/send', { k: kNow }, otok)).s === 403 && (await call('GET', '/api/faturacao/pdf?k=' + kNow, undefined, otok)).s === 403 && (await call('GET', '/api/faturacao/data?k=' + kNow, undefined, otok)).s === 403 && (await call('GET', '/api/faturacao/pdf?k=' + kNow)).s === 401);

  // envio manual
  r = await call('POST', '/api/faturacao/send', { k: kNow + 5 }, adm); ok('mês fora dos 4 permitidos recusado', r.s === 400);
  const n0 = inbox.length; r = await call('POST', '/api/faturacao/send', { k: kNow }, adm);
  ok('envio manual aceite', r.s === 200 && inbox.length === n0 + 1);
  const m = inbox[n0], att = attachment(m);
  ok('segue para a contabilidade, com cópia para o Tiago (Para e Cc no cabeçalho e no envelope)', m.tos.join() === 'conta@x.pt,faturas@x.pt,tiago@enif.pt' && /\r\nTo: conta@x\.pt, faturas@x\.pt\r\n/.test(m.raw) && /\r\nCc: tiago@enif\.pt\r\n/.test(m.raw));
  ok('o anexo é o PDF do mês (até hoje, porque o mês ainda decorre)', att && att.data.slice(0, 5).toString() === '%PDF-' && att.name === 'Faturacao-' + Math.floor(kNow / 12) + '-' + ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'][kNow % 12] + (today !== FAT.lastDay(kNow) ? '-ate-dia-' + (+today.slice(8, 10)) : '') + '.pdf');
  st = (await call('GET', '/api/state', undefined, adm)).j;
  const e1 = st.fat.log[0];
  ok('o envio fica registado, com a lista tal como seguiu', e1.st === 'Enviado' && !e1.auto && e1.part === (today !== FAT.lastDay(kNow)) && e1.k === kNow && e1.D.cl.length === 1 && e1.D.cl[0].n === 'Banco Meridiano' && e1.D.cl[0].rows.length === 2 && e1.D.of.rows.length === 1 && /FAKE/.test(e1.txt) && e1.to.length === 2 && e1.cc.join() === 'tiago@enif.pt');
  ok('a auditoria regista a faturação enviada', st.auditLog.some(a => a.what === 'Faturação enviada'));
  ok('o registo de envios só se acrescenta', (() => { try { db.exec("UPDATE fat_log SET st='x'"); return false; } catch (e) { return /só se acrescenta/.test(e.message); } })() && (() => { try { db.exec('DELETE FROM fat_log'); return false; } catch (e) { return /só se acrescenta/.test(e.message); } })());
  const pf = await fetch(base + '/api/faturacao/pdf?k=' + kNow, { headers: { Authorization: 'Bearer ' + adm } }), pb = Buffer.from(await pf.arrayBuffer());
  ok('«Exportar PDF» descarrega o PDF', pf.status === 200 && pf.headers.get('content-type') === 'application/pdf' && pb.slice(0, 5).toString() === '%PDF-');
  const dj = (await call('GET', '/api/faturacao/data?k=' + kNow, undefined, adm)).j;
  ok('os dados do servidor dão o mesmo que a lógica do módulo', dj.cl.length === 1 && dj.n === 2 && dj.partial === (today !== FAT.lastDay(kNow)));

  // destinatário recusado
  await call('POST', '/api/faturacao/mails', { to: 'recusa@x.pt', cc: '' }, adm);
  r = await call('POST', '/api/faturacao/send', { k: kNow }, adm); st = (await call('GET', '/api/state', undefined, adm)).j;
  ok('destinatário recusado: o erro aparece e fica «Falhou» no registo', r.s === 502 && /550/.test(r.j.error) && st.fat.log[0].st === 'Falhou' && /550/.test(st.fat.log[0].txt));
  await call('POST', '/api/faturacao/mails', { to: 'conta@x.pt', cc: 'tiago@enif.pt' }, adm);

  // envio do dia 1 às 9:00 (relógio de teste): o mês que acabou é dezembro de 2026
  db.exec("DELETE FROM docs WHERE coll='campaigns'");
  const putC = (id, o) => { const c = Object.assign({ id, name: 'Camp ' + id, client: 'Cliente ' + id, venues: ['Fórum'], start: '2026-12-10', end: '2027-01-09', h0: 0, h1: 24, ppm: 1, dur: 10, priority: 'Normal', manual: false, color: 1, sales: '', items: [] }, o || {}); db.prepare("INSERT OR REPLACE INTO docs(coll,id,json,seq) VALUES('campaigns',?,?,(SELECT COALESCE(MAX(seq),0)+1 FROM docs))").run(id, JSON.stringify(c)); };
  putC('D1', { client: 'Aurora Mobile' }); putC('D2', { client: 'Ofertas' });
  const at = (date, h) => ({ date, h, m: 0 }), nIn = () => inbox.length;
  db.exec("DELETE FROM docs WHERE coll='settings' AND id='fatinit'");
  let a = nIn(); await fatTick(at('2027-01-01', 8)); ok('antes das 9:00 não envia', nIn() === a);
  await fatTick(at('2027-01-01', 9)); ok('dia 1 às 9:00: envia sozinho o PDF do mês que acabou', nIn() === a + 1 && /Faturacao-2026-Dez\.pdf/.test(inbox[a].raw) && !/ate-dia/.test(inbox[a].raw) && /Relatório de Faturação Digitais - Dezembro de 2026/.test(Buffer.from(/=\?UTF-8\?B\?([^?]+)\?=/.exec(inbox[a].raw)[1], 'base64').toString()));
  await fatTick(at('2027-01-01', 10)); await fatTick(at('2027-01-02', 12)); ok('não repete o que já foi enviado', nIn() === a + 1);
  st = (await call('GET', '/api/state', undefined, adm)).j; const ea = st.fat.log[0];
  ok('o envio do dia 1 fica registado como automático, de mês completo', ea.auto && !ea.part && ea.k === 2026 * 12 + 11 && ea.st === 'Enviado' && !st.fat.pend);
  // mês sem campanhas: nada
  db.exec("DELETE FROM docs WHERE coll='campaigns'"); a = nIn(); await fatTick(at('2027-02-01', 9)); ok('mês sem campanhas: não se envia nada', nIn() === a && fatPending(at('2027-02-01', 9)) === null);
  // servidor desligado no dia 1: envia quando voltar
  putC('F1', { client: 'Aurora Mobile', start: '2027-01-05', end: '2027-02-20' }); a = nIn();
  await fatTick(at('2027-02-03', 11)); ok('se o servidor estava desligado no dia 1, envia quando voltar a ligar', nIn() === a + 1 && /Faturacao-2027-Jan\.pdf/.test(inbox[a].raw));
  // só depois de a funcionalidade estar ligada
  putC('G1', { client: 'Aurora Mobile', start: '2027-03-05', end: '2027-04-20' }); a = nIn();
  db.exec("DELETE FROM docs WHERE coll='settings' AND id='fatinit'"); await fatTick(at('2027-04-03', 10)); ok('não envia sozinho meses que acabaram antes de a funcionalidade estar ligada', nIn() === a && fatPending(at('2027-04-03', 10)) === null);
  // sem e-mails ou falhas: aviso (e três tentativas, uma por hora)
  db.exec("DELETE FROM docs WHERE coll='settings' AND id='fatinit'"); await fatTick(at('2027-04-04', 10)); a = nIn();
  putC('H1', { client: 'Aurora Mobile', start: '2027-04-05', end: '2027-05-20' });
  db.exec("UPDATE docs SET json='{\"to\":[],\"cc\":[]}' WHERE coll='settings' AND id='fatmail'");
  await fatTick(at('2027-05-01', 9)); const pend = fatPending(at('2027-05-01', 9));
  ok('sem e-mails da contabilidade: não envia e o aviso diz porquê', nIn() === a && pend && pend.k === 2027 * 12 + 3 && /Faltam os e-mails/.test(pend.why));
  db.exec("UPDATE docs SET json='{\"to\":[\"recusa@x.pt\"],\"cc\":[]}' WHERE coll='settings' AND id='fatmail'");
  const f0 = db.prepare("SELECT COUNT(*) n FROM fat_log WHERE st='Falhou'").get().n;
  await fatTick(at('2027-05-01', 9)); await fatTick(at('2027-05-01', 9));
  ok('se falhar, espera 1 hora antes de tentar de novo', db.prepare("SELECT COUNT(*) n FROM fat_log WHERE st='Falhou'").get().n === f0 + 1);
  const realNow = Date.now; let t0 = realNow();
  for (let i = 1; i <= 3; i++) { Date.now = () => t0 + i * 3700e3; await fatTick(at('2027-05-01', 9 + i)); }
  Date.now = realNow;
  ok('tenta no máximo 3 vezes e depois avisa na IA', db.prepare("SELECT COUNT(*) n FROM fat_log WHERE st='Falhou' AND auto=1 AND k=?").get(2027 * 12 + 3).n === 3 && (() => { const p = fatPending(at('2027-05-02', 12)); return p && /3 vezes/.test(p.why) && /550/.test(p.why); })());
  console.log(passed + ' verificações ok'); smtp.close(); server.close(); process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
