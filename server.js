'use strict';
const isNil = v => v === null || v === undefined;
/* Enif OOH – servidor. Sem dependências: só Node 22.13+. */
const http = require('node:http'), fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), zlib = require('node:zlib');
const { DatabaseSync } = require('node:sqlite');
const S = require('./lib/schedule');
const MAIL = require('./lib/mail'), REPORT = require('./lib/report'), WEEKLY = require('./lib/weekly'), FAT = require('./lib/faturacao');
const A = require('./lib/auth');
const M = require('./lib/media'), CAL = require('./lib/calendar'), POI = require('./lib/poi'), WP = require('./lib/webpush');

const PORT = +process.env.PORT || 8080;
const DATA = process.env.DATA_DIR || path.join(__dirname, 'data');
const TZ = process.env.TZ_NAME || 'Europe/Lisbon';
const MAX_UPLOAD = (+process.env.MAX_UPLOAD_MB || 6144) * 1048576;
const ONLINE_MS = 150 * 1000;            // sem sinal de vida há mais de 2,5 min = offline
const IDLE_MS = Math.round((+process.env.IDLE_MIN || 15) * 60000);   // a sessão termina se ninguém usar a página durante este tempo
const PLAYER_VERSION = '30';              // mudar para obrigar os players a recarregar
const MEDIA = path.join(DATA, 'media');
fs.mkdirSync(MEDIA, { recursive: true });
const MEDIA_ORIG = path.join(DATA, 'media-orig');          // originais dos vídeos convertidos automaticamente (fora da pasta dos ficheiros em uso)
fs.mkdirSync(MEDIA_ORIG, { recursive: true });

const db = new DatabaseSync(path.join(DATA, 'enif-data.db'));
db.exec(`
PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS docs(coll TEXT NOT NULL, id TEXT NOT NULL, json TEXT NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY(coll,id));
CREATE TABLE IF NOT EXISTS secrets(coll TEXT NOT NULL, id TEXT NOT NULL, a TEXT, b TEXT, PRIMARY KEY(coll,id));
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user TEXT NOT NULL, exp INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS trusted(id TEXT PRIMARY KEY, user TEXT NOT NULL, hash TEXT NOT NULL, label TEXT, created INTEGER, last INTEGER, exp INTEGER);
CREATE INDEX IF NOT EXISTS trusted_hash ON trusted(hash);
CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, mime TEXT, size INTEGER);
CREATE TABLE IF NOT EXISTS live(screen TEXT PRIMARY KEY, first_seen INTEGER, last_seen INTEGER, now_c TEXT, now_f TEXT, ver TEXT, queue INTEGER DEFAULT 0, w INTEGER, h INTEGER, reload INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS boots(screen TEXT NOT NULL, ts INTEGER NOT NULL, kind TEXT NOT NULL, PRIMARY KEY(screen,ts));
CREATE TABLE IF NOT EXISTS beats(screen TEXT NOT NULL, minute INTEGER NOT NULL, PRIMARY KEY(screen,minute));
CREATE TABLE IF NOT EXISTS plays(pid TEXT PRIMARY KEY, screen TEXT, camp TEXT, file TEXT, ts INTEGER, day TEXT, hour INTEGER, dur REAL, ok INTEGER);
CREATE TABLE IF NOT EXISTS camp_saved(camp TEXT PRIMARY KEY, ts INTEGER NOT NULL);                  -- quando cada campanha foi criada ou alterada pela última vez (o aviso «ainda não passou» conta daí)
CREATE INDEX IF NOT EXISTS plays_ts ON plays(ts);                                -- o painel pergunta «nas últimas 24 h» sem índice lia a tabela toda (com 3 milhões de passagens: 2,3 s por pedido)
CREATE INDEX IF NOT EXISTS plays_scr_ts ON plays(screen,ts);
CREATE INDEX IF NOT EXISTS plays_rep ON plays(day,screen,camp,file,hour,ok,dur);   -- cobre a soma dos Relatórios (sem ir à tabela) e as consultas por dia
DROP INDEX IF EXISTS plays_day;
CREATE TABLE IF NOT EXISTS plays_agg(screen TEXT, camp TEXT, file TEXT, day TEXT, hour INTEGER, n INTEGER, bad INTEGER, sec REAL, PRIMARY KEY(day,screen,camp,file,hour)) WITHOUT ROWID;   -- totais por hora: os Relatórios somam esta tabela (pequena), não milhões de passagens
CREATE TABLE IF NOT EXISTS resolved(id TEXT PRIMARY KEY, ts INTEGER);
CREATE TABLE IF NOT EXISTS cal_read(id TEXT PRIMARY KEY, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, who TEXT, ip TEXT, what TEXT NOT NULL, detail TEXT);
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT, 'O registo de auditoria só se acrescenta'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT, 'O registo de auditoria só se acrescenta'); END;
CREATE TABLE IF NOT EXISTS cmds(id INTEGER PRIMARY KEY AUTOINCREMENT, screen TEXT NOT NULL, kind TEXT NOT NULL, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS proofs(screen TEXT PRIMARY KEY, files TEXT NOT NULL, t0 INTEGER NOT NULL, secs INTEGER NOT NULL, who TEXT);
CREATE TABLE IF NOT EXISTS alert_mail(id TEXT PRIMARY KEY, ts INTEGER NOT NULL, title TEXT, screen TEXT, closed INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS push_subs(id TEXT PRIMARY KEY, user TEXT NOT NULL, endpoint TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, label TEXT, created INTEGER, last INTEGER);
CREATE TABLE IF NOT EXISTS alert_push(id TEXT PRIMARY KEY, ts INTEGER NOT NULL, title TEXT, screen TEXT, closed INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS proof_log(id INTEGER PRIMARY KEY AUTOINCREMENT, screen TEXT NOT NULL, t0 INTEGER NOT NULL, files TEXT NOT NULL, secs INTEGER NOT NULL, who TEXT);
`);
try { db.exec('ALTER TABLE plays ADD COLUMN why TEXT'); } catch (e) { /* já existe */ }
try { db.exec('ALTER TABLE boots ADD COLUMN why TEXT'); } catch (e) { /* já existe */ }
if (!db.prepare('SELECT 1 x FROM plays_agg LIMIT 1').get()) {                    // primeira vez: junta as passagens que já existem (uma só vez)
  db.exec("INSERT INTO plays_agg(screen,camp,file,day,hour,n,bad,sec) SELECT screen,camp,file,day,hour,SUM(ok),COUNT(*)-SUM(ok),SUM(CASE WHEN ok=1 THEN dur ELSE 0 END) FROM plays GROUP BY day,screen,camp,file,hour");
}
for (const col of ['disk_free INTEGER', 'disk_total INTEGER', 'bri INTEGER', 'boot INTEGER', 'sys_ts INTEGER', 'sys_boot INTEGER', 'miss INTEGER', 'pcreq INTEGER', 'pc_ack INTEGER']) { try { db.exec('ALTER TABLE live ADD COLUMN ' + col); } catch (e) { /* já existe */ } }
const q = (sql, ...a) => db.prepare(sql).all(...a);
const q1 = (sql, ...a) => db.prepare(sql).get(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
run('UPDATE sessions SET exp=? WHERE exp>?', Date.now() + IDLE_MS, Date.now() + IDLE_MS);   // sessões criadas antes desta regra
const uid = (n = 8) => crypto.randomBytes(n).toString('hex');
/* registo de auditoria: só se acrescenta (a base de dados recusa alterar ou apagar) */
function audit(who, what, detail, ip) {
  run('INSERT INTO audit(ts,who,ip,what,detail) VALUES(?,?,?,?,?)', Date.now(), who ? (typeof who === 'string' ? who : who.name) : '—', ip || '', String(what).slice(0, 200), String(detail || '').slice(0, 500));
}

/* ---------- documentos ---------- */
const nextSeq = () => q1('SELECT COALESCE(MAX(seq),0)+1 n FROM docs').n;
const docs = (coll, desc) => q(`SELECT json FROM docs WHERE coll=? ORDER BY seq ${desc ? 'DESC' : ''}`, coll).map(r => JSON.parse(r.json));
const getDoc = (coll, id) => { const r = q1('SELECT json FROM docs WHERE coll=? AND id=?', coll, String(id)); return r ? JSON.parse(r.json) : null; };
function putDoc(coll, id, obj) {
  const j = JSON.stringify(obj);
  if (q1('SELECT 1 x FROM docs WHERE coll=? AND id=?', coll, id)) run('UPDATE docs SET json=? WHERE coll=? AND id=?', j, coll, id);
  else run('INSERT INTO docs(coll,id,json,seq) VALUES(?,?,?,?)', coll, id, j, nextSeq());
}
const delDoc = (coll, id) => run('DELETE FROM docs WHERE coll=? AND id=?', coll, id);
const secret = (coll, id) => q1('SELECT a,b FROM secrets WHERE coll=? AND id=?', coll, id);
const setSecret = (coll, id, a, b) => run('INSERT INTO secrets(coll,id,a,b) VALUES(?,?,?,?) ON CONFLICT(coll,id) DO UPDATE SET a=excluded.a,b=excluded.b', coll, id, a, b || null);

/* ---------- http ---------- */
class HttpError extends Error { constructor(code, msg) { super(msg); this.code = code; } }
const bad = (msg) => new HttpError(400, msg);
/* política de conteúdos das páginas: só este servidor, mais as fontes Google e as bibliotecas de PDF (cdnjs); nada de plugins, nem de ser embutido noutra página */
const cspFor = hashes => "default-src 'self'; script-src 'self' " + hashes.map(h => "'sha256-" + h + "'").join(' ') + " https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
/* os scripts escritos dentro da página só correm se a sua impressão digital (SHA-256) estiver na política: um script injetado por alguém não corre */
const CSP_CACHE = new Map();
function cspOfHtml(buf, key) {
  const m = fs.statSync(key).mtimeMs, c = CSP_CACHE.get(key); if (c && c.m === m) return c.v;
  const hs = [], re = /<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi; let x;
  const txt = buf.toString('utf8'); while ((x = re.exec(txt))) hs.push(crypto.createHash('sha256').update(x[1], 'utf8').digest('base64'));
  const v = cspFor(hs); CSP_CACHE.set(key, { m, v }); return v;
}
const ZIP_CACHE = new Map();   // páginas e ficheiros estáticos comprimidos uma só vez por versão (em vez de a cada pedido)
const send = (res, code, body, type = 'application/json; charset=utf-8', extra = {}) => {
  const https = res.req && String(res.req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https';
  let out = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
  const zip = out.length > 1024 && /json|html|javascript|css|svg|csv|text\/plain/.test(type) && res.req && /\b(gzip|br)\b/.test(String(res.req.headers['accept-encoding'] || '')) && !extra['Content-Encoding'];   // respostas grandes (relatórios, a própria página) seguem comprimidas: 5 a 10 vezes mais pequenas
  const enc = zip && /\bbr\b/.test(String(res.req.headers['accept-encoding'] || '')) && extra.ETag ? 'br' : 'gzip';   // a página (ficheiro estático) usa brotli, cerca de um quarto mais pequena que gzip
  if (zip) {
    const ck = extra.ETag ? enc + '|' + extra.ETag + '|' + type + '|' + out.length : null, hit = ck ? ZIP_CACHE.get(ck) : null;
    if (hit) out = hit;
    else {
      out = enc === 'br' ? zlib.brotliCompressSync(out, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 6 } }) : zlib.gzipSync(out, { level: 4 });
      if (ck) { if (ZIP_CACHE.size > 40) ZIP_CACHE.clear(); ZIP_CACHE.set(ck, out); }
    }
  }
  res.writeHead(code, Object.assign({ 'Content-Type': type, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', 'X-Frame-Options': 'DENY' }, extra['Content-Security-Policy'] ? {} : (/html/.test(type) && res.cspKey ? { 'Content-Security-Policy': cspOfHtml(body, res.cspKey) } : (/html/.test(type) ? { 'Content-Security-Policy': cspFor([]) } : {})), zip ? { 'Content-Encoding': enc, Vary: 'Accept-Encoding' } : {}, https ? { 'Strict-Transport-Security': 'max-age=15552000' } : {}, extra));
  res.end(out);
};
function readJson(req, limit = 3e6) {
  return new Promise((ok, ko) => {
    let n = 0; const b = [];
    req.on('data', c => { n += c.length; if (n > limit) { ko(new HttpError(413, 'Pedido demasiado grande')); req.destroy(); } else b.push(c); });
    req.on('end', () => { try { const j = b.length ? JSON.parse(Buffer.concat(b).toString('utf8')) : {}; if (j === null || typeof j !== 'object') throw new Error('x'); ok(j); } catch (e) { ko(bad('JSON inválido')); } });
    req.on('error', ko);
  });
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
function serveStatic(res, rel) {
  const root = path.join(__dirname, 'public');
  const f = path.normalize(path.join(root, rel));
  if (!f.startsWith(root + path.sep)) throw new HttpError(403, 'Proibido');
  let p = f; if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  if (!fs.existsSync(p)) throw new HttpError(404, 'Não encontrado');
  res.cspKey = p;
  const stt = fs.statSync(p), tag = 'W/"' + stt.size.toString(36) + '-' + Math.round(stt.mtimeMs).toString(36) + '"';       // a página (846 KB) só volta a ser descarregada quando muda; senão o servidor responde 304 em 1 ms
  if (res.req && res.req.headers['if-none-match'] === tag) {res.writeHead(304, { ETag: tag, 'Cache-Control': 'no-cache' }); res.end(); return;}
  send(res, 200, fs.readFileSync(p), MIME[path.extname(p)] || 'application/octet-stream', { ETag: tag, 'Cache-Control': 'no-cache' });
}

/* ---------- autenticação ---------- */
const publicUser = u => u;                // o documento do utilizador nunca contém a palavra-passe
const todayStr = () => S.lisbonNow(TZ).date;
function accessError(u) {
  if (!u.active) return 'Esta conta está desativada. Fale com o administrador.';
  if (u.until && u.until < todayStr()) return 'O acesso desta conta terminou.';
  return null;
}
function authUser(req, u) {
  const h = String(req.headers.authorization || ''), tok = h.startsWith('Bearer ') ? h.slice(7) : (u && u.searchParams.get('t')) || '';
  if (!tok) return null;
  const s = q1('SELECT * FROM sessions WHERE token=?', tok);
  if (!s || s.exp < Date.now()) { if (s) run('DELETE FROM sessions WHERE token=?', tok); return null; }
  const user = getDoc('users', s.user);
  if (!user || accessError(user)) return null;
  // só prolonga a sessão quem está mesmo a usar a página (a página envia X-Activity); os pedidos automáticos não contam
  if (req.headers['x-activity'] === '1' && s.exp - Date.now() < IDLE_MS - 5000) run('UPDATE sessions SET exp=? WHERE token=?', Date.now() + IDLE_MS, tok);
  return user;
}
function needUser(req, u) { const user = authUser(req, u); if (!user) throw new HttpError(401, 'Sessão expirada. Entre outra vez.'); return user; }
function need(user, perm) { if (!A.can(user, perm)) throw new HttpError(403, 'Não tem permissão para esta ação.'); }
const loginLimit = A.limiter(4, 10 * 60 * 1000);
function newSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  run('INSERT INTO sessions(token,user,exp) VALUES(?,?,?)', token, userId, Date.now() + IDLE_MS);
  run('DELETE FROM sessions WHERE exp<?', Date.now());
  return token;
}
/* dispositivos de confiança: quem tem a verificação em dois passos e entra com «Confiar neste dispositivo» fica 30 dias sem código nesse navegador.
   O servidor só guarda a impressão (SHA-256) do identificador secreto, nunca o identificador; cada utilização renova os 30 dias. */
const TRUST_MS = 30 * 864e5, TRUST_MAX = 20;
function deviceLabel(req) {
  const ua = String(req.headers['user-agent'] || '');
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Navegador';
  const so = /iPhone|iPad/.test(ua) ? 'iPhone/iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X|Macintosh/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : '';
  return br + (so ? ' em ' + so : '');
}
function newTrust(userId, req) {
  const token = crypto.randomBytes(32).toString('hex'), id = crypto.randomBytes(8).toString('hex'), now = Date.now();
  run('DELETE FROM trusted WHERE exp<?', now);
  run('INSERT INTO trusted(id,user,hash,label,created,last,exp) VALUES(?,?,?,?,?,?,?)', id, userId, sha(token), deviceLabel(req), now, now, now + TRUST_MS);
  q('SELECT id FROM trusted WHERE user=? ORDER BY last DESC', userId).slice(TRUST_MAX).forEach(r => run('DELETE FROM trusted WHERE id=?', r.id));
  return { trust: token, tid: id };
}
function trustOk(userId, token) {                               // devolve o id do dispositivo se o identificador é válido para este utilizador
  if (typeof token !== 'string' || token.length < 32 || token.length > 200) return null;
  const r = q1('SELECT id FROM trusted WHERE hash=? AND user=? AND exp>?', sha(token), userId, Date.now()); if (!r) return null;
  run('UPDATE trusted SET last=?, exp=? WHERE id=?', Date.now(), Date.now() + TRUST_MS, r.id); return r.id;
}
const trustList = userId => q('SELECT id,label,created,last FROM trusted WHERE user=? AND exp>? ORDER BY last DESC', userId, Date.now());
const userCount = () => q1("SELECT COUNT(*) n FROM docs WHERE coll='users'").n;
const validEmail = e => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);

/* ---------- validação dos documentos ---------- */
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s));
const str = (v, max, what) => { if (typeof v !== 'string') throw bad(what + ' inválido.'); const t = v.trim(); if (t.length > max) throw bad(what + ' demasiado longo.'); return t; };
const optStr = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const num = (v, lo, hi, what) => { const n = +v; if (!(n >= lo && n <= hi)) throw bad(what + ' inválido.'); return n; };
const ids = (v, what) => { if (!Array.isArray(v) || v.length > 500) throw bad(what + ' inválido.'); return v.map(x => str(x, 120, what)); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const FITS = ['caber', 'preencher', 'esticar'];
const ALIGNS = ['centro', 'inicio', 'fim'];   // onde fica o vídeo quando sobram barras (modo «caber»)
const AREAS = ['inteiro', 'tl', 'tr', 'bl', 'br', 'c'];      // onde o player desenha no ecrã do PC: tudo, ou uma área do tamanho do ecrã num canto/ao centro
function cleanBri(b, old) {
  if (b === undefined) return old || null;
  if (b === null) return null;
  if (typeof b !== 'object') throw bad('Brilho inválido.');
  const pc = (v, what) => { const n = Math.round(+v); if (!(n >= 10 && n <= 100)) throw bad(what + ' inválido (10 a 100 %).'); return n; };
  const hr = (v, what) => { const n = Math.round(+v); if (!(n >= 0 && n <= 23)) throw bad(what + ' inválida.'); return n; };
  const out = { mode: b.mode === 'manual' ? 'manual' : 'auto', day: pc(isNil(b.day) ? 100 : b.day, 'Brilho de dia'), night: pc(isNil(b.night) ? 40 : b.night, 'Brilho de noite'), from: hr(isNil(b.from) ? 8 : b.from, 'Hora'), to: hr(isNil(b.to) ? 20 : b.to, 'Hora'), manual: pc(isNil(b.manual) ? 80 : b.manual, 'Brilho manual') };
  if (out.mode === 'auto' && out.from === out.to) throw bad('O início e o fim do dia não podem ser à mesma hora.');
  return out;
}
/* margem oculta: píxeis do painel que não se veem em cada lado; a resolução útil tem de ficar com pelo menos 64 px */
function cleanCrop(c, res) {
  if (isNil(c)) return null;
  if (typeof c !== 'object') throw bad('Margem oculta inválida.');
  const g = (k, what) => { const n = isNil(c[k]) ? 0 : Math.round(+c[k]); if (!(n >= 0 && n <= 4000)) throw bad('Margem oculta (' + what + ') inválida: use 0 a 4000 px.'); return n; };
  const out = { t: g('t', 'em cima'), b: g('b', 'em baixo'), l: g('l', 'à esquerda'), r: g('r', 'à direita') };
  if (!(out.t || out.b || out.l || out.r)) return null;
  const d = S.dimsOf(res);
  if (d && (d.w - out.l - out.r < 64 || d.h - out.t - out.b < 64)) throw bad('A margem oculta é grande demais: a resolução útil tem de ficar com pelo menos 64 px em cada lado.');
  return out;
}
function cleanScreen(o, id, old) {
  const loc = o.loc && typeof o.loc === 'object' ? o.loc : {};
  const out = {
    id, venue: str(o.venue, 120, 'Local'), city: optStr(o.city, 80), spot: str(o.spot, 120, 'Posição'), type: optStr(o.type, 60) || 'Outro',
    res: optStr(o.res, 20) || 'auto', equip: o.equip === 'windows' || o.equip === 'android' ? o.equip : '', limit: Math.round(num(o.limit, 1, 99, 'Limite')), order: ids(o.order || [], 'Ordem'),
    draft: null, loc: { addr: optStr(loc.addr, 200), lat: isNil(loc.lat) ? null : num(loc.lat, -90, 90, 'Latitude'), lng: isNil(loc.lng) ? null : num(loc.lng, -180, 180, 'Longitude'), env: optStr(loc.env, 40), pop: isNil(loc.pop) ? null : Math.round(num(loc.pop, 0, 2e6, 'Pessoas por dia')), poi: null },
    on: num(isNil(o.on) ? 0 : o.on, 0, 24, 'Hora de ligar'), off: num(isNil(o.off) ? 24 : o.off, 0, 24, 'Hora de desligar'),
    onT: optStr(o.onT, 5) || '00:00', offT: optStr(o.offT, 5) || '23:59',
    fit: FITS.indexOf(o.fit) > -1 ? o.fit : ((old && old.fit) || 'caber'),
    area: AREAS.indexOf(o.area) > -1 ? o.area : ((old && old.area) || 'inteiro'),
    bri: cleanBri(o.bri, old && old.bri),
    autoLim: old && old.autoLim && typeof old.autoLim === 'object' ? old.autoLim : undefined,                // só o servidor escreve: o limite foi aumentado automaticamente (apaga-se se alguém mudar o limite)
    fewAck: old && old.fewAck && typeof old.fewAck === 'object' && !Array.isArray(old.fewAck) ? old.fewAck : undefined,                       // só o servidor escreve: campanhas que já aceitaram a vaga extra
    align: ALIGNS.indexOf(o.align) > -1 ? o.align : ((old && old.align) || 'centro'),
    crop: null
  };
  out.crop = cleanCrop(o.crop, out.res);
  if (loc.poi && typeof loc.poi === 'object' && out.loc.lat !== null && out.loc.lng !== null) {
    out.loc.poi = { r: POI.RADIUS, at: Math.round(num(isNil(loc.poi.at) ? 0 : loc.poi.at, 0, 1e14, 'Data do movimento')) };
    POI.KINDS.forEach(k => { out.loc.poi[k[0]] = Math.round(num(isNil(loc.poi[k[0]]) ? 0 : loc.poi[k[0]], 0, 5000, 'Movimento à volta')); });
  }
  if (!out.venue || !out.spot) throw bad('Indique o local e a posição do ecrã.');
  if (o.draft) out.draft = { order: ids(o.draft.order || [], 'Rascunho'), limit: Math.round(num(o.draft.limit, 1, 99, 'Limite')) };
  return out;
}
/* intervalos de horas: até 3, em ordem, sem sobreposição (os que se tocam ou sobrepõem juntam-se) */
function cleanIvs(a, what) {
  if (!Array.isArray(a) || a.length < 1 || a.length > 3) throw bad(what + ': indique entre 1 e 3 intervalos.');
  const v = a.map(x => {
    if (!Array.isArray(x) || x.length !== 2) throw bad(what + ' inválidas.');
    const p = [num(x[0], 0, 23, what), num(x[1], 1, 24, what)];
    if (p[1] <= p[0]) throw bad(what + ': a hora de fim tem de ser depois da de início.');
    return p;
  }).sort((x, y) => x[0] - y[0]), out = [];
  v.forEach(p => { const l = out[out.length - 1]; if (l && p[0] <= l[1]) l[1] = Math.max(l[1], p[1]); else out.push(p); });
  return out;
}
const NO_END = '2099-12-31';   // campanha «sem fim»: o fim fica nesta data e a campanha leva noEnd
function cleanCampaign(o, id, old) {
  const out = {
    id, name: str(o.name, 160, 'Nome'), client: optStr(o.client, 160) || 'Sem cliente', venues: ids(o.venues || [], 'Locais'),
    sector: optStr(o.sector, 40), sales: optStr(o.sales, 160).toLowerCase(),
    start: o.start, end: o.noEnd ? NO_END : o.end, noEnd: !!o.noEnd, h0: num(o.h0, 0, 23, 'Hora de início'), h1: num(o.h1, 1, 24, 'Hora de fim'), ivs: null,
    ppm: num(o.ppm, 0.2, 12, 'Passagens por minuto'), dur: Math.round(num(isNil(o.dur) ? 10 : o.dur, 3, 60, 'Duração')),
    priority: o.priority === 'Alta' ? 'Alta' : 'Normal', share: null, manual: !!o.manual, autoVaga: !!o.autoVaga, color: Math.round(num(isNil(o.color) ? 1 : o.color, 1, 6, 'Cor')), items: [],
    pauses: []
  };
  if (!isNil(o.share) && o.share !== '') {
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(String(o.share))) throw bad('Posição partilhada inválida.');
    out.share = String(o.share);
  } else delete out.share;
  if (out.share && !isNil(o.gmin) && +o.gmin > 0) out.gmin = Math.round(num(o.gmin, 1, 6, 'Mínimo do grupo')); else delete out.gmin;
  if (!out.name) throw bad('Dê um nome à campanha.');
  if (out.sales && !validEmail(out.sales)) throw bad('O e-mail do comercial não parece válido.');
  if (!isDate(out.start) || !isDate(out.end) || out.end < out.start) throw bad('Datas inválidas.');
  if (!isNil(o.ivs)) {
    out.ivs = cleanIvs(o.ivs, 'Horas da campanha');
    out.h0 = out.ivs[0][0]; out.h1 = out.ivs[out.ivs.length - 1][1];
    if (out.ivs.length < 2) out.ivs = null;
  }
  if (out.h1 <= out.h0) throw bad('A hora de fim tem de ser depois da hora de início.');
  if (!isNil(o.pauses)) {
    if (!Array.isArray(o.pauses) || o.pauses.length > 200) throw bad('Pausas inválidas.');
    out.pauses = o.pauses.map(x => {
      if (!x || !isDate(x.from) || (!isNil(x.to) && !isDate(x.to)) || (!isNil(x.to) && x.to < x.from)) throw bad('Pausas inválidas.');
      return { from: x.from, to: isNil(x.to) ? null : x.to };
    });
  }
  if (!Array.isArray(o.items) || o.items.length > 200) throw bad('Conteúdos inválidos.');
  out.items = o.items.map(i => {
    const it = { f: str(i.f, 40, 'Conteúdo'), h0: isNil(i.h0) ? null : num(i.h0, 0, 24, 'Hora do vídeo'), h1: isNil(i.h1) ? null : num(i.h1, 0, 24, 'Hora do vídeo'), d0: i.d0 || null, d1: i.d1 || null, ppm: Math.round(num(isNil(i.ppm) ? 1 : i.ppm, 1, 12, 'Vezes por minuto')) };
    if (!isNil(i.ivs)) {
      const v = cleanIvs(i.ivs, 'Horas do vídeo');
      it.h0 = v[0][0]; it.h1 = v[v.length - 1][1];
      if (v.length > 1) it.ivs = v;
    }
    if ((it.d0 && !isDate(it.d0)) || (it.d1 && !isDate(it.d1))) throw bad('Dias do vídeo inválidos.');
    const fc = getDoc('contents', it.f);
    if (!fc) throw bad('Conteúdo inexistente.');
    if (!isNil(i.dur) && i.dur !== '') {                                  // duração própria do conteúdo: só pode ter menos segundos do que a campanha
      const sn = Math.round(num(i.dur, 3, 60, 'Duração do conteúdo'));
      if (sn > out.dur) throw bad('Conflito: «' + fc.name + '» tem ' + sn + '\u00A0s, mais do que a campanha (' + out.dur + '\u00A0s). Um conteúdo só pode ter menos segundos do que a campanha.');
      if (sn < out.dur) it.dur = sn;
    }
    return it;
  });
  // campos que só o servidor escreve (avisos e relatório final já enviados ao comercial)
  ['warnFor', 'salesSentAt', 'salesSentFor', 'salesTries', 'salesTryAt', 'salesTryFor'].forEach(k => { if (old && !isNil(old[k])) out[k] = old[k]; });
  // «aumentar uma vaga»: o dia em que já foi feito só o servidor escreve; muda a data de início ou desliga a opção e pode voltar a acontecer
  if (old && !isNil(old.autoDone) && out.autoVaga && old.start === out.start) out.autoDone = old.autoDone;
  return out;
}
function cleanUserDoc(o, id, old) {
  const out = {
    id, name: str(o.name, 120, 'Nome'), email: str(o.email, 160, 'E-mail').toLowerCase(), admin: !!o.admin,
    perms: Array.isArray(o.perms) ? o.perms.filter(p => A.PERMS.indexOf(p) > -1) : [], until: o.until || null, active: o.active !== false,
    mfa: !!o.mfa                                                          // verificação em dois passos exigida pelo administrador (a pessoa não a pode desligar)
  };
  if (!out.name) throw bad('Indique o nome.');
  if (!validEmail(out.email)) throw bad('Indique um e-mail válido.');
  if (out.until && !isDate(out.until)) throw bad('Data de acesso inválida.');
  if (out.admin) out.perms = A.PERMS.slice();
  const photo = o.photo === undefined ? (old && old.photo) : o.photo;
  if (photo) { if (typeof photo !== 'string' || !photo.startsWith('data:image/') || photo.length > 250000) throw bad('Foto inválida.'); out.photo = photo; }
  const notif = o.notif === undefined ? (old && old.notif) : o.notif;
  if (notif) { if (typeof notif !== 'object' || JSON.stringify(notif).length > 200000) throw bad('Preferências inválidas.'); out.notif = notif; }
  const ui = o.ui === undefined ? (old && old.ui) : o.ui;
  if (ui) { if (typeof ui !== 'object' || JSON.stringify(ui).length > 50000) throw bad('Preferências inválidas.'); out.ui = ui; }
  // dados de segurança: só o servidor os escreve
  ['recovery', 'twoFA'].forEach(k => { if (old && !isNil(old[k])) out[k] = old[k]; });
  return out;
}

