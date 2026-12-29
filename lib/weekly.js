'use strict';
/* Resumo semanal: versão em HTML do e-mail (tabelas e estilos inline, para funcionar em Gmail, Outlook e telemóvel).
   Recebe o objeto d montado por weeklyData() em server.js. A versão em texto simples continua a existir como alternativa. */

const esc = s => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const NB = '\u00A0';
const C = { bg: '#eef0f3', card: '#ffffff', ink: '#16181d', mute: '#5d636e', line: '#e3e6eb', graf: '#0a0b0e', gold: '#ffc828', ok: '#1f9d55', warn: '#c77d00', bad: '#d64545', okBg: '#e8f6ee', warnBg: '#fff4de', badBg: '#fdecec' };
const F = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const dataLonga = iso => { const [y, m, d] = String(iso).split('-').map(Number); return d + ' de ' + MES[m - 1] + ' de ' + y; };
const brData = v => String(v).replace(/^(\d{4})-(\d{2})-(\d{2})/, (x, y, m, d) => d + '/' + m + '/' + y).replace(/ (\d)/, NB + '$1');
const dataCurta = iso => { const [, m, d] = String(iso).split('-'); return d + '/' + m; };

const dot = c => '<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:' + c + ';margin-right:8px;vertical-align:middle"></span>';
const pill = (txt, fg, bg) => '<span style="display:inline-block;padding:2px 9px;border-radius:99px;font-size:12px;font-weight:600;color:' + fg + ';background:' + bg + ';white-space:nowrap">' + esc(txt) + '</span>';

function tile(valor, rotulo, cor) {
  return '<td width="25%" valign="top" style="padding:0 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f9;border-radius:12px"><tr><td align="center" style="padding:14px 4px 12px">'
    + '<div style="font:700 26px/1.1 ' + F + ';color:' + (cor || C.ink) + '">' + valor + '</div>'
    + '<div style="font:12px/1.3 ' + F + ';color:' + C.mute + ';padding-top:4px">' + rotulo + '</div></td></tr></table></td>';
}
function section(titulo, corpo) {
  return '<tr><td style="padding:22px 28px 0"><div style="font:700 12px/1 ' + F + ';letter-spacing:.08em;text-transform:uppercase;color:' + C.mute + ';padding-bottom:10px;border-bottom:1px solid ' + C.line + '">' + esc(titulo) + '</div>'
    + '<div style="padding-top:12px;font:14px/1.55 ' + F + ';color:' + C.ink + '">' + corpo + '</div></td></tr>';
}
/* tabela simples: cols [{t, r}] (r = alinhado à direita), rows [[{h, r}]] com html por célula */
function table(cols, rows) {
  const th = cols.map(c => '<th align="' + (c.r ? 'right' : 'left') + '" style="padding:6px 8px;font:600 12px/1.3 ' + F + ';color:' + C.mute + ';border-bottom:1px solid ' + C.line + ';text-align:' + (c.r ? 'right' : 'left') + '">' + esc(c.t) + '</th>').join('');
  const tr = rows.map(r => '<tr>' + r.map((c, k) => '<td align="' + (cols[k].r ? 'right' : 'left') + '" valign="middle" style="padding:9px 8px;font:14px/1.4 ' + F + ';color:' + C.ink + ';border-bottom:1px solid ' + C.line + ';text-align:' + (cols[k].r ? 'right' : 'left') + '">' + c.h + '</td>').join('') + '</tr>').join('');
  return '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>' + th + '</tr>' + tr + '</table>';
}
const linha = (html) => '<div style="padding:3px 0">' + html + '</div>';
const vazio = txt => '<div style="color:' + C.mute + '">' + esc(txt) + '</div>';

const plural = (n, um, varios) => n + NB + (n === 1 ? um : varios);
/* o que está mal, por extenso: «2 ecrãs sem ligação · 1 com falhas · 2 alertas» */
function problemas(d) {
  const s = d.screens, off = s.bad.filter(x => x.status === 'offline').length, falhas = s.bad.length - off, P = [];
  if (off) P.push(plural(off, 'ecrã sem ligação', 'ecrãs sem ligação'));
  if (falhas) P.push(falhas + NB + 'com falhas');
  if (d.alerts.n) P.push(plural(d.alerts.n, 'alerta aberto', 'alertas abertos'));
  if (!P.length && d.health.length) P.push(d.health.length + NB + 'com sinais a ver');
  return { off, P, urgente: off > 0 || d.alerts.n > 0 };
}
function assunto(d) { const p = problemas(d); return '[Enif DOOH] Resumo da semana · ' + (p.P.length ? p.P.slice(0, 2).join(' · ').replace(/\u00A0/g, ' ') : 'tudo em ordem'); }

