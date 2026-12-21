
(function() {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r)=>(r || document).querySelector(s);
const isNil = v=>v === null || v === undefined;
const pad = n=>String(n).padStart(2, '0');
const pad3 = n=>String(n).padStart(3, '0');
const fmt = new Intl.NumberFormat('pt-PT', {useGrouping:'always'});
const compact = new Intl.NumberFormat('pt-PT', {notation:'compact', maximumFractionDigits:1});
const esc = s=>String(s).replace(/[&<>"']/g, c=>({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
let now = new Date(), hourNow = 0, today = now;
function tick() {now = new Date(); hourNow = now.getHours() + now.getMinutes() / 60; today = new Date(now.getFullYear(), now.getMonth(), now.getDate());}
tick();
const addDays = (d, n)=>new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayDiff = (a, b)=>Math.round((a - b) / 864e5);
const iso = d=>d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseISO = s=>{const p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]);};
const dLong = new Intl.DateTimeFormat('pt-PT', {weekday:'long', day:'numeric', month:'long'});
const dShort = new Intl.DateTimeFormat('pt-PT', {day:'numeric', month:'short'});
const wdShort = new Intl.DateTimeFormat('pt-PT', {weekday:'short'});
const cap = s=>s.charAt(0).toUpperCase() + s.slice(1);

const P = {
  grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  monitor:'<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 15h18M8 4v16M16 4v16"/>',
  chart:'<path d="M5 20v-8M12 20V5M19 20v-11"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  pencil:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4-4"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  help:'<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  chat:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  alert:'<path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
  off:'<path d="M3 3l18 18"/><path d="M8.5 16.5a5 5 0 0 1 7-7M5 13a9 9 0 0 1 4-3M2 9.5A14 14 0 0 1 8 6M12 20v.01"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
  heart:'<path d="M20.8 5.6a5 5 0 0 0-7.1 0L12 7.3l-1.7-1.7a5 5 0 0 0-7.1 7.1l1.7 1.7L12 21l7.1-6.6 1.7-1.7a5 5 0 0 0 0-7.1z"/>',
  sliders:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  left:'<path d="m15 5-7 7 7 7"/>',
  right:'<path d="m9 5 7 7-7 7"/>',
  image:'<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m21 16-5-5-8 9"/>',
  code:'<path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12"/>',
  play:'<path d="M8 5.5v13l11-6.5z"/>',
  folder:'<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  eye:'<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14.5a6.5 6.5 0 0 1 3.5 5.5"/>',
  up:'<path d="m5 15 7-7 7 7"/>',
  down:'<path d="m5 9 7 7 7-7"/>',
  download:'<path d="M12 4v12M7 11l5 5 5-5M4 20h16"/>'
};
const ic = (n, c)=>'<svg class="i' + (c ? ' ' + c : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + P[n] + '</svg>';

/* ---------- audience model (average footfall per hour, relative) ---------- */
const curve = [2, 1, 1, 1, 2, 4, 9, 22, 34, 38, 40, 46, 52, 50, 44, 42, 48, 60, 66, 58, 44, 28, 14, 6];
const sumH = (a, b)=>{let t = 0; for (let h = a; h < b; h++)t += curve[h]; return t;};
const TOTAL = sumH(0, 24);
const K = 184300 / TOTAL;
const REF_SCREENS = 52;   // K was calibrated for a 52-screen network; per-screen audience stays the same            // impressions per relative unit, whole network, per day
const PRI = {Alta:2, Normal:1};   // só duas prioridades: Alta garante o mínimo de passagens por minuto
const LIM_MAX = 99;   // máximo de campanhas em simultâneo que se pode escolher num ecrã

/* ---------- dados (vêm do servidor) ---------- */
const venues = [];
const screens = [], campaigns = [], contents = [], folders = [], users = [];
let alerts = [];
/* ---------- compatibilidade conteúdo-ecrã: mesma proporção; se a resolução não for igual, ajusta-se (diferença máxima de 10 px) ---------- */
const FIT_PX = 10, FIT_MS = 24 * 3600000;   /* os avisos «Ajuste automático» saem 24 h depois de aparecerem */
const dimsOf = function(res) {const m = /(\d+)\s*[×x]\s*(\d+)/.exec(res || ''); return m && +m[1] > 0 && +m[2] > 0 ? {w:+m[1], h:+m[2]} : null;};
function fitOf(f, s) {
  const a = f && f.type !== 'HTML5' ? dimsOf(f.res) : null, b = dimsOf(s.res);   /* a margem oculta não conta para a compatibilidade */
  if (!a || !b) return {k:'livre', ok:true};
  const de = a.w + '×' + a.h, para = b.w + '×' + b.h;
  if (a.w === b.w && a.h === b.h) return {k:'igual', ok:true, de:de, para:para};
  const d = Math.min(Math.abs(a.h * b.w / a.w - b.h), Math.abs(a.w * b.h / a.h - b.w)), r = Math.round(d);
  if (d < 0.5) return {k:'escala', ok:true, de:de, para:para};
  if (r <= FIT_PX) return {k:'ajuste', ok:true, px:Math.max(1, r), de:de, para:para};
  if (s.fit === 'esticar') return {k:'estica', ok:true, px:r, de:de, para:para};   /* «Esticar»: qualquer proporção serve, o player estica o conteúdo ao ecrã */
  return {k:'incomp', ok:false, px:r, de:de, para:para};
}
/* o conteúdo passa neste ecrã: foi associado a ele e a proporção serve */
const okFor = (f, s)=>!f || !s || ((!f.screens || f.screens.indexOf(s.id) > -1) && fitOf(f, s).ok);
function fitNote(f, s) {
  const x = fitOf(f, s);
  if (x.k === 'escala') return 'redimensionado de ' + x.de + ' para ' + x.para + ' (mesma proporção)';
  if (x.k === 'estica') return 'esticado de ' + x.de + ' para ' + x.para + ' (a imagem fica deformada, como pedido em «Esticar»)';
  if (x.k === 'ajuste') return 'ajustado de ' + x.de + ' para ' + x.para + ': a proporção diferia ' + x.px + ' px e foi corrigida';
  return '';
}
/* spot da Enif: passa em todos os ecrãs quando não há campanhas */
const houseFor = s=>contents.filter(f=>f.house && f.ready !== false && okFor(f, s));
const HOUSE_MAX = 2;   // no máximo 2 spots da Enif POR ECRÃ (cada ecrã tem resoluções diferentes)
const houseCnt = (sc, skip)=>contents.filter(f=>f.house && f !== skip && f.ready !== false && okFor(f, sc)).length;
const houseFull = (f, ids)=>screens.find(sc=>(!ids || ids.indexOf(sc.id) > -1) && fitOf(f, sc).ok && houseCnt(sc, f) >= HOUSE_MAX);
const SPOT_GAP = 300;   // ecrã cheio: o spot da Enif passa 1 vez a cada 5 minutos   // no máximo 2 spots da Enif ao mesmo tempo (mais do que isso dá conflito)
/* o spot da Enif de um ecrã: entra 1 vez em cada volta do loop (com 2 spots compatíveis, alternam volta a volta) */
function spotOf(sc) {
  const hs = sc ? houseFor(sc) : [];
  if (!hs.length) return null;
  const dur = Math.max.apply(null, hs.map(function(f) {const m = /(\d+)/.exec(f.dur || ''); return m ? +m[1] : 10;}));
  return {id:'__spot', house:true, name:'Spot da Enif', client:'Passa 1 vez em cada volta', dur:dur, color:6, ppm:1, sector:'', files:hs};
}
/* ---------- envios ao comercial (o servidor envia e guarda o registo) ---------- */
const emailLog = [];
const mailWhen = t=>new Intl.DateTimeFormat('pt-PT', {timeZone:'Europe/Lisbon', dateStyle:'short', timeStyle:'medium'}).format(new Date(t));
const mailUtc = t=>new Date(t).toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
const mailStatus = e=>e.events[e.events.length - 1].st;
const mailSlug = n=>String(n).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
function mailPill(st) {return '<span class="pill' + (st === 'Enviado' ? ' ok dot' : (st === 'Falhou' ? ' bad' : '')) + '"' + (st === 'Enviado' ? ' title="O servidor de e-mail aceitou a mensagem. Não garante que o destinatário a recebeu."' : '') + '>' + st + '</span>';}

const state = {ctab:'cal', cspan:'mes', cmonth:0, mexp:null, av:{d:iso(today), v:'all', f:iso(today), t:iso(addDays(today, 14)), h0:10, h1:14}, cq:'', cscr:'all', mailF:{camp:'all', st:'all', from:'', to:''}, csort:'recent', ccal:'new', cmode:'cards', view:'painel', week:0, filter:'todos', q:'', limit:10, cfilter:'todos', period:7, folder:'all', repFile:'all', custom:null, repCamp:'all', repScreens:null, logLimit:10, user:null, loginDrawn:false, dismissed:{}, finalSeen:{}, finalDone:{}, fitSeen:{}, fewMin:3, calOpen:{}, cal:null, setup:false, loginMsg:'', rows:{}, up:null, clean:{used:180, never:60, bin:30}, cview:'lib', idleMin:0};

/* ---------- derived data ---------- */
/* pausas: intervalos de dias em que a campanha não passa (a pausa vale a partir do dia em que se pausa) */
const pausedOn = (c, d)=>(c.pauses || []).some(p=>p.from <= d && (!p.to || p.to >= d));
const openPause = c=>(c.pauses || []).find(p=>!p.to);
const NOEND = new Date(2099, 11, 31);   // campanha «sem fim»: fim guardado como 31/12/2099 e marcada com noEnd
const statusOf = c=>c.end < today ? 'Terminada' : (pausedOn(c, today) ? 'Pausada' : (c.start > today ? 'Agendada' : 'Ativa'));
const screensOf = c=>screens.filter(s=>c.venues.indexOf(s.venue) > -1);
/* ecrãs onde a campanha passa de facto: os do local em que algum conteúdo serve */
const playScreens = c=>screensOf(c).filter(s=>!c.items.length || c.items.some(i=>okFor(fileById(i.f), s)));
const campById = id=>campaigns.find(c=>c.id === id);
/* intervalos de horas da campanha: um só (h0–h1) ou até 3 (ivs); h0/h1 guardam sempre o início do primeiro e o fim do último */
const civs = c=>(c.ivs && c.ivs.length) ? c.ivs : [[c.h0, c.h1]];
const inIvs = (v, h)=>v.some(x=>h >= x[0] && h < x[1]);
const hrsC = c=>civs(c).map(x=>hrs(x[0], x[1])).join(' e ');
const activeNow = ()=>campaigns.filter(c=>statusOf(c) === 'Ativa' && inIvs(civs(c), hourNow));
function bestShift(c, maxShift) {
  if (civs(c).length > 1) return {h0:c.h0, h1:c.h1, sum:0, gain:0};
  const len = c.h1 - c.h0, cur = sumH(c.h0, c.h1);
  let best = {h0:c.h0, sum:cur, gain:0};
  for (let sft = -maxShift; sft <= maxShift; sft++) {
    const h0 = c.h0 + sft, h1 = h0 + len;
    if (sft === 0 || h0 < 0 || h1 > 24) continue;
    const v = sumH(h0, h1);
    if (v > best.sum)best = {h0:h0, sum:v, gain:v / cur - 1};
  }
  best.h1 = best.h0 + len;
  return best;
}
/* ---------- loop de reprodução ---------- */
/* ---------- segurança (dados vêm do servidor) ---------- */
const auditLog = [];
function audit() {}   /* o servidor regista tudo o que importa (quem, quando, IP): isto fica só por compatibilidade */
const backups = [];
const bkAgo = function() {
  if (!backups.length) return 'nunca';
  const h = Math.floor((Date.now() - backups[0].t) / 3600000);
  return h < 1 ? 'há menos de 1 hora' : (h < 24 ? 'há ' + h + (h === 1 ? ' hora' : ' horas') : 'há ' + Math.floor(h / 24) + (h < 48 ? ' dia' : ' dias'));
};
function secItem(ok, title, detail, tag) {
  return '<div class="item sec-item"><span class="ico ' + (ok ? 'ok' : 'warn') + '">' + ic(ok ? 'check' : 'alert') + '</span><div class="grow"><div class="title">' + title + '</div><div class="muted">' + detail + '</div></div><span class="pill ' + (ok ? 'ok' : 'warn') + '">' + tag + '</span></div>';
}
function devicesHtml() {
  const L = state.devices || [];
  return '<div class="item acct-item"><div class="grow"><div class="title">Dispositivos de confiança</div><div class="muted">Nestes navegadores não pedimos o código durante 30 dias desde a última entrada. ' + (L.length ? '' : 'Ainda não há nenhum: ao entrar, marque «Confiar neste dispositivo».') + '</div>'
    + L.map(d=>'<div class="muted" style="margin-top:6px"><b>' + esc(d.label || 'Navegador') + '</b>' + (d.id === TID ? ' <span class="pill ok">este dispositivo</span>' : '') + ' · última entrada ' + esc(mailWhen(d.last)) + ' <button class="btn sm" data-a="dev-remove" data-id="' + esc(d.id) + '">Remover</button></div>').join('') + '</div>'
    + (L.length ? '<button class="btn sm" data-a="dev-clear">Remover todos</button>' : '') + '</div>';
}
function securityHtml(tab) {
  const me = state.user; if (!me || !me.admin) return '';
  const tfa = !!(me.twoFA || me.mfa);
  const chk =
    secItem(true, 'Palavras-passe guardadas cifradas', 'Ninguém, nem o programador, consegue lê-las.', 'Ativo')
    + secItem(true, 'Só o administrador cria contas e muda palavras-passe dos outros', 'Os outros utilizadores não podem mudar a própria palavra-passe nem criar contas.', 'Ativo')
    + secItem(true, 'Permissões verificadas pelo servidor', 'Quem não tem permissão é travado pelo servidor, não só escondido na página.', 'Ativo')
    + secItem(true, 'Bloqueio após 4 tentativas falhadas', 'Depois de 4 erros seguidos, a entrada fica bloqueada 10 minutos. Experimente no ecrã de entrada.', 'Ativo')
    + secItem(true, 'Recuperação da palavra-passe só para o administrador', 'O código é enviado para o e-mail de recuperação. Os outros pedem ao administrador.', 'Ativo')
    + secItem(tfa, 'Verificação em dois passos', state.smtpReady ? 'Além da palavra-passe, pede um código enviado por e-mail.' : 'Precisa do envio de e-mail configurado no servidor (ficheiro enif-config.json).', tfa ? 'Ligada' : (state.smtpReady ? 'Recomendado' : 'Falta o e-mail'))
    + secItem(backups.length > 0, 'Cópias de segurança', backups.length ? 'Última cópia ' + bkAgo() + ' (' + backups[0].mb + '\u00A0MB). Automáticas todas as noites, às 03h30.' : 'Ainda não há cópias. A primeira é feita esta noite, ou já com «Fazer cópia agora».', backups.length ? 'Ativo' : 'Por fazer')
    + (state.extBackup ? secItem(!state.extBackup.stale, 'Cópia externa (Backblaze)', 'Última a ' + mailWhen(state.extBackup.t) + '. Cifrada e fora do servidor; se passar de 36\u00A0horas sem correr, avisamos aqui e por e-mail.', state.extBackup.stale ? 'Parada' : 'Ativa')
      : secItem(false, 'Cópia externa (Backblaze)', 'Ainda não está configurada. Sem ela, se este servidor se perder, as cópias perdem-se com ele.', 'Por fazer'))
    + secItem(location.protocol === 'https:', 'Ligação segura (HTTPS)', location.protocol === 'https:' ? 'A ligação a esta página é cifrada, com certificado automático.' : 'Obrigatória antes de abrir à internet. Faz-se na fase do servidor.', location.protocol === 'https:' ? 'Ativo' : 'Por fazer')
    + secItem(true, 'Teste de segurança', 'Feito em 23/11/2026: acessos sem sessão, permissões, ficheiros fora das pastas, injeções e limites; Mozilla Observatory sem falhas e SSL Labs A+. Um teste feito por terceiros só será preciso se o acesso passar a ser aberto a clientes ou ao público.', 'Feito');
  const rec = me.recovery || me.email;
  const acc = '<div class="card"><div class="card-h"><h2>' + ic('users') + 'A minha conta de administrador</h2></div><div class="card-b">'
    + '<div class="item acct-item"><div class="grow"><div class="title">Palavra-passe</div><div class="muted">Só o administrador a pode mudar. Para os outros utilizadores, use «Editar» na lista acima: não precisa de saber a palavra-passe anterior.</div></div><button class="btn sm" data-a="my-pass">Mudar a minha palavra-passe</button></div>'
    + '<div class="item acct-item"><div class="grow"><div class="title">E-mail de recuperação</div><div class="muted">Se perder a palavra-passe, o código é enviado para aqui. Um novo e-mail só passa a valer depois de confirmar um código enviado para lá.</div><div class="field-inline" style="margin-top:8px;flex-wrap:wrap"><input id="sec-rec" type="email" value="' + esc(rec) + '" aria-label="E-mail de recuperação" style="max-width:320px"><button class="btn sm" data-a="rec-save">Confirmar por e-mail</button></div></div></div>'
    + '<div class="item acct-item"><div class="grow"><div class="title">Verificação em dois passos</div><div class="muted">Está ' + (tfa ? '<b>ligada</b>' + (me.mfa ? ' (exigida na sua conta por outro administrador)' : '') + ': ao entrar, pedimos um código enviado para ' + esc(rec) + '.' : '<b>desligada</b>. Recomendamos ligar.') + '</div></div><button class="btn sm' + (tfa ? '' : ' primary') + '" data-a="twofa-toggle"' + (me.mfa ? ' disabled' : '') + '>' + (tfa ? 'Desligar' : 'Ligar') + '</button></div>'
    + (tfa ? devicesHtml() : '')
    + '</div></div>';
  const bk = '<div class="card"><div class="card-h"><h2>' + ic('download') + 'Cópias de segurança</h2><button class="btn sm" data-a="backup-now">Fazer cópia agora</button></div><div class="card-b">'
    + (state.extBackup ? '<div class="item"><div class="grow"><div class="title">Cópia externa (Backblaze)</div><div class="muted">Última a ' + esc(mailWhen(state.extBackup.t)) + ' · cifrada, fora do servidor</div></div>' + (state.extBackup.stale ? '<span class="pill warn dot">Parada há ' + (state.extBackup.hours >= 48 ? Math.floor(state.extBackup.hours / 24) + '\u00A0dias' : state.extBackup.hours + '\u00A0horas') + '</span>' : '<span class="pill ok dot">Em dia</span>') + '</div>'
      : '<div class="item"><div class="grow"><div class="title">Cópia externa (Backblaze)</div><div class="muted">Ainda não está configurada.</div></div><span class="pill warn dot">Por fazer</span></div>')
    + backups.slice(0, 5).map(b=>'<div class="item"><div class="grow"><div class="title">' + esc(mailWhen(b.t)) + '</div><div class="muted">' + b.mb + '\u00A0MB · ' + (b.auto ? 'automática' : 'feita pelo administrador') + '</div></div><span class="pill ok dot">Concluída</span></div>').join('')
    + '<p class="hint">Todas as noites, às 03h30, e sempre que carregar em «Fazer cópia agora». Mantemos as cópias dos últimos 30 dias. A cópia externa (Backblaze, cifrada) corre depois de cada cópia do servidor: se passar de 36\u00A0horas sem correr, o selo fica amarelo e aparece um aviso no Painel e no sino. Teste a recuperação de vez em quando.</p></div></div>';
  const au = '<div class="card"><div class="card-h"><h2>' + ic('eye') + 'Registo de auditoria</h2><span class="hint">quem fez o quê · só o administrador vê</span><button class="btn sm" data-a="audit-csv">' + ic('download') + 'Descarregar</button></div><div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Data e hora</th><th>Quem</th><th>O quê</th></tr></thead><tbody>'
    + auditLog.slice(0, 30).map(a=>'<tr><td>' + esc(mailWhen(a.t)) + '</td><td>' + esc(a.who) + '</td><td>' + esc(a.what) + (a.detail ? ' <span class="muted">· ' + esc(a.detail) + '</span>' : '') + '</td></tr>').join('')
    + '</tbody></table></div><p class="hint" style="margin-top:8px">Mostra as últimas 30 ações. Ninguém, nem o administrador, pode editar ou apagar este registo.</p></div>';
  const estado = '<div class="card"><div class="card-h"><h2>' + ic('shield') + 'Estado da segurança</h2></div><div class="card-b">' + chk + '</div></div>';
  return {seguranca:'<div class="stack">' + estado + acc + '</div>', copias:'<div class="stack">' + bk + '</div>', auditoria:'<div class="stack">' + au + '</div>'};
}
function recModal(ch, email) {
  modal('<form data-form="recconfirm" data-ch="' + esc(ch) + '" novalidate><div class="modal-h"><h2>Confirmar o e-mail de recuperação</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p class="muted" style="margin-bottom:12px">Enviámos um código de 6 dígitos para <b>' + esc(email) + '</b>. O novo e-mail só passa a valer depois de o confirmar. O código é válido 15 minutos.</p>'
    + '<div class="field"><label for="rc-code">Código</label><input id="rc-code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>'
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Confirmar</button></div></form>');
  const i = $('#rc-code'); if (i)i.focus();
}
function myPassModal() {
  const me = state.user; if (!(me && me.admin)) return;
  modal('<form data-form="mypass" novalidate><div class="modal-h"><h2>Mudar a minha palavra-passe</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div class="field"><label for="mp-old">Palavra-passe atual</label><input id="mp-old" name="old" type="password" autocomplete="current-password"></div>'
    + '<div class="field"><label for="mp-new">Nova palavra-passe</label><input id="mp-new" name="new" type="password" autocomplete="new-password" placeholder="Mínimo de 10 caracteres"></div>'
    + '<div class="field"><label for="mp-new2">Repita a nova palavra-passe</label><input id="mp-new2" name="new2" type="password" autocomplete="new-password"></div>'
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
  const i = $('#mp-old'); if (i)i.focus();
}
const LOGIN_BRAND = '<div class="brand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.4 8.1L22.5 12l-8.1 2.4L12 22.5l-2.4-8.1L1.5 12l8.1-2.4z"/></svg>Enif <span>DOOH</span></div>';
function loginStep(step) {
  let body = '';
  if (step === 'forgot') {
    body = '<h1>Recuperar palavra-passe</h1><p class="muted">Só para o administrador. Os outros utilizadores pedem uma nova palavra-passe ao administrador.</p>'
      + '<form data-form="forgot" novalidate style="margin-top:18px"><div class="field"><label for="fg-email">E-mail da conta</label><input id="fg-email" name="email" type="email" autocomplete="username"></div><p class="err" id="form-err" role="alert"></p><button class="btn primary" type="submit">Enviar código</button> <button type="button" class="btn" data-a="login-back">Voltar</button></form>';
  } else if (step === 'forgotcode') {
    body = '<h1>Introduza o código</h1><p class="muted">Se este e-mail for o do administrador, enviámos um código de 6 dígitos, válido 15 minutos.</p>'
      + '<form data-form="forgotcode" novalidate style="margin-top:18px"><div class="field"><label for="fc-code">Código</label><input id="fc-code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div>'
      + '<div class="field"><label for="fc-new">Nova palavra-passe</label><input id="fc-new" name="new" type="password" autocomplete="new-password" placeholder="Mínimo de 10 caracteres"></div>'
      + '<div class="field"><label for="fc-new2">Repita a nova palavra-passe</label><input id="fc-new2" name="new2" type="password" autocomplete="new-password"></div>'
      + '<p class="err" id="form-err" role="alert"></p><button class="btn primary" type="submit">Guardar nova palavra-passe</button> <button type="button" class="btn" data-a="login-back">Cancelar</button></form>'
      ;
  } else if (step === 'twofa') {
    body = '<h1>Verificação em dois passos</h1><p class="muted">Enviámos um código de 6 dígitos para o seu e-mail.</p>'
      + '<form data-form="twofa" novalidate style="margin-top:18px"><div class="field"><label for="tf-code">Código</label><input id="tf-code" name="code" inputmode="numeric" maxlength="6" autocomplete="one-time-code"></div><label class="row-check" style="margin:0 0 12px"><input type="checkbox" name="remember" id="tf-rem"><span class="grow">Confiar neste dispositivo durante 30 dias <small class="muted" style="display:block">Neste navegador não voltamos a pedir o código. Não use em computadores partilhados.</small></span></label><p class="err" id="form-err" role="alert"></p><button class="btn primary" type="submit">Confirmar</button> <button type="button" class="btn" data-a="login-back">Cancelar</button></form>'
      ;
  }
  $('#login').innerHTML = '<div class="card login-card">' + LOGIN_BRAND + body + '</div>';
  const i = $('#login input:not([type=hidden])'); if (i)i.focus();
}
const bin = [];
const fileById = id=>contents.find(f=>f.id === id) || bin.find(f=>f.id === id);
const folderById = id=>folders.find(p=>p.id === id);
const campsOfFile = f=>campaigns.filter(c=>c.items.some(i=>i.f === f.id));

/* ---------- limpeza de conteúdos sem uso (as datas de caducidade vêm do servidor) ---------- */
const CLEAN_WARN = 30;
const leftDays = f=>f.exp ? dayDiff(parseISO(f.exp), today) : null;
const expiring = ()=>contents.filter(f=>{const n = leftDays(f); return n !== null && n <= CLEAN_WARN;}).sort((a, b)=>leftDays(a) - leftDays(b));
const binList = ()=>bin.slice();
const daysTxt = n=>n <= 0 ? 'hoje' : (n === 1 ? 'amanhã' : 'daqui a ' + n + ' dias');
function expLine(x, cG) {
  const n = leftDays(x); if (n === null || n > CLEAN_WARN) return '';
  return '<div class="pills"><span class="pill warn">Sem uso: apaga ' + daysTxt(n) + '</span>' + (cG ? '<button class="btn sm ghost" data-a="keep" data-id="' + x.id + '">Manter</button>' : '') + '</div>';
}
/* janela efetiva de um vídeo dentro da campanha (vazio = acompanha a campanha) */
/* intervalos efetivos de um vídeo: os dele (ou o seu h0–h1) cortados pelos da campanha */
function itemIvs(c, i) {
  const own = (i.ivs && i.ivs.length) ? i.ivs : [[isNil(i.h0) ? 0 : i.h0, isNil(i.h1) ? 24 : i.h1]], out = [];
  civs(c).forEach(function(cv) {own.forEach(function(o) {const a = Math.max(cv[0], o[0]), b = Math.min(cv[1], o[1]); if (b > a)out.push([a, b]);});});
  return out.sort((x, y)=>x[0] - y[0]);
}
/* janela de um vídeo (do primeiro início ao último fim); serve para ordenar */
const itemWin = (c, i)=>{const v = itemIvs(c, i); return v.length ? [v[0][0], v[v.length - 1][1]] : [c.h0, c.h0];};
/* dias efetivos de um vídeo (vazio = acompanha a campanha) */
/* vídeo cuja data de saída já passou: deixa de contar e sai da seleção da campanha */
const itemGone = i=>!!(i.d1 && i.d1 < today);
const liveItems = c=>c.items.filter(i=>!itemGone(i));
const itemDays = (c, i)=>[(i.d0 && i.d0 > c.start) ? i.d0 : c.start, (i.d1 && i.d1 < c.end) ? i.d1 : c.end];
/* vídeos ativos numa hora e dia, por ordem de entrada (dia, hora) e depois pela ordem da lista */
function itemsOn(c, h, d, sc) {
  return c.items.map(function(i, k) {return {i:i, k:k, v:itemIvs(c, i), w:itemWin(c, i), y:itemDays(c, i)};})
    .filter(function(x) {return inIvs(x.v, h) && (!d || (d >= x.y[0] && d <= x.y[1])) && (!sc || okFor(fileById(x.i.f), sc));})
    .sort(function(p, q) {return c.manual ? (p.k - q.k) : ((p.y[0] - q.y[0]) || (p.w[0] - q.w[0]) || (p.k - q.k));}).map(x=>x.i);
}
/* os vídeos de uma campanha alternam a cada passagem: A, B, C… e volta ao A; m = n.º da passagem */
/* «Vezes/min» de um vídeo maior que 1 repete-o na ronda, com as repetições espaçadas por igual: A, B, C, A, D, E, F */
const weightOf = i=>Math.max(1, Math.round(i.ppm || 1));
function itemList(c, h, d, sc) {
  const a = itemsOn(c, h, d, sc), m = a.length;
  if (!a.some(i=>weightOf(i) > 1)) return a;
  const ev = [];
  a.forEach(function(i, x) {const w = weightOf(i); for (let j = 0; j < w; j++)ev.push({i:i, pos:(x + j * m / w) % m, x:x, j:j});});
  ev.sort((p, q)=>(p.pos - q.pos) || (p.x - q.x) || (p.j - q.j));
  return ev.map(e=>e.i);
}
function itemOn(c, h, d, m, sc) {
  const a = itemList(c, h, d, sc); if (!a.length) return null;
  return isNil(m) ? a[0] : a[((m % a.length) + a.length) % a.length];
}
function winsOf(c, fid) {
  const its = c.items.filter(i=>!fid || i.f === fid);
  if (!c.items.length) return fid ? [] : civs(c).map(function(v) {return {a:v[0], b:v[1], f:null, d0:c.start, d1:c.end};});
  const out = [];
  its.forEach(function(i) {const k = itemDays(c, i); itemIvs(c, i).forEach(function(w) {out.push({a:w[0], b:w[1], f:i.f, d0:k[0], d1:k[1]});});});
  return out.filter(w=>w.b > w.a && w.d1 >= w.d0).sort((x, y)=>x.a - y.a);
}
/* troços do dia: em cada troço os mesmos vídeos estão ativos e dividem as passagens da campanha por igual */
const onAt = (c, d, h, sc)=>c.start <= d && c.end >= d && !pausedOn(c, d) && inIvs(civs(c), h) && c.items.length > 0 && itemsOn(c, h, d, sc).length > 0;
const names = ids=>ids.map(id=>'«' + campById(id).name + '»').join(', ');
/* horário do ecrã (liga/desliga, no mesmo dia) */
const sOn = s=>isNil(s.on) ? 0 : s.on, sOff = s=>isNil(s.off) ? 24 : s.off;
const screenOn = (s, h)=>h + 1 > sOn(s) && h < sOff(s);
const isOnNow = s=>hourNow >= sOn(s) && hourNow < sOff(s);
const always24 = s=>sOn(s) <= 0 && sOff(s) >= 24;
const onTxt = s=>s.onT || fmtHM(sOn(s)), offTxt = s=>s.offT || (sOff(s) >= 24 ? '23:59' : fmtHM(sOff(s)));
const schedTxt = s=>always24(s) ? 'Sempre ligado (24 h)' : 'ON ' + onTxt(s) + ' – ' + offTxt(s);
const untilTxt = s=>hourNow < sOn(s) ? 'liga às ' + onTxt(s) : 'liga amanhã às ' + onTxt(s);
function cfgOf(s, draft) {if (!s.order)s.order = []; return draft && s.draft ? s.draft : s;}
function playlistOf(s, draft) {
  const cf = cfgOf(s, draft);
  const valid = campaigns.filter(c=>statusOf(c) !== 'Terminada' && c.venues.indexOf(s.venue) > -1 && (!c.items.length || c.items.some(i=>okFor(fileById(i.f), s))));
  const ids = valid.map(c=>c.id), ord = cf.order.filter(id=>ids.indexOf(id) > -1);
  valid.slice().sort((a, b)=>(PRI[b.priority] || 1) - (PRI[a.priority] || 1) || a.start - b.start).forEach(function(c) {if (ord.indexOf(c.id) < 0)ord.push(c.id);});
  cf.order = ord;
  return ord.map(campById);
}
/* o que está em loop a uma dada hora: as campanhas em horário, pela ordem da playlist, até ao limite */
/* vezes que a campanha entra numa volta do loop: o maior «passagens por minuto» dos vídeos ativos */
function copiesOf(c, d, h, sc) {
  let k = Math.max(1, Math.ceil(c.ppm - 1e-9));
  if (c.items.length) {const a = itemsOn(c, h, d, sc); if (a.some(i=>weightOf(i) > 1))k = Math.max(k, a.reduce((t, i)=>t + weightOf(i), 0));}
  return Math.min(12, k);
}
/* repete cada campanha as vezes pedidas, distribuídas por igual ao longo da volta, pela ordem da playlist */
function spreadSeq(loop, cp) {
  const m = loop.length, ev = [];
  loop.forEach(function(c, i) {const k = cp[c.id] || 1; for (let j = 0; j < k; j++)ev.push({c:c, pos:(i + j * m / k) % m, i:i, j:j});});
  ev.sort((a, b)=>(a.pos - b.pos) || (a.i - b.i) || (a.j - b.j));
  return ev.map(e=>e.c);
}
/* tipo de negócio: campanhas do mesmo tipo não passam seguidas (conflito de interesses) */
const SECTORS = ['Imobiliária', 'Banca e seguros', 'Automóvel', 'Saúde e bem-estar', 'Restauração', 'Retalho e comércio', 'Turismo e viagens', 'Telecomunicações', 'Educação', 'Tecnologia', 'Energia', 'Eventos e cultura', 'Serviços profissionais'];
const secKey = c=>String(c.sector || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const secBad = (x, y)=>x !== y && secKey(x) !== '' && secKey(x) === secKey(y);
function secCost(a) {
  const n = a.length; let k = 0;
  for (let i = 0; i < n; i++) {const x = a[i], y = a[(i + 1) % n]; if (secBad(x, y))k += 100; else if (x === y && n > 1)k += 1;}
  return k;
}
/* troca de lugar as passagens mais próximas até deixar de haver campanhas do mesmo tipo seguidas (se for possível) */
function sectorFix(seq) {
  const n = seq.length;
  if (n < 3 || !seq.some(c=>secKey(c))) return seq;
  const a = seq.slice(); let cost = secCost(a);
  if (cost < 100) return a;
  for (let pass = 0; pass < n * 2 && cost >= 100; pass++) {
    let moved = false;
    for (let i = 0; i < n && cost >= 100; i++) {
      const j0 = (i + 1) % n;
      if (!secBad(a[i], a[j0])) continue;
      let done = false;
      for (let d = 1; d < n && !done; d++) {
        for (const j of [(j0 + d) % n, (j0 - d + n) % n]) {
          if (j === j0 || j === i) continue;
          const t = a[j0]; a[j0] = a[j]; a[j] = t;
          const c2 = secCost(a);
          if (c2 < cost) {cost = c2; moved = done = true; break;}
          a[j] = a[j0]; a[j0] = t;
        }
      }
    }
    if (!moved) break;
  }
  return a;
}
/* pares de campanhas do mesmo tipo que ficam seguidas (contando a volta seguinte) */
function secPairs(L) {
  const q = L.seq, n = q.length, out = [];
  if (n < 2) return out;
  for (let i = 0; i < n; i++) {
    const x = q[i], y = q[(i + 1) % n];
    if (secBad(x, y) && !out.some(p=>(p[0] === x && p[1] === y) || (p[0] === y && p[1] === x)))out.push([x, y]);
  }
  return out;
}
/* posições do loop: campanhas com o mesmo «share» ocupam uma só posição e alternam, uma por volta */
function isSlowSlot(sl) {return sl.length === 1 && !sl[0].share && sl[0].ppm > 0 && sl[0].ppm < 1 - 1e-9;}
function slotsOf(all, limit) {
  const loop = [], out = [], slots = [], gs = {}; let demand = 0;
  all.forEach(function(c) {
    const g = c.share || null;
    if (g && gs[g]) {gs[g].push(c); loop.push(c); return;}
    demand++;
    if (slots.length < limit) {const sl = [c]; slots.push(sl); if (g)gs[g] = sl; loop.push(c);}
    else {out.push(c); if (g)gs[g] = [];}
  });
  return {loop:loop, out:out, slots:slots, demand:demand};
}
const gcd = (a, b)=>b ? gcd(b, a % b) : a;
/* posição partilhada com mínimo: as passagens do grupo alternam entre as campanhas ativas (8, 9, 8, 9…), mesmo quando se repetem na mesma volta */
function gmAlt(sq, reps, slots, cp, v) {
  const out = sq.slice();
  slots.forEach(function(sl, i) {
    const k = cp[reps[i].id] || 1;
    if (k < 2 || sl.length < 2 || sl.some(c=>c.priority === 'Alta') || !sl.some(c=>+c.gmin > 0)) return;
    let a = 0;
    sq.forEach(function(c, j) {if (c === reps[i]) {out[j] = sl[(v * k + a) % sl.length]; a++;}});
  });
  return out;
}
/* posição partilhada com mínimo: as passagens do grupo ficam à mesma distância (em tempo) umas das outras ao longo da volta */
function gmSpread(seq, slots, cp) {
  let out = seq;
  slots.forEach(function(sl, si) {
    const k = cp[sl[0].id] || 1;
    if (k < 2 || sl.length < 2 || sl.some(c=>c.priority === 'Alta') || !sl.some(c=>+c.gmin > 0)) return;
    const mine = out.filter(c=>sl.indexOf(c) > -1), rest = out.filter(c=>sl.indexOf(c) < 0);
    if (!rest.length || mine.length < 2) return;
    const starts = []; let t = 0; rest.forEach(function(c) {starts.push(t); t += c.dur || 10;});
    starts.push(t);
    const at = mine.map(function(c, j) {
      const target = (j + (si % 2) * 0.5) * t / mine.length; let b = 0;
      starts.forEach(function(x, i) {if (Math.abs(x - target) < Math.abs(starts[b] - target))b = i;});
      return b;
    });
    const nw = [];
    rest.forEach(function(c, i) {at.forEach(function(b, j) {if (b === i)nw.push(mine[j]);}); nw.push(c);});
    at.forEach(function(b, j) {if (b === rest.length)nw.push(mine[j]);});
    if (secCost(nw) >= 100 && secCost(out) < 100) return;
    out = nw;
  });
  return out;
}
function loopFrom(list, limit, d, h, sc) {
  const all = list.filter(c=>onAt(c, d, h, sc)), S = slotsOf(all, limit), loop = S.loop, out = S.out, slots = S.slots;
  const cp0 = {}; loop.forEach(function(c) {cp0[c.id] = copiesOf(c, d, h, sc);});
  /* uma «ronda» tem tantas voltas quantas as precisas para todas as campanhas de cada posição partilhada passarem à vez */
  let per = Math.min(60, slots.reduce((a, sl)=>a / gcd(a, sl.length) * sl.length, 1)), on = ()=>true;
  const cheio = slots.length >= limit;
  const build = function(cp) {
    let seq = [], sp = null, sp5 = null; const occ = {};
    for (let v = 0; v < per; v++) {
      const act = slots.filter((sl, i)=>on(i, v)), reps = act.map(sl=>sl[v % sl.length]), sq = gmSpread(sectorFix(gmAlt(spreadSeq(reps, cp), reps, act, cp, v)), act, cp), sp0 = sq.length ? spotOf(sc) : null;
      if (sp0 && !cheio)sp = sp0;
      if (sp0 && cheio)sp5 = sp0;
      seq = seq.concat(sp0 && !cheio ? sq.concat([sp0]) : sq);
    }
    seq.forEach(function(c) {if (!c.house)occ[c.id] = (occ[c.id] || 0) + 1;});
    return {seq:seq, spot:sp, spot5:sp5, occ:occ, per:per, cycle:seq.reduce((a, c)=>a + c.dur, 0)};
  };
  /* prioridade Alta: cumpre as passagens por minuto pedidas, repetindo a campanha na volta o que for preciso (no máximo 12 vezes por volta) */
  const cp = Object.assign({}, cp0);
  /* mínimo do grupo (gmin): a posição partilhada passa pelo menos N vezes por minuto, à vez entre as campanhas ativas do grupo */
  const gm = slots.map(function(sl) {return {m:sl, need:sl.some(c=>c.priority === 'Alta') ? 0 : sl.reduce(function(a, c) {return Math.max(a, +c.gmin || 0);}, 0)};}).filter(g=>g.need > 0), inG = {};
  gm.forEach(function(g) {g.m.forEach(function(c) {inG[c.id] = 1;});});
  /* campanhas «lentas» (menos de 1 passagem por minuto, ex.: 1× a cada 5 min): não entram em todas as voltas, só nas que dão o intervalo pedido.
     A prioridade Alta arredonda para cima (nunca fica abaixo do contratado); as outras para o mais próximo. */
  const slowI = slots.map((sl, i)=>i).filter(i=>isSlowSlot(slots[i])), slowIds = {};
  if (slowI.length) {
    const per0 = per; on = (i)=>slowI.indexOf(i) < 0;
    const R0 = build(cp0), C0 = R0.cycle / per0, cut = R0.spot5 ? SPOT_GAP / (SPOT_GAP + R0.spot5.dur) : 1;
    if (C0 > 0) {
      const Ts = slowI.map(i=>60 / slots[i][0].ppm * cut);
      /* procura o número de voltas da ronda (múltiplo da base, até 60) que dá o intervalo mais certo; o intervalo conta com a duração real da volta */
      const fit = P=>{
        let ns = slowI.map(()=>0), C = C0;
        for (let it = 0; it < 8; it++) {
          const nn = slowI.map((i, x)=>Math.min(P, Math.max(1, slots[i][0].priority === 'Alta' ? Math.ceil(P * C / Ts[x] - 1e-9) : Math.round(P * C / Ts[x]))));
          C = C0 + slowI.reduce((a, i, x)=>a + (slots[i][0].dur || 10) * nn[x] / P, 0);
          const same = nn.join() === ns.join(); ns = nn; if (same) break;
        }
        return {P:P, ns:ns, err:Math.max.apply(null, ns.map((n, x)=>Math.abs(n * Ts[x] / (P * C) - 1)))};
      };
      let best = null;
      for (let P = per0; P <= 60 && (!best || best.err > 0.04); P += per0) {const f = fit(P); if (!best || f.err < best.err - 1e-9)best = f;}
      per = best.P; const ns = best.ns;
      const ap = {};
      slowI.forEach((i, x)=>{
        const n = ns[x]; ap[i] = {}; slowIds[slots[i][0].id] = 1;
        for (let j = 0; j < n; j++)ap[i][Math.floor((j + (x * 0.37) % 1) * per / n) % per] = 1;
      });
      on = (i, v)=>slowI.indexOf(i) < 0 || !!ap[i][v];
    } else on = ()=>true;
  }
  const alta = loop.filter(c=>c.priority === 'Alta' && !inG[c.id] && !slowIds[c.id]);
  let R = build(cp);
  for (let n = 0; (alta.length || gm.length) && n < 12 * (alta.length + gm.length); n++) {
    let worst = null, wr = 1, wg = null;
    alta.forEach(function(c) {const r = rateOf(c, R) / needOf(c, {copies:cp0}); if (r < 1 - 1e-9 && r < wr && cp[c.id] < 12) {wr = r; worst = c; wg = null;}});
    gm.forEach(function(g) {const r = gRateOf(g, R) / g.need; if (r < 1 - 1e-9 && r < wr && cp[g.m[0].id] < 12) {wr = r; wg = g; worst = null;}});
    if (wg) {wg.m.forEach(function(c) {cp[c.id]++;}); R = build(cp); continue;}
    if (!worst) break;
    cp[worst.id]++; R = build(cp);
  }
  return {gm:gm, all:all, loop:loop, out:out, seq:R.seq, spot:R.spot, spot5:R.spot5, copies:cp0, occ:R.occ, per:per, demand:S.demand, cycle:R.cycle};
}
function loopS(s, list, limit, d, h) {return screenOn(s, h) ? loopFrom(list, limit, d, h, s) : {all:[], loop:[], out:[], seq:[], copies:{}, occ:{}, per:1, demand:0, cycle:0};}
const spotCut = L=>L.spot5 ? SPOT_GAP / (SPOT_GAP + L.spot5.dur) : 1;
const rateOf = (c, L)=>L.cycle ? ((L.occ[c.id] || 1) * 60 / L.cycle) * spotCut(L) : 0;
const gRateOf = (g, L)=>L.cycle ? (g.m.reduce((a, c)=>a + (L.occ[c.id] || 0), 0) * 60 / L.cycle) * spotCut(L) : 0;
const inGm = (c, L)=>(L.gm || []).some(g=>g.m.indexOf(c) > -1);
const slowOf = L=>L.loop.filter(c=>!inGm(c, L) && needOf(c, L) * (c.ppm < 1 ? 0.9 : 1) > rateOf(c, L) + 1e-9);
const slowG = L=>(L.gm || []).filter(g=>gRateOf(g, L) < g.need - 1e-9);
const needOf = (c, L)=>Math.max(c.ppm, L.copies[c.id] > Math.ceil(c.ppm - 1e-9) ? L.copies[c.id] : 0);
function rateTxt(L) {
  const r = L.loop.map(c=>Math.round(rateOf(c, L) * 100) / 100);
  if (!r.length) return '0×';
  const a = Math.min.apply(null, r), b = Math.max.apply(null, r);
  return a === b ? fmtPpm(a) + '×' : fmtPpm(a) + '× a ' + fmtPpm(b) + '×';
}
/* porque é que uma campanha dentro do horário não está a passar em nenhum ecrã */
function noPlayWhy(c) {
  const sc = screensOf(c);
  if (!sc.length) return 'não há ecrãs nos locais escolhidos.';
  const ok = playScreens(c);
  if (!ok.length) return 'nenhum conteúdo é compatível com os ecrãs dos locais escolhidos.';
  if (ok.every(x=>x.status === 'novo')) return ok.length === 1 ? 'o ecrã ' + ok[0].id + ' ainda não ligou à plataforma. Começa a passar quando o player ligar; a ordem já se pode ver em «Pré-visualizar», na ficha do ecrã.' : 'os ecrãs ainda não ligaram à plataforma. Começam a passar quando o player ligar; a ordem já se pode ver em «Pré-visualizar», na ficha de cada ecrã.';
  if (ok.every(x=>x.status === 'offline' || x.status === 'fora' || x.status === 'novo')) return ok.length === 1 ? 'o ecrã ' + ok[0].id + ' está sem ligação à plataforma. Pode continuar a passar o que tem guardado; só se confirma quando voltar.' : 'os ecrãs estão sem ligação à plataforma. Podem continuar a passar o que têm guardado; só se confirma quando voltarem.';
  if (ok.every(x=>!isOnNow(x))) return 'os ecrãs estão desligados a esta hora.';
  return 'ficou fora do limite de campanhas em simultâneo dos ecrãs.';
}
/* comprovativo: o ecrã repõe só 1 ou 2 conteúdos da biblioteca que servem neste ecrã (mesma resolução ou proporção), no máximo 2 minutos, para filmar o vídeo de prova.
   Tudo o resto pausa (incluindo o spot da Enif). As passagens não contam nos relatórios. */
const PROOF_MAX = 120;
function proofOf(s) {
  const p = s.proof;
  return p && Date.now() < p.localUntil ? p : null;
}
function proofBar(s) {
  const p = proofOf(s); if (!p) return '';
  const left = Math.max(0, Math.ceil((p.localUntil - Date.now()) / 1000));
  return '<div class="pl-draft proof-bar">' + ic('alert') + '<p><b>A gravar comprovativo.</b> Só passa ' + p.files.map(id=>'«' + esc((fileById(id) || {name:id}).name) + '»').join(' e ') + '. Tudo o resto está em pausa, incluindo o spot da Enif. Termina em <b class="proof-cd" data-id="' + s.id + '">' + fmtMS(left) + '</b>.</p>'
    + (can('playlist.gerir') ? '<button class="btn sm" data-a="proof-stop" data-id="' + s.id + '">Terminar já</button>' : '') + '</div>';
}
const fmtMS = n=>Math.floor(n / 60) + ':' + pad(n % 60);
function proofLogHtml(s) {
  const L = s.proofLog || []; if (!L.length) return '';
  return '<details class="proof-log"><summary class="sec-t">Comprovativos gravados <small>(' + Math.min(L.length, 5) + ')</small></summary>' + L.slice(0, 5).map(x=>'<div class="pl-warn info">' + ic('check') + '<span><b>' + esc(dFull.format(new Date(x.t))) + ' ' + esc(fmtHM(new Date(x.t).getHours() + new Date(x.t).getMinutes() / 60)) + '</b> · ' + x.files.map(esc).join(' e ') + ' · ' + x.secs + '\u00A0s · por ' + esc(x.by) + '. <span class="muted">Não conta nos relatórios.</span></span></div>').join('') + '</details>';
}
function proofModal(id) {
  const s = screens.find(x=>x.id === id); if (!s || !guard('playlist.gerir')) return;
  if (s.status === 'offline' || s.status === 'fora' || s.status === 'novo') {toast('O ecrã não está online. Só se pode gravar com o ecrã ligado.'); return;}
  if (!proofFiles(s).fs.length) {toast('Não há conteúdos na biblioteca que sirvam neste ecrã.'); return;}
  modal('<form data-form="proof" data-id="' + id + '" novalidate><div class="modal-h"><div><h2>Gravar comprovativo</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · ' + esc(s.res || '') + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div class="field"><span class="lab">Conteúdos a repor (1 ou 2)</span><input type="search" id="pr-q" class="pr-q" placeholder="Pesquisar conteúdo pelo nome" autocomplete="off" aria-label="Pesquisar conteúdo pelo nome"><div id="pr-files" class="pr-files">' + proofFiles(s).html + '</div><p class="hint" id="pr-none" hidden>Nenhum conteúdo com esse nome.</p><span class="hint">Aparecem todos os conteúdos da biblioteca que passam neste ecrã. Os que não servem (outra resolução ou proporção) não aparecem.</span></div>'
    + '<div class="field"><label for="pr-secs">Durante quanto tempo (máximo 2 minutos)</label><select id="pr-secs" name="secs"><option value="30">30 segundos</option><option value="60">1 minuto</option><option value="90">1 minuto e 30</option><option value="120" selected>2 minutos</option></select></div>'
    + '<div class="pl-warn">' + ic('alert') + '<span>Enquanto grava, o ecrã passa <b>só</b> o que escolher. Todo o resto pausa, incluindo o spot da Enif, e volta ao normal sozinho no fim do tempo (ou ao carregar em «Terminar já»). <b>Estas passagens não contam nos relatórios.</b></span></div>'
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Começar a gravar</button></div></form>');
}
function proofFiles(s) {
  const fs = contents.filter(f=>f.ready !== false && okFor(f, s));
  return {fs:fs, html:fs.map(f=>'<label class="row-check"><input type="checkbox" name="file" value="' + f.id + '" data-a-change="proof-pick"><span class="grow">' + esc(f.name) + '</span><small class="muted">' + esc(f.type) + (f.res ? ' · ' + esc(f.res) : '') + '</small></label>').join('')};
}
function playingOn(s) {
  const pf = proofOf(s);
  if (pf) return [];
  if (s.status === 'offline' || s.status === 'fora' || s.status === 'novo' || !isOnNow(s)) return [];
  return loopFrom(playlistOf(s, false), s.limit, today, Math.floor(hourNow), s).loop;
}
/* campanhas cujas passagens ficam seguidas na volta (contando a volta seguinte), quando há outras campanhas para as separar */
function adjOf(L) {
  const q = L.seq, n = q.length, out = [];
  if (L.loop.length < 2 || n < 2) return out;
  for (let i = 0; i < n; i++) {const c = q[i]; if (q[(i + 1) % n] === c && out.indexOf(c) < 0)out.push(c);}
  return out;
}
function screenIssues(s, draft, all) {
  if (s.status === 'novo') return [];
  const cf = cfgOf(s, draft), list = playlistOf(s, draft), lim = cf.limit;
  if (!list.length) return [];
  const ds = [today];
  list.forEach(function(c) {if (c.start > today && dayDiff(c.start, today) <= 90 && !ds.some(x=>dayDiff(x, c.start) === 0))ds.push(c.start);});
  const rows = [];
  for (let h = 0; h < 24; h++) {
    let best = null;
    ds.forEach(function(d) {const L = loopS(s, list, lim, d, h); if (!best || L.demand > best.L.demand)best = {L:L, d:d};});
    const L = best.L; let kind = null, ids = [];
    const pend = L.all.filter(c=>c.autoVaga && !c.autoDone).length;   /* campanhas que já aceitaram uma vaga extra no dia de entrada */
    if (L.demand > lim + pend) {kind = 'limit'; ids = L.all.map(c=>c.id);}
    else if (slowOf(L).length || slowG(L).length) {kind = 'ppm'; ids = L.loop.map(c=>c.id);}
    else if (secPairs(L).length) {kind = 'sec'; ids = L.loop.map(c=>c.id);}
    else if (adjOf(L).length) {kind = 'adj'; ids = L.loop.map(c=>c.id);}
    else if (lim > 1 && L.demand === lim) {kind = 'full'; ids = L.all.map(c=>c.id);}
    rows.push(kind ? {h:h, kind:kind, ids:ids, L:L} : null);
  }
  const out = [];
  rows.forEach(function(r) {
    if (!r) return;
    const last = out[out.length - 1], key = r.ids.join();
    if (last && last.kind === r.kind && last.h1 === r.h && last.key === key) {last.h1 = r.h + 1; return;}
    out.push({kind:r.kind, h0:r.h, h1:r.h + 1, key:key, ids:r.ids, L:r.L, limit:lim, sev:(r.kind === 'full' || r.kind === 'adj') ? 'info' : 'warn'});
  });
  out.forEach(function(i) {
    i.ik = 'iss-' + s.id + '-' + i.kind + '-' + i.h0 + '-' + i.h1 + '-' + i.ids.slice().sort().join('+');
    i.canIgn = i.kind === 'ppm' || i.kind === 'adj' || i.kind === 'full';
    i.ign = i.canIgn && (!!state.dismissed[i.ik] || (i.kind === 'ppm' && !!s.fewAck && i.ids.some(id=>s.fewAck[id] === iso(today))));   // quem aceitou a vaga extra já sabe que passa menos vezes por minuto, só nesse dia
  });
  return all ? out : out.filter(i=>!i.ign);
}
function issueText(i) {
  const when = 'Entre as ' + i.h0 + 'h e as ' + i.h1 + 'h';
  if (i.kind === 'limit') return when + ' passam ' + i.L.all.length + ' campanhas' + (i.L.demand < i.L.all.length ? ' em ' + i.L.demand + ' posições' : '') + ' (' + names(i.ids) + ') e o limite é ' + i.limit + '. Ficam de fora: ' + names(i.L.out.map(c=>c.id)) + '.';
  if (i.kind === 'ppm') {
    const slow = slowOf(i.L);
    return when + ' o loop dura ' + i.L.cycle + '\u00A0s' + (i.L.spot ? ' (com o spot da Enif)' : '') + ', por isso ' + slow.map(function(c) {const r = Math.round(rateOf(c, i.L) * 100) / 100; return '«' + c.name + '» passa ' + fmtPpm(r) + (r === 1 ? ' vez' : ' vezes') + ' por minuto' + (c.share ? ' (partilha a posição com outras campanhas)' : '') + (c.priority === 'Alta' ? ' (mesmo com prioridade Alta e repetida o máximo de vezes, não chega)' : '') + ' (pedido: ' + fmtPpm(needOf(c, i.L)) + ')';}).concat(slowG(i.L).map(function(g) {const r = Math.round(gRateOf(g, i.L) * 100) / 100; return 'a posição partilhada de ' + g.m.map(c=>'«' + c.name + '»').join(', ') + ' passa ' + fmtPpm(r) + (r === 1 ? ' vez' : ' vezes') + ' por minuto (mínimo do grupo: ' + g.need + ')';})).join('; ') + '.';
  }
  if (i.kind === 'sec') {
    const ps = secPairs(i.L), k = secKey(ps[0][0]), oth = i.L.loop.filter(c=>secKey(c) !== k).length;
    return when + ' ' + ps.map(p=>'«' + p[0].name + '» e «' + p[1].name + '» (' + (p[0].sector || '').trim() + ')').join('; ') + ' ficam seguidas, porque neste ecrã só há ' + oth + (oth === 1 ? ' campanha de outro tipo' : ' campanhas de outros tipos') + ' para as separar. Se quiser, mude a ordem ou acrescente campanhas.';
  }
  if (i.kind === 'adj') {const a = adjOf(i.L); return when + ' as passagens de ' + names(a.map(c=>c.id)) + ' ficam seguidas, porque neste ecrã só há ' + i.L.loop.length + ' campanhas para as separar. Se quiser, mude a ordem ou acrescente campanhas.';}
  return when + ' o ecrã está no limite (' + i.limit + ' de ' + i.limit + ' campanhas).';
}
function limitFix(i) {
  if (i.kind !== 'limit') return 0;
  const n = i.L.demand, sum = i.L.all.reduce((a, c)=>a + c.dur, 0);
  return (n <= 20 && sum <= 60) ? n : 0;
}
const hasConf = s=>screenIssues(s, false).some(i=>i.sev === 'warn');
function allIssues() {
  const g = {};
  screens.forEach(function(s) {
    screenIssues(s, false).forEach(function(i) {
      if (i.sev !== 'warn') return;
      const k = s.venue + '|' + i.kind + '|' + i.h0 + '|' + i.h1 + '|' + i.key + '|' + i.limit;
      (g[k] = g[k] || {i:i, venue:s.venue, screens:[]}).screens.push(s);
    });
  });
  return Object.keys(g).map(k=>g[k]);
}
/* sugestões do painel: o que pede atenção primeiro (datas), depois oportunidades */
const SOON = 2;   // dias de antecedência dos avisos de início e de saída de vídeo
const END_WARN = 7;   // aviso de fim de campanha: uma semana antes (software e e-mail ao comercial)
const FINAL_MS = 24 * 3600 * 1000;   // o aviso do relatório final desaparece 24 h depois de aparecer
const whenTxt = function(d) {const n = dayDiff(d, today); return n <= 0 ? 'hoje' : (n === 1 ? 'amanhã' : 'em ' + n + ' dias (' + dShort.format(d) + ')');};
/* calendário Google (só leitura): lê apenas os eventos cujo título tem a palavra definida; avisa 48 h antes */
const CAL_WARN_H = 48;
const calTime = new Intl.DateTimeFormat('pt-PT', {weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
/* eventos vindos do servidor (GET /api/calendar): só os que têm a palavra, ainda não lidos e dentro das 48 h avisam */
let calAt = 0;
async function calLoad() {
  if (!state.user) return;
  calAt = Date.now();
  try {
    state.cal = await api('GET', '/api/calendar');
    if (state.view === 'painel' && !typing()) render();
  } catch (e) {/* sem ação */}
}
function calList() {
  const c = state.cal, n = Date.now(), lim = (c ? c.warnHours : CAL_WARN_H) * 3600000;
  const all = (c ? c.events : []).filter(e=>e.at > n).map(e=>({id:e.id, t:e.title, d:e.desc, at:new Date(e.at), read:e.read}));
  return {warn:all.filter(e=>e.at.getTime() - n <= lim && !e.read), later:all.filter(e=>e.at.getTime() - n > lim)};
}
const calShort = new Intl.DateTimeFormat('pt-PT', {weekday:'short', day:'numeric', month:'numeric', hour:'2-digit', minute:'2-digit'});
function calCard() {
  const L = calList(), adm = can('ecras.gerir');
  const body = L.warn.length ? L.warn.map(function(e) {
    const hrs = Math.max(1, Math.round((e.at.getTime() - Date.now()) / 3600000)), op = !!state.calOpen[e.id];
    return '<div class="cal-row"><div class="cal-top"><button class="cal-plus" data-a="cal-open" data-id="' + e.id + '" aria-expanded="' + op + '" aria-label="' + (op ? 'Esconder' : 'Ver') + ' detalhes do evento">' + (op ? '−' : '+') + '</button><div class="grow"><b>Verificar Evento</b><span class="muted"> · ' + esc(calShort.format(e.at)) + '</span></div><button class="btn sm ghost" data-a="cal-read" data-id="' + e.id + '">Lida</button></div>'
      + (op ? '<div class="cal-det"><div><b>' + esc(e.t) + '</b></div><div class="muted">' + esc(calTime.format(e.at)) + ' · daqui a ' + hrs + '\u00A0h</div>' + (e.d ? '<div>' + esc(e.d) + '</div>' : '') + '</div>' : '') + '</div>';
  }).join('') : '<div class="muted">' + (!state.cal ? 'A ler o calendário…' : (state.cal.configured ? 'Sem eventos a verificar.' : 'Calendário ainda não ligado.')) + '</div>';
  const c = state.cal, info = '<p class="hint cal-info">' + (c && !c.configured ? 'O administrador liga-o escrevendo o endereço secreto do Google Calendar no enif-config.json.' : 'Lê só eventos com «' + esc(c ? c.kw : '') + '». Avisa ' + CAL_WARN_H + '\u00A0h antes' + (L.later.length ? ' · mais ' + L.later.length + ' à frente' : '') + '.') + (c && c.error ? ' <b>Não foi possível ler o calendário: ' + esc(c.error) + '</b>' : '') + '</p>';
  const ctl = adm && state.cal && state.cal.configured ? '<div class="cal-kw"><label for="cal-kw">Palavra</label><input id="cal-kw" type="text" value="' + esc(state.cal ? state.cal.kw : '') + '" data-a-change="cal-kw"></div>' : '';
  return '<div class="card cal-card"><div class="card-h"><h2>' + ic('calendar') + 'Calendário' + (L.warn.length ? ' <span class="pill warn">' + L.warn.length + '</span>' : '') + '</h2></div><div class="card-b">' + body + info + ctl + '</div></div>';
}
function suggestions() {
  const list = [], G = allIssues(), dis = state.dismissed, now = Date.now();
  const push = function(o) {if (!dis[o.id])list.push(o);};
  campaigns.forEach(function(c) {
    const st = statusOf(c), n = dayDiff(c.start, today);
    if (st !== 'Terminada' && n >= 0 && n <= SOON) {
      let why = null;
      if (!c.items.length)why = 'ainda não tem conteúdos. Peça-os a ' + c.client + '.';
      else {
        const first = c.items.map(i=>itemDays(c, i)[0]).reduce((a, b)=>a < b ? a : b);
        if (dayDiff(first, c.start) > 0)why = 'o primeiro vídeo só entra a ' + dShort.format(first) + '. Até lá a campanha não tem o que passar.';
      }
      if (why)push({id:'start-' + c.id + '-' + iso(c.start), kind:'start', ord:0, c:c, n:n, why:why});
    }
    if (st === 'Ativa') {
      const e = dayDiff(c.end, today);
      if (e >= 0 && e <= END_WARN)push({id:'end-' + c.id + '-' + iso(c.end), kind:'end', ord:1, c:c, n:e});
      c.items.forEach(function(it) {
        if (!it.d1 || !(it.d1 < c.end)) return;
        const v = dayDiff(it.d1, today);
        if (v < 0 || v > SOON) return;
        const left = c.items.filter(x=>x !== it && itemDays(c, x)[1] > it.d1).length;
        push({id:'vend-' + c.id + '-' + it.f + '-' + iso(it.d1), kind:'vend', ord:1, c:c, f:fileById(it.f), d1:it.d1, left:left});
      });
    }
    if (st === 'Terminada' && dayDiff(today, c.end) <= SOON && !state.finalDone[c.id]) {
      const seen = state.finalSeen[c.id] || (state.finalSeen[c.id] = now);
      if (now - seen <= FINAL_MS)push({id:'final-' + c.id, kind:'final', ord:2, c:c, ago:dayDiff(today, c.end)});
    }
  });
  if (state.fewMin > 0) {
    const g = {};
    screens.forEach(function(s) {
      if (s.status === 'novo') return;
      const n = playlistOf(s, false).filter(c=>statusOf(c) === 'Ativa' && c.items.length > 0).length;
      if (n >= state.fewMin) return;
      const k = s.venue + '|' + n; (g[k] = g[k] || {venue:s.venue, n:n, screens:[]}).screens.push(s);
    });
    Object.keys(g).forEach(function(k) {push({id:'few-' + k + '-' + state.fewMin, kind:'few', ord:3, venue:g[k].venue, n:g[k].n, screens:g[k].screens});});
  }
  const exp = expiring();
  if (exp.length && can('conteudos.gerir'))push({id:'clean-' + exp.length + '-' + exp[0].id, kind:'clean', ord:3, list:exp});
  campaigns.filter(c=>statusOf(c) !== 'Terminada' && !G.some(x=>x.i.ids.indexOf(c.id) > -1))
    .map(c=>({c:c, b:bestShift(c, 2)})).filter(o=>o.b.gain >= 0.05).sort((p, q)=>q.b.gain - p.b.gain)
    .forEach(function(o) {push({id:'op-' + o.c.id + '-' + o.c.h0, kind:'optimize', ord:4, c:o.c, b:o.b});});
  return list.map((o, k)=>({o:o, k:k})).sort((a, b)=>a.o.ord - b.o.ord || a.k - b.k).map(x=>x.o);
}
/* ---------- notificações ---------- */
const NT = [
  ['alert', 'Ecrã sem ligação ou com falhas', 'ecras.ver', true],
  ['pred', 'Manutenção preditiva (IA)', 'ecras.ver', false],
  ['under', 'Campanha abaixo do contratado', 'campanhas.ver', true],
  ['start', 'Campanha a começar sem estar pronta', 'campanhas.ver', true],
  ['end', 'Campanha a terminar', 'campanhas.ver', true],
  ['vend', 'Vídeo a sair da campanha', 'campanhas.ver', true],
  ['final', 'Relatório final disponível', 'relatorios.ver', true],
  ['few', 'Ecrãs com poucas campanhas', 'ecras.ver', false],
  ['optimize', 'Sugestões de audiência', 'campanhas.ver', false],
  ['mail', 'Envio do relatório final ao comercial', 'relatorios.ver', true],
  ['weekly', 'Resumo semanal da plataforma (segundas, 8h)', 'admin', false]
];
const NCH = [['app', 'Computador', 'monitor'], ['email', 'E-mail', 'mail']];
const NSEC = 1000 * 60;
function np(u) {
  if (!u.notif) {
    const t = {}; NT.forEach(n=>{t[n[0]] = {app:n[3], email:n[0] === 'alert' || n[0] === 'under' || n[0] === 'weekly', sms:false};});
    u.notif = {types:t, email:u.email, phone:'', inbox:[], sent:[], seen:{}};
  }
  NT.forEach(n=>{if (!u.notif.types[n[0]])u.notif.types[n[0]] = {app:n[3], email:n[0] === 'alert' || n[0] === 'under' || n[0] === 'weekly', sms:false};});   // tipos novos para quem já tinha preferências guardadas
  return u.notif;
}
const permState = function() {try {return typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;} catch (e) {return 'unsupported';}};
function deskNotify(title, body, tag) {
  try {if (permState() === 'granted') {new Notification(title, {body:body, tag:tag || 'enif', icon:'icon-192.png'}); return true;}} catch (e) {/* sem ação */}
  return false;
}

/* ---------- avisos push: chegam ao computador mesmo com a página fechada e sem sessão iniciada ---------- */
state.push = state.push || 'unknown';
let pushChecking = false, pushHealed = false;
const pushSupported = ()=>'serviceWorker' in navigator && 'PushManager' in window && typeof Notification !== 'undefined';
function pushLabel() {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? 'Edge' : (/Firefox\//.test(ua) ? 'Firefox' : (/Chrome\//.test(ua) ? 'Chrome' : (/Safari\//.test(ua) ? 'Safari' : 'Navegador')));
  const o = /Windows/.test(ua) ? 'Windows' : (/Mac OS X/.test(ua) ? 'macOS' : (/Android/.test(ua) ? 'Android' : (/Linux/.test(ua) ? 'Linux' : '')));
  return b + (o ? ' em ' + o : '');
}
function pushBlock() {
  const u = state.user, s = state.push || 'unknown';
  if (!u || !u.admin) return '<p class="nsec">Avisos com a página fechada</p><p class="hint">Só o administrador recebe estes avisos.</p>';
  const pill = {unknown:['warn', 'A verificar…'], busy:['warn', 'A ativar…'], on:['ok', 'Ativos neste computador'], off:['warn', 'Desligados neste computador'], denied:['bad', 'Bloqueados pelo browser'], unsupported:['warn', 'Este browser não permite']}[s] || ['warn', 'A verificar…'];
  const btn = s === 'off' ? '<button class="btn sm primary" data-a="push-on">Ativar neste computador</button>' : (s === 'on' ? '<button class="btn sm" data-a="push-test">Enviar teste</button><button class="btn sm ghost" data-a="push-off">Desativar</button>' : '');
  const hint = s === 'denied' ? 'O browser bloqueou os avisos desta página. Desbloqueie-os nas definições do site (o cadeado ao lado do endereço) e volte aqui.'
    : (s === 'unsupported' ? 'Este browser não suporta avisos com a página fechada. Use o Chrome, o Edge ou o Safari mais recentes.'
      : 'Recebe os avisos importantes (ecrã sem ligação, campanha abaixo do contratado, disco e cópia de segurança) neste computador, mesmo sem a Enif aberta e sem sessão iniciada. O browser tem de estar a correr (pode estar minimizado). Cada computador ativa-se à parte.');
  return '<p class="nsec">Avisos com a página fechada</p><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><span class="pill ' + pill[0] + ' dot">' + pill[1] + '</span>' + btn + '</div><p class="hint" style="margin-top:8px">' + hint + '</p>';
}
const pushRedraw = ()=>{if (state.notifTab === 'pref' && document.querySelector('#modal-root .ntabs'))notifModal('pref');};
const b64uBytes = s=>{const r = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++)a[i] = r.charCodeAt(i); return a;};
async function pushRefresh() {
  const before = state.push;
  if (!pushSupported()) state.push = 'unsupported';
  else if (Notification.permission === 'denied') state.push = 'denied';
  else {
    try {
      const reg = await navigator.serviceWorker.getRegistration(), sub = reg ? await reg.pushManager.getSubscription() : null;
      state.push = sub ? 'on' : 'off';
      if (sub && !pushHealed && state.user && state.user.admin) {pushHealed = true; api('POST', '/api/push/subscribe', {sub:sub.toJSON(), label:pushLabel()}).catch(function() {/* sem ação */});}   // se o servidor perdeu o registo, volta a guardá-lo
    } catch (e) {state.push = 'off';}
  }
  return state.push !== before;
}
function pushSync() {
  if (pushChecking) return;
  pushChecking = true;
  pushRefresh().then(function(changed) {pushChecking = false; if (changed)pushRedraw();}, function() {pushChecking = false;});
}
async function pushEnable() {
  state.push = 'busy'; pushRedraw();
  try {
    if (Notification.permission !== 'granted') {
      const p = await Notification.requestPermission();
      if (p !== 'granted') {state.push = p === 'denied' ? 'denied' : 'off'; pushRedraw(); return;}
    }
    const reg = await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready;
    const key = (await api('GET', '/api/push/key')).key;
    let sub = await reg.pushManager.getSubscription();
    if (sub && sub.options && sub.options.applicationServerKey && b64uBytes(key).join() !== new Uint8Array(sub.options.applicationServerKey).join()) {await sub.unsubscribe(); sub = null;}
    if (!sub)sub = await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:b64uBytes(key)});
    await api('POST', '/api/push/subscribe', {sub:sub.toJSON(), label:pushLabel()});
    state.push = 'on'; pushHealed = true; toast('Avisos ativados neste computador.');
  } catch (e) {state.push = 'off'; toast('Não foi possível ativar os avisos: ' + e.message);}
  pushRedraw();
}
async function pushDisable() {
  try {
    const reg = await navigator.serviceWorker.getRegistration(), sub = reg ? await reg.pushManager.getSubscription() : null;
    if (sub) {const ep = sub.endpoint; await sub.unsubscribe(); await api('POST', '/api/push/unsubscribe', {endpoint:ep});}
    state.push = 'off'; toast('Avisos desativados neste computador.');
  } catch (e) {toast('Não foi possível desativar: ' + e.message);}
  pushRedraw();
}
async function pushTest() {
  try {
    const r = await api('POST', '/api/push/test', {});
    toast(r.sent ? 'Aviso de teste enviado. Deve aparecer daqui a uns segundos.' : 'O servidor não conseguiu enviar o teste. Desative e volte a ativar os avisos neste computador.');
  } catch (e) {toast(e.message);}
}
const unesc = t=>t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
/* avisos do mesmo tipo agrupados (2 ou mais): a central não fica cheia do mesmo problema; abre-se a lista e resolve-se um a um */
const GRP = {
  off:{ti:n=>n + ' ecrãs sem ligação', tx:'Carregue para escolher o ecrã que quer ver.', by:'screen', btn:'Escolher ecrã'},
  fail:{ti:n=>'Falhas de reprodução em ' + n + ' ecrãs', tx:'Mais de 5 % das reproduções das últimas 2 h falharam. Carregue para escolher o ecrã.', by:'screen', btn:'Escolher ecrã'},
  rb:{ti:n=>'Reinícios a mais em ' + n + ' ecrãs', tx:'O player reiniciou várias vezes nas últimas 24 h. Carregue para escolher o ecrã.', by:'screen', btn:'Escolher ecrã'},
  disk:{ti:n=>'Disco quase cheio em ' + n + ' ecrãs', tx:'Pouco espaço livre no PC destes ecrãs. Carregue para escolher o ecrã.', by:'screen', btn:'Escolher ecrã'},
  vf:{ti:n=>'Vídeos a falhar em ' + n + ' campanhas', tx:'Carregue para ver campanha a campanha.', by:'camp', btn:'Escolher campanha'},
  under:{ti:n=>n + ' campanhas abaixo do contratado', tx:'Carregue para ver campanha a campanha.', by:'camp', btn:'Escolher campanha'}
};
const grpType = a=>{const m = /^(off|fail|rb|disk|vf|under)-/.exec(a.id || ''); return m ? m[1] : '';};
/* um ecrã sem ligação já explica as campanhas «abaixo do contratado» desse ecrã; falhas de reprodução de um ecrã já explicam os vídeos a falhar só nele.
   Esses avisos juntam-se ao do ecrã («Afeta 3 campanhas: …») em vez de aparecerem à parte. */
function absorbedOf(a) {
  const t = grpType(a); if (t !== 'off' && t !== 'fail') return [];
  return alerts.filter(function(x) {
    if (x.screen !== a.screen) return false;
    return t === 'off' ? (grpType(x) === 'under' && /sem sinal/.test(x.detail || '')) : (grpType(x) === 'vf' && x.nScr === 1);
  });
}
function shownAlerts() {
  const gone = {};
  alerts.forEach(function(a) {absorbedOf(a).forEach(function(x) {gone[x.id] = 1;});});
  return alerts.filter(a=>!gone[a.id]).map(function(a) {
    const ab = absorbedOf(a); if (!ab.length) return a;
    const names = ab.map(x=>{const c = x.camp ? campById(x.camp) : null; return c ? '«' + c.name + '»' : '';}).filter(Boolean);
    return Object.assign({}, a, {detail:a.detail + ' ' + (grpType(a) === 'off' ? 'Afeta ' : 'Campanhas com vídeos a falhar neste ecrã: ') + (grpType(a) === 'off' ? ab.length + (ab.length === 1 ? ' campanha' : ' campanhas') + (names.length ? ': ' + names.join(', ') : '') : names.join(', ')) + '.'});
  });
}
/* resolver um aviso resolve também os que ele absorveu (as campanhas «abaixo do contratado» por causa desse ecrã) */
function resolveAlerts(list) {
  const ids = {};
  list.forEach(function(a) {ids[a.id] = 1; absorbedOf(a).forEach(function(x) {ids[x.id] = 1;});});
  Object.keys(ids).forEach(function(id) {extraOps.push({op:'del', coll:'alerts', id:id});});
  alerts = alerts.filter(a=>!ids[a.id]);
}
function alertGroups() {
  const by = {}, out = [], alerts = shownAlerts();
  alerts.forEach(function(a) {const t = grpType(a); if (t)(by[t] = by[t] || []).push(a);});
  alerts.forEach(function(a) {
    const t = grpType(a), g = t && by[t].length > 1 ? by[t] : null;
    if (!g) {out.push({one:a}); return;}
    if (g.done) return; g.done = true;
    const key = t + '-' + g.map(x=>x.id).sort().join('|');
    out.push({grp:true, type:t, items:g, id:'grp-' + t, key:key, sev:g.some(x=>x.sev === 'bad') ? 'bad' : 'warn', title:GRP[t].ti(g.length), detail:GRP[t].tx, time:g[0].time || ''});
  });
  return out;
}
function alertGrpModal(t) {
  const g = shownAlerts().filter(a=>grpType(a) === t), def = GRP[t]; if (!def) return;
  if (!g.length) {closeModal(); return;}
  const cSee = can('ecras.ver'), cRes = can('alertas.resolver');
  const rows = g.map(function(a) {
    const s = screens.find(x=>x.id === a.screen), c = a.camp ? campById(a.camp) : null;
    const head = def.by === 'camp' ? esc(c ? c.name : a.title) + (s ? ' · <span class="muted" style="font-weight:500">' + esc(s.venue) + ', ' + esc(s.spot) + '</span>' : '') : esc(s ? s.venue : a.screen) + (s ? ' · <span class="muted" style="font-weight:500">' + esc(s.spot) + ' · ' + esc(s.id) + '</span>' : '');
    const acts = (cSee && s ? '<button class="btn sm" data-a="open-screen" data-id="' + s.id + '">Ver ecrã</button>' : '') + (c && can('campanhas.ver') ? '<button class="btn sm" data-a="edit-camp" data-id="' + c.id + '">Ver campanha</button>' : '') + (cRes ? '<button class="btn sm ghost" data-a="grp-resolve-one" data-t="' + t + '" data-id="' + a.id + '">' + ic('check') + 'Resolvido</button>' : '');
    return '<div class="item"><span class="ico ' + a.sev + '">' + ic(a.sev === 'bad' ? 'off' : 'alert', '') + '</span><div class="grow"><div class="title">' + head + '</div><div class="muted">' + esc(a.detail) + '</div><div class="acts">' + acts + '</div></div></div>';
  }).join('');
  modal('<div class="modal-h"><div><h2>' + esc(def.ti(g.length)) + '</h2><p class="muted">' + (def.by === 'camp' ? 'Escolha a campanha que quer ver e corrigir.' : 'Escolha o ecrã que quer ver e corrigir.') + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + rows + '</div>');
}
function feed() {
  const out = [];
  suggestions().forEach(function(g) {
    const h = sugHtml(g, false, false, false);
    const m = /class="title">(.*?)<\/div><div class="muted">(.*?)<\/div>/.exec(h);
    if (m)out.push({id:g.id, type:g.kind, title:unesc(m[1].replace(/<[^>]+>/g, '')), text:unesc(m[2].replace(/<[^>]+>/g, ''))});
  });
  emailLog.forEach(function(e) {
    e.events.forEach(function(ev, i) {
      if (ev.seed || ev.st === 'Agendado') return;
      const bad = ev.st === 'Falhou' || ev.st === 'Devolvido';
      if (e.kind === 'aviso' && !bad) return;
      out.push({id:'em-' + e.id + '-' + i, type:'mail', title:(bad ? (e.kind === 'aviso' ? 'Falha no aviso de fim de campanha a ' : 'Falha no envio do relatório final a ') : (ev.st === 'Entregue' ? 'Relatório final entregue a ' : 'Relatório final enviado a ')) + e.to, text:e.campName + ' · ' + mailWhen(ev.t) + (bad ? ' · ' + ev.txt : '')});
    });
  });
  alertGroups().forEach(function(x) {
    if (x.grp) {out.push({id:'al-' + x.key, type:GRP[x.type].by === 'camp' ? 'under' : 'alert', title:x.title, text:x.detail}); return;}
    const a = x.one, sc = screens.find(y=>y.id === a.screen);
    out.push({id:'al-' + a.id, type:a.camp ? 'under' : (a.sev === 'ia' ? 'pred' : 'alert'), title:a.title + (sc ? ' · ' + sc.venue + ', ' + sc.spot : ''), text:a.detail});
  });
  return out;
}
function checkNotifs() {
  const u = state.user; if (!u) return;
  const n = np(u), now = Date.now(), fresh = [];
  const fd = feed(), live = {}; fd.forEach(function(f) {live[f.id] = 1;}); Object.keys(n.seen).forEach(function(k) {if (!live[k]) delete n.seen[k];});
  /* o que já foi ignorado ou resolvido deixa de aparecer também na lista de notificações */
  n.inbox = n.inbox.filter(function(i) {return !state.dismissed[i.id] && !(/^al-/.test(i.id) && !live[i.id]);});
  fd.forEach(function(f) {
    if (n.seen[f.id]) return;
    n.seen[f.id] = now;
    const def = NT.find(x=>x[0] === f.type);
    if (!def || !can(def[2])) return;
    const pr = n.types[f.type]; if (!pr) return;
    const ch = NCH.filter(c=>pr[c[0]]).map(c=>c[0]);
    if (!ch.length) return;
    if (ch.indexOf('email') > -1 && n.email)n.sent.unshift({ch:'email', to:n.email, title:f.title, t:now});
    if (ch.indexOf('sms') > -1 && n.phone)n.sent.unshift({ch:'sms', to:n.phone, title:f.title, t:now});
    const item = {id:f.id, type:f.type, title:f.title, text:f.text, t:now, read:false, ch:ch};
    n.inbox.unshift(item); fresh.push(item);
  });
  n.inbox = n.inbox.slice(0, 60); n.sent = n.sent.slice(0, 60);
  const desk = fresh.filter(i=>i.ch.indexOf('app') > -1);
  if (desk.length > 3)deskNotify('Enif DOOH', 'Tem ' + desk.length + ' novas notificações.', 'sum');
  else desk.forEach(i=>deskNotify(i.title, i.text, i.id));
  if (fresh.length === 1)toast(fresh[0].title);
  else if (fresh.length && !window.matchMedia('(max-width: 760px)').matches)toast('Tem ' + fresh.length + ' novas notificações.');   // no telemóvel o aviso tapava o primeiro alerta; o sino já mostra o número
  updateBell(); queueSave();
}
const unread = ()=>state.user ? np(state.user).inbox.filter(i=>!i.read).length : 0;
const searchHtml = ()=>'<button class="btn bellbtn" data-a="gsearch" aria-label="Pesquisar" title="Pesquisar (Cmd+K)">' + ic('search') + '</button>';
const helpHtml = ()=>'<button class="btn bellbtn" data-a="help" aria-label="Ajuda">' + ic('help') + '</button>';
function bellHtml() {
  if (!state.user) return '';
  const k = unread();
  return '<button class="btn bellbtn" data-a="notifs" aria-label="Notificações">' + ic('bell') + '<span class="bell-n" aria-live="polite">' + (k ? k : '') + '</span></button>';
}
function updateBell() {
  const k = unread();
  document.querySelectorAll('.bell-n').forEach(function(e) {e.textContent = k ? k : '';});
}
const fmtWhen = function(t) {
  const d = new Date(t), hh = pad(d.getHours()) + ':' + pad(d.getMinutes());
  return dayDiff(new Date(d.getFullYear(), d.getMonth(), d.getDate()), today) === 0 ? 'hoje às ' + hh : dShort.format(d) + ' às ' + hh;
};
function notifModal(tab) {
  const u = state.user; if (!u) return;
  const n = np(u); state.notifTab = tab || state.notifTab || 'in';
  const T = state.notifTab;
  const tabs = '<div class="seg ntabs" role="group" aria-label="Separadores">' + [['in', 'Recebidas'], ['pref', 'Preferências'], ['out', 'Envios']].map(x=>'<button data-a="notif-tab" data-t="' + x[0] + '" aria-pressed="' + (T === x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
  let body = '';
  if (T === 'in') {
    body = n.inbox.length ? n.inbox.map(function(i) {
      const ico = i.type === 'alert' ? 'off' : (i.type === 'final' ? 'download' : (i.type === 'end' || i.type === 'vend' ? 'calendar' : (i.type === 'few' ? 'monitor' : (i.type === 'start' ? 'alert' : (i.type === 'mail' ? 'mail' : 'spark')))));
      return '<div class="ni' + (i.read ? '' : ' new') + '"><span class="ico ' + (i.type === 'alert' || i.type === 'start' || i.type === 'end' || i.type === 'vend' ? 'warn' : (i.type === 'final' ? 'ok' : (i.type === 'mail' ? (/^Falha/.test(i.title) ? 'warn' : 'ok') : 'ia'))) + '">' + ic(ico) + '</span><div class="grow"><div class="title">' + esc(i.title) + '</div><div class="muted">' + esc(i.text) + '</div><div class="chips"><span class="pill">' + fmtWhen(i.t) + '</span>' + i.ch.map(c=>'<span class="pill accent">' + NCH.find(x=>x[0] === c)[1] + '</span>').join('') + '</div></div></div>';
    }).join('') : '<div class="empty">Sem notificações por agora. Escolha em «Preferências» o que quer receber.</div>';
  } else if (T === 'pref') {
    const ps = permState(); pushSync();
    const st = ps === 'granted' ? '<span class="pill ok dot">Ativas neste computador</span>' : (ps === 'denied' ? '<span class="pill bad dot">Bloqueadas pelo browser</span>' : (ps === 'unsupported' ? '<span class="pill warn dot">Este browser não permite</span>' : '<span class="pill warn dot">Ainda não ativadas</span>'));
    body = '<p class="nsec" style="margin-top:0">Notificações do computador</p><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">' + st
      + (ps === 'default' ? '<button class="btn sm primary" data-a="notif-enable">Ativar</button>' : '')
      + '<button class="btn sm" data-a="notif-test">Enviar teste</button></div>'
      + (ps === 'denied' || ps === 'unsupported' ? '<p class="hint" style="margin-top:8px">Sem esta permissão, os avisos «Computador» ficam só no sino. Pode ativá-la nas definições do site no browser.</p>' : '')
      + pushBlock()
      + '<p class="nsec">Onde quer receber</p><div class="grid2"><div class="field"><label for="n-email">E-mail</label><input id="n-email" type="email" value="' + esc(n.email || '') + '" data-a-change="notif-contact" data-k="email" placeholder="nome@empresa.pt"></div></div>'
      + '<p class="nsec">O que quer receber</p><table class="nt"><thead><tr><th></th>' + NCH.map(c=>'<th>' + c[1] + '</th>').join('') + '</tr></thead><tbody>'
      + NT.filter(x=>can(x[2])).map(x=>'<tr><td>' + x[1] + '</td>' + NCH.map(c=>'<td><input type="checkbox" aria-label="' + esc(x[1]) + ' · ' + c[1] + '" data-a-change="notif-pref" data-t="' + x[0] + '" data-c="' + c[0] + '"' + (n.types[x[0]][c[0]] ? ' checked' : '') + '></td>').join('') + '</tr>').join('')
      + '</tbody></table><p class="hint" style="margin-top:12px">As alterações guardam-se sozinhas. Os avisos de datas aparecem 2 dias antes (campanhas e vídeos) e 48 h antes (início sem conteúdos). O administrador recebe por e-mail só os avisos importantes: ecrã sem ligação há 15 minutos ou mais, campanha quase sem passagens, disco quase cheio e cópia de segurança falhada. Recebe ainda, às segundas-feiras às 8h, um resumo da semana. Para isso fica marcada a coluna E-mail de «Ecrã sem ligação ou com falhas» e de «Campanha abaixo do contratado».</p>';
  } else {
    body = '<p class="hint" style="margin-bottom:8px">Só os avisos importantes ao administrador (ecrã sem ligação, campanha abaixo do contratado, disco, cópia de segurança) são enviados por e-mail, pelo servidor, mesmo com a plataforma fechada. O resto do e-mail e as mensagens ainda não estão ligados: por agora ficam aqui registados os avisos que seriam enviados. Os avisos no computador funcionam com a plataforma aberta.</p>'
      + (n.sent.length ? n.sent.map(e=>'<div class="ni"><span class="ico ia">' + ic(e.ch === 'email' ? 'mail' : 'chat') + '</span><div class="grow"><div class="title">' + esc(e.title) + '</div><div class="muted">' + (e.ch === 'email' ? 'E-mail para ' : 'Mensagem para ') + esc(e.to) + ' · ' + fmtWhen(e.t) + '</div></div></div>').join('') : '<div class="empty">Ainda não foi enviado nada.</div>');
  }
  modal('<div class="modal-h"><h2>Notificações</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + tabs + body + '</div>'
    + (T === 'in' && n.inbox.length ? '<div class="modal-f"><button class="btn" data-a="notif-clear">Limpar lista</button><button class="btn primary" data-a="close">Fechar</button></div>' : ''));
  if (T === 'in' && n.inbox.some(i=>!i.read)) {n.inbox.forEach(i=>{i.read = true;}); render();}
}
function sugHtml(g, cCamp, cSee, cRep) {
  const ig = '<button class="btn sm ghost" data-a="dismiss" data-id="' + g.id + '">Ignorar</button>';
  const open = cCamp ? '<button class="btn sm" data-a="edit-camp" data-id="' + (g.c ? g.c.id : '') + '">Abrir campanha</button>' : '';
  let ico = 'spark', cls = 'ia', title = '', txt = '', acts = '';
  if (g.kind === 'start') {
    ico = 'alert'; cls = 'warn'; title = '«' + esc(g.c.name) + '» começa ' + whenTxt(g.c.start); txt = esc(g.why);
    acts = open + (cCamp ? ig : '');
  } else if (g.kind === 'end') {
    ico = 'calendar'; cls = 'warn'; title = '«' + esc(g.c.name) + '» termina ' + whenTxt(g.c.end);
    txt = esc(g.c.client) + ' · passa em ' + playScreens(g.c).length + (playScreens(g.c).length === 1 ? ' ecrã' : ' ecrãs') + '. Prolongue ou prepare a campanha seguinte.';
    acts = (cCamp ? '<button class="btn sm primary" data-a="extend" data-id="' + g.c.id + '">Prolongar 7 dias</button>' : '') + open + (cCamp ? ig : '');
  } else if (g.kind === 'vend') {
    ico = 'calendar'; cls = 'warn'; title = 'Vídeo a sair: «' + esc(g.f ? g.f.name : '—') + '»';
    txt = 'Sai da campanha «' + esc(g.c.name) + '» ' + whenTxt(g.d1) + '. ' + (g.left ? (g.left === 1 ? 'Continua 1 vídeo.' : 'Continuam ' + g.left + ' vídeos.') : 'Depois disso a campanha fica sem vídeo.');
    acts = open + (cCamp ? ig : '');
  } else if (g.kind === 'final') {
    ico = 'download'; cls = 'ok'; title = 'Relatório final de «' + esc(g.c.name) + '»';
    txt = 'A campanha terminou ' + (g.ago <= 0 ? 'hoje' : (g.ago === 1 ? 'ontem' : 'há ' + g.ago + ' dias')) + '. Gere o relatório para enviar a ' + esc(g.c.client) + '. Este aviso desaparece 24 horas depois de aparecer.';
    acts = (cRep ? '<button class="btn sm primary" data-a="final-report" data-id="' + g.c.id + '">Gerar relatório</button>' : '') + ig;
  } else if (g.kind === 'clean') {
    const n = g.list.length;
    ico = 'folder'; cls = 'warn'; title = n === 1 ? 'Conteúdo sem uso vai ser apagado: «' + esc(g.list[0].name) + '»' : n + ' conteúdos sem uso vão ser apagados';
    txt = g.list.slice(0, 3).map(f=>'«' + esc(f.name) + '» ' + daysTxt(leftDays(f))).join(' · ') + (n > 3 ? ' e mais ' + (n - 3) : '') + '. Primeiro vão para a reciclagem, onde ficam ' + state.clean.bin + ' dias e podem ser restaurados.';
    acts = '<button class="btn sm primary" data-a="keep-all">' + (n === 1 ? 'Manter' : 'Manter todos') + '</button><button class="btn sm" data-a="clean-see">Ver conteúdos</button>' + (cCamp ? ig : '');
  } else if (g.kind === 'few') {
    ico = 'monitor'; cls = 'ia'; title = 'Poucas campanhas: ' + esc(g.venue);
    txt = (g.screens.length === 1 ? 'O ecrã «' + esc(g.screens[0].spot) + '» tem' : g.screens.length + ' ecrãs têm') + ' só ' + g.n + (g.n === 1 ? ' campanha ativa' : ' campanhas ativas') + ' (aviso abaixo de ' + state.fewMin + '). Há espaço para vender: passe ao comercial.';
    acts = (cSee ? '<button class="btn sm" data-a="open-screen" data-id="' + g.screens[0].id + '">Ver ecrã</button>' : '') + ig;
  } else {
    title = 'Mais audiência para «' + esc(g.c.name) + '»';
    txt = 'Passar de ' + hrs(g.c.h0, g.c.h1) + ' para ' + hrs(g.b.h0, g.b.h1) + ' dá cerca de +' + Math.round(g.b.gain * 100) + ' % de visualizações estimadas.';
    acts = (cCamp ? '<button class="btn sm primary" data-a="apply-opt" data-id="' + g.id + '">Aplicar</button>' + ig : '');
  }
  return '<div class="item"><span class="ico ' + cls + '">' + ic(ico) + '</span><div class="grow"><div class="title">' + title + '</div><div class="muted">' + txt + '</div>' + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div></div>';
}

/* cada aviso diz o que fazer a seguir */
const ALERT_TIPS = [
  [/sem (liga|sinal|resposta)/i, 'Confirme que o PC está ligado e com internet. Se estiver, reinicie o player na ficha do ecrã.'],
  [/falhas de reprodu/i, 'Abra a ficha do ecrã e veja, em «Falhas de reprodução», que conteúdo está a falhar.'],
  [/rein[ií]cios/i, 'Verifique a energia do local e se o PC reinicia sozinho. Se continuar, peça assistência.'],
  [/v[ií]deo a falhar/i, 'A plataforma tenta convertê-lo sozinha. Se o aviso continuar, substitua o ficheiro na campanha.'],
  [/abaixo do contratado/i, 'Trate primeiro da causa indicada (por exemplo, um ecrã sem ligação).'],
  [/disco do servidor/i, 'Apague, em «Conteúdos», os ficheiros que já não usa.'],
  [/disco/i, 'Liberte espaço no PC do ecrã ou use um disco maior.'],
  [/c[óo]pia de seguran[çc]a externa/i, 'Veja o e-mail de falha ou o estado da conta no Backblaze.'],
  [/c[óo]pia de seguran[çc]a/i, 'Veja «Utilizadores > Cópias». Se voltar a falhar, peça ajuda técnica.']
];
const alertTip = a=>{const m = ALERT_TIPS.find(x=>x[0].test(String(a.title || ''))); return m ? '<div class="muted"><b>O que fazer:</b> ' + kb(m[1]) + '</div>' : '';};
const hrs = (a, b)=>a + 'h–' + b + 'h';
const statusPill = s=>({online:'<span class="pill ok dot">Online</span>', atencao:'<span class="pill warn dot">Atenção</span>', offline:'<span class="pill bad dot">Offline</span>', fora:'<span class="pill dot" title="Fora do horário e sem sinal: pode estar desligado de propósito">Desligado · sem sinal</span>', novo:'<span class="pill dot">Por emparelhar</span>'}[s]);
const prioPill = p=>'<span class="pill' + (p === 'Alta' ? ' accent' : '') + '">' + p + '</span>';

/* ---------- permissões e utilizadores ---------- */
const PERMS = [
  ['Ecrãs', [['ecras.ver', 'Ver ecrãs e playlists'], ['ecras.gerir', 'Alterar o nome, o horário e o brilho, e reiniciar players'], ['playlist.gerir', 'Alterar a ordem da playlist e o limite de campanhas'], ['ecras.reiniciar', 'Reiniciar o PC do ecrã']]],
  ['Campanhas', [['campanhas.ver', 'Ver campanhas'], ['campanhas.gerir', 'Criar e editar campanhas']]],
  ['Conteúdos', [['conteudos.ver', 'Ver a biblioteca'], ['conteudos.gerir', 'Carregar e associar conteúdos']]],
  ['Relatórios', [['relatorios.ver', 'Ver relatórios'], ['relatorios.exportar', 'Exportar relatórios em PDF']]],
  ['Alertas', [['alertas.resolver', 'Marcar alertas como resolvidos']]]
];
const ALL_PERMS = PERMS.reduce((a, g)=>a.concat(g[1].map(p=>p[0])), []);
const ROLES = {
  'Administrador':ALL_PERMS.slice(),
  'Operador':['ecras.ver', 'ecras.gerir', 'playlist.gerir', 'campanhas.ver', 'campanhas.gerir', 'conteudos.ver', 'conteudos.gerir', 'relatorios.ver', 'alertas.resolver'],
  'Só consulta':['ecras.ver', 'campanhas.ver', 'conteudos.ver', 'relatorios.ver']
};
function can(p) {const u = state.user; return !!u && (u.admin || u.perms.indexOf(p) > -1);}
const sameSet = (a, b)=>a.length === b.length && a.every(x=>b.indexOf(x) > -1);
function roleName(u) {
  if (u.admin) return 'Administrador';
  if (sameSet(u.perms, ROLES['Operador'])) return 'Operador';
  if (sameSet(u.perms, ROLES['Só consulta'])) return 'Só consulta';
  return 'Personalizado';
}
function accessInfo(u) {
  if (!u.active) return {t:'Conta desativada', c:'bad'};
  if (u.until && u.until < today) return {t:'Acesso terminado', c:'bad'};
  if (u.until) return {t:'Acesso até ' + dShort.format(u.until), c:'warn'};
  return {t:'Sem limite de data', c:'ok'};
}

/* ---------- shell ---------- */
const NAV = [['painel', 'Painel', 'grid', null], ['ecras', 'Ecrãs', 'monitor', 'ecras.ver'], ['campanhas', 'Campanhas', 'calendar', 'campanhas.ver'], ['conteudos', 'Conteúdos', 'film', 'conteudos.ver'], ['relatorios', 'Relatórios', 'chart', 'relatorios.ver'], ['utilizadores', 'Utilizadores', 'users', 'admin']];
const allowedNav = ()=>NAV.filter(n=>!n[3] || (n[3] === 'admin' ? !!(state.user && state.user.admin) : can(n[3])));
function renderNav() {
  $('#nav').innerHTML = allowedNav().map(n=>'<button data-a="nav" data-v="' + n[0] + '" aria-label="' + n[1] + '" title="' + n[1] + '"' + (state.view === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[2]) + '<span>' + n[1] + '</span></button>').join('');
}
function head(title, sub, actions) {
  $('#head').innerHTML = '<div><h1>' + title + '</h1>' + (sub ? '<p class="sub">' + sub + '</p>' : '') + '</div><div class="head-actions">' + bellHtml() + searchHtml() + helpHtml() + (actions || '') + '</div>';
}
const newCampBtn = '<button class="btn primary" data-a="new-camp">' + ic('plus') + 'Nova campanha</button>';

function renderLogin() {
  const setup = !!state.setup;
  $('#login').innerHTML = '<div class="card login-card"><div class="brand"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.5l2.4 8.1L22.5 12l-8.1 2.4L12 22.5l-2.4-8.1L1.5 12l8.1-2.4z"/></svg>Enif <span>DOOH</span></div>'
    + '<h1>' + (setup ? 'Criar conta de administrador' : 'Entrar') + '</h1><p class="muted">' + (setup ? 'Primeira utilização. Esta conta gere tudo, incluindo os outros utilizadores.' : 'Plataforma interna de gestão de ecrãs digitais') + '</p>'
    + '<form data-form="' + (setup ? 'setup' : 'login') + '" novalidate style="margin-top:18px">'
    + (setup ? '<div class="field"><label for="lg-name">Nome</label><input id="lg-name" name="name" autocomplete="name"></div>' : '')
    + '<div class="field"><label for="lg-email">E-mail</label><input id="lg-email" name="email" type="email" autocomplete="username"></div>'
    + '<div class="field"><label for="lg-pass">Palavra-passe</label><input id="lg-pass" name="pass" type="password" autocomplete="' + (setup ? 'new-password' : 'current-password') + '" placeholder="' + (setup ? 'Mínimo de 6 caracteres' : '') + '"></div>'
    + '<p class="err" id="form-err" role="alert">' + esc(state.loginMsg || '') + '</p><button class="btn primary" type="submit">' + (setup ? 'Criar conta e entrar' : 'Entrar') + '</button></form>'
    + (setup ? '' : '<p style="margin-top:14px"><button type="button" class="linklike" data-a="forgot-open" style="font-weight:500;color:var(--muted)">Esqueci-me da palavra-passe</button></p>') + '</div>';
}
const avatarHtml = function(u, sz, tag) {
  const c = 'avatar' + (sz ? ' ' + sz : '');
  const inner = u.photo ? '<img src="' + u.photo + '" alt="">' : esc((u.name || '?').charAt(0).toUpperCase());
  return tag === 'button' ? '<button type="button" class="' + c + '" data-a="my-photo" title="Alterar a minha foto" aria-label="Alterar a minha foto">' + inner + '</button>' : '<span class="' + c + '">' + inner + '</span>';
};
function renderWho() {
  const u = state.user, w = $('#who');
  if (!u) {w.textContent = ''; return;}
  w.innerHTML = '<span class="who-in">' + avatarHtml(u, 'xs', 'button') + '<span>' + esc(u.name + ' · ' + roleName(u)) + '</span></span>';
}
/* foto de perfil: recorta ao centro e reduz para 256 px */
let pendingPhoto;
function photoField(u) {
  return '<div class="field"><span class="lab">Foto de perfil <span class="muted" style="font-weight:500">(facultativo)</span></span><div class="photo-row"><span id="u-prev">' + avatarHtml(u, 'lg') + '</span><div><button type="button" class="btn sm" data-a="u-photo-pick">' + ic('upload') + 'Escolher foto</button><button type="button" class="btn sm ghost" id="u-rm" data-a="u-photo-rm"' + (u.photo ? '' : ' hidden') + '>Remover</button><div class="hint">Imagem JPG ou PNG. É ajustada automaticamente a um círculo.</div></div></div><input type="file" id="u-photo" accept="image/*" hidden></div>';
}
function photoPreview(u, photo) {
  const pv = $('#u-prev'), rm = $('#u-rm');
  if (pv)pv.innerHTML = avatarHtml({name:u.name, photo:photo}, 'lg');
  if (rm)rm.hidden = !photo;
}
function readPhoto(file, done, fail) {
  if (!file || !/^image\//.test(file.type || '')) {fail('Escolha um ficheiro de imagem (JPG ou PNG).'); return;}
  if (file.size > 15 * 1024 * 1024) {fail('A imagem é demasiado grande. Escolha uma com menos de 15 MB.'); return;}
  const fr = new FileReader();
  fr.onerror = function() {fail('Não foi possível ler a imagem.');};
  fr.onload = function() {
    const im = new Image();
    im.onerror = function() {fail('Não foi possível abrir a imagem. Tente um JPG ou PNG.');};
    im.onload = function() {
      try {
        const n = 256, cv = document.createElement('canvas'); cv.width = n; cv.height = n;
        const side = Math.min(im.width, im.height), sx = (im.width - side) / 2, sy = (im.height - side) / 2;
        const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n); x.drawImage(im, sx, sy, side, side, 0, 0, n, n);
        done(cv.toDataURL('image/jpeg', 0.85));
      } catch (e) {fail('Não foi possível processar a imagem.');}
    };
    im.src = fr.result;
  };
  fr.readAsDataURL(file);
}
function pvUser() {const f = $('#modal-root form'), id = f && f.dataset.id; return (id && users.find(x=>x.id === id)) || (f && f.dataset.form === 'myphoto' ? state.user : {name:($('#u-name') && $('#u-name').value) || '?'});}
function myPhotoModal() {
  const u = state.user; if (!u) return;
  pendingPhoto = undefined;
  modal('<form data-form="myphoto" novalidate><div class="modal-h"><h2>A minha foto</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + photoField(u) + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}

/* Conteúdos: o vídeo de cada miniatura só é carregado quando está perto do ecrã e é largado quando se afasta.
   (Carregar todos de uma vez fazia o Safari do telemóvel ficar sem memória: o ecrã ficava preto e a página recarregava.) */
let thumbIO = null;
function pxOf(res) {const m = String(res || '').match(/(\d+)\s*[×x]\s*(\d+)/); return m ? (+m[1]) * (+m[2]) : 0;}
function lazyThumbs(root) {
  if (thumbIO) {thumbIO.disconnect(); thumbIO = null;}
  const vs = root.querySelectorAll('[data-lsrc]');
  if (!vs.length) return;
  const touch = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);   // no telemóvel: vídeos só com ícone; imagens normais carregam 2 de cada vez; as pesadas, grandes ou animadas ficam só com ícone
  const fila = []; let a = 0;
  const prox = function() {
    while (a < 2 && fila.length) {
      const v = fila.shift(); if (v.getAttribute('src')) continue;
      a++; const fim = function() {v.removeEventListener('load', fim); v.removeEventListener('error', fim); v._fim = null; a--; prox();}; v._fim = fim;
      v.addEventListener('load', fim); v.addEventListener('error', fim);
      dbg('conteudos: a carregar miniatura img ' + (v.dataset.n || '?') + ' · ' + (v.dataset.px || '?') + ' px · ' + (v.dataset.sz || '?') + ' KB');
      v.src = v.dataset.lsrc;
    }
  };
  const on = function(v) {
    if (v.getAttribute('src')) return;
    if (v.tagName === 'VIDEO') {if (touch) return; v.preload = 'metadata'; v.src = v.dataset.lsrc; return;}
    if (touch) {if (+v.dataset.px > 2500000 || +v.dataset.sz > 2048 || /\.(gif|apng|webp)$/i.test(v.dataset.n || '') || fila.indexOf(v) > -1) return; fila.push(v); prox(); return;}   // telemóvel: só imagens normais, 2 de cada vez
    v.src = v.dataset.lsrc;
  };
  const off = function(v) {
    const k = fila.indexOf(v); if (k > -1)fila.splice(k, 1);
    if (v.getAttribute('src')) {v.removeAttribute('src'); if (v.tagName === 'VIDEO')v.load(); if (v._fim)v._fim();}
  };
  if (!('IntersectionObserver' in window)) {vs.forEach(on); return;}
  thumbIO = new IntersectionObserver(function(es) {
    es.forEach(function(e) {if (e.isIntersecting)on(e.target); else off(e.target);});
  }, {rootMargin: '200px 0px'});
  vs.forEach(function(v) {thumbIO.observe(v);});
}
/* os números do Painel sobem até ao valor ao entrar na página; o texto final é sempre o original */
function countUp(root) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const nf = new Intl.NumberFormat('pt-PT', {useGrouping:'always'});
  root.querySelectorAll('.kpi .val').forEach(function(v) {
    const tn = Array.prototype.find.call(v.childNodes, function(n) {return n.nodeType === 3 && /\d/.test(n.nodeValue);});
    if (!tn) return;
    const orig = tn.nodeValue, m = orig.match(/^(\s*)[\d\s\u00a0\u202f.]+?(\s*)$/);
    const n = parseInt(orig.replace(/\D/g, ''), 10);
    if (!m || !(n > 9)) return;
    const t0 = performance.now(), D = 700;
    (function step(t) {
      const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
      tn.nodeValue = k < 1 ? m[1] + nf.format(Math.round(n * e)) + m[2] : orig;
      if (k < 1) requestAnimationFrame(step);
    })(t0);
  });
}
/* diagnóstico: guarda o último passo; se a página reiniciar sozinha, mostra onde foi (ajuda a perceber falhas no telemóvel) */
function dbg(t) {try {localStorage.setItem('enif_dbg', t + ' · ' + new Date().toTimeString().slice(0, 8));} catch (e) {}}
function dbgCheck() {
  let t = ''; try {t = localStorage.getItem('enif_dbg') || '';} catch (e) {}
  if (!t || t.indexOf('saiu') > -1 || t.indexOf(': ok') > -1) return;
  setTimeout(function() {modal('<div class="modal-h"><h2>A página reiniciou</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><p>Último passo antes de reiniciar:</p><p><b>' + esc(t) + '</b></p><p class="muted">Envie-nos uma captura deste ecrã.</p>');}, 600);
}
document.addEventListener('visibilitychange', function() {if (document.visibilityState === 'hidden')dbg('saiu');});
function render() {
  const ok = !!state.user;
  $('#login').hidden = ok; $('#app').hidden = !ok;
  if (!ok) {if (!state.loginDrawn) {renderLogin(); state.loginDrawn = true;} return;}
  if ($('#login').firstChild) {$('#login').innerHTML = ''; state.loginDrawn = false;}
  if (!allowedNav().some(n=>n[0] === state.view))state.view = 'painel';
  renderNav(); renderWho();
  const v = state.view, el = $('#view');
  if (!state.dbgShown) {state.dbgShown = true; dbgCheck();}
  dbg(v + ': a desenhar' + (v === 'conteudos' ? ' (' + contents.length + ' ficheiros: ' + contents.filter(x=>x.type === 'Imagem').length + ' imagens, ' + contents.filter(x=>x.type === 'Vídeo').length + ' vídeos, modo ' + (state.cmode || 'cartões') + ')' : ''));
  if (v === 'painel')el.innerHTML = viewDash();
  else if (v === 'ecras')el.innerHTML = viewScreens();
  else if (v === 'campanhas')el.innerHTML = viewCamp();
  else if (v === 'conteudos')el.innerHTML = viewContent();
  else if (v === 'relatorios')el.innerHTML = viewReports();
  else el.innerHTML = viewUsers();
  if (v === 'ecras')drawScreenList();
  const pe = document.getElementById('view');
  if (pe && state.pv !== v) {
    state.pv = v; state.kpiAnim = false; pe.classList.remove('pg-in'); void pe.offsetWidth; pe.classList.add('pg-in');
  }
  if (pe && v === 'conteudos') {dbg('conteudos: desenhado, a carregar miniaturas'); try {lazyThumbs(pe);} catch (e) {}}
  if (v === 'conteudos')setTimeout(function() {if (state.view === 'conteudos')dbg('conteudos: ok');}, 4000); else dbg(v + ': ok');
  // os números sobem uma vez por visita; nos Relatórios os dados chegam depois da página, por isso espera-se pelos cartões
  if (pe && !state.kpiAnim && (v === 'painel' || v === 'relatorios') && pe.querySelector('.kpi .val')) {
    state.kpiAnim = true; try {countUp(pe);} catch (e) {}
  }
  limitRows();   // aplica já o limite de 10 linhas (sem esperar pelo observador, que deixava a lista toda aberta por uns instantes a cada atualização)
  checkNotifs();
}

/* ---------- utilizadores ---------- */
function viewUsers() {
  head('Utilizadores', 'Quem pode entrar e o que pode fazer', '<button class="btn primary" data-a="new-user">' + ic('plus') + 'Novo utilizador</button>');
  const rows = users.map(function(u) {
    const ai = accessInfo(u);
    const areas = u.admin ? 'Acesso total' : PERMS.filter(g=>g[1].some(p=>u.perms.indexOf(p[0]) > -1)).map(g=>g[0]).join(', ') || 'Só o painel';
    return '<div class="item u-item">' + avatarHtml(u) + '<div class="grow"><div class="title u-name"><span>' + esc(u.name) + (u === state.user ? ' <span class="muted" style="font-weight:500">(você)</span>' : '') + '</span><span class="u-tags"><span class="pill accent">' + roleName(u) + '</span>' + (ai.c === 'ok' ? '' : '<span class="pill ' + ai.c + '">' + ai.t + '</span>') + (u.mfa ? '<span class="pill ok">2 passos</span>' : '') + '</span></div><div class="muted u-sub">' + esc(areas) + '</div></div>'
      + '<div class="u-side"><button class="btn sm" data-a="edit-user" data-id="' + u.id + '">Editar</button></div></div>';
  }).join('');
  const adm = !!(state.user && state.user.admin), tab = adm ? (state.utab || 'contas') : 'contas';
  const tabs = adm ? '<div class="seg ut" role="group" aria-label="Secções" style="margin:0 0 14px">' + [['contas', 'Contas'], ['seguranca', 'Segurança'], ['copias', 'Cópias'], ['auditoria', 'Auditoria']].map(t=>'<button type="button" data-a="utab" data-t="' + t[0] + '" aria-pressed="' + (tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>' : '';
  if (tab !== 'contas') {const sec = securityHtml(); return tabs + (sec && sec[tab] ? sec[tab] : '');}
  return tabs + '<div class="note">' + ic('alert') + '<p>Só o administrador cria e altera contas; mais ninguém tem esta secção. Cada pessoa só entra com os dados que o administrador lhe der.</p></div>'
    + '<div class="card"><div class="card-b">' + rows + '</div></div>';
}
function userModal(id) {
  if (!(state.user && state.user.admin)) return;
  const ex = id ? users.find(u=>u.id === id) : null;
  const u = ex || {name:'', email:'', admin:false, perms:ROLES['Só consulta'].slice(), until:null, active:true};
  const self = !!ex && ex === state.user;
  const role = roleName(u);
  pendingPhoto = undefined;
  modal('<form data-form="user" data-id="' + (ex ? ex.id : '') + '" novalidate><div class="modal-h"><h2>' + (ex ? 'Editar utilizador' : 'Novo utilizador') + '</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + photoField(u)
    + '<div class="grid2"><div class="field"><label for="u-name">Nome</label><input id="u-name" name="name" value="' + esc(u.name) + '"></div><div class="field"><label for="u-email">E-mail</label><input id="u-email" name="email" type="email" value="' + esc(u.email) + '"></div></div>'
    + '<div class="field"><label for="u-pass">' + (ex ? 'Definir nova palavra-passe' : 'Palavra-passe') + '</label><div class="field-inline"><input id="u-pass" name="pass" type="password" autocomplete="new-password" placeholder="' + (ex ? 'Deixe em branco para manter a atual' : 'Mínimo de 6 caracteres') + '"><button type="button" class="btn sm" data-a="gen-pass">Gerar</button></div><span class="hint hint-x">' + (self ? '' : 'Só o administrador pode mudar a palavra-passe de outra pessoa, sem precisar de saber a anterior. A própria pessoa não a pode mudar.') + '</span></div>'
    + '<div class="grid2"><div class="field"><label for="u-role">Perfil</label><select id="u-role" name="role" data-a-change="role"' + (self ? ' disabled' : '') + '>' + ['Administrador', 'Operador', 'Só consulta', 'Personalizado'].map(r=>'<option' + (r === role ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div>'
    + '<div class="field"><label for="u-until">Acesso válido até</label><input id="u-until" name="until" type="date" value="' + (u.until ? iso(u.until) : '') + '"></div></div>'
    + '<div class="field"><span class="lab">O que pode fazer</span><div class="perms" id="perms">' + PERMS.map(g=>'<div class="pgroup"><b>' + g[0] + '</b>' + g[1].map(p=>'<label><input type="checkbox" name="perm" value="' + p[0] + '"' + ((u.admin || u.perms.indexOf(p[0]) > -1) ? ' checked' : '') + (u.admin ? ' disabled' : '') + '>' + p[1] + '</label>').join('') + '</div>').join('') + '</div></div>'
    + '<label class="row-check" style="margin-bottom:12px"><input type="checkbox" name="mfa"' + (u.mfa ? ' checked' : '') + '><span class="grow">Exigir verificação em dois passos <small class="muted" style="display:block">Ao entrar, esta pessoa tem de introduzir um código enviado para o seu e-mail (pode confiar no dispositivo durante 30 dias). Ela não o consegue desligar.</small></span></label>'
    + '<label class="row-check"><input type="checkbox" name="active"' + (u.active ? ' checked' : '') + (self ? ' disabled' : '') + '>Conta ativa</label>'
    + '<p class="hint" style="margin-top:10px">Para quem só substitui nas férias, indique a data em «Acesso válido até». Depois dessa data a conta deixa de entrar.</p><p class="err" id="form-err" role="alert"></p></div>'
    + '<div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">' + (ex ? 'Guardar alterações' : 'Criar utilizador') + '</button></div></form>');
  const i = $('#u-name'); if (i)i.focus();
}

/* ---------- painel ---------- */
let playMode = 'screen';   // por defeito «Por ecrã»
function viewDash() {
  const h = now.getHours();
  const pn = String((state.user && state.user.name) || '').trim().split(/\s+/)[0];
  head((h < 13 ? 'Bom dia' : (h < 20 ? 'Boa tarde' : 'Boa noite')) + (pn ? ', <span class="hello-n">' + esc(pn) + '</span>' : ''), cap(dLong.format(now)), '');
  const total = screens.length;
  const online = screens.filter(s=>s.status === 'online' || s.status === 'atencao').length;
  const att = screens.filter(s=>s.status === 'atencao').length;
  const off = screens.filter(s=>s.status === 'offline').length;
  const fresh = screens.filter(s=>s.status === 'novo').length;
  const fora = screens.filter(s=>s.status === 'fora').length;
  const act = campaigns.filter(c=>statusOf(c) === 'Ativa').length;
  const sched = campaigns.filter(c=>statusOf(c) === 'Agendada').length;
  const crit = shownAlerts().filter(a=>a.sev === 'bad').length;
  const G = allIssues();
  const impr = dashImpr();
  const kpis = '<div class="kpis">'
    + '<div class="card kpi"><div class="label">Ecrãs online</div><div class="val">' + online + ' <small>/ ' + total + '</small></div><div class="note">' + (att ? att + ' a precisar de atenção' : 'Tudo a funcionar') + '</div></div>'
    + '<div class="card kpi"><div class="label">Campanhas ativas</div><div class="val">' + act + '</div><div class="note">' + sched + ' agendada' + (sched === 1 ? '' : 's') + '</div></div>'
    + '<div class="card kpi' + (shownAlerts().length + G.length ? ' alert' : '') + '"><div class="label">Alertas abertos</div><div class="val">' + (shownAlerts().length + G.length) + '</div><div class="note">' + (crit ? crit + ' crítico' + (crit === 1 ? '' : 's') : 'Nenhum crítico') + '</div></div>'
    + '<div class="card kpi"><div class="label">Visualizações estimadas hoje</div><div class="val">' + (isNil(impr) ? '—' : fmt.format(impr)) + '</div><div class="note">Até às ' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + '</div></div>'
    + '</div>';
  const cSee = can('ecras.ver'), cRes = can('alertas.resolver'), cCamp = can('campanhas.gerir');
  const alReal = shownAlerts().length ? alertGroups().map(function(x) {
    if (x.grp) {
      const gi = x.sev === 'bad' ? 'off' : 'alert';
      return '<div class="item" data-a="alert-grp" data-t="' + x.type + '" style="cursor:pointer"><span class="ico ' + x.sev + '">' + ic(gi, '') + '</span><div class="grow"><div class="title">' + esc(x.title) + '</div><div class="muted">' + esc(x.detail) + '</div><div class="acts"><button class="btn sm" data-a="alert-grp" data-t="' + x.type + '">' + GRP[x.type].btn + ' (' + x.items.length + ')</button>' + (cRes ? '<button class="btn sm ghost" data-a="grp-resolve" data-t="' + x.type + '">' + ic('check') + 'Marcar tudo como resolvido</button>' : '') + '</div></div><span class="muted mono">' + x.time + '</span></div>';
    }
    const a = x.one;
    const s = screens.find(x=>x.id === a.screen);
    const icon = a.sev === 'bad' ? 'off' : (a.sev === 'ia' ? 'spark' : 'alert');
    const acts = (cSee && s ? '<button class="btn sm" data-a="open-screen" data-id="' + s.id + '">Ver ecrã</button>' : '') + (a.camp && campById(a.camp) && can('campanhas.ver') ? '<button class="btn sm" data-a="edit-camp" data-id="' + a.camp + '">Ver campanha</button>' : '') + (cRes ? '<button class="btn sm ghost" data-a="resolve-alert" data-id="' + a.id + '">' + ic('check') + 'Marcar como resolvido</button>' : '');
    return '<div class="item"><span class="ico ' + a.sev + '">' + ic(icon, '') + '</span><div class="grow"><div class="title">' + esc(a.title) + (s ? ' · ' : '') + '<span class="muted" style="font-weight:500">' + (s ? esc(s.venue) + ', ' + esc(s.spot) : '') + '</span></div><div class="muted">' + esc(a.detail) + '</div>' + alertTip(a) + (acts ? '<div class="acts">' + acts + '</div>' : '') + '</div><span class="muted mono">' + a.time + '</span></div>';
  }).join('') : '';
  const plAl = G.map(function(g) {
    const s0 = g.screens[0];
    return '<div class="item"><span class="ico warn">' + ic('alert') + '</span><div class="grow"><div class="title">Conflito na playlist · <span class="muted" style="font-weight:500">' + esc(g.venue) + (g.screens.length > 1 ? ' (' + g.screens.length + ' ecrãs)' : ', ' + esc(s0.spot)) + '</span></div><div class="muted">' + issueText(g.i) + '</div>' + (cSee ? '<div class="acts"><button class="btn sm" data-a="open-screen" data-id="' + s0.id + '">Ver ecrã</button></div>' : '') + '</div></div>';
  }).join('');
  const al = (plAl + alReal) || '<div class="empty">Sem alertas. Está tudo em ordem.</div>';
  const an = activeNow();
  const byScr = playMode === 'screen';
  const playCamp = an.length ? an.map(function(c) {
    const n = screens.filter(s=>playingOn(s).indexOf(c) > -1).length;
    const why = n ? '' : noPlayWhy(c);
    return '<div class="item"><span class="ico ' + (n ? 'ok' : 'warn') + '">' + ic(n ? 'play' : 'alert') + '</span><div class="grow"><div class="title">' + esc(c.name) + '</div><div class="muted">' + esc(c.client) + ' · ' + hrsC(c) + ' · ' + c.dur + '\u00A0s · ' + modTxt(c.ppm) + '</div>' + (why ? '<div class="muted"><b>' + (/sem ligação/.test(why) ? 'Sem confirmação:' : 'Não está a passar:') + '</b> ' + why + '</div>' : '') + '</div><div style="text-align:right">' + (n ? '<b>' + n + '</b> <span class="muted">' + (n === 1 ? 'ecrã' : 'ecrãs') + '</span>' : '<span class="pill warn">' + (/ainda não ligaram?/.test(why) ? 'Por ligar' : (/sem ligação/.test(why) ? 'Sem ligação' : 'Parada')) + '</span>') + '<div>' + prioPill(c.priority) + '</div></div></div>';
  }).join('') : '<div class="empty">Nenhuma campanha em reprodução neste momento.</div>';
  const stCls = {online:'ok', atencao:'warn', offline:'bad'};
  const scrRank = s=>playingOn(s).length ? 3 : (s.status === 'offline' ? 0 : (s.status === 'novo' ? 1 : 2));   // os ecrãs com problema primeiro: sem ligação, por emparelhar, nada a passar; depois os que estão a passar
  const playScr = screens.length ? '<div class="stiles">' + screens.map((s, i)=>({s:s, i:i, r:scrRank(s)})).sort((a, b)=>a.r - b.r || a.i - b.i).map(x=>x.s).map(function(s) {
    const pl = playingOn(s), dot = pl.length ? 'ok' : (s.status === 'offline' ? 'bad' : 'warn');
    const val = pl.length ? '<div class="st-v"><b>' + pl.length + '</b><span>' + (pl.length === 1 ? 'campanha online' : 'campanhas online') + '</span></div>' : '<div class="st-v"><span>' + (s.status === 'offline' ? 'Sem ligação' : (s.status === 'novo' ? 'Por emparelhar' : 'Nada a passar agora')) + '</span></div>';
    return '<button type="button" class="stile ' + (pl.length ? '' : dot) + '" data-a="open-screen" data-id="' + s.id + '"' + (pl.length ? ' title="' + esc(pl.map(c=>c.name).join(' · ')) + '"' : '') + '><span class="st-h"><i class="dot ' + dot + '"></i><span class="st-n">' + esc(s.venue) + '</span></span><span class="st-s">' + esc(s.spot) + '</span>' + val + '</button>';
  }).join('') + '</div>' : '<div class="empty">Ainda não há ecrãs.</div>';
  const playing = byScr ? playScr : playCamp;
  const playTog = '<div class="seg" role="group" aria-label="Ver por"><button type="button" data-a="play-view" data-m="camp" aria-pressed="' + (!byScr) + '">Por campanha</button><button type="button" data-a="play-view" data-m="screen" aria-pressed="' + byScr + '">Por ecrã</button></div>';
  const sg = suggestions(), cRep = can('relatorios.ver');
  const fewCtl = can('ecras.gerir') ? '<div class="few-ctl"><label for="few-min">Avisar ecrãs com menos de</label><input id="few-min" type="number" min="0" max="99" step="1" value="' + state.fewMin + '" data-a-change="few-min"><span>campanhas ativas</span></div>' : '';
  const ai = (sg.length ? sg.slice(0, 6).map(g=>sugHtml(g, cCamp, cSee, cRep)).join('') + (sg.length > 6 ? '<p class="hint">Mais ' + (sg.length - 6) + (sg.length - 6 === 1 ? ' sugestão' : ' sugestões') + ' depois de resolver estas.</p>' : '') : '<div class="empty">Sem sugestões por agora.</div>') + fewCtl;
  const pct = n=>total ? (n / total * 100).toFixed(2) : '0';
  const net = '<div class="netbar" role="img" aria-label="Estado da rede"><i style="width:' + pct(screens.filter(s=>s.status === 'online').length) + '%;background:var(--ok)"></i><i style="width:' + pct(att) + '%;background:var(--warn)"></i><i style="width:' + pct(off) + '%;background:var(--bad)"></i></div>'
    + '<div class="legend"><span style="--lc:var(--ok)">Online <b>' + screens.filter(s=>s.status === 'online').length + '</b></span><span style="--lc:var(--warn)">Atenção <b>' + att + '</b></span><span style="--lc:var(--bad)">Offline <b>' + off + '</b></span>' + (fora ? '<span style="--lc:var(--line-strong)" title="Fora do horário e sem sinal">Desligado · sem sinal <b>' + fora + '</b></span>' : '') + (fresh ? '<span style="--lc:var(--line-strong)">Por emparelhar <b>' + fresh + '</b></span>' : '') + '</div>';
  return kpis + '<div class="cols pn"><div class="stack">'
    + '<div class="card pn-att"><div class="card-h"><h2>Precisa de atenção</h2>' + (cSee ? '<button class="btn sm ghost" data-a="nav" data-v="ecras">Ver todos os ecrãs</button>' : '') + '</div><div class="card-b">' + al + '</div></div>'
    + '<div class="card pn-play"><div class="card-h"><h2>A reproduzir agora</h2>' + playTog + '</div><div class="card-b">' + playing + '</div></div>'
    + '</div><div class="stack">'
    + '<div class="pn-cal">' + calCard() + '</div>'
    + '<div class="card pn-ai"><div class="card-h"><h2>' + ic('spark') + 'Sugestões da IA</h2></div><div class="card-b">' + ai + '</div></div>'
    + '<div class="card pn-net"><div class="card-h"><h2>Estado da rede</h2></div><div class="card-b">' + net + '</div></div>'
    + (can('conteudos.ver') ? '<div class="card pn-disk"><div class="card-h"><h2>Armazenamento</h2></div><div class="card-b">' + diskCard() + '</div></div>' : '')
    + '</div></div>';
}
/* ---------- ecrãs ---------- */
/* campanha deste local cujos vídeos não têm a resolução do ecrã: não passa, mas continua visível na playlist */
const noFit = (c, s)=>statusOf(c) !== 'Terminada' && c.venues.indexOf(s.venue) > -1 && c.items.length > 0 && !c.items.some(i=>okFor(fileById(i.f), s));
function plState(c, s, L, h) {
  const pf = proofOf(s);
  if (pf) return ['off', 'Em pausa (comprovativo)', ''];
  if (noFit(c, s)) return ['off', 'Sem vídeo com esta resolução', ''];
  if (!c.items.length && statusOf(c) !== 'Pausada') return ['off', 'Sem vídeo hoje', ''];
  if (statusOf(c) === 'Pausada') return ['off', 'Em pausa', ''];
  if (statusOf(c) === 'Agendada') return ['sched', 'Agendada · ' + dShort.format(c.start), 'accent'];
  if (!screenOn(s, h)) return ['off', 'Ecrã desligado', ''];
  if (c.items.length && !c.items.some(function(i) {const d = itemDays(c, i); return d[0] <= today && d[1] >= today;})) return ['off', 'Sem vídeo hoje', ''];
  if (!onAt(c, today, h, s)) return ['off', (function() {const v = civs(c), nx = v.find(x=>x[0] > h), pv = v.filter(x=>x[1] <= h).pop(); return inIvs(v, h) ? 'Sem vídeo a esta hora' : (nx ? 'Entra às ' + nx[0] + 'h' : (pv ? 'Saiu às ' + pv[1] + 'h' : 'Sem vídeo a esta hora'));})(), ''];
  if (L.out.indexOf(c) > -1) return ['limit', 'Fora do limite agora', 'warn'];
  if (s.status === 'offline') return ['on', 'Passa a última lista guardada', 'warn dot'];
  return ['on', 'A passar agora', 'ok dot'];
}
/* mínimo de passagens por minuto da posição partilhada: um campo no cabeçalho do grupo */
const gmOf = m=>m.some(c=>c.priority === 'Alta') ? 0 : m.reduce((a, c)=>Math.max(a, +c.gmin || 0), 0);
function gmCtl(m, sid) {
  const g = gmOf(m), alta = m.filter(c=>c.priority === 'Alta');
  if (alta.length) return can('campanhas.gerir') ? '<span class="gm-warn">' + ic('alert') + 'Mínimo do grupo indisponível: ' + alta.map(c=>'«' + esc(c.name) + '»').join(', ') + (alta.length === 1 ? ' tem' : ' têm') + ' prioridade Alta. Passe todas as campanhas do grupo para Normal.</span>' : '';
  if (!can('campanhas.gerir')) return g ? '<span class="pill">Mínimo ' + g + '× por minuto</span>' : '';
  return '<label class="gm-ctl"><span class="muted">Mínimo do grupo</span><select data-a-change="gmin" data-g="' + esc(m[0].share) + '" data-s="' + esc(sid) + '" aria-label="Mínimo de passagens por minuto do grupo"><option value="0">Sem mínimo</option>'
    + [1, 2, 3, 4].map(n=>'<option value="' + n + '"' + (g === n ? ' selected' : '') + '>' + n + (n === 1 ? ' vez' : ' vezes') + ' por minuto</option>').join('') + '</select></label>';
}
/* posições da playlist: uma campanha sozinha, ou várias que partilham a posição (grupo) */
function plBlocks(list) {
  const bl = [], gi = {};
  list.forEach(function(c) {
    if (c.share && !isNil(gi[c.share])) {bl[gi[c.share]].m.push(c); return;}
    if (c.share)gi[c.share] = bl.length;
    bl.push({m:[c]});
  });
  return bl;
}
function ensureDraft(s) {if (!s.draft)s.draft = {order:playlistOf(s, false).map(c=>c.id), limit:s.limit}; return s.draft;}
function trimDraft(s) {
  const d = s.draft; if (!d) return;
  playlistOf(s, true); playlistOf(s, false);
  if (d.limit === s.limit && d.order.join() === s.order.join())s.draft = null;
}
/* avisos «não passa neste ecrã» que já foram ignorados */
const misfitIgn = s=>campaigns.filter(c=>noFit(c, s) && state.dismissed['iss-' + s.id + '-nofit-' + c.id]).length;
function screenNotes(s) {
  const out = [];
  const fitOut = [], hideFit = !!state.dismissed['fitoff-' + s.id];
  let nFit = 0;
  campaigns.filter(c=>statusOf(c) !== 'Terminada' && c.venues.indexOf(s.venue) > -1 && c.items.length).forEach(function(c) {
    const fs = c.items.map(i=>fileById(i.f)).filter(Boolean), ok = fs.filter(f=>okFor(f, s));
    if (!ok.length) {
      const nk = 'iss-' + s.id + '-nofit-' + c.id; if (state.dismissed[nk]) return;
      out.push('<div class="pl-warn">' + ic('alert') + '<span><b>«' + esc(c.name) + '» não passa neste ecrã.</b> Nenhum dos conteúdos está associado a este ecrã com a proporção certa (' + esc(resTxt(s)) + '). Acrescente uma versão adequada em Conteúdos.</span>' + (can('campanhas.gerir') ? '<button class="btn sm ghost" data-a="ign-issue" data-id="' + s.id + '" data-k="' + nk + '">Ignorar</button>' : '') + '</div>'); return;
    }
    ok.forEach(function(f) {
      const n = fitNote(f, s); if (!n) return;
      const k = s.id + '-' + f.id + '-' + c.id, seen = state.fitSeen[k] || (state.fitSeen[k] = Date.now());
      if (Date.now() - seen > FIT_MS) return;
      if (hideFit) {nFit++; return;}
      fitOut.push('<div class="pl-warn info">' + ic('check') + '<span><b>Ajuste automático.</b> «' + esc(f.name) + '» (' + esc(c.name) + ') foi ' + n + '.</span></div>');
    });
  });
  if (fitOut.length)out.push(fitOut.join('') + '<p class="hint"><button class="btn sm ghost" data-a="fit-hide" data-id="' + s.id + '">Ocultar avisos de ajuste</button></p>');
  if (hideFit && nFit)out.push('<p class="hint">' + (nFit === 1 ? '1 aviso de ajuste oculto.' : nFit + ' avisos de ajuste ocultos.') + ' <button class="btn sm ghost" data-a="fit-show" data-id="' + s.id + '">Mostrar</button></p>');
  return out.join('');
}
function playlistHtml(s) {
  const edit = can('playlist.gerir'), cf = cfgOf(s, true), list = playlistOf(s, true), lim = cf.limit;
  const h = Math.floor(hourNow), L = loopS(s, list, lim, today, h);
  const slot = {}; let acc = 0;
  /* uma só passagem: mostra o segundo em que entra; várias: só quantas vezes passa por volta */
  const slotN = {}, slotT = {};
  L.seq.forEach(function(c) {slotN[c.id] = (slotN[c.id] || 0) + 1; slotT[c.id] = slotT[c.id] || acc + '–' + (acc + c.dur) + '\u00A0s'; acc += c.dur;});
  Object.keys(slotN).forEach(function(id) {slot[id] = slotN[id] > 1 ? slotN[id] + ' passagens por volta' : slotT[id];});
  const stepper = edit ? '<span class="stepper" role="group" aria-label="Máximo de campanhas em simultâneo"><button class="btn sm" data-a="limit" data-id="' + s.id + '" data-d="-1" aria-label="Menos uma campanha">−</button><input class="lim-in" type="number" min="1" max="' + LIM_MAX + '" step="1" value="' + lim + '" data-a-change="limit-input" data-id="' + s.id + '" aria-label="Número máximo de campanhas em simultâneo"><button class="btn sm" data-a="limit" data-id="' + s.id + '" data-d="1" aria-label="Mais uma campanha">+</button></span>' : '<b>' + lim + '</b>';
  const draftBar = s.draft ? '<div class="pl-draft">' + ic('alert') + '<p>Alterações por enviar. O ecrã continua a mostrar a versão anterior.</p><button class="btn sm" data-a="preview" data-id="' + s.id + '">' + ic('eye') + 'Pré-visualizar</button>' + (edit ? '<button class="btn sm primary" data-a="pl-send" data-id="' + s.id + '">' + ic('upload') + 'Enviar para o ecrã</button><button class="btn sm ghost" data-a="pl-discard" data-id="' + s.id + '">Descartar</button>' : '') + '</div>' : '';
  const strip = '<div class="pl-strip"><span>' + (!screenOn(s, h) ? 'Ecrã desligado agora (' + schedTxt(s) + '). Ele ' + untilTxt(s) + '.' : (L.loop.length ? 'Às ' + h + 'h: <b>' + L.loop.length + (L.loop.length === 1 ? ' campanha' : ' campanhas') + '</b> em loop · <b>' + L.cycle + '\u00A0s</b> ' + (L.per > 1 ? 'por ronda de ' + L.per + ' voltas (as campanhas que partilham a posição passam à vez)' : 'por volta') + ' · passam <b>' + rateTxt(L) + '</b> por minuto' + (L.spot ? ' · mais o spot da Enif, 1× por volta (' + L.spot.dur + '\u00A0s já incluídos)' : (L.spot5 ? ' · ecrã cheio: o spot da Enif passa 1× a cada 5 min (' + L.spot5.dur + '\u00A0s)' : '')) : 'Sem campanhas em loop às ' + h + 'h.' + (houseFor(s).length ? ' Passa o spot da Enif.' : ' O ecrã mostra o fundo de espera.'))) + '</span>' + (s.draft ? '' : '<button class="btn sm" data-a="preview" data-id="' + s.id + '" style="margin-left:auto">' + ic('eye') + 'Pré-visualizar o ecrã</button>') + '</div>';
  const allW = screenIssues(s, true, true), nIgn = allW.filter(i=>i.ign).length + misfitIgn(s);
  const warns = allW.filter(i=>!i.ign).map(function(i) {
    const fix = edit ? limitFix(i) : 0;
    return '<div class="pl-warn' + (i.sev === 'info' ? ' info' : '') + '">' + ic(i.sev === 'info' && i.kind !== 'adj' ? 'check' : 'alert') + '<span>' + (i.kind === 'adj' ? '<b>Aviso. </b>' : (i.sev === 'info' ? '' : '<b>Conflito. </b>')) + issueText(i) + '</span>' + (fix ? '<button class="btn sm" data-a="limit-set" data-id="' + s.id + '" data-n="' + fix + '">Subir limite para ' + fix + '</button>' : '') + (edit && i.canIgn ? '<button class="btn sm ghost" data-a="ign-issue" data-id="' + s.id + '" data-k="' + esc(i.ik) + '">Ignorar</button>' : '') + '</div>';
  }).join('') + (nIgn ? '<p class="hint">' + (nIgn === 1 ? '1 aviso ignorado.' : nIgn + ' avisos ignorados.') + ' <button class="btn sm ghost" data-a="ign-reset" data-id="' + s.id + '">Voltar a mostrar</button></p>' : '');
  let items = '';
  const blocks = plBlocks(list);
  /* campanhas sem vídeo com a resolução do ecrã: entram na ordem normal (prioridade, início), sem setas nem número */
  const key = (a, b)=>(PRI[b.priority] || 1) - (PRI[a.priority] || 1) || a.start - b.start;
  const misfit = campaigns.filter(c=>noFit(c, s) && list.indexOf(c) < 0).sort(key);
  const bAt = function(c) {const k = blocks.findIndex(b=>b.m.some(m=>key(c, m) < 0)); return k < 0 ? blocks.length : k;};
  const extraAt = {}; misfit.forEach(function(c) {const k = bAt(c); (extraAt[k] = extraAt[k] || []).push(c);});
  const misRow = c=>row(c, 0, '');
  const mv = function(bi) {return edit ? '<span class="pl-btns"><button class="btn sm ghost" data-a="pl-move" data-id="' + s.id + '" data-i="' + bi + '" data-d="-1" aria-label="Subir na playlist"' + (bi === 0 ? ' disabled' : '') + '>' + ic('up') + '</button><button class="btn sm ghost" data-a="pl-move" data-id="' + s.id + '" data-i="' + bi + '" data-d="1" aria-label="Descer na playlist"' + (bi === blocks.length - 1 ? ' disabled' : '') + '>' + ic('down') + '</button></span>' : '';};
  const row = function(c, num, extra) {
    const st = plState(c, s, L, h), nv = liveItems(c).length;
    return '<div class="pl-item ' + st[0] + '">' + (num ? '<span class="pl-n">' + num + '</span>' : '') + '<span class="grow"><b class="ell" style="display:block">' + esc(c.name) + '</b><small class="muted">' + esc(c.client) + ' · ' + hrsC(c) + ' · ' + c.dur + '\u00A0s' + (nv > 1 ? ' · ' + nv + '\u00A0vídeos' : '') + (extra || '') + (slot[c.id] ? ' · <span class="pl-slot">' + (slotN[c.id] > 1 ? '' : 'no loop ') + slot[c.id] + '</span>' : '') + '</small></span><span class="pill ' + st[2] + '">' + st[1] + '</span>' + (num ? mv(num - 1) : '') + '</div>';
  };
  blocks.forEach(function(b, bi) {
    (extraAt[bi] || []).forEach(function(c) {items += misRow(c);});
    if (b.m.length < 2) {items += row(b.m[0], bi + 1, b.m[0].share ? ' · posição partilhada' : ''); return;}
    const act = b.m.filter(c=>L.loop.indexOf(c) > -1), k = act.length;
    items += '<div class="pl-group"><div class="pl-ghead"><span class="pl-n">' + (bi + 1) + '</span><span class="grow"><b class="ell" style="display:block">Posição partilhada · ' + b.m.length + ' campanhas</b><small class="muted">' + (k > 1 ? (gmOf(b.m) ? 'Passam à vez: agora são ' + k + ' no grupo e alternam sempre pela mesma ordem.' : 'Passam à vez, uma por volta: agora são ' + k + ' no grupo, cada uma passa 1 volta em ' + k + '.') : (k === 1 ? 'Agora só uma está ativa e fica com a posição.' : 'Nenhuma está ativa agora.')) + (gmOf(b.m) ? ' Garantido: o grupo passa pelo menos ' + gmOf(b.m) + (gmOf(b.m) === 1 ? ' vez' : ' vezes') + ' por minuto, à vez.' : '') + '</small></span>' + gmCtl(b.m, s.id) + mv(bi) + '</div>'
      + '<div class="pl-gm">' + b.m.map(function(c) {const q = act.indexOf(c); return row(c, 0, q > -1 && k > 1 && !gmOf(b.m) ? ' · volta ' + (q + 1) + ' de ' + k : '');}).join('') + '</div></div>';
  });
  (extraAt[blocks.length] || []).forEach(function(c) {items += misRow(c);});
  const sameVenue = screens.filter(x=>x.venue === s.venue).length > 1;
  const proofBtn = edit && !proofOf(s) && s.status !== 'novo' ? '<div style="margin-top:8px"><button class="btn sm" data-a="proof-open" data-id="' + s.id + '">' + ic('eye') + 'Gravar comprovativo (máx. 2 min)</button></div>' : '';
  return proofBar(s) + draftBar + '<div class="pl-head"><div><b>' + list.length + (list.length === 1 ? ' campanha' : ' campanhas') + '</b> <span class="muted">na playlist' + (blocks.length < list.length ? ' · ' + blocks.length + ' posições (há campanhas a partilhar a mesma posição)' : '') + '</span></div><div class="pl-limit"><span class="muted">Máximo em simultâneo</span>' + stepper + '</div></div>' + (s.autoLim ? '<p class="hint auto-lim">Limite aumentado automaticamente a ' + dShort.format(parseISO(s.autoLim.day)) + ' (' + s.autoLim.from + ' → ' + s.autoLim.to + '), por «' + esc(s.autoLim.camp) + '».</p>' : '')
    + strip + warns + screenNotes(s)
    + (items || '<p class="muted">Nenhuma campanha associada a este local.</p>')
    + '<p class="hint" style="margin-top:8px">A playlist corre sempre em loop, pela ordem acima, sem interrupções. Se o minuto não estiver completo, recomeça logo do início. O horário de cada campanha só diz quando ela entra e sai do loop.</p>'
    + proofBtn
    + (edit && sameVenue ? '<div style="margin-top:8px"><button class="btn sm" data-a="pl-copy-venue" data-id="' + s.id + '">Copiar esta playlist para os outros ecrãs de ' + esc(s.venue) + '</button></div>' : '');
}

const matchF = (s, f)=>f === 'todos' || (f === 'conflito' ? hasConf(s) : (f === 'porenviar' ? !!s.draft : s.status === f));
/* «A reproduzir» na lista de ecrãs: fica fixa na última campanha que foi adicionada (as campanhas guardam-se por ordem de criação) */
const latestOf = pl=>pl.reduce((a, c)=>campaigns.indexOf(c) > campaigns.indexOf(a) ? c : a, pl[0]);
const isVert = s=>/vertical/i.test(s.type || '');
/* desenho do ecrã: painel deitado com pé, ou totem em pé com base */
const tsIcon = s=>isVert(s)
  ? '<svg class="ts" viewBox="0 0 24 24" aria-hidden="true"><rect class="scr" x="7" y="2.5" width="10" height="16.5" rx="2"/><path d="M9.5 21.5h5M12 19v2.5"/></svg>'
  : '<svg class="ts" viewBox="0 0 24 24" aria-hidden="true"><rect class="scr" x="2.5" y="4.5" width="19" height="12.5" rx="2"/><path d="M8.5 20.5h7M12 17v3.5"/></svg>';
const rowPills = s=>{const al = s.status === 'atencao' && !diskLow(s) && !hasConf(s) ? alerts.find(x=>x.screen === s.id) : null; const a = (al ? '<span class="pill warn">' + esc(al.title) + '</span> ' : '') + (hasConf(s) ? '<span class="pill warn">Conflito</span> ' : '') + (diskLow(s) ? '<span class="pill bad">Disco quase cheio</span> ' : '') + (s.draft ? '<span class="pill accent">Por enviar</span>' : ''); return a ? '<span style="display:block;margin-top:3px">' + a + '</span>' : '';};
function viewScreens() {
  head('Ecrãs', screens.length + ' ecrãs registados em ' + new Set(screens.map(s=>s.venue)).size + ' locais', '<button class="btn primary" data-a="new-screen"' + LK() + '>' + ic('plus') + 'Novo ecrã</button>');
  const cnt = f=>screens.filter(s=>matchF(s, f)).length;
  const chips = [['todos', 'Todos'], ['online', 'Online'], ['atencao', 'Atenção'], ['offline', 'Offline'], ['fora', 'Desligado', 'Fora do horário e sem sinal'], ['conflito', 'Conflitos', 'Ecrãs onde duas campanhas disputam o mesmo espaço na playlist'], ['porenviar', 'Por enviar', 'Ecrãs com a playlist alterada e ainda não enviada']].map(f=>'<button class="chip" data-a="filter" data-f="' + f[0] + '"' + (f[2] ? ' title="' + f[2] + '"' : '') + ' aria-pressed="' + (state.filter === f[0]) + '">' + f[1] + ' <b>' + cnt(f[0]) + '</b></button>').join('');
  return '<div class="tools"><div class="search">' + ic('search') + '<input id="q" type="search" placeholder="Procurar por local, cidade ou código" value="' + esc(state.q) + '" aria-label="Procurar ecrãs"></div><div class="chips">' + chips + '</div></div><div class="card" id="screen-list"></div>';
}
function drawScreenList() {
  const q = state.q.trim().toLowerCase();
  const list = screens.filter(s=>matchF(s, state.filter) && (!q || (s.venue + ' ' + s.city + ' ' + s.id + ' ' + s.spot).toLowerCase().indexOf(q) > -1));
  const shown = list.slice(0, state.limit);
  const rows = shown.map(function(s) {
    const pl = playingOn(s);
    const play = s.status === 'offline' ? '<span class="muted">Última lista guardada</span>' : (s.status === 'novo' ? '<span class="muted">—</span>' : (!isOnNow(s) ? '<span class="muted">Desligado · ' + untilTxt(s) + '</span>' : (pl.length ? '<span class="play-c"><span class="ell">' + esc(latestOf(pl).name) + '</span>' + (pl.length > 1 ? '<span class="muted">+' + (pl.length - 1) + '</span>' : '') + '</span>' : '<span class="muted">Sem campanha agora</span>')));
    return '<button class="t-row" data-a="open-screen" data-id="' + s.id + '"><span style="min-width:0"><b class="ell" style="display:block">' + esc(s.venue) + ' · ' + esc(s.spot) + '</b><small class="mono">' + s.id + ' · ' + esc(s.city) + '</small>' + rowPills(s) + '</span><span class="hm"><span class="ty">' + tsIcon(s) + '<span style="min-width:0">' + esc(s.type) + '<small>' + resTxt(s) + '</small></span></span></span><span class="hm ell" style="min-width:0">' + esc(s.city) + '</span><span class="hm" style="min-width:0">' + play + '</span><span>' + statusPill(s.status) + '</span></button>';
  }).join('');
  $('#screen-list').innerHTML = '<div class="t-row t-head"><span>Ecrã</span><span class="hm">Tipo</span><span class="hm">Cidade</span><span class="hm">A reproduzir</span><span>Estado</span></div>'
    + (rows || '<div class="empty">' + (screens.length ? 'Nenhum ecrã corresponde à pesquisa. <button type="button" class="btn sm" data-a="clear-filters" style="margin-left:8px">Limpar filtros</button>' : 'Ainda não há ecrãs.' + (isAdm() ? ' Crie o primeiro em «Novo ecrã».' : '')) + '</div>')
    + (list.length > shown.length ? '<div class="more"><button class="btn" data-a="more">Ver tudo</button></div>' : (list.length > 10 ? '<div class="more"><button class="btn" data-a="less">Mostrar só 10</button></div>' : ''));
}
function logsFor(s) {
  const t = ms=>{const d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes());};
  const dur = m=>m < 60 ? m + '\u00A0min' : (m < 2880 ? Math.floor(m / 60) + '\u00A0h' : Math.floor(m / 1440) + ' dias');
  const since = ms=>{const d = new Date(ms), n = new Date(), y = new Date(n.getTime() - 864e5), same = (a, b)=>a.toDateString() === b.toDateString(); return (same(d, n) ? 'as ' : (same(d, y) ? 'ontem às ' : pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' às ')) + t(ms);};
  if (s.status === 'novo' || !s.lastSeen) return [['—', 'Ecrã registado. À espera da primeira ligação do player.', 'warn']];
  const out = [];
  if (s.status === 'offline') {out.push([t(s.lastSeen), 'Sem sinal desde ' + since(s.lastSeen) + ' (há ' + dur(s.sinceMin || 0) + '). O player deixou de responder.', 'bad']); out.push([t(s.lastSeen), 'Sem internet: o player continua a passar a última programação guardada no próprio ecrã. Nunca fica preto.', 'warn']);}
  else if (s.status === 'fora') {out.push([t(s.lastSeen), 'Fora do horário e sem sinal desde ' + since(s.lastSeen) + ' (há ' + dur(s.sinceMin || 0) + '). Pode estar desligado de propósito; se estiver sem internet, o player guarda o que passou e envia quando voltar.', 'warn']);}
  else if (s.status === 'atencao')out.push([t(s.lastSeen), s.issueLog || 'Falhas de reprodução.', 'warn']);
  else out.push([t(s.lastSeen), 'Último sinal recebido. Reprodução normal.', '']);
  if (s.nowCamp) {const c = campById(s.nowCamp); out.push([t(s.lastSeen), 'A passar «' + (c ? c.name : s.nowCamp) + '».', '']);}
  if (s.queue >= 10)out.push([t(s.lastSeen), s.queue + ' passagens ainda por enviar (o ecrã esteve sem ligação).', 'warn']);
  if (s.ver)out.push([t(s.lastSeen), 'Versão do player: ' + s.ver + '.', '']);
  return out;
}
function playerBox(s, open) {
  if (!isAdm()) return playerLocked();
  if (!s.playerKey) return '';
  const link = location.origin + '/player/?code=' + encodeURIComponent(s.id) + '&key=' + encodeURIComponent(s.playerKey);
  const cmd = '.\\instalar-player-windows.ps1 -Servidor "' + location.origin + '" -Codigo "' + s.id + '" -Chave "' + s.playerKey + '"';
  return '<details class="proof-log"' + (open ? ' open' : '') + '><summary class="sec-t">Player</summary><dl class="facts"><div><dt>Código</dt><dd class="mono">' + esc(s.id) + '</dd></div><div><dt>Chave</dt><dd class="mono">' + esc(s.playerKey) + '</dd></div>'
    + '<div style="grid-column:1/-1"><dt>Ligação para abrir no ecrã</dt><dd class="mono" style="word-break:break-all;font-weight:500">' + esc(link) + '</dd></div></dl>'
    + '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="copy" data-t="' + esc(link) + '">' + ic('check') + 'Copiar ligação</button><button class="btn sm" data-a="copy" data-t="' + esc(cmd) + '">Copiar comando de instalação</button></div>'
    + '<p class="hint" style="margin-top:8px">Abra a ligação no browser do ecrã, ou use o instalador para Windows (pasta «scripts» do projeto). A chave é secreta: quem a tiver pode fazer-se passar por este ecrã.</p></details>';
}
function pairModal(s) {
  modal('<div class="modal-h"><h2>Ecrã registado</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p><b>' + esc(s.venue) + ' · ' + esc(s.spot) + '</b> (' + esc(s.id) + ') já está na lista.</p><p class="muted" style="margin-top:6px">Quando o player se ligar, o estado passa a Online.</p>' + playerBox(s, true) + '</div><div class="modal-f"><button class="btn primary" data-a="close">Concluir</button></div>');
}
/* ---------- saúde do ecrã (últimas 24 h): reinícios, sinais perdidos e vídeos a falhar ---------- */
const healthCache = {};
function healthNum(h) {return h ? h.fails.filter(f=>{const x = fileById(f.id); return !(x && x.qIgn);}).length + (h.gaps.length > 2 ? 1 : 0) : 0;}
function healthCell(s) {
  if (s.status === 'novo') return '';
  const h = healthCache[s.id], n = healthNum(h);
  return '<div class="fw"><dt>Saúde do ecrã</dt><dd><button type="button" class="btn sm" data-a="health" data-id="' + s.id + '">' + ic('heart') + 'Últimas 24 h' + (n ? ' <span class="pill warn" style="margin-left:6px">' + n + (n === 1 ? ' aviso' : ' avisos') + '</span>' : '') + '</button></dd></div>';
}
function healthModal(id, h) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  const hm = ts=>{const d = new Date(ts); return pad(d.getHours()) + ':' + pad(d.getMinutes());}, dm = ts=>{const d = new Date(ts); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + hm(ts);};
  const gapMin = h.gaps.reduce((a, g)=>a + g.min, 0), nF = h.fails.length;
  const tile = (l, v, sub, cls)=>'<div class="hl ' + (cls || '') + '"><span class="muted">' + l + '</span><b>' + v + '</b><small class="muted">' + sub + '</small></div>';
  const rows = h.fails.map(function(f) {
    const x = fileById(f.id), c = x ? qCheck(x) : null;
    return '<div class="hf"><div><b>' + esc(f.name) + '</b><span class="muted"> · falhou ' + f.n + ' vezes · última a ' + dm(f.last) + '</span></div>' + (f.why ? '<small class="muted">Motivo: ' + esc(f.why) + '.</small>' : '') + (c && c.lvl !== 'ok' && !x.qIgn ? '<small class="muted">' + esc(c.msgs[0]) + '</small>' : '') + (f.times && f.times.length ? '<small class="muted" style="line-height:1.6">' + f.times.map(t=>dm(t.ts) + (t.why && t.why !== f.why ? ' (' + esc(t.why) + ')' : '')).join(' · ') + '</small>' : '') + (x ? '<button class="btn sm ghost" data-a="content-view" data-id="' + x.id + '">Ver conteúdo</button>' : '') + '</div>';
  }).join('');
  modal('<div class="modal-h"><div><h2>Saúde do ecrã</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · ' + s.id + ' · últimas 24 horas</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div class="health">' + tile('Reinícios', h.boots.length, h.boots.length ? 'última às ' + hm(h.boots[0].ts) : 'nenhum', '') + tile('Sinais perdidos', h.gaps.length, h.gaps.length ? gapMin + '\u00A0min no total' : 'nenhum', h.gaps.length > 2 ? 'warn' : '') + tile('Vídeos com falhas', nF, nF ? 'ver abaixo' : 'nenhum', nF ? 'warn' : '') + '</div>'
    + (h.gaps.length ? '<h3 class="sec-t">Sinais perdidos</h3>' + h.gaps.map(g=>'<div class="log warn"><time style="width:auto;white-space:nowrap">' + dm(g.ts) + '</time><span>Sem sinal durante ' + g.min + '\u00A0min</span></div>').join('') : '')
    + (h.boots.length ? '<h3 class="sec-t">Reinícios</h3>' + h.boots.map(b=>'<div class="log"><time style="width:auto;white-space:nowrap">' + dm(b.ts) + '</time><span>' + (b.kind === 'pc' ? (b.why === 'plataforma' ? 'O PC reiniciou: pedido na plataforma (Reiniciar PC)' : 'O PC arrancou') : ({'pedido':'O player reiniciou: pedido na plataforma ou na ficha do ecrã', 'atualização':'O player reiniciou: versão nova do player', 'preso':'O player reiniciou sozinho: estava parado há mais de 10 minutos', '3h':'O player reiniciou sozinho: reinício diário das 3h', 'falhas':'O player reiniciou sozinho: vídeos a falhar 3 vezes seguidas (reinício automático)', 'plataforma':'O PC reiniciou: pedido na plataforma (Reiniciar PC)'}[b.why] || 'O player reiniciou: PC ligado de novo, janela fechada ou falha de energia')) + '</span></div>').join('') : '')
    + (nF ? '<h3 class="sec-t">Vídeos a falhar</h3><div class="hfs">' + rows + '</div>' : '<p class="hint" style="margin:12px 0 0">Sem vídeos a falhar nas últimas 24 horas.</p>')
    + (can('ecras.reiniciar') && s.equip === 'windows' && s.status !== 'novo' && s.status !== 'offline' ? '<h3 class="sec-t" style="margin-top:22px">Manutenção do PC</h3><div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap"><span class="hint">Só se o PC precisar mesmo de reiniciar (por exemplo, para atualizar).</span><button type="button" class="btn ghost sm" data-a="restart-pc" data-id="' + s.id + '">Reiniciar PC…</button></div>' : can('ecras.reiniciar') && s.equip !== 'windows' && s.status !== 'novo' ? '<h3 class="sec-t" style="margin-top:22px">Manutenção do PC</h3><p class="hint">' + (s.equip === 'android' ? 'Este ecrã é uma caixa Android: não tem «Reiniciar PC».' : 'Para ter «Reiniciar PC…», escolha «PC Windows» em «Equipamento» (botão «Alterar» da Resolução).') + '</p>' : '')
    + '</div><div class="modal-f"><button class="btn" data-a="open-screen" data-id="' + id + '">Voltar ao ecrã</button></div>');
}
function screenModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  const pl = playingOn(s);
  const al = alerts.filter(a=>a.screen === id);
  const canG = can('ecras.gerir'), canA = can('alertas.resolver');
  const ai = al.filter(a=>a.sev === 'ia').map(a=>'<div class="ai-box">' + ic('spark') + '<span class="hint">' + esc(a.detail) + '</span></div>').join('');
  modal('<div class="modal-h"><div><h2>' + esc(s.venue) + ' · ' + esc(s.spot) + (canG ? ' <button class="btn ghost sm name-edit" data-a="edit-name" data-id="' + s.id + '" aria-label="Alterar o nome do ecrã" title="Alterar o nome">' + ic('pencil') + '</button>' : '') + '</h2><p class="muted mono">' + s.id + ' · ' + esc(s.city) + '</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b">' + ai + '<dl class="facts"><div><dt>Estado</dt><dd>' + statusPill(s.status) + ' ' + equipPill(s) + (s.miss > 0 ? ' <span class="pill warn" title="Ficheiros que ainda não chegaram ao PC deste ecrã">A descarregar ' + s.miss + (s.miss === 1 ? ' ficheiro' : ' ficheiros') + '</span>' : '') + '</dd></div>'
    + '<div><dt>Disco do PC</dt><dd>' + (s.disk ? gbTxt(s.disk.total - s.disk.free) + ' de ' + gbTxt(s.disk.total) + '\u00A0GB ' + (diskLow(s) ? '<span class="pill bad">Quase cheio</span>' : '<span class="pill ok">Livre ' + gbTxt(s.disk.free) + '\u00A0GB</span>') : '—') + '</dd></div>'
    + '<div><dt>Última ligação</dt><dd>' + (s.ping || '—') + '</dd></div>'
    + '<div><dt>Disponibilidade (7 dias)</dt><dd>' + (s.uptime || '—') + '</dd></div>'
    + '<div><dt>Brilho</dt><dd>' + briTxt(s) + (canG ? ' <button class="btn sm ghost" data-a="edit-bri" data-id="' + s.id + '">Alterar</button>' : '') + '</dd></div>'
    + '<div><dt>Horário</dt><dd>' + esc(schedTxt(s)) + (canG ? ' <button class="btn sm ghost" data-a="edit-place" data-id="' + s.id + '">Alterar</button>' : '') + '</dd></div>'
    + '<div><dt>A reproduzir' + (s.status !== 'novo' && s.status !== 'offline' && can('ecras.ver') ? '<button class="btn sm ghost" data-a="live-shot" data-id="' + s.id + '" title="Ver agora o que está no ecrã" aria-label="Ver agora o que está no ecrã" style="padding:2px 6px;margin:-6px 0 -6px 6px;vertical-align:middle">' + ic('monitor') + '</button>' : '') + '</dt><dd>' + (pl.length ? esc(pl[0].name) + (pl.length > 1 ? ' <span class="muted">+' + (pl.length - 1) + '</span>' : '') : (s.status !== 'novo' && !isOnNow(s) ? 'Desligado' : '—')) + '</dd></div>'
    + '<div><dt>Resolução</dt><dd>' + resTxt(s) + ' <button class="btn sm ghost" data-a="edit-res" data-id="' + s.id + '"' + LK() + '>Alterar</button>' + '</dd></div>'
    + healthCell(s)
    + '<div><dt>Localização</dt><dd>' + locTxt(s, canG ? '<button class="btn sm ghost" data-a="edit-place" data-id="' + s.id + '">Alterar</button>' : '') + '</dd></div>' + advCell(s, canG) + fichaCell(s) + lockBox(advPanel(s, true)) + '<div style="grid-column:1/-1"><dt>Estimativa de audiência</dt><dd style="font-weight:500">' + confBox(s) + '</dd></div></dl>'
    + '<h3 class="sec-t">Playlist</h3>' + (s.status === 'novo' ? '<p class="hint">Ecrã ainda sem ligação do player: a ordem abaixo é uma simulação do que vai passar quando ele ligar.</p>' : '') + playlistHtml(s) + (s.status === 'novo' ? '' : proofLogHtml(s))
    + '<h3 class="sec-t">Registo recente</h3>' + logsFor(s).map(l=>'<div class="log ' + l[2] + '"><time>' + l[0] + '</time><span>' + esc(l[1]) + '</span></div>').join('')
    + failsHtml(s)
    + playerBox(s) + '</div>'
    + '<div class="modal-f scr-f"><div class="scr-acts">' + (al.length && canA ? '<button class="btn" data-a="resolve-screen" data-id="' + s.id + '">Resolver alertas</button>' : '') + ((canG || can('playlist.gerir')) && s.status !== 'novo' && s.status !== 'offline' ? '<button class="btn" data-a="sync-now" data-id="' + s.id + '">Atualizar agora</button>' : '') + (canG && s.status !== 'novo' ? '<button class="btn" data-a="restart" data-id="' + s.id + '">Reiniciar player</button>' : '') + '<button class="btn" data-a="del-screen" data-id="' + s.id + '" style="color:var(--bad)"' + LK() + '>Eliminar ecrã</button>' + '</div><button class="btn primary" data-a="close">Fechar</button></div>');
  if (s.status !== 'novo' && !healthCache[id])loadHealth(id);
}
function loadHealth(id) {
  api('GET', '/api/screens/' + encodeURIComponent(id) + '/saude').then(function(h) {
    healthCache[id] = h;
    const b = document.querySelector('#modal-root [data-a="health"][data-id="' + id + '"]'), c = b ? b.closest('dd') : null;
    if (c) c.innerHTML = healthCell(screens.find(x=>x.id === id)).replace(/^<div[^>]*><dt>[^<]*<\/dt><dd>/, '').replace(/<\/dd><\/div>$/, '');
  }).catch(function() {/* sem ação: o botão continua a funcionar */});
}
const failsState = {};
/* troca só a secção das falhas, sem redesenhar a ficha (redesenhar mostrava, por instantes, a lista toda da playlist) */
function swapFails(id, d) {
  const s = screens.find(x=>x.id === id);
  if (!s || !d || !d.isConnected) {reopenScreen(id); return;}
  d.outerHTML = failsHtml(s);
  limitRows();
}
function failsHtml(s) {
  const f = failsState[s.id];
  if (!f) return '<details class="proof-log"><summary class="sec-t" data-a="fails" data-id="' + s.id + '">Falhas de reprodução</summary></details>';
  const when = ts=>{const d = new Date(ts); return pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());};
  return '<details class="proof-log" open><summary class="sec-t" data-a="fails-hide" data-id="' + s.id + '">Falhas de reprodução <small>(últimos 14 dias' + (f.total ? ' · ' + f.total : '') + ')</small></summary>'
    + (f.rows.length ? f.rows.map(r=>'<div class="log bad"><time style="width:auto;white-space:nowrap">' + when(r.ts) + '</time><span>' + esc(r.camp) + ' · ' + esc(r.file) + ': ' + esc(r.why) + '</span></div>').join('') + (f.total > f.rows.length ? '<div class="log"><span>A mostrar as últimas ' + f.rows.length + '.</span></div>' : '') : '<div class="log"><span>Sem falhas nos últimos 14 dias.</span></div>')
    + '</details>';
}
function reopenScreen(id) {
  const o = $('.overlay'), st = o ? o.scrollTop : 0;
  screenModal(id);
  limitRows();   // aplica já o limite das listas (sem isto, a lista toda aparecia por instantes)
  const n = $('.overlay'); if (n) {n.scrollTop = st; const m = n.querySelector('.modal'); if (m)m.classList.add('still');}   // reabrir para atualizar não repete a animação de entrada (era isso que piscava)
}
/* ---------- pré-visualização do ecrã ---------- */
let pv = null, pvTimer = null;
function pvStop() {if (pvTimer) {clearInterval(pvTimer); pvTimer = null;}}
function pvAspect(s) {const u = usefulDims(s); return u ? [u.w, u.h] : [16, 9];}
function pvCalc() {
  const s = screens.find(x=>x.id === pv.id), dr = pv.ver === 'draft' && !!s.draft;
  const h = isNil(pv.h) ? Math.floor(hourNow) : pv.h;
  return {s:s, dr:dr, h:h, L:loopS(s, playlistOf(s, dr), cfgOf(s, dr).limit, today, h)};
}
function pvPos(L, t) {
  if (!L.cycle) return null;
  const p = ((t % L.cycle) + L.cycle) % L.cycle; let acc = 0;
  for (let i = 0; i < L.seq.length; i++) {const d = L.seq[i].dur; if (p < acc + d) return {i:i, at:p - acc, left:acc + d - p}; acc += d;}
  return {i:0, at:0, left:L.seq[0].dur};
}
function pvTl(L) {
  if (!L.spot5) return {tl:pv.t, sp:null};
  const blk = SPOT_GAP + L.spot5.dur, k = Math.floor(pv.t / blk), u = pv.t - k * blk;
  return u >= SPOT_GAP ? {tl:pv.t, sp:{k:k, at:u - SPOT_GAP}} : {tl:k * SPOT_GAP + u, sp:null};
}
function previewModal(id, ver) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  pv = {id:id, ver:ver || (s.draft ? 'draft' : 'live'), h:null, t:0, speed:1, playing:true, last:''};
  pvDraw();
}
function pvDraw() {
  const C = pvCalc(), s = C.s, L = C.L, edit = can('playlist.gerir'), ar = pvAspect(s);
  const hourOpts2 = '<option value=""' + (isNil(pv.h) ? ' selected' : '') + '>Agora (' + pad(Math.floor(hourNow)) + 'h)</option>' + Array.from({length:24}, (_, h)=>'<option value="' + h + '"' + (pv.h === h ? ' selected' : '') + '>Hoje às ' + pad(h) + 'h</option>').join('');
  const ver = s.draft ? '<div class="seg sm" role="group" aria-label="Versão a pré-visualizar"><button data-a="pv-ver" data-v="live" aria-pressed="' + (!C.dr) + '">Em exibição</button><button data-a="pv-ver" data-v="draft" aria-pressed="' + C.dr + '">Por enviar</button></div>' : '';
  const line = L.seq.map(function(c) {return '<span style="flex:' + c.dur + ' 1 0;--bc:var(--c' + c.color + ')" title="' + esc(c.name) + '"><b class="ell">' + (c.house ? 'E' : L.loop.indexOf(c) + 1) + '</b></span>';}).join('');
  const out = L.out.length ? '<p class="hint" style="margin-top:6px">Fora do limite a esta hora: ' + names(L.out.map(c=>c.id)) + '.</p>' : '';
  const warn = screenIssues(s, C.dr).filter(i=>(i.sev === 'warn' || i.kind === 'adj') && C.h >= i.h0 && C.h < i.h1).map(i=>i.sev === 'warn' ? '<div class="pl-warn">' + ic('alert') + '<span><b>Conflito. </b>' + issueText(i) + '</span></div>' : '<div class="pl-warn info">' + ic('alert') + '<span><b>Aviso. </b>' + issueText(i) + '</span></div>').join('');
  modal('<div class="modal-h"><div><h2>Pré-visualização</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · <span class="mono">' + s.id + '</span></p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b"><div class="pv-ctl">' + ver + '<select id="pv-hour" data-a-change="pv-hour" aria-label="Hora a pré-visualizar" style="width:auto;border-radius:999px">' + hourOpts2 + '</select></div>'
    + '<div class="pv-wrap"><div class="pv-stage" id="pv-stage" style="aspect-ratio:' + ar[0] + '/' + ar[1] + ';width:min(100%,' + (46 * ar[0] / ar[1]).toFixed(1) + 'vh)"></div></div>'
    + '<div class="pv-ctl"><button class="btn sm" data-a="pv-prev" aria-label="Campanha anterior">' + ic('left') + '</button><button class="btn sm" id="pv-play" data-a="pv-toggle">' + ic('pause') + 'Pausa</button><button class="btn sm" data-a="pv-next" aria-label="Campanha seguinte">' + ic('right') + '</button><button class="btn sm ghost" id="pv-speed" data-a="pv-speed">Velocidade 1×</button>' + (L.spot5 ? '<button class="btn sm ghost" data-a="pv-spot">Ver o spot (5 min)</button>' : '') + '</div>'
    + (L.loop.length ? '<div class="pv-line" id="pv-line">' + line + '</div><p class="hint">' + (L.per > 1 ? 'Uma ronda de ' + L.per + ' voltas' : 'Uma volta do loop') + ': <b>' + L.cycle + '\u00A0s</b>' + (L.spot ? ' (com o spot da Enif)' : '') + ' · passam <b>' + rateTxt(L) + '</b> por minuto.' + (L.spot5 ? ' Como o ecrã está cheio, o spot da Enif (' + L.spot5.dur + '\u00A0s) interrompe o loop 1 vez a cada 5 minutos (a simulação mostra-o: use «Ver o spot» para saltar até lá).' : '') + '</p>' : '')
    + out + warn
    + '<p class="hint" style="margin-top:10px">Simulação da ordem e do tempo de cada campanha, na resolução do ecrã (' + resTxt(s) + '). Mostra o que o ecrã vai passar com a playlist ' + (C.dr ? 'por enviar' : 'atual') + ', não os vídeos reais.</p></div>'
    + '<div class="modal-f"><button class="btn" data-a="open-screen" data-id="' + s.id + '">Voltar ao ecrã</button>' + (C.dr && edit ? '<button class="btn primary" data-a="pl-send" data-id="' + s.id + '">' + ic('upload') + 'Enviar para o ecrã</button>' : '<button class="btn primary" data-a="close">Fechar</button>') + '</div>');
  pv.last = '';
  pvPaint(true);
  pvStop();
  pvTimer = setInterval(function() {
    if (!pv || !$('#pv-stage')) {pvStop(); return;}
    if (!pv.playing) return;
    pv.t += pv.speed; pvPaint(false);
  }, 1000);
}
function pvPaint(force) {
  const st = $('#pv-stage'); if (!st || !pv) return;
  const C = pvCalc(), L = C.L, T = pvTl(L), P = T.sp ? null : pvPos(L, T.tl);
  if (T.sp) {
    const hs = houseFor(C.s), f = hs[T.sp.k % hs.length], d = L.spot5.dur, key = 'sp5:' + T.sp.k;
    if (pv.last !== key) {
      st.innerHTML = '<div class="pv-face" style="background:linear-gradient(135deg,#1b2740,#0b0f1a)">' + (f && f.url ? '<img class="pv-img" src="' + f.url + '" alt="">' : '') + '<div class="nm">Spot da Enif</div><div class="cl">Interrompe o loop 1 vez a cada 5 min</div><div class="fl">' + esc(f ? f.name : '') + '</div></div><span class="pv-badge">Spot da Enif</span><span class="pv-time" id="pv-time"></span><div class="pv-bar"><i id="pv-prog"></i></div>';
      pv.last = key;
      document.querySelectorAll('#pv-line span').forEach(function(sp) {sp.classList.remove('cur');});
    }
    const pr0 = $('#pv-prog'), tm0 = $('#pv-time');
    if (pr0)pr0.style.width = Math.min(100, (T.sp.at + 1) / d * 100) + '%';
    if (tm0)tm0.textContent = Math.ceil(d - T.sp.at) + '\u00A0s';
    return;
  }
  if (!P) {
    const hf0 = screenOn(C.s, C.h) ? houseFor(C.s) : [], sp0 = hf0.length ? spotOf(C.s) : null, kk = sp0 ? Math.floor(pv.t / sp0.dur) % hf0.length : 0, key = 'none' + kk;
    if (pv.last !== key) {const hf = hf0.slice(kk).concat(hf0.slice(0, kk));
      st.innerHTML = hf.length ? '<div class="pv-face" style="background:linear-gradient(135deg,#1b2740,#0b0f1a)">' + (hf[0].url ? '<img class="pv-img" src="' + hf[0].url + '" alt="">' : '') + '<div class="nm">Spot da Enif</div><div class="cl">Sem campanhas a esta hora</div><div class="fl">' + esc(hf[0].name) + '</div></div>' : '<div class="pv-face" style="background:#0b0f1a"><div class="nm">' + (screenOn(C.s, C.h) ? 'Sem campanhas a esta hora' : 'Ecrã desligado a esta hora') + '</div><div class="cl">' + (screenOn(C.s, C.h) ? 'O ecrã mostra o fundo de espera.' : esc(schedTxt(C.s))) + '</div></div>'; pv.last = key;}
    return;
  }
  const c = L.seq[P.i];
  const occ = c.house ? 0 : L.seq.slice(0, P.i + 1).filter(x=>x === c).length - 1, mnt = c.house ? Math.floor((C.h * 3600 + T.tl) / L.cycle) : Math.floor((C.h * 3600 + T.tl) / L.cycle) * (L.occ[c.id] || 1) + occ, idx = P.i + ':' + Math.floor(T.tl / L.cycle) + ':' + mnt;
  if (force || pv.last !== idx) {
    const it = c.house ? null : itemOn(c, C.h, C.dr, mnt, C.s), f = c.house ? c.files[mnt % c.files.length] : (it ? fileById(it.f) : null);
    const bg = c.house ? 'linear-gradient(135deg,#1b2740,#0b0f1a)' : 'linear-gradient(135deg,color-mix(in srgb,var(--c' + c.color + ') 72%,#000),color-mix(in srgb,var(--c' + c.color + ') 32%,#000))';
    st.innerHTML = '<div class="pv-face" style="background:' + bg + '">'
      + (f && f.url ? '<img class="pv-img" src="' + f.url + '" alt="">' : '') + '<div class="nm">' + esc(c.name) + '</div><div class="cl">' + esc(c.client) + '</div><div class="fl">' + (f ? esc(f.name) : 'Sem conteúdo associado') + '</div></div>'
      + '<span class="pv-badge">' + (c.house ? 'Spot da Enif' : 'Campanha ' + (L.loop.indexOf(c) + 1) + ' de ' + L.loop.length) + '</span><span class="pv-time" id="pv-time"></span><div class="pv-bar"><i id="pv-prog"></i></div>';
    pv.last = idx;
    document.querySelectorAll('#pv-line span').forEach(function(sp, i) {sp.classList.toggle('cur', i === P.i);});
  }
  const pr = $('#pv-prog'), tm = $('#pv-time');
  if (pr)pr.style.width = Math.min(100, (P.at + 1) / c.dur * 100) + '%';
  if (tm)tm.textContent = Math.ceil(P.left) + '\u00A0s';
}
function pvJump(dir) {
  const C = pvCalc(), L = C.L, T = pvTl(L), P = T.sp ? null : pvPos(L, T.tl); if (!P) return;
  if (dir > 0)pv.t = pv.t - P.at + L.seq[P.i].dur;
  else if (P.at > 1)pv.t = pv.t - P.at;
  else pv.t = pv.t - P.at - L.seq[(P.i + L.seq.length - 1) % L.seq.length].dur;
  pvPaint(true);
}

function newScreenModal() {
  modal('<form data-form="screen" novalidate><div class="modal-h"><h2>Novo ecrã</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div class="field"><label for="ns-venue">Local</label><input id="ns-venue" name="venue" list="venues" placeholder="Ex.: Centro Comercial Atlântico" autocomplete="off"><datalist id="venues">' + venues.map(v=>'<option value="' + esc(v) + '">').join('') + '</datalist></div>'
    + '<div class="grid2"><div class="field"><label for="ns-spot">Posição no local</label><input id="ns-spot" name="spot" placeholder="Ex.: Entrada principal"></div><div class="field"><label for="ns-city">Cidade</label><input id="ns-city" name="city" placeholder="Ex.: Lisboa"></div></div>'
    + '<div class="field"><label for="ns-type">Tipo de ecrã</label><select id="ns-type" name="type">' + typeNames.map((t, i)=>'<option value="' + i + '">' + t + '</option>').join('') + '</select></div>'
    + '<div class="field"><label for="ns-lim">Máximo de campanhas em simultâneo</label><input id="ns-lim" name="limit" type="number" min="1" max="' + LIM_MAX + '" step="1" value="5"><span class="hint hint-x">Quantas campanhas entram no loop deste ecrã. Pode alterar depois na playlist.</span></div>'
    + resField('auto') + placeFields(null, true)
    + '<p class="hint">Se ainda não sabe a resolução, deixe em detetar automaticamente: o player envia-a quando se ligar. Depois de guardar, recebe o código e a chave do player, que pode voltar a ver na ficha do ecrã.</p><p class="err" id="form-err" role="alert"></p></div>'
    + '<div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar ecrã</button></div></form>');
  const i = $('#ns-venue'); if (i)i.focus();
}

/* ---------- campanhas ---------- */
function fmtPpm(x) {return String(Math.round(x * 100) / 100).replace('.', ',');}
/* modalidades de passagem vendidas; qualquer outro valor é «Outra» */
const MODS = [{v:2, t:'2× por minuto'}, {v:1, t:'1× por minuto'}, {v:0.2, t:'1× a cada 5 minutos'}];
const modIdx = x=>MODS.findIndex(m=>Math.abs(m.v - x) < 1e-9);
function modTxt(x) {return x >= 1 ? fmtPpm(x) + '×/min' : '1× a cada ' + fmtPpm(Math.round(60 / x / 60 * 10) / 10) + '\u00A0min';}
function modOpts(x) {return MODS.map(m=>'<option value="' + m.v + '"' + (modIdx(x) > -1 && MODS[modIdx(x)] === m ? ' selected' : '') + '>' + m.t + '</option>').join('') + '<option value="custom"' + (modIdx(x) < 0 ? ' selected' : '') + '>Outra…</option>';}
function ppmHint(x, dur) {
  if (!(x > 0)) return '';
  const perHour = Math.round(x * 60 * 100) / 100, sec = 60 / x;
  const every = sec >= 120 ? '1 a cada ' + fmtPpm(Math.round(sec / 60 * 10) / 10) + '\u00A0min' : '1 a cada ' + fmtPpm(Math.round(sec)) + '\u00A0s';
  return '= ' + fmtPpm(perHour) + ' passagens por hora (' + every + ')' + (dur > 0 ? '. Num minuto cabem ' + Math.floor(60 / dur) + ' vídeos de ' + dur + '\u00A0s.' : '');
}
const normQ = t=>String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
/* pesquisa de campanhas: nome, cliente, tipo de negócio, local, estado e prioridade (sem distinguir acentos) */
function campMatch(c, q) {
  if (state.cscr !== 'all' && !playScreens(c).some(s=>s.id === state.cscr)) return false;
  if (!q) return true;
  const hay = normQ([c.name, c.client, c.sector, c.venues.join(' '), statusOf(c), c.priority, c.id].join(' '));
  return q.split(' ').every(w=>hay.indexOf(w) > -1);
}
const campSpan = ()=>state.cspan;
const mFmt = new Intl.DateTimeFormat('pt-PT', {month:'long', year:'numeric'});
function campDays() {
  if (campSpan() === 'mes') {
    const f = new Date(today.getFullYear(), today.getMonth() + state.cmonth, 1), n = new Date(f.getFullYear(), f.getMonth() + 1, 0).getDate();
    return Array.from({length:n}, (_, i)=>addDays(f, i));
  }
  const mon = addDays(today, -((today.getDay() + 6) % 7) + state.week * 7);
  return [0, 1, 2, 3, 4, 5, 6].map(i=>addDays(mon, i));
}
function campList(q) {
  const order = {Ativa:0, Pausada:1, Agendada:2, Terminada:3};
  const idx = new Map(campaigns.map((c, i)=>[c, i])), dir = state.ccal === 'old' ? 1 : -1;
  return campaigns.filter(c=>campMatch(c, q)).sort((a, b)=>(statusOf(a) === 'Terminada') - (statusOf(b) === 'Terminada') || dir * (idx.get(a) - idx.get(b)));
}
/* vista por mês: inícios e fins em cada dia; no telemóvel pontos no dia e a lista do dia escolhido por baixo */
const mDayFmt = new Intl.DateTimeFormat('pt-PT', {weekday:'long', day:'numeric', month:'long'});
function mEvent(e) {
  return '<button class="mev ' + e.k + '" data-a="edit-camp" data-id="' + e.c.id + '" style="--bc:var(--c' + e.c.color + ')" title="' + esc((e.k === 'ini' ? 'Começa: ' : 'Acaba: ') + e.c.name + ' · ' + e.c.client) + '"><i></i><em>' + (e.k === 'ini' ? 'Começa' : 'Acaba') + '</em><span class="ell">' + esc(e.c.name) + '</span></button>';
}
function monthGrid() {
  const f = new Date(today.getFullYear(), today.getMonth() + state.cmonth, 1), l = new Date(f.getFullYear(), f.getMonth() + 1, 0);
  const start = addDays(f, -((f.getDay() + 6) % 7)), nW = Math.ceil((dayDiff(l, start) + 1) / 7), list = campList(normQ(state.cq));
  if (!list.length) return '<div class="empty">Nenhuma campanha corresponde à pesquisa ou ao ecrã escolhido.</div>';
  const evOf = function(d) {
    const ev = [];
    list.forEach(function(c) {
      if (dayDiff(c.start, d) === 0) ev.push({c:c, k:'ini'});
      if (dayDiff(c.end, d) === 0) ev.push({c:c, k:'fim'});
    });
    return ev;
  };
  const inMonth = state.mday && dayDiff(new Date(state.mday + 'T00:00'), f) >= 0 && dayDiff(new Date(state.mday + 'T00:00'), l) <= 0;
  const sel = inMonth ? state.mday : (state.cmonth === 0 ? iso(today) : iso(f));
  let out = '';
  for (let w = 0; w < nW; w++) {
    const ws = addDays(start, w * 7), open = state.mexp === w;
    let h = '', maxN = 0;
    for (let i = 0; i < 7; i++) {
      const d = addDays(ws, i), o = d.getMonth() !== f.getMonth(), t = dayDiff(d, today) === 0, ev = evOf(d);
      h += '<div class="md dc' + (o ? ' out' : '') + (i > 4 ? ' we' : '') + (iso(d) === sel ? ' sel' : '') + '" data-a="mday" data-d="' + iso(d) + '"><span class="mn' + (t ? ' today' : '') + (o ? ' out' : '') + '"><b>' + d.getDate() + '</b></span>';
      (open ? ev : ev.slice(0, 3)).forEach(function(e) {h += mEvent(e);});
      if (!open && ev.length > 3) h += '<button class="mmore" data-a="mweek" data-w="' + w + '">+' + (ev.length - 3) + ' mais</button>';
      if (open && ev.length > 3) h += '<button class="mmore" data-a="mweek" data-w="-1">Mostrar menos</button>';
      if (ev.length) h += '<span class="mdots">' + ev.slice(0, 4).map(e=>'<i class="' + e.k + '" style="--bc:var(--c' + e.c.color + ')"></i>').join('') + '</span>';
      h += '</div>';
      maxN = Math.max(maxN, ev.length);
    }
    out += '<div class="mw mw2">' + h + '</div>';
  }
  const sd = new Date(sel + 'T00:00'), se = evOf(sd);
  return out + '<div class="mdet"><h3>' + cap(mDayFmt.format(sd)) + '</h3>' + (se.length ? se.map(mEvent).join('') : '<p class="hint">Nenhuma campanha começa nem acaba neste dia.</p>') + '</div>';
}
function campRows() {
  const days = campDays(), G = allIssues(), q = normQ(state.cq);
  const order = {Ativa:0, Pausada:1, Agendada:2, Terminada:3};
  const idx = new Map(campaigns.map((c, i)=>[c, i])), dir = state.ccal === 'old' ? 1 : -1;   // ordem de criação: por defeito a mais recente em cima
  const rows = campaigns.filter(c=>campMatch(c, q)).sort((a, b)=>(statusOf(a) === 'Terminada') - (statusOf(b) === 'Terminada') || dir * (idx.get(a) - idx.get(b))).map(function(c) {
    const st = statusOf(c), inConf = G.some(g=>g.i.ids.indexOf(c.id) > -1);
    const off = !days.some(d=>d >= c.start && d <= c.end), dm = function(x) {const t = iso(x); return t.slice(8) + '/' + t.slice(5, 7) + '/' + t.slice(2, 4);};
    const cells = days.map(function(d, i) {
      const on = d >= c.start && d <= c.end;
      const first = on && (dayDiff(d, c.start) === 0 || i === 0), last = on && (dayDiff(d, c.end) === 0 || i === 6);
      return '<span class="cell' + (dayDiff(d, today) === 0 ? ' todaycol' : '') + (st === 'Terminada' ? ' ended' : '') + '">' + (on ? '<i class="' + (first ? 'first ' : '') + (last ? 'last' : '') + '" style="--bc:var(--c' + c.color + ')"></i>' : '') + '</span>';
    }).join('');
    return '<button class="crow" data-a="edit-camp" data-id="' + c.id + '"><span class="clabel"><strong><span class="ell">' + esc(c.name) + '</span>' + (inConf ? '<span class="pill warn">Conflito</span>' : '') + (liveItems(c).length > 1 ? '<span class="pill">Alternam</span>' : '') + (c.share ? '<span class="pill">Posição partilhada</span>' : '') + (st !== 'Ativa' ? '<span class="pill">' + st + '</span>' : '') + '</strong><small>' + (off ? '<b>Fora desta semana:</b> ' + dm(c.start) + ' – ' + dm(c.end) + ' · ' : '') + (c.sector ? esc(c.sector) + ' · ' : '') + hrsC(c) + ' · ' + modTxt(c.ppm) + ' · ' + playScreens(c).length + (playScreens(c).length === 1 ? ' ecrã' : ' ecrãs') + ' · ' + (c.items.length ? liveItems(c).length + (liveItems(c).length === 1 ? ' vídeo' : ' vídeos') : 'sem conteúdo') + ' · ' + c.priority + '</small></span>' + cells + '</button>';
  }).join('');
  return rows || '<div class="empty" style="grid-column:1/-1">Nenhuma campanha corresponde à pesquisa ou ao ecrã escolhido.</div>';
}
/* filtro por ecrã no calendário de campanhas */
function scrSel() {
  if (state.cscr !== 'all' && !screens.some(s=>s.id === state.cscr))state.cscr = 'all';
  const vs = [...new Set(screens.map(s=>s.venue))].sort((a, b)=>a.localeCompare(b, 'pt'));
  return '<button class="btn" data-a="pick-cscr" aria-haspopup="dialog" aria-label="Filtrar por ecrã" title="Ver só as campanhas de um ecrã" style="max-width:240px">' + ic('monitor') + '<span class="ell" style="max-width:170px">' + esc((state.cscr === 'all' ? 'Todos os ecrãs' : (function() {const x = screens.find(y=>y.id === state.cscr); return x ? x.id + ' · ' + x.spot : 'Todos os ecrãs';})())) + '</span></button>';
}
/* resultados da pesquisa: todas as campanhas encontradas, mesmo as que não estão no mês que se vê */
function campResults() {
  const q = normQ(state.cq); if (!q) return '';
  const L = campList(q), dm = function(x) {const t = iso(x); return t.slice(8) + '/' + t.slice(5, 7) + '/' + t.slice(2, 4);};
  if (!L.length) return '<div class="cq-res"><p class="muted" style="margin:6px 10px">Nenhuma campanha encontrada.</p></div>';
  return '<div class="cq-res"><p class="hint" style="margin:2px 10px 4px">' + L.length + (L.length === 1 ? ' campanha encontrada' : ' campanhas encontradas') + '. Clique para ' + (can('campanhas.gerir') ? 'editar' : 'ver') + '.</p>'
    + L.slice(0, 6).map(c=>'<button type="button" class="cprow" data-a="edit-camp" data-id="' + c.id + '"><span class="cp-n">' + esc(c.name) + '</span>' + (c.client ? '<span class="muted cp-c">' + esc(c.client) + '</span>' : '') + '<span class="pill">' + statusOf(c) + '</span><span class="mono muted cp-d">' + dm(c.start) + ' – ' + dm(c.end) + '</span></button>').join('')
    + (L.length > 6 ? '<p class="hint" style="margin:4px 10px 2px">E mais ' + (L.length - 6) + '. Escreva mais letras para afinar.</p>' : '') + '</div>';
}
function campHint() {return campCount() || (can('campanhas.gerir') ? 'Clique numa campanha para a editar' : 'Clique numa campanha para ver os detalhes');}
function campCount() {
  const q = normQ(state.cq);
  if (!q && state.cscr === 'all') return '';
  const n = campaigns.filter(c=>campMatch(c, q)).length;
  return n + ' de ' + campaigns.length + (campaigns.length === 1 ? ' campanha' : ' campanhas');
}
/* ---------- disponibilidade (inventário dos ecrãs) ---------- */
const dOf = v=>/^\d{4}-\d{2}-\d{2}$/.test(v || '') ? parseISO(v) : null;
/* vagas livres de um ecrã num dia e hora: -1 se o ecrã está desligado */
function availCell(s, d, h) {
  if (!screenOn(s, h)) return -1;
  const n = playlistOf(s, false).filter(c=>onAt(c, d, h, s)).length;
  return Math.max(0, s.limit - n);
}
function availSearch() {
  const A = state.av, f = dOf(A.f), t = dOf(A.t);
  if (!f || !t) return '<p class="muted">Indique as duas datas.</p>';
  if (t < f) return '<p class="muted">A data final tem de ser igual ou depois da inicial.</p>';
  if (A.h1 <= A.h0) return '<p class="muted">A hora final tem de ser depois da inicial.</p>';
  const nd = dayDiff(t, f) + 1;
  if (nd > 180) return '<p class="muted">Escolha no máximo 180 dias.</p>';
  const rows = screens.map(function(s) {
    let min = s.limit, bad = null;
    for (let k = 0; k < nd && !bad; k++) {
      const d = addDays(f, k);
      for (let h = A.h0; h < A.h1; h++) {
        const x = availCell(s, d, h);
        if (x < 0) {bad = {d:d, h:h, off:true}; break;}
        if (x === 0) {bad = {d:d, h:h}; break;}
        if (x < min)min = x;
      }
    }
    return {s:s, min:bad ? 0 : min, bad:bad};
  });
  const okN = rows.filter(r=>r.min > 0).length;
  const when = dShort.format(f) + (nd > 1 ? ' a ' + dShort.format(t) : '') + ', das ' + A.h0 + 'h às ' + A.h1 + 'h';
  return '<p style="margin:0 0 10px"><b>Há espaço em ' + okN + ' de ' + rows.length + ' ecrãs</b> <span class="muted">(' + when + ')</span></p>'
    + rows.map(function(r) {
      const st = r.min > 0 ? '<span class="pill ok dot">' + r.min + (r.min === 1 ? ' vaga' : ' vagas') + '</span>' : '<span class="pill ' + (r.bad.off ? '' : 'bad') + '">' + (r.bad.off ? 'Desligado' : 'Sem vaga') + ' a ' + dShort.format(r.bad.d) + ' às ' + r.bad.h + 'h</span>';
      return '<div class="item"><div class="grow"><div class="title">' + esc(r.s.venue) + ' · ' + esc(r.s.spot) + '</div><div class="muted">' + esc(r.s.id) + ' · ' + esc(resTxt(r.s)) + '</div></div>' + st + '</div>';
    }).join('');
}
function availSum(s, d) {
  const xs = []; for (let h = 0; h < 24; h++)xs.push(availCell(s, d, h));
  if (xs.every(x=>x < 0)) return 'Ecrã desligado neste dia';
  const rng = function(f) {const o = []; let a = -1; for (let h = 0; h <= 24; h++) {const k = h < 24 && f(xs[h]); if (k && a < 0)a = h; if (!k && a >= 0) {o.push([a, h]); a = -1;}} return o;};
  const txt = r=>(r.length === 1 && r[0][0] === 0 && r[0][1] === 24) ? 'o dia todo' : r.slice(0, 2).map(z=>'das ' + z[0] + 'h às ' + z[1] + 'h').join(' e ') + (r.length > 2 ? ' e mais' : '');
  const full = rng(x=>x === 0), low = s.limit > 1 ? rng(x=>x === 1) : [];
  if (full.length) return 'Cheio ' + txt(full);
  if (low.length) return 'Com vagas · só 1 vaga ' + txt(low);
  return xs.some(x=>x < 0) ? 'Com vagas enquanto está ligado' : 'Com vagas o dia todo';
}
/* ocupação média das vagas do loop, por ecrã e por mês (só nas horas em que o ecrã está ligado). O mês atual conta de hoje até ao fim. */
const mShort = new Intl.DateTimeFormat('pt-PT', {month:'short'});
function occMonths() {
  const y = today.getFullYear(), m = today.getMonth(), out = [];
  for (let k = 0; k < 3; k++)out.push({a:new Date(y, m + k, k === 0 ? today.getDate() : 1), b:new Date(y, m + k + 1, 0), label:mShort.format(new Date(y, m + k, 1)).replace('.', '').replace(/^./, x=>x.toUpperCase()) + (k === 0 ? ' (de hoje)' : '')});
  return out;
}
function occOf(s, mo) {
  const pl = playlistOf(s, false); let slots = 0, used = 0, hrs = 0;
  for (let d = mo.a; d <= mo.b; d = addDays(d, 1)) {
    for (let h = 0; h < 24; h++) {
      if (!screenOn(s, h)) continue;
      slots += s.limit; hrs++; used += Math.min(s.limit, pl.filter(c=>onAt(c, d, h, s)).length);
    }
  }
  return {slots:slots, used:used, pct:slots ? used / slots : 0, free:hrs ? (slots - used) / hrs : 0};
}
function occHtml(list) {
  const ms = occMonths();
  const cell = function(o) {
    const p = Math.round(o.pct * 100), cls = p >= 90 ? 'occ-hi' : (p >= 70 ? 'occ-mid' : 'occ-ok');
    return '<div class="occ-c"><div class="occ-bar"><i class="' + cls + '" style="width:' + Math.max(2, p) + '%"></i></div><span><b>' + p + ' %</b> · ' + String(o.free.toFixed(1)).replace('.', ',') + ' livres</span></div>';
  };
  const rows = list.map(function(s) {
    return '<div class="occ-r"><div class="occ-n"><b>' + esc(s.spot) + '</b><small>' + esc(s.venue) + ' · ' + s.limit + ' vagas</small></div>' + ms.map(m=>cell(occOf(s, m))).join('') + '</div>';
  }).join('');
  const tot = ms.map(function(m) {
    let slots = 0, used = 0, free = 0, n = 0;
    list.forEach(function(s) {const o = occOf(s, m); slots += o.slots; used += o.used; free += o.free; n++;});
    return {pct:slots ? used / slots : 0, free:n ? free / n : 0};
  });
  const head = '<div class="occ-r occ-h"><span></span>' + ms.map(m=>'<span>' + esc(m.label) + '</span>').join('') + '</div>';
  const sum = '<div class="occ-r occ-t"><div class="occ-n"><b>Média da rede</b><small>' + list.length + (list.length === 1 ? ' ecrã' : ' ecrãs') + '</small></div>' + tot.map(cell).join('') + '</div>';
  return '<div class="card" style="margin-top:14px"><div class="card-h"><h2>Ocupação por mês</h2><span class="hint">% das vagas do loop com campanha</span></div><div class="card-b occ">' + (list.length ? head + sum + rows : '<p class="muted">Sem ecrãs neste local.</p>') + '<p class="hint" style="margin:10px 0 0">Conta só as horas em que o ecrã está ligado. «Livres» é a média de vagas livres por hora. O mês atual conta de hoje até ao fim.</p></div></div>';
}
function viewAvail() {
  const A = state.av, d = dOf(A.d) || today;
  const list = screens.filter(s=>A.v === 'all' || s.venue === A.v);
  const ax = '<div class="av2-r"><span></span><div class="av2-ax"><span>0h</span><span>6h</span><span>12h</span><span>18h</span><span>24h</span></div></div>';
  const body = list.map(function(s) {
    let bar = '';
    for (let h = 0; h < 24; h++) {
      const x = availCell(s, d, h);
      const cls = x < 0 ? 'av-off' : (x === 0 ? 'av-full' : (x === 1 && s.limit > 1 ? 'av-low' : 'av-ok'));
      bar += '<i class="' + cls + '" title="' + esc(s.id) + ' · ' + pad(h) + 'h: ' + (x < 0 ? 'ecrã desligado' : x + (x === 1 ? ' vaga livre' : ' vagas livres') + ' de ' + s.limit) + '"></i>';
    }
    return '<div class="av2-r"><div class="av2-n"><b>' + esc(s.spot) + '</b><small>' + esc(s.venue) + ' · ' + esc(resTxt(s)) + '</small></div><div class="av2-m"><div class="av2-b">' + bar + '</div><div class="av2-t">' + esc(availSum(s, d)) + '</div></div></div>';
  }).join('');
  const day = '<div class="week-nav"><button class="btn sm" data-a="av-day" data-d="-1" aria-label="Dia anterior">' + ic('left') + '</button><input type="date" id="av-d" data-a-change="av" value="' + iso(d) + '" aria-label="Dia" style="width:auto"><button class="btn sm" data-a="av-day" data-d="1" aria-label="Dia seguinte">' + ic('right') + '</button>' + (iso(d) !== iso(today) ? '<button class="btn sm ghost" data-a="av-day" data-d="0">Hoje</button>' : '') + '</div>';
  const vsel = '<button class="btn" id="av-v" data-a="pick-avv" aria-haspopup="dialog" aria-label="Local">' + ic('monitor') + '<span class="ell" style="max-width:200px">' + esc(A.v === 'all' ? 'Todos os locais' : A.v) + '</span></button>';
  const grid = '<div class="card"><div class="card-h camp-h" style="flex-wrap:wrap">' + day + vsel + '</div><div class="av2" style="margin-top:10px">' + ax + (body || '<p class="muted">Sem ecrãs neste local.</p>') + '</div><div class="av-leg"><span><i class="av-ok"></i>Com vagas</span><span><i class="av-low"></i>Só 1 vaga</span><span><i class="av-full"></i>Cheio</span><span><i class="av-off"></i>Desligado</span></div></div>';
  const hs0 = hourOpts(0, 23, A.h0), hs1 = hourOpts(1, 24, A.h1);
  const search = '<div class="card" style="margin-top:14px"><div class="card-h"><h2>Procurar espaço</h2><span class="hint">para uma campanha nova, em todos os ecrãs</span></div><div class="card-b"><div class="grid2"><div class="field"><label for="av-f">De</label><input id="av-f" type="date" data-a-change="av" value="' + esc(A.f) + '"></div><div class="field"><label for="av-t">Até</label><input id="av-t" type="date" data-a-change="av" value="' + esc(A.t) + '"></div></div><div class="grid2"><div class="field"><label for="av-h0">Das</label><select id="av-h0" data-a-change="av">' + hs0 + '</select></div><div class="field"><label for="av-h1">Até às</label><select id="av-h1" data-a-change="av">' + hs1 + '</select></div></div>' + availSearch() + '<p class="hint" style="margin-top:10px">Conta o limite de campanhas em simultâneo de cada ecrã. Não verifica o ritmo de passagens nem a proporção do conteúdo.</p></div></div>';
  return grid + occHtml(list) + search;
}
function viewCamp() {
  const tabs = '<div class="chips" style="margin:0 0 12px">' + [['cal', 'Calendário'], ['disp', 'Disponibilidade']].map(t=>'<button class="chip" data-a="camp-tab" data-t="' + t[0] + '" aria-pressed="' + (state.ctab === t[0]) + '">' + t[1] + '</button>').join('') + '</div>';
  if (state.ctab === 'disp') {head('Campanhas', 'Vagas livres por ecrã e por hora', can('campanhas.gerir') ? newCampBtn : ''); return tabs + viewAvail();}
  const days = campDays();
  const mes = campSpan() === 'mes';
  head('Campanhas', mes ? 'Calendário mensal de todas as campanhas' : 'Calendário semanal de todas as campanhas', can('campanhas.gerir') ? newCampBtn : '');
  const G = allIssues();
  const banner = G.map(g=>'<div class="banner">' + ic('alert') + '<p><b>Conflito:</b> ' + issueText(g.i) + ' (' + esc(g.venue) + (g.screens.length > 1 ? ', ' + g.screens.length + ' ecrãs' : ', ' + esc(g.screens[0].spot)) + ')</p>' + (can('ecras.ver') ? '<button class="btn sm" data-a="open-screen" data-id="' + g.screens[0].id + '">Ver ecrã</button>' : '') + '</div>').join('');
  const ovB = '';
  const dh = days.map(d=>'<span class="dh' + (dayDiff(d, today) === 0 ? ' today' : '') + '"><span>' + wdShort.format(d).replace('.', '') + '</span><b>' + d.getDate() + '</b></span>').join('');
  return tabs + banner + ovB + '<div class="card"><div class="card-h camp-h" style="flex-wrap:wrap"><div class="week-nav"><button class="btn sm" data-a="' + (mes ? 'month' : 'week') + '" data-d="-1" aria-label="' + (mes ? 'Mês anterior' : 'Semana anterior') + '">' + ic('left') + '</button><span class="lbl">' + (mes ? cap(mFmt.format(days[0])) : dShort.format(days[0]) + ' – ' + dShort.format(days[6])) + '</span><button class="btn sm" data-a="' + (mes ? 'month' : 'week') + '" data-d="1" aria-label="' + (mes ? 'Mês seguinte' : 'Semana seguinte') + '">' + ic('right') + '</button>' + ((mes ? state.cmonth : state.week) ? '<button class="btn sm ghost" data-a="' + (mes ? 'month' : 'week') + '" data-d="0">' + (mes ? 'Este mês' : 'Hoje') + '</button>' : '') + '</div><div class="seg sm cspan" role="group" aria-label="Vista do calendário"><button data-a="cspan" data-s="mes" aria-pressed="' + mes + '">Mês</button><button data-a="cspan" data-s="sem" aria-pressed="' + !mes + '">Semana</button></div><button class="btn sm" data-a="ccal" aria-label="Ordem das campanhas" title="Mudar a ordem das campanhas">' + (state.ccal === 'old' ? 'Mais antigas primeiro' : 'Mais recentes primeiro') + '</button>' + scrSel() + '<div class="search camp-s" style="flex:0 1 320px;margin-left:auto">' + ic('search') + '<input id="cq" type="search" placeholder="Procurar campanha" value="' + esc(state.cq) + '" aria-label="Procurar campanhas"></div></div>'
    + (mes ? '<div id="cq-res-w">' + campResults() + '</div><p class="hint" id="cq-n" style="margin:10px 4px 6px">' + campHint() + '</p><div class="mhead">' + ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map(n=>'<span>' + n + '</span>').join('') + '</div><div class="mgrid" id="mgrid">' + monthGrid() + '</div></div>' : '<div class="cal-wrap"><div class="cal" style="margin-top:10px"><div class="crow chead"><span class="hint" id="cq-n" style="align-self:center;font-size:12px;line-height:1.3;padding-left:20px">' + campHint() + '</span>' + dh + '</div><div id="camp-rows" style="display:contents">' + campRows() + '</div></div></div></div>');
}

function winOpts(sel, from, to, blank) {
  let o = '<option value=""' + (isNil(sel) ? ' selected' : '') + '>' + blank + '</option>';
  for (let h = from; h <= to; h++)o += '<option value="' + h + '"' + (sel === h ? ' selected' : '') + '>' + pad(h) + ':00</option>';
  return o;
}
/* vários intervalos de horas: linhas Das–Até às (máx. 3) */
const IV_MAX = 3;
/* atualiza o botão «adicionar», os botões de remover e o aviso de sobreposição */
function ivSync(bx) {
  const ls = bx.querySelector('.iv-list'), n = ls.children.length, ad = bx.querySelector('.iv-add');
  ls.classList.toggle('multi', n > 1); if (ad)ad.hidden = n >= IV_MAX;
  const h = bx.parentNode && bx.parentNode.id === 'c-ivs' ? $('#c-iv-hint') : null;
  if (h) {
    const raw = []; ls.querySelectorAll('.iv-row').forEach(function(r) {const e = r.querySelectorAll('select'); if (e[1].value > e[0].value * 1)raw.push([+e[0].value, +e[1].value]);});
    const m = mergeIvs(raw);
    h.textContent = m.over ? 'Atenção: estes intervalos sobrepõem-se e vão ficar juntos em ' + ivTxt(m.list) + '.' : 'Pode ter até 3 intervalos no mesmo dia, por exemplo 7h–10h e 19h–22h. Se dois se sobrepuserem, junto-os num só.';
    h.classList.toggle('warn-t', m.over);
  }
}
function ivRow(n0, n1, a, b, b0, b1, lab) {
  return '<span class="iv-row"><select name="' + n0 + '" aria-label="Início' + lab + '" data-a-change="iv-chg">' + (b0 ? winOpts(a, 0, 23, b0) : hourOpts(0, 23, a)) + '</select><span>–</span><select name="' + n1 + '" aria-label="Fim' + lab + '" data-a-change="iv-chg">' + (b1 ? winOpts(b, 1, 24, b1) : hourOpts(1, 24, b)) + '</select><button type="button" class="btn ghost sm iv-del" data-a="iv-del" aria-label="Remover intervalo">' + ic('x') + '</button></span>';
}
function ivBox(n0, n1, list, b0, b1, lab) {
  const rows = list.map(v=>ivRow(n0, n1, v[0], v[1], b0, b1, lab)).join('');
  return '<span class="iv-box" data-n0="' + n0 + '" data-n1="' + n1 + '" data-b0="' + esc(b0) + '" data-b1="' + esc(b1) + '" data-lab="' + esc(lab) + '"><span class="iv-list' + (list.length > 1 ? ' multi' : '') + '">' + rows + '</span><button type="button" class="btn ghost sm iv-add" data-a="iv-add"' + (list.length >= IV_MAX ? ' hidden' : '') + '>' + (b0 ? '+ Outro intervalo' : '+ Adicionar outro intervalo') + '</button></span>';
}
/* ordena e junta intervalos que se sobrepõem ou se tocam; devolve também se houve sobreposição verdadeira */
function mergeIvs(list) {
  const a = list.map(v=>[v[0], v[1]]).sort((x, y)=>x[0] - y[0]), out = []; let over = false;
  a.forEach(function(v) {
    const l = out[out.length - 1];
    if (l && v[0] <= l[1]) {if (v[0] < l[1])over = true; l[1] = Math.max(l[1], v[1]);} else out.push(v);
  });
  return {list:out, over:over};
}
const ivTxt = list=>list.map(v=>v[0] + 'h–' + v[1] + 'h').join(' e ');
function itemsField(c) {
  if (!contents.length) return '<div class="field"><span class="lab">Conteúdos</span><p class="muted">Ainda não há conteúdos. Carregue-os primeiro em «Conteúdos».</p></div>';
  const rank = {};
  (c.manual ? c.items : c.items.map(function(i, k) {return {i:i, k:k};}).sort(function(p, q) {const a = itemDays(c, p.i), b = itemDays(c, q.i), x = itemWin(c, p.i), y = itemWin(c, q.i); return (a[0] - b[0]) || (x[0] - y[0]) || (p.k - q.k);}).map(z=>z.i)).forEach(function(i, k) {rank[i.f] = k + 1;});
  const rows = contents.filter(f=>!f.house || c.items.some(i=>i.f === f.id)).map(function(f) {
    const it0 = c.items.find(i=>i.f === f.id), gone = !!it0 && itemGone(it0), it = gone ? null : it0, fo = f.folder ? folderById(f.folder) : null;
    return '<div class="ci-row"><label class="ci-main"><input type="checkbox" name="ci" value="' + f.id + '" data-a-change="ci-toggle"' + (it ? ' checked' : '') + '><span class="ell">' + esc(f.name) + '</span>' + (fo ? '<small class="muted">' + esc(fo.name) + '</small>' : '') + (gone ? '<small class="muted">saiu a ' + iso(it0.d1).split('-').reverse().join('/') + '</small>' : '') + '</label>'
      + '<div class="ci-win"' + (it ? '' : ' hidden') + '>'
      + '<span class="ci-line"><small>Dias</small><input type="date" name="cid0_' + f.id + '" value="' + (it && it.d0 ? iso(it.d0) : '') + '" aria-label="Dia de entrada de ' + esc(f.name) + '"><span>–</span><input type="date" name="cid1_' + f.id + '" value="' + (it && it.d1 ? iso(it.d1) : '') + '" aria-label="Dia de saída de ' + esc(f.name) + '"></span>'
      + '<span class="ci-line"><small title="Quantos segundos este conteúdo passa. Deixe vazio para usar a duração da campanha. Só pode ter menos segundos do que a campanha.">Duração (s)</small><input type="number" name="cis_' + f.id + '" min="3" max="' + c.dur + '" step="1" value="' + ((it && it.dur) || '') + '" placeholder="' + c.dur + '" aria-label="Duração em segundos de ' + esc(f.name) + '"><small class="ci-gap" title="Quantas vezes por minuto este vídeo passa. Com mais de 1, o vídeo repete-se na ronda com as passagens espaçadas por igual (por exemplo A, B, C, A, D, E, F) e a campanha entra mais vezes por volta. Deixe 1 se não precisar de um ritmo próprio.">Vezes/min</small><input type="number" name="cip_' + f.id + '" min="1" max="12" step="1" value="' + ((it && it.ppm) || 1) + '" aria-label="Passagens por minuto de ' + esc(f.name) + '"></span>'
      + '<span class="ci-line ci-pos"><small>Posição</small><input type="number" name="cio_' + f.id + '" min="1" max="99" step="1" value="' + (rank[f.id] || '') + '" aria-label="Posição de ' + esc(f.name) + ' na ordem"></span>'
      + '<span class="ci-line ci-hours"><small>Horas</small>' + ivBox('ci0_' + f.id, 'ci1_' + f.id, (it && it.ivs && it.ivs.length) ? it.ivs : [[it ? it.h0 : null, it ? it.h1 : null]], 'Início da campanha', 'Fim da campanha', ' do vídeo ' + esc(f.name)) + '</span></div></div>';
  }).join('');
  return '<div class="field"><span class="lab">Conteúdos desta campanha</span><div class="field-inline ci-order"><label for="c-order">Ordem em que alternam</label><select id="c-order" name="order" data-a-change="ci-order"><option value="auto"' + (c.manual ? '' : ' selected') + '>Automática (dia e hora de entrada)</option><option value="manual"' + (c.manual ? ' selected' : '') + '>Manual (defino eu)</option></select><input type="checkbox" id="ci-only" class="ci-only-cb" hidden><label for="ci-only" class="ci-onlybtn" role="button" title="Mostra só os conteúdos escolhidos nesta campanha, sem ter de percorrer a lista toda">Só os escolhidos</label></div><div class="checks ci-list"' + (c.manual ? ' data-manual="1"' : '') + '>' + rows + '</div><span class="hint">Escolha os conteúdos e, para cada um, os dias e as horas em que entra e sai. Se deixar em branco, acompanha a campanha. Os vídeos ativos passam alternados, um em cada passagem da campanha.<details class="more-hint"><summary>Ver exemplo e outras regras</summary>Com 5 vídeos e 2 passagens por minuto, o 1.º minuto leva A e B, o 2.º leva C e D, o 3.º leva E e A, e assim por diante. Na ordem automática, entra primeiro quem tem o dia e a hora de entrada mais cedo; na manual, a ordem é a das posições que definir. Quando um sai, os outros continuam. «Vezes/min» é opcional: serve para um vídeo exclusivo ter um ritmo próprio, e esse vídeo não pode partilhar dias e horas com outros.</details></span></div>';
}
function readItems(fd, ch0, ch1, cs, ce, cv, cdur) {
  const items = [], warns = [];
  fd.getAll('ci').forEach(function(id) {
    const as = fd.getAll('ci0_' + id), bs = fd.getAll('ci1_' + id), x = String(fd.get('cid0_' + id) || ''), y = String(fd.get('cid1_' + id) || '');
    const pr = String(isNil(fd.get('cip_' + id)) ? '1' : fd.get('cip_' + id)).trim(), pn = Math.round(+pr);
    const it = {f:id, ppm:pn, h0:null, h1:null, d0:x ? parseISO(x) : null, d1:y ? parseISO(y) : null, _pr:pr, _a:as, _b:bs, _s:String(fd.get('cis_' + id) || '').trim()};
    items.push(it);
  });
  for (let k = 0; k < items.length; k++) {
    const it = items[k];
    if (!it._pr || !(it.ppm >= 1 && it.ppm <= 12)) return {err:'Passagens por minuto de «' + fileById(it.f).name + '»: indique um número inteiro entre 1 e 12.'};
    const nm = fileById(it.f).name, n = it._a.length;
    if (it._s) {
      const sn = Math.round(+it._s.replace(',', '.'));
      if (!(sn >= 3)) return {err:'Duração de «' + nm + '»: indique pelo menos 3 segundos ou deixe vazio para usar a da campanha.'};
      if (sn > cdur) return {err:'Conflito: «' + nm + '» tem ' + sn + '\u00A0s, mais do que a campanha (' + cdur + '\u00A0s). Um conteúdo só pode ter menos segundos do que a campanha. Baixe os segundos do conteúdo ou aumente a duração da campanha.'};
      if (sn < cdur)it.dur = sn;
    }
    if (n === 1) {
      it.h0 = (it._a[0] === '' || isNil(it._a[0])) ? null : +it._a[0]; it.h1 = (it._b[0] === '' || isNil(it._b[0])) ? null : +it._b[0];
    } else {
      const raw = [];
      for (let q = 0; q < n; q++) {
        if (it._a[q] === '' || it._b[q] === '' || isNil(it._a[q]) || isNil(it._b[q])) return {err:'«' + nm + '»: com mais do que um intervalo, escolha a hora de início e de fim de cada um.'};
        if (+it._b[q] <= +it._a[q]) return {err:'«' + nm + '»: em cada intervalo, a hora de fim tem de ser depois da de início.'};
        raw.push([+it._a[q], +it._b[q]]);
      }
      const m = mergeIvs(raw);
      if (m.over)warns.push('«' + nm + '»: intervalos sobrepostos juntados em ' + ivTxt(m.list) + '.');
      it.h0 = m.list[0][0]; it.h1 = m.list[m.list.length - 1][1];
      if (m.list.length > 1)it.ivs = m.list;
    }
    delete it._pr; delete it._a; delete it._b; delete it._s;
  }
  const manual = fd.get('order') === 'manual';
  if (manual && items.length > 1) {
    const pos = {};
    for (let k = 0; k < items.length; k++) {
      const f = fileById(items[k].f), v = String(fd.get('cio_' + items[k].f) || '').trim(), n = Math.round(+v);
      if (!v || !(n >= 1 && n <= 99)) return {err:'Indique a posição de «' + f.name + '» na ordem (1, 2, 3…).'};
      if (pos[n]) return {err:'«' + fileById(pos[n]).name + '» e «' + f.name + '» têm a mesma posição (' + n + '). Cada vídeo precisa de uma posição diferente.'};
      pos[n] = items[k].f; items[k].pos = n;
    }
    items.sort((p, q)=>p.pos - q.pos); items.forEach(function(i) {delete i.pos;});
  }
  for (let k = 0; k < items.length; k++) {
    const it = items[k], f = fileById(it.f), w0 = isNil(it.h0) ? ch0 : it.h0, w1 = isNil(it.h1) ? ch1 : it.h1;
    const mine = (it.ivs && it.ivs.length) ? it.ivs : [[w0, w1]], full = cv.length === 1 || (it.ivs && it.ivs.length) || (!isNil(it.h0) && !isNil(it.h1));
    if (w1 <= w0) return {err:'O vídeo «' + f.name + '» tem de acabar depois de começar.'};
    if (full && !mine.every(v=>cv.some(x=>v[0] >= x[0] && v[1] <= x[1]))) return {err:'O horário de «' + f.name + '» tem de ficar dentro do horário da campanha (' + ivTxt(cv) + ').'};
    if (!itemIvs({ivs:cv.length > 1 ? cv : null, h0:ch0, h1:ch1}, it).length) return {err:'O horário de «' + f.name + '» não coincide com nenhum intervalo da campanha (' + ivTxt(cv) + ').'};
    if ((it.d0 && it.d0 < cs) || (it.d1 && it.d1 > ce) || (it.d0 && it.d0 > ce) || (it.d1 && it.d1 < cs)) return {err:'Os dias de «' + f.name + '» têm de ficar dentro das datas da campanha (' + dShort.format(cs) + ' a ' + dShort.format(ce) + ').'};
    if (it.d0 && it.d1 && it.d1 < it.d0) return {err:'O vídeo «' + f.name + '» tem de sair no mesmo dia ou depois de entrar.'};
  }
  const tmp = {h0:ch0, h1:ch1, ivs:cv.length > 1 ? cv : null, start:cs, end:ce, items:items}, w = winsOf(tmp, null).filter(x=>x.f), pp = {};
  items.forEach(function(i) {pp[i.f] = i.ppm;});
  for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
    if (w[i].a < w[j].b && w[j].a < w[i].b && w[i].d0 <= w[j].d1 && w[j].d0 <= w[i].d1 && (pp[w[i].f] > 1 || pp[w[j].f] > 1)) {
      const big = pp[w[i].f] > 1 ? w[i].f : w[j].f;
      return {err:'«' + fileById(big).name + '» passa ' + pp[big] + '× por minuto e, por isso, não pode partilhar dias e horas com outros vídeos da campanha. Escolha dias ou horas diferentes para cada vídeo.'};
    }
  }
  return {items:items, manual:manual, warns:warns};
}

function hourOpts(from, to, sel) {let o = ''; for (let h = from; h <= to; h++)o += '<option value="' + h + '"' + (h === sel ? ' selected' : '') + '>' + pad(h) + ':00</option>'; return o;}
function pauseNote(c) {
  const p = c && openPause(c);
  return p ? '<div class="pl-warn info">' + ic('alert') + '<span><b>Campanha em pausa</b> desde ' + esc(dShort.format(p.from)) + '. Não passa em nenhum ecrã até a retomar.</span></div>' : '';
}
function secField(c) {
  const k = secKey(c), idx = SECTORS.findIndex(x=>secKey({sector:x}) === k), other = k !== '' && idx < 0;
  return '<div class="field"><label for="c-sector">Tipo de negócio (opcional)</label><select id="c-sector" name="sectorSel" data-a-change="sec-change"><option value="">Sem tipo definido</option>' + SECTORS.map(x=>'<option value="' + esc(x) + '"' + (idx > -1 && SECTORS[idx] === x ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '<option value="__other"' + (other ? ' selected' : '') + '>Outro (escrever)…</option></select>'
    + '<input id="c-sector-o" name="sectorOther" maxlength="40" value="' + (other ? esc(c.sector) : '') + '" placeholder="Escreva o tipo de negócio" aria-label="Outro tipo de negócio" style="margin-top:6px;' + (other ? '' : 'display:none') + '">'
    + '<span class="hint hint-x">Campanhas do mesmo tipo de negócio não passam seguidas no ecrã, sempre que for possível. Sem tipo, a campanha entra na ordem normal.</span></div>';
}
/* posição partilhada no loop: campanhas com o mesmo grupo ocupam uma só posição e alternam, uma por volta */
function shareField(c) {
  const mates = c.share ? campaigns.filter(x=>x.share === c.share && x.id !== c.id) : [];
  const others = campaigns.filter(x=>x.id !== c.id && statusOf(x) !== 'Terminada');
  if (!others.length && !mates.length) return '';
  const cur = mates.length ? mates[0].id : '';
  return '<div class="field"><label for="c-share">Partilhar a posição no loop (opcional)</label><select id="c-share" name="shareWith"><option value="">Não partilha: tem a sua própria posição</option>'
    + others.map(x=>'<option value="' + x.id + '"' + (x.id === cur ? ' selected' : '') + '>Partilha com «' + esc(x.name) + '»' + (x.client ? ' · ' + esc(x.client) : '') + '</option>').join('') + '</select>'
    + (mates.length ? '<span class="hint">Neste grupo: ' + [c.name || 'esta campanha'].concat(mates.map(x=>x.name)).map(esc).join(', ') + '. Para juntar mais campanhas, abra cada uma e escolha uma do grupo.</span>' : '')
    + '<span class="hint hint-x">As campanhas que partilham a posição ocupam um só lugar no loop e passam à vez, uma por volta. Cada uma mantém os seus vídeos, horas e relatório.<details class="more-hint"><summary>Ver como funciona</summary>A 1.ª campanha passa na primeira volta, a 2.ª na segunda, e assim por diante. Cada uma passa menos vezes por minuto: com 4 campanhas no grupo, cada uma passa 4 vezes menos. Se isso não chegar para o mínimo pedido, aparece um aviso no ecrã.</details></span></div>';
}
/* liga ou desliga a campanha de um grupo de posição partilhada e limpa grupos que ficaram só com uma */
function applyShare(c, sw) {
  const x = sw ? campById(sw) : null;
  if (x && x !== c) {
    if (!x.share)x.share = 'G' + Math.random().toString(36).slice(2, 8);
    c.share = x.share; c.gmin = x.gmin || null;
  } else if (!sw) {c.share = null; c.gmin = null;}
  campaigns.forEach(function(k) {if (k.share && campaigns.filter(z=>z.share === k.share).length < 2) {k.share = null; k.gmin = null;}});
}
/* histórico de alterações de uma campanha (do registo de auditoria), no fundo da própria janela */
const hFmt = new Intl.DateTimeFormat('pt-PT', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'});
function campHist(c) {
  if (!c || !(state.user && state.user.admin)) return '';
  const L = auditLog.filter(a=>(a.detail && a.detail.indexOf(c.name) > -1) || a.what.indexOf(c.name) > -1);
  return '<details class="camp-hist"><summary>Histórico de alterações <small class="muted">(' + L.length + ')</small></summary>'
    + (L.length ? L.slice(0, 20).map(a=>'<div class="ch-row"><span class="muted">' + hFmt.format(new Date(a.t)) + '</span><span><b>' + esc(a.who) + '</b> · ' + esc(a.what) + (a.detail ? ' <span class="muted">' + esc(a.detail) + '</span>' : '') + '</span></div>').join('') : '<p class="hint" style="margin:8px 0 0">Ainda sem alterações registadas.</p>') + '</details>';
}
function campModal(id) {
  const ex = id ? campById(id) : null;
  const ro = !can('campanhas.gerir');
  if (!ex && ro) return;
  const c = ex || {name:'', client:'', venues:[], start:today, end:addDays(today, 14), h0:7, h1:24, ppm:1, priority:'Normal', dur:10, items:[]};
  modal('<form data-form="campaign" data-id="' + (ex ? ex.id : '') + '" novalidate><div class="modal-h"><h2>' + (ex ? (ro ? 'Campanha' : 'Editar campanha') : 'Nova campanha') + '</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><fieldset class="fs"' + (ro ? ' disabled' : '') + '><div class="modal-b">'
    + '<div class="grid2"><div class="field"><label for="c-name">Nome da campanha</label><input id="c-name" name="name" value="' + esc(c.name) + '" placeholder="Ex.: Verão Algarve"></div><div class="field"><label for="c-client">Cliente</label><input id="c-client" name="client" value="' + esc(c.client) + '" placeholder="Ex.: Sol Tours"></div></div>'
    + pauseNote(ex) + secField(c)
    + '<div class="field"><label for="c-sales">E-mail do comercial (opcional)</label><input id="c-sales" name="sales" type="email" inputmode="email" autocomplete="off" list="c-sales-l" value="' + esc(c.sales || '') + '" placeholder="Ex.: comercial@enif.pt"><datalist id="c-sales-l">' + (function() {const seen = {}, out = []; campaigns.forEach(function(x) {const m = String(x.sales || '').trim().toLowerCase(); if (m && !seen[m]) {seen[m] = 1; out.push('<option value="' + esc(m) + '"></option>');}}); users.filter(function(u) {return u.active;}).forEach(function(u) {const m = String(u.email || '').toLowerCase(); if (m && !seen[m]) {seen[m] = 1; out.push('<option value="' + esc(u.email) + '"></option>');}}); return out.join('');})() + '</datalist><span class="hint hint-x">No fim da campanha envio-lhe automaticamente o relatório final, com as imagens dos conteúdos, para poder mostrá-lo ao cliente.</span></div>' + mailStatusLine(ex)
    + '<div class="field"><span class="lab">Onde passa</span><div class="checks">' + venues.map(v=>'<label><input type="checkbox" name="venue" value="' + esc(v) + '"' + (c.venues.indexOf(v) > -1 ? ' checked' : '') + '>' + esc(v) + '</label>').join('') + '</div></div>'
    + '<div class="grid2"><div class="field"><label for="c-start">Início</label><input id="c-start" type="date" name="start" value="' + iso(c.start) + '"></div><div class="field" id="c-end-box"><span class="lab-row"><label for="c-end">Fim</label><button type="button" class="linklike noend-btn" data-a="noend" id="c-noend-btn">' + (c.noEnd ? 'Definir fim' : 'Sem fim') + '</button></span>' + (c.noEnd ? '<div class="noend-box" id="c-end-open">Sem fim: passa até ser terminada.</div><input id="c-end" type="date" name="end" value="' + iso(addDays(today, 14)) + '" hidden>' : '<input id="c-end" type="date" name="end" value="' + iso(c.end) + '">') + '<input type="hidden" name="noend" id="c-noend" value="' + (c.noEnd ? '1' : '') + '"></div></div>'
    + '<div class="field"><span class="lab">Horas em que passa</span><div class="iv-camp" id="c-ivs">' + ivBox('h0', 'h1', civs(c), '', '', '') + '</div><span class="hint hint-x" id="c-iv-hint">Pode ter até 3 intervalos no mesmo dia, por exemplo 7h–10h e 19h–22h. Se dois se sobrepuserem, junto-os num só.</span></div>'
    + '<div class="grid2"><div class="field"><label for="c-dur">Duração do vídeo (segundos)</label><input id="c-dur" type="number" name="dur" min="3" max="60" step="1" value="' + c.dur + '"></div><div class="field"><label for="c-mod">Modalidade de passagem (mínimo)</label><select id="c-mod" name="mod" data-a-change="mod-change">' + modOpts(c.ppm) + '</select><input id="c-ppm" type="number" name="ppm" min="0.2" max="12" step="any" value="' + c.ppm + '" aria-label="Passagens por minuto (mínimo)" style="margin-top:6px;' + (modIdx(c.ppm) < 0 ? '' : 'display:none') + '"></div></div><p class="hint hint-x" id="ppm-hint" style="margin:-6px 0 14px">' + ppmHint(c.ppm, c.dur) + '</p><div class="grid2"><div class="field"><label for="c-pri">Prioridade</label><select id="c-pri" name="priority">' + ['Alta', 'Normal'].map(p=>'<option' + (p === c.priority ? ' selected' : '') + '>' + p + '</option>').join('') + '</select></div></div><p class="hint hint-x" style="margin:-6px 0 14px"><b>Alta:</b> a plataforma garante as passagens por minuto que definiu acima, repetindo a campanha no loop as vezes que forem precisas (as outras passam menos vezes). <b>Normal:</b> passa 1 vez por volta; se o loop for longo, pode ficar abaixo do mínimo e aparece um aviso.</p>'
    + shareField(c) + itemsField(c) + '<div id="asp-hint"></div><div class="field" id="auto-box" hidden><label class="row-check"><input type="checkbox" name="autoVaga"' + (c.autoVaga ? ' checked' : '') + '><span>Se no dia em que a campanha entra já não houver vaga, aumentar uma vaga a estes ecrãs automaticamente</span></label><p class="hint" id="auto-note" style="margin:4px 0 0"></p></div>'
    + (ro ? '' : '<div class="ai-box"><button type="button" class="btn sm" data-a="ai-window">' + ic('spark') + 'Sugerir horário com IA</button><span class="hint" id="ai-msg">A IA escolhe a janela com mais passagem de pessoas, mantendo a mesma duração.</span></div>')
    + '<p class="err" id="form-err" role="alert"></p>' + campHist(ex) + '</div></fieldset>'
    + '<div class="modal-f">' + (ro ? '<button type="button" class="btn primary" data-a="close">Fechar</button>' : (ex && can('campanhas.gerir') ? '<button type="button" class="btn" data-a="del-camp" data-id="' + ex.id + '" style="color:var(--bad)' + (statusOf(ex) === 'Terminada' ? ';margin-right:auto' : '') + '"' + LK() + '>Eliminar</button>' : '') + (ex && statusOf(ex) !== 'Terminada' ? '<button type="button" class="btn" data-a="camp-pause" data-id="' + ex.id + '" style="margin-right:auto">' + ic(statusOf(ex) === 'Pausada' ? 'play' : 'pause') + (statusOf(ex) === 'Pausada' ? 'Retomar campanha' : 'Pausar campanha') + '</button>' : '') + '<button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">' + (ex ? 'Guardar alterações' : 'Criar campanha') + '</button>') + '</div></form>');
  const i = $('#c-name'); if (i && !ro)i.focus();
  aspectHint();
  hintsInit($('#modal-root form[data-form="campaign"]'));
}
/* cada explicação do formulário fica escondida; ao lado do título do campo há um «i» discreto que a abre */
function hintsInit(f) {
  if (!f || f.querySelector('fieldset[disabled]')) return;
  let n = 0;
  Array.prototype.forEach.call(f.querySelectorAll('.hint-x'), function(h) {
    let box = h.closest('.field'), lab = null;
    if (!box) {const pv = h.previousElementSibling; box = pv && pv.classList.contains('grid2') ? pv.querySelector('.field:last-child') : pv;}
    if (box)lab = box.querySelector('label, .lab');
    if (!lab || lab.querySelector('[data-a=hint-one]')) return;
    if (!h.textContent.trim()) return;
    if (!h.id)h.id = 'hx-' + (++n);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hx-i'; b.setAttribute('data-a', 'hint-one'); b.setAttribute('data-h', h.id); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', 'Ver explicação'); b.title = 'Ver explicação'; b.textContent = 'i';
    lab.classList.add('hx-lab'); lab.appendChild(b); h.classList.add('hx-off');
  });
}

/* proporção dos vídeos vs. ecrãs */
/* falta de vaga: só conta as campanhas que passam ao mesmo tempo (datas, horas e posições partilhadas) */
function vagaProbe(f) {
  const fd = new FormData(f), vs = fd.getAll('venue'), sv = fd.get('start'), noEnd = fd.get('noend') === '1';
  if (!vs.length || !sv) return null;
  const s0 = parseISO(sv); let e0 = noEnd ? addDays(s0, 400) : (fd.get('end') ? parseISO(fd.get('end')) : null);
  if (!e0 || e0 < s0) return null;
  if (dayDiff(e0, s0) > 400)e0 = addDays(s0, 400);
  const h1s = fd.getAll('h1'), rawIv = fd.getAll('h0').map((v, q)=>[+v, +h1s[q]]);
  if (!rawIv.length || rawIv.some(v=>!(v[1] > v[0]))) return null;
  const mg = mergeIvs(rawIv).list, id = f.dataset.id || '', ex = id ? campById(id) : null, swv = fd.get('shareWith'), sw = swv ? campById(String(swv)) : null;
  const dur = Math.round(parseFloat(String(fd.get('dur')).replace(',', '.'))) || 10;
  const tmp = {id:id || '__nova', start:s0, end:e0, h0:mg[0][0], h1:mg[mg.length - 1][1], ivs:mg.length > 1 ? mg : null, pauses:ex ? ex.pauses : []};
  const out = [];
  screens.filter(x=>vs.indexOf(x.venue) > -1 && x.status !== 'novo').forEach(function(s) {
    const base = playlistOf(s, false).filter(c=>c.id !== id), pts = [s0];
    base.forEach(function(c) {[c.start, addDays(c.end, 1)].forEach(function(d) {if (d > s0 && d <= e0 && !pts.some(x=>dayDiff(x, d) === 0))pts.push(d);});});
    pts.sort((a, b)=>a - b);
    const seg = []; let peak = 0, cyc = 0, hmin = 24, hmax = 0;
    pts.forEach(function(d, k) {
      if (pausedOn(tmp, d)) return;
      const dEnd = k + 1 < pts.length ? addDays(pts[k + 1], -1) : e0; let hit = false;
      for (let h = 0; h < 24; h++) {
        if (!screenOn(s, h) || !inIvs(civs(tmp), h)) continue;
        const all = base.filter(c=>onAt(c, d, h, s));
        if (sw && all.indexOf(sw) > -1) continue;
        const dem = slotsOf(all, s.limit).demand + 1;
        if (dem > s.limit) {hit = true; hmin = Math.min(hmin, h); hmax = Math.max(hmax, h + 1); if (dem > peak) {peak = dem; cyc = loopS(s, base, s.limit, d, h).cycle;}}
      }
      if (hit) {const last = seg[seg.length - 1]; if (last && dayDiff(d, last[1]) <= 1)last[1] = dEnd; else seg.push([d, dEnd]);}
    });
    if (seg.length)out.push({s:s, seg:seg, h0:hmin, h1:hmax, peak:peak, cyc:cyc, dur:dur});
  });
  return out;
}
function aspectHint() {
  const f = $('#modal-root form[data-form="campaign"]'), el = $('#asp-hint'); if (!f || !el) return;
  const vs = Array.prototype.map.call(f.querySelectorAll('input[name="venue"]:checked'), i=>i.value);
  const ids = Array.prototype.map.call(f.querySelectorAll('input[name="ci"]:checked'), i=>i.value);
  const scr = screens.filter(x=>vs.indexOf(x.venue) > -1), fs = ids.map(fileById).filter(Boolean), out = [];
  const W = t=>'<div class="pl-warn">' + ic('alert') + '<span>' + t + '</span></div>', I = t=>'<div class="pl-warn info">' + ic('check') + '<span>' + t + '</span></div>';
  if (fs.length && scr.length) {
    scr.forEach(function(x) {if (!fs.some(c=>okFor(c, x)))out.push(W('<b>' + esc(x.id) + ' · ' + esc(x.venue) + ', ' + esc(x.spot) + '</b> (' + esc(resTxt(x)) + ') não tem nenhum conteúdo compatível, por isso a campanha não vai passar neste ecrã.'));});
    fs.forEach(function(c) {
      const ok = scr.filter(x=>okFor(c, x));
      if (!ok.length) {out.push(W('<b>«' + esc(c.name) + '»</b> (' + esc(c.res) + ') não está associado a nenhum dos ecrãs desta campanha, por isso não vai passar.')); return;}
      const e1 = ok.filter(x=>fitOf(c, x).k === 'escala'), e2 = ok.filter(x=>fitOf(c, x).k === 'ajuste');
      if (e1.length)out.push(I('<b>Ajuste automático.</b> «' + esc(c.name) + '» (' + esc(c.res) + ') é redimensionado, com a mesma proporção, em: ' + e1.map(x=>esc(x.id) + ' (' + esc(x.res) + ')').join(', ') + '.'));
      if (e2.length)out.push(I('<b>Ajuste automático.</b> A proporção de «' + esc(c.name) + '» (' + esc(c.res) + ') foi corrigida (diferença de ' + Math.max.apply(null, e2.map(x=>fitOf(c, x).px)) + ' px no máximo) em: ' + e2.map(x=>esc(x.id) + ' (' + esc(x.res) + ')').join(', ') + '.'));
    });
  }
  const vp = vagaProbe(f), box = $('#auto-box'), note = $('#auto-note'), ck = f.querySelector('input[name=autoVaga]');
  if (vp && vp.length) {
    const rg = x=>x.seg.map(g=>dayDiff(g[1], g[0]) === 0 ? dShort.format(g[0]) : (g[1] >= addDays(g[0], 399) ? 'a partir de ' + dShort.format(g[0]) : 'de ' + dShort.format(g[0]) + ' a ' + dShort.format(g[1]))).join(' e ');
    out.push(W('<b>Sem vaga em ' + vp.length + (vp.length === 1 ? ' ecrã' : ' ecrãs') + '.</b> Nestes períodos o limite de campanhas já está ocupado e uma ficaria de fora:<ul class="vaga-l">' + vp.map(x=>'<li><b>' + esc(x.s.id) + ' · ' + esc(x.s.venue) + ', ' + esc(x.s.spot) + '</b>: ' + rg(x) + ', das ' + x.h0 + 'h às ' + x.h1 + 'h (limite de ' + x.s.limit + (x.s.limit === 1 ? ' posição' : ' posições') + ')</li>').join('') + '</ul>Se alguma das campanhas atuais terminar antes, este aviso desaparece sozinho.'));
    const w = vp.map(x=>x.cyc ? x.cyc + '\u00A0s → ' + (x.cyc + x.dur) + '\u00A0s' : '').filter(Boolean)[0];
    if (box)box.hidden = false;
    if (note)note.innerHTML = 'No dia em que entrar, se continuar sem vaga, o limite desses ecrãs sobe uma posição e fica assim' + (w ? '. Com uma posição a mais o loop passa a durar cerca de mais ' + vp[0].dur + '\u00A0s (por exemplo ' + w + ')' : '') + ' e as campanhas passam menos vezes por minuto. Ao aceitar, não volto a avisar que passam menos vezes por minuto nesses ecrãs por este motivo. Recebe uma só notificação para todos os ecrãs.';
  } else if (box) {
    box.hidden = !(ck && ck.checked);
    if (note && ck && ck.checked)note.textContent = 'Neste momento há vaga em todos os ecrãs. Se deixar de haver até ao dia de entrada, o limite sobe uma posição.';
  }
  el.innerHTML = out.join('');
}
document.addEventListener('change', function(e) {if (e.target.name === 'venue' || e.target.name === 'ci' || (e.target.closest && e.target.closest('form[data-form="campaign"]') && /^(start|end|h0|h1|dur|priority|shareWith)$/.test(e.target.name || '')))aspectHint();});
document.addEventListener('click', function(e) {if (e.target.closest && e.target.closest('#c-noend-btn'))setTimeout(aspectHint, 0);});

/* ---------- armazenamento ---------- */
const DISK_TOTAL = 80 * 1073741824;   // espaço do servidor (plano contratado)
const sizeBytes = function(t) {const m = /([\d.,]+)\s*(KB|MB|GB)/i.exec(t || ''); if (!m) return 0; return parseFloat(m[1].replace(',', '.')) * ({KB:1024, MB:1048576, GB:1073741824}[m[2].toUpperCase()]);};
const fmtBytes = b=>b >= 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + '\u00A0GB' : (b >= 1048576 ? Math.round(b / 1048576) + '\u00A0MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
function diskInfo() {const d = state.serverDisk; if (d && d.total > 0) {const used = Math.max(0, d.total - d.free); return {used:used, free:d.free, pct:Math.min(100, used / d.total * 100)};} const used = contents.reduce((a, f)=>a + sizeBytes(f.size), 0); return {used:used, free:Math.max(0, DISK_TOTAL - used), pct:Math.min(100, used / DISK_TOTAL * 100)};}
const bkDisk = function() {return state.backupDisk || null;};
function diskBar(d, warn, label) {
  const c = warn ? 'var(--bad)' : 'var(--accent-edge)';
  return '<div class="netbar" role="img" aria-label="' + label + '"><i style="width:' + d.pct.toFixed(2) + '%;background:' + c + '"></i></div>'
    + '<div class="legend"><span style="--lc:' + c + '">Usado <b>' + fmtBytes(d.used) + '</b></span><span style="--lc:var(--line-strong)">Livre <b>' + fmtBytes(d.free) + '</b></span><span>Total <b>' + fmtBytes(d.total) + '</b></span></div>';
}
function diskCard() {
  const d = diskInfo(), warn = d.pct >= 80, b = bkDisk();
  d.total = d.used + d.free;
  const bi = b && b.total > 0 ? {used:Math.max(0, b.total - b.free), free:b.free, total:b.total, pct:Math.min(100, Math.max(0, b.total - b.free) / b.total * 100)} : null;
  return (warn ? '<div class="banner">' + ic('alert') + '<p><b>Armazenamento quase cheio:</b> ' + d.pct.toFixed(0) + ' % usado. Apague conteúdos que já não usa ou aumente o espaço do servidor.</p></div>' : '')
    + '<div class="muted" style="font-weight:600;margin-bottom:6px">Conteúdos</div>'
    + diskBar(d, warn, 'Armazenamento usado')
    + (bi ? '<div class="muted" style="font-weight:600;margin:20px 0 6px">Cópias de segurança</div>' + diskBar(bi, bi.pct >= 80, 'Espaço das cópias de segurança usado') : '');
}
const gbTxt = n=>String(Math.round(n * 10) / 10).replace('.', ',');
const diskLow = s=>!!s.disk && s.disk.free / s.disk.total < 0.1;


/* ---------- manual de cada separador (botão «Ajuda») ---------- */
const MANUAL = {
 painel:{t:'Painel', intro:'O painel mostra, num relance, como está a rede de ecrãs e o que precisa da sua atenção.', blocks:[
  {h:'Ler o painel', steps:[
   ['Veja os números do topo', 'Ecrãs online, campanhas ativas, alertas abertos e visualizações estimadas de hoje. Se algum número estiver a vermelho, comece por aí.'],
   ['Trate do que precisa de atenção', 'Em «Precisa de atenção» aparecem os alertas: ecrãs sem sinal, disco quase cheio, conflitos na playlist. Carregue em «Ver ecrã» para abrir o ecrã em causa. No telemóvel mostra os 3 mais importantes; «Ver todos os ecrãs» abre os restantes.', 'ecras.ver'],
   ['Perceba o aviso «abaixo do contratado»', 'Quando uma campanha passa menos de 90 % das passagens previstas nas últimas 24 h, aparece um alerta com a causa principal (por exemplo, um ecrã sem sinal). Carregue em «Ver campanha» ou «Ver ecrã». Um ecrã sem internet não conta: continua a passar e guarda as passagens, e só depois de voltar e as enviar é que a plataforma faz a conta e, se ficou mesmo abaixo, avisa. Este aviso é só interno: não aparece nos relatórios.', 'campanhas.ver']]},
  {h:'Avisos e alertas', steps:[
   ['Receba os avisos importantes por e-mail', 'O administrador recebe um e-mail quando um ecrã fica sem ligação há 15 minutos ou mais, uma campanha fica quase sem passagens, o disco está quase cheio ou a cópia de segurança falha, e outro quando o problema se resolve. Às segundas-feiras às 8h recebe também um resumo da semana (ecrãs, alertas, campanhas, disco e cópias). Escolha em «Notificações > Preferências» (coluna E-mail).', 'admin'],
   ['Receba avisos no computador, mesmo com a página fechada', 'Em «Notificações > Preferências», em «Avisos com a página fechada», carregue em «Ativar neste computador» e permita as notificações no browser. Os avisos importantes (ecrã sem ligação, campanha abaixo do contratado, disco e cópia de segurança) passam a aparecer no ecrã do computador, mesmo sem sessão iniciada e sem a Enif aberta; o browser só tem de estar a correr (pode estar minimizado). Ative em cada computador onde os quer receber; «Desativar» retira-o. Se desligar «Computador» num tipo de aviso, esse tipo deixa de chegar. Só o administrador recebe estes avisos.', 'admin'],
   ['Avisos agrupados', 'Quando 2 ou mais ecrãs (ou campanhas) têm o mesmo problema (por exemplo, vários ecrãs sem ligação por um corte de luz, ou vários vídeos a falhar) aparece um só aviso, como «3 ecrãs sem ligação». Carregue nele (ou em «Escolher ecrã») para abrir a lista: cada linha tem «Ver ecrã» (ou «Ver campanha») e «Resolvido», para tratar um a um. Com um só ecrã o aviso aparece normal. O aviso de um ecrã sem ligação diz quantas campanhas afeta (e já não surgem à parte como «abaixo do contratado»); o de falhas de reprodução diz as campanhas com vídeos a falhar nesse ecrã. Ao resolver o aviso, resolvem-se também esses avisos. Os e-mails e os avisos no computador seguem a mesma regra: uma só mensagem em vez de uma por ecrã.'], ['Vídeo que não arranca', 'Se um vídeo não arrancar nos ecrãs (3 falhas em 24 h, mesmo à segunda tentativa), a plataforma converte-o sozinha para um formato mais compatível (sem som) e avisa «Vídeo convertido automaticamente»; o original fica guardado (na ficha do conteúdo, «Voltar ao original» repõe-no, e o vídeo deixa de ser convertido sozinho).'],
   ['Dê o alerta como resolvido', 'Depois de tratar do problema, carregue em «Marcar como resolvido» para o alerta sair da lista.', 'alertas.resolver']]},
  {h:'Estado da rede, calendário e pesquisa', steps:[
   ['Confira o que está no ar', 'Em «A reproduzir agora» vê o que passa neste momento. «Por campanha» mostra cada campanha e em quantos ecrãs passa; «Por ecrã» mostra cada ecrã num cartão, com a bolinha de estado (verde, amarela ou vermelha) e o número de campanhas que estão a passar. Os ecrãs com problema vêm primeiro: sem ligação, por emparelhar e nada a passar agora. Com 6 ou mais ecrãs abre sozinho em «Por ecrã», e pode mudar quando quiser.'],
   ['Veja o Calendário', 'O cartão «Calendário» lê só os eventos com a palavra definida (por exemplo «SPOTS DIGITAIS»). Quando faltam 48 horas exatas para um evento aparece «Verificar Evento». Carregue em + para ver os detalhes e em «Lida» para o aviso desaparecer.'],
   ['Mude a palavra do Calendário', 'No cartão, o campo «Palavra» define que eventos são lidos. Só quem gere ecrãs a vê.', 'ecras.gerir'],
   ['Pesquise em tudo', 'A lupa no topo, em qualquer página (ou Cmd+K no Mac, Ctrl+K no Windows), abre «Pesquisar». Escreva parte do nome, sem acentos nem maiúsculas, e vê os ecrãs, as campanhas e os conteúdos a que tem acesso. Enter abre o primeiro resultado e as setas do teclado escolhem outro.'],
   ['Leia as sugestões da IA', 'A plataforma sugere o que fazer a seguir, por exemplo uma campanha que está a terminar. Carregue no botão da sugestão para agir logo.'],
   ['Veja a rede e o armazenamento', '«Estado da rede» mostra quantos ecrãs estão online, em atenção e offline. «Armazenamento» tem duas barras: «Conteúdos» mostra o espaço do servidor onde ficam os vídeos e imagens (o «Livre» é o que ainda pode carregar; quando passar dos 80 %, apague conteúdos que já não usa) e «Cópias de segurança» mostra o espaço do disco das cópias. Com menos de 10 % de disco livre no servidor aparece também o aviso «Disco do servidor quase cheio» no Painel e no sino (e vai por e-mail ao administrador).', 'conteudos.ver']]}],
  tips:[['As visualizações são estimativas, não contagens exatas.'], ['Quando uma lista tem mais de 10 linhas, só vê as 10 primeiras: «Ver tudo» abre as restantes e «Mostrar só 10» volta a recolher.']]},
 ecras:{t:'Ecrãs', intro:'Aqui vê todos os ecrãs da rede, o estado de cada um e o que estão a passar.', blocks:[
  {h:'Encontrar e ver um ecrã', steps:[
   ['Procure ou filtre', 'Escreva o local, a cidade ou o código na pesquisa, ou use os filtros Online, Atenção, Offline, Conflitos e Por enviar.'],
   ['Abra o ecrã', 'Carregue na linha do ecrã. Vê o estado, a resolução, o disco do PC, o horário, a localização, a playlist e o registo recente.'],
   ['Veja a playlist', 'Mostra as campanhas pela ordem em que passam, o que está a passar agora e os avisos (conflitos, campanhas que não passam neste ecrã).'],
   ['Quando não há campanhas', 'Se numa hora o ecrã ficar sem campanhas, passa só o spot da Enif (se houver um compatível); sem spot, mostra o fundo de espera com o nome do local. Fora do horário do ecrã fica preto.'],
   ['Pré-visualize', '«Pré-visualizar o ecrã» simula a ordem e o tempo de cada campanha, a qualquer hora do dia.']]},
  {h:'Mexer num mini PC Windows', need:'ecras.gerir', steps:[
   ['Carregue em M', 'Com o player no ecrã e o teclado do PC (ou o AnyDesk), carregue na tecla M. O player minimiza (não fecha), a barra de tarefas volta em cerca de 3\u00A0segundos e fica com o ambiente de trabalho.'],
   ['Trabalhe no PC', 'Faça o que precisa. Enquanto o player estiver minimizado, o ecrã não passa programação.'],
   ['Volte ao ecrã', 'Carregue no atalho «Voltar ao ecra Enif» no ambiente de trabalho ou no ícone do Edge na barra de tarefas. Se se esquecer, o player volta sozinho ao fim de 15\u00A0minutos.'],
   ['Só nos mini PC Windows', 'A tecla M só existe nos mini PC Windows instalados com o instalador mais recente. Nas caixas Android não existe.']]},
  {h:'Mudar a playlist', need:'playlist.gerir', steps:[
   ['Defina o máximo em simultâneo', 'Em «Máximo em simultâneo», use − e + (ou escreva o número) para dizer quantas campanhas entram no loop.'],
   ['Mude a ordem', 'Use as setas ao lado de cada campanha para a subir ou descer.'],
   ['Envie para o ecrã', 'As alterações ficam «Por enviar» até carregar em «Enviar para o ecrã». Se mudar de ideias, carregue em «Descartar».'],
   ['Copie para os outros ecrãs do local', 'Se o local tem mais ecrãs, «Copiar esta playlist para os outros ecrãs» poupa trabalho.']]},
  {h:'Juntar um ecrã novo', need:'admin', go:1, steps:[
   ['Carregue em «Novo ecrã»', 'No topo da página.'],
   ['Preencha os dados', 'Local, posição no local, cidade, tipo de ecrã, máximo de campanhas em simultâneo e resolução. Se não souber a resolução, deixe «detetar automaticamente». O mínimo é 64 × 64 píxeis, por isso painéis pequenos (por exemplo 288 × 192) também servem.'],
   ['Guarde e anote o código', 'Depois de guardar, a ficha do ecrã mostra o código e a chave do player, na secção «Player» (fechada: carregue em «Player» para a abrir; só o administrador a vê). «Copiar comando de instalação» dá o comando para instalar o player no mini PC (o manual de instalação explica o passo a passo). A chave é secreta.'],
   ['Espere pela ligação', 'Quando o player se ligar, o estado passa a Online.']]},
  {h:'Estimar o movimento à volta do ecrã', need:'ecras.gerir', steps:[
   ['Indique as coordenadas', 'Em «Alterar» na localização, preencha as coordenadas do ecrã.'],
   ['Carregue em «Ver movimento à volta»', 'Conta lojas, restaurantes, paragens, escolas e hospitais num raio de 250 m.'],
   ['Guarde', 'A estimativa de visualizações desse ecrã sobe até 40 % ou desce até 15 %. Se indicar uma contagem real de pessoas, é essa que conta.']]},
  {h:'Gravar comprovativo', need:'playlist.gerir', steps:[
   ['Abra o ecrã e carregue em «Gravar comprovativo»', 'Serve para repor um vídeo de comprovativo no ecrã.'],
   ['Escolha 1 ou 2 conteúdos e a duração', 'A lista mostra todos os conteúdos da biblioteca que passam neste ecrã (os de outra resolução não aparecem). Duração de 30, 60, 90 ou 120 segundos (máximo 2 minutos).'],
   ['Procure o conteúdo pelo nome', 'Se a lista for grande, escreva parte do nome em «Pesquisar conteúdo pelo nome»: a lista fica só com o que corresponde (sem contar maiúsculas nem acentos). O que já marcou continua marcado, por isso pode pesquisar um, marcá-lo, e pesquisar o outro.'],
   ['Comece', 'Enquanto grava, o ecrã passa só esses conteúdos; o resto da playlist e o spot da Enif ficam em pausa. Termina sozinho, ou carregue em «Terminar» na barra do ecrã.'],
   ['Relatórios', 'Estas passagens não contam nos relatórios e ficam registadas no histórico.']]},
  {h:'Ficha técnica do ecrã (PDF)', need:'ecras.ver', steps:[
   ['Descarregar', 'Na ficha do ecrã, a linha «Ficha técnica» tem o botão «Descarregar ficha técnica» (normas do local, resolução, formato). Qualquer utilizador que veja os ecrãs pode descarregar. Se o ecrã ainda não tem ficha, quem não é administrador não vê a linha.'],
   ['Adicionar (administrador)', 'O administrador carrega em «Adicionar PDF», escolhe o ficheiro (só PDF, até 10 MB) e guarda. Pode marcar «Usar também nos outros ecrãs» da mesma cidade, para a mesma ficha ficar em todos.'],
   ['Substituir ou remover (administrador)', '«Substituir» troca o PDF por outro e o ícone do lixo remove-o. Só os administradores alteram a ficha; fica tudo registado na auditoria.']]},
  {h:'Manutenção', need:'ecras.gerir', steps:[
   ['Atualizar agora', 'Faz o ecrã mostrar já a programação mais recente. Serve para quando está um cliente à frente do ecrã; no dia a dia o ecrã atualiza-se sozinho.'],
   ['Ajustar a imagem', 'Na ficha do ecrã, a linha «Imagem» tem o botão «Ajustar imagem». Abre as opções só desse ecrã e, ao escolher, o esquema ao lado mostra como fica (amarelo = vídeo, preto = barras ou resto do PC, riscado = parte tapada). O esquema usa um vídeo horizontal como exemplo; um vídeo com a proporção do ecrã enche-o todo. Aí dentro está também «Teste no ecrã»: mostra durante 30 segundos uma imagem de teste, para confirmar a posição e a resolução (só com o ecrã ligado).', 'admin'],
   ['Ajuste do vídeo e alinhamento', 'Em «Ajuste do vídeo» escolhe como o conteúdo enche o ecrã: «Caber» mostra o vídeo inteiro (podem sobrar barras pretas), «Preencher» enche o ecrã e corta o que sobra, e «Esticar» enche o ecrã todo, mesmo deformando a imagem, e aceita conteúdos de qualquer proporção. Com «Caber», «Se sobrarem barras, o vídeo fica» escolhe entre ao centro, à esquerda/cima ou à direita/baixo.', 'admin'],
   ['Área do PC', 'Por defeito o player ocupa o ecrã inteiro do PC. Se o painel LED só mostra uma parte do ecrã do PC (por exemplo, o canto superior esquerdo), escolha em «Área do PC» o canto ou o centro: o player passa a desenhar só com o tamanho da resolução do ecrã e deixa o resto do PC a preto.', 'admin'],
   ['Margem oculta', 'Se o painel esconde uma faixa do ecrã (por exemplo uma moldura ou uma montra à frente), em «Margem oculta» carregue em «Definir margem» (ou «Alterar margem») e indique quantos píxeis ficam tapados em cima, em baixo, à esquerda e à direita. O player deixa essa faixa a preto e a área visível passa a ser o resto. «Nenhuma» tira a margem. A compatibilidade dos conteúdos continua a usar a resolução do ecrã, sem contar com a margem.', 'admin'],
   ['Reiniciar o player e reiniciar o PC', '«Reiniciar player» reinicia o programa do ecrã. «Reiniciar PC…» (só para quem tem essa permissão, e só em ecrãs com «PC Windows» escolhido em «Equipamento», no «Alterar» da Resolução) está de propósito escondido no fundo da janela «Saúde do ecrã», para não se carregar sem querer: reinicia o computador do ecrã logo, em poucos segundos; o ecrã fica 2 a 3 minutos sem imagem e volta sozinho. Só funciona com o PC Windows ligado e com internet.'],
   ['Ver agora o que está no ecrã', 'Na ficha do ecrã, o ícone do ecrã ao lado de «A reproduzir» pede ao player uma imagem do que está a passar naquele momento. Demora até 15 segundos (o player responde no próximo sinal de vida) e a janela deixa guardar a imagem. É o que o player está a desenhar, não uma fotografia do ecrã físico. Conteúdos HTML não deixam tirar imagem, e se a imagem vier toda preta pode ser um quadro preto do vídeo: tire outra para confirmar.'],
   ['Saúde do ecrã (últimas 24 horas)', 'Na ficha do ecrã, o botão «Últimas 24 h» abre um resumo: reinícios do player ou do PC (com o motivo: pedido, versão nova, reinício das 3h, player parado ou PC ligado de novo), sinais perdidos (só conta quando o ecrã devia estar ligado) e vídeos que falharam. Se houver avisos, aparece um número ao lado do botão. Cada vídeo a falhar tem «Ver conteúdo», que mostra a qualidade do ficheiro. Quando um vídeo falha 3 ou mais vezes num dia, nasce o alerta «Vídeo a falhar». Se o player reiniciar 3 ou mais vezes num dia sem ser por pedido, versão nova ou reinício das 3h, nasce o alerta «Reinícios a mais». Na ficha, «A descarregar N ficheiros» ao lado do estado mostra os vídeos que ainda não chegaram ao PC do ecrã.'],
   ['Disco do PC', 'Nos PCs com Windows o disco mostrado é o do disco C: (o instalador envia-o de 5 em 5 minutos). Nas caixas Android é um valor aproximado.'],
   ['Alterar dados', 'Ao lado da resolução, do horário, do brilho e da localização há o botão «Alterar». Em «Resolução» altera também o tipo do ecrã (totem vertical, painel horizontal, videowall ou outro).'],
   ['Eliminar ecrã', 'Só o administrador. Só quando o ecrã já não existir. Pede confirmação.', 'admin']]}],
  tips:[['O estado «Por emparelhar» significa que o código ainda não foi introduzido no player.'], ['Fora do horário de funcionamento (ligar e desligar), a imagem do ecrã fica totalmente preta, mesmo que o painel continue ligado.'], ['O brilho de cada ecrã fica guardado na ficha, em «Brilho» e «Alterar» (Automático por horário ou Manual). Por agora a plataforma ainda não o aplica ao painel: ajuste-o na NovaLCT.', 'ecras.gerir']]},
 campanhas:{t:'Campanhas', intro:'Uma campanha diz o que passa, onde, quando e com que frequência.', blocks:[
  {h:'Criar uma campanha', need:'campanhas.gerir', go:1, steps:[
   ['Carregue em «Nova campanha»', 'No topo da página.'],
   ['Dê o nome e o cliente', 'Por exemplo “Verão Algarve” e “Sol Tours”.'],
   ['Escolha o tipo de negócio (opcional)', 'Campanhas do mesmo tipo, como duas imobiliárias, não passam seguidas no ecrã. Se o tipo não estiver na lista, escolha «Outro» e escreva-o.'],
   ['Escreva o e-mail do comercial (opcional)', 'Essa pessoa recebe um aviso uma semana antes de a campanha acabar e, no fim, o relatório completo em PDF: totais, gráfico por hora, tabelas por conteúdo, por ecrã e por dia, imagens dos conteúdos e registo de emissão.'],
   ['Marque onde passa', 'Escolha os locais. A campanha passa em todos os ecrãs desses locais onde houver um conteúdo compatível.'],
   ['Defina as datas e as horas', 'Início e Fim, e a janela «Das» e «Até às». Se quiser ajuda, «Sugerir horário com IA» propõe a janela com mais passagem de pessoas.'],
   ['Escolha a duração e a modalidade', 'Duração do vídeo em segundos e modalidade de passagem: 2× por minuto, 1× por minuto ou 1× a cada 5 minutos (ou «Outra…»). Escolha também a prioridade: Alta garante as passagens por minuto, Normal passa uma vez por volta. Numa campanha de prioridade Alta com poucas passagens (por exemplo 1× a cada 5 minutos), a ronda do ecrã pode ficar mais longa para cumprir o pedido; a playlist mostra então «N passagens por volta».'],
   ['Partilhe a posição (opcional)', 'Em «Partilhar a posição no loop» escolha outra campanha para passarem à vez, uma por volta, ocupando só uma posição na playlist.'],
   ['Veja o aviso «Sem vaga» (se aparecer)', 'Se algum ecrã já tiver o limite de campanhas ocupado no período escolhido, aparece uma caixa amarela com o ecrã, o período, as horas e o limite. Só avisa quando o limite é ultrapassado, conta só as campanhas que passam ao mesmo tempo e não impede de guardar. Se uma das campanhas atuais terminar antes, o aviso desaparece sozinho.'],
   ['Aumentar uma vaga automaticamente (opcional)', 'Quando há aviso, aparece uma caixa por marcar: no dia em que a campanha entra, se continuar sem vaga, o limite desses ecrãs sobe uma posição e fica assim (por exemplo, de 14 para 15). Só acontece no dia de entrada, no máximo uma posição por campanha. Com mais uma posição o loop fica mais comprido e as campanhas passam menos vezes por minuto, por isso nesses ecrãs não volta a aparecer o aviso «passam pouco» por este motivo. Recebe uma só notificação para todos os ecrãs.'],
   ['Escolha os conteúdos', 'Marque os conteúdos da campanha. Para cada um pode definir os dias, as horas e a posição. Se deixar em branco, acompanha a campanha. Em «Duração (s)» pode dar a um conteúdo menos segundos do que a campanha (por exemplo 5 s numa campanha de 10 s); vazio usa a da campanha, e mais segundos do que a campanha dá erro de conflito. Fique atento aos avisos amarelos: dizem em que ecrãs o conteúdo não passa ou é ajustado. Com muitos ficheiros, «Só os escolhidos» mostra apenas os marcados. Quando a data de saída de um conteúdo passa, ele deixa de contar e aparece desmarcado («saiu a…»); ao guardar a campanha, sai de vez da lista.'],
   ['Carregue em «Criar campanha»', 'Confirme no calendário que ela aparece nos dias certos.']]},
  {h:'Acompanhar e alterar', steps:[
   ['Veja o calendário', 'Abre no mês. Cada dia mostra só as campanhas que começam nesse dia (bolinha cheia, «Começa») e as que acabam (bolinha vazia, «Acaba»), com a cor da campanha; carregue numa para a abrir. Se um dia tiver mais de 3, «+N mais» abre a semana toda. No telemóvel cada dia mostra pontinhos e, ao tocar no dia, aparece por baixo a lista do que começa e acaba. Use as setas para mudar de mês e «Este mês» para voltar. Em «Semana» (ao lado de «Mês») vê a semana inteira com todas as campanhas em barras; aí as setas mudam de semana e «Hoje» volta à atual.'],
   ['Procure uma campanha', 'Escreva o nome, o cliente, o local ou o estado em «Procurar campanha».'],
   ['Veja só um ecrã', 'No seletor «Todos os ecrãs», ao lado da pesquisa, escolha um ecrã: o calendário mostra apenas as campanhas que passam nesse ecrã. Pode juntar com a pesquisa.'],
   ['Abra uma campanha', 'Carregue nela para ver os detalhes ou, se tiver permissão, para a editar.'],
   ['Veja o histórico de alterações', 'No fundo da janela da campanha, «Histórico de alterações» (fechado) lista quem a criou ou alterou e quando. Só o administrador o vê. Se mudar o nome da campanha, o histórico anterior deixa de aparecer, porque é procurado pelo nome.', 'admin'],
   ['Avisos de ajuste automático', 'Quando um conteúdo é redimensionado para o ecrã (mesma proporção), a playlist mostra o aviso «Ajuste automático». Sai sozinho 24 horas depois de aparecer. Se quiser tirá-los antes, carregue em «Ocultar avisos de ajuste»; «Mostrar» traz-os de volta.'],
   ['Ignore avisos que não importam', 'Na ficha do ecrã, em «Playlist», os avisos de passagens por minuto e os avisos informativos têm o botão «Ignorar». O aviso desaparece e fica guardado na sua conta; se mudar as campanhas ou as horas, volta a aparecer. «Voltar a mostrar» traz de novo os ignorados. Os conflitos graves, como campanhas que ficam de fora por falta de vagas, não se ignoram.', 'campanhas.gerir'],
   ['Eliminar uma campanha', 'Abra a campanha e carregue em «Eliminar», à esquerda. Pede confirmação, diz o que acontece (sai dos ecrãs, do calendário e dos relatórios) e não dá para desfazer. Para parar só por uns dias, use «Pausar campanha». Se enganou nos dados, pode eliminar e criar de novo.', 'campanhas.gerir'],
   ['Pause ou retome', 'Dentro da campanha, «Pausar campanha» tira-a de todos os ecrãs até carregar em «Retomar campanha». Os dias anteriores não mudam nos relatórios.', 'campanhas.gerir']]},
  {h:'Ver a disponibilidade', steps:[
   ['Abra o separador «Disponibilidade»', 'Fica por cima do calendário.'],
   ['Escolha o dia e o local', 'Cada ecrã tem uma barra com as 24 horas: verde tem vagas, amarelo só uma vaga, vermelho está cheio e cinzento está desligado. A frase ao lado resume o dia.'],
   ['Veja a ocupação por mês', 'Mais abaixo, «Ocupação por mês» mostra, para cada ecrã, que percentagem das vagas do loop já tem campanha neste mês (de hoje), no seguinte e no outro, e quantas vagas ficam livres em média. Verde tem folga, amarelo está a encher e vermelho está quase cheio. Serve para propor campanhas onde há espaço.'],
   ['Procure espaço para uma campanha nova', 'Em «Procurar espaço» indique as datas e as horas. A plataforma diz em quantos ecrãs há lugar e, nos outros, a primeira hora em que falha.']]}],
  tips:[['Uma campanha só passa num ecrã se tiver lá um conteúdo permitido e com a proporção certa.'], ['Se duas campanhas do mesmo tipo ficarem seguidas por falta de outras, aparece um conflito no painel.']]},
 conteudos:{t:'Conteúdos', intro:'A biblioteca de imagens, vídeos e páginas HTML5. É aqui que guarda os ficheiros e escolhe em que ecrãs podem passar.', blocks:[
  {h:'Carregar conteúdos', need:'conteudos.gerir', go:1, steps:[
   ['Carregue os ficheiros', 'Use «Carregar conteúdos» ou largue os ficheiros na zona tracejada.'],
   ['Espere pela leitura', 'A plataforma lê a resolução de cada ficheiro e abre a janela «Ecrãs de cada conteúdo».'],
   ['Escolha os ecrãs de cada ficheiro', 'É obrigatório e nada vem marcado: escolha um a um os ecrãs onde o conteúdo pode passar. «Marcar todos» marca de uma vez os que aparecem e passa a «Desmarcar todos» para desfazer. Só aparecem os ecrãs onde o ficheiro serve. Os de proporção diferente (mais de 10 píxeis) ficam escondidos e abrem-se em «Mostrar também…», mas continuam bloqueados, a não ser que o ecrã tenha o ajuste «Esticar», que aceita qualquer proporção (a imagem deforma para encher o ecrã).'],
   ['Confirme', 'O ficheiro entra na biblioteca. Se não servir a nenhum ecrã, não é carregado e a plataforma diz porquê.'],
   ['Veja o aviso de qualidade dos vídeos', 'A plataforma lê o codec, os fps e o débito de cada vídeo. Se for pesado (por exemplo 60 fps, débito acima de 8 Mbps, mais de Full HD ou um codec que as caixas Android não aceitam bem), o cartão mostra «Atenção ao vídeo» e aparece uma faixa no topo com «Ver só esses». Abra o vídeo para ver o motivo. O ideal é H.264, 30 fps e até 8 Mbps. Logo depois de carregar, se algum vídeo tiver aviso, abre-se a janela «Atenção à qualidade» com o motivo e a opção de ignorar.'],
   ['Ignorar um aviso', 'Se sabe que o vídeo está bem, abra-o e carregue em «Ignorar aviso». O aviso deixa de aparecer em todo o lado (faixa, cartão e alertas) e só fica na janela do próprio vídeo, onde pode carregar em «Voltar a avisar».', 'conteudos.gerir']]},
  {h:'Organizar', steps:[
   ['Veja um conteúdo', 'Carregue na imagem do cartão para abrir o vídeo (ou a imagem) numa janela e vê-lo como vai passar no ecrã. O cartão dos vídeos mostra a primeira imagem, para os reconhecer sem abrir.'],
   ['Mude a vista', 'Em «Cartões» vê cada conteúdo com a sua imagem; em «Lista» vê uma linha por conteúdo, com as campanhas, os ecrãs e a pasta. A escolha fica guardada na sua conta. Nas duas pode carregar na miniatura para ver o vídeo.'],
   ['Filtre e ordene', 'Use as pastas, os filtros Vídeos, Imagens e HTML5, e a ordenação por mais recentes ou maior tamanho.'],
   ['Use pastas', '«Nova pasta» cria uma pasta; em cada ficheiro escolha a pasta onde o quer.', 'conteudos.gerir'],
   ['Mude os ecrãs permitidos', '«Alterar ecrãs», no cartão do ficheiro, muda os ecrãs onde ele pode passar. Tem de ficar pelo menos um.', 'conteudos.gerir'],
   ['Use um conteúdo como spot da Enif', '«Spot da Enif», no cartão, faz o ficheiro passar uma vez em cada volta (ou «Deixar de ser spot» para o tirar). Só o administrador o vê.', 'admin'],
   ['Elimine um conteúdo', 'O botão «Eliminar» (no telemóvel, só o ícone do caixote) pede confirmação e diz onde o ficheiro ainda é usado. Vai para a reciclagem, onde pode ser restaurado durante 30 dias.', 'conteudos.gerir'],
   ['Veja onde está a ser usado', 'As etiquetas por baixo do nome mostram as campanhas que usam o ficheiro. O «×» retira-o dessa campanha.']]},
  {h:'Limpeza automática', steps:[
   ['Quando um conteúdo é apagado', 'Um conteúdo que não está em nenhuma campanha ativa, agendada ou em pausa (nem é spot da Enif) vai para a reciclagem passado o prazo definido: por defeito 180 dias depois de a última campanha acabar, ou 60 dias depois de carregado se nunca foi usado. O administrador muda os dias nos dois campos, no fundo da página Conteúdos (no mínimo 7 dias). Na reciclagem fica 30 dias e ainda pode ser restaurado.'],
   ['Aviso e «Manter»', 'Nos 30 dias antes de ser apagado (ou desde logo, se o prazo for mais curto) aparece um aviso no Painel e a etiqueta «Sem uso» no ficheiro. «Manter» dá mais tantos dias como o prazo depois da última campanha.', 'conteudos.gerir'],
   ['Reciclagem', 'Apagado o prazo, o ficheiro vai para a «Reciclagem» durante 30 dias, onde «Restaurar» o devolve à biblioteca. Depois é apagado de vez; os relatórios das campanhas terminadas mantêm-se. O botão «Eliminar tudo» (no topo da Reciclagem) apaga de vez tudo o que lá está, depois de pedir confirmação; não se pode desfazer.', 'conteudos.gerir'],
   ['Mudar os prazos', 'O administrador altera os dias na barra por cima da biblioteca.', 'admin']]}],
  tips:[['A associação de um conteúdo a uma campanha faz-se na própria campanha, onde define as datas.'], ['Prefira vídeo MP4 (H.264) e confira o espaço do servidor no topo da página.']]},
 relatorios:{t:'Relatórios', intro:'Aqui vê quanto as campanhas passaram e quantas pessoas viram, e exporta o relatório para o cliente.', blocks:[
  {h:'Consultar os números', steps:[
   ['Escolha o período', '7 dias, 30 dias ou «Personalizado», onde indica as datas de início e fim.'],
   ['Filtre o que quer ver', 'Carregue em «Campanha» para abrir a lista: pesquise pelo nome da campanha ou do cliente, ou escolha num dos grupos (A decorrer, Agendadas, Terminadas). Ao escolher uma campanha, o período passa a ser o da própria campanha. Depois escolha o «Vídeo» (quando a campanha tem vários) e os «Ecrãs».'],
   ['Leia os números', 'Visualizações estimadas, passagens, ecrãs com reprodução e média por ecrã.'],
   ['Veja os detalhes', 'O gráfico mostra as horas com mais visualizações, a tabela «Por ecrã» compara os ecrãs e o «Registo de emissão» lista o que passou.']]},
  {h:'Exportar o relatório', need:'relatorios.exportar', go:1, steps:[
   ['Carregue em «Exportar PDF»', 'No topo da página. Abre a janela onde escolhe o que vai no relatório.'],
   ['Escolha as campanhas e os conteúdos', 'Cada campanha tem uma seta: abra-a para marcar só os vídeos ou imagens que quer. A caixa da campanha marca todos os conteúdos dela. «Selecionar tudo» e «Limpar» marcam ou desmarcam tudo.'],
   ['Escolha os ecrãs e o período', 'Na mesma janela: os ecrãs que contam e 7 dias, 30 dias ou datas à escolha. O relatório só conta o que escolher.'],
   ['Escolha o que incluir', 'Resumo e tabelas, gráfico por hora, registo de emissão e, se quiser, uma imagem de cada conteúdo escolhido (até 12), num segundo à sua escolha. Debaixo de cada imagem, «Emitido em» lista os ecrãs onde esse conteúdo passou (se só passou num, só aparece esse). Também funciona em campanhas já terminadas, mesmo que os conteúdos já tenham saído da campanha: o relatório usa o que passou.'],
   ['Descarregue e envie', 'O PDF traz o resumo geral, um bloco por campanha (conteúdos, ecrãs e imagens) e, no fim, o registo de emissão completo. Fica pronto para o cliente.']]},
  {h:'Envios ao comercial', need:'admin', steps:[
   ['O que o comercial recebe', 'O relatório final é automático, na manhã a seguir ao fim da campanha, e traz a campanha inteira: totais, gráfico por hora, tabelas por conteúdo, por ecrã e por dia, imagens dos conteúdos e registo de emissão. As imagens são tiradas ao segundo 5 do vídeo (ou à última imagem, se o vídeo for mais curto) e cada uma diz em que ecrãs esse conteúdo passou.'],
   ['Veja os envios', 'No fim da página, «Envios ao comercial» mostra o aviso de fim de campanha e o relatório final, com a data, a hora e o estado de cada e-mail.'],
   ['Abra o comprovativo', '«Comprovativo» mostra o histórico do envio e pode ser descarregado. Se um envio falhou, use «Tentar de novo».']]}],
  tips:[['As visualizações são estimativas, não contagens exatas.'], ['No «Registo de emissão», horas seguidas do mesmo conteúdo aparecem numa só linha, com as passagens somadas.'], ['As listas compridas mostram 10 linhas: use «Ver tudo» para abrir o resto.']]},
 utilizadores:{t:'Utilizadores', intro:'Aqui, o administrador decide quem entra na plataforma e o que cada pessoa pode fazer.', blocks:[
  {h:'Criar e alterar contas', go:1, steps:[
   ['Carregue em «Novo utilizador»', 'No topo da página.'],
   ['Preencha os dados', 'Nome, e-mail e palavra-passe. «Gerar» cria uma palavra-passe segura. «Exigir verificação em dois passos» obriga essa pessoa a usar um código ao entrar (precisa de o e-mail estar configurado); ela não consegue desligá-lo.'],
   ['Escolha o perfil', 'Administrador, Operador, Só consulta ou Personalizado. Em «O que pode fazer» marca ou desmarca cada permissão.'],
   ['Defina até quando (opcional)', 'Para quem só substitui nas férias, indique «Acesso válido até»: depois dessa data a conta deixa de entrar.'],
   ['Guarde', 'Carregue em «Criar utilizador». Para mudar alguém mais tarde, use «Editar»: pode definir uma nova palavra-passe sem saber a anterior ou desativar a conta.']]},
  {h:'A sua conta e a segurança', steps:[
   ['Proteja a sua conta', 'A página tem quatro separadores: Contas, Segurança, Cópias e Auditoria. Em «Segurança», na «A minha conta de administrador», pode mudar a palavra-passe, o e-mail de recuperação e ligar a verificação em dois passos. Ao entrar com código, «Confiar neste dispositivo» dispensa o código nesse navegador durante 30 dias; a lista de dispositivos de confiança, com «Remover», está na mesma secção.'],
   ['Consulte as cópias de segurança e o registo', 'Em «Cópias» vê as últimas cópias de segurança e em «Auditoria» o registo de quem fez o quê e quando.']]}],
  tips:[['Só o administrador cria e altera contas. Cada pessoa só entra com os dados que lhe forem dados.'], ['Por segurança, a sessão termina sozinha se ninguém usar a página durante 15 minutos. Basta voltar a entrar.']]}
};
const kb = t=>String(t).replace(/«([^»]+)»/g, '<span class="kbtn">$1</span>');
const HELP_ORG = {painel:{g:[['No dia a dia', ['Ler o painel', 'Avisos e alertas']], ['Consultar', ['Estado da rede, calendário e pesquisa']]], d:{
  'Ler o painel':'Perceber os números do topo e o que precisa de atenção.',
  'Avisos e alertas':'Como chegam os avisos, como se agrupam e como os dar como resolvidos.',
  'Estado da rede, calendário e pesquisa':'O que está no ar, o calendário, a pesquisa e o armazenamento.'}}, ecras:{g:[['No dia a dia', ['Encontrar e ver um ecrã', 'Mudar a playlist', 'Gravar comprovativo', 'Estimar o movimento à volta do ecrã']], ['Instalação e manutenção', ['Juntar um ecrã novo', 'Mexer num mini PC Windows', 'Ficha técnica do ecrã (PDF)', 'Manutenção']]], d:{
  'Encontrar e ver um ecrã':'Procurar um ecrã, abri-lo e ver o que está a passar.',
  'Mudar a playlist':'Mudar a ordem das campanhas e enviar a alteração para o ecrã.',
  'Gravar comprovativo':'Passar só 1 ou 2 conteúdos no ecrã, durante um tempo, como comprovativo.',
  'Estimar o movimento à volta do ecrã':'Ajustar a estimativa de visualizações com base no que existe à volta do ecrã.',
  'Juntar um ecrã novo':'Registar um ecrã novo e ligar o player.',
  'Mexer num mini PC Windows':'Sair do player para trabalhar no PC e voltar depois.',
  'Ficha técnica do ecrã (PDF)':'Descarregar ou atualizar o PDF com as normas do ecrã.',
  'Manutenção':'Atualizar, ajustar a imagem, reiniciar e ver o que está no ecrã.'}}};
function helpBlocks() {
  const m = MANUAL[state.view]; if (!m) return [];
  const ok = p=>!p || can(p), org = HELP_ORG[state.view];
  const L = m.blocks.filter(b=>ok(b.need)).map(b=>({b:b, st:b.steps.filter(x=>ok(x[2]))})).filter(o=>o.st.length);
  if (!org) return L;
  const flat = []; org.g.forEach(g=>g[1].forEach(t=>flat.push(t)));
  const r = o=>{const k = flat.indexOf(o.b.h); return k < 0 ? 99 : k;};
  L.forEach(o=>{o.grp = (org.g.filter(g=>g[1].indexOf(o.b.h) > -1)[0] || [''])[0];});
  return L.slice().sort((a, b)=>r(a) - r(b));
}
function helpBody() {
  const m = MANUAL[state.view], bl = helpBlocks(); if (!m || !bl.length) return '';
  const i = Math.min(state.helpTab || 0, bl.length - 1), o = bl[i];
  const tab = (x, k)=>'<button class="chip" role="tab" data-a="help-tab" data-i="' + k + '" aria-pressed="' + (k === i) + '">' + x.b.h + '</button>';
  const org = HELP_ORG[state.view], grouped = !!org && bl.some(x=>x.grp);
  let chips = '';
  if (bl.length > 1) {
    if (grouped) {
      const seen = []; bl.forEach(x=>{if (x.grp && seen.indexOf(x.grp) < 0) seen.push(x.grp);});
      chips = '<div class="help-tabs" role="tablist">' + seen.map(gn=>'<div class="help-grp"><span class="help-grp-t">' + gn + '</span><div class="chips">' + bl.map((x, k)=>x.grp === gn ? tab(x, k) : '').join('') + '</div></div>').join('') + '</div>';
    } else chips = '<div class="chips help-tabs" role="tablist">' + bl.map(tab).join('') + '</div>';
  }
  const now = grouped ? '<h3 class="help-now">' + o.b.h + '</h3>' + (org.d[o.b.h] ? '<p class="help-desc">' + org.d[o.b.h] + '</p>' : '') : '';
  const steps = '<ol class="help-steps">' + o.st.map(x=>'<li data-a="help-step" role="checkbox" aria-checked="false" tabindex="0"><span class="hs-n"></span><span class="hs-t"><b>' + kb(x[0]) + '</b><span>' + kb(x[1]) + '</span></span></li>').join('') + '</ol>';
  const go = (o.b.go && document.querySelector('#head .head-actions .btn.primary')) ? '<div class="help-go"><button class="btn primary" data-a="help-go">Experimentar agora</button><span class="muted">Fecha o manual e abre o botão certo.</span></div>' : '';
  const tips = (m.tips || []).filter(x=>!x[1] || can(x[1])).map(x=>'<div class="pl-warn info">' + ic('check') + '<span>' + kb(x[0]) + '</span></div>').join('');
  return chips + now + '<p class="help-hint muted">Toque num passo quando o tiver feito, para ir marcando.</p>' + steps + go + (tips ? '<h3 class="sec-t">Dicas e avisos</h3>' + tips : '');
}
function helpModal() {
  const m = MANUAL[state.view]; if (!m) return;
  state.helpTab = 0;
  modal('<div class="modal-h"><div><h2>Como funciona · ' + m.t + '</h2><p class="muted">' + m.intro + '</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b help" id="help-body">' + helpBody() + '</div><div class="modal-f"><button class="btn primary" data-a="close">Fechar</button></div>');
}

/* ---------- conteúdos ---------- */
const isAdm = ()=>!!(state.user && state.user.admin);
/* o operador vê os mesmos botões, mas os de administrador ficam esmorecidos e só avisam (o servidor recusa na mesma) */
const LK = ()=>isAdm() ? '' : ' data-locked="1" aria-disabled="true" title="Só o administrador pode fazer isto"';
const lockBox = h=>isAdm() || !h ? h : '<div data-locked="1" aria-disabled="true" style="grid-column:1/-1" title="Só o administrador pode alterar a imagem">' + h + '</div>';
const playerLocked = ()=>'<details class="proof-log"><summary class="sec-t">Player</summary><p class="hint">Só o administrador vê o código, a chave e a ligação do player.</p></details>';
document.addEventListener('click', function(e) {
  const b = e.target && e.target.closest ? e.target.closest('[data-locked]') : null; if (!b) return;
  e.preventDefault(); e.stopImmediatePropagation(); toast('Só o administrador pode fazer isto.');
}, true);
function guardAdm() {if (isAdm()) return true; toast('Só o administrador pode fazer isto.'); return false;}
function houseCard() {
  if (!isAdm()) return '';
  const hs = contents.filter(f=>f.house && f.ready !== false), miss = screens.filter(s=>!houseFor(s).length);
  if (!hs.length) return '<div class="banner">' + ic('alert') + '<p><b>Ainda não há spot da Enif.</b> Em qualquer conteúdo, use «Usar como spot da Enif» (no máximo ' + HOUSE_MAX + ' por ecrã; cada ecrã precisa do spot na sua resolução). O spot entra 1 vez em cada volta do loop, quando o ecrã tem vaga; se o ecrã estiver cheio, passa 1 vez a cada 5 minutos.</p></div>';
  if (miss.length) return '<div class="banner">' + ic('alert') + '<p><b>Spot da Enif:</b> cobre ' + (screens.length - miss.length) + ' de ' + screens.length + ' ecrãs. Sem versão para: ' + miss.map(s=>esc(s.id) + ' (' + esc(resTxt(s)) + ')').join(', ') + '.</p></div>';
  return '<p class="hint" style="margin:0 0 10px">Spot da Enif: ' + hs.length + (hs.length === 1 ? ' conteúdo' : ' conteúdos') + ' (máximo ' + HOUSE_MAX + ' por ecrã), cobre os ' + screens.length + ' ecrãs. Com 2 num ecrã, alternam. Entra 1 vez em cada volta do loop quando há vaga; com o ecrã cheio, passa a cada 5 minutos.</p>';
}
function backBar() {
  return '<div class="tools" style="margin-bottom:10px"><button class="btn sm" data-a="cview" data-v="lib">' + ic('left') + 'Voltar à biblioteca</button>' + (state.cview === 'exp' ? '<span class="hint" style="margin:0">A mostrar só os conteúdos que vão ser apagados em breve.</span>' + (expiring().length > 1 && can('conteudos.gerir') ? '<button class="btn sm primary" data-a="keep-all-ask" style="margin-left:auto">Manter todos (' + expiring().length + ')</button>' : '') : '') + '</div>';
}
function cleanCfg() {
  const cG = can('conteudos.gerir');
  const cfg = cG && isAdm() ? '<div class="few-ctl" style="margin:0;padding:0;border:0;gap:6px"><label for="cl-used">Apagar sem uso:</label><input id="cl-used" type="number" min="7" max="1000" step="1" value="' + state.clean.used + '" data-a-change="clean-cfg" data-k="used" style="width:56px"><span>dias após a última campanha;</span><input id="cl-never" type="number" min="7" max="1000" step="1" value="' + state.clean.never + '" data-a-change="clean-cfg" data-k="never" style="width:56px" aria-label="Dias para apagar se nunca usado"><span>dias se nunca usado.</span></div>' : '';
  const v = state.cview, b = (k, t, n)=>'<button class="seg-b" data-a="cview" data-v="' + k + '" aria-pressed="' + (v === k) + '">' + t + ' <b>' + n + '</b></button>';
  const bottom = '<div class="tools" style="margin-top:18px"><div class="seg sm" role="group" aria-label="Limpeza de conteúdos">' + b('exp', 'A expirar', expiring().length) + b('bin', 'Reciclagem', binList().length) + '</div>' + cfg + '</div>';
  return bottom;
}
function binHtml() {
  const cG = can('conteudos.gerir'), L = binList();
  const tiles = L.map(function(x) {
    const n = dayDiff(addDays(parseISO(x.del), state.clean.bin), today);
    return '<article class="card tile"><div class="thumb" style="--tc:var(--c6)">' + ic(x.type === 'Vídeo' ? 'play' : (x.type === 'Imagem' ? 'image' : 'code')) + '<span class="tag">' + esc((x.name.split('.').pop() || '').toUpperCase()) + '</span></div><div class="tile-b"><strong class="ell" title="' + esc(x.name) + '">' + esc(x.name) + '</strong><span class="muted" style="font-size:13px">' + x.type + ' · ' + x.res + (x.dur ? ' · ' + x.dur : '') + ' · ' + x.size + '</span><div class="pills"><span class="pill bad" style="white-space:normal">Apagado ' + daysTxt(n) + '</span></div>' + (cG ? '<button class="btn sm" data-a="restore" data-id="' + x.id + '">Restaurar</button>' : '') + '</div></article>';
  }).join('');
  const all = cG && L.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-a="bin-restore-all">Restaurar tudo</button>' + '<button class="btn sm" data-a="bin-empty" style="color:var(--bad)"' + LK() + '>' + ic('trash') + 'Eliminar tudo</button>' + '</div>' : '';
  return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-bottom:6px"><p class="hint" style="margin:0;flex:1 1 360px">Aqui ficam, durante ' + state.clean.bin + ' dias, os conteúdos apagados por falta de uso. Passado esse prazo são apagados definitivamente (os relatórios das campanhas já terminadas mantêm-se).</p>' + all + '</div>' + (tiles ? '<div class="gallery">' + tiles + '</div>' : '<div class="card"><div class="card-b empty">A reciclagem está vazia.</div></div>');
}
function viewContent() {
  if (state.cview === 'bin') {head('Conteúdos', 'Reciclagem de conteúdos sem uso', ''); return backBar() + binHtml() + cleanCfg();}
  return (state.cview === 'exp' ? backBar() : '') + viewContentBase() + cleanCfg();
}
function viewContentBase() {
  const cG = can('conteudos.gerir');
  head('Conteúdos', 'Biblioteca de imagens, vídeos e páginas HTML5', cG ? '<button class="btn primary" data-a="pick-files">' + ic('upload') + 'Carregar conteúdos</button>' : '');
  const f = state.cfilter, fo = state.folder;
  const inF = (x, id)=>id === 'all' || (id === 'none' ? !x.folder : x.folder === id);
  const cnt = t=>contents.filter(x=>inF(x, fo) && (t === 'todos' || x.type === t)).length;
  const nF = id=>contents.filter(x=>inF(x, id)).length;
  const chips = [['todos', 'Todos'], ['Vídeo', 'Vídeos'], ['Imagem', 'Imagens'], ['HTML5', 'HTML5']].map(t=>'<button class="seg-b" data-a="cfilter" data-f="' + t[0] + '" aria-pressed="' + (f === t[0]) + '">' + t[1] + ' <b>' + cnt(t[0]) + '</b></button>').join('');
  const fopts = [['all', 'Todas as pastas'], ['none', 'Sem pasta']].concat(folders.map(p=>[p.id, p.name])).map(p=>'<option value="' + esc(p[0]) + '"' + (fo === p[0] ? ' selected' : '') + '>' + esc(p[1]) + ' (' + nF(p[0]) + ')</option>').join('');
  const cur = folderById(fo);
  const newBtn = cG ? '<button class="btn sm" data-a="new-folder">' + ic('plus') + 'Nova pasta</button>' : '';
  const folderBtns = cG && cur ? '<span class="c-fa"><button class="btn sm" data-a="rename-folder" data-id="' + cur.id + '">Renomear</button><button class="btn sm ghost" data-a="del-folder" data-id="' + cur.id + '">Eliminar pasta</button></span>' : '';
  const shownC = contents.filter(x=>inF(x, fo) && (f === 'todos' || x.type === f) && (!state.cwarn || qAct(x)) && (state.cview !== 'exp' || (leftDays(x) !== null && leftDays(x) <= CLEAN_WARN)));
  if (state.csort === 'size')shownC.sort((a, b)=>sizeBytes(b.size) - sizeBytes(a.size));
  const rowsL = [];
  const tiles = shownC.map(function(x) {
    const cs = campsOfFile(x), c = cs[0];
    const icon = x.type === 'Vídeo' ? 'play' : (x.type === 'Imagem' ? 'image' : 'code');
    const ext = (x.name.split('.').pop() || '').toUpperCase();
    const scrLine = x.ready ? '<span class="muted" style="font-size:13px">' + contScrTxt(x) + '</span>' + (cG ? '<div class="tile-acts">'
      + (isAdm() ? '<button type="button" class="btn sm ghost" data-a="toggle-house" data-id="' + x.id + '" title="' + (x.house ? 'Deixar de ser spot da Enif' : 'Usar como spot da Enif') + '">' + (x.house ? 'Deixar de ser spot' : 'Spot da Enif') + '</button>' : '')
      + (!x.house || isAdm() ? '<button type="button" class="btn sm" data-a="cont-screens" data-id="' + x.id + '" title="Ecrãs onde este conteúdo pode passar">Alterar ecrãs</button>' : '')
      + (!x.house || isAdm() ? '<button type="button" class="btn sm tile-del" data-a="del-content" data-id="' + x.id + '" title="Eliminar este conteúdo" aria-label="Eliminar ' + esc(x.name) + '">' + ic('trash') + '<span class="tx">Eliminar</span></button>' : '')
      + '</div>' : '') : '';
    const meta = !x.ready ? 'A preparar o conteúdo…' : (x.type + ' · ' + x.res + (x.dur ? ' · ' + x.dur : '') + ' · ' + x.size) + qChip(x);
    const pills = cs.map(k=>'<span class="pill pill-c"><span class="pn">' + esc(k.name) + '</span>' + (cG ? '<button class="pill-x" data-a="unassoc" data-id="' + x.id + '" data-c="' + k.id + '" aria-label="Retirar da campanha ' + esc(k.name) + '">' + ic('x') + '</button>' : '') + '</span>').join('');
    const sel = '';
    const fol = x.folder ? folderById(x.folder) : null;
    const fsel = cG ? '<select data-a-change="mvfolder" data-id="' + x.id + '" aria-label="Pasta"><option value="">Sem pasta</option>' + folders.map(p=>'<option value="' + p.id + '"' + (x.folder === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' : (fol ? '<span class="muted" style="font-size:13px">Pasta: ' + esc(fol.name) + '</span>' : '');
    const thumbH = cls=>'<div class="thumb' + cls + '" data-a="content-view" data-id="' + x.id + '" role="button" tabindex="0" aria-label="Ver ' + esc(x.name) + '" style="--tc:var(--c' + (c ? c.color : 6) + ')">' + (x.url ? '<img data-lsrc="' + x.url + '" data-px="' + pxOf(x.res) + '" data-sz="' + Math.round(sizeBytes(x.size) / 1024) + '" data-n="' + esc(x.name) + '" alt="" decoding="async">' : (x.src && x.type === 'Vídeo' ? '<video data-lsrc="' + x.src + '#t=0.1" preload="none" muted playsinline></video>' : '') + ic(icon)) + '<span class="tag">' + esc(ext) + '</span></div>';
    const acts = x.ready ? (cG && isAdm() ? '<button class="btn sm ghost" data-a="toggle-house" data-id="' + x.id + '">' + (x.house ? 'Deixar de ser spot da Enif' : 'Usar como spot da Enif') + '</button>' : '') + (cG && (!x.house || isAdm()) ? '<button type="button" class="tile-sel" data-a="cont-screens" data-id="' + x.id + '">Ecrãs permitidos</button>' : '') + (cG && (!x.house || isAdm()) ? '<button type="button" class="tile-sel tile-del" data-a="del-content" data-id="' + x.id + '">Eliminar</button>' : '') : '';
    rowsL.push('<tr><td><div class="cl-main">' + thumbH(' cl-th') + '<div class="cl-n"><strong class="ell" title="' + esc(x.name) + '">' + esc(x.name) + '</strong><span class="muted">' + meta + '</span></div></div></td><td>' + ((pills || x.house) ? '<div class="pills">' + (x.house ? '<span class="pill accent">Spot da Enif</span>' : '') + pills + '</div>' : '<span class="muted">Sem campanha</span>') + '</td><td class="cl-hide">' + (x.ready ? '<span class="muted">' + contScrTxt(x) + '</span>' : '') + '<div class="cl-a">' + acts + '</div></td><td class="cl-hide">' + fsel + '</td><td class="cl-hide">' + expLine(x, cG) + '</td></tr>');
    return '<article class="card tile">' + thumbH('') + '<div class="tile-b"><strong class="ell" title="' + esc(x.name) + '">' + esc(x.name) + '</strong><span class="muted" style="font-size:13px">' + meta + '</span>' + ((pills || x.house) ? '<div class="pills">' + (x.house ? '<span class="pill accent">Spot da Enif</span>' : '') + pills + '</div>' : '<span class="muted" style="font-size:13px">Sem campanha</span>') + expLine(x, cG) + scrLine + sel + fsel + '</div></article>';
  }).join('');
  return upBanner() + warnBanner() + (cG ? '<div class="drop" id="drop">' + ic('upload') + '<b>Largue aqui os ficheiros</b><span class="muted">Imagens, vídeos e HTML5. Ao carregar, escolhe os ecrãs onde cada conteúdo pode passar.' + (cur ? ' Entram na pasta «' + esc(cur.name) + '».' : '') + '</span><button class="btn sm" data-a="pick-files">Escolher ficheiros</button></div>' : '')
    + '<div class="tools" style="margin-bottom:10px"><div class="seg sm" role="group" aria-label="Tipo de conteúdo">' + chips + '</div><div class="tools c-tools-r">' + newBtn + '<label class="field-inline" for="c-folder"><select id="c-folder" data-a-change="folderSel" aria-label="Pasta" style="width:auto">' + fopts + '</select></label>' + folderBtns + '</div></div>'
    + '<div class="tools" style="margin-top:0"><span class="hint" style="margin:0">' + shownC.length + (shownC.length === 1 ? ' ficheiro' : ' ficheiros') + ' · ' + fmtBytes(shownC.reduce((a, x)=>a + sizeBytes(x.size), 0)) + ' · armazenamento do servidor: ' + diskInfo().pct.toFixed(0) + ' % usado (' + fmtBytes(diskInfo().free) + ' livres)</span><span style="flex:1"></span><div class="seg sm" role="group" aria-label="Vista dos conteúdos"><button class="seg-b" data-a="cmode" data-m="cards" aria-pressed="' + (state.cmode !== 'list') + '">Cartões</button><button class="seg-b" data-a="cmode" data-m="list" aria-pressed="' + (state.cmode === 'list') + '">Lista</button></div><label class="field-inline" for="c-sort"><span class="lab">Ordenar</span><select id="c-sort" aria-label="Ordenar" data-a-change="csort" style="width:auto"><option value="recent"' + (state.csort === 'recent' ? ' selected' : '') + '>Mais recentes</option><option value="size"' + (state.csort === 'size' ? ' selected' : '') + '>Maior tamanho</option></select></label></div>'
    + (diskInfo().pct >= 80 ? '<div class="banner">' + ic('alert') + '<p><b>Armazenamento quase cheio:</b> ' + diskInfo().pct.toFixed(0) + ' % usado. Apague conteúdos que já não usa ou aumente o espaço do servidor.</p></div>' : '')
    + houseCard() + (tiles && state.cmode === 'list' ? '<div class="card"><div class="scroll-x"><table class="tbl tbl-cont"><thead><tr><th>Conteúdo</th><th>Campanhas</th><th class="cl-hide">Ecrãs</th><th class="cl-hide">Pasta</th><th class="cl-hide">Validade</th></tr></thead><tbody>' + rowsL.join('') + '</tbody></table></div></div>' : (tiles ? '<div class="gallery">' + tiles + '</div>' : '<div class="card"><div class="card-b empty">Sem conteúdos nesta seleção.</div></div>'));
}
function folderModal(id) {
  const p = id ? folderById(id) : null;
  modal('<form data-form="folder" data-id="' + (p ? p.id : '') + '" novalidate><div class="modal-h"><h2>' + (p ? 'Renomear pasta' : 'Nova pasta') + '</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><div class="field"><label for="fo-name">Nome da pasta</label><input id="fo-name" name="name" value="' + esc(p ? p.name : '') + '" placeholder="Ex.: Banco Meridiano" maxlength="40" autocomplete="off"></div><p class="hint">Use as pastas como quiser: por cliente, por campanha, por mês…</p><p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">' + (p ? 'Guardar' : 'Criar pasta') + '</button></div></form>');
  const i = $('#fo-name'); if (i)i.focus();
}

function upBanner() {
  const u = state.up;
  return u ? '<div class="note">' + ic('upload') + '<p>A carregar ficheiros… ' + u.done + ' de ' + u.total + '. Não feche esta página até terminar.</p></div>' : '';
}
function probe(f) {
  return new Promise(function(done) {
    const t = f.type || ''; let u = null, end = false;
    const fin = function(r) {if (end) return; end = true; if (u)URL.revokeObjectURL(u); done(r || {});};
    try {
      if (t.indexOf('video') === 0) {
        const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; u = URL.createObjectURL(f);
        v.onloadedmetadata = function() {fin({secs:isFinite(v.duration) ? Math.round(v.duration * 10) / 10 : 0, res:v.videoWidth ? v.videoWidth + '×' + v.videoHeight : ''});};
        v.onerror = function() {fin({});}; setTimeout(function() {fin({});}, 8000); v.src = u;
      } else if (t.indexOf('image') === 0) {
        const im = new Image(); u = URL.createObjectURL(f);
        im.onload = function() {fin({res:im.naturalWidth + '×' + im.naturalHeight});}; im.onerror = function() {fin({});}; im.src = u;
      } else fin({});
    } catch (e) {fin({});}
  });
}
/* ecrãs onde o conteúdo pode passar */
function contScrTxt(x) {
  const a = x.screens;
  if (!a || a.length === screens.length) return 'Ecrãs: todos';
  if (!a.length) return 'Ecrãs: nenhum';
  return 'Ecrãs: ' + a.slice(0, 3).join(', ') + (a.length > 3 ? ' e mais ' + (a.length - 3) : '');
}
/* lista de ecrãs, por local; os que não servem (proporção) ficam desativados */
function screenPick(name, f, chosen) {
  const by = {}; screens.forEach(function(x) {(by[x.venue] = by[x.venue] || []).push(x);});
  let hid = 0;
  const html = '<div class="picker" data-pick="' + name + '">' + Object.keys(by).map(function(v) {
    const list = by[v], okL = list.filter(x=>fitOf(f, x).ok);
    hid += list.length - okL.length;
    return '<div class="vgroup' + (okL.length ? '' : ' nofit') + '"><label class="vhead"><input type="checkbox" data-a-change="utoggle"' + (okL.length && okL.every(x=>chosen.indexOf(x.id) > -1) ? ' checked' : '') + (okL.length ? '' : ' disabled') + '><b>' + esc(v) + '</b><span class="muted">' + list.length + (list.length === 1 ? ' ecrã' : ' ecrãs') + '</span></label>'
      + list.map(function(x) {
        const t = fitOf(f, x), tag = t.k === 'igual' ? 'Mesma resolução' : (t.k === 'escala' ? 'Redimensiona' : (t.k === 'ajuste' ? 'Ajusta ' + t.px + ' px' : (t.k === 'incomp' ? 'Proporção diferente' : (t.k === 'estica' ? 'Estica (deforma)' : ''))));
        return '<label class="srow' + (t.ok ? '' : ' nofit') + '"><input type="checkbox" name="' + name + '" value="' + x.id + '"' + (chosen.indexOf(x.id) > -1 && t.ok ? ' checked' : '') + (t.ok ? '' : ' disabled') + '><span>' + esc(x.spot) + ' <small class="muted">' + esc(resTxt(x)) + '</small></span>' + (tag ? '<span class="pill' + (t.ok ? '' : ' warn') + '">' + tag + '</span>' : '') + '<span class="mono muted">' + x.id + '</span></label>';
      }).join('') + '</div>';
  }).join('') + '</div>';
  return html + (hid ? '<button type="button" class="btn sm ghost pick-more" data-a="pick-more" data-n="' + hid + '">Mostrar também ' + (hid === 1 ? 'o ecrã que não serve' : 'os ' + hid + ' ecrãs que não servem') + '</button>' : '');
}
const resShown = f=>f.res && f.res !== 'Responsivo' ? esc(f.res) : (f.res === 'Responsivo' ? 'responsivo' : 'não detetada');
let pendUp = null;
/* ---------- qualidade do vídeo (lida no servidor com o ffprobe, ao carregar) ---------- */
const Q_MAX_MBPS = 8, Q_BAD_MBPS = 15;
function qCheck(x) {
  if (!x || x.type !== 'Vídeo' || !x.q || x.q.none || !x.q.codec) return null;
  const q = Object.assign({res:x.res, dur:x.dur}, x.q), m = [], d = dimsOf(q.res); let lvl = 'ok';
  const fm = n=>String(n).replace('.', ',');
  if (!/264/.test(q.codec)) {m.push('Codec ' + q.codec.toUpperCase() + ': pode não reproduzir em todos os ecrãs (caixas Android). Recomendado H.264.'); lvl = 'warn';}
  if (q.fps > 30.5) {m.push(fm(Math.round(q.fps)) + ' fps pesam mais e não se notam num ecrã de rua. 30 fps chega.'); lvl = 'warn';}
  if (q.mbps > Q_BAD_MBPS) {m.push('Débito muito alto (' + fm(q.mbps) + '\u00A0Mbps). Pode engasgar; recomendado até ' + Q_MAX_MBPS + '\u00A0Mbps.'); lvl = 'bad';}
  else if (q.mbps > Q_MAX_MBPS) {m.push('Débito alto (' + fm(q.mbps) + '\u00A0Mbps). Recomendado até ' + Q_MAX_MBPS + '\u00A0Mbps.'); if (lvl === 'ok')lvl = 'warn';}
  if (d && Math.max(d.w, d.h) > 1920) {m.push('Resolução acima de Full HD: os ecrãs raramente precisam e o ficheiro pesa mais.'); if (lvl === 'ok')lvl = 'warn';}
  if (q.bit10) {m.push('Vídeo de 10 bits: muitas caixas Android não o reproduzem bem. Recomendado 8 bits.'); if (lvl === 'ok')lvl = 'warn';}
  return {q:q, lvl:lvl, msgs:m};
}
const qAct = x=>{const c = qCheck(x); return c && c.lvl !== 'ok' && !x.qIgn ? c : null;};
const qChip = x=>{const c = qAct(x); return c ? ' <span class="pill ' + c.lvl + '" title="' + esc(c.msgs.join(' ')) + '">' + (c.lvl === 'bad' ? 'Vídeo pesado' : 'Atenção ao vídeo') + '</span>' : '';};
function qBox(x, mode) {
  const c = qCheck(x); if (!c) return '';
  const q = c.q, fmt = n=>String(n).replace('.', ',');
  return '<div class="qbox q-' + (x.qIgn ? 'ign' : c.lvl) + '"><b>' + ic(c.lvl === 'ok' ? 'check' : 'alert') + (c.lvl === 'ok' ? 'Qualidade do vídeo: boa' : (x.qIgn ? 'Aviso de qualidade ignorado' : (c.lvl === 'bad' ? 'Qualidade do vídeo: pode engasgar' : 'Qualidade do vídeo: atenção'))) + '</b>'
    + '<div class="qgrid"><span>' + esc(q.codec.toUpperCase()) + '</span><span>' + fmt(q.fps) + ' fps</span><span>' + fmt(q.mbps) + '\u00A0Mbps</span><span>' + esc(q.res || '') + '</span>' + (q.dur ? '<span>' + esc(q.dur) + '</span>' : '') + '</div>'
    + (c.msgs.length ? '<ul>' + c.msgs.map(t=>'<li>' + esc(t) + '</li>').join('') + '</ul><p class="hint" style="margin:6px 0 0">Para resolver, converta o vídeo para H.264, 30 fps e até ' + Q_MAX_MBPS + '\u00A0Mbps antes de o carregar.</p>' : '')
    + (c.lvl === 'ok' || !can('conteudos.gerir') ? '' : (mode === 'card' && x.id ? '<button class="btn sm' + (x.qIgn ? '' : ' primary') + '" style="margin-top:8px" data-a="q-ign" data-id="' + x.id + '">' + (x.qIgn ? 'Voltar a avisar' : 'Ignorar aviso') + '</button>' : '')) + '</div>';
}
function warnBanner() {
  const n = contents.filter(x=>qAct(x)).length;
  if (!n && !state.cwarn) return '';
  return '<div class="banner">' + ic('alert') + '<p><b>' + n + (n === 1 ? ' vídeo pode' : ' vídeos podem') + ' engasgar nos ecrãs</b> (codec, fps ou débito acima do recomendado). ' + (state.cwarn ? 'A mostrar só esses.' : 'Abra o vídeo para ver o motivo.') + '</p><button class="btn sm" data-a="cwarn">' + (state.cwarn ? 'Ver todos' : 'Ver só esses') + '</button></div>';
}
function uploadModal() {
  const L = pendUp; if (!L || !L.length) return;
  const blocks = L.map(function(u, i) {
    return '<fieldset class="fs" style="border:0;padding:0;margin:0 0 18px" data-up="' + i + '"><div class="field"><span class="lab">' + esc(u.name) + '</span><span class="muted" style="font-size:13px">' + u.type + ' · resolução ' + resShown(u) + ' · ' + u.size + '</span></div>'
      + (isAdm() ? '<label class="srow" style="padding-left:0;margin-top:4px"><input type="checkbox" name="uh' + i + '"><span>É o spot da Enif (1 vez por volta se houver vaga, a cada 5 min se o ecrã estiver cheio; no máximo ' + HOUSE_MAX + ' por ecrã)</span></label>' : '')
      + (screens.some(x=>fitOf(u, x).ok) ? '<div style="display:flex;gap:8px;margin:6px 0 8px;flex-wrap:wrap"><span class="hint" style="flex:1 1 220px;margin:0">Escolha os ecrãs onde pode passar (obrigatório).</span><button type="button" class="btn sm" data-a="up-all" data-i="' + i + '">Marcar todos</button></div>' : '<div class="pl-warn">' + ic('alert') + '<span><b>Este ficheiro não serve a nenhum ecrã</b> (a proporção difere mais de ' + FIT_PX + ' px de todos). Não será carregado. Prepare uma versão com a proporção de um dos ecrãs.</span></div>')
      + screenPick('us' + i, u, []) + '</fieldset>';
  }).join('');
  modal('<form data-form="upload" novalidate><div class="modal-h"><div><h2>Ecrãs de cada conteúdo</h2><p class="muted">' + L.length + (L.length === 1 ? ' ficheiro' : ' ficheiros') + '</p></div><button type="button" class="btn ghost sm" data-a="up-cancel" aria-label="Cancelar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p class="hint" style="margin:0 0 12px">Cada conteúdo só passa nos ecrãs que escolher aqui. A proporção tem de servir ao ecrã: se a resolução não for igual, a plataforma ajusta (diferença máxima de ' + FIT_PX + ' px) e deixa uma nota. Não escolho nada por si.</p>' + blocks
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="up-cancel">Cancelar</button><button class="btn primary" type="submit">Carregar</button></div></form>');
}
async function addFiles(files) {
  const arr = Array.prototype.slice.call(files); if (!arr.length) return;
  if (state.up) {toast('Já há ficheiros a carregar. Aguarde.'); return;}
  toast('A ler os ficheiros…');
  const L = [];
  for (let i = 0; i < arr.length; i++) {
    const f = arr[i], m = await probe(f);
    const type = f.type.indexOf('video') === 0 ? 'Vídeo' : (f.type.indexOf('image') === 0 ? 'Imagem' : (/\.html?$/i.test(f.name) ? 'HTML5' : 'Ficheiro'));
    const size = f.size > 1048576 ? (f.size / 1048576).toFixed(1).replace('.', ',') + '\u00A0MB' : Math.max(1, Math.round(f.size / 1024)) + ' KB';
    L.push({name:f.name, type:type, size:size, file:f, res:type === 'HTML5' ? 'Responsivo' : (m.res || ''), secs:m.secs || 0, dur:m.secs ? Math.max(1, Math.round(m.secs)) + '\u00A0s' : ''});
  }
  pendUp = L; uploadModal();
}
async function finishUpload(fd, err) {
  const all = pendUp || [], L = [], chosen = [], skip = [], hs = [];
  for (let i = 0; i < all.length; i++) {
    if (!all[i].file || ['Vídeo', 'Imagem', 'HTML5'].indexOf(all[i].type) < 0) {skip.push(all[i].name); continue;}
    if (!screens.some(x=>fitOf(all[i], x).ok)) {skip.push(all[i].name); continue;}
    const ids = fd.getAll('us' + i);
    if (!ids.length) {err.textContent = 'Escolha pelo menos um ecrã para «' + all[i].name + '».'; return;}
    L.push(all[i]); chosen.push(ids); hs.push(isAdm() && !isNil(fd.get('uh' + i)));
  }
  for (const sc of screens) {
    let n = houseCnt(sc, null);
    for (let i = 0; i < L.length; i++) if (hs[i] && chosen[i].indexOf(sc.id) > -1 && fitOf(L[i], sc).ok)n++;
    if (n > HOUSE_MAX) {err.textContent = 'O ecrã ' + sc.id + ' (' + sc.venue + ') ficaria com ' + n + ' spots da Enif e o máximo é ' + HOUSE_MAX + ' por ecrã. Desmarque algum spot ou tire este ecrã.'; return;}
  }
  if (!L.length) {err.textContent = 'Nenhum dos ficheiros serve a algum ecrã (proporção a mais de ' + FIT_PX + ' px). Prepare versões com a proporção dos ecrãs.'; return;}
  const folder = (state.folder !== 'all' && state.folder !== 'none') ? state.folder : null;
  pendUp = null; closeModal();
  state.cfilter = 'todos'; state.up = {done:0, total:L.length}; state.view = 'conteudos'; render();
  let bad = 0; const enc = encodeURIComponent, up0 = contents.map(function(x) {return x.id;});
  for (let k = 0; k < L.length; k++) {
    const u = L[k];
    try {
      const q = 'name=' + enc(u.name) + '&mime=' + enc(u.file.type || '') + (u.res && u.res !== 'Responsivo' ? '&res=' + enc(u.res) : '') + (u.secs ? '&secs=' + u.secs : '') + (folder ? '&folder=' + enc(folder) : '') + '&screens=' + enc(chosen[k].join(',')) + (hs[k] ? '&house=1' : '');
      const doc = await api('PUT', '/api/upload?' + q, u.file, true);
      if (doc.type === 'Imagem')doc.url = '/media/' + doc.id + '?t=' + enc(TOKEN || '');
      contents.unshift(doc); base.contents[doc.id] = JSON.parse(JSON.stringify(serDoc('contents', doc)));
    } catch (e) {bad++; toast(u.name + ': ' + e.message);}
    state.up.done = k + 1; if (state.view === 'conteudos')render();
  }
  state.up = null;
  const okn = L.length - bad;
  const warned = contents.filter(function(x) {return up0.indexOf(x.id) < 0 && qAct(x);});
  if (okn)toast(okn + (okn === 1 ? ' ficheiro carregado.' : ' ficheiros carregados.') + (skip.length ? ' Não carregado: ' + skip.join(', ') + '.' : ''));
  if (state.view === 'conteudos')render();
  if (warned.length)qualityModal(warned);
}
let qList = [];
function qualityModal(list) {
  qList = list.map(function(x) {return x.id;});
  modal('<div class="modal-h"><div><h2>Atenção à qualidade</h2><p class="muted">' + list.length + (list.length === 1 ? ' vídeo carregado pode' : ' vídeos carregados podem') + ' engasgar nos ecrãs</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p class="hint" style="margin:0 0 12px">Já estão na biblioteca. Pode deixá-los, trocá-los por uma versão mais leve ou ignorar o aviso de cada um.</p>'
    + list.map(function(x) {return '<b class="ell" style="display:block;margin:0 0 6px">' + esc(x.name) + '</b>' + qBox(x, 'card');}).join('')
    + '</div><div class="modal-f"><button class="btn primary" data-a="close">Percebi</button></div>');
}
function contScreensModal(id) {
  const x = fileById(id); if (!x) return;
  modal('<form data-form="contscreens" data-id="' + x.id + '" novalidate><div class="modal-h"><div><h2>Ecrãs permitidos</h2><p class="muted">' + esc(x.name) + ' · resolução ' + resShown(x) + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div style="display:flex;gap:8px;margin:0 0 8px;flex-wrap:wrap"><span class="hint" style="flex:1 1 220px;margin:0">Este conteúdo só passa nos ecrãs marcados. Tem de ficar pelo menos um.</span><button type="button" class="btn sm" data-a="up-all" data-i="0">' + upAllLabel(x) + '</button></div>'
    + '<fieldset class="fs" style="border:0;padding:0;margin:0" data-up="0">' + screenPick('us0', x, x.screens || screens.map(z=>z.id)) + '</fieldset><p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}

/* ---------- relatórios ---------- */
function niceStep(x) {const p = Math.pow(10, Math.floor(Math.log10(x))), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;}
/* ---------- resolução (livre) ---------- */
const typeNames = ['Totem vertical', 'Painel horizontal', 'Videowall', 'Outro'];
const RES_PRESETS = [['1920×1080', 'Full HD horizontal'], ['1080×1920', 'Full HD vertical'], ['3840×2160', '4K horizontal'], ['2160×3840', '4K vertical'], ['3840×1080', 'Videowall largo'], ['2560×1440', 'QHD'], ['1366×768', 'HD 1366'], ['1280×720', 'HD 720p']];
const resTxt = s=>s.res === 'auto' ? 'Por detetar' : s.res;
const AREAS = [['inteiro', 'Ecrã inteiro (por defeito)'], ['tl', 'Canto superior esquerdo'], ['tr', 'Canto superior direito'], ['bl', 'Canto inferior esquerdo'], ['br', 'Canto inferior direito'], ['c', 'Ao centro']];
/* desenho pequeno do ecrã do PC com a área onde o player desenha (o PC tem a mesma orientação do painel) */
function areaDiagram(s) {
  const a = s.area || 'inteiro', m = /(\d+)\s*[×x]\s*(\d+)/.exec(s.res || ''), rw = m ? +m[1] : 1920, rh = m ? +m[2] : 1080, vert = rh > rw;
  const PW = vert ? 36 : 64, PH = vert ? 64 : 36, pcw = vert ? 1080 : 1920, pch = vert ? 1920 : 1080;
  const w = a === 'inteiro' ? PW : Math.min(PW, Math.max(3, Math.round(rw * PW / pcw))), h = a === 'inteiro' ? PH : Math.min(PH, Math.max(3, Math.round(rh * PH / pch)));
  const x = a === 'tr' || a === 'br' ? PW - w : a === 'c' ? Math.round((PW - w) / 2) : 0, y = a === 'bl' || a === 'br' ? PH - h : a === 'c' ? Math.round((PH - h) / 2) : 0;
  return '<span role="img" aria-label="Esquema do ecrã do PC (preto) com a área onde o player desenha (amarelo)" title="Ecrã do PC (preto) e área onde o player desenha (amarelo)" style="position:relative;display:block;margin-top:8px;flex:none;width:' + PW + 'px;height:' + PH + 'px;background:#000;border:1px solid var(--line,#777);border-radius:4px;box-sizing:content-box"><span style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;background:#ffe651"></span></span>';
}
function areaTxt(s) {
  const a = s.area || 'inteiro', nm = (AREAS.find(f=>f[0] === a) || AREAS[0])[1].toLowerCase();
  return a === 'inteiro' ? 'O player ocupa o ecrã inteiro do PC.' : 'O player desenha só com o tamanho do ecrã (' + esc(s.res || '') + ') no ' + nm + '; o resto do PC fica a preto.';
}
const FITS = [['caber', 'Caber (barras pretas)'], ['preencher', 'Preencher (corta margens)'], ['esticar', 'Esticar (deforma)']];
function resField(cur) {
  const preset = RES_PRESETS.some(p=>p[0] === cur);
  const custom = !!cur && cur !== 'auto' && !preset;
  const m = custom ? cur.split('×') : ['', ''];
  const val = custom ? 'custom' : (preset ? cur : 'auto');
  return '<div class="field"><label for="res-sel">Resolução</label><select id="res-sel" name="res" data-a-change="res"><option value="auto"' + (val === 'auto' ? ' selected' : '') + '>Detetar automaticamente quando o player ligar</option>'
    + RES_PRESETS.map(p=>'<option value="' + p[0] + '"' + (val === p[0] ? ' selected' : '') + '>' + p[0] + ' · ' + p[1] + '</option>').join('')
    + '<option value="custom"' + (val === 'custom' ? ' selected' : '') + '>Outra resolução…</option></select></div>'
    + '<div class="grid2" id="res-custom"' + (val === 'custom' ? '' : ' hidden') + '><div class="field"><label for="res-w">Largura (px)</label><input id="res-w" name="rw" type="number" min="64" max="15360" value="' + (m[0] || '') + '" placeholder="1920"></div><div class="field"><label for="res-h">Altura (px)</label><input id="res-h" name="rh" type="number" min="64" max="15360" value="' + (m[1] || '') + '" placeholder="1080"></div></div>';
}
function readRes(fd) {
  const m = String(fd.get('res') || 'auto');
  if (m === 'auto') return {v:'auto'};
  if (m === 'custom') {
    const w = Math.round(+fd.get('rw')), h = Math.round(+fd.get('rh'));
    if (!(w >= 64 && w <= 15360 && h >= 64 && h <= 15360)) return {err:'Indique a largura e a altura entre 64 e 15360 píxeis.'};
    return {v:w + '×' + h};
  }
  return {v:m};
}

/* ---------- brilho do ecrã (v62): automático por horário ou manual ---------- */
const BRI_DEF = {mode:'auto', day:100, night:40, from:8, to:20, manual:80};
const briOf = s=>Object.assign({}, BRI_DEF, s.bri || {});
function briTxt(s) {
  const b = briOf(s);
  if (b.mode === 'manual') return 'Manual · ' + b.manual + ' %';
  return 'Automático';
}
const briPct = (sel)=>{let o = ''; for (let v = 10; v <= 100; v += 10)o += '<option value="' + v + '"' + (v === sel ? ' selected' : '') + '>' + v + ' %</option>'; return o;};
function briModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  const b = briOf(s), man = b.mode === 'manual';
  modal('<form data-form="bri" data-id="' + id + '" novalidate><div class="modal-h"><h2>Brilho do ecrã</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p class="muted" style="margin-bottom:14px">' + esc(s.venue) + ' · ' + esc(s.spot) + '</p>'
    + '<div class="field" style="margin-bottom:14px"><label for="b-mode">Modo</label><select id="b-mode" name="bm" data-a-change="bri-mode"><option value="auto"' + (man ? '' : ' selected') + '>Automático (por horário)</option><option value="manual"' + (man ? ' selected' : '') + '>Manual (fixo)</option></select></div>'
    + '<div id="bri-auto"' + (man ? ' hidden' : '') + '><div class="grid2"><div class="field"><label for="b-day">Brilho de dia</label><select id="b-day" name="day">' + briPct(b.day) + '</select></div><div class="field"><label for="b-night">Brilho de noite</label><select id="b-night" name="night">' + briPct(b.night) + '</select></div></div>'
    + '<div class="grid2"><div class="field"><label for="b-from">O dia começa às</label><select id="b-from" name="from">' + hourOpts(0, 23, b.from) + '</select></div><div class="field"><label for="b-to">O dia acaba às</label><select id="b-to" name="to">' + hourOpts(0, 23, b.to) + '</select></div></div>'
    + '<p class="hint">Exemplo: 100 % durante o dia, 40 % à noite, para poupar energia e não encandear quem passa.</p></div>'
    + '<div id="bri-man"' + (man ? '' : ' hidden') + '><div class="field"><label for="b-man">Brilho agora</label><select id="b-man" name="manual">' + briPct(b.manual) + '</select></div>'
    + '<p class="hint hint-x">Fica neste valor, sem seguir o horário, até escolher «Automático».</p></div>'
    + '<p class="hint" style="margin-top:12px">Nota: por agora a plataforma só guarda estas definições. Ainda não as aplica ao painel LED; até estar ligado ao controlador, ajuste o brilho na NovaLCT.</p>'
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}
/* ---------- margem oculta (montra, moldura…): parte do painel que não se vê; a «resolução útil» é o que sobra ---------- */
function cropOf(s) {return Object.assign({t:0, b:0, l:0, r:0}, s.crop || {});}
function hasCrop(s) {const c = cropOf(s); return !!(c.t || c.b || c.l || c.r);}
function usefulDims(s) {
  const d = dimsOf(s.res); if (!d) return null;
  const c = cropOf(s);
  return {w:Math.max(1, d.w - c.l - c.r), h:Math.max(1, d.h - c.t - c.b)};
}
function cropTxt(s) {
  if (!hasCrop(s)) return 'Nenhuma';
  const c = cropOf(s), u = usefulDims(s), p = [];
  if (c.t)p.push('cima ' + c.t + ' px'); if (c.b)p.push('baixo ' + c.b + ' px'); if (c.l)p.push('esquerda ' + c.l + ' px'); if (c.r)p.push('direita ' + c.r + ' px');
  return esc(p.join(' · ')) + (u ? '<small style="display:block;margin-top:4px"><b>Resolução útil: ' + u.w + '×' + u.h + '</b></small>' : '');
}
/* esboço do painel: preto = parte oculta, amarelo = parte visível (resolução útil) */
function cropSketch(s, c, W) {
  const d = dimsOf(s.res) || {w:1920, h:1080}, k = W / Math.max(d.w, d.h), H = Math.max(12, Math.round(d.h * k)), WW = Math.max(12, Math.round(d.w * k)); W = WW;
  const px = v=>Math.round(v * k), x = px(c.l), y = px(c.t), w = Math.max(6, W - px(c.l) - px(c.r)), hh = Math.max(6, H - px(c.t) - px(c.b));
  const u = {w:Math.max(1, d.w - c.l - c.r), h:Math.max(1, d.h - c.t - c.b)};
  const hid = 'repeating-linear-gradient(45deg,#1a1a1a 0 4px,#2b2b2b 4px 8px)';
  return '<span role="img" aria-label="Esboço do painel: a faixa escura não se vê, a área amarela é a resolução útil ' + u.w + '×' + u.h + '" style="position:relative;display:block;margin-top:8px;width:' + W + 'px;height:' + H + 'px;background:' + hid + ';border:1px solid var(--line,#777);border-radius:4px;box-sizing:content-box;overflow:hidden">'
    + '<span style="position:absolute;left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px;background:#ffe651;color:#000;font:600 ' + (WW > 100 ? 12 : 8) + 'px/1.2 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;text-align:center;outline:2px solid #ffe651">' + (WW < 100 ? '' : hasCrop({crop:c}) ? 'Visível<br>' + u.w + '×' + u.h : 'Todo visível') + '</span></span>'
    + (WW > 100 ? '<span class="muted" style="display:block;font-size:12px;margin-top:4px">Painel inteiro: ' + d.w + '×' + d.h + ' · zona escura = não se vê (fica a preto)</span>' : '');
}
const ALIGNS = [['centro', 'Ao centro'], ['inicio', 'Encostado à esquerda / cima'], ['fim', 'Encostado à direita / baixo']];
const FIT_SUB = {caber:'barras pretas', preencher:'corta margens', esticar:'deforma'};
const ALIGN_LB = {centro:'Ao centro', inicio:'Esquerda / cima', fim:'Direita / baixo'};
function boxDims(s, M) {const d = dimsOf(s.res) || {w:1920, h:1080}, k = M / Math.max(d.w, d.h); return {W:Math.max(14, Math.round(d.w * k)), H:Math.max(14, Math.round(d.h * k))};}
const skBox = (b, inner)=>'<span class="sk" style="width:' + b.W + 'px;height:' + b.H + 'px">' + inner + '</span>';
const skYel = (x, y, w, h, dot)=>'<span class="sk-y" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;width:' + Math.round(w) + 'px;height:' + Math.round(h) + 'px"><span class="sk-dot" style="' + dot + '"></span></span>';
function fitSketch(s, v) {
  const b = boxDims(s, 60), W = b.W, H = b.H, r = 16 / 9;
  if (v === 'esticar') return skBox(b, skYel(0, 0, W, H, 'width:60%;height:60%'));
  const sc = v === 'caber' ? Math.min(W / r, H) : Math.max(W / r, H), cw = sc * r, d = Math.round(sc * 0.6);
  return skBox(b, skYel((W - cw) / 2, (H - sc) / 2, cw, sc, 'width:' + d + 'px;height:' + d + 'px'));
}
function alignSketch(s, v) {
  const b = boxDims(s, 60), W = b.W, H = b.H, hor = W >= H, cw = hor ? W * 0.55 : W, ch = hor ? H : H * 0.55, L = hor ? W - cw : H - ch, o = v === 'centro' ? L / 2 : v === 'inicio' ? 0 : L, d = Math.round(Math.min(cw, ch) * 0.6);
  return skBox(b, skYel(hor ? o : 0, hor ? 0 : o, cw, ch, 'width:' + d + 'px;height:' + d + 'px'));
}
function optBtn(k, id, v, label, sk, on, act) {return '<button type="button" class="btn sm' + (on ? ' primary' : '') + '" data-a="' + (act || 'set-opt') + '" data-k="' + k + '" data-v="' + v + '" data-id="' + id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + sk + '<span class="opt-l">' + label + '</span></button>';}
const AREA_LB = {inteiro:'Ecrã inteiro', tl:'Sup. esquerdo', tr:'Sup. direito', bl:'Inf. esquerdo', br:'Inf. direito', c:'Centro'};
function ajusteCell(s, canG) {
  const fit = s.fit || 'caber', al = s.align || 'centro', fl = (FITS.find(f=>f[0] === fit) || FITS[0])[1].split(' (')[0];
  if (!canG) return '<div><dt>Ajuste do vídeo</dt><dd>' + esc(fl) + (fit === 'caber' ? '<small class="muted" style="display:block">Se sobrarem barras: ' + esc(ALIGN_LB[al].toLowerCase()) + '</small>' : '') + '</dd></div>';
  return '<div><dt>Ajuste do vídeo</dt><dd><div class="opts">' + FITS.map(f=>optBtn('fit', s.id, f[0], f[1].split(' (')[0], '', fit === f[0])).join('') + '</div>'
    + '<small class="muted opt-t">' + ({caber:'O vídeo cabe inteiro; podem sobrar barras pretas.', preencher:'O vídeo enche o ecrã; corta o que sobra.', esticar:'O vídeo enche o ecrã; a imagem fica deformada.'})[fit] + '</small>'
    + (fit === 'caber' ? '<small class="muted opt-t">Se sobrarem barras, o vídeo fica:</small><div class="opts">' + ALIGNS.map(f=>optBtn('align', s.id, f[0], ALIGN_LB[f[0]], '', al === f[0])).join('') + '</div>' : '') + '</dd></div>';
}
function areaCell(s, canG) {
  const a = s.area || 'inteiro';
  if (!canG) return '<div><dt>Área do PC</dt><dd>' + esc(AREA_LB[a]) + '</dd></div>';
  return '<div><dt>Área do PC</dt><dd><div class="opts">' + AREAS.map(f=>optBtn('area', s.id, f[0], AREA_LB[f[0]], '', a === f[0])).join('') + '</div>'
    + '<small class="muted opt-t">' + (a === 'inteiro' ? 'O player ocupa o ecrã inteiro do PC.' : areaTxt(s)) + '</small></dd></div>';
}
function margemCell(s, canG) {
  const has = hasCrop(s);
  if (!canG) return '<div><dt>Margem oculta</dt><dd>' + (has ? esc(cropParts(s)) : 'Nenhuma') + '</dd></div>';
  return '<div><dt>Margem oculta</dt><dd><div class="opts">' + optBtn('crop', s.id, 'none', 'Nenhuma', '', !has) + optBtn('crop', s.id, 'set', has ? 'Alterar margem' : 'Definir margem', '', has, 'edit-crop') + '</div>'
    + '<small class="muted opt-t">' + (has ? '<b>' + esc(cropParts(s)) + '</b>. ' + cropNote(s) : 'Use se parte do painel estiver tapada (montra, moldura).') + '</small></dd></div>';
}
/* um só esquema com o resultado de tudo: PC (preto), área do painel, margem tapada (riscado) e vídeo (amarelo) */
function previewSketch(s) {
  const d = dimsOf(s.res) || {w:1920, h:1080}, vert = d.h > d.w, pc = vert ? [1080, 1920] : [1920, 1080], k = 170 / Math.max(pc[0], pc[1]);
  const PW = Math.round(pc[0] * k), PH = Math.round(pc[1] * k), a = s.area || 'inteiro', big = d.w > pc[0] * 0.6 || d.h > pc[1] * 0.6;
  let aw = PW, ah = PH, ax = 0, ay = 0;
  if (a !== 'inteiro') {
    aw = Math.round((big ? pc[0] / 2 : d.w) * k); ah = Math.round((big ? pc[1] / 2 : d.h) * k);
    ax = a === 'tr' || a === 'br' ? PW - aw : a === 'c' ? Math.round((PW - aw) / 2) : 0; ay = a === 'bl' || a === 'br' ? PH - ah : a === 'c' ? Math.round((PH - ah) / 2) : 0;
  }
  const c = cropOf(s), kx = aw / d.w, ky = ah / d.h, ux = Math.round(c.l * kx), uy = Math.round(c.t * ky), uw = Math.max(8, aw - ux - Math.round(c.r * kx)), uh = Math.max(8, ah - uy - Math.round(c.b * ky));
  const fit = s.fit || 'caber', al = s.align || 'centro', r = 16 / 9;
  let vw = uw, vh = uh;
  if (fit !== 'esticar') {const sc = fit === 'caber' ? Math.min(uw / r, uh) : Math.max(uw / r, uh); vh = sc; vw = sc * r;}
  const fx = uw - vw, fy = uh - vh, vx = fit === 'caber' && Math.abs(fx) > 0.5 ? (al === 'centro' ? fx / 2 : al === 'inicio' ? 0 : fx) : fx / 2, vy = fit === 'caber' && Math.abs(fy) > 0.5 ? (al === 'centro' ? fy / 2 : al === 'inicio' ? 0 : fy) : fy / 2;
  const hid = 'repeating-linear-gradient(45deg,#1a1a1a 0 3px,#3a3a3a 3px 6px)';
  return '<div class="pv-ex"><span class="sk" style="width:' + PW + 'px;height:' + PH + 'px" role="img" aria-label="Exemplo de como fica o ecrã com estes ajustes">'
    + '<span style="position:absolute;left:' + ax + 'px;top:' + ay + 'px;width:' + aw + 'px;height:' + ah + 'px;background:' + (hasCrop(s) ? hid : '#000') + ';outline:1px dashed #777">'
    + '<span style="position:absolute;left:' + ux + 'px;top:' + uy + 'px;width:' + uw + 'px;height:' + uh + 'px;overflow:hidden;background:#000">' + '<span class="sk-y" style="left:' + Math.round(vx) + 'px;top:' + Math.round(vy) + 'px;width:' + Math.round(vw) + 'px;height:' + Math.round(vh) + 'px"><span class="sk-t">Vídeo</span></span>' + '</span></span></span>'
    + '<small class="muted">Exemplo com um vídeo horizontal (16:9). Um vídeo com a proporção do ecrã enche-o todo.<br>Amarelo = vídeo · preto = barras ou resto do PC' + (hasCrop(s) ? ' · riscado = parte tapada' : '') + '</small></div>';
}
function setOpt(t) {
  if (!guardAdm()) return;
  const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
  const k = t.dataset.k, v = t.dataset.v;
  if (k === 'fit') {s.fit = v; toast('Ajuste de ' + s.id + ': ' + FITS.find(f=>f[0] === v)[1].split(' (')[0] + '. O ecrã atualiza em instantes.');}
  else if (k === 'align') {s.align = v; toast('Alinhamento de ' + s.id + ': ' + ALIGN_LB[v] + '. O ecrã atualiza em instantes.');}
  else if (k === 'area') {s.area = v; toast('Área de ' + s.id + ': ' + AREAS.find(f=>f[0] === v)[1].split(' (')[0] + '. O ecrã atualiza em instantes.');}
  else if (k === 'crop') {if (!hasCrop(s)) return; delete s.crop; audit('Margem oculta', s.id + ' · sem margem'); toast('Margem de ' + s.id + ' removida. O ecrã atualiza em instantes.');}
  reopenScreen(s.id);
}
let advOpen = null; /* id do ecrã com «Ajustar imagem» aberto */
function advCell(s, canG) {return '<div><dt>Imagem</dt><dd><button type="button" class="btn sm' + (advOpen === s.id ? ' primary' : '') + '" data-a="adv-toggle" data-id="' + s.id + '" aria-expanded="' + (advOpen === s.id ? 'true' : 'false') + '">' + ic('sliders') + 'Ajustar imagem</button></dd></div>';}
function equipPill(s) {return s.equip === 'windows' ? '<span class="pill accent">PC Windows</span>' : s.equip === 'android' ? '<span class="pill accent">Caixa Android</span>' : '<span class="pill warn">Equipamento por definir</span>';}
function testeCell(s, canG) {return canG && s.status !== 'novo' && s.status !== 'offline' ? '<div class="fw"><dt>Teste no ecrã</dt><dd style="display:flex;flex-wrap:wrap;align-items:center;gap:8px"><button type="button" class="btn sm" data-a="screen-test" data-id="' + s.id + '">' + ic('monitor') + 'Fazer teste no ecrã</button><span class="hint">Mostra 30 segundos de imagem de teste no ecrã, para confirmar a posição e a resolução.</span></dd></div>' : '';}
function advPanel(s, canG) {return advOpen === s.id ? '<div class="adv-img" style="grid-column:1/-1"><div class="adv-body"><dl class="facts">' + ajusteCell(s, canG) + areaCell(s, canG) + margemCell(s, canG) + testeCell(s, canG) + '</dl>' + previewSketch(s) + '</div></div>' : '';}
function cropParts(s) {
  const c = cropOf(s), p = [];
  if (c.t)p.push('cima ' + c.t + ' px'); if (c.b)p.push('baixo ' + c.b + ' px'); if (c.l)p.push('esquerda ' + c.l + ' px'); if (c.r)p.push('direita ' + c.r + ' px');
  return p.join(' · ');
}
function cropNote(s) {
  const u = usefulDims(s);
  return hasCrop(s) ? 'Resolução útil: <b>' + (u ? u.w + '×' + u.h : '—') + '</b>. Conteúdo com este tamanho enche o que se vê; com a proporção do ecrã ajusta-se, sem cortes.' : 'Todo o painel se vê. Use se parte do painel estiver tapada (montra, moldura).';
}
function cropModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  const c = cropOf(s), inp = (n, l, v)=>'<div class="field"><label for="cr-' + n + '">' + l + ' (px)</label><input id="cr-' + n + '" name="c' + n + '" type="number" min="0" max="2000" step="1" value="' + v + '" data-a-change="crop-prev"></div>';
  modal('<form data-form="crop" data-id="' + id + '" novalidate><div class="modal-h"><h2>Margem oculta</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p class="muted" style="margin-bottom:10px">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · painel ' + esc(s.res || '') + '</p>'
    + '<p class="hint" style="margin-bottom:12px">Use quando parte do painel não se vê (montra, moldura, estrutura). Indique quantos píxeis estão escondidos em cada lado. O que sobra é a <b>resolução útil</b>: o conteúdo feito com esse tamanho enche o que se vê, sem cortes.</p>'
    + '<div class="grid2">' + inp('t', 'Em cima', c.t) + inp('b', 'Em baixo', c.b) + '</div><div class="grid2">' + inp('l', 'À esquerda', c.l) + inp('r', 'À direita', c.r) + '</div>'
    + '<div id="crop-sk" data-id="' + id + '">' + cropSketch(s, c, 200) + '</div>'
    + '<p id="crop-useful" style="margin-top:8px"></p>'
    + (s.fit === 'preencher' ? '<p class="hint" style="margin-top:8px">Atenção: este ecrã está em «Preencher», que corta as margens do vídeo. Com margem oculta use «Caber».</p>' : '')
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
  cropPrev(s.id);
}
function readCrop(f) {
  const g = n=>Math.max(0, Math.round(+(f.elements['c' + n] && f.elements['c' + n].value) || 0));
  return {t:g('t'), b:g('b'), l:g('l'), r:g('r')};
}
function cropPrev(id) {
  const s = screens.find(x=>x.id === id), f = document.querySelector('form[data-form="crop"]'); if (!s || !f) return;
  const c = readCrop(f), d = dimsOf(s.res), box = document.getElementById('crop-sk'), u = document.getElementById('crop-useful');
  if (box)box.innerHTML = cropSketch(s, c, 200);
  if (u && d) u.innerHTML = '<b>Resolução útil: ' + Math.max(0, d.w - c.l - c.r) + '×' + Math.max(0, d.h - c.t - c.b) + '</b>';
}
function resModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  modal('<form data-form="res" data-id="' + id + '" novalidate><div class="modal-h"><h2>Resolução, tipo e equipamento do ecrã</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p class="muted" style="margin-bottom:14px">' + esc(s.venue) + ' · ' + esc(s.spot) + '</p><div class="field"><label for="rs-type">Tipo de ecrã</label><select id="rs-type" name="type">' + typeNames.map((t, i)=>'<option value="' + i + '"' + (t === s.type ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' + '<div class="field"><label for="rs-equip">Equipamento do ecrã</label><select id="rs-equip" name="equip"><option value=""' + (!s.equip ? ' selected' : '') + '>Por definir</option><option value="windows"' + (s.equip === 'windows' ? ' selected' : '') + '>PC Windows</option><option value="android"' + (s.equip === 'android' ? ' selected' : '') + '>Caixa Android</option></select><p class="hint hint-x" style="margin-top:6px">Só os «PC Windows» têm o botão «Reiniciar PC…». Numa caixa Android ou por definir, o botão não aparece.</p></div>' + resField(s.res) + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}

/* ---------- relatórios ---------- */
/* ---------- localização e audiência ---------- */
const ENV = [['aeroporto', 'Aeroporto', 1.9], ['transportes', 'Estação ou terminal de transportes', 1.6], ['centro-comercial', 'Centro comercial', 1.5], ['rua', 'Rua ou praça com muito movimento', 1.35], ['retalho', 'Mercado ou retalho', 1.1], ['turismo', 'Zona turística ou marina', 1.0], ['universidade', 'Universidade ou campus', 0.95], ['saude', 'Clínica ou hospital', 0.9], ['hotel', 'Hotel', 0.8], ['escritorio', 'Escritório ou empresa', 0.7], ['outro', 'Outro', 1.0]];
const CITIES = [['Lisboa', 38.7223, -9.1393, 1.15], ['Porto', 41.1579, -8.6291, 1.15], ['Braga', 41.5454, -8.4265, 1.0], ['Coimbra', 40.2033, -8.4103, 1.0], ['Faro', 37.0194, -7.9304, 1.0], ['Setúbal', 38.5244, -8.8882, 0.95], ['Aveiro', 40.6405, -8.6538, 0.95], ['Matosinhos', 41.1821, -8.6891, 1.0], ['Vila Nova de Gaia', 41.1239, -8.6118, 1.0], ['Vilamoura', 37.0786, -8.1170, 0.9], ['Funchal', 32.6669, -16.9241, 1.0], ['Ponta Delgada', 37.7412, -25.6756, 0.9], ['Évora', 38.5714, -7.9135, 0.9], ['Viseu', 40.6566, -7.9139, 0.9], ['Leiria', 39.7437, -8.8071, 0.9], ['Guimarães', 41.4444, -8.2962, 0.95]];
const REF_PASS = 10000; // pessoas/dia que passam junto a um ecrã "médio" (fator 1)
function hav(a, b, c, d) {const t = x=>x * Math.PI / 180, dl = t(c - a), dn = t(d - b), q = Math.pow(Math.sin(dl / 2), 2) + Math.cos(t(a)) * Math.cos(t(c)) * Math.pow(Math.sin(dn / 2), 2); return 12742 * Math.asin(Math.sqrt(q));}
function parseCoords(t) {
  t = String(t || '').trim(); if (!t) return null;
  try {t = decodeURIComponent(t);} catch (e) {/* sem ação */}
  const m = /@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/.exec(t) || /!3d(-?\d{1,2}\.\d+)!4d(-?\d{1,3}\.\d+)/.exec(t) || /[?&](?:q|ll|query)=(-?\d{1,2}\.\d+)[, ]+(-?\d{1,3}\.\d+)/.exec(t) || /^(-?\d{1,2}\.\d+)\s*[,;]\s*(-?\d{1,3}\.\d+)$/.exec(t);
  if (!m) return null;
  const la = +m[1], ln = +m[2];
  return (Math.abs(la) <= 90 && Math.abs(ln) <= 180) ? [la, ln] : null;
}
/* movimento à volta do ecrã: pontos de interesse num raio de 250 m (OpenStreetMap, consultado pelo servidor ao calcular) */
const POI_R = 250;
const POI_KINDS = [['shops', 'lojas', 1], ['food', 'restaurantes e cafés', 1], ['transit', 'paragens e estações', 3], ['edu', 'escolas', 2], ['health', 'hospitais e clínicas', 2]];
const poiScore = p=>POI_KINDS.reduce((a, k)=>a + (p[k[0]] || 0) * k[2], 0);
const poiFactor = p=>0.85 + 0.55 * (1 - Math.exp(-poiScore(p) / 40));
function poiTxt(p) {
  const parts = POI_KINDS.filter(k=>p[k[0]]).sort((a, b)=>p[b[0]] * b[2] - p[a[0]] * a[2]).slice(0, 3).map(k=>p[k[0]] + ' ' + k[1]);
  return 'à volta (' + (p.r || POI_R) + ' m): ' + (parts.length ? parts.join(', ') : 'quase nada');
}
function locInfo(s) {
  const L = s.loc || {}, env = ENV.find(e=>e.length && e[0] === L.env), why = [];
  const hasC = !isNil(L.lat) && !isNil(L.lng);
  let cityF = 0.9, central = 1;
  const byName = CITIES.find(c=>c[0].toLowerCase() === String(s.city || '').toLowerCase());
  if (hasC) {
    let best = null;
    CITIES.forEach(function(c) {const d = hav(L.lat, L.lng, c[1], c[2]); if (!best || d < best.d)best = {c:c, d:d};});
    if (best && best.d < 30) {cityF = best.c[3]; central = 0.9 + 0.35 * Math.exp(-best.d / 4); why.push('a ' + (Math.round(best.d * 10) / 10).toString().replace('.', ',') + ' km do centro de ' + best.c[0]);}
    else {cityF = 0.9; why.push('longe dos grandes centros urbanos');}
  } else if (byName)cityF = byName[3];
  if (env)why.unshift(env[1]);
  let f, conf;
  if (L.pop) {f = Math.max(0.15, Math.min(5, L.pop / REF_PASS)); conf = 'alta'; why.push('contagem de ' + fmt.format(L.pop) + ' pessoas por dia');}
  else if (env) {
    const pf = L.poi && hasC ? poiFactor(L.poi) : 1;
    f = env[2] * cityF * central * pf; conf = hasC ? 'média' : 'baixa';
    if (L.poi && hasC) why.push(poiTxt(L.poi) + (pf >= 1 ? ' (+' : ' (−') + Math.round(Math.abs(pf - 1) * 100) + ' %)');
  }
  else {const n = parseInt(s.id.slice(4), 10) || 1; f = (0.75 + ((n * 37) % 11) / 20) * cityF; conf = 'baixa';}
  return {f:f, conf:conf, why:why, hasC:hasC};
}
const locTxt = (s, extra)=>{const L = s.loc || {}, lk = !isNil(L.lat) ? '<a href="https://www.google.com/maps?q=' + L.lat + ',' + L.lng + '" target="_blank" rel="noopener">Abrir no mapa</a>' : ''; return (L.addr ? esc(L.addr) : '<span class="muted">Sem morada</span>') + (lk || extra ? '<span style="display:flex;flex-wrap:wrap;align-items:center;gap:0 12px;margin-top:0">' + lk + (extra || '') + '</span>' : '');};
function confBox(s) {
  const i = locInfo(s);
  return '<span class="pill ' + (i.conf === 'alta' ? 'ok' : (i.conf === 'média' ? 'accent' : '')) + '">Confiança ' + i.conf + '</span> <span class="muted">' + (i.why.length ? esc(i.why.join(' · ')) : 'Sem tipo de local indicado') + '</span>' + (i.conf === 'alta' ? '' : '<div class="hint" style="margin-top:4px">Para melhorar: indique o tipo de local, as coordenadas e, se tiver, a contagem de pessoas.</div>');
}
function placeFields(s, isNew) {
  s = s || {}; const L = s.loc || {};
  const always = isNew ? false : always24(s);
  const onT = isNew ? '07:00' : (s.onT || fmtHM(sOn(s))), offT = isNew ? '23:59' : offTxt(s);
  const coords = !isNil(L.lat) ? L.lat + ', ' + L.lng : '';
  return '<h3 class="sec-t">Localização</h3>'
    + '<div class="field"><label for="pf-addr">Morada</label><input id="pf-addr" name="addr" value="' + esc(L.addr || '') + '" placeholder="Ex.: Av. da Liberdade 100, Lisboa" autocomplete="off"></div>'
    + '<div class="field"><label for="pf-maps">Link do Google Maps ou coordenadas (opcional)</label><input id="pf-maps" name="maps" value="' + esc(coords) + '" placeholder="Ex.: 38.7223, -9.1393" autocomplete="off"><span class="hint">Cole o link completo da localização no Google Maps ou escreva as coordenadas com ponto decimal. Links curtos (maps.app.goo.gl) não funcionam.</span></div>'
    + '<div class="grid2"><div class="field"><label for="pf-env">Tipo de local</label><select id="pf-env" name="env"><option value="">Não sei</option>' + ENV.map(e=>'<option value="' + e[0] + '"' + (L.env === e[0] ? ' selected' : '') + '>' + e[1] + '</option>').join('') + '</select></div>'
    + '<div class="field"><label for="pf-pop">Pessoas que passam por dia (opcional)</label><input id="pf-pop" name="pop" type="number" min="0" step="50" value="' + (L.pop || '') + '" placeholder="Ex.: 12000"><span class="hint">Só se tiver uma contagem real.</span></div></div>'
    + '<div class="field"><span class="lab">Movimento à volta do ecrã</span><div class="poi-box"><button type="button" class="btn sm" data-a="poi-calc">Ver movimento à volta (' + POI_R + ' m)</button><span id="poi-res" class="muted">' + (L.poi && !isNil(L.lat) ? esc(poiTxt(L.poi)) : 'Precisa das coordenadas acima.') + '</span></div><input type="hidden" id="pf-poi" name="poi" value="' + esc(L.poi && !isNil(L.lat) ? JSON.stringify(L.poi) : '') + '"><span class="hint">Conta lojas, restaurantes, paragens, escolas e hospitais perto do ecrã e ajusta a estimativa (de −15 % a +40 %). Se indicar uma contagem real acima, é essa que conta. Dados © OpenStreetMap.</span></div>'
    + '<p class="hint" style="margin:-4px 0 6px">Com isto a estimativa de visualizações deixa de ser genérica: pesa o tipo de local, a cidade e a distância ao centro. É um modelo, não uma medição.</p>'
    + '<h3 class="sec-t">Horário do ecrã</h3>'
    + '<label class="row-check"><input type="checkbox" name="always" data-a-change="always"' + (always ? ' checked' : '') + '>Sempre ligado (24 h)</label>'
    + '<div class="grid2" id="sch-times" style="margin-top:10px"' + (always ? ' hidden' : '') + '><div class="field"><label for="pf-on">Liga às</label><input id="pf-on" name="on" type="time" value="' + onT + '"></div><div class="field"><label for="pf-off">Desliga às</label><input id="pf-off" name="off" type="time" value="' + offT + '"></div></div>'
    + '<p class="hint">Fora deste horário o ecrã não passa campanhas, não conta passagens nem visualizações e não gera alertas.</p>';
}
function readPlace(fd) {
  const addr = String(fd.get('addr') || '').trim(), maps = String(fd.get('maps') || '').trim();
  let lat = null, lng = null;
  if (maps) {const c = parseCoords(maps); if (!c) return {err:'Não consegui ler as coordenadas. Cole o link completo do Google Maps (não o encurtado) ou escreva, por exemplo, 38.7223, -9.1393.'}; lat = c[0]; lng = c[1];}
  const popRaw = String(fd.get('pop') || '').trim(); let pop = null;
  if (popRaw) {pop = Math.round(parseFloat(popRaw.replace(',', '.'))); if (!(pop >= 0 && pop <= 2000000)) return {err:'Pessoas por dia: indique um número entre 0 e 2 000 000.'}; if (pop === 0)pop = null;}
  const env = String(fd.get('env') || '');
  let on = 0, off = 24, onT = '00:00', offT = '23:59';
  if (isNil(fd.get('always'))) {
    const a = /^(\d{1,2}):(\d{2})$/.exec(String(fd.get('on') || '')), b = /^(\d{1,2}):(\d{2})$/.exec(String(fd.get('off') || ''));
    if (!a || !b) return {err:'Indique a hora a que o ecrã liga e a que desliga.'};
    on = +a[1] + (+a[2]) / 60; off = +b[1] + (+b[2]) / 60; if (off >= 23.98)off = 24;
    if (off <= on) return {err:'O ecrã tem de desligar depois de ligar, no mesmo dia. Para funcionar 24 h, marque «Sempre ligado».'};
    onT = pad(+a[1]) + ':' + a[2]; offT = pad(+b[1]) + ':' + b[2];
  }
  let poi = null;
  try {poi = JSON.parse(String(fd.get('poi') || 'null'));} catch (e) {poi = null;}
  if (!poi || isNil(lat) || typeof poi.shops !== 'number') poi = null;
  return {loc:{addr:addr, lat:lat, lng:lng, env:env, pop:pop, poi:poi}, on:on, off:off, onT:onT, offT:offT};
}
function nameModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  modal('<form data-form="name" data-id="' + id + '" novalidate><div class="modal-h"><div><h2>Nome e cidade do ecrã</h2><p class="muted mono">' + esc(s.id) + ' · o código não muda</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<div class="field"><label for="nm-venue">Local</label><input id="nm-venue" name="venue" list="nm-venues" value="' + esc(s.venue) + '" maxlength="120" autocomplete="off"><datalist id="nm-venues">' + venues.map(v=>'<option value="' + esc(v) + '">').join('') + '</datalist></div>'
    + '<div class="field"><label for="nm-spot">Ponto</label><input id="nm-spot" name="spot" value="' + esc(s.spot) + '" maxlength="120" autocomplete="off"></div>'
    + '<div class="field"><label for="nm-city">Cidade</label><input id="nm-city" name="city" list="nm-cities" value="' + esc(s.city || '') + '" maxlength="80" autocomplete="off" placeholder="Ex.: Lisboa"><datalist id="nm-cities">' + [...new Set(screens.map(x=>x.city).filter(Boolean).concat(CITIES.map(c=>c[0])))].map(v=>'<option value="' + esc(v) + '">').join('') + '</datalist></div>'
    + '<p class="hint">As campanhas, os conteúdos e o player continuam ligados a este ecrã. Se mudares o Local e houver outros ecrãs no Local antigo, as campanhas desse Local deixam de passar aqui até as associares ao novo.</p>'
    + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}
function placeModal(id) {
  const s = screens.find(x=>x.id === id); if (!s) return;
  modal('<form data-form="place" data-id="' + id + '" novalidate><div class="modal-h"><div><h2>Localização e horário</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + placeFields(s, false) + '<p class="err" id="form-err" role="alert"></p></div><div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Guardar</button></div></form>');
}

const fmtHM = function(h) {const m = Math.round(h * 60); return pad(Math.floor(m / 60)) + ':' + pad(m % 60);};
const dFull = new Intl.DateTimeFormat('pt-PT', {weekday:'short', day:'numeric', month:'short'});
function repScope() {
  const c = state.repCamp === 'all' ? null : campById(state.repCamp);
  return c ? screensOf(c) : screens.slice();
}
/* hora a que o vídeo deixa de passar num dado dia e ecrã (hoje conta só até agora e até ao último sinal) */
const dYear = new Intl.DateTimeFormat('pt-PT', {day:'numeric', month:'short', year:'numeric'});
const dMesExt = new Intl.DateTimeFormat('pt-PT', {day:'numeric', month:'long', year:'numeric'});
function repRange() {
  if (state.custom) {
    const f = state.custom.from; let t = state.custom.to;
    if (!f || !t) return {err:'Escolha a data inicial e a final.'};
    if (t > today)t = today;
    if (t < f) return {err:'A data final tem de ser igual ou posterior à inicial.'};
    if (dayDiff(t, f) > 365) return {err:'O período máximo é de 366 dias.'};
    return {from:f, to:t, N:dayDiff(t, f) + 1, custom:true};
  }
  return {from:addDays(today, -(state.period - 1)), to:today, N:state.period, custom:false};
}
const periodPdf = d=>d.custom ? dMesExt.format(d.from) + ' a ' + dMesExt.format(d.to) + ' (' + d.N + (d.N === 1 ? ' dia' : ' dias') + ')' : 'Últimos ' + d.N + ' dias';
const periodTxt = d=>d.custom ? dYear.format(d.from) + ' a ' + dYear.format(d.to) + ' (' + d.N + (d.N === 1 ? ' dia' : ' dias') + ')' : 'Últimos ' + d.N + ' dias';
const fname = id=>id ? (fileById(id) ? fileById(id).name : id) : '—';
/* impressões de cada linha: a audiência do ecrã nessa hora reparte-se pelo tempo que cada vídeo esteve no ar */
function weighRows(rows) {
  const sec = {}, sc = {}, fc = {};
  screens.forEach(function(s) {sc[s.id] = s;});
  rows.forEach(function(r) {const k = r.s + '|' + r.d + '|' + r.h; sec[k] = (sec[k] || 0) + (r.sec || 0);});
  return rows.map(function(r) {
    const s = sc[r.s], T = sec[r.s + '|' + r.d + '|' + r.h] || 0;
    if (!s || !r.n || !T) return {r:r, impr:0};
    const f = !isNil(fc[r.s]) ? fc[r.s] : (fc[r.s] = locInfo(s).f);
    const cover = Math.min(1, T / 3600);
    return {r:r, impr:curve[r.h] * K / REF_SCREENS * f * cover * ((r.sec || 0) / T)};
  });
}
function getRows(slot, from, to) {
  const key = iso(from) + '|' + iso(to); let c = state.rows[slot];
  if (!c || c.key !== key)c = state.rows[slot] = {key:key, rows:null, ts:0, err:'', loading:false};
  const stale = !c.rows || Date.now() - c.ts > 60000;
  if (stale && !c.loading && !(c.err && Date.now() - c.ts < 15000)) {
    c.loading = true;
    api('GET', '/api/plays?from=' + iso(from) + '&to=' + iso(to)).then(function(j) {c.loading = false; c.rows = j.rows; c.ts = Date.now(); c.err = ''; rowsDone(slot);}).catch(function(e) {c.loading = false; c.err = e.message; c.ts = Date.now(); rowsDone(slot);});
  }
  return c.rows;
}
function rowsDone(slot) {if (state.user && ((slot === 'rep' && state.view === 'relatorios') || (slot === 'dash' && state.view === 'painel')))render();}
function dashImpr() {
  if (!can('relatorios.ver')) return null;
  const rows = getRows('dash', today, today); if (!rows) return null;
  return Math.round(weighRows(rows).reduce((a, x)=>a + x.impr, 0));
}
function repSelFromState() {
  return {camps:state.repCamp === 'all' ? null : new Map([[state.repCamp, state.repFile === 'all' ? null : new Set([state.repFile])]]), screens:state.repScreens};
}
function selScope(sel) {
  if (!sel.camps) return screens.slice();
  const seen = new Set(), out = [];
  sel.camps.forEach(function(v, id) {const c = campById(id); if (c)screensOf(c).forEach(function(x) {if (!seen.has(x.id)) {seen.add(x.id); out.push(x);}});});
  return out;
}
function selTexts(sel) {
  if (!sel.camps) return {camp:'Todas as campanhas', vid:'', cli:''};
  const ids = Array.from(sel.camps.keys()), names = ids.map(function(id) {const c = campById(id); return c ? c.name : id;});
  const cli = Array.from(new Set(ids.map(function(id) {const c = campById(id); return c && c.client ? String(c.client).trim() : '';}).filter(Boolean))).join(', ');
  const camp = names.length > 4 ? names.length + ' campanhas' : names.join(', ');
  const part = ids.filter(id=>sel.camps.get(id));
  let vid = '';
  if (part.length) {
    const fs = new Set(); part.forEach(id=>sel.camps.get(id).forEach(f=>fs.add(f)));
    vid = (ids.length === 1 && fs.size <= 3) ? Array.from(fs).map(fname).join(', ') : 'Conteúdos escolhidos';
  } else if (ids.length === 1) {const c = campById(ids[0]); vid = c && c.items.length ? 'Todos os vídeos' : '';}
  return {camp:camp, vid:vid, cli:cli};
}
function repData() {
  const R = repRange(); if (R.err) return {err:R.err};
  const sel = repSelFromState(), scope = selScope(sel), chosen = sel.screens ? scope.filter(x=>sel.screens.has(x.id)) : scope;
  if (!can('relatorios.ver')) return {err:'Não tem permissão para ver relatórios.'};
  const rows = getRows('rep', R.from, R.to);
  if (!rows) {
    const c = state.rows.rep;
    if (c && c.err) return {err:'Não foi possível carregar o relatório: ' + c.err};
    return {loading:true, scope:scope, chosen:chosen, sel:sel};
  }
  return repCore(sel, rows, R);
}
function repCore(sel, rows, R) {
  const scope = selScope(sel), chosen = sel.screens ? scope.filter(x=>sel.screens.has(x.id)) : scope;
  const ids = new Set(chosen.map(x=>x.id)), map = {};
  weighRows(rows).forEach(function(w) {
    const r = w.r;
    if (!ids.has(r.s) || !r.n) return;
    if (sel.camps) {
      if (!sel.camps.has(r.c)) return;
      const fs = sel.camps.get(r.c); if (fs && !(r.f && fs.has(r.f))) return;
    }
    const c = campById(r.c), s = screens.find(x=>x.id === r.s); if (!c || !s) return;
    const k = r.c + '|' + r.s, rec = map[k] || (map[k] = {c:c, s:s, days:0, dates:[], per:{}, impr:0, plays:0, byFile:{}, seen:{}});
    const dt = parseISO(r.d), t = dt.getTime();
    if (!rec.seen[t]) {rec.seen[t] = 1; rec.dates.push(dt);}
    (rec.per[t] = rec.per[t] || []).push({a:r.h, b:r.h + 1, out:r.h + 1, f:r.f || null, share:1, plays:r.n, impr:w.impr});
    rec.plays += r.n; rec.impr += w.impr;
    const kk = r.f || '—', b = rec.byFile[kk] || (rec.byFile[kk] = {plays:0, impr:0}); b.plays += r.n; b.impr += w.impr;
  });
  const recs = Object.keys(map).map(k=>map[k]);
  recs.forEach(function(r) {
    r.dates.sort((a, b)=>a - b); r.days = r.dates.length; r.impr = Math.round(r.impr);
    Object.keys(r.byFile).forEach(function(k) {r.byFile[k].impr = Math.round(r.byFile[k].impr);});
  });
  const tx = selTexts(sel), single = sel.camps && sel.camps.size === 1 ? sel.camps.values().next().value : null;
  return {N:R.N, from:R.from, to:R.to, custom:R.custom, scope:scope, chosen:chosen, recs:recs, fid:single && single.size === 1 ? Array.from(single)[0] : null, multi:!sel.camps || sel.camps.size !== 1, partial:!!sel.camps && Array.from(sel.camps.values()).some(Boolean), campTxt:tx.camp, cliTxt:tx.cli, vidTxt:tx.vid, sel:sel};
}
function aggByFile(recs) {
  const bf = {};
  recs.forEach(function(r) {Object.keys(r.byFile).forEach(function(k) {const o = bf[k] || (bf[k] = {plays:0, impr:0}); o.plays += r.byFile[k].plays; o.impr += r.byFile[k].impr;});});
  const keys = Object.keys(bf).sort((a, b)=>bf[b].impr - bf[a].impr);
  return {bf:bf, keys:keys, name:k=>k === '—' ? 'Sem conteúdo associado' : (fileById(k) ? fileById(k).name : k)};
}
function hourlyOf(d) {
  const h = curve.map(()=>0);
  d.recs.forEach(function(r) {
    const div = d.multi ? d.N : r.days;
    Object.keys(r.per).forEach(function(t) {r.per[t].forEach(function(x) {h[Math.floor(x.a)] += x.impr / div;});});
  });
  return h;
}
function repLabel(d) {
  return (!d.sel.screens || d.chosen.length === d.scope.length) ? 'Todos os ecrãs (' + d.scope.length + ')' : (d.chosen.length === 1 ? d.chosen[0].venue + ' · ' + d.chosen[0].spot : d.chosen.length + ' de ' + d.scope.length + ' ecrãs');
}
/* os ecrãs onde um conteúdo passou (só os desse conteúdo e dessa campanha) */
function shotScreens(d, sh) {
  const seen = new Map();
  d.recs.forEach(function(r) {
    if (sh.cid && r.c.id !== sh.cid) return;
    Object.keys(r.per).forEach(function(t) {if (r.per[t].some(function(x) {return x.f === sh.fid && x.plays > 0;})) seen.set(r.s.id, r.s.venue + ' (' + r.s.id + ')');});
  });
  const l = Array.from(seen.values()).sort();
  return l.length ? l.join(', ') : repLabel(d);
}
/* uma linha por campanha, vídeo, ecrã e dia: quando entrou, quando saiu, quantas passagens */
function airLog(recs) {
  const rows = [];
  recs.forEach(function(r) {
    r.dates.forEach(function(d) {
      const segs = r.per[d.getTime()]; if (!segs) return;
      const isToday = dayDiff(d, today) === 0;
      const merged = [];
      segs.slice().sort((p, q)=>p.a - q.a).forEach(function(x) {
        const last = merged.filter(m=>m.f === x.f && m.b === x.a)[0];
        if (last) {last.b = x.b; last.out = x.out; last.plays += x.plays;} else merged.push({a:x.a, b:x.b, out:x.out, f:x.f, plays:x.plays});
      });
      merged.forEach(function(x) {
        rows.push({t:d.getTime(), d:d, s:r.s, c:r.c, f:x.f, a:x.a, out:x.out, lost:false, live:isToday && hourNow >= x.a && hourNow < x.b, plays:x.plays});
      });
    });
  });
  rows.sort((a, b)=>(b.t - a.t) || a.s.venue.localeCompare(b.s.venue, 'pt') || a.s.id.localeCompare(b.s.id) || a.c.name.localeCompare(b.c.name, 'pt') || (a.a - b.a));
  return rows;
}

function viewReports() {
  const preset = state.custom ? 0 : state.period;
  head('Relatórios', 'Visualizações e desempenho das campanhas', (can('relatorios.exportar') ? '<button class="btn primary" data-a="export">' + ic('download') + 'Exportar PDF</button>' : ''));
  const d = repData();
  const scope = d.err ? repScope() : d.scope, recs = (d.err || d.loading) ? [] : d.recs;
  const c0 = state.repCamp === 'all' ? null : campById(state.repCamp);
  const fileSel = (c0 && c0.items.length) ? '<div class="field-inline"><label for="rep-file">Vídeo</label><select id="rep-file"><option value="all">Todos os vídeos</option>' + c0.items.map(function(i) {const f = fileById(i.f); return f ? '<option value="' + f.id + '"' + (state.repFile === f.id ? ' selected' : '') + '>' + esc(f.name) + '</option>' : '';}).join('') + '</select></div>' : '';
  const datesF = state.custom ? '<div class="field-inline"><label for="rep-from">De</label><input id="rep-from" type="date" max="' + iso(today) + '" value="' + (state.custom.from ? iso(state.custom.from) : '') + '"></div><div class="field-inline"><label for="rep-to">Até</label><input id="rep-to" type="date" max="' + iso(today) + '" value="' + (state.custom.to ? iso(state.custom.to) : '') + '"></div>' : '';
  const tools = '<div class="tools rep-tools"><div class="field-inline"><span class="lab">Ecrãs</span><button class="btn" data-a="pick-screens">' + ic('monitor') + '<span class="ell" style="max-width:240px">' + (d.err ? '—' : esc(repLabel(d))) + '</span></button></div>' + '<div class="field-inline"><span class="lab">Campanha</span><button class="btn" data-a="pick-camp" aria-haspopup="dialog">' + ic('calendar') + '<span class="ell" style="max-width:240px">' + esc(c0 ? c0.name : 'Todas as campanhas') + '</span></button></div>' + fileSel + '<div class="seg rep-seg" role="group" aria-label="Período"><button data-a="period" data-n="7" aria-pressed="' + (preset === 7) + '">7 dias</button><button data-a="period" data-n="30" aria-pressed="' + (preset === 30) + '">30 dias</button><button data-a="period-custom" aria-pressed="' + (!!state.custom) + '">Personalizado</button></div></div>' + (state.custom ? '<div class="tools rep-dates">' + datesF + '</div>' : '');
  if (d.err) return tools + '<div class="card"><div class="card-b empty">' + esc(d.err) + '</div></div>';
  if (d.loading) {
    const sk = '<div class="card kpi" aria-hidden="true"><div class="sk" style="width:60%;height:12px"></div><div class="sk" style="width:42%;height:28px;margin-top:12px"></div><div class="sk" style="width:50%;height:10px;margin-top:12px"></div></div>';
    return tools + '<div class="kpis" role="status" aria-label="A carregar o relatório…">' + sk + sk + sk + sk + '</div><div class="card" aria-hidden="true"><div class="card-b"><div class="sk" style="width:32%;height:14px"></div><div class="sk" style="width:100%;height:210px;margin-top:16px"></div></div></div>';
  }
  if (!recs.length) {
    return tools + '<div class="card"><div class="card-b empty">Sem reproduções em «' + esc(periodTxt(d)) + '» para esta seleção.</div></div>';
  }
  const totImpr = recs.reduce((a, r)=>a + r.impr, 0), totPlays = recs.reduce((a, r)=>a + r.plays, 0);
  const nScr = new Set(recs.map(r=>r.s.id)).size;
  const nCamp = new Set(recs.map(r=>r.c.id)).size;
  const hourly = hourlyOf(d);
  const peaks = hourly.map((v, h)=>[v, h]).sort((a, b)=>b[0] - a[0]).slice(0, 3).map(p=>p[1]);
  const kpis = '<div class="kpis">'
    + '<div class="card kpi"><div class="label">Visualizações estimadas</div><div class="val">' + fmt.format(totImpr) + '</div><div class="note">' + esc(periodTxt(d)) + '</div></div>'
    + '<div class="card kpi"><div class="label">Passagens</div><div class="val">' + fmt.format(totPlays) + '</div><div class="note">' + nCamp + (nCamp === 1 ? ' campanha' : ' campanhas') + '</div></div>'
    + '<div class="card kpi"><div class="label">Ecrãs com reprodução</div><div class="val">' + nScr + ' <small>/ ' + scope.length + '</small></div><div class="note">' + (state.repCamp === 'all' ? 'Em toda a rede' : 'Onde a campanha passou') + '</div></div>'
    + '<div class="card kpi"><div class="label">Média por ecrã</div><div class="val">' + fmt.format(Math.round(totImpr / nScr)) + '</div><div class="note">Visualizações estimadas</div></div></div>';
  const W = 760, H = 250, L = 48, R = 8, T = 10, B = 28, pw = W - L - R, ph = H - T - B;
  const mx = Math.max.apply(null, hourly), step = niceStep(mx / 4), top = step * Math.ceil(mx / step);
  const y = v=>T + ph - (v / top) * ph, bw = pw / 24;
  let g = '';
  for (let v = 0; v <= top + 1e-6; v += step) {g += '<line class="grid" x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '"/><text class="ax" x="' + (L - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + compact.format(v) + '</text>';}
  let bars = '';
  hourly.forEach(function(v, h) {
    const bh = Math.max(0, T + ph - y(v));
    bars += '<rect class="bar' + (peaks.indexOf(h) > -1 ? ' peak' : '') + '" data-h="' + h + '" data-v="' + Math.round(v) + '" tabindex="0" x="' + (L + h * bw + 3) + '" y="' + y(v) + '" width="' + (bw - 6) + '" height="' + bh + '" rx="3"/>';
    if (h % 3 === 0)bars += '<text class="ax" x="' + (L + h * bw + bw / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + pad(h) + 'h</text>';
  });
  const chart = '<div class="card"><div class="card-h"><h2>Visualizações por hora do dia</h2><span class="hint">Média diária · barras azuis: horas de pico</span></div><div class="card-b"><svg class="chart" id="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Visualizações estimadas por hora do dia">' + g + bars + '</svg><div class="readout" id="readout">Passe o rato por uma barra para ver o valor.</div></div></div>';
  let table;
  if (state.repCamp === 'all') {
    const m = {};
    recs.forEach(function(r) {const o = m[r.c.id] || (m[r.c.id] = {c:r.c, scr:0, plays:0, impr:0}); o.scr++; o.plays += r.plays; o.impr += r.impr;});
    const rows = Object.keys(m).map(k=>m[k]).sort((a, b)=>b.impr - a.impr);
    table = '<div class="card"><div class="card-h"><h2>Por campanha</h2></div><div class="scroll-x" style="margin-top:8px"><table class="tbl tbl-camp"><thead><tr><th>Campanha</th><th class="num">Ecrãs</th><th class="num">Passagens</th><th class="num">Visualizações</th><th class="num">Por ecrã</th></tr></thead><tbody>'
      + rows.map(r=>'<tr><td><b>' + esc(r.c.name) + '</b><div class="muted">' + esc(r.c.client) + ' · ' + modTxt(r.c.ppm) + '</div></td><td class="num">' + r.scr + '</td><td class="num">' + fmt.format(r.plays) + '</td><td class="num">' + fmt.format(r.impr) + '</td><td class="num">' + fmt.format(Math.round(r.impr / r.scr)) + '</td></tr>').join('')
      + '</tbody></table></div></div>';
  } else {
    const rows = recs.slice().sort((a, b)=>b.impr - a.impr);
    table = '<div class="card"><div class="card-h"><h2>Por ecrã</h2><span class="hint">' + rows.length + (rows.length === 1 ? ' ecrã' : ' ecrãs') + '</span></div><div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Ecrã</th><th>Estado</th><th class="num">Passagens</th><th class="num">Visualizações</th></tr></thead><tbody>'
      + rows.map(r=>'<tr><td><button class="linklike" data-a="open-screen" data-id="' + r.s.id + '">' + esc(r.s.venue) + ' · ' + esc(r.s.spot) + '</button><div class="muted mono">' + r.s.id + ' · ' + esc(r.s.city) + '</div></td><td>' + statusPill(r.s.status) + '</td><td class="num">' + fmt.format(r.plays) + '</td><td class="num">' + fmt.format(r.impr) + '</td></tr>').join('')
      + '</tbody></table></div></div>';
  }
  const recsAi = campaigns.filter(c=>statusOf(c) !== 'Terminada').map(c=>({c:c, b:bestShift(c, 2)})).filter(o=>o.b.gain >= 0.05).sort((a, b)=>b.b.gain - a.b.gain).slice(0, 3);
  let best3 = 0, bs = 0; for (let h = 0; h <= 21; h++) {const v = sumH(h, h + 3); if (v > best3) {best3 = v; bs = h;}}
  const rec = '<div class="card"><div class="card-h"><h2>' + ic('spark') + 'Recomendações da IA</h2></div><div class="card-b">'
    + '<div class="item"><span class="ico ia">' + ic('chart') + '</span><div class="grow"><div class="title">Horário nobre</div><div class="muted">As ' + bs + 'h às ' + (bs + 3) + 'h concentram ' + Math.round(best3 / TOTAL * 100) + ' % da afluência diária. Convém reservar essa janela para campanhas prioritárias.</div></div></div>'
    + recsAi.map(o=>'<div class="item"><span class="ico ia">' + ic('spark') + '</span><div class="grow"><div class="title">' + esc(o.c.name) + '</div><div class="muted">Passar de ' + hrs(o.c.h0, o.c.h1) + ' para ' + hrs(o.b.h0, o.b.h1) + ' dá cerca de +' + Math.round(o.b.gain * 100) + ' % de visualizações estimadas.</div><div class="acts"><button class="btn sm" data-a="edit-camp" data-id="' + o.c.id + '">Abrir campanha</button></div></div></div>').join('')
    + '</div></div>';
  const cfc = {alta:0, 'média':0, baixa:0}, seen = {};
  recs.forEach(function(r) {if (!seen[r.s.id]) {seen[r.s.id] = 1; cfc[locInfo(r.s).conf]++;}});
  const confLine = '<p class="hint" style="margin:-4px 0 16px">Confiança da estimativa de audiência nos ecrãs deste relatório: ' + cfc.alta + ' alta · ' + cfc['média'] + ' média · ' + cfc.baixa + ' baixa. Para a melhorar, abra cada ecrã e preencha o tipo de local, as coordenadas e a contagem de pessoas. <button class="btn sm ghost" data-a="nav" data-v="ecras">Ir para os ecrãs</button></p>';
  const ag = aggByFile(recs);
  const fileCard = (c0 && !d.fid && ag.keys.length > 1) ? '<div class="card"><div class="card-h"><h2>Por vídeo</h2></div><div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Vídeo</th><th class="num">Passagens</th><th class="num">Visualizações</th></tr></thead><tbody>' + ag.keys.map(k=>'<tr><td><b>' + esc(ag.name(k)) + '</b></td><td class="num">' + fmt.format(ag.bf[k].plays) + '</td><td class="num">' + fmt.format(ag.bf[k].impr) + '</td></tr>').join('') + '</tbody></table></div></div>' : '';
  const log = airLog(recs), shown = log.slice(0, state.logLimit);
  const logRows = shown.map(function(r) {
    const saiu = r.live ? '<span class="pill ok dot">Em curso</span>' : (r.lost ? fmtHM(r.out) + ' <span class="pill bad">Sem sinal</span>' : fmtHM(r.out));
    return '<tr><td>' + esc(dFull.format(r.d)) + '</td><td>' + esc(r.s.venue) + '<div class="muted">' + esc(r.s.city) + '</div></td><td>' + esc(r.s.spot) + '<div class="muted mono">' + r.s.id + '</div></td><td title="' + esc(r.c.name) + '"><b>' + esc(r.c.name) + '</b></td><td' + (r.f ? ' title="' + esc(fname(r.f)) + '"' : '') + '>' + (r.f ? esc(fname(r.f)) : '<span class="muted">—</span>') + '</td><td class="num">' + fmtHM(r.a) + '</td><td class="num">' + saiu + '</td><td class="num">' + fmt.format(r.plays) + '</td></tr>';
  }).join('');
  const logCard = '<div class="card" data-nolim="1"><div class="card-h"><h2>Registo de emissão</h2><span class="hint">' + fmt.format(log.length) + ' registos · um por campanha, vídeo, ecrã e dia</span></div><div class="scroll-x" style="margin-top:8px"><table class="tbl tbl-log" style="min-width:900px"><thead><tr><th>Data</th><th>Local</th><th>Ecrã</th><th>Campanha</th><th>Vídeo</th><th class="num">Entrou</th><th class="num">Saiu</th><th class="num">Passagens</th></tr></thead><tbody>' + logRows + '</tbody></table></div>'
    + (log.length > shown.length ? '<div class="more"><button class="btn" data-a="log-more">Ver tudo</button></div>' : (log.length > 10 ? '<div class="more"><button class="btn" data-a="log-less">Mostrar só 10</button></div>' : '')) + '</div>';
  const mailCard = (state.user && state.user.admin) ? mailSection() : '';
  return tools + kpis + confLine + '<div class="stack">' + chart + '<div class="cols">' + table + rec + '</div>' + fileCard + logCard + mailCard + '</div>';
}
function mailStatusLine(c) {
  if (!c || !c.sales || !(state.user && state.user.admin)) return '';
  const av = emailLog.find(x=>x.camp === c.id && x.kind === 'aviso'), n = dayDiff(c.end, today);
  const avLine = av ? '<br>Aviso de fim de campanha: ' + mailPill(mailStatus(av)) + ' · ' + esc(av.to) + ' · ' + esc(mailWhen(av.events[0].t)) + ' <button type="button" class="linklike" data-a="mail-detail" data-id="' + av.id + '">Ver comprovativo</button>'
    : (c.end >= today ? '<br>Aviso de fim de campanha: será enviado a ' + esc(c.sales) + ' ' + (n <= END_WARN ? 'em breve' : 'uma semana antes do fim (' + esc(dFull.format(addDays(c.end, -END_WARN))) + ')') + '.' : '');
  const e = emailLog.find(x=>x.camp === c.id && x.kind !== 'aviso');
  if (c.noEnd) return '<p class="hint hint-x" id="c-mail-st" style="margin:-4px 0 14px">Campanha sem data de fim: o relatório final e o aviso de fim só são enviados quando definir o fim.</p>';
  if (!e) return '<p class="hint hint-x" id="c-mail-st" style="margin:-4px 0 14px">Relatório final: será enviado a ' + esc(c.sales) + ' na manhã a seguir ao fim da campanha (' + esc(dFull.format(addDays(c.end, 1))) + ').' + avLine + '</p>';
  return '<p class="hint" id="c-mail-st" style="margin:-4px 0 14px">Último envio do relatório final: ' + mailPill(mailStatus(e)) + ' · ' + esc(e.to) + ' · ' + esc(mailWhen(e.events[0].t)) + ' <button type="button" class="linklike" data-a="mail-detail" data-id="' + e.id + '">Ver comprovativo</button>' + avLine + '</p>';
}
function mailSection() {
  const F = state.mailF, total = emailLog.length;
  const list = emailLog.filter(function(e) {
    if (F.camp !== 'all' && e.camp !== F.camp) return false;
    if (F.st !== 'all' && mailStatus(e) !== F.st) return false;
    const dd = iso(new Date(e.events[0].t));
    if (F.from && dd < F.from) return false;
    if (F.to && dd > F.to) return false;
    return true;
  });
  const logCamps = []; emailLog.forEach(function(e) {if (!logCamps.some(c=>c.id === e.camp))logCamps.push({id:e.camp, name:e.campName});});
  const filt = total ? '<div class="ai-box" style="margin:10px 0 0;flex-wrap:wrap;gap:8px"><span class="muted">Campanha</span><button class="btn" id="mail-f-camp" data-a="pick-mailc" aria-haspopup="dialog">' + ic('calendar') + '<span class="ell" style="max-width:180px">' + esc(F.camp === 'all' ? 'Todas' : ((logCamps.find(c=>c.id === F.camp) || {}).name || 'Todas')) + '</span></button>'
    + '<label class="muted" for="mail-f-st">Estado</label><select id="mail-f-st" style="width:auto;border-radius:999px"><option value="all">Todos</option>' + ['Agendado', 'Enviado', 'Falhou'].map(x=>'<option' + (F.st === x ? ' selected' : '') + ' value="' + x + '">' + x + '</option>').join('') + '</select>'
    + '<label class="muted" for="mail-f-from">De</label><input id="mail-f-from" type="date" value="' + F.from + '" style="width:auto;border-radius:999px"><label class="muted" for="mail-f-to">Até</label><input id="mail-f-to" type="date" value="' + F.to + '" style="width:auto;border-radius:999px">'
    + ((F.camp !== 'all' || F.st !== 'all' || F.from || F.to) ? '<button class="btn sm ghost" data-a="mail-f-clear">Limpar filtros</button>' : '') + '</div>' : '';
  const rows = list.map(function(e) {
    const first = e.events[0];
    return '<tr><td>' + esc(mailWhen(first.t)) + '</td><td>' + esc(e.campName) + '<div class="muted">' + (e.kind === 'aviso' ? 'Aviso de fim de campanha' : 'Relatório final') + '</div></td><td>' + esc(e.to) + '</td><td>' + mailPill(mailStatus(e)) + '</td><td><button class="btn sm" data-a="mail-detail" data-id="' + e.id + '">Comprovativo</button></td></tr>';
  }).join('');
  return '<div class="card"><div class="card-h"><h2>' + ic('mail') + 'Envios ao comercial</h2><span class="hint">' + (list.length < total ? list.length + ' de ' + total + ' envios' : total + (total === 1 ? ' envio' : ' envios')) + ' · só o administrador vê</span></div>' + filt
    + (list.length ? '<div class="scroll-x" style="margin-top:8px"><table class="tbl"><thead><tr><th>Data e hora do envio</th><th>Campanha</th><th>Comercial</th><th>Estado</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>' : (total ? '<div class="empty">Nenhum envio corresponde aos filtros.</div>' : '<div class="empty">Ainda não há envios. Uma semana antes do fim de uma campanha com e-mail do comercial é enviado um aviso e, a seguir ao fim, o relatório final. Fica tudo aqui registado.</div>'))
    + (state.smtpReady ? '' : '<p class="hint" style="margin-top:10px">O envio de e-mail ainda não está configurado no servidor, por isso nada é enviado ao comercial. Preencha o bloco «smtp» do ficheiro enif-config.json e reinicie.</p>')
    + '</div>';
}
function mailModal(id) {
  const e = emailLog.find(x=>x.id === id); if (!e) return;
  const st = mailStatus(e), bad = st === 'Falhou';
  const tl = e.events.map(ev=>'<tr><td>' + esc(mailWhen(ev.t)) + '<div class="muted mono">' + mailUtc(ev.t) + '</div></td><td>' + mailPill(ev.st) + '</td><td>' + esc(ev.txt) + '</td></tr>').join('');
  modal('<div class="modal-h"><div><h2>Comprovativo de envio' + (e.kind === 'aviso' ? ' · aviso de fim' : '') + '</h2><p class="muted">' + esc(e.subject) + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<dl class="facts"><div><dt>Para</dt><dd>' + esc(e.to) + '</dd></div><div><dt>Estado</dt><dd>' + mailPill(st) + '</dd></div><div><dt>Enviado em</dt><dd>' + esc(mailWhen(e.events[0].t)) + ' (hora de Lisboa)</dd></div><div><dt>Anexo</dt><dd>' + (e.file ? esc(e.file) + ' · ' + e.kb + ' KB' : 'Sem anexo (aviso)') + '</dd></div><div><dt>Identificador (Message-ID)</dt><dd class="mono" style="word-break:break-all">' + esc(e.msgId) + '</dd></div>' + (e.sha ? '<div><dt>Soma de verificação do PDF (SHA-256)</dt><dd class="mono" style="word-break:break-all">' + e.sha + '</dd></div>' : '') + '</dl>' + (e.body ? '<span class="lab">Mensagem enviada</span><pre class="mono" style="white-space:pre-wrap;margin:6px 0 14px;font:inherit;font-size:13px">' + esc(e.body) + '</pre>' : '')
    + '<span class="lab">Histórico (data e hora de cada passo)</span><div class="scroll-x" style="margin-top:6px"><table class="tbl"><thead><tr><th>Data e hora</th><th>Estado</th><th>Resposta do servidor</th></tr></thead><tbody>' + tl + '</tbody></table></div>'
    + '<p class="hint" style="margin-top:10px">«Enviado» significa que o servidor de e-mail aceitou a mensagem, e a resposta dele está registada acima. Não prova que a pessoa a abriu nem que chegou à caixa de correio. Este registo não pode ser alterado nem apagado.</p></div>'
    + '<div class="modal-f">' + (bad ? '<button type="button" class="btn" data-a="mail-retry" data-id="' + e.id + '">Tentar de novo</button>' : '') + '<button type="button" class="btn" data-a="mail-csv" data-id="' + e.id + '">' + ic('download') + 'Descarregar comprovativo</button>' + (e.file ? '<button type="button" class="btn" data-a="mail-pdf" data-id="' + e.id + '">' + ic('download') + 'PDF enviado</button>' : '') + '<button type="button" class="btn primary" data-a="close">Fechar</button></div>');
}
function dlBlob(name, blob) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(function() {URL.revokeObjectURL(a.href); a.remove();}, 4000);
}
async function dlApi(path, name) {
  const r = await fetch(path, {headers:{Authorization:'Bearer ' + (TOKEN || '')}});
  if (!r.ok) {let m = 'Não foi possível descarregar.'; try {m = (await r.json()).error || m;} catch (e) {/* sem ação */} throw new Error(m);}
  dlBlob(name, await r.blob());
}
function mailCsv(id) {
  const e = emailLog.find(x=>x.id === id); if (!e) return;
  const q = v=>'"' + String(isNil(v) ? '' : v).replace(/"/g, '""') + '"';
  const rows = [['Campanha', 'Para', 'Assunto', 'Message-ID', 'Anexo', 'SHA-256', 'Estado', 'Data e hora (Lisboa)', 'Data e hora (UTC)', 'Resposta do servidor']].concat(e.events.map(ev=>[e.campName, e.to, e.subject, e.msgId, e.file, e.sha, ev.st, mailWhen(ev.t), mailUtc(ev.t), ev.txt]));
  const csv = '\ufeff' + rows.map(r=>r.map(q).join(';')).join('\r\n');
  dlBlob('comprovativo-envio-' + mailSlug(e.campName) + '.csv', new Blob([csv], {type:'text/csv;charset=utf-8'})); toast('Comprovativo guardado.');
}
let lpCb = null;
function listPicker(o) {
  lpCb = o.onPick;
  const by = {}, order = [];
  o.items.forEach(function(it) {const g = it.g || ''; if (!by[g]) {by[g] = []; order.push(g);} by[g].push(it);});
  const row = function(id, nome, extra, hay) {
    const on = o.current === id;
    return '<button type="button" class="cprow" data-a="lp-set" data-id="' + esc(id) + '" data-s="' + esc(String(hay || nome).toLowerCase()) + '"' + (on ? ' aria-current="true"' : '') + '><span class="cp-n">' + esc(nome) + '</span><span class="mono muted cp-d">' + (on ? ic('check') : esc(extra || '')) + '</span></button>';
  };
  const groups = order.map(function(g) {
    return '<div class="vgroup">' + (g ? '<div class="vhead"><b>' + esc(g) + '</b><span class="muted">' + by[g].length + '</span></div>' : '') + by[g].map(it=>row(it.id, it.name, it.extra, it.s)).join('') + '</div>';
  }).join('');
  modal('<div class="modal-h"><div><h2>' + esc(o.title) + '</h2><p class="muted">' + o.items.length + ' ' + esc(o.noun) + '</p></div><button type="button" class="btn ghost" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b"><div class="field"><input id="cp-q" type="search" placeholder="' + esc(o.ph) + '" aria-label="Procurar"></div><div class="picker"><div class="vgroup">' + row(o.all.id, o.all.name, '', o.all.name) + '</div>' + groups + '</div></div>');
}
function repCampPicker() {
  const dm = function(x) {const t = iso(x); return t.slice(8) + '/' + t.slice(5, 7) + '/' + t.slice(2, 4);};
  const G = [['Ativa', 'A decorrer'], ['Agendada', 'Agendadas'], ['Pausada', 'Pausadas'], ['Terminada', 'Terminadas']];
  const row = function(id, nome, cli, datas) {
    const on = state.repCamp === id;
    return '<button type="button" class="cprow" data-a="rep-camp-set" data-id="' + id + '"' + (on ? ' aria-current="true"' : '') + '><span class="cp-n">' + esc(nome) + '</span>' + (cli ? '<span class="muted cp-c">' + esc(cli) + '</span>' : '') + '<span class="mono muted cp-d">' + (on ? ic('check') : esc(datas)) + '</span></button>';
  };
  const sc = state.repScreens;
  const pool = sc ? campaigns.filter(c=>screensOf(c).some(x=>sc.has(x.id))) : campaigns;
  const groups = G.map(function(g) {
    const L = pool.filter(c=>statusOf(c) === g[0]);
    if (!L.length) return '';
    L.sort(g[0] === 'Terminada' ? (x, y)=>iso(y.end).localeCompare(iso(x.end)) : (g[0] === 'Agendada' ? (x, y)=>iso(x.start).localeCompare(iso(y.start)) : (x, y)=>x.name.localeCompare(y.name, 'pt')));
    return '<div class="vgroup"><div class="vhead"><b>' + g[1] + '</b><span class="muted">' + L.length + '</span></div>' + L.map(c=>row(c.id, c.name, c.client || '', dm(c.start) + ' – ' + dm(c.end))).join('') + '</div>';
  }).join('');
  modal('<div class="modal-h"><div><h2>Escolher campanha</h2><p class="muted">' + (sc ? pool.length + (pool.length === 1 ? ' campanha passa' : ' campanhas passam') + ' ' + (sc.size === 1 ? 'no ecrã escolhido' : 'nos ' + sc.size + ' ecrãs escolhidos') : campaigns.length + ' campanhas') + '</p></div><button type="button" class="btn ghost" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b">' + (sc ? '<p class="hint" style="margin:0 0 10px">Só aparecem as campanhas dos ecrãs escolhidos. Para ver todas, escolha «Todos os ecrãs».</p>' : '') + '<div class="field"><input id="cp-q" type="search" placeholder="Procurar por campanha ou cliente" aria-label="Procurar campanhas"></div><div class="picker"><div class="vgroup">' + row('all', 'Todas as campanhas', '', '') + '</div>' + groups + '</div></div>');
}
function screensModal() {
  const scope = repScope(), chosen = state.repScreens;
  const c = state.repCamp === 'all' ? null : campById(state.repCamp);
  const by = {};
  scope.forEach(function(s) {(by[s.venue] = by[s.venue] || []).push(s);});
  const on = s=>!chosen || chosen.has(s.id);
  const groups = Object.keys(by).map(function(v) {
    const list = by[v];
    return '<div class="vgroup" data-venue="' + esc(v) + '"><label class="vhead"><input type="checkbox" data-a-change="vtoggle"' + (list.every(on) ? ' checked' : '') + '><b>' + esc(v) + '</b><span class="muted">' + list.length + (list.length === 1 ? ' ecrã' : ' ecrãs') + '</span></label>'
      + list.map(s=>'<label class="srow"><input type="checkbox" name="scr" value="' + s.id + '"' + (on(s) ? ' checked' : '') + '><span>' + esc(s.spot) + '</span>' + (s.status === 'offline' ? '<span class="pill bad">Offline</span>' : '') + '<span class="mono muted">' + s.id + '</span></label>').join('') + '</div>';
  }).join('');
  modal('<form data-form="repscreens" novalidate><div class="modal-h"><div><h2>' + (c ? 'Ecrãs onde passou' : 'Escolher ecrãs') + '</h2><p class="muted">' + (c ? esc(c.name) + ' · ' + scope.length + ' ecrãs' : scope.length + ' ecrãs na rede') + '</p></div><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div>'
    + '<div class="modal-b"><div class="field"><input id="rs-q" type="search" placeholder="Procurar por local ou código" aria-label="Procurar ecrãs"></div><div class="picker">' + groups + '</div><p class="err" id="form-err" role="alert" style="margin-top:8px"></p></div>'
    + '<div class="modal-f"><button type="button" class="btn ghost" data-a="rs-none">Limpar</button><button type="button" class="btn ghost" data-a="rs-all">Selecionar todos</button><span style="flex:1"></span><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">Aplicar</button></div></form>');
}

/* ---------- exportar PDF ---------- */
const PDF_MAX = 2500;
/* logótipo original da Enif (amarelo), recortado, para o cabeçalho do PDF */
const LOGO_PNG = 'data:image/png;base64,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';
const LOGO_RATIO = 1;
/* Montserrat (tipografia da Enif, licença OFL) — subconjunto latino, só para o PDF */
const MONT = {Thin:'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AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//H/7AAAAAAAAAAA/9MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAFAAAAAAAAP+mAAAAMgAeAAD/9gAjAAAAAAAeAAAACgAUAAoAFAAKAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAr/9gAA//v/7AAAAAAAAAAAAAAAAAAA/93/9gAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//EAAAAAAB4AAAAA/+IAAAAjAB4AAAAKAB4AAAAAAAoAAAAAAAAACgAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+6/+wAAP+6/7oAAP/Y/7r/4gAeAAAAAAAeAAD/uv/iAAAAAP+6/+wAHv+6AAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAA//YAHgAAABT/7AAAABT/2AB4AAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP9vAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/8QAAABQAAAAAABQAZAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAD/9gAAAAAAAAAAAAD/9v+SAAAAAAAAAAAAAAAFAAAAAP/2AAAAAP/s//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b/9gAA//EAAAAAAAAAAAAAAAAAAAAA//H/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//sAAAAK//YAAP/s//H/+AAAAAAAAP/7AAAAAP/sAAAAAAAAAAAAAP/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAP/sAAD/9v/iADwAAAAAAAAAAAAAAAD/2AAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAD/9gAAAAD/9gAAAAAAAAAAAAAAAAAA//YAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+L/8QAA/+z/4gAA/9P/2P/sAAAAAP/2AAD/5//Y/+wAAAAA/9j/9gAK/+cAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+wAAAAr/7AAA/+L/5//4AAAACgAA/+cAAAAA/+L/9gAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAUAAAAAAAA/6YAAAAyAB7/9v/2ACMAAAAAAB4AAAAKABQACgAUAAoAAAAK/+z/4v/2AAAAFAAAAB7/bwAKAAAAAAAKAAAAAAAKAAAAFAAe/6YAHv/2ABQAAAAeAAUAAP/xACgAHgAoAAAAAAAoAAAAMgAFABT/9gAAAAAAAAAUAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/84AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4v/OAAD/7P/O/90AAP/s/9j/yQAAAAD/vwBG//b/7AAAAAAAAAAA/7UAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+IAAAAAAAAAAAAA/+L/9gAUAB4AAAAKACgAAP/xAAAAAAAAAAAACgAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAKAAD/+//2AAD/9v/2//gAAAAAAAAAAAAAAAD/7P/xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACABcAAQAoAAAAKgBEACgARgBOAEMAUABUAEwAVgB2AFEAeAB4AHIAfgB+AHMAgACBAHQAjwCTAHYAlQCVAHsAlwCaAHwAnACfAIAAowCkAIQApgCmAIYAqACtAIcAsACyAI0AtAC0AJAAtgC3AJEAuwC/AJMAwQDCAJgAxADEAJoAyADJAJsAzADNAJ0AAQABAM0ACAAIAAgACAAIAAgACAAHAA0AFAAUAAMAAwAHAAcABwAHAAcAJgARAAEAAQABAAEAAQABAAYAHgAZAAEAAQABAAMAAwADAAMAAwADAAMAIAAAAAMAHAAYABoABgAGAAYABgAGAAwADAASABsAGwAQAAIAAgACAAIAAgACAAIABQAEABYAFgAJAAAABQAFAAUABQAFACUAAAACAAkAAAAJAAkACQAJAAAAAAAfAAkAAgACAAIABAAEAAQABAAEAAQABAAEAAQAAAAXABUABAAOAAAAAAAAAAAAAAAKAAoADwAKAAoACgALADcANwAAADYAAAAAAAAAAAAAADsAAAAxADYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAiACIAKgAqACIAAAAyAAAAOQATABMAKQAAACwALQATABMAAAAAAAAANQAuAAAALgAAACsAOgArADoAMwATAAAAAAAoACgAHQAAACMAAAAdAB0AAAAAAAAALwAkADAAJwA0AAAAEwATAAAAEwAAAAAAAAATABMAAAAAACEAOAABAAEAzQAIAAgACAAIAAgACAAIAAgAAQADAAMAAQABAAEAAQABAAEAAQABAAMAAQABAAEAAQABAAEAHAABAAEAAQABAAEAAwADAAMAAwADAAMAAwABAAEAAwABABUACwAHAAcABwAHAAcADgAOAA0AFgAWABMACQAJAAkACQAJAAkACQAJAAQAAgACAAIAAgACAAIAAgACAAIAHQACAAQABAAAAAQABAAEAAQADwAAAAQABAAFAAUABQACAAIAAgACAAIAAgACAAUABAACAAUAEAAEABEABgAGAAYABgAGAAoACgAXABgAGAAYABQAKgAqAAAAIgA2AD4APQA0ADMAIgA8ACYANQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABsAGwAfAB8AGwAyACcAOgAsAAwADAAvAAAAIQAjAAwADAAAAD8AOAA5AAAAJAAwACQAIAAtACAALQAMACgAAAAAAB4AHgASAC4ANwA7ABIAEgAxAAAAAAAaABkAJQAZAAAAQAAMAAwAAAAMAAAAAAAAAAwADAAMAAAAKQArAAIIMAAEAAAIVAiyABAAQQAAAAAAAAAAAAAAAAAAAAD/4v/2AAD/5wAA/+L/9v/2AAAABQAA/+wAAAAA/+L/9gAAAAAAAP/n/9gAAAAAAAAAAP/iAAD/2AAAAAAAAAAAAAAAAAAAAAD/5wAAAAAAAAAAAAAAAP/2AAAAAP/sAAAAAAAA/+IAAAAA/+z/5//iAAAAAAAAAAAAAAAAAAAAAAAAABQACv/2/+IAAAAA/+wAAAAAAAoAAAAUAAAAAP/YAAAAAAAAAAAAAAAoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/nAAD/4gAAAAAAAAAAAAAAAAAAAAD/8QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/8QAKAAAAAAAAAAD/pgAAACgAKAAA/+wAHgAAAAAAFAAAAAAAAAAUABQACgAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAAAAK//YAAAAAAAAAAAAAAAAACgAA//YACgAAAAoAAAAUAAAAAAAAAAAAAAAAAAAAAP/2AAAAAP/2AAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAKAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAGQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//v/9gAA//b/+wAAAAAAAAAAAAAAAAAA//b/+wAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoACgAAAAAAAAAAAAAAHv/2/84AAP/7/84AAAAAAAAAAP/2AAD/9v+r//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAEYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAAAAAAAAAD/2AAAAAoAAAAA//H/9gAAAAAAAAAA//YAAAAA//YAAP/xAAAAAAAA/+cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAAAKAAoACgAAAAAACgAKAAAAAAAAAAAACgAKAAoAAAAAAAoAAAAAAAoAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/O/+wAAP/i/+IAAP+6/9j/9gAAAAD/+wAF/+z/4v/sAAD/9v/d//YABf/iAAAAAAAAAAD/4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAA//v/+wAA//b/9v/7AAAAAAAAAAAAAAAA//b/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAAD/+wAAAAAAAAAF//YAAAAA//YAAAAAAAAAAAAA//YAAP/x//YAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHv/i/+IAAAAA/+L/9gA8//b/9gAAAAAAMv/2AGQACv/sAAAAFAAoABT/9gAoABQAAAAAAAAAWgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAQACkARQB6AHsAfAB9AH8AlACWAKEAogCnALMAtQC4AMAAAgAPAEUARQAEAHoAegANAHsAewAMAHwAfAAHAH0AfQAGAH8AfwALAJQAlAAFAJYAlgAJAKEAoQAOAKIAogAIAKcApwACALMAswABALUAtQAKALgAuAADAMAAwAAPAAEAAQDNAAgACAAIAAgACAAIAAgACAABAAMAAwABAAEAAQABAAEAAQABAAEAAwABAAEAAQABAAEAAQAcAAEAAQABAAEAAQADAAMAAwADAAMAAwADAAEAAQADAAEAFQALAAcABwAHAAcABwAOAA4ADQAWABYAEwAJAAkACQAJAAkACQAJAAkABAACAAIAAgACAAIAAgACAAIAAgAdAAIABAAEAAAABAAEAAQABAAPAAAABAAEAAUABQAFAAIAAgACAAIAAgACAAIABQAEAAIABQAQAAQAEQAGAAYABgAGAAYACgAKABcAGAAYABgAFAAqACoAAAAiADYAPgA9ADQAMwAiADwAJgA1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGwAbAB8AHwAbADIAJwA6ACwADAAMAC8AAAAhACMADAAMAAAAPwA4ADkAAAAkADAAJAAgAC0AIAAtAAwAKAAAAAAAHgAeABIALgA3ADsAEgASADEAAAAAABoAGQAlABkAAABAAAwADAAAAAwAAAAAAAAADAAMAAwAAAApACsAAQAAAAoALAAuAANERkxUABRjeXJsAB5sYXRuAB4ABAAAAAD//wAAAAAAAAAAAAA=', Light:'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/5sAAAAA//oAAAAAAAYAAAAA//cAAP/3/+3/+QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9v/2AAD/8gAAAAAAAAAAAAAAAAAAAAD/8f/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+wAAAAf/9gAA/+v/8P/4AAAAAAAA//0AAAAA/+v//gAAAAAAAAAA//0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAAAA/+wAAP/2/+IAPwAAAAIAAAAAAAAAAP/YAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAARAAAAAP/1AAD//f/1AAAAAAAAAAAAAAAAAAD/8wAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4v/yAAD/7P/jAAD/0//Y/+wAAAAA//YAAP/n/9j/7AAAAAD/2P/2AAr/5wAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAiAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9kAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAAAAAAA/+j/2AAAAAAAAAAA/+IAAP/YAAAAAAAAAAAAAAAAAAAAAP/nAAAAAAAAAAAAAAAA//YAAAAA/+wAAAAAAAD/4gAAAAD/7P/n/+IAAAAAAAAAAAAAAAAAAAAAAAAAEQAK//X/4wAAAAD/7AAAAAAACgAAABEAAAAA/9gAAAAAAAAAAAAAACUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/iAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+sAAP/mAAAAAAAAAAAAAAAAAAAAAP/zAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/wAAoAAAAAAAAAAP+lAAAAJwAoAAD/7AAdAAAAAAAUAAAAAAAAABQAFAAKAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/tAAAAAAAAAAAAAAAAAAn/9gAAAAAAAAAAAAAAAAAKAAD/9wAKAAAACgAAABQAAAAAAAAAAAAAAAAAAAAA//cAAAAA//cAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAoAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+v/2AAD/9f/6AAAAAAAAAAAAAAAAAAD/9//6AAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACwAKAAAAAAAAAAAAAAAd//P/zQAA//r/zQAAAAAAAAAA//cAAP/3/6r/9QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+8AAAAAAAAATQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAP/XAAAACgAAAAD/8P/1AAAAAAAAAAD/9gAAAAD/9QAA//YAAAAAAAD/5gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACQAAAAkACQAJAAAAAAAJAAkAAAAAAAAAAAAJAAkACQAAAAAACQAAAAAACQAAAAAAAAAAAAkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/87/7QAA/+T/4wAA/7z/2f/5AAAAAP/9AAX/7P/i/+8AAP/3/+D/9wAG/+YAAAAAAAAAAP/jAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAD/+v/6AAD/9v/2//sAAAAAAAAAAAAAAAD/9v/1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAAAAP/9AAAAAAAAAAP/9wAAAAD/9QAAAAAAAAAAAAD/9wAA//D/9wAAAAAAAAAAAAsAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAe/+P/4gAAAAD/4//2ADv/9v/1AAAAAAAx//YAZwAK/+wAAAAUACIAFP/3ACcAFAAAAAAAAABXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABABEAKQBFAHoAewB8AH0AfgB/AJQAlgChAKIApwCzALUAuADAAAIAEAApACkAAQBFAEUABQB6AHoADgB7AHsADQB8AHwACAB9AH0ABwB/AH8ADACUAJQABgCWAJYACgChAKEADwCiAKIACQCnAKcAAwCzALMAAgC1ALUACwC4ALgABADAAMAAEAABAAEAzQAIAAgACAAIAAgACAAIAAgAAQADAAMAAQABAAEAAQABAAEAAQABAAMAAQABAAEAAQABAAEAHAABAAEAAQABAAEAAwADAAMAAwADAAMAAwABAAEAAwABABUACwAHAAcABwAHAAcADgAOAA0AFgAWABMACQAJAAkACQAJAAkACQAJAAQAAgACAAIAAgACAAIAAgACAAIAHQACAAQABAAAAAQABAAEAAQADwAAAAQABAAFAAUABQACAAIAAgACAAIAAgACAAUABAACAAUAEAAEABEABgAGAAYABgAGAAoACgAXABgAGAAYABQAKgAqAAAAIgA2AD4APQA0ADMAIgA8ACYANQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABsAGwAfAB8AGwAyACcAOgAsAAwADAAvAAAAIQAjAAwADAAAAD8AOAA5AAAAJAAwACQAIAAtACAALQAMACgAAAAAAB4AHgASAC4ANwA7ABIAEgAxAAAAAAAaABkAJQAZAAAAQAAMAAwAAAAMAAAAAAAAAAwADAAMAAAAKQArAAAAAQAAAAoALAAuAANERkxUABRjeXJsAB5sYXRuAB4ABAAAAAD//wAAAAAAAAAAAAA=', Regular:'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vF5WPFASEFhHWWI9P0VEPz1APz9AAAABADT/+gKjAsIAHwAABSIuAjU0PgIzMhYXByYmIyIGBhUUFhYzMjY3FwYGAaJPhWM3N2OGT02FLi8raDxUhk5OhlQ8aCsvLoYGNWCCTU2CYDUzMy8sJ0yDU1ODTCgsLzM0//8ANP8kAqMCwgImAAoAAAAGANZwAAACAHIAAAMGArwACgAVAAAzESEyFhYVFAYGIyczMjY2NTQmJiMjcgEdcKleXqlw089diUxMiV3PArxZnmdnnllASYFUVIFJAP//AA0AAAMLArwAJgAMBQAABgDZowEAAQByAAACYQK8AAsAADMRIRUhFSEVIREhFXIB4P5qAWr+lgGlArxA+T/+/EAA//8AcgAAAmEDcQImAA4AAAAHANEANgCW//8AcgAAAmEDcQImAA4AAAAHANIANgCW//8AcgAAAmEDYgImAA4AAAAHAM8ANgCW//8AcgAAAmEDcQImAA4AAAAHANAANgCWAAEAcgAAAlICvAAJAAAzESEVIREhFSERcgHg/moBav6WArxA/u1A/tcAAAEANP/6AqoCwgAhAAAFIi4CNTQ+AjMyFhcHJiYjIgYGFRQWFjMyNjc1MxEGBgGlUIdjNzdkh1BPhi8uLGo9V4dOTodWMl0oRzKGBjVggk1NgmA1MzIvLCZLhFNTg0wZHuv+9S0sAAEAcgAAArsCvAALAAAhESERIxEzESERMxECcv5KSkoBtkkBQ/69Arz+yAE4/UQAAAEAcgAAALwCvAADAAAzETMRckoCvP1E//8AVgAAAT4DcQImABYAAAAHANH/awCW////8gAAATwDcQImABYAAAAHANL/awCW//8AEwAAARsDYgImABYAAAAHAM//awCW////8AAAANgDcQImABYAAAAHAND/awCWAAH//P/6AYkCvAAOAAAXIiYnNxYzMjURITUhERS9O2cfKztcgv8AAUkGNDAyVpoBqED+G90AAAEAcgAAAsECvAALAAAzETMRATMBASMBBxVySgGbVf7RAURY/uKPArz+WQGn/sP+gQFKk7cAAAEAcgAAAkQCvAAFAAAzETMRIRVySgGIArz9hEAAAAEAcgAAA0kCvAAMAAAzETMBATMRIxEBIwERcj0BMAEtPUf+7SP+7QK8/fkCB/1EAi/+KgHS/dUAAQByAAACuwK8AAkAADMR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AAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+8AAAAUAAAAAAAA/6QAAAAsAB4AAP/2ACIAAAAAAB4AAAAKABIACgAUAAoAAAAAAAAAAP/1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAACP/2AAD/+v/qAAAAAAAFAAAAAAAAAAD/3P/2AAAAAAAAAAAAJgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/8wAAAAAAHgAAAAD/4P/8ACIAHAAAAAQAFwAAAAAADwAAAAAAAAAKAA8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/7z/7AAF/7z/vAAA/9j/vP/iAB4AAAAAAB4AAP+8/+QAAAAA/7z/7AAe/8EAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAD/9gAeAAAAFP/sAAAAFP/YAHgAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/3QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/1AAAAFAAAAAAAFgBkAAAAAAAAAAAAAAAAABkAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//cAAP/4AAAAAP/7AAAAAP/4/6EAAAAA//YAAAAAAAYAAAAA//gAAP/x/+7//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9v/2AAD/8gAAAAAAAAAAAAAAAAAAAAD/8f/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+wAAAAT/9gAA/+v/8P/4AAAAAAAA//4AAAAA/+v//AAAAAAAAAAA//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAAAA/+wAAP/2/+IAQQAAAAQAAAAAAAAAAP/YAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAP/0AAD/+//0AAAAAAAAAAAAAAAAAAD/8QAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4v/yAAD/7P/kAAD/0//Y/+wAAAAA//YAAP/n/9j/7AAAAAD/2P/2AAr/5wAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9oAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/5AAAACP/sAAD/4P/n//gAAAAKAAD/6wAAAAD/4P/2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', Medium:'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AB4AAP/2ACEAAAAAAB4AAAAKABEACgAUAAoAAAAAAAAAAP/0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAB//2AAD/+f/pAAAAAAAIAAAAAAAAAAD/2//2AAAAAAAAAAAAJQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9AAAAAAAHgAAAAD/3//6ACEAGwAAAAIAEwAAAAAAEgAAAAAAAAAKAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/73/7AAI/73/vQAA/9j/vf/iAB4AAAAAAB4AAP+9/+UAAAAA/73/7AAe/8UAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAD/9gAeAAAAFP/sAAAAFP/YAHgAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/3cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/3AAAAFAAAAAAAFwBkAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//gAAP/5AAAAAP/4AAAAAP/5/6gAAAAA//IAAAAAAAcAAAAA//kAAP/q/+///gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9v/2AAD/8wAAAAAAAAAAAAAAAAAAAAD/8f/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+wAAAAL/9gAA/+r/7//4AAAAAAAA//8AAAAA/+r/+gAAAAAAAAAA//8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAAAA/+wAAP/2/+IARAAAAAYAAAAAAAAAAP/YAAAAAAAAAAAAAAAKAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAP/zAAD/+P/zAAAAAAAAAAAAAAAAAAD/7gAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4v/zAAD/7P/lAAD/0//Y/+wAAAAA//YAAP/n/9j/7AAAAAD/2P/2AAr/5wAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAaAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/4AAAAB//sAAD/3//n//gAAAAKAAD/7QAAAAD/3//2AAAAAAAAAAD/6QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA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AAwAAAAA/9gAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/iAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//AAAP/tAAAAAAAAAAAAAAAAAAAAAP/3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/vAAoAAAAAAAAAAP+jAAAAJQAoAAD/7AAbAAAAAAAUAAAAAAAAABQAFAAKAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/uAAAAAAAAAAAAAAAAAAf/9gAAAAAAAAAAAAAAAAAKAAD/+QAKAAAACgAAABQAAAAAAAAAAAAAAAAAAAAA//kAAAAA//kAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAoAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAXAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+P/2AAD/9P/5AAAAAAAAAAAAAAAAAAD/+P/4AAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADQAKAAAAAAAAAAAAAAAc/+7/zAAA//j/ywAAAAAAAAAA//kAAP/5/6n/8wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//QAAAAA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', SemiBold:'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AAAAAP/0/9MAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b/7AAAAAD/9v/4ACEACv/f/+AAAAAA/9sACgAA//sAAAAPAAAACv/bAAAAAAAAAAAAAAA3AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/3QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7P/xABQAAAAAAAAAAAAAAAD/8gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//gAAAAAAAAAAAAA/+3/9gAKAAD/9gAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAA//j/9gAAAAMAAAAUACj/4gAKAD8ALQAAAAoAAP//AAAALQAP//EAQP/xAC0AAAAjAAEACv/nABsALQAoAAAAIwAZAAAAKAAUAA//7AAAAAAAAP/x//gAAP/2//EAAP/i/+8ABQAFAAD/8QAA//H/9gAA//gAAP/xAAAAAP/vAAAAAP/x//b/8QAAACgAAAAP/9j/8wAKAAoAAP/x//b/8//2ABQAAP/TABn/5wAUAAAAHgAK//H/0wAHAA8ACgAA//v//v/7AAoAAAAB/+wAAAAAAAD/7P/eAAAAAP/x////8f/7AAD/8AAA//H/+wAA/+wAAAAAAAD/8f////b/8QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//H/8QAAAAAAAAAA/9UAAAAAAAoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/yAAAAFAAAAAAAAP+hAAAAJwAeAAD/9gAhAAAAAAAeAAAACgAPAAoAFAALAAAAAAAAAAD/9AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAX/9gAA//n/5wAAAAAACgAAAAAAAAAA/9v/9gAAAAAAAAAAACMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAB4AAAAA/93/+AAhABkAAP/9AA8AAAAAABQAAAAAAAAACgAKAAAAAAAAAAAAAP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+//+wACv+//78AAP/Y/7//4gAeAAAAAAAeAAH/v//nAAAAAP+//+wAHv/JAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAA//YAHgAAABT/7AAAABT/2AB4AAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP95AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+QAAABQAAAABABkAZAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/4////+wAAAAD/9gAAAAD/+f+wAAAAAP/sAAAAAAAHAAAAAP/7AAD/4v/xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b/9gAA//MAAAAAAAAAAAAAAAAAAAAA//H/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//sAAP////YAAP/q/+//+AAAAAAAAAAAAAAAAP/q//gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAP/sAAD/9v/iAEYAAAAIAAAAAAAAAAD/2AAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAD/8QAA//b/8QAAAAAAAQAAAAAAAAAA/+wAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+L/8wAA/+z/5wAA/9P/2P/sAAAAAP/2AAD/5//Y/+wAAAAA/9j/9gAK/+cAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/dAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAX/7AAA/93/5//4AAAACgAA/+8AAAAA/93/9gAAAAAAAAAA/+cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//IAAAAUAAAAAAAA/6EAAAAnAB7/9v/2ACEAAAAAAB4AAAAKAA8ACgAUAAsAAAAF//L/3f/0AAAAFAAAAB7/eQAFAAAAAQAKAAAAAAAPAAAAFAAe/7AAHv/2ABQAAAAeAAcAAP/zAB4AGQAjAAAAAAAeAAAAHv//ABT/9gAAAAAAAAAZAAAAAAAAAAAAAAAAAAoAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/84AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/2f/JAAD/9v/O/90AFP/x/87/xAAAAAr/ugBG//v/9gAAAAAAAAAA/7AACv/nAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+rAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAYAAEAKAAAACoARAAoAEYATgBDAFAAVABMAFYAdgBRAHgAeAByAIAAgQBzAI8AkwB1AJUAlQB6AJcAmgB7AJwAnwB/AKMApACDAKYApgCFAKgAqACGAKoAqgCHAKwArQCIALAAsgCKALQAtACNALYAtwCOALsAvwCQAMEAwgCVAMQAxACXAMgAyQCYAMwAzQCaAAEAAQDNAAgACAAIAAgACAAIAAgABwANABQAFAADAAMABwAHAAcABwAHACYAEQABAAEAAQABAAEAAQAGAB4AGQABAAEAAQADAAMAAwADAAMAAwADACAAAAADABwAGAAaAAYABgAGAAYABgAMAAwAEgAbABsAEAACAAIAAgACAAIAAgACAAUABAAWABYACQAAAAUABQAFAAUABQAlAAAAAgAJAAAACQAJAAkACQAAAAAAHwAJAAIAAgACAAQABAAEAAQABAAEAAQABAAEAAAAFwAVAAQADgAAAAAAAAAAAAAACgAKAA8ACgAKAAoACwA3ADcAAAA2AAAAAAAAAAAAAAAAAAAAMQA2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIgAiACoAKgAiAAAAMgAAADkAEwATACkAAAAsAC0AEwATAAAAAAAAADUALgAAAC4AAAArAAAAKwAAADMAEwAAAAAAKAAoAB0AAAAjAAAAHQAdAAAAAAAAAC8AJAAwACcANAAAABMAEwAAABMAAAAAAAAAEwATAAAAAAAhADgAAQABAM0ACAAIAAgACAAIAAgACAAIAAEAAwADAAEAAQABAAEAAQABAAEAAQADAAEAAQABAAEAAQABABwAAQABAAEAAQABAAMAAwADAAMAAwADAAMAAQABAAMAAQAVAAsABwAHAAcABwAHAA4ADgANABYAFgATAAkACQAJAAkACQAJAAkACQAEAAIAAgACAAIAAgACAAIAAgACAB0AAgAEAAQAAAAEAAQABAAEAA8AAAAEAAQABQAFAAUAAgACAAIAAgACAAIAAgAFAAQAAgAFABAABAARAAYABgAGAAYABgAKAAoAFwAYABgAGAAUACoAKgAAACIANgA+AD0ANAAzACIAPAAmADUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAbABsAHwAfABsAMgAnADoALAAMAAwALwAAACEAIwAMAAwAAAA/ADgAOQAAACQAMAAkACAALQAgAC0ADAAoAAAAAAAeAB4AEgAuADcAOwASABIAMQAAAAAAGgAZACUAGQAAAEAADAAMAAAADAAAAAAAAAAMAAwADAAAACkAKwACCbYABAAACeIKUgATAEEAAAAA/+cAAAAAAAAAAAAA/93/9gAPABkAAAAFAB4AAP/vAAEAAAAAAAAACgAZAAAAAAAAAAAAAP//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAFAAD/8//2AAD/+//2//gAAAAAAAAAAAAAAAD/9v/xAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4v/2AAD/5wAA/+L/9v/2AAAABQAA/+4AAAAA/+L/9gAAAAAAAP/p/9gAAAAAAAAAAP/iAAD/2AAAAAAAAAAAAAAAAAAAAAD/5wAAAAAAAAAAAAAAAP/2AAAAAP/sAAAAAAAA/+IAAAAA/+z/5//iAAAAAAAAAAAAAAAAAAAAAAAAAAoACv/x/+cAAAAA/+wAAAAAAAoAAAAKAAAAAP/Y//8AAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/0AAD/8QAAAAAAAAAAAAAAAAAAAAD/+QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7wAKAAAAAAAAAAD/oQAAACMAKAAA/+wAGQAA//8AFAAAAAAAAAAUABQACgAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7gAAAAAAAAAAAAAAAAAF//YAAAAAAAAAAAAAAAAACgAA//sACgAAAAoAAAAUAAAAAAAAAAAAAAAAAAAAAP/7AAAAAP/7AAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAKAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAFwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAcAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b/9gAA//T/+QAAAAAAAAAAAAAAAAAA//j/9gAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA8ACgAAAAAAAAAAAAAAHP/s/8wAAP/2/8kAAAAAAAEAAP/7AAD/+/+p//EAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAAAAABgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b//wAAAAAAAAAA/9MAAAAKAAAAAP/s//EAAAAAAAAAAP/2AAAAAP/xAAAAAAAAAAAAAP/iAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAABQAFAAUAAAAAAAUABQAAAAAAAAAAAAUABQAFAAAAAAAFAAAAAAAFAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/zv/uAAD/6v/nAAD/wv/aAAEAAAAAAAAABf/r/+L/9gAA//v/5//7AAr/8QAAAAAAAAAA/+cAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAZAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/5//kAAP/2//b/+gAAAAAAAAAAAAAAAP/2//EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAABAAAAAP/7AAAAAP/0AAAAAAAAAAAAAP/7AAD/7//7AAAAAAAAAAAADwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB7/5//iAAAAAP/n//YAN//2//EAAAAAAC3/9gBuAAr/7AAAABQAFAAU//sAIwAUAAAAAAAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAFAApAEUAeQB6AHsAfAB9AH4AfwCUAJYAoQCiAKcAqQCrALMAtQC4AMAAAgASACkAKQACAEUARQAGAHkAeQAKAHoAegAQAHsAewAPAHwAfAAJAH0AfQAIAH4AfgABAH8AfwAOAJQAlAAHAJYAlgAMAKEAoQARAKIAogALAKcApwAEALMAswADALUAtQANALgAuAAFAMAAwAASAAEAAQDNAAgACAAIAAgACAAIAAgACAABAAMAAwABAAEAAQABAAEAAQABAAEAAwABAAEAAQABAAEAAQAcAAEAAQABAAEAAQADAAMAAwADAAMAAwADAAEAAQADAAEAFQALAAcABwAHAAcABwAOAA4ADQAWABYAEwAJAAkACQAJAAkACQAJAAkABAACAAIAAgACAAIAAgACAAIAAgAdAAIABAAEAAAABAAEAAQABAAPAAAABAAEAAUABQAFAAIAAgACAAIAAgACAAIABQAEAAIABQAQAAQAEQAGAAYABgAGAAYACgAKABcAGAAYABgAFAAqACoAAAAiADYAPgA9ADQAMwAiADwAJgA1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGwAbAB8AHwAbADIAJwA6ACwADAAMAC8AAAAhACMADAAMAAAAPwA4ADkAAAAkADAAJAAgAC0AIAAtAAwAKAAAAAAAHgAeABIALgA3ADsAEgASADEAAAAAABoAGQAlABkAAABAAAwADAAAAAwAAAAAAAAADAAMAAwAAAApACsAAAABAAAACgAsAC4AA0RGTFQAFGN5cmwAHmxhdG4AHgAEAAAAAP//AAAAAAAAAAAAAA==', Bold:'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AAAAAAAeAAAACgAOAAoAFAAOAAAAAAAAAAD/8wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAAAAT/9gAA//j/5gAAAAAADQAAAAAAAAAA/9r/9gAAAAAAAAAAACIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//cAAAAAAB4AAAAA/9z/9gAgABgAAP/4AAoAAAAAABcAAAAAAAAACgAHAAAAAAAAAAAAAP/8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/A/+wADf/A/8AAAP/Y/8D/4gAeAAAAAAAeAAT/wP/oAAAAAP/A/+wAHv/OAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAA//YAHgAAABT/7AAAABT/2AB4AAAAAAAAAAAAAAAA/+wAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP98AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+wAAABQAAAAEABoAZAAAAAAAAAAAAAAAAAAhAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/5//z//AAAAAD/8wAAAAD/+P+5AAAAAP/mAAAAAAAIAAAAAP/8AAD/2f/yAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b/9gAA//QAAAAAAAAAAAAAAAAAAAAA//H/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//sAAP/+//YAAP/p/+7/+AAAAAAAAAAAAAAAAP/p//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAKAAAAAP/sAAD/9v/iAEkAAAAKAAAAAAAAAAD/2AAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAD/8AAA//P/8AAAAAAABAAAAAAAAAAA/+kAAAAAAAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+L/9AAA/+z/6AAA/9P/2P/sAAAAAP/2AAD/5//Y/+wAAAAA/9j/9gAK/+cAAAAAAAAAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/eAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9QAAAAT/7AAA/9z/5//4AAAACgAA//EAAAAA/9z/9gAAAAAAAAAA/+YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//MAAAAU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AAoAAAAHAAAAAP/Y//wAAAAAAAAAAAAbAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/4AAD/9gAAAAAAAAAAAAAAAAAAAAD/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7gAKAAAAAAAAAAD/oAAAACIAKAAA/+wAGAAA//wAFAAAAAAAAAAUABQACgAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7wAAAAAAAAAAAAAAAAAE//YAAAAAAAAAAAAAAAAACgAA//wACgAAAAoAAAAUAAAAAAAAAAAAAAAAAAAAAP/8AAAAAP/8AAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAKAAAAAAAAAAAAAAAAAAAAFAAAAAAAAAAAAAAAFgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//X/9gAA//P/+AAAAAAAAAAAAAAAAAAA//n/9QAAAAAAAAAA//YAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABAACgAAAAAAAAAAAAAAG//p/8sAAP/1/8gAAAAAAAIAAP/8AAD//P+o//AAAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+QAAAAAAAABnAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//b//AAAAAAAAAAA/9IAAAAKAAAAAP/r//AAAAAAAAAAAP/2AAAAAP/wAAAAAAAAAAAAAP/hAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAAAABAAEAAQAAAAAAAQABAAAAAAAAAAAAAQABAAEAAAAAAAEAAAAAAAEAAAAAAAAAAAABAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/zv/vAAD/7P/oAAD/xP/bAAQAAAAAAAAABf/q/+L/+QAA//z/6v/8AAv/9gAAAAAAAAAA/+gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/4//gAAP/2//b/+QAAAAAAAAAAAAAAAP/2//AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAEAAAAAP/8AAAAAP/zAAAAAAAAAAAAAP/8AAD/7v/8AAAAAAAAAAAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB7/6P/iAAAAAP/o//YANv/2//AAAAAAACz/9gBxAAr/7AAAABQADgAU//wAIgAUAAAAAAAAAE0AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAEAFAApAEUAeQB6AHsAfAB9AH4AfwCUAJYAoQCiAKcAqQCrALMAtQC4AMAAAgASACkAKQACAEUARQAGAHkAeQAKAHoAegAQAHsAewAPAHwAfAAJAH0AfQAIAH4AfgABAH8AfwAOAJQAlAAHAJYAlgAMAKEAoQARAKIAogALAKcApwAEALMAswADALUAtQANALgAuAAFAMAAwAASAAEAAQDNAAgACAAIAAgACAAIAAgACAABAAMAAwABAAEAAQABAAEAAQABAAEAAwABAAEAAQABAAEAAQAcAAEAAQABAAEAAQADAAMAAwADAAMAAwADAAEAAQADAAEAFQALAAcABwAHAAcABwAOAA4ADQAWABYAEwAJAAkACQAJAAkACQAJAAkABAACAAIAAgACAAIAAgACAAIAAgAdAAIABAAEAAAABAAEAAQABAAPAAAABAAEAAUABQAFAAIAAgACAAIAAgACAAIABQAEAAIABQAQAAQAEQAGAAYABgAGAAYACgAKABcAGAAYABgAFAAqACoAAAAiADYAPgA9ADQAMwAiADwAJgA1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGwAbAB8AHwAbADIAJwA6ACwADAAMAC8AAAAhACMADAAMAAAAPwA4ADkAAAAkADAAJAAgAC0AIAAtAAwAKAAAAAAAHgAeABIALgA3ADsAEgASADEAAAAAABoAGQAlABkAAABAAAwADAAAAAwAAAAAAAAADAAMAAwAAAApACsAAAABAAAACgAsAC4AA0RGTFQAFGN5cmwAHmxhdG4AHgAEAAAAAP//AAAAAAAAAAAAAA==', Italic:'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AAAAFAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/UAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/uAAAAAAAAAAAAUAAA/6QALQAeAAD/9gAiAAAAHgAAAAoAEgAUAAAADAAKAAAAAAAAAAD/9QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACgAI//YAAP/6/+oAAAAFAAAAAAAA/9wAAP/2AAAAAAAAAAAAAAAmAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/8wAAAAAAAAAAAB4AAP/gACIAHAAAAAQAFwAAAA8AAAAAAAAADwAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP+8AAD/vP/sAAX/vAAA/9j/4gAeAAAAAAAeAAD/5AAAAAD/vAAe/7z/wf/sAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+wAAAAA//YAHgAU/+wAAAAU/9gAeAAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/dAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAFAAAAAAAFgBkAAAAAAAAAAAAGQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/3AAAAAAAA//gAAP/7AAD/+P+hAAAAAP/2AAAABgAAAAD/+P/xAAD/7gAA//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/2//YAAP/yAAAAAAAAAAAAAAAA//EAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/7AAT/9gAA/+v/8P/4AAAAAP/+AAD/6wAA//wAAAAAAAAAAAAA//4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAoAAP/sAAD/9v/iAEEABAAAAAAAAP/YAAAAAAAAAAAAAAAAAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADwAA//QAAP/7//QAAAAAAAAAAAAA//EAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/4gAA/+T/8gAA/+wAAP/T/+wAAAAA//YAAP/n/+wAAAAA/9gACv/Y/+f/9gAAAAAAAAAA/+wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/aAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/+QAI/+wAAP/g/+f/+AAKAAD/6wAA/+AAAP/2AAAAAAAAAAAAAP/qAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/7gAAAAAAAAAAAFAAAP+kAC0AHv/2//YAIgAAAB4AAAAKABIAFAAAAAwACgAAAAj/7v/g//UAAABQABQAAAAe/3QACAAAAAAACgAAAAAADAAUAB7/qwAe//YAFAAAAB4ABgAA//IAIwAcACYAAAAAACMAAAAoAAIAFP/2AAAAAAAWAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/84AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/98AAP/O/8wAAP/x/90ACv/T/8cAAAAF/70ARv/xAAAAAAAA/7P/+AAFAAD/6gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/rgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/5AAAAAAAAAAAAAAAAP/gABIAHAAAAAgAIwAAAAAAAAAAAAAAHP/wAAAACgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAJAAAAAAAAAAAAAAAAAAj/9//2AAD/+P/2//gAAAAAAAAAAP/xAAD/8QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//EAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACABcAAQAoAAAAKgBEACgARgBOAEMAUABUAEwAVgB2AFEAeAB4AHIAfgB+AHMAgACBAHQAjwCTAHYAlQCVAHsAlwCaAHwAnACfAIAAowCkAIQApgCmAIYAqACtAIcAsACyAI0AtAC0AJAAtgC3AJEAuwC/AJMAwQDCAJgAxADEAJoAyADJAJsAzADNAJ0AAQABAM0ACAAIAAgACAAIAAgACAAHAA0AFAAUAAIAAgAHAAcABwAHAAcAJgARAAEAAQABAAEAAQABAAUAHgAXAAEAAQABAAIAAgACAAIAAgACAAIAIQAAAAIAHAAbABgABQAFAAUABQAFAAwADAASABkAGQAQAAAAAAAAAAAAAAAAAAAABAADABUAFQAJAAAABAAEAAQABAAEACUAAAAGAAkAAAAJAAkACQAJAAAAAAAfAAkABgAGAAYAAwADAAMAAwADAAMAAwADAAMAAAAWABoAAwAOAAAAAAAAAAAAAAAKAAoADwAKAAoACgALADcANwAAADYAAAAAAAAAAAAAADsAAAAxADYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAiACIAKgAqACIAAAAyAAAAOQATABMAKQAAACwALQATABMAAAAAAAAANQAuAAAALgAAACsAOgArADoAMwATAAAAAAAoACgAHQAAACMAAAAdAB0AAAAAAAAALwAkADAAJwA0AAAAEwATAAAAEwAAAAAAAAATABMAAAAAACAAOAABAAEAzQAIAAgACAAIAAgACAAIAAgAAgAEAAQAAgACAAIAAgACAAIAAgACAAQAAgACAAIAAgACAAIAGwACAAIAAgACAAIABAAEAAQABAAEAAQABAACAAIABAACABYACgAHAAcABwAHAAcADQANAAwAEwATABEAAQABAAEAAQABAAEAAQAAAAUAAQABAAEAAQABAAEAAQABAAEAHAABAAUABQAAAAUABQAFAAUADgAAAAUABQAGAAYABgABAAEAAQABAAEAAQABAAYABQABAAYAFAAFAA8AAwADAAMAAwADAAkACQAVABcAFwAXABIAKQApAAAAIgA1AD0APAAzADIAIgA7ACYANAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAABoAGgAfAB8AGgAxACcAOQArAAsACwAuAAAAIQAjAAsACwAAAD4ANwA4AAAAJAAvACQAIAAsACAALAALACgAAAAAAB4AHgAQAC0ANgA6ABAAEAAwAAAAAAAZABgAJQAYAAAAPwALAAsAAAALAAAAAAAAAAsACwALAAAAHQAqAAIIEAAEAAAINAiSABAAQAAAAAAAAAAAAAAAAAAAAAD/4gAA/+cAAP/i//b/9gAFAAD/7QAA/+IAAP/2AAAAAAAAAAD/6P/YAAAAAAAAAAAAAP/iAAD/2AAAAAAAAAAAAAAAAAAA/+cAAAAAAAAAAAAAAAD/9gAAAAD/7AAAAAAAAP/iAAAAAP/s/+f/4gAAAAAAAAAAAAAAAAAAAAAAAAAP//T/5AAAAAD/7AAAAAoAAAAPAAD/2AAAAAAAAAAAAAAAAAAAACMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/iAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/tAAD/6QAAAAAAAAAAAAAAAP/1AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//AAAAAAAAoAAAAAAAD/pAAmACgAAP/sABwAAAAUAAAAAAAAABQAAAAKABQAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHgAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/tAAAAAAAAAAAAAAAAAAAACP/2AAAAAAAAAAAAAAAKAAD/+AAKAAAACgAAABQAAAAAAAAAAAAAAAAAAAAA//gAAAAA//gAAP/sAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAUAAAAAAAKAAAAAAAAAAAAAAAUAAAAAAAAAAAAAAAAAAAAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAYAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/5//YAAP/1//oAAAAAAAAAAAAA//cAAP/5AAAAAAAAAAAAAP/2AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/9gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAAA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'};
const montUse = function(doc, w) {
  try {
    const n = 'Montserrat-' + w; doc.__mf = doc.__mf || {};
    if (!doc.__mf[n]) {doc.addFileToVFS(n + '.ttf', MONT[w]); doc.addFont(n + '.ttf', n, 'normal'); doc.__mf[n] = 1;}
    doc.setFont(n, 'normal');
  } catch (e) {doc.setFont('helvetica', w === 'Italic' ? 'italic' : (w === 'Bold' || w === 'SemiBold' ? 'bold' : 'normal'));}
};
const MF = function(doc, w) {montUse(doc, w); return 'Montserrat-' + w;};
const SHOT_COL = ['#f4b800', '#e8590c', '#2b8a3e', '#7048e8', '#c2255c', '#1971c2'];
async function captureShot(f, sec, campId) {
  const out = {name:f.name, type:f.type, res:f.res, dur:f.dur, sec:sec};
  const cs = campsOfFile(f), camp = (campId ? campById(campId) : cs[0]);
  out.camp = camp ? camp.name : ''; out.fid = f.id; out.cid = camp ? camp.id : '';
  const cv = document.createElement('canvas'), g = cv.getContext('2d');
  let src = null, vw = 0, vh = 0;
  try {
    if (f.type === 'Imagem' && f.url) {
      src = new Image(); await new Promise(function(res, rej) {src.onload = res; src.onerror = rej; src.src = f.url;}); vw = src.naturalWidth; vh = src.naturalHeight;
    } else if (f.type === 'Vídeo' && f.src) {
      const v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = f.src;
      await new Promise(function(res, rej) {v.onloadedmetadata = res; v.onerror = rej; setTimeout(function() {rej(new Error('t'));}, 8000);});
      let t = sec;
      if (isFinite(v.duration) && t >= v.duration) {t = Math.max(0, v.duration - .1); out.last = Math.round(v.duration);}
      await new Promise(function(res, rej) {v.onseeked = res; v.onerror = rej; setTimeout(function() {rej(new Error('t'));}, 8000); v.currentTime = t;});
      src = v; vw = v.videoWidth; vh = v.videoHeight;
    }
  } catch (e) {src = null;}
  if (src && vw && vh) {
    const k = Math.min(1, 1280 / Math.max(vw, vh)); cv.width = Math.round(vw * k); cv.height = Math.round(vh * k);
    g.drawImage(src, 0, 0, cv.width, cv.height);
  } else {
    const por = /^1080×1920/.test(f.res || ''); cv.width = por ? 540 : 960; cv.height = por ? 960 : 540;
    const col = SHOT_COL[((camp ? camp.color : 1) - 1) % 6];
    const gr = g.createLinearGradient(0, 0, cv.width, cv.height); gr.addColorStop(0, col); gr.addColorStop(1, '#151a22');
    g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = 'rgba(255,255,255,.92)';
    const cx = cv.width / 2, cy = cv.height / 2 - 20, r = Math.min(cv.width, cv.height) * .11;
    if (f.type === 'Vídeo') {g.beginPath(); g.moveTo(cx - r * .7, cy - r); g.lineTo(cx - r * .7, cy + r); g.lineTo(cx + r, cy); g.closePath(); g.fill();}
    else {g.fillRect(cx - r, cy - r * .75, r * 2, r * 1.5); g.fillStyle = col; g.beginPath(); g.arc(cx - r * .35, cy - r * .2, r * .22, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx - r, cy + r * .75); g.lineTo(cx - r * .1, cy - r * .05); g.lineTo(cx + r * .45, cy + r * .45); g.lineTo(cx + r * .7, cy + r * .15); g.lineTo(cx + r, cy + r * .5); g.lineTo(cx + r, cy + r * .75); g.closePath(); g.fill();}
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 ' + Math.round(cv.width * .032) + 'px sans-serif';
    g.fillText(f.name, cx, cv.height - cv.height * .17, cv.width * .9);
    g.font = '400 ' + Math.round(cv.width * .026) + 'px sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)';
    g.fillText('Imagem ilustrativa', cx, cv.height - cv.height * .1);
    out.sample = true;
  }
  out.data = cv.toDataURL('image/jpeg', .88); out.w = cv.width; out.h = cv.height;
  return out;
}
const expCnt = function(k, n) {return k ? k + ' de ' + n + ' selecionado' + (k === 1 ? '' : 's') : n + (n === 1 ? ' conteúdo' : ' conteúdos');};
function expSync(g) {
  if (!g) return;
  const h = g.querySelector('input[name=ec]'), fs = g.querySelectorAll('input[name=ef]'), cnt = g.querySelector('.img-cnt'); if (!fs.length) return;
  const k = g.querySelectorAll('input[name=ef]:checked').length;
  if (h) {h.checked = k === fs.length; h.indeterminate = k > 0 && k < fs.length;}
  if (cnt) cnt.textContent = expCnt(k, fs.length);
}
function selFiles(sel, d) {
  const out = [], seen = new Set();
  (sel.camps ? Array.from(sel.camps.keys()) : campaigns.map(c=>c.id)).forEach(function(cid) {
    const c = campById(cid); if (!c) return;
    const fs = sel.camps ? sel.camps.get(cid) : null;
    c.items.forEach(function(i) {
      const f = fileById(i.f);
      if (!f || seen.has(f.id) || (fs && !fs.has(f.id)) || (f.type !== 'Vídeo' && f.type !== 'Imagem')) return;
      seen.add(f.id); out.push({f:f, c:cid});
    });
  });
  if (d) d.recs.forEach(function(r) {                                          // conteúdos que passaram mas já saíram da campanha (ou foram eliminados)
    const fs = sel.camps ? sel.camps.get(r.c.id) : null;
    Object.keys(r.byFile).forEach(function(k) {
      const f = fileById(k);
      if (!f || seen.has(f.id) || (fs && !fs.has(f.id)) || (f.type !== 'Vídeo' && f.type !== 'Imagem')) return;
      seen.add(f.id); out.push({f:f, c:r.c.id});
    });
  });
  return out;
}
/* texto-resumo das campanhas escolhidas (a lista só abre se a pessoa a quiser mudar) */
function expCampTxt(sel) {
  if (!sel.camps || sel.camps.size === campaigns.length) return 'Todas (' + campaigns.length + ')';
  if (sel.camps.size === 1) {const c = campById(sel.camps.keys().next().value); return c ? c.name : '1 campanha';}
  return sel.camps.size + ' de ' + campaigns.length;
}
function expCampLive(f) {                                                         // o mesmo resumo, mas a partir das caixas marcadas
  const g = Array.from(f.querySelectorAll('.exp-camp')), n = g.length;
  const on = g.filter(function(x) {const h = x.querySelector('input[name=ec]'); return h && (h.checked || h.indeterminate);});
  if (on.length === n) return 'Todas (' + n + ')';
  if (on.length === 1) {const s = on[0].querySelector('.grow'); return s ? s.textContent : '1 campanha';}
  return on.length + ' de ' + n;
}
function exportModal() {
  if (!can('relatorios.ver')) {toast('Não tem permissão para ver relatórios.'); return;}
  const sel = repSelFromState(), single = !!sel.camps && sel.camps.size === 1;
  const on = function(cid, fid) {return !sel.camps || (sel.camps.has(cid) && (!sel.camps.get(cid) || sel.camps.get(cid).has(fid)));};
  const camps = campaigns.map(function(c) {
    const fs = c.items.map(i=>fileById(i.f)).filter(Boolean), chk = !sel.camps || sel.camps.has(c.id);
    if (!fs.length) return '<div class="img-grp exp-camp"><label class="row-check" style="padding:9px 0;font-weight:600"><input type="checkbox" name="ec" value="' + c.id + '"' + (chk ? ' checked' : '') + '><span class="grow">' + esc(c.name) + '</span><small class="muted">Sem conteúdos</small></label></div>';
    return '<details class="img-grp exp-camp"' + (single && chk ? ' open' : '') + '><summary><input type="checkbox" name="ec" value="' + c.id + '" data-a-change="exp-camp" aria-label="Escolher todos os conteúdos de ' + esc(c.name) + '"><span class="grow">' + esc(c.name) + '</span><small class="muted img-cnt"></small></summary>'
      + fs.map(f=>'<label class="row-check"><input type="checkbox" name="ef" value="' + c.id + '|' + f.id + '" data-a-change="exp-file"' + (on(c.id, f.id) ? ' checked' : '') + '><span class="grow">' + esc(f.name) + '</span><small class="muted">' + esc(f.type) + (f.res ? ' · ' + esc(f.res) : '') + '</small></label>').join('') + '</details>';
  }).join('');
  const by = {};
  screens.forEach(function(x) {(by[x.venue] = by[x.venue] || []).push(x);});
  const sOn = x=>!sel.screens || sel.screens.has(x.id), nOn = screens.filter(sOn).length;
  const scr = Object.keys(by).map(function(v) {
    const l = by[v];
    return '<div class="vgroup" data-venue="' + esc(v) + '"><label class="vhead"><input type="checkbox" data-a-change="vtoggle"' + (l.every(sOn) ? ' checked' : '') + '><b>' + esc(v) + '</b><span class="muted">' + l.length + (l.length === 1 ? ' ecrã' : ' ecrãs') + '</span></label>'
      + l.map(x=>'<label class="srow"><input type="checkbox" name="scr" value="' + x.id + '"' + (sOn(x) ? ' checked' : '') + '><span>' + esc(x.spot) + '</span></label>').join('') + '</div>';
  }).join('');
  const per = state.custom ? 'custom' : String(state.period), cu = state.custom || {from:addDays(today, -13), to:today};
  const pOpt = (v, t)=>'<option value="' + v + '"' + (per === v ? ' selected' : '') + '>' + t + '</option>';
  modal('<form data-form="export" novalidate><div class="modal-h"><h2>Exportar relatório em PDF</h2><button type="button" class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<span class="lab" style="display:block">Campanhas e conteúdos</span><details class="img-grp" style="margin-top:6px"><summary><span class="grow">Escolher campanhas</span><small class="muted" id="exp-camp-cnt">' + expCampTxt(sel) + '</small></summary>'
    + '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:6px"><span class="grow"></span><button type="button" class="btn sm ghost" data-a="exp-all">Selecionar tudo</button><button type="button" class="btn sm ghost" data-a="exp-none">Limpar</button></div>'
    + '<div style="margin-top:6px">' + camps + '</div></details>'
    + '<span class="lab" style="display:block;margin-top:14px">Ecrãs</span><details class="img-grp" style="margin-top:6px"><summary><span class="grow">Escolher ecrãs</span><small class="muted" id="exp-scr-cnt">' + (nOn === screens.length ? 'Todos (' + screens.length + ')' : nOn + ' de ' + screens.length) + '</small></summary><div class="picker">' + scr + '</div></details>'
    + '<span class="lab" style="display:block;margin-top:14px">Período</span><div class="field-inline" style="margin-top:6px;flex-wrap:wrap"><select name="ep" id="exp-per" data-a-change="exp-per" aria-label="Período">' + pOpt('7', 'Últimos 7 dias') + pOpt('30', 'Últimos 30 dias') + ((per !== '7' && per !== '30' && per !== 'custom') ? pOpt(per, 'Últimos ' + per + ' dias') : '') + pOpt('custom', 'Personalizado') + '</select>'
    + '<span id="exp-dates" class="field-inline" style="display:' + (per === 'custom' ? 'flex' : 'none') + ';gap:8px;flex-wrap:wrap"><label for="exp-from">De</label><input id="exp-from" name="exp-from" type="date" max="' + iso(today) + '" value="' + (cu.from ? iso(cu.from) : '') + '"><label for="exp-to">Até</label><input id="exp-to" name="exp-to" type="date" max="' + iso(today) + '" value="' + (cu.to ? iso(cu.to) : '') + '"></span></div>'
    + '<span class="lab" style="display:block;margin-top:14px">O que incluir</span><div class="perms" style="margin-top:6px;grid-template-columns:1fr">'
    + '<label class="row-check"><input type="checkbox" name="inc-sum" checked>Resumo e tabelas</label>'
    + '<label class="row-check"><input type="checkbox" name="inc-chart" checked>Gráfico de visualizações por hora</label>'
    + '<label class="row-check"><input type="checkbox" name="inc-log" checked>Registo de emissão (data, local, vídeo, entrada, saída e passagens)</label></div>'
    + '<label class="row-check" style="margin-top:10px"><input type="checkbox" name="inc-img" id="inc-img">Imagem de cada conteúdo escolhido (um print do vídeo ou da imagem, até 12)</label>'
    + '<div id="img-opts" style="display:none;margin:8px 0 0 28px"><div class="field-inline"><label for="img-sec">Segundo do vídeo</label><input id="img-sec" name="img-sec" type="number" min="0" max="3600" step="1" value="5" style="width:78px;border-radius:999px"></div></div>'
    + '<p class="err" id="form-err" role="alert"></p></div>'
    + '<div class="modal-f"><button type="button" class="btn" data-a="close">Cancelar</button><button class="btn primary" type="submit">' + ic('download') + 'Exportar PDF</button></div></form>');
  document.querySelectorAll('#modal-root .exp-camp').forEach(expSync);
}
const pdfTxt = s=>String(s).replace(/[  ]/g, ' ');
function buildPdf(d, o) {
  const JS = window.jspdf && window.jspdf.jsPDF;
  if (!JS) throw new Error('sem-jspdf');
  const doc = new JS({unit:'pt', format:'a4', orientation:'landscape'});
  const PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight(), M = 40;
  const ink = [21, 26, 34], mut = [62, 70, 84], acc = [255, 230, 81], peak = [244, 184, 0], bar = [236, 226, 172];
  const LH = 92;
  let y = M + LH + 28;
  const title = function(t) {
    if (y > PH - 110) {doc.addPage(); y = M;}
    doc.setFillColor(peak[0], peak[1], peak[2]); doc.rect(M, y - 10, 4, 14, 'F');
    montUse(doc, 'SemiBold'); doc.setFontSize(12); doc.setTextColor(ink[0], ink[1], ink[2]); doc.text(pdfTxt(t), M + 12, y); y += 8;
  };
  const lw = LH * LOGO_RATIO;
  try {doc.addImage(LOGO_PNG, 'PNG', M, M, lw, LH);} catch (e) {/* sem ação */}
  montUse(doc, 'Bold'); doc.setFontSize(22); doc.setTextColor(ink[0], ink[1], ink[2]);
  doc.text('Relatório de Insights', PW - M, M + 40, {align:'right'});
  doc.setFontSize(11);
  const s2 = 'Visibilidade com Inteligência', s1 = 'Enif DOOH - ';
  montUse(doc, 'Italic'); const w2 = doc.getTextWidth(s2);
  doc.text(s2, PW - M, M + 62, {align:'right'});
  montUse(doc, 'Medium');
  doc.text(s1, PW - M - w2, M + 62, {align:'right'});
  montUse(doc, 'Light'); doc.setFontSize(10); doc.setTextColor(mut[0], mut[1], mut[2]);
  const camp = d.campTxt;
  const stamp = new Intl.DateTimeFormat('pt-PT', {dateStyle:'long', timeStyle:'short'}).format(new Date());
  (d.cliTxt ? [[(d.cliTxt.indexOf(',') < 0 ? 'Cliente: ' : 'Clientes: ') + d.cliTxt]] : []).concat([['Campanha: ' + camp]]).concat(d.vidTxt ? [['Vídeo: ' + d.vidTxt]] : []).concat([['Ecrãs: ' + repLabel(d)], ['Período: ' + periodPdf(d)], ['Gerado em ' + stamp + (state.user ? ' por ' + state.user.name : '')]]).forEach(function(l) {
    const t = pdfTxt(l[0]), k = t.indexOf(': ');
    if (k < 0 || t.indexOf('Gerado em') === 0) {
      montUse(doc, 'Light'); doc.setTextColor(mut[0], mut[1], mut[2]);
      doc.splitTextToSize(t, PW - 2 * M).forEach(function(ln) {doc.text(ln, M, y); y += 13;});
      return;
    }
    const lab = t.slice(0, k + 2);
    montUse(doc, 'Light'); const lw2 = doc.getTextWidth(lab);
    montUse(doc, 'Medium'); doc.setTextColor(ink[0], ink[1], ink[2]);
    const parts = doc.splitTextToSize(t.slice(k + 2), PW - 2 * M - lw2);
    montUse(doc, 'Light'); doc.setTextColor(mut[0], mut[1], mut[2]); doc.text(lab, M, y);
    montUse(doc, 'Medium'); doc.setTextColor(ink[0], ink[1], ink[2]);
    parts.forEach(function(ln) {doc.text(ln, M + lw2, y); y += 13;});
  });
  y += 8;
  const recs = d.recs;
  const totImpr = recs.reduce((a, r)=>a + r.impr, 0), totPlays = recs.reduce((a, r)=>a + r.plays, 0);
  const nScr = new Set(recs.map(r=>r.s.id)).size;
  const multiC = new Set(recs.map(r=>r.c.id)).size > 1;
  if (!recs.length) {
    doc.setTextColor(ink[0], ink[1], ink[2]); doc.text('Sem reproduções neste período para a seleção.', M, y + 10);
  }
  if (recs.length && o.sum) {
    doc.autoTable({startY:y, margin:{left:M, right:M, bottom:34}, theme:'grid',
      head:[['Visualizações estimadas', 'Passagens', 'Ecrãs com reprodução', 'Média por ecrã']],
      body:[[pdfTxt(fmt.format(totImpr)), pdfTxt(fmt.format(totPlays)), nScr + ' de ' + d.scope.length, pdfTxt(fmt.format(Math.round(totImpr / nScr)))]],
      styles:{font:MF(doc, 'Regular'), fontStyle:'normal', fontSize:11, halign:'center', cellPadding:8}, bodyStyles:{font:MF(doc, 'Regular'), fontSize:20, textColor:ink}, alternateRowStyles:{fillColor:[255, 251, 232]}, headStyles:{font:MF(doc, 'SemiBold'), fontStyle:'normal', fillColor:acc, textColor:ink, fontSize:9}});
    y = doc.lastAutoTable.finalY + 12;
    montUse(doc, 'Light'); doc.setFontSize(9); doc.setTextColor(mut[0], mut[1], mut[2]);
    doc.text('Visualizações = pessoas que viram o ecrã (estimativa). Passagens = vezes que o vídeo passou no ecrã.', M, y); y += 22;
  }
  if (recs.length && o.chart) {
    if (y > PH - 190) {doc.addPage(); y = M;}
    title('Visualizações por hora do dia (média diária)');
    montUse(doc, 'Light'); doc.setFontSize(9); doc.setTextColor(mut[0], mut[1], mut[2]); doc.text('Visualizações estimadas por hora, em média num dia do período.', M + 12, y + 10); y += 28;
    const hourly = hourlyOf(d), mx = Math.max.apply(null, hourly), peaks = hourly.map((v, h)=>[v, h]).sort((a, b)=>b[0] - a[0]).slice(0, 3).map(p=>p[1]);
    const x0 = M + 34, cw = PW - 2 * M - 34, ch = 150, bw = cw / 24, yb = y + ch;
    montUse(doc, 'Light'); doc.setFontSize(7); doc.setTextColor(mut[0], mut[1], mut[2]);
    doc.text(pdfTxt(fmt.format(Math.round(mx))), x0 - 6, y + 6, {align:'right'}); doc.text(pdfTxt(fmt.format(Math.round(mx / 2))), x0 - 6, y + ch / 2 + 2, {align:'right'}); doc.setDrawColor(232, 235, 240); doc.line(x0, y + ch / 2, x0 + cw, y + ch / 2); doc.text('0', x0 - 6, yb, {align:'right'});
    doc.setDrawColor(210, 214, 221); doc.line(x0, yb, x0 + cw, yb);
    hourly.forEach(function(v, h) {
      const bh = mx > 0 ? v / mx * ch : 0;
      const c = peaks.indexOf(h) > -1 ? peak : bar;
      doc.setFillColor(c[0], c[1], c[2]); doc.rect(x0 + h * bw + 2, yb - bh, bw - 4, bh, 'F');
      if (h % 3 === 0)doc.text(pad(h) + 'h', x0 + h * bw + bw / 2, yb + 11, {align:'center'});
    });
    y = yb + 30;
  }
  const rightHead = function(h) {const cs = h.table.settings.columnStyles || {}; if (h.section === 'head' && cs[h.column.index] && cs[h.column.index].halign === 'right')h.cell.styles.halign = 'right';};
  const tbl = function(head, body, extra) {
    doc.autoTable(Object.assign({startY:y, margin:{left:M, right:M, bottom:34}, head:head, body:body, styles:{font:MF(doc, 'Regular'), fontStyle:'normal', fontSize:9, cellPadding:5}, alternateRowStyles:{fillColor:[255, 251, 232]}, headStyles:{font:MF(doc, 'SemiBold'), fontStyle:'normal', fillColor:acc, textColor:ink}, didParseCell:rightHead}, extra || {}));
    y = doc.lastAutoTable.finalY + 22;
  };
  const shotBox = function(sh, cw) {return Math.min(150, cw * sh.h / sh.w);};
  const shotCell = function(sh, x, y0, cw, draw, box) {
    const maxH = 150; let iw = cw, ih = iw * sh.h / sh.w;
    if (ih > maxH) {ih = maxH; iw = ih * sh.w / sh.h;}
    if (draw) {
      try {doc.addImage(sh.data, 'JPEG', x, y0, iw, ih);} catch (e) {/* sem ação */}
      doc.setDrawColor(210, 214, 221); doc.rect(x, y0, iw, ih, 'S');
    }
    let ty = y0 + (box || ih) + 16;
    montUse(doc, 'Bold'); doc.setFontSize(11); doc.setTextColor(ink[0], ink[1], ink[2]);
    doc.splitTextToSize(pdfTxt(sh.name), cw).forEach(function(ln) {if (draw)doc.text(ln, x, ty); ty += 14;});
    montUse(doc, 'Light'); doc.setFontSize(9); doc.setTextColor(mut[0], mut[1], mut[2]);
    const ln2 = [sh.type + (sh.res && sh.res !== '3 formatos' ? ' · ' + sh.res : '') + (sh.dur ? ' · ' + sh.dur : '')];
    if (sh.type === 'Vídeo')ln2.push(sh.last ? 'Última imagem do vídeo (dura ' + sh.last + '\u00A0s; pediu o segundo ' + sh.sec + ')' : 'Imagem ao segundo ' + sh.sec);
    if (sh.camp && multiC)ln2.push('Campanha: ' + sh.camp);   // com uma só campanha, repetia o mesmo nome em todas as imagens
    ln2.push('Emitido em: ' + shotScreens(d, sh));
    if (sh.sample)ln2.push('Não foi possível obter a imagem deste conteúdo; esta é uma imagem ilustrativa.');
    ln2.forEach(function(t) {doc.splitTextToSize(pdfTxt(t), cw).forEach(function(l) {if (draw)doc.text(l, x, ty); ty += 12;});});
    return ty - y0;
  };
  const drawShots = function(list) {                                            // duas imagens por linha, cada uma com o seu texto por baixo
    const gap = 20, cw = (PW - 2 * M - gap) / 2;
    for (let i = 0; i < list.length; i += 2) {
      const pair = list.slice(i, i + 2), box = Math.max.apply(null, pair.map(sh=>shotBox(sh, cw))), hh = Math.max.apply(null, pair.map(sh=>shotCell(sh, M, 0, cw, false, box)));
      if (y + hh > PH - 50) {doc.addPage(); y = M;}
      pair.forEach(function(sh, k) {shotCell(sh, M + k * (cw + gap), y, cw, true, box);});
      y += hh + 14;
    }
  };
  const fitFirst = function(list) {                                              // o título das imagens nunca fica sozinho no fim da página
    const cw = (PW - 2 * M - 20) / 2, pr = list.slice(0, 2), box = Math.max.apply(null, pr.map(sh=>shotBox(sh, cw))), hh = Math.max.apply(null, pr.map(sh=>shotCell(sh, M, 0, cw, false, box)));
    if (y + 40 + hh > PH - 50) {doc.addPage(); y = M;}
  };
  const shots = (o.shots || []).slice(), used = new Set();
  if (recs.length && o.sum) {
    const byC = {};
    recs.forEach(function(r) {(byC[r.c.id] = byC[r.c.id] || {c:r.c, recs:[], plays:0, impr:0}); const x = byC[r.c.id]; x.recs.push(r); x.plays += r.plays; x.impr += r.impr;});
    const blocks = Object.keys(byC).map(k=>byC[k]).sort((a, b)=>b.impr - a.impr);
    if (blocks.length > 1) {
      title('Resumo por campanha'); y += 6;
      tbl([['Campanha', 'Cliente', 'Modalidade', 'Ecrãs', 'Passagens', 'Visualizações']], blocks.map(b=>[b.c.name, b.c.client, pdfTxt(modTxt(b.c.ppm)), String(b.recs.length), pdfTxt(fmt.format(b.plays)), pdfTxt(fmt.format(b.impr))]), {columnStyles:{3:{halign:'right'}, 4:{halign:'right'}, 5:{halign:'right'}}});
    }
    blocks.forEach(function(b) {
      if (y > PH - 170) {doc.addPage(); y = M;}
      title('Campanha: ' + b.c.name); y += 6;
      montUse(doc, 'Light'); doc.setFontSize(10); doc.setTextColor(mut[0], mut[1], mut[2]);
      doc.splitTextToSize(pdfTxt((b.c.client ? b.c.client + ' · ' : '') + pdfTxt(modTxt(b.c.ppm)) + ' · ' + b.recs.length + (b.recs.length === 1 ? ' ecrã' : ' ecrãs') + ' · ' + fmt.format(b.plays) + ' passagens · ' + fmt.format(b.impr) + ' visualizações estimadas'), PW - 2 * M).forEach(function(ln) {doc.text(ln, M, y); y += 13;});
      y += 6;
      const ag = aggByFile(b.recs);
      tbl([['Conteúdo', 'Tipo', 'Passagens', 'Visualizações']], ag.keys.map(function(k) {const f = k === '—' ? null : fileById(k); return [ag.name(k), f ? f.type : '—', pdfTxt(fmt.format(ag.bf[k].plays)), pdfTxt(fmt.format(ag.bf[k].impr))];}), {columnStyles:{2:{halign:'right', cellWidth:72}, 3:{halign:'right', cellWidth:84}}});
      tbl([['Ecrã', 'Local', 'Cidade', 'Estado', 'Passagens', 'Visualizações']], b.recs.slice().sort((p, q)=>q.impr - p.impr).map(r=>[r.s.id + ' · ' + r.s.spot, r.s.venue, r.s.city, ({online:'Online', atencao:'Atenção', offline:'Offline', fora:'Desligado · sem sinal', novo:'Por emparelhar'})[r.s.status], pdfTxt(fmt.format(r.plays)), pdfTxt(fmt.format(r.impr))]), {columnStyles:{4:{halign:'right', cellWidth:72}, 5:{halign:'right', cellWidth:84}}});
      const mine = shots.filter(sh=>sh.camp === b.c.name);
      if (mine.length) {
        fitFirst(mine);
        title(mine.length > 1 ? 'Imagens dos conteúdos' : 'Imagem do conteúdo'); y += 6;
        mine.forEach(function(sh) {used.add(sh);}); drawShots(mine);
      }
    });
  }
  const rest = shots.filter(sh=>!used.has(sh));
  if (rest.length) {
    fitFirst(rest);
    title(rest.length > 1 ? 'Imagens dos conteúdos' : 'Imagem do conteúdo'); y += 6;
    drawShots(rest);
  }
  if (recs.length && o.log) {
    const oneC = new Set(recs.map(r=>r.c.id)).size < 2, drop = function(row) {return oneC ? row.filter(function(v, k) {return k !== 3;}) : row;};   // com uma só campanha, a coluna repetia o mesmo nome em todas as linhas
    const all = airLog(recs), big = all.filter(r=>r.plays >= 3), small = all.length > 20 ? all.length - big.length : 0;
    const log = small ? big : all, cut = log.slice(0, PDF_MAX);
    if (y > PH - 140) {doc.addPage(); y = M;}
    title('Registo de emissão (' + pdfTxt(fmt.format(log.length)) + ' registos' + (log.length > cut.length ? ', mostrados os ' + pdfTxt(fmt.format(cut.length)) + ' mais recentes' : '') + ')'); y += 6;
    if (small) {montUse(doc, 'Light'); doc.setFontSize(8); doc.setTextColor(mut[0], mut[1], mut[2]); doc.text(pdfTxt(fmt.format(small)) + (small === 1 ? ' registo com 1 ou 2 passagens (' : ' registos com 1 ou 2 passagens (') + pdfTxt(fmt.format(all.reduce((a, r)=>a + (r.plays < 3 ? r.plays : 0), 0))) + ' no total) ' + (small === 1 ? 'não aparece aqui, mas conta' : 'não aparecem aqui, mas contam') + ' nos totais.', M, y + 4); y += 16;}
    doc.autoTable({startY:y, margin:{left:M, right:M, bottom:34},
      head:[drop(['Data', 'Local', 'Ecrã', 'Campanha', 'Vídeo', 'Entrou', 'Saiu', 'Passagens'])],
      body:cut.map(r=>drop([dFull.format(r.d), r.s.venue, r.s.id + ' · ' + r.s.spot, r.c.name, r.f ? fname(r.f) : '—', fmtHM(r.a), r.live ? 'Em curso' : (fmtHM(r.out) + (r.lost ? ' (sem sinal)' : '')), pdfTxt(fmt.format(r.plays))])),
      styles:{font:MF(doc, 'Regular'), fontStyle:'normal', fontSize:8, cellPadding:4}, alternateRowStyles:{fillColor:[255, 251, 232]}, headStyles:{font:MF(doc, 'SemiBold'), fontStyle:'normal', fillColor:acc, textColor:ink}, rowPageBreak:'avoid', didParseCell:rightHead,
      columnStyles:oneC ? {4:{halign:'right'}, 5:{halign:'right'}, 6:{halign:'right', cellWidth:62}} : {5:{halign:'right'}, 6:{halign:'right'}, 7:{halign:'right', cellWidth:62}}});
  }
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i); montUse(doc, 'Light'); doc.setFontSize(8); doc.setTextColor(mut[0], mut[1], mut[2]);
    doc.setFillColor(acc[0], acc[1], acc[2]); doc.rect(M, PH - 32, PW - 2 * M, 2, 'F');
    doc.text('Enif DOOH', M, PH - 18);
    doc.text('Página ' + i + ' de ' + pages, PW - M, PH - 18, {align:'right'});
  }
  return doc;
}
async function doExport(o, sel, R) {
  let rows;
  try {rows = (await api('GET', '/api/plays?from=' + iso(R.from) + '&to=' + iso(R.to))).rows;} catch (e) {toast('Não foi possível carregar o relatório: ' + e.message); return;}
  const d = repCore(sel, rows || [], R);
  let buf;
  if (o.img) {
    o.shots = [];
    for (const it of selFiles(sel, d).slice(0, 12)) {try {const sd = await captureShot(it.f, o.img.sec, it.c); if (sd)o.shots.push(sd);} catch (e) {/* sem ação */}}
  }
  try {buf = buildPdf(d, o).output('arraybuffer');}
  catch (e) {toast(e && e.message === 'sem-jspdf' ? 'O gerador de PDF não carregou. Atualize a página e tente de novo.' : 'Não foi possível gerar o PDF.'); return;}
  try {
    const blob = new Blob([buf], {type:'application/pdf'}), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'relatorio-emissao-' + iso(today) + '.pdf';
    document.body.appendChild(a); a.click();
    setTimeout(function() {URL.revokeObjectURL(a.href); a.remove();}, 2000);
    toast('Relatório PDF guardado.');
  } catch (e) {toast('Não foi possível guardar o PDF.');}
}

/* ---------- ficha técnica do ecrã: PDF carregado pelo administrador, descarregável por quem vê o ecrã ---------- */
const FICHA_MAX = 10 * 1024 * 1024;
const fichaSize = n=>n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + '\u00A0MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
function fichaCell(s) {
  const f = (state.fichas || {})[s.id], adm = !!(state.user && state.user.admin);
  if (!f && !adm) return '';
  const lab = (t, ico)=>'<label class="btn sm" style="cursor:pointer">' + (ico ? ic(ico) : '') + t + '<input type="file" class="ficha-in" accept="application/pdf,.pdf" data-id="' + s.id + '" hidden></label>';
  return '<div class="fw"><dt>Ficha técnica</dt><dd style="display:flex;flex-wrap:wrap;align-items:center;gap:8px">'
    + (f ? '<button class="btn sm" data-a="ficha-dl" data-id="' + s.id + '" title="' + esc(f.name) + ' · ' + fichaSize(f.size) + '">' + ic('download') + 'Descarregar ficha técnica</button>'
      + (adm ? lab('Substituir') + '<button class="btn sm" data-a="ficha-del" data-id="' + s.id + '" style="color:var(--bad)" title="Remover ficha técnica" aria-label="Remover ficha técnica">' + ic('trash') + '</button>' : '')
      : '<span class="muted">Ainda não há ficha técnica.</span>' + lab('Adicionar PDF', 'upload'))
    + '</dd></div>';
}
let fichaPend = null;                                                             // ficheiro escolhido, à espera de confirmação
const fichaPdfOk = function(file) {
  if (!file) return 'Escolha um ficheiro PDF.';
  if (!/\.pdf$/i.test(file.name) || (file.type && file.type !== 'application/pdf')) return 'O ficheiro tem de ser um PDF.';
  if (file.size > FICHA_MAX) return 'O PDF tem ' + fichaSize(file.size) + '. O máximo são 10 MB.';
  return '';
};
function fichaAddModal(id) {
  const s = screens.find(x=>x.id === id); if (!s || !fichaPend) return;
  const same = screens.filter(x=>x.id !== id && s.city && x.city === s.city);
  modal('<div class="modal-h"><div><h2>' + ((state.fichas || {})[id] ? 'Substituir' : 'Adicionar') + ' ficha técnica</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + '</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
    + '<p><b>' + esc(fichaPend.name) + '</b> <span class="muted">· ' + fichaSize(fichaPend.size) + '</span></p>'
    + (same.length ? '<label class="row-check" style="margin-top:12px"><input type="checkbox" id="ficha-all"> Usar também nos outros ecrãs de ' + esc(s.city) + ' (' + same.length + ')</label><p class="hint">Quem já tiver uma ficha própria é substituído.</p>' : '')
    + '<p class="hint" style="margin-top:10px">Todos os utilizadores que vejam este ecrã poderão descarregar o PDF. Só os administradores o podem trocar ou remover.</p></div>'
    + '<div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="ficha-save" data-id="' + id + '">Guardar</button></div>');
}
async function fichaSave(id) {
  if (!state.user || !state.user.admin) {toast('Só um administrador pode alterar a ficha técnica.'); return;}
  const s = screens.find(x=>x.id === id), file = fichaPend; if (!s || !file) return;
  const all = !!($('#ficha-all') && $('#ficha-all').checked), also = all ? screens.filter(x=>x.id !== id && s.city && x.city === s.city).map(x=>x.id) : [];
  try {
    const r = await api('PUT', '/api/screens/' + encodeURIComponent(id) + '/ficha?name=' + encodeURIComponent(file.name) + (also.length ? '&also=' + also.map(encodeURIComponent).join(',') : ''), file, true);
    state.fichas = r.fichas || {}; fichaPend = null;
    toast(also.length ? 'Ficha técnica guardada em ' + (also.length + 1) + ' ecrãs.' : 'Ficha técnica guardada.'); screenModal(id);
  } catch (e) {toast(e.message || 'Não foi possível guardar a ficha técnica.');}
}
async function fichaDl(id) {
  const f = (state.fichas || {})[id]; if (!f) return;
  try {
    const r = await fetch('/api/screens/' + encodeURIComponent(id) + '/ficha', {headers:TOKEN ? {Authorization:'Bearer ' + TOKEN} : {}});
    if (!r.ok) {let j = null; try {j = await r.json();} catch (e) {/* sem ação */} throw new Error((j && j.error) || 'Não foi possível descarregar a ficha técnica.');}
    const a = document.createElement('a'); a.href = URL.createObjectURL(await r.blob()); a.download = f.name;
    document.body.appendChild(a); a.click(); setTimeout(function() {URL.revokeObjectURL(a.href); a.remove();}, 2000);
  } catch (e) {toast(e.message || 'Não foi possível descarregar a ficha técnica.');}
}
async function fichaDel(id) {
  if (!state.user || !state.user.admin) {toast('Só um administrador pode alterar a ficha técnica.'); return;}
  try {const r = await api('DELETE', '/api/screens/' + encodeURIComponent(id) + '/ficha'); state.fichas = r.fichas || {}; toast('Ficha técnica removida.'); screenModal(id);}
  catch (e) {toast(e.message || 'Não foi possível remover a ficha técnica.');}
}
document.addEventListener('change', function(e) {
  const t = e.target; if (!t || !t.classList || !t.classList.contains('ficha-in') || !t.files || !t.files[0]) return;
  const err = fichaPdfOk(t.files[0]); if (err) {toast(err); t.value = ''; return;}
  fichaPend = t.files[0]; fichaAddModal(t.dataset.id);
});

/* ---------- modal + toast ---------- */
let modalOpener = null;
function modal(html) {
  pvStop();
  const root = $('#modal-root');
  if (!root.firstChild) {const a = document.activeElement; modalOpener = (a && a !== document.body) ? a : null;}
  root.innerHTML = '<div class="overlay" data-a="backdrop"><div class="modal" role="dialog" aria-modal="true">' + html + '</div></div>';
  const d = root.querySelector('.modal'), h = d && d.querySelector('h2');
  if (h) {h.id = 'dlg-title'; d.setAttribute('aria-labelledby', 'dlg-title');}
  Array.prototype.forEach.call(root.querySelectorAll('form'), hintsInit);
  const f = d && (d.querySelector('input:not([type=hidden]):not([type=file]):not([disabled]):not([type=checkbox]):not([type=number])') || d.querySelector('.modal-f .btn.primary') || d.querySelector('button'));
  if (f) try {f.focus({preventScroll:true});} catch (e) {/* sem ação */}
}
function closeModal() {
  pvStop(); pv = null; $('#modal-root').innerHTML = '';
  const o = modalOpener; modalOpener = null;
  if (o && document.contains(o)) try {o.focus({preventScroll:true});} catch (e) {/* sem ação */}
}
document.addEventListener('keydown', function(e) {
  if (e.key !== 'Tab') return;
  const d = $('#modal-root .modal'); if (!d) return;
  const f = Array.prototype.filter.call(d.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled])'), el=>el.offsetParent !== null);
  if (!f.length) return;
  const first = f[0], last = f[f.length - 1];
  if (!d.contains(document.activeElement)) {e.preventDefault(); first.focus(); return;}
  if (e.shiftKey && document.activeElement === first) {e.preventDefault(); last.focus();}
  else if (!e.shiftKey && document.activeElement === last) {e.preventDefault(); first.focus();}
});
let toastTimer;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(function() {t.classList.remove('on');}, 3600);
}

/* ---------- ligação ao servidor ---------- */
let TOKEN = null;
try {TOKEN = localStorage.getItem('enif.token');} catch (e) {/* sem ação */}
let TRUST = null, TID = null; try {TRUST = localStorage.getItem('enif.trust'); TID = localStorage.getItem('enif.tid');} catch (e) {/* sem ação */}
function setTrust(t, id) {TRUST = t || null; TID = id || null; try {if (t) {localStorage.setItem('enif.trust', t); localStorage.setItem('enif.tid', id || '');} else {localStorage.removeItem('enif.trust'); localStorage.removeItem('enif.tid');}} catch (e) {/* sem ação */}}
function setToken(t) {TOKEN = t; try {if (t)localStorage.setItem('enif.token', t); else localStorage.removeItem('enif.token');} catch (e) {/* sem ação */}}
function ApiError(m, st) {this.message = m; this.status = st;}
ApiError.prototype = Object.create(Error.prototype);
let lsTok = 0;
async function api(method, path, body, raw) {
  const h = {}; if (TOKEN)h.Authorization = 'Bearer ' + TOKEN;
  if (TOKEN && Date.now() - lastAct < 60000)h['X-Activity'] = '1';   // só prolonga a sessão quem está a usar a página
  let b;
  if (body !== undefined && !raw) {h['Content-Type'] = 'application/json'; b = JSON.stringify(body);} else b = body;
  let r;
  try {r = await fetch(path, {method:method, headers:h, body:b});} catch (e) {throw new ApiError('Sem ligação ao servidor.', 0);}
  let j = null; try {j = await r.json();} catch (e) {/* sem ação */}
  if (!r.ok) {
    if (r.status === 401 && TOKEN && path !== '/api/login')sessionLost(j && j.error);
    throw new ApiError((j && j.error) || ('Erro ' + r.status), r.status);
  }
  return j;
}
function sessionLost(msg) {
  setToken(null); state.user = null; state.cal = null; state.loginDrawn = false; state.loginMsg = msg || 'A sessão terminou. Entre outra vez.';
  setArr(screens, []); setArr(campaigns, []); setArr(contents, []); setArr(folders, []); setArr(users, []); alerts = []; base = emptyBase();
  closeModal(); render();
}
function setArr(a, b) {a.length = 0; b.forEach(function(x) {a.push(x);});}
const sleep = ms=>new Promise(function(r) {setTimeout(r, ms);});

const SCR_KEYS = ['venue', 'city', 'spot', 'type', 'res', 'equip', 'limit', 'order', 'draft', 'loc', 'on', 'off', 'onT', 'offT', 'fit', 'area', 'bri', 'crop', 'align'];
const CMP_KEYS = ['name', 'client', 'noEnd', 'venues', 'sector', 'sales', 'start', 'end', 'h0', 'h1', 'ivs', 'ppm', 'dur', 'priority', 'share', 'gmin', 'manual', 'color', 'items', 'pauses', 'autoVaga'];
const USR_KEYS = ['name', 'email', 'admin', 'perms', 'until', 'active', 'mfa', 'photo', 'notif', 'ui'];
const emptyBase = ()=>({screens:{}, campaigns:{}, folders:{}, contents:{}, users:{}});
let base = emptyBase();
function serDoc(coll, o) {
  const d = {id:o.id};
  if (coll === 'screens') {
    SCR_KEYS.forEach(function(k) {d[k] = o[k] === undefined ? null : o[k];});
    d.order = (o.order || []).slice(); d.draft = o.draft ? {order:o.draft.order.slice(), limit:o.draft.limit} : null;
  } else if (coll === 'campaigns') {
    CMP_KEYS.forEach(function(k) {d[k] = o[k] === undefined ? null : o[k];});
    d.start = iso(o.start); d.end = iso(o.end); d.manual = !!o.manual; d.sector = o.sector || ''; d.sales = o.sales || '';
    d.pauses = (o.pauses || []).map(function(p) {return {from:iso(p.from), to:p.to ? iso(p.to) : null};});
    d.items = o.items.map(function(i) {return {f:i.f, h0:isNil(i.h0) ? null : i.h0, h1:isNil(i.h1) ? null : i.h1, d0:i.d0 ? iso(i.d0) : null, d1:i.d1 ? iso(i.d1) : null, ppm:i.ppm || 1, dur:i.dur || null};});
  } else if (coll === 'folders') {d.name = o.name;}
  else if (coll === 'contents') {d.folder = o.folder || null; d.screens = Array.isArray(o.screens) ? o.screens.slice() : null; d.house = !!o.house; d.qIgn = !!o.qIgn;}
  else if (coll === 'users') {
    USR_KEYS.forEach(function(k) {d[k] = o[k] === undefined ? null : o[k];});
    d.until = o.until ? iso(o.until) : null; d.photo = o.photo || null;
  }
  return d;
}
function collect() {
  const out = emptyBase();
  screens.forEach(function(o) {out.screens[o.id] = serDoc('screens', o);});
  campaigns.forEach(function(o) {out.campaigns[o.id] = serDoc('campaigns', o);});
  folders.forEach(function(o) {out.folders[o.id] = serDoc('folders', o);});
  contents.forEach(function(o) {out.contents[o.id] = serDoc('contents', o);});
  const us = state.user ? (state.user.admin ? users : [state.user]) : [];
  us.forEach(function(o) {out.users[o.id] = serDoc('users', o);});
  return out;
}
const clone = o=>JSON.parse(JSON.stringify(o));
function snapshot() {base = clone(collect());}
let extraOps = [];
function diffOps() {
  if (state.user)state.user.ui = {dismissed:state.dismissed, finalSeen:state.finalSeen, finalDone:state.finalDone, fitSeen:state.fitSeen, cmode:state.cmode, ccal:state.ccal, fewMin:state.fewMin};
  const cur = collect(), ops = [], canPl = can('playlist.gerir'), adm = !!(state.user && state.user.admin);
  ['screens', 'campaigns', 'folders', 'contents', 'users'].forEach(function(coll) {
    const c = cur[coll], b = base[coll];
    Object.keys(c).forEach(function(id) {
      const n = c[id], o = b[id], obj = coll === 'users' ? (users.find(u=>u.id === id) || state.user) : null;
      if (!o) {
        if (coll === 'contents') return;
        const doc = Object.assign({}, n); if (coll === 'users' && obj && obj._pass)doc.pass = obj._pass;
        ops.push({op:'put', coll:coll, id:id, doc:doc}); return;
      }
      let keys = Object.keys(n).filter(k=>k !== 'id' && JSON.stringify(n[k]) !== JSON.stringify(o[k]));
      if (coll === 'screens' && !canPl)keys = keys.filter(k=>['order', 'limit', 'draft'].indexOf(k) < 0);
      if (coll === 'users' && !adm)keys = keys.filter(k=>['photo', 'notif', 'ui'].indexOf(k) > -1);
      const doc = Object.assign({}, n);
      if (coll === 'users' && obj && obj._pass && adm) {doc.pass = obj._pass; keys.push('pass');}
      if (keys.length)ops.push({op:'put', coll:coll, id:id, doc:doc, keys:keys});
    });
    if (coll === 'screens' || coll === 'campaigns' || coll === 'folders')Object.keys(b).forEach(function(id) {if (!c[id])ops.push({op:'del', coll:coll, id:id});});
  });
  extraOps.forEach(function(o) {ops.push(o);});
  return {ops:ops, cur:cur};
}
let saving = false, saveTimer = null, offlineSave = false, editSeq = 0;   // editSeq conta as gravações: uma resposta de estado pedida antes de uma gravação é antiga e não pode sobrepor-se
function queueSave() {if (!state.user) return; clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 0);}
async function saveNow() {
  if (!state.user) return;
  if (saving) {clearTimeout(saveTimer); saveTimer = setTimeout(saveNow, 150); return;}
  const d = diffOps(); if (!d.ops.length) return;
  saving = true; editSeq++;
  const mine = extraOps.slice();
  try {
    await api('POST', '/api/sync', {ops:d.ops});
    extraOps = extraOps.filter(o=>mine.indexOf(o) < 0);
    d.ops.forEach(function(o) {if (o.op === 'put' && o.coll === 'users') {const u = users.find(x=>x.id === o.id); if (u) delete u._pass;}});
    base = clone(d.cur); offlineSave = false;
  } catch (e) {
    if (e.status === 0) {offlineSave = true; toast('Sem ligação ao servidor. As alterações são enviadas quando a ligação voltar.');}
    else if (e.status !== 401) {
      extraOps = extraOps.filter(o=>mine.indexOf(o) < 0);
      toast(e.message); saving = false; await poll(true); return;
    }
  }
  saving = false;
}
async function flushSave() {
  for (let i = 0; i < 60; i++) {
    if (!saving) {await saveNow(); if (!saving && !diffOps().ops.length) return;}
    await sleep(100);
  }
}
const hasPending = ()=>saving || (state.user && diffOps().ops.length > 0);

function applyState(st) {
  tick();
  state.idleMin = st.idleMin || 0;
  const tk = encodeURIComponent(TOKEN || '');
  setArr(screens, st.screens.map(function(s) {s.order = s.order || []; s.draft = s.draft || null; s.loc = s.loc || {addr:'', lat:null, lng:null, env:'', pop:null}; return s;}));
  setArr(campaigns, st.campaigns.map(function(c) {
    c.start = parseISO(c.start); c.end = parseISO(c.end); c.sector = c.sector || ''; c.sales = c.sales || '';
    c.pauses = (c.pauses || []).map(function(p) {return {from:parseISO(p.from), to:p.to ? parseISO(p.to) : null};});
    c.items = (c.items || []).map(function(i) {return {f:i.f, h0:isNil(i.h0) ? null : i.h0, h1:isNil(i.h1) ? null : i.h1, d0:i.d0 ? parseISO(i.d0) : null, d1:i.d1 ? parseISO(i.d1) : null, ppm:i.ppm || 1, dur:i.dur || null};});
    return c;
  }));
  setArr(contents, st.contents.map(function(f) {if (f.type === 'Imagem')f.url = '/media/' + f.id + '?t=' + tk; else if (f.type === 'Vídeo' || f.type === 'HTML5')f.src = '/media/' + f.id + '?t=' + tk; return f;}));
  state.fichas = st.fichas || {};
  state.devices = st.devices || []; state.smtpReady = !!st.smtpReady; state.serverDisk = st.serverDisk || null; state.extBackup = st.extBackup || null; state.backupDisk = st.backupDisk || null;
  setArr(auditLog, (st.auditLog || [])); setArr(backups, (st.backups || [])); setArr(emailLog, (st.emailLog || []));
  setArr(folders, st.folders);
  setArr(bin, st.bin || []); state.clean = st.clean || state.clean;
  setArr(users, st.users.map(function(u) {u.until = u.until ? parseISO(u.until) : null; return u;}));
  const me = st.me; me.until = me.until ? parseISO(me.until) : null;
  state.user = users.find(u=>u.id === me.id) || me;
  alerts = st.alerts || [];
  screens.forEach(function(s) {if (s.proof)s.proof.localUntil = Date.now() + (s.proof.until - st.serverTime); s.proofLog = s.proofLog || [];});
  setArr(venues, Array.from(new Set(screens.map(s=>s.venue))).sort(function(a, b) {return a.localeCompare(b, 'pt');}));
  snapshot();
}
function loadUi() {
  const u = (state.user && state.user.ui) || {};
  state.dismissed = u.dismissed || {}; state.finalSeen = u.finalSeen || {}; state.finalDone = u.finalDone || {}; state.fitSeen = u.fitSeen || {}; state.cmode = u.cmode === 'list' ? 'list' : 'cards'; state.ccal = u.ccal === 'old' ? 'old' : 'new';
  state.fewMin = isNil(u.fewMin) ? 3 : u.fewMin;
}
const sigOf = st=>JSON.stringify(Object.assign({}, st, {serverTime:0, now:0}));
let lastSig = '', polling = false, pollStarted = false;
function typing() {const a = document.activeElement; return !!(a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && $('#view').contains(a));}
async function poll(force) {
  if (!state.user || polling) return;
  tick();
  if (!force && hasPending()) {if (offlineSave)queueSave(); return;}
  polling = true;
  const seq0 = editSeq;
  try {
    const st = await api('GET', '/api/state'), sig = sigOf(st);
    // se entretanto houve alterações (a guardar, por guardar ou já guardadas), esta resposta é de antes delas: usá-la apagava o que acabou de ser guardado
    const stale = saving || editSeq !== seq0 || hasPending();
    if (stale) {if (force && !typing())render();}
    else if (force || sig !== lastSig) {lastSig = sig; applyState(st); if (force || !typing())render();}
  } catch (e) {/* sem ação */}
  polling = false;
}
async function enter() {
  const st = await api('GET', '/api/state');
  lastSig = sigOf(st); applyState(st); loadUi();
  state.view = 'painel'; state.loginDrawn = false; state.loginMsg = ''; state.rows = {};
  render(); window.scrollTo(0, 0); calLoad();
  if (!pollStarted) {pollStarted = true; setInterval(function() {poll(false); if (Date.now() - calAt > 60000)calLoad();}, 15000);}
}
async function doLogin(kind, fd, err) {
  const body = {email:String(fd.get('email') || '').trim(), pass:String(fd.get('pass') || '')};
  if (kind === 'setup')body.name = String(fd.get('name') || '').trim();
  if (kind === 'login' && TRUST)body.trust = TRUST;
  if (!body.email || !body.pass) {err.textContent = 'Indique o e-mail e a palavra-passe.'; return;}
  try {
    const r = await api('POST', kind === 'setup' ? '/api/setup' : '/api/login', body);
    if (r.step === 'code') {state.l2 = {ch:r.ch}; loginStep('twofa'); return;}
    setToken(r.token); state.setup = false; await enter();
  } catch (e) {err.textContent = e.message;}
}
async function boot() {
  try {const s = await api('GET', '/api/status'); state.setup = !!s.setup;} catch (e) {state.loginMsg = 'Sem ligação ao servidor.';}
  if (TOKEN && !state.setup) {try {await enter(); return;} catch (e) {if (e.status !== 401)state.loginMsg = e.message;}}
  render();
}
function copyText(t) {
  try {if (navigator.clipboard && navigator.clipboard.writeText) {navigator.clipboard.writeText(t).then(function() {toast('Copiado.');}, function() {toast('Não foi possível copiar.');}); return;}} catch (e) {/* sem ação */}
  const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
  try {document.execCommand('copy'); toast('Copiado.');} catch (e) {toast('Não foi possível copiar.');}
  ta.remove();
}

/* ---------- a sessão termina por inatividade ---------- */
const IDLE_DEF = 15;
let lastAct = Date.now(), idleWarned = false, idleBusy = false;
const idleMin = function() {return +state.idleMin || IDLE_DEF;};
function markActive() {lastAct = Date.now(); idleWarned = false;}
['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function(ev) {document.addEventListener(ev, markActive, {capture:true, passive:true});});
function idleCheck() {
  if (!state.user || idleBusy) return;
  if (state.up) {lastAct = Date.now(); return;}      // a carregar ficheiros conta como atividade
  const left = idleMin() * 60000 - (Date.now() - lastAct);
  if (left <= 0) {idleBusy = true; idleOut();}
  else if (left <= 60000 && !idleWarned) {idleWarned = true; toast('A sessão termina dentro de 1 minuto por inatividade. Carregue numa tecla ou toque no ecrã para continuar.');}
}
setInterval(idleCheck, 5000);

function idleOut() {
  flushSave().then(function() {
    api('POST', '/api/logout', {}).catch(function() {});
    sessionLost('A sessão terminou por inatividade (' + idleMin() + ' minutos). Entre outra vez.'); idleBusy = false; lastAct = Date.now();
  });
}
/* ---------- actions ---------- */
function guard(p) {if (can(p)) return true; toast('Não tem permissão para esta ação.'); return false;}
/* ---------- pesquisa global (Cmd+K) ---------- */
function gSearchRes(q) {
  const n = normQ(q), has = (...v)=>v.some(x=>normQ(x).indexOf(n) > -1);
  const out = [];
  if (!n) return '<div class="empty">Escreva o nome de um ecrã, campanha ou conteúdo.</div>';
  const sc = can('ecras.ver') ? screens.filter(x=>has(x.id, x.venue, x.spot, x.city)).slice(0, 6) : [];
  const cp = can('campanhas.ver') ? campaigns.filter(c=>has(c.name, c.client, c.id)).slice(0, 6) : [];
  const ct = can('conteudos.ver') ? contents.filter(f=>has(f.name)).slice(0, 6) : [];
  if (sc.length) out.push('<h3>Ecrãs</h3>' + sc.map(x=>'<button class="gr" data-a="open-screen" data-id="' + x.id + '">' + ic('monitor') + '<span class="grow"><div class="t">' + esc(x.venue + ' · ' + x.spot) + '</div><div class="s">' + esc(x.id + ' · ' + x.city) + '</div></span>' + statusPill(x.status) + '</button>').join(''));
  if (cp.length) out.push('<h3>Campanhas</h3>' + cp.map(c=>'<button class="gr" data-a="edit-camp" data-id="' + c.id + '">' + ic('calendar') + '<span class="grow"><div class="t">' + esc(c.name) + '</div><div class="s">' + esc(c.client + ' · ' + statusOf(c)) + '</div></span></button>').join(''));
  if (ct.length) out.push('<h3>Conteúdos</h3>' + ct.map(f=>'<button class="gr" data-a="content-view" data-id="' + f.id + '">' + ic('film') + '<span class="grow"><div class="t">' + esc(f.name) + '</div><div class="s">' + esc(f.type + ' · ' + f.res) + '</div></span></button>').join(''));
  return out.join('') || '<div class="empty">Nada encontrado para «' + esc(q) + '».</div>';
}
function gSearch() {
  if (!state.user) return;
  modal('<div class="modal-h"><h2>Pesquisar</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><div class="search" style="max-width:none;flex:none"><span>' + ic('search') + '</span><input id="gq" type="search" placeholder="Ecrã, campanha ou conteúdo" autocomplete="off" aria-label="Pesquisar"></div><div class="gres" id="gres">' + gSearchRes('') + '</div></div>');
  const i = $('#gq'); if (!i) return; i.focus();
  i.addEventListener('input', function() {$('#gres').innerHTML = gSearchRes(i.value);});
  i.addEventListener('keydown', function(e) {
    const b = Array.prototype.slice.call($('#gres').querySelectorAll('.gr'));
    if (e.key === 'Enter' && b[0]) {e.preventDefault(); b[0].click();}
    if (e.key === 'ArrowDown' && b[0]) {e.preventDefault(); b[0].focus();}
  });
  $('#gres').addEventListener('keydown', function(e) {
    const b = Array.prototype.slice.call($('#gres').querySelectorAll('.gr')), k = b.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && k < b.length - 1) {e.preventDefault(); b[k + 1].focus();}
    if (e.key === 'ArrowUp') {e.preventDefault(); if (k > 0)b[k - 1].focus(); else i.focus();}
  });
}
document.addEventListener('keydown', function(e) {
  if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === 'k') {e.preventDefault(); gSearch();}
});
/* «Marcar todos» passa a «Desmarcar todos» quando os ecrãs que aparecem já estão todos marcados (só conta os ecrãs, nunca o «É o spot da Enif») */
function upAllSync(g) {
  const b = g && g.querySelector('[data-a="up-all"]'), rows = g ? Array.from(g.querySelectorAll('input[name^="us"]:not([disabled])')) : [];
  if (b)b.textContent = rows.length && rows.every(i=>i.checked) ? 'Desmarcar todos' : 'Marcar todos';
}
const upAllLabel = x=>{const ok = screens.filter(z=>fitOf(x, z).ok), ch = x.screens || screens.map(z=>z.id); return ok.length && ok.every(z=>ch.indexOf(z.id) > -1) ? 'Desmarcar todos' : 'Marcar todos';};
document.addEventListener('change', function(e) {const g = e.target.closest && e.target.closest('[data-up]'); if (g && /^us/.test(e.target.name || ''))upAllSync(g);});
var prepT = 0;
document.addEventListener('change', function(e) {
  const f = e.target.closest && e.target.closest('form[data-form="proof"]');
  if (!f || e.target.name !== 'file') return;
  clearTimeout(prepT);
  prepT = setTimeout(function() {
    const ids = Array.from(f.querySelectorAll('input[name="file"]:checked')).map(function(x) {return x.value;});
    if (!ids.length || ids.length > 2) return;
    api('POST', '/api/screens/' + encodeURIComponent(f.dataset.id) + '/proof/prep', {files: ids}).catch(function() {});
  }, 400);
});
const actions = {
  'clear-filters':function() {state.filter = 'todos'; state.q = ''; state.limit = 10; render();},
  'hint-one':function(t) {
    const h = document.getElementById(t.getAttribute('data-h')); if (!h) return;
    const on = h.classList.toggle('hx-off') === false;
    t.setAttribute('aria-label', on ? 'Ocultar explicação' : 'Ver explicação'); t.title = on ? 'Ocultar explicação' : 'Ver explicação'; t.setAttribute('aria-expanded', on ? 'true' : 'false');
  },
  'pick-more':function(t) {
    const pk = t.parentNode.querySelector('.picker'); if (!pk) return;
    const on = pk.classList.toggle('all'), n = +t.dataset.n;
    t.textContent = on ? 'Esconder os ecrãs que não servem' : 'Mostrar também ' + (n === 1 ? 'o ecrã que não serve' : 'os ' + n + ' ecrãs que não servem');
  },
  gsearch:function() {gSearch();},
  nav:function(t) {state.view = t.dataset.v; state.logLimit = 10; closeModal(); render(); window.scrollTo(0, 0);},
  close:function() {closeModal();},
  'content-view':function(t) {
    const x = contents.find(c=>c.id === t.dataset.id); if (!x) return;
    const media = x.type === 'Vídeo' && x.src ? '<video class="prev-media" src="' + x.src + '" controls autoplay playsinline></video>'
      : (x.type === 'Imagem' && x.url ? '<img class="prev-media" src="' + x.url + '" alt="' + esc(x.name) + '">'
        : (x.type === 'HTML5' && x.src ? '<iframe class="prev-media" src="' + x.src + '" sandbox="allow-scripts" title="' + esc(x.name) + '"></iframe>' : '<p class="muted">Não há pré-visualização para este conteúdo na demonstração.</p>'));
    modal('<div class="modal-h"><div><h2>' + esc(x.name) + '</h2><p class="muted">' + esc(x.type + ' · ' + x.res + (x.dur ? ' · ' + x.dur : '') + ' · ' + x.size) + '</p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + qBox(x, 'card') + (x.safe && can('conteudos.gerir') ? '<p class="hint">Convertido automaticamente para abrir melhor nos ecrãs (sem som), porque falhava ao arrancar. O original (' + esc(x.origSize || '') + ') está guardado. <button class="linklike" data-a="content-orig" data-id="' + x.id + '">Voltar ao original</button></p>' : '') + media + '</div>');
  },
  'content-orig':function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = contents.find(c=>c.id === t.dataset.id); if (!x || !x.safe) return;
    api('POST', '/api/contents/original', {id:x.id}).then(function() {toast('Voltou ao original. Este vídeo não volta a ser convertido sozinho.'); closeModal(); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'q-ign':function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = fileById(t.dataset.id); if (!x) return;
    x.qIgn = !x.qIgn;
    audit(x.qIgn ? 'Ignorou o aviso de qualidade do vídeo' : 'Voltou a mostrar o aviso de qualidade do vídeo', x.name);
    toast(x.qIgn ? 'Aviso ignorado. Só aparece aqui, no cartão do vídeo.' : 'O aviso voltou a aparecer.');
    render();
    const h2 = document.querySelector('#modal-root h2');
    if (h2 && h2.textContent === 'Atenção à qualidade')qualityModal(qList.map(fileById).filter(Boolean)); else actions['content-view'](t);
  },
  cwarn:function() {state.cwarn = !state.cwarn; render();},
  backdrop:function(t, e) {if (e.target === t)closeModal();},
  'open-screen':function(t) {if (guard('ecras.ver'))screenModal(t.dataset.id);},
  'alert-grp':function(t, e) {if (e && e.target.closest('[data-a="grp-resolve"]')) return; alertGrpModal(t.dataset.t);},
  'grp-resolve':function(t, e) {
    if (!guard('alertas.resolver')) return; if (e)e.stopPropagation();
    const ty = t.dataset.t; resolveAlerts(shownAlerts().filter(a=>grpType(a) === ty));
    toast('Avisos marcados como resolvidos.'); render();
  },
  'grp-resolve-one':function(t) {
    if (!guard('alertas.resolver')) return;
    resolveAlerts(alerts.filter(a=>a.id === t.dataset.id));
    toast('Aviso marcado como resolvido.'); render(); alertGrpModal(t.dataset.t);
  },
  'resolve-alert':function(t) {if (!guard('alertas.resolver')) return; resolveAlerts(alerts.filter(a=>a.id === t.dataset.id)); toast('Alerta marcado como resolvido.'); render();},
  'resolve-screen':function(t) {if (!guard('alertas.resolver')) return; alerts.filter(a=>a.screen === t.dataset.id).forEach(a=>extraOps.push({op:'del', coll:'alerts', id:a.id})); alerts = alerts.filter(a=>a.screen !== t.dataset.id); closeModal(); toast('Alertas do ecrã resolvidos.'); render();},
  health:function(t) {api('GET', '/api/screens/' + encodeURIComponent(t.dataset.id) + '/saude').then(function(h) {healthCache[t.dataset.id] = h; healthModal(t.dataset.id, h);}).catch(function(e) {toast('Não foi possível carregar a saúde do ecrã: ' + e.message);});},
  fails:function(t) {const id = t.dataset.id, d = t.closest('details'); api('GET', '/api/screens/' + encodeURIComponent(id) + '/falhas').then(function(j) {failsState[id] = j; swapFails(id, d);}).catch(function(e) {toast('Não foi possível carregar as falhas: ' + e.message); swapFails(id, d);});},
  'fails-hide':function(t) {delete failsState[t.dataset.id]; swapFails(t.dataset.id, t.closest('details'));},
  restart:function(t) {if (!guard('ecras.gerir')) return; closeModal(); api('POST', '/api/screens/' + encodeURIComponent(t.dataset.id) + '/restart', {}).then(function() {toast('Pedido de reinício enviado a ' + t.dataset.id + '. O player reinicia em instantes.');}).catch(function(e) {toast(e.message);});},
  copy:function(t) {copyText(t.dataset.t || '');},
  'forgot-open':function() {loginStep('forgot');},
  'login-back':function() {state.rec = null; state.l2 = null; renderLogin();},
  'my-pass':function() {myPassModal();},
  'gen-pass':function() {
    const i = $('#u-pass'); if (!i) return;
    const al = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789', a = new Uint8Array(14);
    try {crypto.getRandomValues(a);} catch (e) {for (let k = 0; k < 14; k++)a[k] = Math.floor(Math.random() * 256);}
    i.type = 'text'; i.value = Array.prototype.map.call(a, b=>al[b % al.length]).join(''); i.select();
    toast('Palavra-passe gerada. Copie-a antes de guardar e entregue-a à pessoa.');
  },
  'rec-save':function() {
    const v = String(($('#sec-rec') || {}).value || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {toast('Indique um e-mail válido.'); return;}
    api('POST', '/api/me/recovery', {email:v}).then(function(r) {recModal(r.ch, v);}).catch(function(e) {toast(e.message);});
  },
  'dev-remove':function(el) {
    const id = el.dataset.id;
    api('POST', '/api/me/devices/remove', {id:id}).then(function() {if (id === TID)setTrust(null); toast('Dispositivo removido: da próxima vez pede o código.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'dev-clear':function() {
    api('POST', '/api/me/devices/clear', {}).then(function() {setTrust(null); toast('Todos os dispositivos removidos.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'twofa-toggle':function() {
    const me = state.user, on = !me.twoFA;
    if (me.mfa) {toast('A verificação em dois passos é obrigatória para a sua conta.'); return;}
    api('POST', '/api/me/twofa', {on:on}).then(function() {if (!on)setTrust(null); toast(on ? 'Verificação em dois passos ligada. Na próxima entrada pedimos um código.' : 'Verificação em dois passos desligada.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'backup-now':function() {
    toast('A fazer a cópia…');
    api('POST', '/api/backup-now', {}).then(function(r) {toast('Cópia de segurança concluída (' + String(r.mb).replace('.', ',') + '\u00A0MB).'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'audit-csv':function() {dlApi('/api/audit.csv', 'registo-de-auditoria-' + iso(today) + '.csv').then(function() {toast('Registo guardado.');}).catch(function(e) {toast(e.message);});},
  'mail-f-clear':function() {state.mailF = {camp:'all', st:'all', from:'', to:''}; render();},
  'mail-detail':function(t) {mailModal(t.dataset.id);},
  'mail-retry':function(t) {closeModal(); toast('A enviar de novo…'); api('POST', '/api/emails/' + encodeURIComponent(t.dataset.id) + '/retry', {}).then(function() {toast('Novo envio feito. Veja o resultado na lista.'); return poll(true);}).catch(function(e) {toast(e.message);});},
  'mail-pdf':function(t) {const e = emailLog.find(x=>x.id === t.dataset.id); if (e)dlApi('/api/emails/' + encodeURIComponent(e.id) + '/file', e.file).catch(function(x) {toast(x.message);});},
  'mail-csv':function(t) {mailCsv(t.dataset.id);},
  'sync-now':function(t) {
    if (!(can('ecras.gerir') || can('playlist.gerir'))) {guard('playlist.gerir'); return;}
    const x = screens.find(z=>z.id === t.dataset.id); if (!x) return;
    toast('A enviar a programação a ' + x.id + '…');
    flushSave().then(function() {return api('POST', '/api/screens/' + encodeURIComponent(x.id) + '/sync-now', {});}).then(function() {toast('Pedido enviado. ' + x.id + ' atualiza no próximo contacto (menos de um minuto).' + (x.draft ? ' As alterações por enviar ficam de fora.' : ''));}).catch(function(e) {toast(e.message);});
  },
  'live-shot':function(t) {
    if (!guard('ecras.ver')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    const tok = ++lsTok, alive = ()=>tok === lsTok && !!$('#ls-box');
    const shell = (body, foot)=>modal('<div class="modal-h"><div><h2>Ver agora</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · <span class="mono">' + s.id + '</span></p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><div id="ls-box">' + body + '</div></div><div class="modal-f">' + foot + '</div>');
    const again = '<button class="btn ghost" data-a="live-shot" data-id="' + s.id + '">Tentar outra vez</button><button class="btn primary" data-a="close">Fechar</button>';
    shell('<p class="muted" id="ls-msg" style="text-align:center;padding:36px 0">A pedir uma imagem ao ecrã… pode demorar até 15 segundos.</p>', '<button class="btn primary" data-a="close">Fechar</button>');
    (async function() {
      let req;
      try {req = (await api('POST', '/api/screens/' + encodeURIComponent(s.id) + '/snap', {})).req;} catch (e) {if (alive())shell('<p class="hint" style="text-align:center;padding:30px 0">' + esc(e.message) + '</p>', again); return;}
      for (let i = 0; i < 30 && alive(); i++) {
        await new Promise(r=>setTimeout(r, 2000)); if (!alive()) return;
        let v; try {v = await api('GET', '/api/screens/' + encodeURIComponent(s.id) + '/snap?req=' + req);} catch (e) {continue;}
        if (v.state === 'ok') {
          const c = campaigns.find(x=>x.id === v.cid), src = 'data:image/jpeg;base64,' + v.jpg, hh = new Date(v.ts).toLocaleTimeString('pt-PT', {hour:'2-digit', minute:'2-digit', second:'2-digit'});
          shell('<div class="pv-wrap"><img alt="Imagem do ecrã" src="' + src + '" style="display:block;max-width:100%;max-height:46vh;margin:0 auto;border-radius:10px;background:#0b0f1a"></div><p class="hint" style="margin-top:10px;text-align:center">A passar agora: <b>' + esc(c ? c.name : (v.cid || '')) + '</b>' + (v.name ? ' · ' + esc(v.name) : '') + ' · imagem das ' + hh + '</p>'
            + (v.black ? '<p class="hint" style="margin-top:6px;text-align:center">A imagem veio toda preta. Pode ser um quadro preto do vídeo, ou o PC não deixar copiar a imagem. Tire outra para confirmar.</p>' : ''),
            '<button class="btn ghost" data-a="live-shot" data-id="' + s.id + '">Tirar outra</button><a class="btn" style="text-decoration:none;color:inherit" download="' + esc(s.id) + '-' + hh.replace(/:/g, '') + '.jpg" href="' + src + '">Guardar imagem</a><button class="btn primary" data-a="close">Fechar</button>');
          return;
        }
        if (v.state === 'fail' || v.state === 'none') {shell('<p class="hint" style="text-align:center;padding:30px 0">' + esc(v.why || 'O ecrã não respondeu.') + '</p>', again); return;}
      }
      if (alive())shell('<p class="hint" style="text-align:center;padding:30px 0">O ecrã não respondeu a tempo. Pode estar sem internet ou a reiniciar.</p>', again);
    })();
  },
  'restart-pc':function(t) {
    if (!guard('ecras.reiniciar')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    modal('<div class="modal-h"><h2>Reiniciar o PC</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Reiniciar o PC do ecrã <b>' + esc(s.venue) + ' · ' + esc(s.spot) + '</b> (' + s.id + ')?</p><p class="muted" style="margin-top:6px">O PC reinicia logo, em poucos segundos. O ecrã fica sem imagem durante cerca de 2 a 3 minutos e depois volta sozinho. Só funciona se o PC estiver ligado e com internet. Fica registado quem pediu.</p></div><div class="modal-f"><button class="btn" data-a="restart-pc-ok" data-id="' + s.id + '" style="color:var(--bad)">Sim, reiniciar o PC</button><button class="btn primary" data-a="close">Cancelar</button></div>');
  },
  'restart-pc-ok':function(t) {
    if (!guard('ecras.reiniciar')) return;
    closeModal(); api('POST', '/api/screens/' + encodeURIComponent(t.dataset.id) + '/restart-pc', {}).then(function() {toast('Pedido enviado a ' + t.dataset.id + '. O PC reinicia em poucos segundos e o ecrã volta sozinho em 2 a 3 minutos.');}).catch(function(e) {toast(e.message);});
  },
  'screen-test':function(t) {
    if (!guardAdm()) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    api('POST', '/api/screens/' + encodeURIComponent(s.id) + '/test', {}).catch(function(e) {toast(e.message);});
    const ar = pvAspect(s), arr = (a, st)=>'<span style="position:absolute;' + st + ';font-size:clamp(18px,5vw,44px);color:#fff;line-height:1">' + a + '</span>';
    modal('<div class="modal-h"><div><h2>Teste no ecrã</h2><p class="muted">' + esc(s.venue) + ' · ' + esc(s.spot) + ' · <span class="mono">' + s.id + '</span></p></div><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">'
      + '<p class="muted" style="margin-bottom:10px">É isto que o ecrã está a mostrar agora, durante <b id="tst-n">30</b> s, e depois volta às campanhas. No ecrã real confirme: a seta «TOPO» está mesmo em cima, as quatro setas dos cantos estão visíveis e a moldura não é cortada.</p>'
      + '<div class="pv-wrap"><div class="pv-stage" style="aspect-ratio:' + ar[0] + '/' + ar[1] + ';width:min(100%,' + (46 * ar[0] / ar[1]).toFixed(1) + 'vh);background:#0b0f1a;position:relative;border:6px solid #fff;box-sizing:border-box">'
      + arr('↖', 'left:6px;top:6px') + arr('↗', 'right:6px;top:6px') + arr('↙', 'left:6px;bottom:6px') + arr('↘', 'right:6px;bottom:6px')
      + '<div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center;color:#fff;font-weight:700;line-height:1.3"><div><div style="font-size:clamp(12px,3vw,22px);opacity:.8">▲ TOPO ▲</div><div style="font-size:clamp(16px,4vw,32px);margin-top:6px">' + esc(s.id) + '</div><div style="font-size:clamp(11px,2.4vw,18px);opacity:.8;margin-top:4px">' + esc(resTxt(s)) + '</div></div></div></div></div>'
      + '<p class="hint" style="margin-top:10px">Se a imagem está de lado, rode o ecrã nas definições de Visualização do Windows. Se há margens cortadas, mude o «Ajuste do vídeo».</p></div><div class="modal-f"><button class="btn primary" data-a="close">Fechar</button></div>');
    let n = 30; pvStop();
    pvTimer = setInterval(function() {const e = $('#tst-n'); if (!e) {pvStop(); return;}n--; if (n <= 0) {pvStop(); closeModal(); toast('Teste terminado. O ecrã voltou às campanhas.'); return;}e.textContent = n;}, 1000);
    toast('Teste enviado a ' + s.id + '. Aparece no ecrã em menos de um minuto.');
  },
  'del-camp':function(t) {
    if (!guardAdm()) return;
    const c = campById(t.dataset.id); if (!c) return;
    modal('<div class="modal-h"><h2>Eliminar campanha</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Eliminar a campanha <b>' + esc(c.name) + '</b> (' + esc(c.client) + ')?</p><p class="muted" style="margin-top:6px">Deixa de passar em todos os ecrãs e sai do calendário e dos relatórios, incluindo as passagens já registadas. O relatório final ao comercial deixa de ser enviado. Os conteúdos não são apagados. Não dá para desfazer. Se só quer parar por uns dias, use «Pausar campanha».</p></div><div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="del-camp-ok" data-id="' + c.id + '" style="background:var(--bad);border-color:var(--bad)">Eliminar campanha</button></div>');
  },
  'del-camp-ok':function(t) {
    if (!guardAdm()) return;
    const i = campaigns.findIndex(x=>x.id === t.dataset.id); if (i < 0) return;
    const c = campaigns[i]; campaigns.splice(i, 1);
    campaigns.forEach(function(k) {if (k.share && campaigns.filter(z=>z.share === k.share).length < 2) {k.share = null; k.gmin = null;}});
    screens.forEach(function(s) {
      if (s.order)s.order = s.order.filter(id=>id !== c.id);
      if (s.draft && s.draft.order)s.draft.order = s.draft.order.filter(id=>id !== c.id);
    });
    audit('Eliminou a campanha', c.name);
    closeModal(); toast('Campanha «' + c.name + '» eliminada.'); render();
  },
  'del-screen':function(t) {
    if (!guardAdm()) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    modal('<div class="modal-h"><h2>Eliminar ecrã</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Eliminar o ecrã <b>' + esc(s.venue) + ' · ' + esc(s.spot) + '</b> (' + s.id + ')?</p><p class="muted" style="margin-top:6px">Deixa de aparecer na lista e de receber campanhas, e o player deste ecrã deixa de funcionar. As campanhas e os conteúdos não são apagados. Não dá para desfazer.</p></div><div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="del-screen-ok" data-id="' + s.id + '" style="background:var(--bad);border-color:var(--bad)">Eliminar ecrã</button></div>');
  },
  'del-screen-ok':function(t) {
    if (!guardAdm()) return;
    const i = screens.findIndex(x=>x.id === t.dataset.id); if (i < 0) return;
    const s = screens[i]; screens.splice(i, 1);
    contents.forEach(function(f) {if (f.screens)f.screens = f.screens.filter(id=>id !== s.id);});
    alerts = alerts.filter(a=>a.screen !== s.id);
    if (state.repScreens)state.repScreens.delete(s.id);
    audit('Eliminou o ecrã', s.id + ' · ' + s.venue);
    closeModal(); toast('Ecrã ' + s.id + ' eliminado.'); render();
  },
  filter:function(t) {state.filter = t.dataset.f; state.limit = 10; render();},
  more:function() {state.limit = 1e9; drawScreenList();},
  less:function() {state.limit = 10; drawScreenList();},
  'new-screen':function() {if (guardAdm())newScreenModal();},
  'new-camp':function() {if (guard('campanhas.gerir'))campModal();},
  'edit-camp':function(t) {campModal(t.dataset.id);},
  'camp-tab':function(t) {state.ctab = t.dataset.t; render();},
  'av-day':function(t) {const d = +t.dataset.d, b = dOf(state.av.d) || today; state.av.d = iso(d === 0 ? today : addDays(b, d)); render();},
  mday:function(t) {if (!window.matchMedia('(max-width: 760px)').matches) return; state.mday = t.dataset.d; render();},
  mweek:function(t) {const w = +t.dataset.w; state.mexp = w < 0 ? null : w; render();},
  cspan:function(t) {state.cspan = t.dataset.s === 'mes' ? 'mes' : 'sem'; render();},
  month:function(t) {state.mexp = null; const d = +t.dataset.d; state.cmonth = d === 0 ? 0 : state.cmonth + d; render();},
  week:function(t) {const d = +t.dataset.d; state.week = d === 0 ? 0 : state.week + d; render();},
  'poi-calc':function(t) {
    const c = parseCoords(String(($('#pf-maps') || {}).value || '')), res = $('#poi-res'), hid = $('#pf-poi');
    if (!c) {if (res)res.textContent = 'Indique primeiro as coordenadas ou o link do Google Maps.'; return;}
    if (res)res.textContent = 'A consultar o mapa…';
    t.disabled = true;
    api('POST', '/api/poi', {lat:c[0], lng:c[1]}).then(function(p) {
      t.disabled = false;
      if (hid)hid.value = JSON.stringify(p);
      if (res)res.textContent = poiTxt(p) + ' → ' + (poiFactor(p) >= 1 ? '+' : '−') + Math.round(Math.abs(poiFactor(p) - 1) * 100) + ' % na estimativa';
    }).catch(function(e) {
      t.disabled = false;
      if (res)res.textContent = e.message;
    });
  },
  'proof-open':function(t) {proofModal(t.dataset.id);},
  'proof-stop':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    api('POST', '/api/screens/' + encodeURIComponent(s.id) + '/proof/stop', {}).then(function() {toast('Comprovativo terminado. O ecrã ' + s.id + ' voltou ao normal.'); return poll(true);}).then(function() {reopenScreen(s.id);}).catch(function(e) {toast(e.message);});
  },
  'cal-open':function(t) {state.calOpen[t.dataset.id] = !state.calOpen[t.dataset.id]; render();},
  'cal-read':function(t) {api('POST', '/api/calendar/read', {id:t.dataset.id}).then(function(r) {state.cal = r; render();}).catch(function(e) {toast(e.message);});},
  dismiss:function(t) {if (!guard('campanhas.gerir')) return; state.dismissed[t.dataset.id] = true; render();},
  'ign-issue':function(t) {
    if (!guard('campanhas.gerir')) return;
    state.dismissed[t.dataset.k] = true; reopenScreen(t.dataset.id); render();
  },
  'fit-hide':function(t) {state.dismissed['fitoff-' + t.dataset.id] = true; reopenScreen(t.dataset.id); render();},
  'fit-show':function(t) {delete state.dismissed['fitoff-' + t.dataset.id]; reopenScreen(t.dataset.id); render();},
  'ign-reset':function(t) {
    if (!guard('campanhas.gerir')) return;
    Object.keys(state.dismissed).forEach(function(k) {if (k.indexOf('iss-' + t.dataset.id + '-') === 0) delete state.dismissed[k];});
    reopenScreen(t.dataset.id); render();
  },
  notifs:function() {notifModal('in');},
  'notif-tab':function(t) {notifModal(t.dataset.t);},
  'notif-clear':function() {np(state.user).inbox = []; notifModal('in'); render();},
  'notif-enable':function() {
    try {
      const r = Notification.requestPermission(function() {notifModal('pref');});
      if (r && r.then)r.then(function() {notifModal('pref');}, function() {notifModal('pref');});
    } catch (e) {notifModal('pref');}
  },
  'push-on':function() {pushEnable();},
  'push-off':function() {pushDisable();},
  'push-test':function() {pushTest();},
  'notif-test':async function() {
    const n = np(state.user), now = Date.now(), ch = [];
    const d = deskNotify('Enif DOOH', 'Notificação de teste. Está tudo a funcionar.', 'teste-' + now);
    if (d)ch.push('computador');
    if (n.email || state.user.email) {
      try {await api('POST', '/api/notif/test', {}); n.sent.unshift({ch:'email', to:n.email || state.user.email, title:'Notificação de teste', t:now}); ch.push('e-mail');}
      catch (e) {toast('O e-mail de teste falhou: ' + e.message);}
    }
    toast(ch.length ? 'Teste enviado por: ' + ch.join(', ') + '.' : 'Teste feito, mas nenhum canal está pronto. Ative o computador ou indique o e-mail.');
    if (state.notifTab === 'out' || state.notifTab === 'pref')notifModal(state.notifTab);
  },
  'play-view':function(t) {playMode = t.dataset.m; render();},
  'exp-all':function() {document.querySelectorAll('#modal-root .exp-camp input[name=ef], #modal-root .exp-camp input[name=ec]').forEach(function(i) {i.checked = true;}); document.querySelectorAll('#modal-root .exp-camp').forEach(expSync); const fx = document.querySelector('#modal-root form[data-form=export]'), cc = $('#exp-camp-cnt'); if (fx && cc)cc.textContent = expCampLive(fx);},
  'exp-none':function() {document.querySelectorAll('#modal-root .exp-camp input[name=ef], #modal-root .exp-camp input[name=ec]').forEach(function(i) {i.checked = false; i.indeterminate = false;}); document.querySelectorAll('#modal-root .exp-camp').forEach(expSync); const fx = document.querySelector('#modal-root form[data-form=export]'), cc = $('#exp-camp-cnt'); if (fx && cc)cc.textContent = expCampLive(fx);},
  'lim-toggle':function(t) {const k = t.dataset.k; if (limOpen.has(k))limOpen.delete(k); else limOpen.add(k); limitRows();},
  'camp-pause':function(t) {
    if (!guard('campanhas.gerir')) return;
    const c = campById(t.dataset.id); if (!c) return;
    const p = openPause(c);
    if (p) {
      if (p.from >= today)c.pauses.splice(c.pauses.indexOf(p), 1); else p.to = addDays(today, -1);
      audit('Retomou a campanha', c.name); closeModal(); render(); toast('«' + c.name + '» retomada.');
    } else {
      (c.pauses = c.pauses || []).push({from:today, to:null});
      audit('Pausou a campanha', c.name); closeModal(); render(); toast('«' + c.name + '» em pausa. Não passa em nenhum ecrã até a retomar.');
    }
  },
  noend:function() {
    const on = $('#c-noend').value !== '1', inp = $('#c-end'), box = $('#c-end-open');
    $('#c-noend').value = on ? '1' : '';
    $('#c-noend-btn').textContent = on ? 'Definir fim' : 'Sem fim';
    if (on) {inp.hidden = true; if (!box)inp.insertAdjacentHTML('beforebegin', '<div class="noend-box" id="c-end-open">Sem fim: passa até ser terminada.</div>');}
    else {inp.hidden = false; if (box)box.remove();}
  },
  extend:function(t) {
    if (!guard('campanhas.gerir')) return;
    const c = campById(t.dataset.id); if (!c || c.noEnd) return;
    c.end = addDays(c.end, 7); toast('«' + c.name + '» prolongada até ' + dShort.format(c.end) + '.'); render();
  },
  'final-report':function(t) {
    const c = campById(t.dataset.id); if (!c) return;
    state.repCamp = c.id; state.repFile = 'all'; state.repScreens = null; state.logLimit = 10;
    state.custom = {from:c.start, to:c.end > today ? today : c.end};
    state.finalDone[c.id] = true; state.view = 'relatorios'; render(); window.scrollTo(0, 0);
    toast('Relatório de «' + c.name + '» pronto. Exporte em PDF quando quiser.');
  },
  'apply-opt':function(t) {
    if (!guard('campanhas.gerir')) return;
    const g = suggestions().find(s=>s.id === t.dataset.id);
    if (g) {const dl = g.b.h0 - g.c.h0; g.c.items.forEach(function(i) {if (!isNil(i.h0))i.h0 += dl; if (!isNil(i.h1))i.h1 += dl; if (i.ivs)i.ivs = i.ivs.map(v=>[v[0] + dl, v[1] + dl]);}); g.c.h0 = g.b.h0; g.c.h1 = g.b.h1; toast('«' + g.c.name + '» passa para ' + hrs(g.c.h0, g.c.h1) + '.'); render();}
  },
  'iv-add':function(t) {
    const bx = t.closest('.iv-box'), ls = bx && bx.querySelector('.iv-list'); if (!ls || ls.children.length >= IV_MAX) return;
    const d = bx.dataset, camp = bx.parentNode && bx.parentNode.id === 'c-ivs', last = ls.lastElementChild, e = last ? last.querySelectorAll('select') : [], lo = e.length ? +e[1].value : NaN;
    const a = camp && !isNaN(lo) && lo < 22 ? lo + 1 : (camp ? 19 : null), b = a === null ? null : Math.min(24, a + 2);
    ls.insertAdjacentHTML('beforeend', ivRow(d.n0, d.n1, a, b, d.b0, d.b1, d.lab));
    ivSync(bx);
  },
  'iv-del':function(t) {
    const bx = t.closest('.iv-box'), ls = bx && bx.querySelector('.iv-list'), r = t.closest('.iv-row'); if (!ls || !r || ls.children.length < 2) return;
    r.remove(); ivSync(bx);
  },
  'ai-window':function() {
    const a = $('#c-ivs select[name=h0]'), b = $('#c-ivs select[name=h1]'); if (!a || !b) return;
    if (document.querySelectorAll('#c-ivs .iv-row').length > 1) {$('#ai-msg').textContent = 'A sugestão da IA só funciona com um intervalo de horas. Remova os outros para a usar.'; return;}
    const len = Math.max(1, (+b.value) - (+a.value));
    let bh = 0, bv = -1;
    for (let h = 0; h + len <= 24; h++) {const v = sumH(h, h + len); if (v > bv) {bv = v; bh = h;}}
    a.value = bh; b.value = bh + len;
    $('#ai-msg').textContent = 'Das ' + bh + 'h às ' + (bh + len) + 'h passa ' + Math.round(bv / TOTAL * 100) + ' % da afluência do dia. Ajuste se o cliente exigir outro horário.';
  },
  'pick-files':function() {if (guard('conteudos.gerir'))$('#file-input').click();},
  'up-all':function(t) {
    const g = document.querySelector('#modal-root [data-up="' + t.dataset.i + '"]'); if (!g) return;
    const rows = Array.from(g.querySelectorAll('input[name^="us"]:not([disabled])')), on = !(rows.length && rows.every(i=>i.checked));
    rows.forEach(i=>{i.checked = on;});
    g.querySelectorAll('.vhead input:not([disabled])').forEach(i=>{i.checked = on;});
    upAllSync(g);
  },
  'up-cancel':function() {pendUp = null; closeModal();},
  'toggle-house':function(t) {
    if (!guard('conteudos.gerir')) return;
    if (!isAdm()) {toast('Só o administrador pode fazer isto.'); return;}
    const x = fileById(t.dataset.id); if (!x) return;
    if (!x.house) {const z = houseFull(x, x.screens); if (z) {toast('O ecrã ' + z.id + ' (' + z.venue + ') já tem ' + HOUSE_MAX + ' spots da Enif. Deixe de usar um deles antes de escolher outro.'); return;}}
    x.house = !x.house; audit(x.house ? 'Marcou como spot da Enif' : 'Deixou de ser spot da Enif', x.name);
    toast(x.house ? '«' + x.name + '» passa a ser spot da Enif.' : '«' + x.name + '» deixou de ser spot da Enif.'); render();
  },
  help:function() {helpModal();},
  'help-tab':function(t) {state.helpTab = +t.dataset.i || 0; const b = $('#help-body'); if (b) {b.innerHTML = helpBody(); b.scrollTop = 0;}},
  'help-step':function(t) {const d = t.classList.toggle('done'); t.setAttribute('aria-checked', d);},
  'help-go':function() {const b = document.querySelector('#head .head-actions .btn.primary'); closeModal(); if (b)setTimeout(function() {b.click();}, 60);},
  'cont-screens':function(t) {if (guard('conteudos.gerir'))contScreensModal(t.dataset.id);},
  cfilter:function(t) {state.cfilter = t.dataset.f; render();},
  ccal:function() {state.ccal = state.ccal === 'old' ? 'new' : 'old'; render();},
  utab:function(t) {state.utab = ['contas', 'seguranca', 'copias', 'auditoria'].indexOf(t.dataset.t) > -1 ? t.dataset.t : 'contas'; render();},
  cmode:function(t) {state.cmode = t.dataset.m === 'list' ? 'list' : 'cards'; render();},
  cview:function(t) {state.cview = state.cview === t.dataset.v ? 'lib' : t.dataset.v; render();},
  'clean-see':function() {state.cview = 'exp'; state.view = 'conteudos'; render(); window.scrollTo(0, 0);},
  keep:function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = fileById(t.dataset.id); if (!x) return;
    api('POST', '/api/contents/keep', {ids:[x.id]}).then(function() {toast('«' + x.name + '» fica na biblioteca por mais ' + state.clean.used + ' dias.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'keep-all-ask':function() {
    if (!guard('conteudos.gerir')) return;
    const n = expiring().length; if (n < 2) return;
    modal('<div class="modal-h"><h2>Manter todos os conteúdos</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Manter os <b>' + n + '</b> conteúdos que vão ser apagados em breve?</p><p class="muted">Ficam na biblioteca por mais ' + state.clean.used + ' dias.</p></div><div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="keep-all-ok">Manter todos</button></div>');
  },
  'keep-all-ok':function() {
    closeModal(); actions['keep-all']();
  },
  'keep-all':function() {
    if (!guard('conteudos.gerir')) return;
    const L = expiring();
    api('POST', '/api/contents/keep', {ids:L.map(x=>x.id)}).then(function(r) {toast(r.n === 1 ? 'Conteúdo mantido.' : r.n + ' conteúdos mantidos.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'del-content':function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = contents.find(c=>c.id === t.dataset.id); if (!x) return;
    const live = campsOfFile(x).filter(c=>statusOf(c) !== 'Terminada');
    const ok = !x.house && !live.length;
    const body = x.house ? '<p>«' + esc(x.name) + '» é um spot da Enif. Deixe primeiro de o usar como spot para o poder eliminar.</p>'
      : (live.length ? '<p><b>«' + esc(x.name) + '»</b> está a ser usado ' + (live.length === 1 ? 'nesta campanha' : 'nestas campanhas') + ':</p><ul>' + live.map(c=>'<li>' + esc(c.name) + '</li>').join('') + '</ul><p class="muted">Retire-o primeiro ' + (live.length === 1 ? 'dessa campanha' : 'dessas campanhas') + ' e depois pode eliminá-lo.</p>'
        : '<p>Eliminar <b>«' + esc(x.name) + '»</b>?</p><p class="muted">Vai para a Reciclagem e pode ser restaurado durante ' + ((state.clean && state.clean.bin) || 30) + ' dias. Depois é apagado de vez.</p>');
    modal('<div class="modal-h"><h2>Eliminar conteúdo</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b">' + body + '</div><div class="modal-f"><button class="btn" data-a="close">' + (ok ? 'Cancelar' : 'Fechar') + '</button>' + (ok ? '<button class="btn primary" data-a="del-content-ok" data-id="' + x.id + '">Eliminar</button>' : '') + '</div>');
  },
  'del-content-ok':function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = contents.find(c=>c.id === t.dataset.id); if (!x) return;
    api('POST', '/api/contents/delete', {id:x.id}).then(function() {closeModal(); toast('«' + x.name + '» foi para a Reciclagem.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  'bin-restore-all':function() {
    if (!guard('conteudos.gerir')) return;
    const ids = binList().map(x=>x.id), n = ids.length; if (!n) return;
    ids.reduce(function(p, id) {return p.then(function() {return api('POST', '/api/contents/restore', {id:id});});}, Promise.resolve()).then(function() {toast(n === 1 ? 'Conteúdo restaurado.' : n + ' conteúdos voltaram à biblioteca.'); return poll(true);}).catch(function(e) {toast(e.message); return poll(true);});
  },
  'bin-empty':function() {
    if (!guardAdm()) return;
    const n = binList().length; if (!n) return;
    modal('<div class="modal-h"><h2>Eliminar tudo da reciclagem</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Eliminar de vez ' + (n === 1 ? 'o conteúdo' : 'os <b>' + n + '</b> conteúdos') + ' que estão na reciclagem?</p><p class="muted">Não se pode desfazer. Os relatórios das campanhas já terminadas mantêm-se.</p></div><div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="bin-empty-ok">Eliminar tudo</button></div>');
  },
  'bin-empty-ok':function() {
    if (!guardAdm()) return;
    const n = binList().length; if (!n) {closeModal(); return;}
    api('POST', '/api/contents/bin-empty', {}).then(function(r) {closeModal(); toast(r.n === 1 ? 'Conteúdo eliminado de vez.' : r.n + ' conteúdos eliminados de vez.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  restore:function(t) {
    if (!guard('conteudos.gerir')) return;
    const x = bin.find(k=>k.id === t.dataset.id); if (!x) return;
    api('POST', '/api/contents/restore', {id:x.id}).then(function() {toast('«' + x.name + '» voltou à biblioteca.'); return poll(true);}).catch(function(e) {toast(e.message);});
  },
  folder:function(t) {state.folder = t.dataset.f; render();},
  'new-folder':function() {if (guard('conteudos.gerir'))folderModal();},
  'rename-folder':function(t) {if (guard('conteudos.gerir'))folderModal(t.dataset.id);},
  'del-folder':function(t) {
    if (!guard('conteudos.gerir')) return;
    const p = folderById(t.dataset.id); if (!p) return;
    const n = contents.filter(x=>x.folder === p.id).length;
    modal('<div class="modal-h"><h2>Eliminar pasta</h2><button class="btn ghost sm" data-a="close" aria-label="Fechar">' + ic('x') + '</button></div><div class="modal-b"><p>Eliminar a pasta <b>«' + esc(p.name) + '»</b>?</p><p class="muted" style="margin-top:6px">' + (n ? 'Os ' + n + (n === 1 ? ' conteúdo fica' : ' conteúdos ficam') + ' em «Sem pasta». Nada é apagado.' : 'A pasta está vazia.') + '</p></div><div class="modal-f"><button class="btn" data-a="close">Cancelar</button><button class="btn primary" data-a="del-folder-ok" data-id="' + p.id + '">Eliminar pasta</button></div>');
  },
  'del-folder-ok':function(t) {
    if (!guard('conteudos.gerir')) return;
    const i = folders.findIndex(p=>p.id === t.dataset.id); if (i < 0) return;
    contents.forEach(function(x) {if (x.folder === t.dataset.id)x.folder = null;});
    folders.splice(i, 1);
    if (state.folder === t.dataset.id)state.folder = 'all';
    closeModal(); toast('Pasta eliminada.'); render();
  },
  unassoc:function(t) {
    if (!guard('conteudos.gerir')) return;
    const c = campById(t.dataset.c), x = fileById(t.dataset.id); if (!c || !x) return;
    c.items = c.items.filter(i=>i.f !== x.id);
    toast('«' + x.name + '» retirado de «' + c.name + '».'); render();
  },
  'edit-name':function(t) {if (guard('ecras.gerir'))nameModal(t.dataset.id);},
  'ficha-dl':function(t) {fichaDl(t.dataset.id);},
  'ficha-save':function(t) {fichaSave(t.dataset.id);},
  'ficha-del':function(t) {fichaDel(t.dataset.id);},
  'edit-place':function(t) {if (guard('ecras.gerir'))placeModal(t.dataset.id);},
  period:function(t) {state.period = +t.dataset.n; state.custom = null; state.logLimit = 10; render();},
  'period-custom':function() {state.custom = {from:addDays(today, -13), to:today}; state.logLimit = 10; render();},
  'edit-bri':function(t) {if (guard('ecras.gerir'))briModal(t.dataset.id);},
  'edit-res':function(t) {if (guardAdm())resModal(t.dataset.id);},
  'set-opt':setOpt,
  'adv-toggle':function(t) {advOpen = advOpen === t.dataset.id ? null : t.dataset.id; reopenScreen(t.dataset.id);},
  'edit-crop':function(t) {if (guardAdm())cropModal(t.dataset.id);},
  'pick-screens':function() {screensModal();},
  'pick-camp':function() {repCampPicker();},
  'lp-set':function(t) {const f = lpCb; closeModal(); if (f)f(t.dataset.id);},
  'pick-cscr':function() {
    listPicker({title:'Filtrar por ecrã', noun:'ecrãs', ph:'Procurar por local, ecrã ou código', current:state.cscr, all:{id:'all', name:'Todos os ecrãs'},
      items:screens.slice().sort((a, b)=>a.venue.localeCompare(b.venue, 'pt') || a.id.localeCompare(b.id)).map(x=>({id:x.id, name:x.spot, extra:x.id, g:x.venue, s:x.venue + ' ' + x.spot + ' ' + x.id})), onPick:function(id) {state.cscr = id; render();}});
  },
  'pick-avv':function() {
    const vs = [...new Set(screens.map(x=>x.venue))].sort((a, b)=>a.localeCompare(b, 'pt'));
    listPicker({title:'Escolher local', noun:'locais', ph:'Procurar por local', current:state.av.v, all:{id:'all', name:'Todos os locais'}, items:vs.map(v=>({id:v, name:v})), onPick:function(id) {state.av.v = id; render();}});
  },
  'pick-mailc':function() {
    const L = []; emailLog.forEach(function(e) {if (!L.some(c=>c.id === e.camp))L.push({id:e.camp, name:e.campName});});
    L.sort((a, b)=>String(a.name).localeCompare(String(b.name), 'pt'));
    listPicker({title:'Escolher campanha', noun:'campanhas', ph:'Procurar por campanha', current:state.mailF.camp, all:{id:'all', name:'Todas as campanhas'}, items:L.map(c=>({id:c.id, name:c.name})), onPick:function(id) {state.mailF.camp = id; render();}});
  },
  'rep-camp-set':function(t) {
    const c = t.dataset.id === 'all' ? null : campById(t.dataset.id);
    state.repCamp = c ? c.id : 'all'; state.repFile = 'all'; state.logLimit = 10;
    if (!c) {state.period = 7; state.custom = null;}
    else if (c.start <= today) {state.custom = {from:c.start, to:c.end > today ? today : c.end};}
    closeModal(); render();
  },
  'rs-all':function() {document.querySelectorAll('#modal-root input[type="checkbox"]').forEach(function(i) {i.checked = true;});},
  'rs-none':function() {document.querySelectorAll('#modal-root input[type="checkbox"]').forEach(function(i) {i.checked = false;});},
  export:function() {if (guard('relatorios.exportar'))exportModal();},
  'log-more':function() {state.logLimit = 1e9; render();},
  'log-less':function() {state.logLimit = 10; render();},
  'pl-move':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    const d = ensureDraft(s); playlistOf(s, true);
    const bl = plBlocks(playlistOf(s, true)), i = +t.dataset.i, j = i + (+t.dataset.d);
    if (j < 0 || j >= bl.length) return;
    const tmp = bl[i]; bl[i] = bl[j]; bl[j] = tmp;
    d.order = [].concat.apply([], bl.map(b=>b.m.map(c=>c.id)));
    trimDraft(s); reopenScreen(s.id); render();
  },
  limit:function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    const d = ensureDraft(s);
    d.limit = Math.max(1, Math.min(LIM_MAX, d.limit + (+t.dataset.d)));
    trimDraft(s); reopenScreen(s.id); render();
  },
  'limit-set':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    ensureDraft(s).limit = Math.max(1, Math.min(LIM_MAX, +t.dataset.n));
    trimDraft(s); reopenScreen(s.id); render();
  },
  'pl-copy-venue':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    const src = cfgOf(s, true), ord = src.order.slice(), lim = src.limit;
    let n = 0;
    screens.forEach(function(x) {
      if (x === s || x.venue !== s.venue || x.status === 'novo') return;
      x.draft = {order:ord.slice(), limit:lim}; playlistOf(x, true); trimDraft(x);
      if (x.draft)n++;
    });
    toast(n ? 'Playlist copiada como rascunho para ' + n + (n === 1 ? ' ecrã' : ' ecrãs') + ' de ' + s.venue + '. Pré-visualize e envie.' : 'Os outros ecrãs de ' + s.venue + ' já têm esta playlist.');
    render();
  },
  'pl-send':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s || !s.draft) return;
    playlistOf(s, true);
    s.order = s.draft.order.slice(); s.limit = s.draft.limit; s.draft = null;
    const w = screenIssues(s, false).filter(i=>i.sev === 'warn').length;
    toast((s.status === 'offline' ? 'Guardada. O ecrã está sem sinal e atualiza quando voltar a ligar.' : 'Playlist enviada para ' + s.id + '. O player atualiza em instantes.') + (w ? ' Atenção: ainda há ' + w + (w === 1 ? ' conflito.' : ' conflitos.') : ''));
    reopenScreen(s.id); render();
  },
  'pl-discard':function(t) {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    s.draft = null; toast('Alterações descartadas.'); reopenScreen(s.id); render();
  },
  preview:function(t) {if (guard('ecras.ver'))previewModal(t.dataset.id);},
  'pv-ver':function(t) {if (!pv) return; pv.ver = t.dataset.v; pv.t = 0; pvDraw();},
  'pv-toggle':function(t) {if (!pv) return; pv.playing = !pv.playing; t.innerHTML = pv.playing ? ic('pause') + 'Pausa' : ic('play') + 'Reproduzir';},
  'pv-speed':function(t) {if (!pv) return; pv.speed = pv.speed === 1 ? 5 : (pv.speed === 5 ? 10 : 1); t.textContent = 'Velocidade ' + pv.speed + '×';},
  'pv-spot':function() {if (!pv) return; const C = pvCalc(), L = C.L; if (!L.spot5) return; const blk = SPOT_GAP + L.spot5.dur, k = Math.floor(pv.t / blk), u = pv.t - k * blk; pv.t = (u >= SPOT_GAP - 3 ? k + 1 : k) * blk + SPOT_GAP - 3; pv.last = ''; pvPaint(true);},
  'pv-next':function() {if (pv)pvJump(1);},
  'pv-prev':function() {if (pv)pvJump(-1);},
  'new-user':function() {userModal();},
  'my-photo':function() {myPhotoModal();},
  'u-photo-pick':function() {const i = $('#u-photo'); if (i)i.click();},
  'u-photo-rm':function() {pendingPhoto = null; const u = pvUser(); photoPreview(u, null);},
  'edit-user':function(t) {userModal(t.dataset.id);},
  logout:function() {flushSave().then(function() {api('POST', '/api/logout', {}).catch(function() {}); setToken(null); state.user = null; state.loginDrawn = false; state.loginMsg = ''; setArr(screens, []); setArr(campaigns, []); setArr(contents, []); setArr(folders, []); setArr(users, []); alerts = []; base = emptyBase(); closeModal(); render();});},
  theme:function(t) {const rr = document.documentElement; rr.classList.add('th-fade'); setTimeout(function() {rr.classList.remove('th-fade');}, 220); applyTheme(t.dataset.m); try {localStorage.setItem('enif-theme', t.dataset.m);} catch (e) {/* sem ação */}}
};
function applyTheme(m) {
  const r = document.documentElement;
  if (m === 'light' || m === 'dark')r.setAttribute('data-theme', m); else r.removeAttribute('data-theme');
  document.querySelectorAll('[data-a="theme"]').forEach(function(b) {b.setAttribute('aria-pressed', String(b.dataset.m === m));});
}
setInterval(function() {if (state.user)checkNotifs();}, NSEC);
var proofPollAt = 0;
setInterval(function() {
  screens.forEach(function(s) {
    if (!s.proof) return;
    if (!proofOf(s)) {
      if (Date.now() < s.proof.localUntil + 1500 || Date.now() - proofPollAt < 4000) return;   // dá 1,5 s ao servidor para terminar e não insiste
      proofPollAt = Date.now();
      poll(true).then(function() {if ($('.overlay .proof-bar'))reopenScreen(s.id);});         // só refaz o painel se ele ainda mostra a barra do comprovativo
      return;
    }
    const left = Math.max(0, Math.ceil((s.proof.localUntil - Date.now()) / 1000));
    document.querySelectorAll('.proof-cd[data-id="' + s.id + '"]').forEach(function(e) {e.textContent = fmtMS(left);});
  });
}, 1000);
document.addEventListener('click', function(e) {
  const t = e.target.closest('[data-a]'); if (!t) return;
  const fn = actions[t.dataset.a]; if (fn)fn(t, e);
});
document.addEventListener('input', function(e) {
  const id = e.target.id;
  if (e.target.name && e.target.name.indexOf('cis_') === 0) {const mx = +e.target.max; if (mx && +e.target.value > mx) {e.target.value = mx; toast('O máximo é ' + mx + '\u00A0s, a duração da campanha.');} return;}
  if (id === 'q') {state.q = e.target.value; state.limit = 10; drawScreenList();}
  else if (id === 'cq') {state.cq = e.target.value; const r = $('#camp-rows'), n = $('#cq-n'); if (r)r.innerHTML = campRows(); const mg = $('#mgrid'); if (mg)mg.innerHTML = monthGrid(); if (n)n.textContent = campHint(); const cr = $('#cq-res-w'); if (cr)cr.innerHTML = campResults();}
  else if (id === 'c-ppm' || id === 'c-dur') {const h = $('#ppm-hint'), p = $('#c-ppm'), d = $('#c-dur'); if (h && p && d)h.textContent = ppmHint(parseFloat(p.value), parseFloat(d.value)); if (id === 'c-dur') {const dv = parseInt(d.value, 10); document.querySelectorAll('input[name^="cis_"]').forEach(function(x) {if (dv > 0) {x.max = dv; x.placeholder = dv;}});}}
  else if (id === 'pr-q') {
    const q = normQ(e.target.value); let n = 0;
    document.querySelectorAll('#pr-files .row-check').forEach(function(l) {const on = !q || normQ(l.textContent).indexOf(q) > -1; l.hidden = !on; if (on)n++;});
    const m = $('#pr-none'); if (m)m.hidden = n > 0;
  }
  else if (id === 'cp-q') {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#modal-root .vgroup').forEach(function(g) {
      let any = false;
      g.querySelectorAll('.cprow').forEach(function(r) {const ok = !q || (r.dataset.s || r.textContent).toLowerCase().indexOf(q) > -1; r.hidden = !ok; if (ok)any = true;});
      g.hidden = !any;
    });
  }
  else if (id === 'rs-q') {
    const q = e.target.value.trim().toLowerCase();
    document.querySelectorAll('#modal-root .vgroup').forEach(function(g) {
      let any = false;
      g.querySelectorAll('.srow').forEach(function(r) {
        const ok = !q || r.textContent.toLowerCase().indexOf(q) > -1 || g.dataset.venue.toLowerCase().indexOf(q) > -1;
        r.hidden = !ok; if (ok)any = true;
      });
      g.hidden = !any;
    });
  }
});
document.addEventListener('change', function(e) {
  const t = e.target, ac = t.dataset && t.dataset.aChange;
  if (ac === 'av') {const A = state.av, k = {'av-d':'d', 'av-v':'v', 'av-f':'f', 'av-t':'t'}[t.id]; if (k)A[k] = t.value || A[k]; else if (t.id === 'av-h0')A.h0 = +t.value; else if (t.id === 'av-h1')A.h1 = +t.value; render();}
  else if (ac === 'cscr') {state.cscr = t.value; render();}
  else if (t.id === 'rep-file') {state.repFile = t.value; state.logLimit = 10; render();}
  else if (t.id === 'mail-f-camp' || t.id === 'mail-f-st' || t.id === 'mail-f-from' || t.id === 'mail-f-to') {
    const k = {'mail-f-camp':'camp', 'mail-f-st':'st', 'mail-f-from':'from', 'mail-f-to':'to'}[t.id]; state.mailF[k] = t.value; render();}
  else if (ac === 'exp-camp') {const g = t.closest('.img-grp'); if (g) {g.querySelectorAll('input[name=ef]').forEach(function(i) {i.checked = t.checked;}); expSync(g);}}
  else if (ac === 'exp-file') {expSync(t.closest('.img-grp'));}
  else if (ac === 'exp-per') {const b = $('#exp-dates'); if (b)b.style.display = t.value === 'custom' ? 'flex' : 'none';}
  else if (t.id === 'inc-img') {const bx = $('#img-opts'); if (bx)bx.style.display = t.checked ? 'block' : 'none';}
  else if (t.id === 'rep-from' || t.id === 'rep-to') {
    const k = t.id === 'rep-from' ? 'from' : 'to';
    state.custom = state.custom || {from:null, to:null};
    state.custom[k] = t.value ? parseISO(t.value) : null; state.logLimit = 10; render();
  }
  else if (ac === 'proof-pick') {
    const f = t.closest('form'), n = f.querySelectorAll('input[name=file]:checked').length;
    if (n > 2) {t.checked = false; toast('Escolha no máximo 2 conteúdos.');}
  }
  else if (ac === 'always') {const w = $('#sch-times'); if (w)w.hidden = t.checked;}
  else if (ac === 'notif-pref') {
    const n = np(state.user), ty = t.dataset.t, c = t.dataset.c;
    if (t.checked && c === 'sms' && !n.phone) {toast('Indique primeiro o telemóvel.'); t.checked = false; return;}
    if (t.checked && c === 'email' && !n.email) {toast('Indique primeiro o e-mail.'); t.checked = false; return;}
    if (n.types[ty])n.types[ty][c] = !!t.checked;
  }
  else if (ac === 'notif-contact') {
    const n = np(state.user), k = t.dataset.k, v = String(t.value || '').trim();
    if (k === 'email' && v && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) {toast('E-mail inválido.'); return;}
    if (k === 'phone' && v && v.replace(/\D/g, '').length < 9) {toast('Telemóvel inválido.'); return;}
    n[k] = v;
    if (!v)Object.keys(n.types).forEach(ty=>{n.types[ty][k === 'phone' ? 'sms' : 'email'] = false;});
    notifModal('pref'); toast('Guardado.');
  }
  else if (ac === 'cal-kw') {
    if (!guard('ecras.gerir')) return;
    const kw = t.value.trim();
    if (!kw) {toast('Escreva a palavra a procurar.'); render(); return;}
    api('POST', '/api/calendar/keyword', {kw:kw}).then(function(r) {state.cal = r; toast('A ler só eventos com «' + kw + '».'); render();}).catch(function(e) {toast(e.message); render();});
  }
  else if (ac === 'clean-cfg') {
    if (!isAdm()) {toast('Só o administrador pode fazer isto.'); return;}
    const o = {used:state.clean.used, never:state.clean.never}; o[t.dataset.k] = Math.round(+t.value);
    api('POST', '/api/clean', o).then(function(r) {state.clean = r; toast('Guardado.'); return poll(true);}).catch(function(e) {toast(e.message); render();});
  }
  else if (ac === 'few-min') {
    if (!guard('ecras.gerir')) return;
    const n = Math.round(+t.value);
    state.fewMin = (n >= 0 && n <= 99) ? n : state.fewMin;
    toast(state.fewMin > 0 ? 'Aviso para ecrãs com menos de ' + state.fewMin + ' campanhas ativas.' : 'Aviso de ecrãs com poucas campanhas desligado.');
    render();
  }
  else if (ac === 'limit-input') {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === t.dataset.id); if (!s) return;
    const n = Math.round(+t.value);
    if (!(n >= 1)) {toast('Indique um número de campanhas a partir de 1.'); reopenScreen(s.id); return;}
    ensureDraft(s).limit = Math.min(LIM_MAX, n);
    if (n > LIM_MAX)toast('O máximo é ' + LIM_MAX + ' campanhas.');
    trimDraft(s); reopenScreen(s.id); render();
  }
  else if (ac === 'ci-order') {const l = t.closest && t.closest('.field'), b = l && l.querySelector('.ci-list'); if (b) {if (t.value === 'manual')b.setAttribute('data-manual', '1'); else b.removeAttribute('data-manual');}}
  else if (ac === 'sec-change') {const o = $('#c-sector-o'); if (o) {if (t.value === '__other') {o.style.display = ''; o.focus();} else {o.style.display = 'none'; o.value = '';}}}
  else if (ac === 'mod-change') {const p = $('#c-ppm'), h = $('#ppm-hint'), d = $('#c-dur'); if (p) {if (t.value === 'custom') {p.style.display = ''; p.focus();} else {p.value = t.value; p.style.display = 'none';} if (h && d)h.textContent = ppmHint(parseFloat(p.value), parseFloat(d.value));}}
  else if (ac === 'iv-chg') {const bx = t.closest('.iv-box'); if (bx)ivSync(bx);}
  else if (ac === 'ci-toggle') {const row = t.closest && t.closest('.ci-row'), w = row && row.querySelector('.ci-win'); if (w)w.hidden = !t.checked;}
  else if (ac === 'pv-hour') {if (pv) {pv.h = t.value === '' ? null : +t.value; pv.t = 0; pvDraw();}}
  else if (ac === 'csort') {state.csort = t.value; render();}
  else if (ac === 'folderSel') {state.folder = t.value; render();}
  else if (ac === 'crop-prev') {const fm = t.closest('form'); if (fm)cropPrev(fm.dataset.id);}
  else if (ac === 'bri-mode') {const m = t.value === 'manual', a = $('#bri-auto'), b = $('#bri-man'); if (a)a.hidden = m; if (b)b.hidden = !m;}
  else if (ac === 'res') {const c = $('#res-custom'); if (c)c.hidden = t.value !== 'custom';}
  else if (ac === 'utoggle') {const g = t.closest('.vgroup'); if (g)g.querySelectorAll('input[name^="us"]:not([disabled])').forEach(function(i) {i.checked = t.checked;}); upAllSync(t.closest('[data-up]'));}
  else if (ac === 'vtoggle') {
    const g = t.closest('.vgroup');
    if (g)g.querySelectorAll('input[name="scr"]').forEach(function(i) {i.checked = t.checked;});
  }
  else if (ac === 'role') {
    const set = t.value === 'Administrador' ? ALL_PERMS : (ROLES[t.value] || null);
    document.querySelectorAll('#perms input[name="perm"]').forEach(function(i) {
      i.disabled = t.value === 'Administrador';
      if (set)i.checked = set.indexOf(i.value) > -1;
    });
  }
  else if (ac === 'assoc') {
    const x = fileById(t.dataset.id), c = campById(t.value);
    if (x && c && guard('conteudos.gerir')) {
      c.items.push({f:x.id, h0:null, h1:null});
      toast('Conteúdo associado a «' + c.name + '».' + (c.items.length > 1 ? ' Os vídeos da campanha passam alternados, um em cada passagem.' : ''));
      render();
    }
  }
  else if (ac === 'gmin') {
    if (!guard('campanhas.gerir')) return;
    const n = Math.max(0, Math.min(6, Math.round(+t.value) || 0)), g = campaigns.filter(c=>c.share === t.dataset.g); if (!g.length) return;
    g.forEach(function(c) {c.gmin = n || null;});
    toast(n ? 'O grupo passa agora pelo menos ' + n + (n === 1 ? ' vez' : ' vezes') + ' por minuto.' : 'O grupo deixou de ter mínimo por minuto.'); if (t.dataset.s)reopenScreen(t.dataset.s); render();
  }
  else if (ac === 'mvfolder') {
    const x = fileById(t.dataset.id);
    if (x && guard('conteudos.gerir')) {x.folder = t.value || null; toast(x.folder ? 'Movido para a pasta «' + folderById(x.folder).name + '».' : 'Movido para «Sem pasta».'); render();}
  }
  else if (t.name === 'scr') {
    const g = t.closest('.vgroup');
    if (g) {const all = Array.prototype.slice.call(g.querySelectorAll('input[name="scr"]')); const h = g.querySelector('[data-a-change="vtoggle"]'); if (h)h.checked = all.every(function(i) {return i.checked;});}
  }
  else if (t.id === 'file-input') {if (can('conteudos.gerir'))addFiles(t.files); t.value = '';}
  else if (t.id === 'u-photo') {
    const f = t.files && t.files[0], er = $('#modal-root #form-err');
    if (er)er.textContent = '';
    readPhoto(f, function(d) {pendingPhoto = d; photoPreview(pvUser(), d);}, function(m) {if (er)er.textContent = m;});
    t.value = '';
  }
});
document.addEventListener('keydown', function(e) {if (e.key === 'Escape')closeModal();});

function readout(e) {
  const r = e.target.closest && e.target.closest('.bar'); if (!r) return;
  const h = +r.dataset.h;
  $('#readout').innerHTML = '<b>' + pad(h) + ':00 – ' + pad(h + 1) + ':00</b> · ' + fmt.format(+r.dataset.v) + ' visualizações estimadas';
}
document.addEventListener('mouseover', readout);
document.addEventListener('focusin', readout);

['dragenter', 'dragover'].forEach(function(n) {document.addEventListener(n, function(e) {const d = e.target.closest && e.target.closest('#drop'); if (d) {e.preventDefault(); d.classList.add('over');}});});
document.addEventListener('dragleave', function(e) {const d = e.target.closest && e.target.closest('#drop'); if (d)d.classList.remove('over');});
document.addEventListener('drop', function(e) {const d = e.target.closest && e.target.closest('#drop'); if (d) {e.preventDefault(); d.classList.remove('over'); if (can('conteudos.gerir'))addFiles(e.dataTransfer.files);}});

document.addEventListener('submit', function(e) {
  const f = e.target; if (!f.dataset || !f.dataset.form) return;
  e.preventDefault();
  const fd = new FormData(f), err = $('#form-err'), kind = f.dataset.form;
  if (kind === 'login' || kind === 'setup') {doLogin(kind, fd, err); return;}
  if (kind === 'twofa') {
    const r = state.l2; if (!r) {renderLogin(); return;}
    api('POST', '/api/login/code', {ch:r.ch, code:String(fd.get('code') || '').trim(), remember:!!fd.get('remember')}).then(function(j) {state.l2 = null; if (j.trust)setTrust(j.trust, j.tid); setToken(j.token); return enter();}).catch(function(e) {
      if (/Demasiadas|expirou|apagado|Peça um novo/.test(e.message)) {state.l2 = null; renderLogin(); toast(e.message); return;}
      err.textContent = e.message;});
    return;
  }
  if (kind === 'forgot') {
    const em = String(fd.get('email') || '').trim().toLowerCase();
    if (!em) {err.textContent = 'Indique o e-mail da conta.'; return;}
    api('POST', '/api/forgot', {email:em}).then(function(j) {state.rec = {ch:j.ch}; loginStep('forgotcode');}).catch(function(e) {err.textContent = e.message;});
    return;
  }
  if (kind === 'forgotcode') {
    const r = state.rec; if (!r) {renderLogin(); return;}
    const nw = String(fd.get('new') || ''), nw2 = String(fd.get('new2') || '');
    if (nw.length < 10) {err.textContent = 'A palavra-passe precisa de pelo menos 10 caracteres.'; return;}
    if (nw !== nw2) {err.textContent = 'As duas palavras-passe não são iguais.'; return;}
    api('POST', '/api/forgot/confirm', {ch:r.ch, code:String(fd.get('code') || '').trim(), pass:nw}).then(function() {state.rec = null; renderLogin(); toast('Palavra-passe alterada. Já pode entrar.');}).catch(function(e) {
      if (/Demasiadas|expirou|Peça um novo/.test(e.message)) {state.rec = null; renderLogin(); toast(e.message); return;}
      err.textContent = e.message;});
    return;
  }
  if (kind === 'mypass') {
    const me = state.user; if (!(me && me.admin)) return;
    const old = String(fd.get('old') || ''), nw = String(fd.get('new') || ''), nw2 = String(fd.get('new2') || '');
    if (nw.length < 10) {err.textContent = 'A nova palavra-passe precisa de pelo menos 10 caracteres.'; return;}
    if (nw === old) {err.textContent = 'A nova palavra-passe tem de ser diferente da atual.'; return;}
    if (nw !== nw2) {err.textContent = 'As duas palavras-passe não são iguais.'; return;}
    api('POST', '/api/me/password', {old:old, pass:nw}).then(function(j) {setToken(j.token); closeModal(); toast('Palavra-passe alterada.'); render();}).catch(function(e) {err.textContent = e.message;});
    return;
  }
  if (kind === 'recconfirm') {
    api('POST', '/api/me/recovery/confirm', {ch:f.dataset.ch, code:String(fd.get('code') || '').trim()}).then(function() {closeModal(); toast('E-mail de recuperação guardado.'); return poll(true);}).catch(function(e) {err.textContent = e.message;});
    return;
  }
  if (kind === 'myphoto') {
    if (!state.user) return;
    if (pendingPhoto !== undefined) {if (pendingPhoto)state.user.photo = pendingPhoto; else delete state.user.photo;}
    pendingPhoto = undefined; closeModal(); toast('Foto atualizada.'); render(); return;
  }
  if (kind === 'user') {
    if (!(state.user && state.user.admin)) return;
    const ex = f.dataset.id ? users.find(x=>x.id === f.dataset.id) : null;
    const name = String(fd.get('name') || '').trim(), email = String(fd.get('email') || '').trim(), pass = String(fd.get('pass') || '');
    if (!name) {err.textContent = 'Indique o nome.'; return;}
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {err.textContent = 'Indique um e-mail válido.'; return;}
    if (users.some(x=>x !== ex && x.email.toLowerCase() === email.toLowerCase())) {err.textContent = 'Já existe um utilizador com esse e-mail.'; return;}
    if (!ex && pass.length < 6) {err.textContent = 'A palavra-passe precisa de pelo menos 6 caracteres.'; return;}
    if (pass && pass.length < 6) {err.textContent = 'A palavra-passe precisa de pelo menos 6 caracteres.'; return;}
    const role = String(fd.get('role') || (ex ? roleName(ex) : 'Personalizado'));
    const admin = role === 'Administrador';
    const act = ex && ex === state.user ? true : !isNil(fd.get('active'));
    const untilV = String(fd.get('until') || '');
    const data = {name:name, email:email, admin:admin, perms:admin ? ALL_PERMS.slice() : fd.getAll('perm').filter(p=>ALL_PERMS.indexOf(p) > -1), until:untilV ? parseISO(untilV) : null, active:act, mfa:!isNil(fd.get('mfa'))};
    const others = users.filter(x=>x !== ex && x.admin && x.active).length;
    if (!(data.admin && data.active) && others === 0) {err.textContent = 'Tem de existir pelo menos um administrador ativo.'; return;}
    let tgt = ex;
    if (ex) {Object.assign(ex, data); if (pass)ex._pass = pass;}
    else {tgt = Object.assign({id:'u' + Date.now().toString(36), _pass:pass}, data); users.push(tgt);}
    if (pendingPhoto !== undefined) {if (pendingPhoto)tgt.photo = pendingPhoto; else delete tgt.photo;}
    pendingPhoto = undefined;
    audit(ex ? 'Atualizou o utilizador' : 'Criou o utilizador', tgt.name + (ex && pass ? ' · palavra-passe redefinida pelo administrador' : ''));
    closeModal(); toast(ex ? 'Utilizador atualizado.' : 'Utilizador criado.'); render(); return;
  }
  if (kind === 'screen') {
    if (!guard('ecras.gerir')) return;
    const venue = String(fd.get('venue') || '').trim(), spot = String(fd.get('spot') || '').trim(), city = String(fd.get('city') || '').trim();
    if (!venue || !spot) {err.textContent = 'Indique o local e a posição do ecrã.'; return;}
    const rr = readRes(fd);
    if (rr.err) {err.textContent = rr.err; return;}
    const pl = readPlace(fd);
    if (pl.err) {err.textContent = pl.err; return;}
    const limRaw = String(isNil(fd.get('limit')) ? '5' : fd.get('limit')).trim(), lim = Math.round(+limRaw);
    if (!limRaw || !(lim >= 1 && lim <= LIM_MAX)) {err.textContent = 'O máximo de campanhas em simultâneo tem de ser um número entre 1 e ' + LIM_MAX + '.'; return;}
    const known = screens.find(x=>x.venue === venue);
    const nums = screens.map(x=>parseInt(String(x.id).slice(4), 10) || 0);
    const id = 'ECR-' + pad3((nums.length ? Math.max.apply(null, nums) : 0) + 1);
    screens.push({id:id, venue:venue, city:city || (known ? known.city : '—'), spot:spot, type:typeNames[+fd.get('type')] || 'Outro', res:rr.v, status:'novo', limit:lim, order:[], draft:null, ping:'', uptime:'', loc:pl.loc, on:pl.on, off:pl.off, onT:pl.onT, offT:pl.offT});
    closeModal(); render();
    flushSave().then(function() {return poll(true);}).then(function() {const s2 = screens.find(x=>x.id === id); if (s2 && s2.playerKey)pairModal(s2);});
    return;
  }
  if (kind === 'upload') {if (!guard('conteudos.gerir')) return; finishUpload(fd, err); return;}
  if (kind === 'contscreens') {
    if (!guard('conteudos.gerir')) return;
    const x = fileById(f.dataset.id), ids = fd.getAll('us0'); if (!x) return;
    if (!ids.length) {err.textContent = 'Escolha pelo menos um ecrã.'; return;}
    if (x.house && !isAdm()) {err.textContent = 'Só o administrador pode alterar este conteúdo.'; return;}
    if (x.house) {const z = houseFull(x, ids); if (z) {err.textContent = 'O ecrã ' + z.id + ' (' + z.venue + ') já tem ' + HOUSE_MAX + ' spots da Enif. Tire este ecrã ou deixe de usar outro spot.'; return;}}
    x.screens = ids; audit('Alterou os ecrãs de um conteúdo', x.name + ' → ' + ids.join(', '));
    closeModal(); toast('Ecrãs de «' + x.name + '» guardados.'); render(); return;
  }
  if (kind === 'folder') {
    if (!guard('conteudos.gerir')) return;
    const name = String(fd.get('name') || '').trim();
    if (!name) {err.textContent = 'Dê um nome à pasta.'; return;}
    if (folders.some(p=>p.id !== f.dataset.id && p.name.toLowerCase() === name.toLowerCase())) {err.textContent = 'Já existe uma pasta com esse nome.'; return;}
    if (f.dataset.id) {folderById(f.dataset.id).name = name; toast('Pasta renomeada.');}
    else {const p = {id:'P' + (Date.now() % 100000), name:name}; folders.push(p); state.folder = p.id; toast('Pasta «' + name + '» criada.');}
    closeModal(); render(); return;
  }
  if (kind === 'proof') {
    if (!guard('playlist.gerir')) return;
    const s = screens.find(x=>x.id === f.dataset.id); if (!s) return;
    const files = fd.getAll('file'), secs = Math.min(PROOF_MAX, Math.max(10, +fd.get('secs') || PROOF_MAX));
    if (!files.length) {err.textContent = 'Escolha 1 ou 2 conteúdos.'; return;}
    if (files.length > 2) {err.textContent = 'Escolha no máximo 2 conteúdos.'; return;}
    api('POST', '/api/screens/' + encodeURIComponent(s.id) + '/proof', {files:files, secs:secs}).then(function() {closeModal(); toast('A gravar comprovativo no ecrã ' + s.id + '. O resto fica em pausa até terminar (o ecrã pode demorar uns segundos a mudar).'); return poll(true);}).then(function() {screenModal(s.id);}).catch(function(e) {err.textContent = e.message;});
    return;
  }
  if (kind === 'name') {
    if (!guard('ecras.gerir')) return;
    const s = screens.find(x=>x.id === f.dataset.id); if (!s) return;
    const venue = String(fd.get('venue') || '').trim(), spot = String(fd.get('spot') || '').trim(), city = String(fd.get('city') || '').trim();
    if (!venue || !spot) {err.textContent = 'Preencha o Local e o Ponto.'; return;}
    const old = s.venue;
    if (venue === old && spot === s.spot && city === (s.city || '')) {closeModal(); return;}
    if (venue !== old && !screens.some(x=>x.id !== s.id && x.venue === old) && campaigns.some(c=>c.venues.indexOf(old) > -1) && !can('campanhas.gerir')) {err.textContent = 'Este Local tem campanhas e só quem gere campanhas o pode renomear.'; return;}
    s.venue = venue; s.spot = spot; s.city = city;
    let note = '';
    if (venue !== old) {
      if (!screens.some(x=>x.venue === old)) {   // era o único ecrã desse Local: as campanhas acompanham o novo nome
        campaigns.forEach(function(c) {c.venues = c.venues.map(v=>v === old ? venue : v).filter((v, i, a)=>a.indexOf(v) === i);});
      } else {
        note = ' As campanhas do Local antigo deixam de passar aqui até as associar ao novo.';
      }
    }
    toast('Ecrã atualizado.' + note); reopenScreen(s.id); render(); return;
  }
  if (kind === 'place') {
    if (!guard('ecras.gerir')) return;
    const s = screens.find(x=>x.id === f.dataset.id), pl = readPlace(fd);
    if (!s) return;
    if (pl.err) {err.textContent = pl.err; return;}
    Object.assign(s, {loc:pl.loc, on:pl.on, off:pl.off, onT:pl.onT, offT:pl.offT});
    closeModal(); toast('Localização e horário atualizados.'); render(); return;
  }
  if (kind === 'bri') {
    if (!guard('ecras.gerir')) return;
    const s = screens.find(x=>x.id === f.dataset.id); if (!s) return;
    const mode = fd.get('bm') === 'manual' ? 'manual' : 'auto', o = {mode:mode, day:+fd.get('day'), night:+fd.get('night'), from:+fd.get('from'), to:+fd.get('to'), manual:+fd.get('manual')};
    if (mode === 'auto' && o.from === o.to) {err.textContent = 'O início e o fim do dia não podem ser à mesma hora.'; return;}
    s.bri = o; audit('Brilho do ecrã', s.id + ' · ' + (mode === 'manual' ? 'manual ' + o.manual + ' %' : 'automático ' + o.day + ' % / ' + o.night + ' %'));
    closeModal(); toast('Brilho de ' + s.id + (mode === 'manual' ? ': manual a ' + o.manual + ' %.' : ': automático.') + (s.status === 'offline' ? ' Aplica quando o ecrã voltar a ligar.' : ' O ecrã atualiza em instantes.')); render(); screenModal(s.id); return;
  }
  if (kind === 'crop') {
    if (!guardAdm()) return;
    const s = screens.find(x=>x.id === f.dataset.id); if (!s) return;
    const c = readCrop(f), d = dimsOf(s.res);
    if (d && (d.w - c.l - c.r < 64 || d.h - c.t - c.b < 64)) {err.textContent = 'A margem é grande demais: a resolução útil tem de ficar com pelo menos 64 px em cada lado.'; return;}
    if (c.t || c.b || c.l || c.r)s.crop = c; else delete s.crop;
    const u = usefulDims(s);
    audit('Margem oculta', s.id + ' · ' + (hasCrop(s) ? 'útil ' + (u ? u.w + '×' + u.h : '') : 'sem margem'));
    closeModal(); toast('Margem de ' + s.id + (hasCrop(s) ? ': resolução útil ' + (u ? u.w + '×' + u.h : '') + '.' : ' removida.') + (s.status === 'offline' ? ' Aplica quando o ecrã voltar a ligar.' : ' O ecrã atualiza em instantes.')); render(); screenModal(s.id); return;
  }
  if (kind === 'res') {
    if (!guardAdm()) return;
    const s = screens.find(x=>x.id === f.dataset.id), rr = readRes(fd);
    if (!s) return;
    if (rr.err) {err.textContent = rr.err; return;}
    s.res = rr.v; if (typeNames[+fd.get('type')])s.type = typeNames[+fd.get('type')]; s.equip = ['windows', 'android'].indexOf(fd.get('equip')) > -1 ? fd.get('equip') : ''; toast('Resolução, tipo e equipamento de ' + s.id + ' atualizados.'); render(); screenModal(s.id); return;
  }
  if (kind === 'repscreens') {
    const sel = fd.getAll('scr'), scope = repScope();
    if (!sel.length) {err.textContent = 'Escolha pelo menos um ecrã.'; return;}
    state.repScreens = sel.length === scope.length ? null : new Set(sel);
    state.logLimit = 10; closeModal(); render(); return;
  }
  if (kind === 'export') {
    if (!guard('relatorios.exportar')) return;
    const o = {sum:!isNil(fd.get('inc-sum')), chart:!isNil(fd.get('inc-chart')), log:!isNil(fd.get('inc-log')), img:null};
    const camps = new Map(), ecs = fd.getAll('ec'), efs = fd.getAll('ef');
    campaigns.forEach(function(c) {
      const fs = c.items.map(i=>fileById(i.f)).filter(Boolean);
      if (!fs.length) {if (ecs.indexOf(c.id) > -1)camps.set(c.id, null); return;}
      const chk = efs.filter(v=>v.split('|')[0] === c.id).map(v=>v.split('|')[1]);
      if (!chk.length) return;
      camps.set(c.id, chk.length === fs.length ? null : new Set(chk));
    });
    if (!camps.size) {err.textContent = 'Escolha pelo menos uma campanha ou conteúdo.'; return;}
    const sc = fd.getAll('scr'); if (!sc.length) {err.textContent = 'Escolha pelo menos um ecrã.'; return;}
    let R; const pv = String(fd.get('ep') || '7');
    if (pv === 'custom') {
      const f = String(fd.get('exp-from') || ''), t0 = String(fd.get('exp-to') || '');
      if (!f || !t0) {err.textContent = 'Escolha a data inicial e a final.'; return;}
      const fr = parseISO(f); let to = parseISO(t0); if (to > today)to = today;
      if (to < fr) {err.textContent = 'A data final tem de ser igual ou posterior à inicial.'; return;}
      if (dayDiff(to, fr) > 365) {err.textContent = 'O período máximo é de 366 dias.'; return;}
      R = {from:fr, to:to, N:dayDiff(to, fr) + 1, custom:true};
    } else {const n = Math.max(1, +pv || 7); R = {from:addDays(today, -(n - 1)), to:today, N:n, custom:false};}
    const full = camps.size === campaigns.length && Array.from(camps.values()).every(v=>!v);
    const sel = {camps:full ? null : camps, screens:sc.length === screens.length ? null : new Set(sc)};
    if (!isNil(fd.get('inc-img'))) {
      o.img = {sec:Math.max(0, Math.round(+fd.get('img-sec') || 0))};
    }
    if (!o.sum && !o.chart && !o.log && !o.img) {err.textContent = 'Escolha pelo menos uma parte do relatório.'; return;}
    closeModal(); toast('A gerar o PDF…'); doExport(o, sel, R); return;
  }
  if (!guard('campanhas.gerir')) return;
  const name = String(fd.get('name') || '').trim(), client = String(fd.get('client') || '').trim();
  const vs = fd.getAll('venue'), sv = fd.get('start'), noEnd = fd.get('noend') === '1', ev = noEnd ? iso(NOEND) : fd.get('end');
  const raw0 = fd.getAll('h0'), raw1 = fd.getAll('h1'), rawIv = raw0.map((v, q)=>[+v, +raw1[q]]);
  const ppm = parseFloat(String(fd.get('ppm')).replace(',', '.'));
  const dur = Math.round(parseFloat(String(fd.get('dur')).replace(',', '.')));
  const sales = String(fd.get('sales') || '').trim();
  const sSel = String(fd.get('sectorSel') || ''), sector = (sSel === '__other' ? String(fd.get('sectorOther') || '') : sSel).replace(/\s+/g, ' ').trim();
  if (!name) {err.textContent = 'Dê um nome à campanha.'; return;}
  if (sSel === '__other' && !sector) {err.textContent = 'Escreva o tipo de negócio ou escolha «Sem tipo definido».'; return;}
  if (sales && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sales)) {err.textContent = 'O e-mail do comercial não parece válido. Exemplo: nome@empresa.pt'; return;}
  if (!vs.length) {err.textContent = 'Escolha pelo menos um local.'; return;}
  if (!sv || !ev || parseISO(ev) < parseISO(sv)) {err.textContent = 'A data de fim tem de ser igual ou posterior à de início.'; return;}
  if (!rawIv.length || rawIv.some(v=>!(v[1] > v[0]))) {err.textContent = 'Em cada intervalo, a hora de fim tem de ser depois da hora de início.'; return;}
  const mg = mergeIvs(rawIv), h0 = mg.list[0][0], h1 = mg.list[mg.list.length - 1][1], cvl = mg.list;
  if (!(dur >= 3 && dur <= 60)) {err.textContent = 'Duração do vídeo: indique entre 3 e 60 segundos.'; return;}
  if (!(ppm >= 0.2 && ppm <= 12)) {err.textContent = 'Passagens por minuto: indique um valor entre 0,2 (1 a cada 5 minutos) e 12.'; return;}
  const ri = readItems(fd, h0, h1, parseISO(sv), parseISO(ev), cvl, dur);
  if (ri.err) {err.textContent = ri.err; return;}
  const data = {name:name, client:client || 'Sem cliente', venues:vs, start:parseISO(sv), end:parseISO(ev), noEnd:noEnd, h0:h0, h1:h1, ivs:cvl.length > 1 ? cvl : null, ppm:ppm, dur:dur, priority:fd.get('priority'), items:ri.items, manual:ri.manual, sales:sales, sector:sector, autoVaga:!isNil(fd.get('autoVaga'))};
  let c;
  if (f.dataset.id) {c = campById(f.dataset.id); Object.assign(c, data);}
  else {c = Object.assign({id:'C' + Date.now().toString(36), color:campaigns.length % 6 + 1}, data); campaigns.push(c);}
  applyShare(c, String(fd.get('shareWith') || ''));
  closeModal();
  const n = allIssues().reduce((a, g)=>a + (g.i.ids.indexOf(c.id) > -1 ? g.screens.length : 0), 0);
  
  audit(f.dataset.id ? 'Atualizou a campanha' : 'Criou a campanha', c.name);
  const warnIv = (mg.over ? ['Intervalos da campanha sobrepostos juntados em ' + ivTxt(cvl) + '.'] : []).concat(ri.warns);
  toast((f.dataset.id ? 'Campanha atualizada.' : 'Campanha criada.') + (warnIv.length ? ' Aviso: ' + warnIv.join(' ') : '') + (n ? ' Atenção: conflito de playlist em ' + n + (n === 1 ? ' ecrã.' : ' ecrãs.') : ''));
  if (state.view !== 'campanhas' && !f.dataset.id) {state.view = 'campanhas';}
  render();
});

/* ---------- listas compridas: 10 linhas e o botão «Ver tudo» ---------- */
const LIM = 10, LIM_ROWS = ['item', 'crow', 'ni', 'log', 'pl-item', 'pl-warn', 'stile'], limOpen = new Set();
const NARROW = window.matchMedia('(max-width: 700px)'), LIM_NARROW = 3;   /* no telemóvel, «Precisa de atenção» mostra só 3 alertas */
function limitRows() {
  const groups = [];
  document.querySelectorAll('tbody').forEach(function(tb) {
    if (tb.closest('.nt, [data-nolim]')) return;
    groups.push({box:tb, rows:Array.prototype.filter.call(tb.children, r=>r.tagName === 'TR'), after:tb.closest('.scroll-x') || tb.closest('table')});
  });
  document.querySelectorAll('body *').forEach(function(p) {
    if (p.tagName === 'TBODY') return;
    const by = {};
    Array.prototype.forEach.call(p.children, function(c) {
      const k = typeof c.className === 'string' ? c.className.split(' ')[0] : '';
      if (LIM_ROWS.indexOf(k) > -1)(by[c.tagName + '.' + k] = by[c.tagName + '.' + k] || []).push(c);
    });
    Object.keys(by).forEach(function(k) {if (by[k].length > 0)groups.push({box:p, rows:by[k], after:by[k][by[k].length - 1], kind:k});});
  });
  groups.forEach(function(g) {
    const rows = g.rows, n = rows.length; if (!n || !g.after) return;
    const nx = g.after.nextElementSibling, old = nx && nx.classList.contains('lim-more') ? nx : null;
    const card = g.box.closest('.card, .modal'), h = card && card.querySelector('h2, h3'), title = h ? h.textContent.trim() : '';
    const lim = (g.kind === 'item' && title === 'Precisa de atenção' && NARROW.matches) ? LIM_NARROW : LIM;
    if (n <= lim) {rows.forEach(function(r) {r.classList.remove('lim-h');}); if (old)old.remove(); return;}
    const key = title + '|' + (g.kind || 'tabela'), open = limOpen.has(key), mark = n + ':' + open + ':' + lim;
    if (rows[0].dataset.lim === mark && old) return;
    rows[0].dataset.lim = mark;
    rows.forEach(function(r, i) {r.classList.toggle('lim-h', !open && i >= lim);});
    const box = old || document.createElement('div'), b = old ? old.firstChild : document.createElement('button');
    box.className = 'lim-more'; b.className = 'btn'; b.dataset.a = 'lim-toggle'; b.dataset.k = key; b.textContent = open ? 'Mostrar só ' + lim : 'Ver tudo';
    if (!old) {box.appendChild(b); g.after.insertAdjacentElement('afterend', box);}
  });
}
document.addEventListener('change', function(e) {
  const fx = e.target.closest && e.target.closest('form[data-form=export]'), cc = $('#exp-camp-cnt'); if (fx && cc) cc.textContent = expCampLive(fx);
  const f = e.target.closest && e.target.closest('form[data-form=export]'), c = $('#exp-scr-cnt'); if (!f || !c) return;
  const a = f.querySelectorAll('input[name=scr]').length, k = f.querySelectorAll('input[name=scr]:checked').length;
  c.textContent = k === a ? 'Todos (' + a + ')' : k + ' de ' + a;
});
let limTm = null;
if (NARROW.addEventListener) NARROW.addEventListener('change', limitRows);
new MutationObserver(function() {clearTimeout(limTm); limTm = setTimeout(limitRows, 60);}).observe(document.body, {childList:true, subtree:true});

let lastY = window.scrollY || 0;
window.addEventListener('scroll', function() {
  const y = window.scrollY || 0, d = y - lastY;
  if (Math.abs(d) < 8) return;
  lastY = y;
  document.body.classList.toggle('nav-min', d > 0 && y > 80);
}, {passive:true});
try {const sv = localStorage.getItem('enif-theme'); if (sv === 'light' || sv === 'dark')applyTheme(sv);} catch (e) {/* sem ação */}
['click', 'change', 'submit'].forEach(function(ev) {document.addEventListener(ev, function() {queueSave();});});
window.addEventListener('beforeunload', function(e) {if (state.user && (saving || extraOps.length)) {e.preventDefault(); e.returnValue = '';}});
boot();
})();