/* ---------- conteúdos: ecrãs permitidos e spot da Enif ---------- */
const sharedCtx = () => ({ contents: docs('contents') });
/* valida os ecrãs de um conteúdo (e o limite de spots por ecrã). Devolve a lista limpa. */
function checkContentScreens(cand, screenIds) {
  if (!Array.isArray(screenIds) || !screenIds.length) throw bad('Escolha pelo menos um ecrã.');
  const all = docs('screens'), list = ids(screenIds, 'Ecrãs');
  list.forEach(id => {
    const sc = all.find(x => x.id === id);
    if (!sc) throw bad('O ecrã ' + id + ' não existe.');
    if (!S.fitOf(cand, sc).ok) throw bad('O ecrã ' + id + ' (' + sc.venue + ') não serve a este conteúdo: a proporção difere mais de ' + S.FIT_PX + ' px.');
  });
  if (cand.house) {
    const others = docs('contents').filter(f => f.id !== cand.id), c2 = Object.assign({}, cand, { screens: list });
    all.forEach(sc => {
      if (!S.okFor(c2, sc)) return;
      if (S.houseCnt(sc, { contents: others }, cand.id) >= S.HOUSE_MAX) throw bad('O ecrã ' + sc.id + ' (' + sc.venue + ') já tem ' + S.HOUSE_MAX + ' spots da Enif. Tire este ecrã ou deixe de usar outro spot.');
    });
  }
  return list;
}

/* ---------- sincronização (alterações vindas da interface) ---------- */
const PL_FIELDS = ['order', 'limit', 'draft'];
const IMG_FIELDS = ['fit', 'area', 'align', 'crop', 'res', 'type', 'equip'];   // «Ajustar imagem» e «Resolução, tipo e equipamento»: só o administrador
/* campos que mudaram; «share» é opcional e some do documento quando a campanha deixa de partilhar a posição */
const dv = (o, k) => (k === 'area' && isNil(o[k]) ? 'inteiro' : (k === 'align' && isNil(o[k]) ? 'centro' : k === 'crop' && isNil(o[k]) ? null : (k === 'noEnd' || k === 'autoVaga' ? !!o[k] : o[k])));
const diffKeys = (n, old, skip) => Object.keys(n).filter(k => (skip || []).indexOf(k) < 0 && !same(dv(n, k), dv(old, k))).concat(!('share' in n) && !isNil(old.share) ? ['share'] : [], !('gmin' in n) && !isNil(old.gmin) ? ['gmin'] : []);
function applyOp(user, op) {
  if (!op || typeof op !== 'object') throw bad('Pedido inválido.');
  const { coll, id } = op;
  if (typeof id !== 'string' || !id || id.length > 80 || !/^[\w.-]+$/.test(id)) throw bad('Identificador inválido.');
  if (op.op === 'del') {
    if (coll === 'alerts') { need(user, 'alertas.resolver'); run('INSERT OR IGNORE INTO resolved(id,ts) VALUES(?,?)', id, Date.now()); return; }
    if (coll === 'folders') { need(user, 'conteudos.gerir'); const f = getDoc('folders', id); delDoc('folders', id); if (f) audit(user, 'Eliminou a pasta', f.name); return; }
    if (coll === 'campaigns') { if (!user.admin) throw new HttpError(403, 'Só o administrador pode eliminar campanhas.'); const c = getDoc('campaigns', id); delDoc('campaigns', id); if (c) audit(user, 'Eliminou a campanha', c.name); return; }
    if (coll === 'screens') {
      if (!user.admin) throw new HttpError(403, 'Só o administrador pode eliminar ecrãs.'); const sc = getDoc('screens', id);
      delDoc('screens', id); run('DELETE FROM secrets WHERE coll=? AND id=?', 'screens', id);
      fichaDrop(id);
      docs('contents').forEach(f => { if (Array.isArray(f.screens) && f.screens.indexOf(id) > -1) putDoc('contents', f.id, Object.assign({}, f, { screens: f.screens.filter(x => x !== id) })); });
      if (sc) audit(user, 'Eliminou o ecrã', id + ' · ' + sc.venue);
      return;
    }
    throw new HttpError(403, 'Não é possível apagar isto.');
  }
  if (op.op !== 'put' || !op.doc || typeof op.doc !== 'object') throw bad('Pedido inválido.');
  const old = getDoc(coll, id);
  let d = op.doc;
  if (old && Array.isArray(op.keys)) {          // só os campos que a interface alterou
    d = Object.assign({}, old);
    op.keys.slice(0, 40).forEach(k => { if (typeof k === 'string' && k !== '__proto__') d[k] = op.doc[k]; });
  }
  if (coll === 'screens') {
    const n = cleanScreen(d, id, old);
    if (!old) { if (!user.admin) throw new HttpError(403, 'Só o administrador pode criar ecrãs.'); putDoc('screens', id, n); setSecret('screens', id, uid(10)); audit(user, 'Criou o ecrã', id + ' · ' + n.venue); return; }
    if (n.limit !== old.limit) delete n.autoLim;                                                          // limite mudado à mão: deixa de ser «automático»
    const ch = diffKeys(n, old);
    ch.forEach(k => {
      if (IMG_FIELDS.indexOf(k) > -1 && !user.admin) throw new HttpError(403, 'Só o administrador pode alterar a resolução, o tipo, o equipamento e o ajuste da imagem do ecrã.');
      need(user, PL_FIELDS.indexOf(k) > -1 ? 'playlist.gerir' : 'ecras.gerir');
    });
    if (ch.length) {
      putDoc('screens', id, n);
      const plOnly = ch.every(k => PL_FIELDS.indexOf(k) > -1);
      audit(user, plOnly ? 'Alterou a playlist do ecrã' : 'Alterou o ecrã', id + ' · ' + ch.join(', '));
    }
  } else if (coll === 'campaigns') {
    const n = cleanCampaign(d, id, old);
    if (!old) { need(user, 'campanhas.gerir'); putDoc('campaigns', id, n); run('INSERT OR REPLACE INTO camp_saved(camp,ts) VALUES(?,?)', id, Date.now()); audit(user, 'Criou a campanha', n.name); return; }
    const ch = diffKeys(n, old);
    if (ch.length && !(ch.length === 1 && ch[0] === 'items' && A.can(user, 'conteudos.gerir'))) need(user, 'campanhas.gerir');
    if (ch.length) {
      // se a data de fim mudou, o aviso de fim volta a poder sair para a nova data
      if (ch.indexOf('end') > -1) delete n.warnFor;
      putDoc('campaigns', id, n); run('INSERT OR REPLACE INTO camp_saved(camp,ts) VALUES(?,?)', id, Date.now());
      const op0 = (old.pauses || []).filter(p => !p.to).length, op1 = n.pauses.filter(p => !p.to).length;
      if (ch.indexOf('pauses') > -1 && op1 > op0) audit(user, 'Pausou a campanha', n.name);
      else if (ch.indexOf('pauses') > -1 && op1 < op0) audit(user, 'Retomou a campanha', n.name);
      else audit(user, 'Atualizou a campanha', n.name);
    }
  } else if (coll === 'contents') {
    need(user, 'conteudos.gerir');
    if (!old) throw bad('Os conteúdos entram pelo carregamento de ficheiros.');
    const folder = d.folder === undefined ? (old.folder || null) : (d.folder || null);
    if (folder && !getDoc('folders', folder)) throw bad('Pasta inexistente.');
    const n = Object.assign({}, old, { folder });
    const wantHouse = d.house === undefined ? !!old.house : !!d.house;
    if (wantHouse !== !!old.house) {
      if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
      n.house = wantHouse;
    }
    if (d.qIgn !== undefined && !!d.qIgn !== !!old.qIgn) {
      n.qIgn = !!d.qIgn; if (!n.qIgn) delete n.qIgn;
      audit(user, n.qIgn ? 'Ignorou o aviso de qualidade do vídeo' : 'Voltou a mostrar o aviso de qualidade do vídeo', old.name);
    }
    const scr = d.screens === undefined ? null : d.screens;
    const changedScreens = scr !== null && !same(scr, old.screens || null);
    if (changedScreens && (old.house || n.house) && !user.admin) throw new HttpError(403, 'Só o administrador pode alterar este conteúdo.');
    if (changedScreens || (n.house && !old.house)) n.screens = checkContentScreens(n, changedScreens ? scr : (old.screens || docs('screens').map(x => x.id)));
    putDoc('contents', id, n);
    if (folder !== (old.folder || null)) audit(user, 'Moveu um conteúdo de pasta', old.name);
    if (n.house !== !!old.house) audit(user, n.house ? 'Marcou como spot da Enif' : 'Deixou de ser spot da Enif', old.name);
    if (changedScreens) audit(user, 'Alterou os ecrãs de um conteúdo', old.name + ' → ' + n.screens.join(', '));
  } else if (coll === 'folders') {
    need(user, 'conteudos.gerir');
    const name = str(d.name, 80, 'Nome da pasta'); if (!name) throw bad('Dê um nome à pasta.');
    if (docs('folders').some(p => p.id !== id && p.name.toLowerCase() === name.toLowerCase())) throw bad('Já existe uma pasta com esse nome.');
    putDoc('folders', id, { id, name });
    audit(user, old ? 'Renomeou a pasta' : 'Criou a pasta', name);
  } else if (coll === 'users') {
    const self = user.id === id;
    if (!user.admin) {
      if (!self || !old) throw new HttpError(403, 'Só um administrador gere utilizadores.');
      const n = cleanUserDoc(Object.assign({}, old, { photo: d.photo, notif: d.notif, ui: d.ui }), id, old);
      putDoc('users', id, n); return;
    }
    const n = cleanUserDoc(d, id, old);
    if (self) { n.admin = old.admin; n.active = true; n.perms = old.perms; }
    if (docs('users').some(u => u.id !== id && u.email === n.email)) throw bad('Já existe um utilizador com esse e-mail.');
    const pass = typeof d.pass === 'string' ? d.pass : '';
    if (!old && pass.length < 6) throw bad('A palavra-passe precisa de pelo menos 6 caracteres.');
    if (pass && pass.length < 6) throw bad('A palavra-passe precisa de pelo menos 6 caracteres.');
    if (n.mfa && !(old && old.mfa) && !smtpReady()) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor. Sem isso não é possível exigir a verificação em dois passos.');
    const others = docs('users').filter(u => u.id !== id && u.admin && u.active && !accessError(u)).length;
    if (!(n.admin && n.active) && others === 0) throw bad('Tem de existir pelo menos um administrador ativo.');
    putDoc('users', id, n);
    if (old && old.mfa !== n.mfa) { run('DELETE FROM trusted WHERE user=?', id); audit(user, n.mfa ? 'Passou a exigir a verificação em dois passos a' : 'Deixou de exigir a verificação em dois passos a', n.name); }
    if (pass) { const h = A.hashPassword(pass); setSecret('users', id, h.salt, h.hash); }
    if (!self && (pass || !n.active || (old && !same(old.perms, n.perms)) || (old && old.admin !== n.admin))) { run('DELETE FROM sessions WHERE user=?', id); run('DELETE FROM trusted WHERE user=?', id); }
    if (!old) audit(user, 'Criou o utilizador', n.name);
    else if (!self || pass) audit(user, 'Atualizou o utilizador', n.name + (pass ? ' (palavra-passe redefinida pelo administrador)' : ''));
  } else throw bad('Coleção desconhecida.');
}
function sync(user, ops) {
  if (!Array.isArray(ops) || ops.length > 500) throw bad('Pedido inválido.');
  db.exec('BEGIN');
  try { ops.forEach(applyOp.bind(null, user)); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); throw e; }
}

/* ---------- estado de ecrãs, alertas ---------- */
const fmtHM = t => { const d = new Date(t), p = S.lisbonNow(TZ, d); return String(p.h).padStart(2, '0') + ':' + String(p.m).padStart(2, '0'); };
const durTxt = m => m < 60 ? m + '\u00A0min' : (m < 2880 ? Math.floor(m / 60) + '\u00A0h' : Math.floor(m / 1440) + ' dias');   // minutos até 1 h, depois horas, depois dias
const whenTxt = t => { const p = S.lisbonNow(TZ, new Date(t)), n = S.lisbonNow(TZ), y = S.lisbonNow(TZ, new Date(Date.now() - 864e5)); return p.date === n.date ? 'as ' + fmtHM(t) : (p.date === y.date ? 'ontem às ' + fmtHM(t) : p.date.slice(8, 10) + '/' + p.date.slice(5, 7) + ' às ' + fmtHM(t)); };
function expectedMinutes(scr, from, to) {
  let t = from, total = 0;
  while (t < to) {
    const next = Math.min(to, (Math.floor(t / 3600000) + 1) * 3600000), p = S.lisbonNow(TZ, new Date(t)), h0 = p.h + p.m / 60;
    total += S.onOverlap(scr, h0, h0 + (next - t) / 3600000) * 60;               // só os minutos dentro do horário de ligar/desligar
    t = next;
  }
  return total;
}
/* vídeos que falharam nas últimas 24 h num ecrã (3 ou mais vezes) */
function failingVideos(sid, since) {
  return q('SELECT file, COUNT(*) n, MAX(ts) last FROM plays WHERE screen=? AND ok=0 AND ts>=? GROUP BY file HAVING n>=3 ORDER BY n DESC LIMIT 20', sid, since)
    .map(r => ({ r, f: contentAny(r.file) })).filter(x => x.f && x.f.type === 'Vídeo')
    .map(x => { const w = q1('SELECT why, COUNT(*) c FROM plays WHERE screen=? AND file=? AND ok=0 AND ts>=? GROUP BY why ORDER BY c DESC LIMIT 1', sid, x.f.id, since); return { id: x.f.id, name: x.f.name, n: x.r.n, last: x.r.last, qIgn: !!x.f.qIgn, why: w && w.why ? w.why : '', times: q('SELECT ts, why FROM plays WHERE screen=? AND file=? AND ok=0 AND ts>=? ORDER BY ts DESC LIMIT 12', sid, x.f.id, since).map(t => ({ ts: t.ts, why: t.why || '' })) }; });
}
/* reinícios do player sem explicação (nem pedido, nem versão nova, nem as 3h): PC a reiniciar, falha de energia ou player preso */
const unexplainedBoots = (sid, since) => q("SELECT ts FROM boots WHERE screen=? AND kind='player' AND ts>=? AND why IS NOT NULL AND why IN ('','preso')", sid, since).length;
/* saúde do ecrã nas últimas 24 h: sinais perdidos (só dentro do horário), reinícios e vídeos a falhar */
function healthOf(sc) {
  const now = Date.now(), lv = q1('SELECT first_seen FROM live WHERE screen=?', sc.id), from = Math.max(now - 864e5, lv && lv.first_seen ? lv.first_seen : now);
  const got = new Set(q('SELECT minute FROM beats WHERE screen=? AND minute>=?', sc.id, Math.floor(from / 60000)).map(r => r.minute));
  const gaps = []; let run0 = null;
  const m1 = Math.floor(now / 60000) - 2;
  for (let m = Math.ceil(from / 60000); m <= m1 + 1; m++) {
    const miss = m <= m1 && !got.has(m) && expectedMinutes(sc, m * 60000, m * 60000 + 60000) > 0.5;
    if (miss && run0 === null) run0 = m;
    if (!miss && run0 !== null) { if (m - run0 >= 3) gaps.push({ ts: run0 * 60000, min: m - run0 }); run0 = null; }
  }
  const boots = q('SELECT ts,kind,why FROM boots WHERE screen=? AND ts>=? ORDER BY ts DESC LIMIT 30', sc.id, now - 864e5).map(r => ({ ts: r.ts, kind: r.kind, why: r.why || '' }));
  return { since: from, gaps: gaps.reverse(), boots, fails: failingVideos(sc.id, now - 864e5) };
}
/* comprovativo: o ecrã repõe só 1 ou 2 conteúdos (que servem ao ecrã), no máximo 2 minutos, para filmar o vídeo de prova.
   Tudo o resto pausa (spot da Enif incluído). As passagens do comprovativo não são guardadas, por isso não entram nos relatórios. */
const PROOF_MAX = 120;
/* canal aberto com cada player (Server-Sent Events): o servidor «acorda-o» na hora (comprovativo, ver agora, atualizar agora…) em vez de esperar pelo próximo sinal de vida (10 s).
   Se o canal falhar, o player continua a funcionar como antes, pelo sinal de vida. */
const KICKS = new Map();
function kick(id) { const set = KICKS.get(id); if (set) set.forEach(r => { try { r.write('data: kick\n\n'); } catch (e) { /* sem ação */ } }); }
function openEvents(req, res, u) {
  const s = screenAuth(u.searchParams.get('code'), u.searchParams.get('key')); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 3000\n\n');
  let set = KICKS.get(s.id); if (!set) { set = new Set(); KICKS.set(s.id, set); }
  while (set.size >= 3) { const o = set.values().next().value; set.delete(o); try { o.end(); } catch (e) { /* sem ação */ } }   // no máximo 3 canais por ecrã (o mais antigo sai)
  set.add(res);
  const ka = setInterval(() => { try { res.write(': \n\n'); } catch (e) { /* sem ação */ } }, 25000);
  req.on('close', () => { clearInterval(ka); set.delete(res); if (!set.size) KICKS.delete(s.id); });
}
const fileNames = ids => ids.map(id => { const f = contentAny(id); return f ? f.name : id; }).join(' e ');
function proofEnd(id, who, manual) {
  const r = q1('SELECT * FROM proofs WHERE screen=?', id); if (!r) return;
  run('DELETE FROM proofs WHERE screen=?', id);
  const secs = Math.max(0, Math.min(r.secs, Math.round((Date.now() - r.t0) / 1000))), files = JSON.parse(r.files);
  run('INSERT INTO proof_log(screen,t0,files,secs,who) VALUES(?,?,?,?,?)', id, r.t0, r.files, secs, r.who);
  run('DELETE FROM proof_log WHERE screen=? AND id NOT IN (SELECT id FROM proof_log WHERE screen=? ORDER BY id DESC LIMIT 20)', id, id);
  audit(who || 'sistema', 'Comprovativo ' + (manual ? 'terminado' : 'terminado (tempo)'), fileNames(files) + ' · ' + id + ' · ' + secs + '\u00A0s');
}
function proofRow(id) {
  const r = q1('SELECT * FROM proofs WHERE screen=?', id); if (!r) return null;
  if (Date.now() >= r.t0 + r.secs * 1000) { proofEnd(id, null, false); return null; }
  return r;
}
const proofView = r => r ? { files: JSON.parse(r.files), t0: r.t0, secs: r.secs, by: r.who, until: r.t0 + r.secs * 1000, serverTime: Date.now() } : null;
/* campanha abaixo do contratado: nas últimas 24 h passou menos de UNDER_PCT das passagens previstas (as que o loop prevê, hora a hora).
   Um ecrã sem ligação (ou com passagens ainda por enviar) não entra na conta: enquanto está sem internet continua a passar e guarda as passagens;
   quando volta e as envia, a conta faz-se e só há aviso se de facto ficou abaixo.
   Só aviso interno (painel e notificações): nunca entra nos relatórios. Guardado 1 minuto para não repetir a conta a cada pedido. */