const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NB);
/* comparação com a semana anterior, só se houver base para comparar */
function vs(pl) {
  if (!pl.prev || pl.prev < 50) return '';
  const pc = Math.round((pl.week - pl.prev) / pl.prev * 100); if (!pc) return '<br><span style="color:' + C.mute + '">= semana anterior</span>';
  return '<br><span style="color:' + (pc < -10 ? C.bad : C.ok) + ';font-weight:600">' + (pc > 0 ? '+' : '−') + Math.abs(pc) + NB + '% vs semana anterior</span>';
}
function renderHtml(d) {
  const s = d.screens, p = problemas(d);
  const estado = !p.P.length
    ? { cor: C.ok, bg: C.okBg, t: 'Tudo em ordem', sub: 'Sem ecrãs com problemas nem alertas abertos.' }
    : { cor: p.urgente ? C.bad : C.warn, bg: p.urgente ? C.badBg : C.warnBg, t: p.P.join(' · '), sub: p.urgente ? 'Há ecrãs ou alertas que precisam da sua atenção.' : 'Nada urgente, mas vale a pena espreitar.' };

  const mais = (n, txt) => n > 0 ? '<div style="padding-top:8px;color:' + C.mute + ';font-size:13px">' + esc(txt) + '</div>' : '';
  const ecras = table([{ t: 'Ecrã' }, { t: 'Local' }, { t: 'Estado', r: 1 }],
    s.bad.map(x => [{ h: '<b>' + esc(x.venue) + '</b>' }, { h: esc(x.spot) }, { h: x.status === 'offline' ? pill('sem ligação', C.bad, C.badBg) : pill('com falhas', C.warn, C.warnBg), r: 1 }]))
    + (s.fora || s.novo ? '<div style="padding-top:8px;color:' + C.mute + '">' + (s.fora ? s.fora + ' desligado' + (s.fora > 1 ? 's' : '') + ' fora de horário' : '') + (s.fora && s.novo ? ' · ' : '') + (s.novo ? s.novo + ' ainda sem ligação' : '') + '</div>' : '');

  const ord = d.health.slice().sort((a, b) => (b.boots - a.boots) || (b.videos - a.videos)), topo = ord.slice(0, 5);
  const num = (n, forte) => n ? '<b style="color:' + (n >= forte ? C.bad : C.ink) + '">' + n + '</b>' : '<span style="color:#aeb3bb">–</span>';
  const saude = table([{ t: 'Ecrã' }, { t: 'Local' }, { t: 'Reinícios', r: 1 }, { t: 'Vídeos a falhar', r: 1 }],
    topo.map(r => [{ h: '<b>' + esc(r.venue) + '</b>' }, { h: esc(r.spot) }, { h: num(r.boots, 10), r: 1 }, { h: num(r.videos, 5), r: 1 }]))
    + mais((d.healthN || d.health.length) - topo.length, 'e mais ' + ((d.healthN || d.health.length) - topo.length) + ' ecrã' + ((d.healthN || d.health.length) - topo.length > 1 ? 's' : '') + ' com sinais a ver. Veja o detalhe na plataforma.')
    + '<div style="padding-top:8px;color:' + C.mute + ';font-size:13px">Reinícios sem motivo e vídeos que falharam nos últimos 7 dias. Os piores primeiro.</div>';

  const alertas = table([{ t: 'Alerta' }, { t: 'Ecrã', r: 1 }], d.alerts.list.map(a => [{ h: esc(a.title) }, { h: esc(a.screen || '–'), r: 1 }]))
    + mais(d.alerts.n - d.alerts.list.length, 'e mais ' + (d.alerts.n - d.alerts.list.length) + ' alerta(s).');

  const camps = '<div style="padding-bottom:12px;color:' + C.mute + '">' + d.campaigns.ativas + ' ativas · ' + d.campaigns.agendadas + ' agendadas · ' + d.campaigns.pausadas + ' em pausa</div>'
    + (d.campaigns.ini.length ? table([{ t: 'A começar nos próximos 7 dias' }, { t: 'Início', r: 1 }], d.campaigns.ini.map(c => [{ h: '<b>' + esc(c.name) + '</b>' }, { h: dataCurta(c.start), r: 1 }])) : '<div style="color:' + C.mute + '">Nenhuma campanha a começar nos próximos 7 dias.</div>')
    + '<div style="height:14px"></div>'
    + (d.campaigns.fim.length ? table([{ t: 'A terminar nos próximos 7 dias' }, { t: 'Fim', r: 1 }], d.campaigns.fim.map(c => [{ h: '<b>' + esc(c.name) + '</b>' }, { h: dataCurta(c.end), r: 1 }])) : '<div style="color:' + C.mute + '">Nenhuma campanha a terminar nos próximos 7 dias.</div>');

  const sistema = table([{ t: 'Item' }, { t: 'Valor', r: 1 }], [
    [{ h: 'Conteúdos a caducar nos próximos 30 dias' }, { h: '<b>' + d.expiring + '</b>', r: 1 }],
    ...(d.disk !== null && d.disk !== undefined ? [[{ h: 'Disco do servidor livre' }, { h: '<b' + (d.disk < 15 ? ' style="color:' + C.bad + '"' : '') + '>' + d.disk + NB + '%</b>', r: 1 }]] : []),
    [{ h: 'Cópia de segurança no servidor' }, { h: '<b>' + esc(brData(d.backup.server)) + '</b>', r: 1 }],
    [{ h: 'Cópia de segurança externa' }, { h: '<b>' + esc(brData(d.backup.ext)) + '</b>', r: 1 }]]);

  const cal = d.calendar
    ? (d.calendar.list.length ? table([{ t: 'Quando' }, { t: 'Evento' }], d.calendar.list.map(e => [{ h: '<b>' + esc(e.when) + '</b>' }, { h: esc(e.title) }])) : vazio('Nenhum evento de spots nos próximos 7 dias.'))
    : '';

  return '<!DOCTYPE html><html lang="pt-PT"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Resumo da semana</title></head>'
    + '<body style="margin:0;padding:0;background:' + C.bg + '"><div style="display:none;max-height:0;overflow:hidden">' + esc(estado.t + ' · ' + s.online + ' de ' + s.total + ' ecrãs online') + '</div>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + C.bg + '"><tr><td align="center" style="padding:24px 12px">'
    + '<table role="presentation" width="840" cellpadding="0" cellspacing="0" style="width:100%;max-width:840px;background:' + C.card + ';border-radius:16px;overflow:hidden">'
    // cabeçalho
    + '<tr><td style="background:' + C.graf + ';padding:26px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + '<td style="font:700 13px/1 ' + F + ';letter-spacing:.14em;color:' + C.gold + '">✦' + NB + 'ENIF' + NB + 'DOOH</td>'
    + '<td align="right" style="font:13px/1 ' + F + ';color:#aeb3bb">' + esc(dataLonga(d.today)) + '</td></tr></table>'
    + '<div style="font:700 26px/1.2 ' + F + ';color:#f1f2f4;padding-top:16px">Resumo da semana</div></td></tr>'
    // estado geral
    + '<tr><td style="padding:22px 28px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:' + estado.bg + ';border-radius:12px"><tr><td style="padding:14px 16px">'
    + '<div style="font:700 17px/1.3 ' + F + ';color:' + estado.cor + '">' + dot(estado.cor) + esc(estado.t) + '</div>'
    + '<div style="font:14px/1.4 ' + F + ';color:' + C.ink + ';padding-top:3px">' + esc(estado.sub) + '</div></td></tr></table></td></tr>'
    // números
    + '<tr><td style="padding:14px 24px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>'
    + tile(s.online + '<span style="font-size:15px;color:' + C.mute + '">/' + s.total + '</span>', 'ecrãs online', s.offline ? C.bad : C.ink)
    + tile(d.alerts.n, 'alertas abertos', d.alerts.n ? C.bad : C.ink)
    + tile(d.campaigns.ativas, 'campanhas ativas')
    + tile(fmt(d.plays.week), 'passagens em 7 dias' + vs(d.plays))
    + '</tr></table></td></tr>'
    + (s.bad.length || s.fora || s.novo ? section('Ecrãs', ecras) : '')
    + (d.health.length ? section('Saúde dos ecrãs · 7 dias', saude) : '')
    + (d.alerts.n ? section('Alertas abertos', alertas) : '')
    + (p.P.length ? '' : section('Estado', linha(dot(C.ok) + 'Todos os ' + s.total + NB + 'ecrãs online') + linha(dot(C.ok) + 'Sem problemas de saúde nos últimos 7 dias') + linha(dot(C.ok) + 'Nenhum alerta aberto')))
    + section('Campanhas', camps)
    + (d.calendar ? section('Calendário · próximos 7 dias', cal) : '')
    + section('Sistema', sistema)
    // botão
    + '<tr><td align="center" style="padding:28px 28px 8px"><a href="' + esc(d.url) + '" style="display:inline-block;background:' + C.graf + ';color:#ffffff;text-decoration:none;font:600 15px/1 ' + F + ';padding:14px 28px;border-radius:10px">Abrir a plataforma</a></td></tr>'
    + '<tr><td align="center" style="padding:14px 28px 26px;font:12px/1.5 ' + F + ';color:' + C.mute + '">Enviado automaticamente todas as segundas-feiras, às 8h.<br>Pode desligar este resumo nas suas notificações, dentro da plataforma.</td></tr>'
    + '</table></td></tr></table></body></html>';
}

module.exports = { renderHtml, assunto };
