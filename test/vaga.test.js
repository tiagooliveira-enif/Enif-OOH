'use strict';
/* «Aumentar uma vaga automaticamente»: no dia em que a campanha passa a contar, se o ecrã já não tem vaga, o limite sobe uma posição. */
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'enif-vaga-'));
process.env.DATA_DIR = tmp; process.env.ADMIN_NAME = 'Tiago'; process.env.ADMIN_EMAIL = 'tiago@enif.pt'; process.env.ADMIN_PASS = 'segredo1'; process.env.PORT = '0';
const { server, db, autoVagaTick } = require('../server');
const S = require('../lib/schedule');
let n = 0; const ok = (name, c) => { assert.ok(c, name); n++; console.log('PASS ' + name); };
let seq = 100000;
const put = (coll, id, o) => { if (db.prepare('SELECT 1 FROM docs WHERE coll=? AND id=?').get(coll, id)) db.prepare('UPDATE docs SET json=? WHERE coll=? AND id=?').run(JSON.stringify(o), coll, id); else db.prepare('INSERT INTO docs(coll,id,json,seq) VALUES(?,?,?,?)').run(coll, id, JSON.stringify(o), seq++); };
const get = (coll, id) => JSON.parse(db.prepare('SELECT json FROM docs WHERE coll=? AND id=?').get(coll, id).json);
(async () => {
  await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (m, p, body, tok) => { const r = await fetch(base + p, { method: m, headers: Object.assign({ 'Content-Type': 'application/json' }, tok ? { Authorization: 'Bearer ' + tok } : {}), body: body === undefined ? undefined : JSON.stringify(body) }); let j = null; try { j = await r.json(); } catch (e) { /* sem ação */ } return { s: r.status, j }; };
  const today = S.lisbonNow('Europe/Lisbon').date, plus = d => S.addDay(today, d);
  const tok = (await call('POST', '/api/login', { email: 'tiago@enif.pt', pass: 'segredo1' })).j.token;
  const scr = (id, limit) => ({ id, venue: 'V' + id, city: 'X', spot: 'p', type: 'Outro', res: '1920×1080', equip: '', limit, order: [], draft: null, loc: { addr: '', lat: null, lng: null, env: '', pop: null, poi: null }, on: 0, off: 24, onT: '00:00', offT: '23:59', fit: 'caber', area: 'inteiro', bri: null, align: 'centro', crop: null });
  put('contents', 'f1', { id: 'f1', name: 'a.mp4', type: 'Vídeo', res: '1920×1080', dur: '10 s', ready: true, folder: null, screens: null });
  const camp = (id, venue, o) => Object.assign({ id, name: id, client: 'c', venues: [venue], sector: '', sales: '', start: today, end: plus(10), noEnd: false, h0: 0, h1: 24, ivs: null, ppm: 1, dur: 10, priority: 'Normal', manual: false, color: 1, items: [{ f: 'f1', h0: null, h1: null, d0: null, d1: null, ppm: 1 }], pauses: [] }, o || {});
  put('screens', 'S1', scr('S1', 2)); put('screens', 'S2', scr('S2', 5)); put('screens', 'S3', scr('S3', 99)); put('screens', 'S4', scr('S4', 1));
  put('campaigns', 'A', camp('A', 'VS1')); put('campaigns', 'B', camp('B', 'VS1'));                         // S1 (limite 2) já cheio com A e B
  put('campaigns', 'N', camp('N', 'VS1', { autoVaga: true }));                                              // N pede vaga extra
  put('campaigns', 'E', camp('E', 'VS2', { autoVaga: true }));                                              // S2 tem espaço: nada acontece
  put('campaigns', 'X', camp('X', 'VS1', { autoVaga: false, name: 'X sem opção' }));                       // sem a opção: o limite não muda por causa dela
  put('campaigns', 'F', camp('F', 'VS4', { autoVaga: true, start: plus(3), end: plus(9) }));               // só entra daqui a 3 dias
  assert.equal(autoVagaTick(today), 1); n++; console.log('PASS uma campanha com a opção tinha de subir o limite (' + 1 + ')');
  ok('S1 (limite 2, sem vaga) sobe uma posição: 2 → 3', get('screens', 'S1').limit === 3);
  ok('só sobe 1, mesmo havendo mais campanhas a mais', get('screens', 'S1').limit === 3);
  ok('S2 tinha espaço: o limite não muda', get('screens', 'S2').limit === 5);
  ok('a campanha N fica marcada como feita hoje', get('campaigns', 'N').autoDone === today);
  ok('a campanha E (com espaço) também fica feita, sem mexer no limite', get('campaigns', 'E').autoDone === today && get('screens', 'S2').limit === 5);
  ok('a campanha que ainda não entrou fica por fazer', !get('campaigns', 'F').autoDone && get('screens', 'S4').limit === 1);
  ok('o ecrã guarda que a campanha N já aceitou, só para hoje (amanhã volta a avisar que passa pouco)', (get('screens', 'S1').fewAck || {}).N === today);
  ok('o ecrã guarda a nota «limite aumentado» (2 → 3, por N)', (() => { const x = get('screens', 'S1').autoLim; return x && x.day === today && x.from === 2 && x.to === 3 && x.camp === 'N'; })());
  ok('segunda passagem no mesmo dia não volta a subir', autoVagaTick(today) === 0 && get('screens', 'S1').limit === 3);
  // uma só notificação geral, sem ecrã
  const st = (await call('GET', '/api/state', undefined, tok)).j, av = st.alerts.filter(a => /^av-/.test(a.id));
  ok('há uma só notificação geral', av.length === 1 && av[0].screen === null && /Vagas aumentadas/.test(av[0].title));
  ok('a notificação diz o ecrã e os valores (2 → 3)', /N/.test(av[0].detail) && /S1 \(2 → 3 vagas\)/.test(av[0].detail));
  ok('fica no histórico de ações', /Aumentou uma vaga automaticamente/.test(JSON.stringify(st.auditLog || [])));
  { const sent = [], fake = async (to, subject, text) => { sent.push({ to, subject, text }); };
    const { alertMailTick, alertPushTick } = require('../server'); const adm = db.prepare("SELECT id FROM docs WHERE coll='users' AND json LIKE '%tiago@enif.pt%'").get();
    await alertMailTick(fake); await alertMailTick(fake);
    const m = sent.filter(x => /Vagas aumentadas/.test(x.subject));
    ok('a notificação vai por e-mail ao administrador (uma só vez)', m.length === 1 && m[0].to === 'tiago@enif.pt' && /S1 \(2 → 3 vagas\)/.test(m[0].text));
    const pushes = []; await alertPushTick(async (u, p) => { pushes.push(p); return 1; });
    ok('o aviso no computador também o considera (fica registado para não repetir)', !!db.prepare("SELECT 1 FROM alert_push WHERE id LIKE 'av-%'").get()); }
  ok('o alerta pode ser resolvido', (await call('POST', '/api/sync', { ops: [{ op: 'del', coll: 'alerts', id: av[0].id }] }, tok)).s === 200 && !(await call('GET', '/api/state', undefined, tok)).j.alerts.some(a => a.id === av[0].id));
  // o campo autoDone só o servidor escreve; mudar a data de início deixa voltar a acontecer
  ok('o cliente não consegue marcar autoDone', (await call('POST', '/api/sync', { ops: [{ op: 'put', coll: 'campaigns', id: 'F', doc: Object.assign(camp('F', 'VS4', { autoVaga: true, start: plus(3), end: plus(9) }), { autoDone: today }), keys: ['autoDone'] }] }, tok)).s === 200 && !get('campaigns', 'F').autoDone);
  ok('guardar a opção pela API fica no documento', (await call('POST', '/api/sync', { ops: [{ op: 'put', coll: 'campaigns', id: 'X', doc: Object.assign(camp('X', 'VS1'), { autoVaga: true }), keys: ['autoVaga'] }] }, tok)).s === 200 && get('campaigns', 'X').autoVaga === true);
  ok('mudar a data de início apaga o «já feito»', (await call('POST', '/api/sync', { ops: [{ op: 'put', coll: 'campaigns', id: 'N', doc: Object.assign(camp('N', 'VS1', { autoVaga: true }), { start: plus(-1) }), keys: ['start'] }] }, tok)).s === 200 && !get('campaigns', 'N').autoDone);
  ok('mudar o limite à mão apaga a nota', (await call('POST', '/api/sync', { ops: [{ op: 'put', coll: 'screens', id: 'S1', doc: Object.assign(get('screens', 'S1'), { limit: 4 }), keys: ['limit'] }] }, tok)).s === 200 && !get('screens', 'S1').autoLim && get('screens', 'S1').limit === 4);
  // limite máximo
  put('screens', 'S3', scr('S3', 99)); put('campaigns', 'M', camp('M', 'VS3', { autoVaga: true }));
  autoVagaTick(today); ok('um ecrã já no máximo (99) não é mexido', get('screens', 'S3').limit === 99);
  server.close(); console.log(n + ' testes passaram'); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