const UNDER_PCT = 0.9, UNDER_MIN = 20;
let underCache = { at: 0, list: [] };
function underList() {
  const now = Date.now();
  if (now - underCache.at < 60000) return underCache.list;
  const all = docs('campaigns'), camps = all.filter(c => S.statusOf(c, S.lisbonNow(TZ).date) === 'Ativa'), ctx = sharedCtx(), scrs = docs('screens'), from = now - 24 * 3600000;
  const exp = {};                                                                  // exp[camp][screen] = passagens previstas
  const hold = new Set();                                                          // ecrãs sem ligação ou com passagens ainda por enviar: não se avalia, as passagens existem mas ainda não chegaram
  scrs.forEach(sc => { const l = q1('SELECT last_seen, queue FROM live WHERE screen=?', sc.id); if (l && (now - l.last_seen > ONLINE_MS || l.queue > 0)) hold.add(sc.id); });
  scrs.forEach(sc => {
    if (hold.has(sc.id)) return;
    const lv = q1('SELECT first_seen FROM live WHERE screen=?', sc.id); if (!lv || !lv.first_seen) return;
    const lists = {};
    for (let t = Math.floor(from / 3600000) * 3600000; t < now; t += 3600000) {
      const a = Math.max(t, from, lv.first_seen), b = Math.min(t + 3600000, now); if (b <= a) continue;
      const ln = S.lisbonNow(TZ, new Date(t + 1800000));
      if (!S.screenOn(sc, ln.h)) continue;
      const onMin = S.onOverlap(sc, ln.h + (a - t) / 3600000, ln.h + (b - t) / 3600000) * 60; if (onMin <= 0) continue;   // só os minutos em que o ecrã está ligado
      const list = lists[ln.date] || (lists[ln.date] = S.playlistOf(sc, all, ctx, ln.date)), L = S.loopFrom(list, sc.limit || 14, ln.date, ln.h, sc, ctx);
      L.loop.forEach(c => { if (c.house || !camps.some(x => x.id === c.id)) return; const r = exp[c.id] = exp[c.id] || {}; r[sc.id] = (r[sc.id] || 0) + S.rateOf(c, L) * onMin; });
    }
  });
  const act = {}; q('SELECT camp, screen, SUM(ok) n FROM plays WHERE ts>=? GROUP BY camp, screen', from).forEach(r => { if (hold.has(r.screen)) return; (act[r.camp] = act[r.camp] || {})[r.screen] = r.n; });
  const day = S.lisbonNow(TZ).date, list = [];
  camps.forEach(c => {
    const e = exp[c.id]; if (!e) return;
    const tot = Object.values(e).reduce((a, x) => a + x, 0), got = Object.values(act[c.id] || {}).reduce((a, x) => a + x, 0);
    if (tot < UNDER_MIN || got >= tot * UNDER_PCT) return;
    let worst = null;
    Object.keys(e).forEach(id => { const miss = e[id] - ((act[c.id] || {})[id] || 0); if (!worst || miss > worst.miss) worst = { id, miss }; });
    const sc = scrs.find(x => x.id === worst.id), lv = q1('SELECT last_seen FROM live WHERE screen=?', sc.id);
    const beats = q1('SELECT COUNT(*) n FROM beats WHERE screen=? AND minute>=?', sc.id, Math.floor(from / 60000)).n, expM = expectedMinutes(sc, from, now);
    const bad = q1('SELECT COUNT(*) n, SUM(1-ok) f FROM plays WHERE screen=? AND ts>=?', sc.id, from);
    const cause = !lv || now - lv.last_seen > ONLINE_MS || (expM >= 60 && beats < expM * 0.9) ? 'o ecrã ' + sc.id + ' (' + sc.venue + ') esteve sem sinal' : (bad.n >= 10 && bad.f / bad.n >= 0.05 ? 'houve falhas de reprodução no ecrã ' + sc.id + ' (' + sc.venue + ')' : 'o ecrã ' + sc.id + ' (' + sc.venue + ') passou menos do que o previsto: confirme a playlist');
    list.push({ id: 'under-' + c.id + '-' + day, camp: c.id, screen: sc.id, title: '«' + c.name + '» abaixo do contratado', pct: Math.round(got / tot * 100), miss: Math.round(tot - got), cause });
  });
  underCache = { at: now, list };
  return list;
}
/* «ainda não passou»: campanha que, pelo loop, devia estar a passar num ecrã online e não passou nos últimos 15 minutos (ou 2 voltas completas, se o loop for longo).
   Só conta se a campanha e o ecrã já existem há mais tempo do que isso, o ecrã esteve ligado nesse intervalo e não tem passagens por enviar.
   Sai sozinho assim que a campanha passa. Só aparece no Painel: não vai por e-mail nem aviso no computador. Guardado 1 minuto. */
const NOPASS_MS = 15 * 60000;
let nopassCache = { at: 0, list: [] };
function nopassList() {
  const now = Date.now();
  if (now - nopassCache.at < (process.env.ENIF_NOPASS_CACHE_MS === undefined ? 60000 : +process.env.ENIF_NOPASS_CACHE_MS)) return nopassCache.list;   // (a variável só serve os testes)
  const ln = S.lisbonNow(TZ), all = docs('campaigns'), camps = all.filter(c => S.statusOf(c, ln.date) === 'Ativa' && !c.house), ctx = sharedCtx(), by = {};
  if (camps.length) docs('screens').forEach(sc => {
    const lv = q1('SELECT first_seen,last_seen,queue FROM live WHERE screen=?', sc.id);
    if (!lv || !lv.first_seen || now - lv.last_seen > ONLINE_MS || lv.queue > 0) return;
    if (!S.screenOn(sc, ln.h)) return;
    const lim = sc.limit || 14, cur = S.loopFrom(S.playlistOf(sc, all, ctx, ln.date), lim, ln.date, ln.h, sc, ctx);
    const win = Math.max(NOPASS_MS, Math.ceil((cur.cycle || 0) * (cur.per || 1) * 2) * 1000);       // pelo menos 15 min, ou duas voltas completas se o loop for longo
    const bf = S.lisbonNow(TZ, new Date(now - win));
    if (!S.screenOn(sc, bf.h)) return;
    const before = S.loopFrom(S.playlistOf(sc, all, ctx, bf.date), lim, bf.date, bf.h, sc, ctx);
    const beats = q1('SELECT COUNT(*) n FROM beats WHERE screen=? AND minute>=?', sc.id, Math.floor((now - win) / 60000)).n;
    if (beats < Math.floor(win / 60000 * 0.7)) return;                                             // o ecrã não esteve ligado todo o intervalo
    cur.loop.forEach(c => {
      if (c.house || !camps.some(x => x.id === c.id) || !before.loop.some(x => x.id === c.id)) return;
      const sv = q1('SELECT ts FROM camp_saved WHERE camp=?', c.id);
      if (now - Math.max(lv.first_seen, sv ? sv.ts : 0) < win) return;                             // campanha ou ecrã acabados de entrar
      if (q1('SELECT 1 x FROM plays WHERE screen=? AND camp=? AND ok=1 AND ts>=? LIMIT 1', sc.id, c.id, now - win)) return;
      (by[c.id] = by[c.id] || []).push(sc);
    });
  });
  const day = ln.date, list = Object.keys(by).map(cid => {
    const c = all.find(x => x.id === cid), scs = by[cid], one = scs.length === 1;
    return { id: 'np-' + cid + '-' + day, camp: cid, screen: one ? scs[0].id : null, title: '«' + c.name + '» ainda não passou' + (one ? '' : ' em ' + scs.length + ' ecrãs'),
      detail: (one ? 'O ecrã está online e a campanha devia estar a passar, mas não passou nos últimos 15 minutos.' : 'Os ecrãs ' + scs.map(x => x.id).join(', ') + ' estão online e a campanha devia estar a passar, mas não passou nos últimos 15 minutos.') + ' Pode estar a receber o vídeo; se continuar assim, veja o ecrã. O aviso sai sozinho quando passar.' };
  });
  nopassCache = { at: now, list };
  return list;
}
const FAIL_WIN_H = 2;   // janela do aviso «Falhas de reprodução» (horas)
/* disco do servidor quase cheio (menos de 10 % livre): aparece no Painel e no sino, e vai por e-mail e aviso no computador */
function srvDiskAlert(date) {
  try {
    const d = fs.statfsSync(DATA), min = Number(process.env.ENIF_DISK_MIN_FREE) || 0.1;
    if (Number(d.bavail) / Number(d.blocks) >= min) return null;
    return { id: 'srvdisk-' + date, sev: 'warn', screen: null, title: 'Disco do servidor quase cheio', detail: 'Só restam ' + Math.round(Number(d.bavail) * Number(d.bsize) / 1073741824) + '\u00A0GB livres no servidor. Apague conteúdos que já não usa ou aumente o disco.' };
  } catch (e) { return null; }
}
/* cópia externa (Backblaze): o script do servidor grava a data em «ultima-copia-externa» depois de cada envio com sucesso.
   Mais de 36 h sem correr = parada (aviso no Painel, no sino e por e-mail). Sem ficheiro: ainda não está configurada (a app diz-o, não dá aviso). */
const EXT_STALE_H = 36;
function extBackup() {
  try {
    const t = Date.parse(fs.readFileSync(path.join(DATA, 'ultima-copia-externa'), 'utf8').trim()); if (!t) return null;
    const h = (Date.now() - t) / 3600000; return { t, hours: Math.floor(h), stale: h > EXT_STALE_H };
  } catch (e) { return null; }
}
function extBackupAlert(date) {
  const e = extBackup(); if (!e || !e.stale) return null;
  return { id: 'extbk-' + date, sev: 'warn', screen: null, title: 'Cópia de segurança externa parada', detail: 'A última cópia para o Backblaze foi há ' + (e.hours >= 48 ? Math.floor(e.hours / 24) + '\u00A0dias' : e.hours + '\u00A0horas') + '. As cópias deste servidor continuam todas as noites. Veja o e-mail de falha ou o estado da conta no Backblaze.' };
}
/* Pistas para quem faz a manutenção: cruzam o que a plataforma já sabe (outros ecrãs do local e da cidade, fila de envios, reinícios, disco).
   Dizem por onde começar; não conseguem distinguir um corte de luz de um corte de internet, nem ver dentro do PC. */
const NEAR_KM = 5;   // «perto»: ecrãs a menos de 5 km uns dos outros (um corte de luz ou de internet apanha vários painéis da mesma zona)
const kmBetween = (a, b) => {
  const r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLn = r(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLn / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};
const hasLoc = x => x.loc && Number.isFinite(x.loc.lat) && Number.isFinite(x.loc.lng);
function offlineHint(sc, list, now) {
  const inSched = x => x.status === 'offline' || x.status === 'online' || x.status === 'atencao';   // «fora de horário» não conta: pode estar desligado de propósito
  const near = x => x.id !== sc.id && inSched(x) && (x.venue === sc.venue || (hasLoc(x) && hasLoc(sc) && kmBetween(x.loc, sc.loc) <= NEAR_KM));
  const sameCity = x => x.id !== sc.id && inSched(x) && !near(x) && sc.city && x.city === sc.city && !(hasLoc(x) && hasLoc(sc));   // sem coordenadas: usa a cidade
  const vizinhos = list.filter(x => near(x) || sameCity(x));
  const out = [], where = list.some(x => near(x) && x.venue !== sc.venue) ? 'num raio de ' + NEAR_KM + '\u00A0km' : 'de ' + sc.venue;
  const um = vizinhos.length === 1;   // com um só vizinho, singular
  if (um && vizinhos[0].status === 'offline') out.push('O outro ecrã ' + where + ' também deixou de responder: provável corte de luz ou de internet na zona; ligue a quem lá está antes de mexer no PC.');
  else if (vizinhos.length && vizinhos.every(x => x.status === 'offline')) out.push('Todos os ecrãs ' + where + ' (' + (vizinhos.length + 1) + ') deixaram de responder: provável corte de luz ou de internet na zona; ligue a quem lá está antes de mexer no PC.');
  else if (vizinhos.length >= 2 && vizinhos.filter(x => x.status === 'offline').length * 2 >= vizinhos.length) out.push('Vários ecrãs ' + where + ' caíram ao mesmo tempo: provável falha de energia ou de internet na zona.');
  else if (vizinhos.length && vizinhos.every(x => x.status !== 'offline')) out.push((um ? 'O outro ecrã ' + where + ' está a funcionar' : 'Os outros ecrãs ' + where + ' estão a funcionar') + ', por isso o problema é só deste ecrã (PC, box ou router).');
  const lv = q1('SELECT last_seen, queue, disk_free, disk_total FROM live WHERE screen=?', sc.id);
  if (lv) {
    const b = q1('SELECT MAX(ts) t FROM boots WHERE screen=? AND ts<=?', sc.id, lv.last_seen);
    if (b && b.t && lv.last_seen - b.t <= 5 * 60000) out.push('O player tinha acabado de reiniciar (às ' + fmtHM(b.t) + ') e não voltou a ligar-se: o PC pode estar a falhar no arranque ou a reiniciar em ciclo.');
    if (lv.queue >= 3) out.push('Tinha ' + lv.queue + ' envios em fila antes de cair: a ligação já estava a falhar.');
    if (lv.disk_total > 0 && lv.disk_free / lv.disk_total < 0.1) out.push('O disco estava quase cheio.');
  }
  return out.length ? 'Pista: ' + out.join(' ') : '';
}
function videoHint(fid, name, now) {
  const rows = q('SELECT screen, COUNT(*) n, SUM(CASE WHEN ok=0 THEN 1 ELSE 0 END) bad FROM plays WHERE file=? AND ts>=? GROUP BY screen', fid, now - 7 * 864e5);
  const total = rows.reduce((a, r) => a + r.n, 0), bad = rows.reduce((a, r) => a + r.bad, 0); if (!total || !bad) return '';
  const days = q1('SELECT COUNT(DISTINCT day) d FROM plays WHERE file=? AND ok=0 AND ts>=?', fid, now - 7 * 864e5).d;
  const falham = rows.filter(r => r.bad >= 3), P = rows.length, B = falham.length, pct = Math.round(bad / total * 100);
  let txt = ' Nos últimos 7 dias falhou ' + pct + '\u00A0% das passagens (' + bad + ' de ' + total + ')' + (days > 1 ? ', em ' + days + ' dias diferentes' : '') + '.';
  if (P >= 2 && B / P >= 0.6) txt += ' Falha na maioria dos ecrãs onde passa (' + B + ' de ' + P + '): o problema é provavelmente o ficheiro.';
  else if (P >= 2 && B === 1) txt += ' Só falha no ecrã ' + falham[0].screen + ' (nos outros ' + (P - 1) + ' passa bem): o problema é provavelmente desse ecrã, não do ficheiro.';
  else if (P === 1) txt += ' Só passa neste ecrã, por isso não dá para saber se é o ficheiro ou o ecrã: experimente-o noutro.';
  return txt;
}
function screenViews(withKeys) {
  const now = Date.now(), ln = S.lisbonNow(TZ), hourF = ln.h + ln.m / 60;
  const today = q('SELECT screen, SUM(ok) good, COUNT(*) total FROM plays WHERE ts>=? GROUP BY screen', now - FAIL_WIN_H * 3600000);     // falhas: só as últimas 2 h (o dia todo mantinha o aviso horas depois de o problema passar)
  const tmap = {}; today.forEach(r => { tmap[r.screen] = r; });
  const resolved = new Set(q('SELECT id FROM resolved').map(r => r.id));
  const alerts = [], vfAcc = {};
  const list = docs('screens').map(s => {
    const lv = q1('SELECT * FROM live WHERE screen=?', s.id);
    const o = Object.assign({}, s);
    const pr = proofView(proofRow(s.id));
    if (pr) { delete pr.serverTime; o.proof = pr; }
    o.proofLog = q('SELECT t0,files,secs,who FROM proof_log WHERE screen=? AND t0>? ORDER BY id DESC LIMIT 5', s.id, Date.now() - PROOF_KEEP_MS).map(x => ({ t: x.t0, files: JSON.parse(x.files).map(id => { const f = contentAny(id); return f ? f.name : id; }), secs: x.secs, by: x.who }));
    if (withKeys) { const sc = secret('screens', s.id); o.playerKey = sc ? sc.a : ''; }
    const inSched = hourF >= s.on && hourF < s.off;
    if (!lv || !lv.last_seen) { o.status = 'novo'; o.ping = ''; o.uptime = ''; return o; }
    const age = now - lv.last_seen, mins = Math.max(1, Math.round(age / 60000));
    o.lastSeen = lv.last_seen; o.ver = lv.ver; o.queue = lv.queue;
    if (lv.disk_total > 0) {
      o.disk = { free: lv.disk_free, total: lv.disk_total };
      if (lv.disk_free / lv.disk_total < 0.1) { const dk = 'disk-' + s.id + '-' + ln.date; if (!resolved.has(dk)) alerts.push({ id: dk, sev: 'warn', screen: s.id, title: 'Disco quase cheio', detail: 'Só restam ' + String(lv.disk_free).replace('.', ',') + '\u00A0GB livres no PC deste ecrã (de ' + String(lv.disk_total).replace('.', ',') + '\u00A0GB). Liberte espaço ou use um disco maior.', time: fmtHM(now) }); }
    }
    o.nowCamp = age < ONLINE_MS && lv.now_c !== '__proof' ? lv.now_c : null; o.nowFile = age < ONLINE_MS ? lv.now_f : null;
    o.ping = age < 90000 ? 'há ' + Math.max(1, Math.round(age / 1000)) + '\u00A0s' : 'há ' + durTxt(mins);
    const tt = tmap[s.id], total = tt ? tt.total : 0, failed = tt ? total - tt.good : 0;
    if (age > ONLINE_MS && inSched) {
      o.status = 'offline'; o.sinceMin = mins;
      const key = 'off-' + s.id + '-' + Math.floor(lv.last_seen / 60000);
      if (!resolved.has(key)) alerts.push({ id: key, sev: 'bad', screen: s.id, title: 'Ecrã sem ligação', detail: 'Sem resposta desde ' + whenTxt(lv.last_seen) + ' (há ' + durTxt(mins) + ').', min: mins, time: fmtHM(lv.last_seen + ONLINE_MS) });
    } else if (age > ONLINE_MS) {
      o.status = 'fora'; o.sinceMin = mins;   // fora do horário e sem sinal: pode estar desligado de propósito; sem alerta
    } else if (total >= 10 && failed / total >= 0.05) {
      const pct = Math.round(failed / total * 100);
      o.status = 'atencao'; o.issueLog = pct + ' % das reproduções das últimas ' + FAIL_WIN_H + '\u00A0h falharam.';
      const key = 'fail-' + s.id + '-' + ln.date + '-' + Math.floor(ln.h / FAIL_WIN_H);   // «resolver» esconde só até ao bloco de 2 h seguinte
      if (!resolved.has(key)) alerts.push({ id: key, sev: 'warn', screen: s.id, title: 'Falhas de reprodução', detail: pct + ' % das reproduções das últimas ' + FAIL_WIN_H + '\u00A0h falharam neste ecrã.', time: fmtHM(now) });
    } else o.status = 'online';
    o.miss = age <= ONLINE_MS && lv.miss > 0 ? lv.miss : 0;
    if (age <= ONLINE_MS) { const nb = unexplainedBoots(s.id, now - 864e5), kb = 'rb-' + s.id + '-' + ln.date; if (nb >= 3 && !resolved.has(kb)) alerts.push({ id: kb, sev: 'warn', screen: s.id, title: 'Reinícios a mais', detail: 'O player reiniciou ' + nb + ' vezes nas últimas 24 h sem ser por pedido, atualização ou reinício das 3h. Pode ser falha de energia, o PC a reiniciar ou o player a ficar preso.', time: fmtHM(now) }); }
    if (age <= ONLINE_MS) q('SELECT camp, file, COUNT(*) n, MAX(ts) last FROM plays WHERE screen=? AND ok=0 AND ts>=? GROUP BY camp, file HAVING n>=3', s.id, now - 864e5).forEach(r => {   // vídeos a falhar: juntam-se por campanha (10 ecrãs = 1 aviso, não 10)
      const f = contentAny(r.file); if (!f || f.type !== 'Vídeo' || f.qIgn) return;
      const g = vfAcc[r.camp] || (vfAcc[r.camp] = { vids: {}, scr: {}, last: 0 }), v = g.vids[f.id] || (g.vids[f.id] = { name: f.name, n: 0, scr: new Set() });
      v.n += r.n; v.scr.add(s.id); g.scr[s.id] = (g.scr[s.id] || 0) + r.n; g.last = Math.max(g.last, r.last);
    });
    // disponibilidade nos últimos 7 dias, só dentro do horário do ecrã
    const from = Math.max(lv.first_seen || lv.last_seen, now - 7 * 864e5), exp = expectedMinutes(s, from, now);
    if (exp >= 60) {
      const got = q1('SELECT COUNT(*) n FROM beats WHERE screen=? AND minute>=?', s.id, Math.floor(from / 60000)).n;
      o.uptime = (Math.min(1, got / exp) * 100).toFixed(1).replace('.', ',') + ' %';
    } else o.uptime = '';
    return o;
  });
  alerts.forEach(a => {                                                          // pista de causa nos «Ecrã sem ligação» (regras simples, não um diagnóstico)
    if (a.sev !== 'bad' || !/^off-/.test(a.id)) return;
    const sc = list.find(x => x.id === a.screen); if (!sc) return;
    const h = offlineHint(sc, list, now); if (h) a.detail += ' ' + h;
  });
  Object.keys(vfAcc).forEach(cid => {
    const g = vfAcc[cid], key = 'vf-' + cid + '-' + ln.date; if (resolved.has(key)) return;
    const c = getDoc('campaigns', cid), nm = c ? '«' + c.name + '»' : (cid === '__spot' ? 'spot da Enif' : '«' + cid + '»'), vids = Object.values(g.vids).sort((a, b) => b.n - a.n);
    const worst = Object.keys(g.scr).sort((a, b) => g.scr[b] - g.scr[a])[0], nScr = Object.keys(g.scr).length;
    const part = v => '«' + v.name + '» ' + (v.scr.size === 1 ? 'falhou ' + v.n + ' vezes' : 'falhou em ' + v.scr.size + ' ecrãs (' + v.n + ' vezes)');
    const detail = (c ? 'Na campanha ' : 'No ') + nm + ', o vídeo ' + vids.slice(0, 3).map(part).join('; o vídeo ') + (vids.length > 3 ? ' e mais ' + (vids.length - 3) : '') + ' nas últimas 24 h' + (nScr === 1 ? ' (ecrã ' + worst + ')' : '') + '.' + videoHint(Object.keys(g.vids)[0], vids[0].name, now) + ' Veja a qualidade do vídeo em Conteúdos.';
    alerts.push({ id: key, sev: 'warn', screen: worst, camp: c ? cid : undefined, title: 'Vídeo a falhar', detail, time: fmtHM(g.last), nScr });
  });
  underList().forEach(u => {
    if (resolved.has(u.id)) return;
    alerts.push({ id: u.id, sev: 'warn', screen: u.screen, camp: u.camp, title: u.title, detail: 'Passou ' + u.pct + ' % das passagens previstas nas últimas 24 h (cerca de ' + u.miss + ' em falta). Principal causa: ' + u.cause + '. Não aparece nos relatórios.', time: fmtHM(Date.now()) });
  });
  nopassList().forEach(u => { if (!resolved.has(u.id)) alerts.push({ id: u.id, sev: 'warn', screen: u.screen, camp: u.camp, title: u.title, detail: u.detail, time: fmtHM(Date.now()) }); });
  { const sd = srvDiskAlert(ln.date); if (sd && !resolved.has(sd.id)) alerts.push(Object.assign(sd, { time: fmtHM(Date.now()) })); }
  { const xa = extBackupAlert(ln.date); if (xa && !resolved.has(xa.id)) alerts.push(Object.assign(xa, { time: fmtHM(Date.now()) })); }
  ((getDoc('settings', 'autovagas') || {}).list || []).forEach(a => {            // aviso geral (não é de um ecrã): fica até ser resolvido
    if (resolved.has(a.id) || ln.date > S.addDay(a.day, 30)) return;
    alerts.push({ id: a.id, sev: 'warn', screen: null, title: a.title, detail: a.detail, time: fmtHM(a.t) });
  });
  return { screens: list, alerts };
}
/* ---------- calendário Google (só leitura): endereço secreto iCal no enif-config.json ---------- */
const CAL_WINDOW_DAYS = 14;               // eventos mais à frente não interessam ao painel
const cal = { at: 0, ok: 0, error: '', events: [], busy: false };
const calUrl = () => String(process.env.CAL_ICS_URL || (readConfig().calendario || {}).link || '').trim();
const calKeyword = () => { const d = getDoc('settings', 'calendar'); return d && typeof d.kw === 'string' ? d.kw : String((readConfig().calendario || {}).palavra || 'SPOTS DIGITAIS'); };
async function calRefresh(force) {
  const url = calUrl();
  if (!url || cal.busy || (!force && Date.now() - cal.at < 5 * 60000)) return;
  cal.busy = true; cal.at = Date.now();
  try {
    const txt = await CAL.fetchIcs(url, { allowHttp: process.env.CAL_ALLOW_HTTP === '1' });
    cal.events = CAL.eventsBetween(txt, Date.now() - 3600000, Date.now() + CAL_WINDOW_DAYS * 86400000, TZ);
    cal.ok = Date.now(); cal.error = '';
  } catch (e) { cal.error = e.message; } finally { cal.busy = false; }
  run('DELETE FROM cal_read WHERE ts<?', Date.now() - 45 * 86400000);
}
function calendarView() {
  const kw = calKeyword().trim().toLowerCase(), read = new Set(q('SELECT id FROM cal_read').map(r => r.id)), now = Date.now();
  const list = !calUrl() || !kw ? [] : cal.events.filter(e => e.at > now && (e.title + ' ' + e.desc).toLowerCase().includes(kw)).map(e => ({ id: e.id, title: e.title, desc: e.desc.slice(0, 600), at: e.at, allDay: e.allDay, read: read.has(e.id) }));
  return { configured: !!calUrl(), kw: calKeyword(), warnHours: 48, serverTime: now, updated: cal.ok, error: cal.error, events: list };
}
/* ---------- limpeza de conteúdos sem uso ---------- */
/* Um conteúdo fora de campanhas ativas, agendadas ou em pausa (e que não é spot da Enif) caduca X dias depois de a última
   campanha acabar, ou Y dias depois de carregado se nunca foi usado. Caducado, vai para a reciclagem (coleção «bin»),
   onde fica Z dias e pode ser restaurado; depois o ficheiro é apagado e fica só o nome (para os relatórios antigos). */
const CLEAN_DEF = { used: 180, never: 60, bin: 30 }, CLEAN_WARN = 30;
const cleanCfg = () => Object.assign({}, CLEAN_DEF, getDoc('settings', 'clean') || {});
const addDayIso = (d, n) => { const t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const dayOfTs = ts => S.lisbonNow(TZ, new Date(ts)).date;
const contentAny = id => getDoc('contents', id) || getDoc('bin', id);
function contentUse(f, camps, today) {
  if (f.house) return { prot: true };
  let last = f.lastUse || null;
  for (const c of camps) {
    if (!(c.items || []).some(i => i.f === f.id)) continue;
    if (S.statusOf(c, today) !== 'Terminada') return { prot: true };
    if (!last || c.end > last) last = c.end;
  }
  return { prot: false, last };
}
function contentExpiry(f, camps, today, cfg) {                 // data de caducidade, ou null se está protegido
  const u = contentUse(f, camps, today); if (u.prot) return null;
  let e = u.last ? addDayIso(u.last, cfg.used) : addDayIso(dayOfTs(f.up || Date.now()), cfg.never);
  if (f.keep) { const k = addDayIso(f.keep, cfg.used); if (k > e) e = k; }
  return e;
}
/* apaga de vez um conteúdo da reciclagem: o ficheiro sai do disco e fica só o registo (nome, tipo…) para os relatórios das campanhas já terminadas */
function eraseFromBin(f) {
  try { fs.unlinkSync(path.join(MEDIA, path.basename(f.id))); } catch (e) { /* sem ação */ }
  try { fs.unlinkSync(path.join(MEDIA_ORIG, path.basename(f.id))); } catch (e) { /* sem ação */ }
  run('DELETE FROM files WHERE id=?', f.id);
  putDoc('bin', f.id, { id: f.id, name: f.name, type: f.type, res: f.res, dur: f.dur, size: f.size, del: f.del, gone: true });
}
function cleanSweep(today) {
  today = today || S.lisbonNow(TZ).date;
  const cfg = cleanCfg(), camps = docs('campaigns'); let moved = 0, erased = 0;
  docs('contents').forEach(f => {
    const u = contentUse(f, camps, today);
    if ((!f.up) || (u.last && u.last !== f.lastUse)) { f.up = f.up || Date.now(); if (u.last) f.lastUse = u.last; putDoc('contents', f.id, f); }
    const e = contentExpiry(f, camps, today, cfg);
    if (e === null || e > today) return;
    delDoc('contents', f.id); putDoc('bin', f.id, Object.assign({}, f, { del: today })); moved++;
    audit('sistema', 'Conteúdo movido para a reciclagem (sem uso)', f.name);
  });
  docs('bin').forEach(f => {
    if (f.gone || addDayIso(f.del, cfg.bin) > today) return;
    eraseFromBin(f); audit('sistema', 'Conteúdo apagado definitivamente', f.name); erased++;
  });
  return { moved, erased };
}
/* ---------- avisos importantes por e-mail ao administrador ----------
   Só o que não pode esperar: ecrã sem ligação há 15 min ou mais, campanha com quase nenhuma passagem, disco quase cheio
   (ecrã ou servidor) e cópia de segurança falhada. Um e-mail por problema e outro quando se resolve; no máximo 30 por dia.
   Só vai para administradores; cada um escolhe nas suas notificações (coluna E-mail de «Ecrã sem ligação ou com falhas» e de
   «Campanha abaixo do contratado»; ligado por defeito). */
const mailKind = a => /^under-/.test(a.id) ? 'under' : 'alert';
const wantsMail = (u, kind) => { const t = u.notif && u.notif.types && u.notif.types[kind]; return !t || t.email !== false; };
const mailTo = u => String((u.notif && u.notif.email) || u.email || '').trim();
const MAIL_OFF_MIN = 15, MAIL_DAILY_MAX = 30;
const testMailAt = new Map();
let impCache = { ts: 0, v: null };
function importantAlerts(fresh) {                                                      // e-mail e push pedem-no no mesmo minuto: calcula uma vez
  if (!fresh && impCache.v && Date.now() - impCache.ts < 20000) return impCache.v;
  const v = importantAlerts0(); impCache = { ts: Date.now(), v }; return v;
}
function importantAlerts0() {
  const ln = S.lisbonNow(TZ), out = [];
  screenViews(false).alerts.forEach(a => {
    if (/^off-/.test(a.id)) { if ((a.min || 0) >= MAIL_OFF_MIN) out.push(a); }
    else if (/^disk-/.test(a.id) || /^av-/.test(a.id)) out.push(a);                       // vagas aumentadas automaticamente: também por e-mail e aviso no computador
    else if (/^under-/.test(a.id)) { const m = /Passou (\d+) %/.exec(a.detail || ''); if (m && +m[1] <= 10 && !/sem sinal/.test(a.detail || '')) out.push(a); }   // se a causa é o ecrã sem sinal, já há o aviso do ecrã
  });
  { const a = srvDiskAlert(ln.date); if (a && !q1('SELECT 1 FROM resolved WHERE id=?', a.id)) out.push({ id: a.id, title: a.title, detail: a.detail }); }
  { const a = extBackupAlert(ln.date); if (a && !q1('SELECT 1 FROM resolved WHERE id=?', a.id)) out.push({ id: a.id, title: a.title, detail: a.detail }); }
  const bf = getDoc('settings', 'backupfail');
  if (bf && bf.day === ln.date) out.push({ id: 'backup-' + ln.date, title: 'Cópia de segurança falhou', detail: String(bf.msg || 'A cópia automática desta madrugada não foi feita.') });
  return out;
}
/* resumo semanal por e-mail aos administradores: segundas-feiras às 8h (hora de Lisboa) */
const diaSemana = d => new Date(d + 'T12:00:00Z').getUTCDay();
/* os números do resumo, num só sítio: o texto simples e a página HTML do e-mail desenham-se a partir daqui */
function weeklyData() {
  const ln = S.lisbonNow(TZ), today = ln.date, sv = screenViews(false);
  const cnt = k => sv.screens.filter(x => x.status === k).length, weekEnd = S.addDay(today, 7);
  const wk = Date.now() - 7 * 864e5, camps = docs('campaigns'), st = c => S.statusOf(c, today);
  const prob = sv.screens.map(x => ({ x, b: unexplainedBoots(x.id, wk), v: failingVideos(x.id, wk).filter(f => !f.qIgn).length })).filter(r => r.b >= 2 || r.v > 0);
  const d = {
    today, url: 'https://enifdooh.pt/app/',
    screens: { total: sv.screens.length, online: cnt('online'), atencao: cnt('atencao'), offline: cnt('offline'), fora: cnt('fora'), novo: cnt('novo'),
      bad: sv.screens.filter(x => x.status === 'offline' || x.status === 'atencao').slice(0, 10).map(x => ({ venue: x.venue, spot: x.spot, status: x.status })) },
    health: prob.slice(0, 10).map(r => ({ venue: r.x.venue, spot: r.x.spot, boots: r.b, videos: r.v })), healthN: prob.length,
    alerts: { n: sv.alerts.length, list: sv.alerts.slice(0, 8).map(a => ({ title: a.title, screen: a.screen || '' })) },
    campaigns: { ativas: camps.filter(c => st(c) === 'Ativa').length, agendadas: camps.filter(c => st(c) === 'Agendada').length, pausadas: camps.filter(c => st(c) === 'Pausada').length,
      ini: camps.filter(c => c.start > today && c.start <= weekEnd).map(c => ({ name: c.name, start: c.start })),
      fim: camps.filter(c => !c.noEnd && st(c) !== 'Terminada' && c.end >= today && c.end <= weekEnd).map(c => ({ name: c.name, end: c.end })) },
    expiring: contentsView().filter(f => f.exp && !f.gone && f.exp <= S.addDay(today, 30)).length,
    disk: null, backup: { server: 'nenhuma', ext: 'não configurada' }, calendar: null, plays: { week: 0, prev: 0 }
  };
  try { const dk = fs.statfsSync(DATA); d.disk = Math.round(Number(dk.bavail) / Number(dk.blocks) * 100); } catch (e) { /* sem ação */ }
  const bk = backupList(1)[0]; if (bk) d.backup.server = S.lisbonNow(TZ, new Date(bk.t)).date;
  try { d.backup.ext = fs.readFileSync(path.join(DATA, 'ultima-copia-externa'), 'utf8').trim().slice(0, 16).replace('T', ' ') || d.backup.ext; } catch (e) { /* sem ação */ }
  const ev = calendarView();
  if (ev.configured) { const prox = ev.events.filter(e => e.at <= Date.now() + 7 * 864e5); d.calendar = { n: prox.length, list: prox.slice(0, 5).map(e => ({ when: new Date(e.at).toLocaleString('pt-PT', { timeZone: TZ }), title: e.title })) }; }
  const pl = (a, b) => Number((q1('SELECT SUM(n) n FROM plays_agg WHERE day>? AND day<=?', a, b) || {}).n) || 0;
  d.plays = { week: pl(S.addDay(today, -7), today), prev: pl(S.addDay(today, -14), S.addDay(today, -7)) };
  return d;
}
function weeklyText(d = weeklyData()) {
  const L = [], s = d.screens;
  L.push('Resumo da semana · ' + d.today, '');
  L.push('ECRÃS: ' + s.total + ' no total · ' + s.online + ' online · ' + s.atencao + ' com atenção · ' + s.offline + ' offline · ' + s.fora + ' desligados fora de horário · ' + s.novo + ' ainda sem ligação');
  s.bad.forEach(x => L.push('  - ' + x.venue + ', ' + x.spot + ': ' + (x.status === 'offline' ? 'sem ligação' : 'com falhas')));
  L.push('SAÚDE DOS ECRÃS (7 dias): ' + (d.healthN ? d.healthN + ' com sinais a ver' : 'sem problemas'));
  d.health.forEach(r => L.push('  - ' + r.venue + ', ' + r.spot + ': ' + (r.boots ? r.boots + ' reinício(s) sem motivo' : '') + (r.boots && r.videos ? ' · ' : '') + (r.videos ? r.videos + ' vídeo(s) a falhar' : '')));
  L.push('ALERTAS ABERTOS: ' + d.alerts.n);
  d.alerts.list.forEach(a => L.push('  - ' + a.title + (a.screen ? ' (' + a.screen + ')' : '')));
  const c = d.campaigns;
  L.push('', 'CAMPANHAS: ' + c.ativas + ' ativas · ' + c.agendadas + ' agendadas · ' + c.pausadas + ' em pausa');
  L.push('  A começar nos próximos 7 dias: ' + (c.ini.length ? c.ini.map(x => x.name + ' (' + x.start + ')').join('; ') : 'nenhuma'));
  L.push('  A terminar nos próximos 7 dias: ' + (c.fim.length ? c.fim.map(x => x.name + ' (' + x.end + ')').join('; ') : 'nenhuma'));
  L.push('PASSAGENS NOS ÚLTIMOS 7 DIAS: ' + d.plays.week);
  L.push('', 'CONTEÚDOS a caducar nos próximos 30 dias: ' + d.expiring);
  if (d.disk !== null && d.disk !== undefined) L.push('DISCO DO SERVIDOR: ' + d.disk + ' % livre');
  L.push('CÓPIAS DE SEGURANÇA: última no servidor ' + d.backup.server + ' · última externa ' + d.backup.ext);
  if (d.calendar) L.push('CALENDÁRIO: ' + d.calendar.n + ' evento(s) de spots nos próximos 7 dias' + d.calendar.list.map(e => '\n  - ' + e.when + ' ' + e.title).join(''));
  L.push('', 'Abra a plataforma para ver o detalhe.', 'Enif DOOH');
  return L.join('\n');
}
async function weeklyMailTick(send, force) {
  const ln = S.lisbonNow(TZ), run1 = getDoc('settings', 'weeklyrun');
  if (!force && (diaSemana(ln.date) !== 1 || ln.h < 8 || (run1 && run1.day === ln.date))) return { sent: 0 };
  const cfg = smtpCfg(); if (!cfg && !send) return { sent: 0 };
  const to = docs('users').filter(u => u.admin && u.active !== false && /@/.test(mailTo(u)) && wantsMail(u, 'weekly')).map(mailTo);
  putDoc('settings', 'weeklyrun', { day: ln.date });
  const go = send || ((addr, subject, text, html) => MAIL.send(cfg, { to: addr, subject, text, html }));
  let sent = 0; const wd = weeklyData(), text = weeklyText(wd), html = WEEKLY.renderHtml(wd), subject = WEEKLY.assunto(wd);
  for (const addr of to) { try { await go(addr, subject, text, html); sent++; } catch (e) { console.error('Resumo semanal não enviado:', e.message); } }
  return { sent };
}
/* vários avisos do mesmo tipo no mesmo minuto (ex.: 6 ecrãs sem ligação por um corte de luz) seguem numa só mensagem, não em 6 */
const GRP_T = { off: n => n + ' ecrãs sem ligação', disk: n => 'Disco quase cheio em ' + n + ' ecrãs', under: n => n + ' campanhas abaixo do contratado' };
const grpOf = id => { const m = /^(off|disk|under)-/.exec(String(id)); return m ? m[1] : null; };
function batchesOf(list) {                                    // [[a], [b, c, d], …]: os do mesmo tipo (2 ou mais) ficam juntos
  const by = {}, out = [], done = new Set();
  list.forEach(a => { const t = grpOf(a.id); if (t) (by[t] = by[t] || []).push(a); });
  list.forEach(a => { const t = grpOf(a.id); if (t && by[t].length > 1) { if (!done.has(t)) { done.add(t); out.push(by[t]); } } else out.push([a]); });
  return out;
}
const grpLines = b => b.map(a => '- ' + (a.screen ? a.screen + ': ' : '') + (a.detail || a.title || '')).join('\n');
async function alertMailTick(send) {
  const cfg = smtpCfg(); if (!cfg && !send) return { sent: 0 };
  const admins = docs('users').filter(u => u.admin && u.active !== false && /@/.test(mailTo(u)));
  if (!admins.length) return { sent: 0 };
  const go = send || ((addr, subject, text) => MAIL.send(cfg, { to: addr, subject, text }));
  const now = Date.now(), cur = importantAlerts(!!send), curIds = new Set(cur.map(a => a.id)); let sent = 0;
  const mail = async (kind, subject, text) => { const to = admins.filter(u => wantsMail(u, kind)).map(mailTo); for (const addr of to) { try { await go(addr, subject, text); } catch (e) { console.error('E-mail de alerta falhou:', e.message); return false; } } return true; };   // sem destinatários também conta como tratado
  for (const b of batchesOf(cur.filter(a => !q1('SELECT 1 FROM alert_mail WHERE id=?', a.id)))) {
    if (q1('SELECT COUNT(DISTINCT ts) n FROM alert_mail WHERE ts>?', now - 864e5).n >= MAIL_DAILY_MAX) break;
    const a = b[0], one = b.length === 1, t = grpOf(a.id), title = one ? a.title : GRP_T[t](b.length);
    const where = a.screen ? ' (ecrã ' + a.screen + ')' : '';
    const subject = '[Enif DOOH] ' + title + (one && a.screen ? ': ' + a.screen : ''), text = one ? a.title + where + '\n\n' + a.detail + '\n\nAbra a plataforma para ver e resolver.\n\nEnif DOOH' : title + '\n\n' + grpLines(b) + '\n\nAbra a plataforma para ver e resolver, ecrã a ecrã.\n\nEnif DOOH';
    if (await mail(mailKind(a), subject, text)) {
      b.forEach(x => run('INSERT INTO alert_mail(id,ts,title,screen) VALUES(?,?,?,?)', x.id, now, x.title, x.screen || null)); sent++; audit('sistema', 'E-mail de alerta enviado', title + (one && a.screen ? ' · ' + a.screen : ''));
    }
  }
  const gone = q('SELECT * FROM alert_mail WHERE closed=0').filter(r => !curIds.has(r.id)), notify = [];
  for (const r of gone) { const manual = !!q1('SELECT 1 FROM resolved WHERE id=?', r.id); if (!manual && !/^(backup|av)-/.test(r.id)) notify.push(r); else run('UPDATE alert_mail SET closed=1 WHERE id=?', r.id); }
  for (const b of batchesOf(notify)) {
    const r = b[0], one = b.length === 1, t = grpOf(r.id);
    const ok = await mail(/^under-/.test(r.id) ? 'under' : 'alert', '[Enif DOOH] Resolvido: ' + (one ? r.title + (r.screen ? ': ' + r.screen : '') : GRP_T[t](b.length)), one ? 'Este problema deixou de existir: ' + r.title + (r.screen ? ' (ecrã ' + r.screen + ')' : '') + '.\n\nEnif DOOH' : 'Estes problemas deixaram de existir: ' + GRP_T[t](b.length) + '.\n\n' + b.map(x => '- ' + (x.screen || x.title)).join('\n') + '\n\nEnif DOOH');
    if (ok) b.forEach(x => run('UPDATE alert_mail SET closed=1 WHERE id=?', x.id));
  }
  run('DELETE FROM alert_mail WHERE closed=1 AND ts<?', now - 90 * 864e5);
  return { sent };
}
/* ---------- avisos push (chegam ao computador mesmo com a página fechada e sem sessão iniciada) ----------
   Os mesmos avisos importantes dos e-mails vão, cifrados, ao navegador de cada administrador que ligou os avisos nas
   Preferências (um registo por computador, tabela push_subs). Quem tem a coluna «Computador» desligada nesse tipo não recebe.
   Chaves VAPID criadas na primeira vez e guardadas na base de dados (incluídas nas cópias de segurança). */
function vapidKeys() {
  let r = secret('settings', 'vapid');
  if (!r) { const k = WP.newVapid(); setSecret('settings', 'vapid', k.priv, k.pub); r = { a: k.priv, b: k.pub }; }
  return { priv: r.a, pub: r.b };
}
const pushSubject = () => { const a = docs('users').find(u => u.admin && u.active !== false && /@/.test(mailTo(u))); return a ? 'mailto:' + mailTo(a) : 'https://enifdooh.pt'; };
const wantsPush = (u, kind) => { const t = u.notif && u.notif.types && u.notif.types[kind]; return !t || t.app !== false; };
let pushLib = null;                                                                // só os testes trocam isto
async function pushToUser(user, payload) {
  let sent = 0;
  for (const sub of q('SELECT * FROM push_subs WHERE user=?', user.id)) {
    const r = await WP.send(sub, payload, vapidKeys(), pushSubject(), pushLib ? { lib: pushLib, allowAny: true } : {});
    if (r.ok) { sent++; run('UPDATE push_subs SET last=? WHERE id=?', Date.now(), sub.id); }
    else if (r.gone) run('DELETE FROM push_subs WHERE id=?', sub.id);               // o navegador já não quer avisos: esquece-o
    else console.error('Aviso push não enviado:', r.status || r.error);
  }
  return sent;
}
async function alertPushTick(send) {
  try {
    const go = send || pushToUser, now = Date.now(), cur = importantAlerts(!!send), curIds = new Set(cur.map(a => a.id));
    const admins = docs('users').filter(u => u.admin && u.active !== false), first = !getDoc('settings', 'pushinit');
    let sent = 0;
    const tell = async (kind, payload) => { for (const u of admins.filter(x => wantsPush(x, kind))) { try { sent += await go(u, payload); } catch (e) { console.error('Aviso push falhou:', e.message); } } };
    for (const b of batchesOf(cur.filter(a => !q1('SELECT 1 FROM alert_push WHERE id=?', a.id)))) {
      const a = b[0], one = b.length === 1, t = grpOf(a.id), title = one ? a.title : GRP_T[t](b.length);
      const cap = q1('SELECT COUNT(DISTINCT ts) n FROM alert_push WHERE ts>?', now - 864e5).n >= MAIL_DAILY_MAX;
      b.forEach(x => run('INSERT INTO alert_push(id,ts,title,screen) VALUES(?,?,?,?)', x.id, now, x.title, x.screen || null));
      if (first || cap) continue;                                                  // na primeira vez só regista o que já estava aberto (não avisa tudo de uma vez)
      await tell(mailKind(a), { title: title + (one && a.screen ? ' · ' + a.screen : ''), body: one ? String(a.detail || '').slice(0, 300) : b.map(x => x.screen || x.title).join(', ').slice(0, 300), tag: one ? 'al-' + a.id : 'al-grp-' + t, url: '/app/' });
    }
    const gone = q('SELECT * FROM alert_push WHERE closed=0').filter(r => !curIds.has(r.id)), notify = [];
    for (const r of gone) { const manual = !!q1('SELECT 1 FROM resolved WHERE id=?', r.id); if (!first && !manual && !/^(backup|av)-/.test(r.id)) notify.push(r); else run('UPDATE alert_push SET closed=1 WHERE id=?', r.id); }
    for (const b of batchesOf(notify)) {
      const r = b[0], one = b.length === 1, t = grpOf(r.id);
      await tell(/^under-/.test(r.id) ? 'under' : 'alert', { title: 'Resolvido: ' + (one ? r.title + (r.screen ? ' · ' + r.screen : '') : GRP_T[t](b.length)), body: one ? 'Este problema deixou de existir.' : 'Estes problemas deixaram de existir.', tag: one ? 'enif-ok-' + r.id : 'enif-ok-grp-' + t, url: '/app/' });
      b.forEach(x => run('UPDATE alert_push SET closed=1 WHERE id=?', x.id));
    }
    if (first) putDoc('settings', 'pushinit', { at: now });
    run('DELETE FROM alert_push WHERE closed=1 AND ts<?', now - 90 * 864e5);
    return { sent };
  } catch (e) { console.error('Avisos push:', e.message); return { sent: 0 }; }
}
function contentsView() {
  const cfg = cleanCfg(), camps = docs('campaigns'), today = S.lisbonNow(TZ).date;
  return docs('contents', true).map(f => { const e = contentExpiry(f, camps, today, cfg); return e ? Object.assign({}, f, { exp: e }) : f; });
}
function buildState(user) {
  const sv = screenViews(!!user.admin);                      // a chave do player só vai para o administrador
  const st = {
    idleMin: IDLE_MS / 60000, me: publicUser(user), now: S.lisbonNow(TZ), serverTime: Date.now(), tz: TZ,
    fichas: A.can(user, 'ecras.ver') ? fichasView() : {}, screens: sv.screens, alerts: sv.alerts, campaigns: docs('campaigns'), contents: contentsView(), bin: docs('bin').filter(f => !f.gone), clean: cleanCfg(), folders: docs('folders'),
    users: user.admin ? docs('users') : [], playerVersion: PLAYER_VERSION, smtpReady: smtpReady(), devices: (user.twoFA || user.mfa) ? trustList(user.id) : []
  };
  if (user.admin) {
    st.auditLog = q('SELECT ts,who,ip,what,detail FROM audit ORDER BY id DESC LIMIT 300').map(a => ({ t: a.ts, who: a.who, what: a.what, detail: a.detail }));
    st.backups = backupList(10); st.emailLog = emailList(); st.fat = fatState();
  }
  st.extBackup = extBackup();
  try { const d = fs.statfsSync(DATA); st.serverDisk = { free: Number(d.bavail) * Number(d.bsize), total: Number(d.blocks) * Number(d.bsize) }; } catch (e) { /* sem informação */ }
  try {
    if (fs.statSync(DATA).dev !== fs.statSync(BACKUPS).dev) { const b = fs.statfsSync(BACKUPS); st.backupDisk = { free: Number(b.bavail) * Number(b.bsize), total: Number(b.blocks) * Number(b.bsize) }; }
  } catch (e) { /* sem informação */ }
  return st;
}

/* ---------- playlist de um ecrã (player) ---------- */
/* Para cada hora de hoje e de amanhã: { seq:[entradas da volta, por ordem], spot5 } ou null (ecrã desligado).
   Entrada de campanha: { c, n, dur, items:[ficheiros, por ordem de alternância] }.
   Entrada de spot da Enif: { c:'__spot', spot:true, dur, files:[…] } (com 2 spots, alternam volta a volta).
   spot5: o spot que interrompe o loop a cada SPOT_GAP segundos quando o ecrã está cheio. */
function playlistFor(scr) {
  const camps = docs('campaigns'), ctx = sharedCtx();
  const now = S.lisbonNow(TZ), days = {}, used = {}, proof = proofView(proofRow(scr.id));
  if (proof) proof.files.forEach(f => { used[f] = 1; });
  const prep = getDoc('settings', 'prep-' + scr.id); if (prep && prep.until > Date.now()) prep.files.forEach(f => { used[f] = 1; });          // escolhidos na janela do comprovativo: já vêm para o PC
  [now.date, S.addDay(now.date, 1)].forEach(d => {
    days[d] = S.dayLoops(scr, camps, d, ctx, now.date);
    Object.values(days[d]).forEach(l => { if (l) l.seq.concat(l.spot5 ? [l.spot5] : []).forEach(e => (e.spot ? e.files : e.items).forEach(f => { used[f] = 1; })); });
  });
  const files = {};
  Object.keys(used).forEach(id => {
    const f = getDoc('contents', id), fl = q1('SELECT * FROM files WHERE id=?', id);
    if (f && fl) files[id] = { name: f.name, type: f.type, dur: f.secs || 10, size: fl.size, mime: fl.mime, res: f.res, spot: !!f.house };
  });
  const keep = e => { if (e.spot) e.files = e.files.filter(f => files[f]); else e.items = e.items.filter(f => files[f]); return e.spot ? e.files.length > 0 : e.items.length > 0; };
  Object.values(days).forEach(day => Object.keys(day).forEach(h => {      // retira ficheiros que já não existem
    const l = day[h]; if (!l) return;
    l.seq = l.seq.filter(keep);
    if (l.spot5 && !keep(l.spot5)) l.spot5 = null;
    if (!l.seq.length) l.spot5 = null;
  }));
  const lv = q1('SELECT reload FROM live WHERE screen=?', scr.id);
  return { playerVersion: PLAYER_VERSION, tz: TZ, generated: Date.now(), reload: lv ? lv.reload : 0, spotGap: S.SPOT_GAP,
    screen: { code: scr.id, venue: scr.venue, spot: scr.spot, res: scr.res, fit: scr.fit || 'caber', area: scr.area || 'inteiro', crop: scr.crop || null, align: scr.align || 'centro', bri: scr.bri || null, on: typeof scr.on === 'number' ? scr.on : 0, off: typeof scr.off === 'number' ? scr.off : 24 }, days, files, proof: proof ? { id: proof.t0, files: proof.files.filter(f => files[f]), until: proof.until, serverTime: proof.serverTime } : null };
}
function screenAuth(code, key) {
  const s = getDoc('screens', String(code || '')); if (!s) return null;
  const sc = secret('screens', s.id), a = Buffer.from(String(key || '')), b = Buffer.from(sc ? sc.a : '');
  return sc && a.length === b.length && crypto.timingSafeEqual(a, b) ? s : null;
}
const SNAP = new Map();   // «Ver agora»: a última imagem pedida a cada ecrã (só em memória; {req, at, state:'wait'|'ok'|'fail', jpg, why, name, black, w, h})
function playerApi(req, res, u, body) {
  const p = u.pathname;
  if (req.method === 'GET' && p === '/api/player/playlist') {
    const s = screenAuth(u.searchParams.get('code'), u.searchParams.get('key'));
    if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    return send(res, 200, playlistFor(s));
  }
  if (req.method === 'POST' && p === '/api/player/heartbeat') {
    const s = screenAuth(body.code, body.key); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    const now = Date.now(), w = Math.round(+body.w) || null, h = Math.round(+body.h) || null;
    const gb = v => (+v > 1e6 ? +v / 1073741824 : +v); let dk = body.disk && +body.disk.total > 0 ? { f: Math.round(gb(body.disk.free) * 10) / 10 || 0, t: Math.round(gb(body.disk.total) * 10) / 10 } : null; /* players antigos enviavam bytes */
    const prev = q1('SELECT boot,sys_ts,pc_ack FROM live WHERE screen=?', s.id), sysFresh = prev && prev.sys_ts && now - prev.sys_ts < 20 * 60000;   // com o disco real do Windows, o do browser fica de parte
    if (dk && sysFresh) dk = null;
    const boot = +body.boot > 1e12 && +body.boot <= now + 60000 ? Math.round(+body.boot) : null;
    if (boot && (!prev || prev.boot !== boot)) run('INSERT OR IGNORE INTO boots(screen,ts,kind,why) VALUES(?,?,?,?)', s.id, boot, 'player', ['pedido', 'atualização', 'preso', '3h', 'falhas'].includes(body.bootWhy) ? body.bootWhy : (prev && prev.pc_ack && boot > prev.pc_ack && boot - prev.pc_ack < 10 * 60000 ? 'plataforma' : ''));
    run(`INSERT INTO live(screen,first_seen,last_seen,now_c,now_f,ver,queue,w,h,disk_free,disk_total,boot,miss) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)
         ON CONFLICT(screen) DO UPDATE SET first_seen=COALESCE(first_seen,excluded.first_seen), last_seen=excluded.last_seen, now_c=excluded.now_c, now_f=excluded.now_f, ver=excluded.ver, queue=excluded.queue, w=excluded.w, h=excluded.h,
         disk_free=COALESCE(excluded.disk_free,disk_free), disk_total=COALESCE(excluded.disk_total,disk_total), boot=COALESCE(excluded.boot,boot), miss=excluded.miss`,
      s.id, now, now, body.c || null, body.f || null, String(body.ver || ''), +body.queue || 0, w, h, dk ? dk.f : null, dk ? dk.t : null, boot, Math.max(0, Math.min(999, Math.round(+body.miss) || 0)));
    if (+body.ack > 0) run('DELETE FROM cmds WHERE screen=? AND id<=?', s.id, +body.ack);
    run('INSERT OR IGNORE INTO beats(screen,minute) VALUES(?,?)', s.id, Math.floor(now / 60000));
    if (s.res === 'auto' && w && h && w >= 64 && h >= 64) putDoc('screens', s.id, Object.assign({}, s, { res: w + '×' + h }));
    run('DELETE FROM cmds WHERE screen=? AND kind=? AND ts<?', s.id, 'snap', now - 60000);   // um pedido de imagem que ficou para trás não vale a pena
    const lv2 = q1('SELECT reload FROM live WHERE screen=?', s.id);
    const pv = proofView(proofRow(s.id));
    return send(res, 200, { ok: true, serverTime: now, reload: lv2 ? lv2.reload : 0, proof: pv ? { id: pv.t0, files: pv.files, until: pv.until, serverTime: now } : null, cmds: q('SELECT id,kind,ts FROM cmds WHERE screen=? ORDER BY id', s.id) });
  }
  if (req.method === 'POST' && p === '/api/player/sysinfo') {              // enviado pelo Windows (tarefa do instalador): disco real e hora de arranque do PC
    const s = screenAuth(body.code, body.key); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    const now = Date.now(), f = +body.diskFreeGB, t = +body.diskTotalGB, boot = Math.round(+body.boot || 0);
    if (!(t > 0) || !(f >= 0) || f > t * 1.01) throw bad('Disco inválido.');
    run('UPDATE live SET disk_free=?, disk_total=?, sys_ts=? WHERE screen=?', Math.round(f * 10) / 10, Math.round(t * 10) / 10, now, s.id);   // só atualiza ecrãs que já deram sinal de vida
    if (boot > 1e12 && boot <= now + 60000) { const ak = q1('SELECT pc_ack FROM live WHERE screen=?', s.id); run('INSERT OR IGNORE INTO boots(screen,ts,kind,why) VALUES(?,?,?,?)', s.id, boot, 'pc', ak && ak.pc_ack && boot > ak.pc_ack && boot - ak.pc_ack < 10 * 60000 ? 'plataforma' : ''); }
    return send(res, 200, { ok: true });
  }
  if (req.method === 'POST' && p === '/api/player/snap') {                  // o player responde ao pedido «Ver agora» com uma imagem (JPEG em base64) ou com o motivo de não conseguir
    const s = screenAuth(body.code, body.key); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    const v = SNAP.get(s.id); run('DELETE FROM cmds WHERE screen=? AND kind=?', s.id, 'snap');
    if (!v || v.state !== 'wait' || String(body.req) !== String(v.req)) return send(res, 200, { ok: true, ignored: true });
    if (body.why) { v.state = 'fail'; v.why = String(body.why).slice(0, 140); return send(res, 200, { ok: true }); }
    const j = typeof body.jpg === 'string' ? body.jpg : '';
    if (!j || j.length > 700000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(j) || Buffer.from(j.slice(0, 8), 'base64')[0] !== 0xff) throw bad('Imagem inválida.');
    Object.assign(v, { state: 'ok', jpg: j, cid: String(body.c || '').slice(0, 60), name: String(body.name || '').slice(0, 120), black: !!body.black, w: Math.round(+body.w) || 0, h: Math.round(+body.h) || 0, ts: Date.now() });
    return send(res, 200, { ok: true });
  }
  if (req.method === 'POST' && p === '/api/player/pc-poll') {              // consulta rápida do PC Windows (a cada 3 s): há um pedido de reinício? (válido 2 min; só dá uma vez)
    const s = screenAuth(body.code, body.key); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    const now = Date.now(), lv = q1('SELECT pcreq FROM live WHERE screen=?', s.id);
    if (lv && lv.pcreq) {
      run('UPDATE live SET pcreq=NULL' + (now - lv.pcreq < 120000 ? ', pc_ack=?' : '') + ' WHERE screen=?', ...(now - lv.pcreq < 120000 ? [now, s.id] : [s.id]));
      if (now - lv.pcreq < 120000) return send(res, 200, { ok: true, restart: true });
    }
    return send(res, 200, { ok: true, restart: false });
  }
  if (req.method === 'POST' && p === '/api/player/plays') {
    const s = screenAuth(body.code, body.key); if (!s) throw new HttpError(401, 'Código ou chave inválidos');
    const got = []; let saved = 0;
    db.exec('BEGIN');
    try {
      (Array.isArray(body.plays) ? body.plays : []).slice(0, 2000).forEach(x => {
        if (!x || !x.pid) return;
        if (x.c === '__proof') { got.push(x.pid); return; }                          // comprovativo: confirma a receção mas não conta nos relatórios
        const ts = Math.min(+x.ts || Date.now(), Date.now() + 60000), ln = S.lisbonNow(TZ, new Date(ts));
        if (ts < Date.now() - (PLAYS_KEEP_DAYS - 1) * 864e5) { got.push(x.pid); return; }   // passagem mais antiga que o que se guarda: confirma-se e não se conta outra vez (o registo antigo já foi apagado, não daria para saber se é repetida)
        const r = run('INSERT OR IGNORE INTO plays(pid,screen,camp,file,ts,day,hour,dur,ok,why) VALUES(?,?,?,?,?,?,?,?,?,?)', String(x.pid).slice(0, 80), s.id, String(x.c || '').slice(0, 80), String(x.f || '').slice(0, 80), ts, ln.date, ln.h, +x.dur || 0, x.ok ? 1 : 0, x.ok ? null : String(x.why || '').slice(0, 140) || null);
        if (Number(r.changes)) run('INSERT INTO plays_agg(screen,camp,file,day,hour,n,bad,sec) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(day,screen,camp,file,hour) DO UPDATE SET n=n+excluded.n, bad=bad+excluded.bad, sec=sec+excluded.sec', s.id, String(x.c || '').slice(0, 80), String(x.f || '').slice(0, 80), ln.date, ln.h, x.ok ? 1 : 0, x.ok ? 0 : 1, x.ok ? (+x.dur || 0) : 0);
        saved += Number(r.changes); got.push(x.pid);
      });
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
    return send(res, 200, { ok: true, saved, received: got });
  }
  throw new HttpError(404, 'Não encontrado');
}

/* ---------- ficheiros ---------- */
function media(req, res, u, id) {
  const screen = screenAuth(u.searchParams.get('code'), u.searchParams.get('key'));
  if (!screen) needUser(req, u);
  const f = q1('SELECT * FROM files WHERE id=?', id), file = path.join(MEDIA, path.basename(id));
  if (!f || !fs.existsSync(file)) throw new HttpError(404, 'Ficheiro não existe');
  const size = fs.statSync(file).size, r = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
  const h = { 'Content-Type': f.mime || 'application/octet-stream', 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff' };
  if (/html/.test(f.mime)) h['Content-Security-Policy'] = 'sandbox allow-scripts';
  if (r && (r[1] || r[2])) {
    const a = r[1] ? +r[1] : size - +r[2];
    let b = r[1] && r[2] ? +r[2] : size - 1;
    if (a > b || a >= size) { res.writeHead(416, { 'Content-Range': 'bytes */' + size }); return res.end(); }
    b = Math.min(b, size - 1);
    res.writeHead(206, Object.assign(h, { 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }));
    return fs.createReadStream(file, { start: a, end: b }).pipe(res);
  }
  res.writeHead(200, Object.assign(h, { 'Content-Length': size }));
  fs.createReadStream(file).pipe(res);
}
const sizeTxt = n => n > 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + '\u00A0MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
async function upload(req, res, u) {
  const user = needUser(req, u); need(user, 'conteudos.gerir');
  const name = path.basename(String(u.searchParams.get('name') || 'ficheiro')).replace(/[\u0000-\u001f]/g, '').slice(0, 160) || 'ficheiro';
  let mime = String(u.searchParams.get('mime') || '').toLowerCase();
  const html = /\.html?$/i.test(name);
  const type = html ? 'HTML5' : /^video\//.test(mime) ? 'Vídeo' : /^image\//.test(mime) ? 'Imagem' : null;
  if (!type) throw bad('Tipo de ficheiro não suportado. Use imagens, vídeos ou HTML5.');
  if (html) mime = 'text/html; charset=utf-8';
  if (!/^[\w.+-]+\/[\w.+-]+(;.*)?$/.test(mime)) throw bad('Tipo de ficheiro inválido.');
  const wantHouse = u.searchParams.get('house') === '1';
  if (wantHouse && !user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
  const screenIds = String(u.searchParams.get('screens') || '').split(',').map(x => x.trim()).filter(Boolean);
  if (!screenIds.length) throw bad('Escolha pelo menos um ecrã.');
  const declared = +req.headers['content-length'] || 0;
  if (declared > MAX_UPLOAD) throw new HttpError(413, 'O ficheiro é demasiado grande (máximo ' + Math.round(MAX_UPLOAD / 1048576) + '\u00A0MB).');
  const folder = u.searchParams.get('folder') || null;
  if (folder && !getDoc('folders', folder)) throw bad('Pasta inexistente.');
  const id = 'F' + uid(5), file = path.join(MEDIA, id);
  let n = 0;
  await new Promise((ok, ko) => {
    const w = fs.createWriteStream(file);
    req.on('data', c => { n += c.length; if (n > MAX_UPLOAD) { ko(new HttpError(413, 'O ficheiro é demasiado grande.')); req.destroy(); w.destroy(); } });
    req.pipe(w); w.on('finish', ok); w.on('error', ko); req.on('error', ko); req.on('aborted', () => ko(bad('Envio interrompido.')));
  }).catch(e => { try { fs.unlinkSync(file); } catch (x) { /* sem ação */ } throw e; });
  const drop = () => { try { fs.unlinkSync(file); } catch (x) { /* sem ação */ } };
  if (!n) { drop(); throw bad('Ficheiro vazio.'); }
  // o servidor lê a resolução e a duração do próprio ficheiro; só se não conseguir usa o que o browser disse
  const got = await M.probe(file, type);
  const hint = /^\d{2,5}×\d{2,5}$/.test(u.searchParams.get('res') || '') ? u.searchParams.get('res') : '';
  const resTxt = html ? 'Responsivo' : (got.res || hint || 'Por detetar');
  const secs0 = got.secs || Math.round((+u.searchParams.get('secs') || 0) * 10) / 10;
  const dur = type === 'Imagem' ? 10 : (secs0 > 0 ? secs0 : 10);
  const q = got.q || null, qIgn = u.searchParams.get('qign') === '1';
  const doc = { id, name, type, res: resTxt, dur: type === 'Imagem' ? '' : Math.round(dur) + ' s', secs: dur, size: sizeTxt(n), bytes: n, folder, ready: true, house: wantHouse, up: Date.now() };
  if (q) doc.q = q; if (qIgn) doc.qIgn = true;
  try { doc.screens = checkContentScreens(doc, screenIds); } catch (e) { drop(); throw e; }
  db.exec('BEGIN');
  try { run('INSERT INTO files(id,mime,size) VALUES(?,?,?)', id, mime, n); putDoc('contents', id, doc); db.exec('COMMIT'); } catch (e) { db.exec('ROLLBACK'); drop(); throw e; }
  audit(user, 'Carregou conteúdos', name + (wantHouse ? ' (spot da Enif)' : ''));
  send(res, 200, doc);
}

/* ---------- ficha técnica do ecrã: PDF carregado por um administrador, descarregável por quem vê os ecrãs ---------- */
const FICHA_MAX = 10 * 1048576;
function fichaDrop(id) {
  const f = getDoc('fichas', id); if (!f) return;
  delDoc('fichas', id); try { fs.unlinkSync(path.join(MEDIA, path.basename(f.file))); } catch (e) { /* sem ação */ }
}
const fichasView = () => { const o = {}; docs('fichas').forEach(f => { o[f.id] = { name: f.name, size: f.size, up: f.up }; }); return o; };
async function fichaPut(req, res, u, id) {
  const user = needUser(req, u);
  if (!user.admin) throw new HttpError(403, 'Só um administrador pode alterar a ficha técnica.');
  if (!getDoc('screens', id)) throw new HttpError(404, 'Ecrã não existe');
  const name = path.basename(String(u.searchParams.get('name') || 'ficha-tecnica.pdf')).replace(/[\u0000-\u001f"\\]/g, '').slice(0, 160) || 'ficha-tecnica.pdf';
  if (!/\.pdf$/i.test(name)) throw bad('O ficheiro tem de ser um PDF.');
  if ((+req.headers['content-length'] || 0) > FICHA_MAX) throw new HttpError(413, 'O PDF é demasiado grande (máximo 10 MB).');
  const chunks = []; let n = 0;
  await new Promise((ok, ko) => {
    req.on('data', c => { n += c.length; if (n > FICHA_MAX) { ko(new HttpError(413, 'O PDF é demasiado grande (máximo 10 MB).')); req.destroy(); } else chunks.push(c); });
    req.on('end', ok); req.on('error', ko); req.on('aborted', () => ko(bad('Envio interrompido.')));
  });
  const buf = Buffer.concat(chunks);
  if (!buf.length) throw bad('Ficheiro vazio.');
  if (buf.subarray(0, 5).toString('latin1') !== '%PDF-') throw bad('O ficheiro não é um PDF válido.');
  const also = String(u.searchParams.get('also') || '').split(',').map(x => x.trim()).filter(x => x && x !== id && getDoc('screens', x)).slice(0, 200);
  const ids = [id].concat(also), made = [], old = [];
  try {
    ids.forEach(k => {
      const fid = 'D' + uid(6); fs.writeFileSync(path.join(MEDIA, fid), buf); made.push(fid);
      const prev = getDoc('fichas', k); if (prev) old.push(prev.file);
      putDoc('fichas', k, { id: k, file: fid, name, size: buf.length, up: Date.now(), by: user.name });
    });
  } catch (e) { made.forEach(f => { try { fs.unlinkSync(path.join(MEDIA, f)); } catch (x) { /* sem ação */ } }); throw e; }
  old.forEach(f => { try { fs.unlinkSync(path.join(MEDIA, path.basename(f))); } catch (e) { /* sem ação */ } });
  audit(user, ids.length > 1 ? 'Adicionou a ficha técnica a ' + ids.length + ' ecrãs' : 'Adicionou a ficha técnica', id + ' · ' + name);
  send(res, 200, { fichas: fichasView() });
}

/* ---------- relatórios ---------- */
function playsApi(res, u, user) {
  need(user, 'relatorios.ver');
  const from = u.searchParams.get('from'), to = u.searchParams.get('to');
  if (!isDate(from) || !isDate(to) || to < from) throw bad('Período inválido.');
  const args = [from, to]; let where = 'day>=? AND day<=?';
  const camp = u.searchParams.get('camp'); if (camp) { where += ' AND camp=?'; args.push(camp); }
  const cms = (u.searchParams.get('camps') || '').split(',').filter(Boolean).slice(0, 500);   // várias campanhas de uma vez (resumo anual por cliente)
  if (cms.length) { where += ` AND camp IN (${cms.map(() => '?').join(',')})`; args.push(...cms); }
  const scr = (u.searchParams.get('screens') || '').split(',').filter(Boolean).slice(0, 500);
  if (scr.length) { where += ` AND screen IN (${scr.map(() => '?').join(',')})`; args.push(...scr); }
  const rows = q(`SELECT screen s, camp c, file f, day d, hour h, SUM(n) n, SUM(bad) bad, ROUND(SUM(sec)) sec FROM plays_agg WHERE ${where} GROUP BY screen,camp,file,day,hour`, ...args);
  send(res, 200, { rows, now: S.lisbonNow(TZ) });
}


/* ---------- administrador inicial (vem de ficheiro ou variáveis; nunca da internet) ---------- */
function adminFromConfig() {
  let c = {};
  const file = process.env.CONFIG_FILE || path.join(__dirname, 'enif-config.json');
  try { if (fs.existsSync(file)) c = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { console.error('Não consegui ler ' + file + ': ' + e.message); }
  const name = String(process.env.ADMIN_NAME || c.nome || '').trim(), email = String(process.env.ADMIN_EMAIL || c.email || '').trim().toLowerCase(), pass = String(process.env.ADMIN_PASS || c.palavraPasse || '');
  return name && validEmail(email) && pass.length >= 6 ? { name, email, pass, file } : null;
}
function seedAdmin(reset) {
  const a = adminFromConfig();
  if (userCount() > 0 && !reset) return 'existe';
  if (!a) return userCount() > 0 ? 'sem-config' : 'falta';
  const old = docs('users').find(u => u.email === a.email), id = old ? old.id : 'u' + uid(4), h = A.hashPassword(a.pass);
  db.exec('BEGIN');
  try {
    putDoc('users', id, Object.assign({}, old || {}, { id, name: old ? old.name : a.name, email: a.email, admin: true, perms: A.PERMS.slice(), until: null, active: true }, reset ? { twoFA: false } : {}));
    setSecret('users', id, h.salt, h.hash); run('DELETE FROM sessions WHERE user=?', id); db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return old ? 'reposto' : 'criado';
}
const SEED = seedAdmin(process.argv.includes('--reset-admin'));
/* e-mail de recuperação do administrador: vem do ficheiro de configuração, se ainda não houver um guardado */
(function () {
  const rec = String(readConfig().emailRecuperacao || '').trim().toLowerCase(); if (!validEmail(rec)) return;
  docs('users').filter(x => x.admin && !x.recovery).forEach(x => putDoc('users', x.id, Object.assign({}, x, { recovery: rec })));
})();

/* ---------- tabelas de segurança e de envios ---------- */
db.exec(`
CREATE TABLE IF NOT EXISTS chal(id TEXT PRIMARY KEY, kind TEXT NOT NULL, user TEXT, salt TEXT, hash TEXT, exp INTEGER NOT NULL, tries INTEGER DEFAULT 0, data TEXT);
CREATE TABLE IF NOT EXISTS emails(id TEXT PRIMARY KEY, ts INTEGER NOT NULL, kind TEXT NOT NULL, camp TEXT, camp_name TEXT, to_addr TEXT NOT NULL, subject TEXT NOT NULL, msg_id TEXT, file TEXT, bytes INTEGER, sha TEXT);
CREATE TRIGGER IF NOT EXISTS emails_no_update BEFORE UPDATE ON emails BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
CREATE TRIGGER IF NOT EXISTS emails_no_delete BEFORE DELETE ON emails BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
CREATE TABLE IF NOT EXISTS email_events(id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, ts INTEGER NOT NULL, st TEXT NOT NULL, txt TEXT);
CREATE TRIGGER IF NOT EXISTS email_events_no_update BEFORE UPDATE ON email_events BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
CREATE TRIGGER IF NOT EXISTS email_events_no_delete BEFORE DELETE ON email_events BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
CREATE TABLE IF NOT EXISTS fat_log(id TEXT PRIMARY KEY, ts INTEGER NOT NULL, k INTEGER NOT NULL, auto INTEGER NOT NULL, part INTEGER NOT NULL DEFAULT 0, to_addr TEXT, cc TEXT, st TEXT NOT NULL, txt TEXT, msg_id TEXT, file TEXT, bytes INTEGER, sha TEXT, snap TEXT);
CREATE TRIGGER IF NOT EXISTS fat_log_no_update BEFORE UPDATE ON fat_log BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
CREATE TRIGGER IF NOT EXISTS fat_log_no_delete BEFORE DELETE ON fat_log BEGIN SELECT RAISE(ABORT, 'O registo de envios só se acrescenta'); END;
`);
const BACKUPS = path.join(DATA, 'backups'), REPORTS = path.join(DATA, 'reports');
fs.mkdirSync(BACKUPS, { recursive: true }); fs.mkdirSync(REPORTS, { recursive: true });
const END_WARN = 7;                      // dias antes do fim em que se avisa o comercial

/* ---------- configuração do e-mail (ficheiro enif-config.json ou variáveis; nunca vai para o GitHub) ---------- */
function readConfig() {
  const file = process.env.CONFIG_FILE || path.join(__dirname, 'enif-config.json');
  try { if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { /* já avisado no arranque */ }
  return {};
}
function smtpCfg() {
  const c = readConfig().smtp || {}, e = process.env;
  const host = String(e.SMTP_HOST || c.servidor || '').trim(); if (!host) return null;
  const port = +(e.SMTP_PORT || c.porta) || 587, secure = !isNil(e.SMTP_SECURE) ? e.SMTP_SECURE === '1' : (!isNil(c.seguro) ? !!c.seguro : port === 465);
  const user = String(e.SMTP_USER || c.utilizador || ''), pass = String(e.SMTP_PASS || c.palavraPasse || ''), from = String(e.SMTP_FROM || c.de || user || '').trim();
  if (!from || !/@/.test(from)) return null;
  return { host, port, secure, user, pass, from, allowPlain: e.SMTP_PLAIN === '1' || c.semCifra === true, rejectUnauthorized: e.SMTP_INSECURE !== '1' };
}
const smtpReady = () => !!smtpCfg();

/* ---------- desafios (códigos de 6 dígitos): entrada em dois passos, recuperação, mudança do e-mail de recuperação ---------- */
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
function newChallenge(kind, userId, ttlMs, data) {
  const id = uid(16), code = String(crypto.randomInt(0, 1e6)).padStart(6, '0'), salt = uid(8);
  run('DELETE FROM chal WHERE exp<?', Date.now());
  if (userId) run('DELETE FROM chal WHERE user=? AND kind=?', userId, kind);
  run('INSERT INTO chal(id,kind,user,salt,hash,exp,tries,data) VALUES(?,?,?,?,?,?,0,?)', id, kind, userId || null, salt, sha(salt + code), Date.now() + ttlMs, data ? JSON.stringify(data) : null);
  return { id, code };
}
/* confere o código; 5 erros ou expirado = desafio apagado. Não apaga quando certo (quem chama apaga depois de agir). */
function checkChallenge(id, kind, code) {
  const c = q1('SELECT * FROM chal WHERE id=? AND kind=?', String(id || ''), kind);
  if (!c) throw new HttpError(400, 'Código incorreto ou expirado. Peça um novo.');
  if (c.exp < Date.now()) { run('DELETE FROM chal WHERE id=?', c.id); throw new HttpError(400, 'O código expirou. Peça um novo.'); }
  const a = Buffer.from(sha(c.salt + String(code || '').trim())), b = Buffer.from(c.hash);
  if (!(a.length === b.length && crypto.timingSafeEqual(a, b))) {
    run('UPDATE chal SET tries=tries+1 WHERE id=?', c.id);
    if (c.tries + 1 >= 5) { run('DELETE FROM chal WHERE id=?', c.id); audit(null, 'Código falhado 5 vezes', kind + ' · ' + (c.user || '')); throw new HttpError(400, 'Demasiadas tentativas. Peça um novo código.'); }
    throw new HttpError(400, 'Código incorreto.');
  }
  return Object.assign({}, c, { data: c.data ? JSON.parse(c.data) : null });
}
async function mailCode(to, subject, text) {
  const cfg = smtpCfg(); if (!cfg) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor.');
  try { await MAIL.send(cfg, { to, subject, text }); } catch (e) { console.error('E-mail de código falhou:', e.message); throw new HttpError(503, 'Não foi possível enviar o e-mail com o código. Tente de novo daqui a pouco.'); }
}
const codeText = (code, why, min) => 'Olá,\n\n' + why + '\n\nCódigo: ' + code + '\n\nÉ válido durante ' + min + ' minutos. Se não foi você, ignore esta mensagem e não partilhe o código com ninguém.\n\nEnif DOOH';
const ipOf = req => String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
const minPass = p => { if (String(p || '').length < 10) throw bad('A palavra-passe precisa de pelo menos 10 caracteres.'); return String(p); };
function setPassword(userId, pass) {
  const h = A.hashPassword(pass); setSecret('users', userId, h.salt, h.hash); run('DELETE FROM sessions WHERE user=?', userId); run('DELETE FROM trusted WHERE user=?', userId);
}

/* ---------- registo de envios ao comercial (imutável; só se acrescentam passos) ---------- */
function emailEvent(id, st, txt) { run('INSERT INTO email_events(email,ts,st,txt) VALUES(?,?,?,?)', id, Date.now(), st, String(txt || '').slice(0, 500)); }
function emailList() {
  const evs = q('SELECT email,ts,st,txt FROM email_events ORDER BY id'), by = {};
  evs.forEach(e => { (by[e.email] = by[e.email] || []).push({ st: e.st, t: e.ts, txt: e.txt }); });
  return q('SELECT * FROM emails ORDER BY ts DESC LIMIT 500').map(e => ({ id: e.id, kind: e.kind, camp: e.camp, campName: e.camp_name, to: e.to_addr, subject: e.subject, msgId: e.msg_id, file: e.file || '', kb: e.bytes ? Math.max(1, Math.round(e.bytes / 1024)) : 0, sha: e.sha || '', events: by[e.id] || [] }));
}
const slug = n => String(n).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const dPt = d => d.slice(8, 10) + '/' + d.slice(5, 7) + '/' + d.slice(0, 4);
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00Z') - new Date(b + 'T00:00:00Z')) / 864e5);

async function finalReportPdf(c) {
  const stMap = {}; screenViews().screens.forEach(v => { stMap[v.id] = v.status; });          // estado de cada ecrã, como na plataforma
  const scrs = docs('screens').filter(s => c.venues.indexOf(s.venue) > -1).map(s => Object.assign({}, s, { status: stMap[s.id] }));
  const rows = scrs.length ? q(`SELECT screen s, camp c, file f, day d, hour h, SUM(n) n, SUM(bad) bad, ROUND(SUM(sec)) sec FROM plays_agg WHERE day>=? AND day<=? AND screen IN (${scrs.map(() => '?').join(',')}) GROUP BY screen,camp,file,day,hour`, c.start, c.end, ...scrs.map(s => s.id)) : [];
  const files = {}, tmp = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'enif-pdf-'));
  try {
    const ids = [...new Set(rows.filter(r => r.c === c.id).map(r => r.f))];
    for (const id of ids) {
      const f = contentAny(id); if (!f || f.gone) continue;
      const out = path.join(tmp, id + '.jpg'); let jpg = null;
      let st = false;
      try { st = await M.jpegStill(path.join(MEDIA, path.basename(id)), f.type, out, 5); if (st) jpg = fs.readFileSync(out); } catch (e) { /* sem ação */ }
      files[id] = { name: f.name, type: f.type, res: f.res, dur: f.dur, secs: f.secs, jpg, last: st === 'last' };
    }
    return REPORT.buildReport(c, rows, scrs, files, Date.now());
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
/* envia (ou tenta) uma mensagem ao comercial e regista cada passo. Devolve o id do registo. */
async function sendToSales(c, kind, to) {
  const cfg = smtpCfg(); if (!cfg) return null;
  const av = kind === 'aviso', n = dayDiff(c.end, todayStr());
  const subject = av ? 'A campanha «' + c.name + '» termina ' + (n <= 0 ? 'hoje' : n === 1 ? 'amanhã' : 'a ' + dPt(c.end)) : 'Relatório final da campanha «' + c.name + '»';
  const text = av
    ? 'Olá,\n\nA campanha «' + c.name + '» (' + c.client + ') termina ' + (n <= 0 ? 'hoje' : 'a ' + dPt(c.end)) + '. Se o cliente quiser renovar ou continuar, esta é a altura de falar com ele.\n\nO relatório final com as imagens da campanha segue na manhã a seguir ao fim.\n\nEnif DOOH - Visibilidade com Inteligência'
    : 'Olá,\n\nSegue em anexo o relatório final da campanha «' + c.name + '» (' + c.client + '), de ' + dPt(c.start) + ' a ' + dPt(c.end) + ', com as passagens, as visualizações estimadas e as imagens dos conteúdos.\n\nEnif DOOH - Visibilidade com Inteligência';
  let att = null, file = '', digest = '';
  const id = 'E' + Date.now().toString(36) + uid(3), msgId = '<' + uid(16) + '@' + (cfg.from.split('@')[1] || 'enif.pt').replace(/[>\s]/g, '') + '>';
  if (!av) {
    try { att = await finalReportPdf(c); } catch (e) { console.error('PDF falhou:', e); }
    if (!att) { run('INSERT INTO emails(id,ts,kind,camp,camp_name,to_addr,subject,msg_id,file,bytes,sha) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, Date.now(), kind, c.id, c.name, to, subject, msgId, '', 0, ''); emailEvent(id, 'Falhou', 'Não foi possível gerar o PDF do relatório.'); return id; }
    file = 'relatorio-final-' + slug(c.name) + '.pdf'; digest = sha(att);
    fs.writeFileSync(path.join(REPORTS, id + '.pdf'), att);
  }
  run('INSERT INTO emails(id,ts,kind,camp,camp_name,to_addr,subject,msg_id,file,bytes,sha) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, Date.now(), kind, c.id, c.name, to, subject, msgId, file, att ? att.length : 0, digest);
  emailEvent(id, 'Agendado', av ? 'Aviso enviado automaticamente a ' + Math.max(0, n) + (n === 1 ? ' dia' : ' dias') + ' do fim da campanha' : 'Envio iniciado automaticamente no fim da campanha');
  try {
    const r = await MAIL.send(cfg, { to, subject, text, messageId: msgId, attachments: att ? [{ name: file, type: 'application/pdf', data: att }] : [] });
    emailEvent(id, 'Enviado', 'Aceite pelo servidor de e-mail: ' + r.response);
    audit('sistema', av ? 'Aviso de fim de campanha enviado ao comercial' : 'Relatório final enviado ao comercial', c.name + ' → ' + to);
  } catch (e) {
    emailEvent(id, 'Falhou', (e.smtp || e.message || 'Erro').toString().split('\n').pop());
    audit('sistema', av ? 'Aviso de fim de campanha falhou' : 'Relatório final falhou', c.name + ' → ' + to + ' · ' + e.message);
  }
  return id;
}

/* ---------- faturação: no dia 1 às 9:00 segue para a contabilidade o PDF do mês que acabou ---------- */
const FAT_RE = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]{2,}$/;
const fatCfg = () => { const d = getDoc('settings', 'fatmail') || {}; return { to: Array.isArray(d.to) ? d.to : [], cc: Array.isArray(d.cc) ? d.cc : [] }; };
const fatOf = () => { const d = getDoc('settings', 'fatof') || {}; return Array.isArray(d.list) ? d.list : []; };   // clientes que o administrador pôs em «Ofertas»
const fatData = (k, today) => FAT.data(k, docs('campaigns'), docs('screens'), k === FAT.kOf(today) ? today : null, fatOf(), docs('contents'));   // o mês em curso só vai até hoje   // o mês em curso só vai até hoje
const fatAllowed = (k, today) => Number.isInteger(k) && FAT.months(today).indexOf(k) > -1;
function fatList(v) {                                                          // «a@x.pt, b@y.pt; c@z.pt» ou lista → endereços limpos, sem repetidos
  const L = (Array.isArray(v) ? v : String(v || '').split(/[,;\s]+/)).map(x => String(x).trim().toLowerCase()).filter(Boolean);
  const out = [...new Set(L)]; const mau = out.find(x => !FAT_RE.test(x)); if (mau) throw bad('E-mail inválido: ' + mau);
  if (out.length > 10) throw bad('No máximo 10 e-mails em cada campo.'); return out;
}
async function fatSend(k, auto, user, ln) {
  const today = ln ? ln.date : todayStr(), cfg = fatCfg(), smtp = smtpCfg(), D = fatData(k, today);
  if (!D.n) throw bad('Sem campanhas neste mês: não há nada a enviar.');
  if (!cfg.to.length) throw bad('Indique primeiro os e-mails da contabilidade.');
  if (!smtp) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor.');
  const att = FAT.pdf(D, ln || S.lisbonNow(TZ)), file = FAT.fileName(D), id = 'F' + Date.now().toString(36) + uid(3), msgId = '<' + uid(16) + '@' + (smtp.from.split('@')[1] || 'enif.pt').replace(/[>\s]/g, '') + '>';
  let st = 'Enviado', txt = '';
  try { const r = await MAIL.send(smtp, { to: cfg.to, cc: cfg.cc, subject: FAT.mailSubject(D), text: FAT.mailText(D), messageId: msgId, attachments: [{ name: file, type: 'application/pdf', data: att }] }); txt = 'Aceite pelo servidor de e-mail: ' + r.response; }
  catch (e) { st = 'Falhou'; txt = String((e.smtp || e.message || 'Erro')).split('\n').pop().slice(0, 300); }
  run('INSERT INTO fat_log(id,ts,k,auto,part,to_addr,cc,st,txt,msg_id,file,bytes,sha,snap) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)', id, Date.now(), k, auto ? 1 : 0, D.partial ? 1 : 0, cfg.to.join(', '), cfg.cc.join(', '), st, txt, msgId, file, att.length, sha(att), JSON.stringify(D));
  audit(user || 'sistema', st === 'Enviado' ? 'Faturação enviada' : 'Faturação falhou', FAT.monthName(k) + ' → ' + cfg.to.join(', ') + (cfg.cc.length ? ' (Cc: ' + cfg.cc.join(', ') + ')' : '') + (st === 'Falhou' ? ' · ' + txt : ''));
  return { id, st, txt };
}
/* o que a contabilidade deveria ter recebido e não recebeu (o aviso na IA): só do mês que acabou, e só depois da hora do envio */
function fatPending(ln) {
  const today = (ln || S.lisbonNow(TZ)).date, ini = getDoc('settings', 'fatinit'), k = FAT.kOf(today) - 1;
  if (!ini || FAT.firstDay(FAT.kOf(today)) < ini.day) return null;
  if ((ln || S.lisbonNow(TZ)).h < 9 && today.slice(8, 10) === '01') return null;
  if (q1("SELECT 1 x FROM fat_log WHERE k=? AND st='Enviado' AND part=0", k)) return null;
  if (!fatData(k, today).n) return null;
  const fails = q('SELECT ts,txt FROM fat_log WHERE k=? AND auto=1 AND st=? ORDER BY ts DESC', k, 'Falhou');
  if (!fatCfg().to.length) return { k, why: 'Faltam os e-mails da contabilidade. Indique-os em «Alterar e-mails».' };
  if (!smtpReady()) return { k, why: 'O envio de e-mail ainda não está configurado no servidor.' };
  if (fails.length >= 3) return { k, why: 'O servidor tentou 3 vezes e não conseguiu: ' + (fails[0].txt || 'erro desconhecido') };
  return null;
}
function fatOfPrune(today) {                                                       // sai da lista de ofertas o cliente cujas campanhas já acabaram (há mais de 4 meses: os meses ainda visíveis mantêm-se certos)
  const L = fatOf(); if (!L.length) return;
  const cut = FAT.firstDay(FAT.kOf(today) - 3), cs = docs('campaigns');
  const keep = L.filter(n => cs.some(c => FAT.anKey(c.client) === FAT.anKey(n) && (c.noEnd || c.end >= cut)));
  if (keep.length !== L.length) { putDoc('settings', 'fatof', { list: keep }); audit('sistema', 'Ofertas da faturação', 'Saíram da lista os clientes sem campanhas: ' + L.filter(n => keep.indexOf(n) < 0).join(', ')); }
}
async function fatTick(ln0) {
  const ln = ln0 || S.lisbonNow(TZ), today = ln.date;
  let ini = getDoc('settings', 'fatinit'); if (!ini) { ini = { day: today }; putDoc('settings', 'fatinit', ini); }
  fatOfPrune(today);
  if (ln.h < 9) return;
  const k = FAT.kOf(today) - 1;
  if (FAT.firstDay(FAT.kOf(today)) < ini.day) return;                                // só se envia sozinho a partir do 1.º dia depois de a funcionalidade estar ligada
  if (q1("SELECT 1 x FROM fat_log WHERE k=? AND st='Enviado' AND part=0", k)) return;
  const fails = q('SELECT ts FROM fat_log WHERE k=? AND auto=1 AND st=? ORDER BY ts DESC', k, 'Falhou');
  if (fails.length >= 3 || (fails[0] && Date.now() - fails[0].ts < 3600e3)) return;   // 3 tentativas, uma por hora
  if (!fatData(k, today).n || !fatCfg().to.length || !smtpReady()) return;
  try { await fatSend(k, true, null, ln); } catch (e) { console.error('Faturação não enviada:', e.message); }
}
function fatState() {
  const cfg = fatCfg(), log = q('SELECT * FROM fat_log ORDER BY ts DESC LIMIT 200').map(e => ({ id: e.id, t: e.ts, k: e.k, auto: !!e.auto, part: !!e.part, to: e.to_addr ? e.to_addr.split(', ') : [], cc: e.cc ? e.cc.split(', ') : [], st: e.st, txt: e.txt || '', kb: e.bytes ? Math.max(1, Math.round(e.bytes / 1024)) : 0, D: JSON.parse(e.snap) }));
  return { to: cfg.to, cc: cfg.cc, of: fatOf(), log, pend: fatPending(), months: FAT.months(todayStr()) };
}

/* ---------- cópias de segurança (base de dados + ficheiros) ---------- */
const BK_RE = /^enif-\d{8}-\d{6}-(auto|manual)\.db(\.gz)?$/;
/* Registos de passagens em bruto (tabela plays): os Relatórios usam os totais por hora (plays_agg), que ficam para sempre;
   o registo em bruto só serve para falhas e avisos recentes (até 14 dias), por isso guarda-se 30 dias. Sem isto a base de dados e as cópias crescem sem parar. */
const PLAYS_KEEP_DAYS = 30;
async function playsPrune(now) {
  const lim = (now || Date.now()) - PLAYS_KEEP_DAYS * 864e5; let n = 0;
  for (;;) {                                                                      // aos poucos, para não bloquear o servidor
    const r = run('DELETE FROM plays WHERE pid IN (SELECT pid FROM plays WHERE ts<? LIMIT 20000)', lim);
    n += Number(r.changes); if (Number(r.changes) < 20000) break;
    await new Promise(ok => setImmediate(ok));
  }
  if (n) audit('sistema', 'Registos de passagens antigos apagados', n + ' com mais de ' + PLAYS_KEEP_DAYS + ' dias (os totais dos Relatórios ficam)');
  return n;
}
const BK_DAILY_DAYS = 14, BK_WEEKLY_DAYS = 84;   // cópias: todas as dos últimos 14 dias; depois uma por semana até às 12 semanas
const stampOf = d => d.toISOString().replace(/[-:]/g, '').replace('T', '-').slice(0, 15);
function backupList(limit) {
  return fs.readdirSync(BACKUPS).filter(n => BK_RE.test(n)).map(n => { const st = fs.statSync(path.join(BACKUPS, n)); return { name: n, t: st.mtimeMs, mb: Math.max(0.1, Math.round(st.size / 104857.6) / 10), auto: /-auto\.db(\.gz)?$/.test(n), gz: /\.gz$/.test(n), ok: true }; })
    .sort((a, b) => b.t - a.t).slice(0, limit || 10);
}
function backupNow(auto) {
  const name = 'enif-' + stampOf(new Date()) + (auto ? '-auto' : '-manual') + '.db', file = path.join(BACKUPS, name);
  db.exec('PRAGMA wal_checkpoint(PASSIVE)');
  db.prepare('VACUUM INTO ?').run(file);
  const md = path.join(BACKUPS, 'media'); fs.mkdirSync(md, { recursive: true });
  let copied = 0;
  const copyDir = (from, to) => { fs.mkdirSync(to, { recursive: true }); fs.readdirSync(from).forEach(f => {   // copia o que falta ou mudou de tamanho (vídeo convertido)
    const a = path.join(from, f), b = path.join(to, f); if (f.endsWith('.novo') || !fs.statSync(a).isFile()) return;
    if (!fs.existsSync(b) || fs.statSync(b).size !== fs.statSync(a).size) { fs.copyFileSync(a, b + '.part'); fs.renameSync(b + '.part', b); copied++; } }); };
  copyDir(MEDIA, md); copyDir(MEDIA_ORIG, path.join(BACKUPS, 'media-orig'));
  fs.readdirSync(REPORTS).forEach(() => { });                                              // os PDF enviados ficam sempre (são comprovativo)
  return { name, mb: Math.max(0.1, Math.round(fs.statSync(file).size / 104857.6) / 10), files: copied };
}

/* Arruma as cópias da base de dados depois de cada cópia nova:
   - só a mais recente fica como .db (é a que o ensaio e a verificação da cópia externa usam); as outras são comprimidas (.db.gz, cerca de 4 vezes mais pequenas);
   - ficam todas as dos últimos 14 dias; mais antigas, só a última de cada semana, até às 12 semanas; o resto apaga-se.
   Corre em segundo plano (os ficheiros são grandes) e nunca apaga o original sem a versão comprimida estar completa. */
const gzFile = (from, to) => require('node:stream/promises').pipeline(fs.createReadStream(from), require('node:zlib').createGzip({ level: 6 }), fs.createWriteStream(to));
let tidying = null;
function backupTidy(now) {
  if (tidying) return tidying;
  tidying = (async () => {
    now = now || Date.now();
    fs.readdirSync(BACKUPS).forEach(n => { if (/^enif-.*\.gz\.part$/.test(n)) fs.rmSync(path.join(BACKUPS, n), { force: true }); });   // restos de uma compressão interrompida
    const all = fs.readdirSync(BACKUPS).filter(n => BK_RE.test(n)).map(n => ({ n, t: fs.statSync(path.join(BACKUPS, n)).mtimeMs })).sort((a, b) => b.t - a.t);
    const keep = new Set(), week = {};
    all.forEach(f => {
      const age = (now - f.t) / 864e5;
      if (age <= BK_DAILY_DAYS) keep.add(f.n);
      else if (age <= BK_WEEKLY_DAYS) { const w = Math.floor(f.t / (7 * 864e5)); if (!week[w]) { week[w] = 1; keep.add(f.n); } }   // a mais recente de cada semana
    });
    let gone = 0, packed = 0;
    for (const f of all) { if (!keep.has(f.n)) { fs.unlinkSync(path.join(BACKUPS, f.n)); gone++; } }
    for (const f of all.slice(1)) {
      if (!keep.has(f.n) || !/\.db$/.test(f.n)) continue;
      const src = path.join(BACKUPS, f.n), dst = src + '.gz', tmp = dst + '.part';
      try {
        await gzFile(src, tmp); fs.renameSync(tmp, dst);
        const t = new Date(f.t); fs.utimesSync(dst, t, t); fs.unlinkSync(src); packed++;
      } catch (e) { fs.rmSync(tmp, { force: true }); console.error('Não consegui comprimir a cópia', f.n + ':', e.message); }
    }
    if (gone || packed) audit('sistema', 'Cópias de segurança arrumadas', packed + ' comprimidas · ' + gone + ' antigas apagadas');
    return { packed, gone };
  })().catch(e => { console.error('Arrumação das cópias falhou:', e.message); return { packed: 0, gone: 0, err: e.message }; }).finally(() => { tidying = null; });
  return tidying;
}

/* ---------- tarefas agendadas: cópia à noite, avisos e relatórios finais ---------- */
let ticking = false;
async function tick(force) {
  if (ticking) return; ticking = true;
  try {
    const ln = S.lisbonNow(TZ), today = ln.date;
    if ((ln.h > 3 || (ln.h === 3 && ln.m >= 30)) && !backupList(100).some(b => b.auto && S.lisbonNow(TZ, new Date(b.t)).date === today)) {
      try { const b = backupNow(true); delDoc('settings', 'backupfail'); audit('sistema', 'Cópia de segurança automática', b.mb + '\u00A0MB'); backupTidy(); } catch (e) { console.error('Cópia de segurança falhou:', e.message); putDoc('settings', 'backupfail', { day: today, msg: 'A cópia automática desta madrugada falhou: ' + String(e.message).slice(0, 200) }); audit('sistema', 'Cópia de segurança automática falhou', e.message); }
    }
    const cr = getDoc('settings', 'cleanrun');
    if (!cr || cr.day !== today) { cleanSweep(today); putDoc('settings', 'cleanrun', { day: today }); playsPrune().catch(e => console.error('Limpeza dos registos de passagens:', e.message)); }
    try { autoVagaTick(today); } catch (e) { console.error('Aumentar vaga:', e.message); }
    autoSafeTick(today).catch(e => console.error('Conversão automática:', e.message));
    await alertMailTick();
    await alertPushTick();
    await weeklyMailTick();
    try { await fatTick(); } catch (e) { console.error('Faturação:', e.message); }
    await calRefresh(false);
    q('SELECT screen FROM proofs WHERE t0+secs*1000<=?', Date.now()).forEach(x => proofEnd(x.screen, null, false));
    if (!smtpReady()) return;
    for (const c0 of docs('campaigns')) {
      if (!c0.sales) continue;
      const upd = patch => { const cur = getDoc('campaigns', c0.id); if (cur) { Object.assign(cur, patch); putDoc('campaigns', c0.id, cur); } };
      const n = dayDiff(c0.end, today);
      if (c0.start <= today && n >= 0 && n <= END_WARN && c0.warnFor !== c0.end) { upd({ warnFor: c0.end }); await sendToSales(c0, 'aviso', c0.sales); continue; }
      if (c0.end < today && c0.salesSentFor !== c0.end && dayDiff(today, c0.end) <= 30 && (ln.h >= 8 || force)) {
        const tries = c0.salesTryFor === c0.end ? (c0.salesTries || 0) : 0;
        if (tries >= 3 || Date.now() - (c0.salesTryAt || 0) < 3600e3) continue;
        upd({ salesTryFor: c0.end, salesTries: tries + 1, salesTryAt: Date.now() });
        const id = await sendToSales(c0, 'final', c0.sales);
        const last = id && q1('SELECT st FROM email_events WHERE email=? ORDER BY id DESC LIMIT 1', id);
        if (last && last.st === 'Enviado') upd({ salesSentFor: c0.end, salesSentAt: Date.now() });
      }
    }
  } catch (e) { console.error('Tarefas agendadas:', e); } finally { ticking = false; }
}

/* ---------- rotas ---------- */
const router = async (req, res) => {
  const u = new URL(req.url, 'http://x'), p = u.pathname, m = req.method; let r;
  if (p === '/health') return send(res, 200, { ok: true });
  if (p === '/') { res.writeHead(302, { Location: '/app/' }); return res.end(); }
  if (p === '/api/status') return send(res, 200, { setup: false });
  if (p === '/api/login' && m === 'POST') {
    const b = await readJson(req), email = String(b.email || '').trim().toLowerCase(), ip = ipOf(req);
    if (loginLimit.blocked(email)) throw new HttpError(429, 'Demasiadas tentativas. Tente daqui a alguns minutos.');
    const user = docs('users').find(x => x.email === email), sc = user && secret('users', user.id);
    if (!user || !A.checkPassword(String(b.pass || ''), sc && sc.a, sc && sc.b)) { loginLimit.fail(email); audit('—', 'Tentativa de entrada falhada', email || '(sem e-mail)', ip); throw new HttpError(401, 'E-mail ou palavra-passe incorretos.'); }
    const err = accessError(user); if (err) throw new HttpError(403, err);
    if ((user.twoFA || user.mfa) && !trustOk(user.id, b.trust)) {                              // segundo passo: código enviado por e-mail (dispensado num dispositivo de confiança)
      const ch = newChallenge('login', user.id, 10 * 60 * 1000);
      await mailCode(user.recovery || user.email, 'O seu código de entrada no Enif DOOH', codeText(ch.code, 'Pediram para entrar na sua conta do Enif DOOH.', 10));
      return send(res, 200, { step: 'code', ch: ch.id });
    }
    loginLimit.ok(email); audit(user, (user.twoFA || user.mfa) ? 'Entrou (dispositivo de confiança)' : 'Entrou', '', ip);
    return send(res, 200, { token: newSession(user.id) });
  }
  if (p === '/api/login/code' && m === 'POST') {
    const b = await readJson(req), c = checkChallenge(b.ch, 'login', b.code), user = getDoc('users', c.user);
    if (!user || accessError(user)) throw new HttpError(403, 'Esta conta não pode entrar.');
    run('DELETE FROM chal WHERE id=?', c.id); loginLimit.ok(user.email); audit(user, 'Entrou (com código por e-mail)', b.remember ? 'e passou a confiar neste dispositivo' : '', ipOf(req));
    return send(res, 200, Object.assign({ token: newSession(user.id) }, b.remember ? newTrust(user.id, req) : {}));
  }
  if (p === '/api/forgot' && m === 'POST') {                                      // a resposta é igual para qualquer e-mail
    const b = await readJson(req), email = String(b.email || '').trim().toLowerCase(), ip = ipOf(req);
    if (loginLimit.blocked('f:' + email) || loginLimit.blocked('f:ip:' + ip)) throw new HttpError(429, 'Demasiados pedidos. Tente daqui a alguns minutos.');
    loginLimit.fail('f:' + email); loginLimit.fail('f:ip:' + ip);
    const user = docs('users').find(x => x.admin && x.active && x.email === email);
    if (user) {
      const ch = newChallenge('forgot', user.id, 15 * 60 * 1000);
      audit(user, 'Pediu recuperação da palavra-passe', '', ip);
      try { await mailCode(user.recovery || user.email, 'Recuperar a palavra-passe do Enif DOOH', codeText(ch.code, 'Pediram para recuperar a palavra-passe da sua conta do Enif DOOH.', 15)); } catch (e) { audit('sistema', 'Falhou o envio do código de recuperação', e.message); }
      return send(res, 200, { ch: ch.id });
    }
    audit('—', 'Pedido de recuperação para e-mail sem conta de administrador', email || '(sem e-mail)', ip);
    return send(res, 200, { ch: uid(16) });
  }
  if (p === '/api/forgot/confirm' && m === 'POST') {
    const b = await readJson(req), c = checkChallenge(b.ch, 'forgot', b.code), pass = minPass(b.pass), user = getDoc('users', c.user);
    if (!user || !user.admin) throw new HttpError(400, 'Código incorreto ou expirado. Peça um novo.');
    setPassword(user.id, pass); run('DELETE FROM chal WHERE id=?', c.id); loginLimit.ok(user.email);
    audit(user, 'Recuperou a palavra-passe pelo e-mail', '', ipOf(req));
    return send(res, 200, { ok: true });
  }
  if (p.startsWith('/api/me/') && m === 'POST') {
    const user = needUser(req, u), b = await readJson(req); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const save = patch => putDoc('users', user.id, Object.assign({}, getDoc('users', user.id), patch));
    if (p === '/api/me/password') {
      const sc = secret('users', user.id);
      if (!A.checkPassword(String(b.old || ''), sc && sc.a, sc && sc.b)) throw bad('A palavra-passe atual não está certa.');
      const pass = minPass(b.pass); if (pass === String(b.old)) throw bad('A nova palavra-passe tem de ser diferente da atual.');
      setPassword(user.id, pass); audit(user, 'Mudou a própria palavra-passe', '', ipOf(req));
      return send(res, 200, { token: newSession(user.id) });                       // as outras sessões terminam; esta continua
    }
    if (p === '/api/me/twofa') {
      const on = !!b.on;
      if (!on && user.mfa) throw bad('A verificação em dois passos é obrigatória para a sua conta. Só um administrador a pode retirar.');
      if (on && !smtpReady()) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor. Sem isso não é possível ligar a verificação em dois passos.');
      save({ twoFA: on }); if (!on) run('DELETE FROM trusted WHERE user=?', user.id); audit(user, on ? 'Ligou a verificação em dois passos' : 'Desligou a verificação em dois passos', '', ipOf(req));
      return send(res, 200, { ok: true });
    }
    if (p === '/api/me/devices/remove') {
      run('DELETE FROM trusted WHERE id=? AND user=?', String(b.id || ''), user.id);
      audit(user, 'Retirou a confiança a um dispositivo', '', ipOf(req)); return send(res, 200, { ok: true });
    }
    if (p === '/api/me/devices/clear') { run('DELETE FROM trusted WHERE user=?', user.id); audit(user, 'Retirou a confiança a todos os dispositivos', '', ipOf(req)); return send(res, 200, { ok: true }); }
    if (p === '/api/me/recovery') {                                                // o novo e-mail só vale depois de confirmado com um código lá enviado
      const to = String(b.email || '').trim().toLowerCase(); if (!validEmail(to)) throw bad('Indique um e-mail válido.');
      const ch = newChallenge('recovery', user.id, 15 * 60 * 1000, { to });
      await mailCode(to, 'Confirmar o e-mail de recuperação do Enif DOOH', codeText(ch.code, 'Pediram para usar este e-mail como e-mail de recuperação da conta de administrador do Enif DOOH.', 15));
      audit(user, 'Pediu para mudar o e-mail de recuperação', to, ipOf(req));
      return send(res, 200, { ch: ch.id });
    }
    if (p === '/api/me/recovery/confirm') {
      const c = checkChallenge(b.ch, 'recovery', b.code); if (c.user !== user.id) throw new HttpError(400, 'Código incorreto ou expirado.');
      save({ recovery: c.data.to }); run('DELETE FROM chal WHERE id=?', c.id); audit(user, 'Mudou o e-mail de recuperação', c.data.to, ipOf(req));
      return send(res, 200, { ok: true });
    }
    throw new HttpError(404, 'Não encontrado');
  }
  if (p === '/api/contents/keep' && m === 'POST') {
    const user = needUser(req, u); need(user, 'conteudos.gerir'); const b = await readJson(req), today = S.lisbonNow(TZ).date;
    const ids = Array.isArray(b.ids) ? b.ids.slice(0, 500).map(String) : [];
    const camps = docs('campaigns'), cfg = cleanCfg(); let n = 0;
    ids.forEach(id => {
      const f = getDoc('contents', id); if (!f) return;
      const e = contentExpiry(f, camps, today, cfg); if (e === null || dayDiff(e, today) > CLEAN_WARN) return;
      f.keep = today; putDoc('contents', id, f); n++; audit(user, 'Manteve o conteúdo na biblioteca', f.name, ipOf(req));
    });
    return send(res, 200, { ok: true, n });
  }
  if (p === '/api/contents/bin-empty' && m === 'POST') {                 // «Eliminar tudo» na reciclagem (não se pode desfazer)
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode eliminar a reciclagem toda.');
    const list = docs('bin').filter(f => !f.gone);
    list.forEach(eraseFromBin);
    audit(user, 'Eliminou a reciclagem toda', list.length + (list.length === 1 ? ' conteúdo' : ' conteúdos'), ipOf(req));
    return send(res, 200, { ok: true, n: list.length });
  }
  if (p === '/api/contents/restore' && m === 'POST') {
    const user = needUser(req, u); need(user, 'conteudos.gerir'); const b = await readJson(req), f = getDoc('bin', String(b.id || ''));
    if (!f || f.gone) throw bad('Este conteúdo já não está na reciclagem.');
    const o = Object.assign({}, f); delete o.del; o.keep = S.lisbonNow(TZ).date;
    putDoc('contents', f.id, o); delDoc('bin', f.id); audit(user, 'Restaurou da reciclagem', f.name, ipOf(req));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/contents/original' && m === 'POST') {                  // volta ao ficheiro original de um vídeo convertido automaticamente
    const user = needUser(req, u); need(user, 'conteudos.gerir'); const b = await readJson(req), f = getDoc('contents', String(b.id || ''));
    const keep = f && path.join(MEDIA_ORIG, path.basename(f.id));
    if (!f || !f.safe || !fs.existsSync(keep)) throw bad('Este vídeo não foi convertido automaticamente ou o original já não existe.');
    const dest = path.join(MEDIA, path.basename(f.id)), tmp = dest + '.part';
    fs.copyFileSync(keep, tmp); fs.renameSync(tmp, dest);
    run('UPDATE files SET mime=?, size=? WHERE id=?', f.safeMime || 'video/mp4', fs.statSync(dest).size, f.id);
    f.safe = 0; f.safeTry = Date.now(); f.size = f.origSize || f.size; f.bytes = f.origBytes || f.bytes; delete f.safeMime; delete f.origSize; delete f.origBytes; putDoc('contents', f.id, f);   // fica marcado: não volta a converter sozinho
    audit(user, 'Voltou ao original de um vídeo convertido', f.name, ipOf(req));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/contents/delete' && m === 'POST') {
    const user = needUser(req, u); need(user, 'conteudos.gerir'); const b = await readJson(req), f = getDoc('contents', String(b.id || ''));
    if (!f) throw bad('Este conteúdo já não existe.');
    if (f.house) throw bad('Este conteúdo é um spot da Enif. Deixe primeiro de o usar como spot.');
    const today = S.lisbonNow(TZ).date;
    const use = docs('campaigns').filter(c => (c.items || []).some(i => i.f === f.id) && S.statusOf(c, today) !== 'Terminada');
    if (use.length) throw bad('Está em uso nas campanhas: ' + use.map(c => '«' + c.name + '»').join(', ') + '. Retire-o primeiro dessas campanhas.');
    delDoc('contents', f.id); putDoc('bin', f.id, Object.assign({}, f, { del: today }));
    audit(user, 'Eliminou um conteúdo (foi para a reciclagem)', f.name, ipOf(req));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/clean' && m === 'POST') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const b = await readJson(req), used = Math.round(+b.used), never = Math.round(+b.never);
    if (!(used >= 7 && used <= 1000) || !(never >= 7 && never <= 1000)) throw bad('Indique entre 7 e 1000 dias.');
    putDoc('settings', 'clean', { used, never, bin: CLEAN_DEF.bin }); audit(user, 'Alterou a limpeza de conteúdos', used + ' dias após a última campanha · ' + never + ' dias se nunca usado', ipOf(req));
    return send(res, 200, cleanCfg());
  }
  if (p === '/api/backup-now' && m === 'POST') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const b = backupNow(false); audit(user, 'Fez uma cópia de segurança', b.mb + '\u00A0MB', ipOf(req)); backupTidy(); return send(res, 200, b);
  }
  if (p === '/api/audit.csv' && m === 'GET') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const qq = v => '"' + String(isNil(v) ? '' : v).replace(/"/g, '""') + '"', fmtL = t => new Intl.DateTimeFormat('pt-PT', { timeZone: TZ, dateStyle: 'short', timeStyle: 'medium' }).format(new Date(t));
    const rows = [['Data e hora (Lisboa)', 'Data e hora (UTC)', 'Quem', 'O quê', 'Detalhe', 'IP']].concat(q('SELECT * FROM audit ORDER BY id DESC').map(a => [fmtL(a.ts), new Date(a.ts).toISOString().replace('T', ' ').slice(0, 19) + ' UTC', a.who, a.what, a.detail, a.ip]));
    return send(res, 200, '﻿' + rows.map(x => x.map(qq).join(';')).join('\r\n'), 'text/csv; charset=utf-8', { 'Content-Disposition': 'attachment; filename="registo-de-auditoria-' + todayStr() + '.csv"' });
  }
  if ((r = /^\/api\/emails\/(\w+)\/(file|retry)$/.exec(p))) {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const e = q1('SELECT * FROM emails WHERE id=?', r[1]); if (!e) throw new HttpError(404, 'Envio não existe');
    if (r[2] === 'file' && m === 'GET') {
      const f = path.join(REPORTS, path.basename(e.id) + '.pdf'); if (!e.file || !fs.existsSync(f)) throw new HttpError(404, 'Sem ficheiro');
      return send(res, 200, fs.readFileSync(f), 'application/pdf', { 'Content-Disposition': 'attachment; filename="' + e.file + '"' });
    }
    if (r[2] === 'retry' && m === 'POST') {
      const c = getDoc('campaigns', e.camp); if (!c) throw new HttpError(404, 'A campanha já não existe.');
      if (!smtpReady()) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor.');
      const id = await sendToSales(c, e.kind, e.to_addr), last = id && q1('SELECT st FROM email_events WHERE email=? ORDER BY id DESC LIMIT 1', id);
      if (e.kind === 'final' && last && last.st === 'Enviado') { const cur = getDoc('campaigns', c.id); putDoc('campaigns', c.id, Object.assign(cur, { salesSentFor: c.end, salesSentAt: Date.now() })); }
      audit(user, 'Repetiu um envio ao comercial', c.name + ' → ' + e.to_addr, ipOf(req));
      return send(res, 200, { ok: true, id });
    }
  }
  if (p === '/api/faturacao/mails' && m === 'POST') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const b = await readJson(req) || {}, to = fatList(b.to), cc = fatList(b.cc);
    if (!to.length) throw bad('Indique pelo menos um e-mail da contabilidade.');
    putDoc('settings', 'fatmail', { to, cc }); audit(user, 'Alterou os e-mails da faturação', 'Para: ' + to.join(', ') + (cc.length ? ' · Cc: ' + cc.join(', ') : ''), ipOf(req));
    return send(res, 200, { ok: true, to, cc });
  }
  if (p === '/api/faturacao/ofertas' && m === 'POST') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const b = await readJson(req) || {}; if (!Array.isArray(b.list) || b.list.length > 200) throw bad('Lista inválida.');
    const seen = new Set(), list = [];
    b.list.forEach(x => { const n = String(x || '').replace(/\s+/g, ' ').trim().slice(0, 120), key = FAT.anKey(n); if (n && !seen.has(key)) { seen.add(key); list.push(n); } });
    putDoc('settings', 'fatof', { list }); audit(user, 'Alterou os clientes de ofertas da faturação', list.join(', ') || '(nenhum)', ipOf(req));
    return send(res, 200, { ok: true, list });
  }
  if (p === '/api/faturacao/send' && m === 'POST') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const b = await readJson(req) || {}, k = +b.k; if (!fatAllowed(k, todayStr())) throw bad('Mês inválido.');
    const r2 = await fatSend(k, false, user); if (r2.st !== 'Enviado') throw new HttpError(502, 'Não foi possível enviar: ' + r2.txt);
    return send(res, 200, { ok: true, id: r2.id });
  }
  if ((p === '/api/faturacao/pdf' || p === '/api/faturacao/data') && m === 'GET') {
    const user = needUser(req, u); if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer isto.');
    const k = +u.searchParams.get('k'); if (!fatAllowed(k, todayStr())) throw bad('Mês inválido.');
    const D = fatData(k, todayStr()); if (p.endsWith('/data')) return send(res, 200, D);
    if (!D.n) throw bad('Sem campanhas neste mês.');
    return send(res, 200, FAT.pdf(D, S.lisbonNow(TZ)), 'application/pdf', { 'Content-Disposition': 'attachment; filename="' + FAT.fileName(D) + '"' });
  }
  if (p === '/api/logout' && m === 'POST') {
    const h = String(req.headers.authorization || ''); if (h.startsWith('Bearer ')) run('DELETE FROM sessions WHERE token=?', h.slice(7));
    return send(res, 200, { ok: true });
  }
  if (p === '/api/state' && m === 'GET') return send(res, 200, buildState(needUser(req, u)));
  if (p === '/api/notif/test' && m === 'POST') {                                  // «Enviar teste» das notificações: e-mail verdadeiro para o próprio utilizador
    const user = needUser(req, u), to = mailTo(user), cfg = smtpCfg();
    if (!cfg) throw new HttpError(503, 'O envio de e-mail ainda não está configurado no servidor.');
    if (!/@/.test(to)) throw new HttpError(400, 'Indique primeiro o seu e-mail nas preferências.');
    const last = testMailAt.get(user.id) || 0; if (Date.now() - last < 15000) throw new HttpError(429, 'Espere uns segundos antes de enviar outro teste.');
    testMailAt.set(user.id, Date.now());
    const wd = user.admin ? weeklyData() : null;                                   // administrador: o teste é o resumo semanal verdadeiro, com os dados de agora
    if (wd) { try { await MAIL.send(cfg, { to, subject: '[TESTE] ' + WEEKLY.assunto(wd), text: weeklyText(wd), html: WEEKLY.renderHtml(wd) }); } catch (e) { throw new HttpError(502, 'Não foi possível enviar o e-mail: ' + e.message); } return send(res, 200, { ok: true, to }); }
    try { await MAIL.send(cfg, { to, subject: 'Teste de notificações – Enif DOOH', text: 'Olá,\n\nEste é um e-mail de teste da plataforma Enif DOOH. Se o recebeu, os avisos por e-mail estão a funcionar.\n\nEnif DOOH' }); } catch (e) { throw new HttpError(502, 'Não foi possível enviar o e-mail: ' + e.message); }
    return send(res, 200, { ok: true, to });
  }
  if (p === '/api/push/key' && m === 'GET') { const user = needUser(req, u); return send(res, 200, { key: vapidKeys().pub, admin: !!user.admin }); }
  if (p === '/api/push/subscribe' && m === 'POST') {                               // «Ativar neste computador»: guarda o endereço que o navegador criou
    const user = needUser(req, u), b = await readJson(req), s0 = b && b.sub || {}, k = s0.keys || {};
    if (!user.admin) throw new HttpError(403, 'Só o administrador recebe estes avisos.');
    if (!WP.allowedEndpoint(s0.endpoint) || WP.unb64u(k.p256dh || '').length !== 65 || WP.unb64u(k.auth || '').length !== 16) throw bad('O navegador enviou uma subscrição que não é válida.');
    const id = sha(String(s0.endpoint)).slice(0, 32), label = String(b.label || '').replace(/[<>]/g, '').slice(0, 80) || 'Computador';
    run('INSERT INTO push_subs(id,user,endpoint,p256dh,auth,label,created,last) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET user=excluded.user, p256dh=excluded.p256dh, auth=excluded.auth, label=excluded.label', id, user.id, s0.endpoint, k.p256dh, k.auth, label, Date.now(), null);
    run('DELETE FROM push_subs WHERE user=? AND id NOT IN (SELECT id FROM push_subs WHERE user=? ORDER BY created DESC LIMIT 10)', user.id, user.id);
    audit(user, 'Ativou os avisos push num computador', label, ipOf(req)); return send(res, 200, { ok: true });
  }
  if (p === '/api/push/unsubscribe' && m === 'POST') {
    const user = needUser(req, u), b = await readJson(req);
    run('DELETE FROM push_subs WHERE id=? AND user=?', sha(String(b.endpoint || '')).slice(0, 32), user.id);
    audit(user, 'Desativou os avisos push num computador', '', ipOf(req)); return send(res, 200, { ok: true });
  }
  if (p === '/api/push/test' && m === 'POST') {                                    // «Enviar teste» nos computadores do próprio utilizador
    const user = needUser(req, u), last = testMailAt.get('push-' + user.id) || 0;
    if (Date.now() - last < 5000) throw new HttpError(429, 'Espere uns segundos antes de enviar outro teste.');
    testMailAt.set('push-' + user.id, Date.now());
    const n = await pushToUser(user, { title: 'Enif DOOH', body: 'Aviso de teste. Está tudo a funcionar.', tag: 'teste-' + Date.now(), url: '/app/' });
    return send(res, 200, { ok: true, sent: n });
  }
  if (p === '/api/poi' && m === 'POST') {
    const user = needUser(req, u); need(user, 'ecras.gerir'); const b = await readJson(req);
    const lat = num(b.lat, -90, 90, 'Latitude'), lng = num(b.lng, -180, 180, 'Longitude');
    try { return send(res, 200, await POI.fetchPoi(lat, lng, { url: process.env.POI_URL || undefined, allowHttp: process.env.POI_ALLOW_HTTP === '1' })); } catch (e) { throw new HttpError(502, e.message); }
  }
  if (p === '/api/calendar' && m === 'GET') { needUser(req, u); await calRefresh(false); return send(res, 200, calendarView()); }
  if (p === '/api/calendar/read' && m === 'POST') {
    needUser(req, u); const b = await readJson(req), id = String(b.id || '');
    if (!/^[0-9a-f]{16}$/.test(id) || !cal.events.some(e => e.id === id)) throw bad('Evento desconhecido.');
    run('INSERT OR REPLACE INTO cal_read(id,ts) VALUES(?,?)', id, Date.now()); return send(res, 200, calendarView());
  }
  if (p === '/api/calendar/keyword' && m === 'POST') {
    const user = needUser(req, u); need(user, 'ecras.gerir'); const b = await readJson(req), kw = str(b.kw, 80, 'Palavra');
    putDoc('settings', 'calendar', { kw }); audit(user, 'Mudou a palavra do calendário', kw); return send(res, 200, calendarView());
  }
  if (p === '/api/sync' && m === 'POST') { const user = needUser(req, u), b = await readJson(req); sync(user, b.ops); return send(res, 200, { ok: true }); }
  if (p === '/api/upload' && m === 'PUT') return upload(req, res, u);
  if ((r = /^\/api\/screens\/([\w.-]+)\/ficha$/.exec(p))) {
    if (m === 'PUT') return fichaPut(req, res, u, r[1]);
    const user = needUser(req, u);
    if (m === 'GET') {
      need(user, 'ecras.ver');
      const f = getDoc('fichas', r[1]), file = f && path.join(MEDIA, path.basename(f.file));
      if (!f || !fs.existsSync(file)) throw new HttpError(404, 'Este ecrã não tem ficha técnica.');
      const asc = f.name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
      return send(res, 200, fs.readFileSync(file), 'application/pdf', { 'Content-Disposition': 'attachment; filename="' + asc + '"; filename*=UTF-8\'\'' + encodeURIComponent(f.name), 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' });
    }
    if (m === 'DELETE') {
      if (!user.admin) throw new HttpError(403, 'Só um administrador pode alterar a ficha técnica.');
      const f = getDoc('fichas', r[1]); if (!f) throw new HttpError(404, 'Este ecrã não tem ficha técnica.');
      fichaDrop(r[1]); audit(user, 'Removeu a ficha técnica', r[1] + ' · ' + f.name);
      return send(res, 200, { fichas: fichasView() });
    }
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/saude$/.exec(p)) && m === 'GET') {
    const user = needUser(req, u); need(user, 'ecras.ver');
    const sc = getDoc('screens', r[1]); if (!sc) throw new HttpError(404, 'Ecrã não existe');
    return send(res, 200, healthOf(sc));
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/falhas$/.exec(p)) && m === 'GET') {
    const user = needUser(req, u); need(user, 'ecras.ver');
    if (!getDoc('screens', r[1])) throw new HttpError(404, 'Ecrã não existe');
    const since = Date.now() - 14 * 864e5, tot = q1('SELECT COUNT(*) n FROM plays WHERE screen=? AND ok=0 AND ts>=?', r[1], since).n;
    const rows = q('SELECT ts,camp,file,why FROM plays WHERE screen=? AND ok=0 AND ts>=? ORDER BY ts DESC LIMIT 40', r[1], since).map(x => { const c = getDoc('campaigns', x.camp), f = contentAny(x.file); return { ts: x.ts, camp: c ? c.name : x.camp, file: f ? f.name : x.file, why: x.why || 'motivo não registado (player antigo)' }; });
    return send(res, 200, { total: tot, rows });
  }
  if (p === '/api/plays' && m === 'GET') return playsApi(res, u, needUser(req, u));
  if ((r = /^\/api\/campaigns\/([\w.-]+)\/last-plays$/.exec(p)) && m === 'GET') {   // «A passar nos ecrãs» na ficha da campanha: há quanto tempo cada ecrã mostrou a campanha (só as últimas 6 h)
    const user = needUser(req, u); need(user, 'campanhas.ver');
    const c = getDoc('campaigns', r[1]); if (!c) throw new HttpError(404, 'Campanha não existe');
    const now = Date.now(), since = now - 6 * 3600000, last = {};
    docs('screens').filter(sc => (c.venues || []).includes(sc.venue)).forEach(sc => {
      const x = q1('SELECT MAX(ts) t FROM plays WHERE screen=? AND ts>=? AND camp=? AND ok=1', sc.id, since, c.id);
      if (x && x.t) last[sc.id] = Math.max(0, Math.round((now - x.t) / 1000));
    });
    return send(res, 200, { last });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/restart$/.exec(p)) && m === 'POST') {
    const user = needUser(req, u); need(user, 'ecras.gerir');
    if (!getDoc('screens', r[1])) throw new HttpError(404, 'Ecrã não existe');
    run('INSERT INTO live(screen,reload) VALUES(?,1) ON CONFLICT(screen) DO UPDATE SET reload=reload+1', r[1]);
    audit(user, 'Reiniciou o player', r[1]);
    return send(res, 200, { ok: true });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/snap$/.exec(p)) && (m === 'POST' || m === 'GET')) {          // «Ver agora»: imagem do que o ecrã está a mostrar (o player responde no próximo sinal de vida, até ~10 s)
    const user = needUser(req, u); need(user, 'ecras.ver');
    const scr = getDoc('screens', r[1]); if (!scr) throw new HttpError(404, 'Ecrã não existe');
    const now = Date.now(); let v = SNAP.get(scr.id);
    if (m === 'GET') {
      if (!v || String(u.searchParams.get('req')) !== String(v.req)) return send(res, 200, { state: 'none' });
      if (v.state === 'wait' && now - v.at > 45000) { v.state = 'fail'; v.why = 'O ecrã não respondeu a tempo. Pode estar sem internet ou a reiniciar.'; }
      return send(res, 200, v.state === 'ok' ? { state: 'ok', jpg: v.jpg, cid: v.cid, name: v.name, black: v.black, w: v.w, h: v.h, ts: v.ts } : { state: v.state, why: v.why || '' });
    }
    const lv = q1('SELECT last_seen FROM live WHERE screen=?', scr.id);
    if (!lv || !lv.last_seen || now - lv.last_seen > 3 * 60000) throw new HttpError(409, 'O ecrã não está a responder neste momento.');
    for (const [k, x] of SNAP) if (now - x.at > 10 * 60000)SNAP.delete(k);
    if (v && v.state === 'wait' && now - v.at < 40000) return send(res, 200, { ok: true, req: v.req });      // já há um pedido a caminho
    v = { req: now, at: now, state: 'wait' }; SNAP.set(scr.id, v);
    run('DELETE FROM cmds WHERE screen=? AND kind=?', scr.id, 'snap');
    run('INSERT INTO cmds(screen,kind,ts) VALUES(?,?,?)', scr.id, 'snap', now); kick(scr.id);
    return send(res, 200, { ok: true, req: v.req });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/restart-pc$/.exec(p)) && m === 'POST') {          // reiniciar o PC do ecrã (Windows): o PC vê o pedido na consulta rápida (3 s)
    const user = needUser(req, u); need(user, 'ecras.reiniciar');
    const scr = getDoc('screens', r[1]); if (!scr) throw new HttpError(404, 'Ecrã não existe');
    if (scr.equip !== 'windows') throw bad('Este ecrã não está marcado como «PC Windows» (Equipamento, em «Alterar» da Resolução).');
    run('INSERT INTO live(screen,pcreq) VALUES(?,?) ON CONFLICT(screen) DO UPDATE SET pcreq=excluded.pcreq', r[1], Date.now());
    audit(user, 'Pediu o reinício do PC', r[1]);
    return send(res, 200, { ok: true });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/(sync-now|test)$/.exec(p)) && m === 'POST') {
    const user = needUser(req, u);
    if (r[2] === 'test') { if (!user.admin) throw new HttpError(403, 'Só o administrador pode fazer o teste no ecrã.'); } else if (!A.can(user, 'ecras.gerir') && !A.can(user, 'playlist.gerir')) throw new HttpError(403, 'Não tem permissão para esta ação.');
    const sc = getDoc('screens', r[1]); if (!sc) throw new HttpError(404, 'Ecrã não existe');
    run('DELETE FROM cmds WHERE screen=? AND kind=?', sc.id, r[2]);
    run('INSERT INTO cmds(screen,kind,ts) VALUES(?,?,?)', sc.id, r[2], Date.now()); kick(sc.id);
    audit(user, r[2] === 'test' ? 'Teste no ecrã' : 'Atualizar agora no ecrã', sc.id + ' · ' + sc.venue);
    return send(res, 200, { ok: true });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/proof$/.exec(p)) && m === 'POST') {
    const user = needUser(req, u); need(user, 'playlist.gerir');
    const sc = getDoc('screens', r[1]); if (!sc) throw new HttpError(404, 'Ecrã não existe');
    const b = await readJson(req), files = Array.isArray(b.files) ? [...new Set(b.files.map(String))] : [];
    if (files.length < 1 || files.length > 2) throw bad('Escolha 1 ou 2 conteúdos.');
    const lv = q1('SELECT last_seen FROM live WHERE screen=?', sc.id);
    if (!lv || !lv.last_seen || Date.now() - lv.last_seen > ONLINE_MS) throw bad('O ecrã não está online. Só se pode gravar com o ecrã ligado.');
    files.forEach(id => { const f = getDoc('contents', id); if (!f || f.ready === false || !S.okFor(f, sc) || !q1('SELECT 1 FROM files WHERE id=?', id)) throw bad('Um dos conteúdos não serve a este ecrã.'); });
    if (proofRow(sc.id)) throw bad('Já há um comprovativo a decorrer neste ecrã.');
    const secs = Math.min(PROOF_MAX, Math.max(10, Math.round(+b.secs) || PROOF_MAX));
    run('INSERT INTO proofs(screen,files,t0,secs,who) VALUES(?,?,?,?,?)', sc.id, JSON.stringify(files), Date.now(), secs, user.name);
    audit(user, 'Comprovativo iniciado', fileNames(files) + ' · ' + sc.id + ' · ' + secs + '\u00A0s');
    kick(sc.id);
    return send(res, 200, { ok: true, proof: proofView(proofRow(sc.id)) });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/proof\/prep$/.exec(p)) && m === 'POST') {    // ao escolher os conteúdos na janela, o ecrã já os vai buscar (para o comprovativo arrancar logo)
    const user = needUser(req, u); need(user, 'playlist.gerir');
    const sc = getDoc('screens', r[1]); if (!sc) throw new HttpError(404, 'Ecrã não existe');
    const b = await readJson(req), files = Array.isArray(b.files) ? [...new Set(b.files.map(String))] : [];
    if (files.length < 1 || files.length > 2) throw bad('Escolha 1 ou 2 conteúdos.');
    files.forEach(id => { const f = getDoc('contents', id); if (!f || f.ready === false || !S.okFor(f, sc) || !q1('SELECT 1 FROM files WHERE id=?', id)) throw bad('Um dos conteúdos não serve a este ecrã.'); });
    putDoc('settings', 'prep-' + sc.id, { files, until: Date.now() + 10 * 60000 });
    run('DELETE FROM cmds WHERE screen=? AND kind=?', sc.id, 'sync'); run('INSERT INTO cmds(screen,kind,ts) VALUES(?,?,?)', sc.id, 'sync', Date.now()); kick(sc.id);
    return send(res, 200, { ok: true });
  }
  if ((r = /^\/api\/screens\/([\w.-]+)\/proof\/stop$/.exec(p)) && m === 'POST') {
    const user = needUser(req, u); need(user, 'playlist.gerir');
    if (!getDoc('screens', r[1])) throw new HttpError(404, 'Ecrã não existe');
    proofEnd(r[1], user, true); kick(r[1]);
    return send(res, 200, { ok: true });
  }
  if (m === 'GET' && p === '/api/player/events') return openEvents(req, res, u);
  if (p.startsWith('/api/player/')) return playerApi(req, res, u, m === 'POST' ? await readJson(req, 5e6) : {});
  if (m === 'GET' && (r = /^\/media\/(\w+)$/.exec(p))) return media(req, res, u, r[1]);
  if (m === 'GET' && (p.startsWith('/player') || p.startsWith('/app'))) return serveStatic(res, p.replace(/^\//, ''));
  throw new HttpError(404, 'Não encontrado');
};
const server = http.createServer((req, res) => {
  Promise.resolve().then(() => router(req, res)).catch(e => {
    if (!(e instanceof HttpError)) console.error(e);
    if (!res.headersSent) send(res, e instanceof HttpError ? e.code : 500, { error: e instanceof HttpError ? e.message : 'Erro no servidor' });
    else res.end();
  });
});
// só existem as prioridades Alta e Normal: as campanhas antigas com «Baixa» passam a Normal
for (const c of docs('campaigns')) { if (c.priority !== 'Alta' && c.priority !== 'Normal') { c.priority = 'Normal'; putDoc('campaigns', c.id, c); } }

/* «aumentar uma vaga automaticamente»: no dia em que a campanha passa a contar, se um dos seus ecrãs já não tem vaga, o limite desse ecrã sobe uma posição
   (relativa ao limite desse dia, no máximo +1 por campanha, nunca acima de 99) e fica assim. Uma só notificação para todos os ecrãs. */
const VAGA_MAX = 99;
function autoVagaTick(todayArg) {
  const today = todayArg || S.lisbonNow(TZ).date, all = docs('campaigns'), ctx = sharedCtx(), done = [];
  for (const c0 of all) {
    if (!c0.autoVaga || c0.autoDone || c0.start > today || c0.end < today || !(c0.items || []).length) continue;
    const ch = [];
    for (const sc0 of docs('screens')) {
      if (!(c0.venues || []).includes(sc0.venue)) continue;
      const sc = getDoc('screens', sc0.id); if (!sc || sc.limit >= VAGA_MAX) continue;
      const camps = docs('campaigns'), list = S.playlistOf(sc, camps, ctx, today);
      let over = false;
      for (let h = 0; h < 24 && !over; h++) { if (!S.screenOn(sc, h)) continue; const L = S.loopFrom(list, sc.limit, today, h, sc, ctx); if (L.demand > sc.limit && L.all.some(x => x.id === c0.id)) over = true; }
      if (!over) continue;
      const from = sc.limit; sc.limit = from + 1;
      sc.fewAck = Object.assign({}, Array.isArray(sc.fewAck) ? {} : sc.fewAck); sc.fewAck[c0.id] = today;       // só nesse dia não avisa que passa menos vezes por minuto
      sc.autoLim = { day: today, from, to: sc.limit, camp: c0.name };
      putDoc('screens', sc.id, sc); ch.push({ id: sc.id, from, to: sc.limit });
    }
    const cur = getDoc('campaigns', c0.id); if (cur) { cur.autoDone = today; putDoc('campaigns', c0.id, cur); }
    if (ch.length) done.push({ name: c0.name, ch });
  }
  if (!done.length) return 0;
  const doc = getDoc('settings', 'autovagas') || { list: [] };
  done.forEach(d => {
    audit('sistema', 'Aumentou uma vaga automaticamente', d.name + ': ' + d.ch.map(x => x.id + ' ' + x.from + '→' + x.to).join(', '));
    doc.list.push({ id: 'av-' + today + '-' + uid(4), day: today, t: Date.now(), title: 'Vagas aumentadas automaticamente', detail: '«' + d.name + '» entrou: ' + d.ch.map(x => x.id + ' (' + x.from + ' → ' + x.to + ' vagas)').join(', ') + '. As campanhas passam menos vezes por minuto nestes ecrãs.' });
  });
  doc.list = doc.list.slice(-50); putDoc('settings', 'autovagas', doc);
  return done.length;
}

/* vídeos que não arrancam (3 falhas «não arrancou» em 24 h, mesmo à segunda tentativa): o servidor converte-os sozinho, um de cada vez.
   O original fica guardado em media-orig; só se tenta uma vez por vídeo (se continuar a falhar, o aviso «Vídeo a falhar» continua). */
let safeBusy = false;
async function autoSafeTick(todayArg) {
  if (safeBusy) return 0;
  safeBusy = true;
  try {
    if (!(await M.ffAvailable())) return 0;
    const rows = q("SELECT file, COUNT(*) n FROM plays WHERE ok=0 AND ts>=? AND why LIKE 'não arrancou%' GROUP BY file HAVING n>=3", Date.now() - 864e5);
    let done = 0;
    for (const r of rows) {
      const c = getDoc('contents', r.file), fl = q1('SELECT * FROM files WHERE id=?', r.file);
      if (!c || c.type !== 'Vídeo' || c.safe || c.safeTry || !fl) continue;
      const src = path.join(MEDIA, path.basename(r.file)), tmp = path.join(MEDIA_ORIG, path.basename(r.file) + '.novo');
      if (!fs.existsSync(src)) continue;
      c.safeTry = Date.now(); putDoc('contents', c.id, c);                                  // marca já: nunca fica em ciclo se a conversão falhar
      const before = await M.probe(src, 'Vídeo');
      let ok = false;
      try { ok = await M.makeSafe(src, tmp); } catch (e) { ok = false; }
      const after = ok ? await M.probe(tmp, 'Vídeo') : {};
      if (!ok || !(after.secs > 0) || (before.secs > 0 && Math.abs(after.secs - before.secs) > 1.5)) {
        try { fs.unlinkSync(tmp); } catch (e) { /* sem ação */ }
        audit('sistema', 'Conversão automática falhou', c.name); continue;
      }
      const keep = path.join(MEDIA_ORIG, path.basename(r.file));
      if (!fs.existsSync(keep)) fs.copyFileSync(src, keep);
      fs.renameSync(tmp, src);                                                              // o ficheiro em uso passa a ser o convertido (mesmo id)
      const n = fs.statSync(src).size;
      run('UPDATE files SET mime=?, size=? WHERE id=?', 'video/mp4', n, r.file);
      const cur = getDoc('contents', c.id) || c; cur.safe = Date.now(); cur.safeMime = fl.mime; cur.origSize = c.size; cur.origBytes = c.bytes || fl.size; cur.size = sizeTxt(n); cur.bytes = n; if (after.q) cur.q = after.q; putDoc('contents', c.id, cur);
      const today = todayArg || S.lisbonNow(TZ).date, doc = getDoc('settings', 'autovagas') || { list: [] };
      audit('sistema', 'Converteu um vídeo automaticamente', c.name + ' (' + Math.round(fl.size / 1e5) / 10 + ' → ' + Math.round(n / 1e5) / 10 + '\u00A0MB)');
      doc.list.push({ id: 'av-' + today + '-' + uid(4), day: today, t: Date.now(), title: 'Vídeo convertido automaticamente', detail: '«' + c.name + '» falhava ao arrancar nos ecrãs. Foi convertido para um formato mais compatível (sem som); o original ficou guardado. Os ecrãs descarregam a versão nova sozinhos.' });
      doc.list = doc.list.slice(-50); putDoc('settings', 'autovagas', doc);
      done++;
    }
    return done;
  } finally { safeBusy = false; }
}

/* comprovativos gravados: a lista na ficha do ecrã guarda só as últimas 72 h; o que passa disso apaga-se */
const PROOF_KEEP_MS = 72 * 3600000;
function proofPrune() { try { run('DELETE FROM proof_log WHERE t0<?', Date.now() - PROOF_KEEP_MS); } catch (e) { /* sem ação */ } }
/* vídeos carregados antes desta funcionalidade: lê a qualidade em segundo plano, uma vez */
async function qBackfill() {
  for (const c of docs('contents')) {
    if (c.type !== 'Vídeo' || c.q) continue;
    const got = await M.probe(path.join(MEDIA, c.id), 'Vídeo');
    c.q = got.q || { none: true }; putDoc('contents', c.id, c);
  }
}
if (require.main === module) {
  if (SEED === 'falta') {
    console.error('\nFalta a conta de administrador. Crie o ficheiro enif-config.json ao lado do server.js com:\n\n  { "nome": "O seu nome", "email": "o.seu@email.pt", "palavraPasse": "uma palavra-passe forte" }\n\ne volte a arrancar. (Este ficheiro nunca vai para o GitHub.)\n');
    process.exit(1);
  }
  server.listen(PORT, () => {
    qBackfill().catch(() => {});
    console.log('Enif DOOH a correr em http://localhost:' + PORT + '/');
    setTimeout(tick, 5000); setInterval(tick, 60000);
    proofPrune(); setInterval(proofPrune, 3600000);
    if (SEED === 'criado') console.log('Conta de administrador criada. Pode apagar a palavra-passe do enif-config.json.');
    if (SEED === 'reposto') console.log('Palavra-passe do administrador reposta. Pode apagá-la do enif-config.json.');
  });
}
const underReset = () => { underCache = { at: 0, list: [] }; };
module.exports = { fatTick, fatPending, fatSend, proofPrune, autoSafeTick, autoVagaTick, weeklyMailTick, weeklyText, alertMailTick, alertPushTick, vapidKeys, setPushLib: l => { pushLib = l; }, cleanSweep, backupTidy, playsPrune, underReset, server, db, playlistFor, buildState, tick, backupNow, sendToSales, finalReportPdf };
