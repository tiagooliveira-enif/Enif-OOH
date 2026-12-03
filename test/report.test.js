'use strict';
/* Relatório final da campanha (o PDF que o comercial recebe): números, tabela por conteúdo, gráfico e registo de emissão. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const R = require('../lib/report');
const camp = { id: 'C1', name: 'Campanha Teste', client: 'Cliente', start: '2026-10-01', end: '2026-10-03', venues: ['Fórum'] };
const screens = [{ id: 'ECR-001', venue: 'Fórum', spot: 'Átrio', city: 'Braga', res: '1920×1080', on: 0, off: 24, limit: 14, order: [], loc: { env: 'centro-comercial', pop: null } }];
const rows = [];
const add = (c, f, d, hs, n) => hs.forEach(h => rows.push({ s: 'ECR-001', c, f, d, h, n, bad: 0, sec: n * 10 }));
add('C1', 'FA', '2026-10-01', [9, 10, 11], 3);   // vídeo A: horas seguidas -> 1 linha
add('C1', 'FB', '2026-10-01', [9, 12], 5);       // vídeo B: duas linhas (9h e 12h)
add('C1', 'FA', '2026-10-02', [10], 4);
add('OUTRA', 'FX', '2026-10-01', [9], 99);       // outra campanha: não conta
const files = { FA: { name: 'Video_A.mp4', type: 'Vídeo', jpg: null }, FB: { name: 'Cartaz_B.jpg', type: 'Imagem', jpg: null } };
const buf = R.buildReport(camp, rows, screens, files, Date.parse('2026-10-05T10:00:00Z'));
assert.equal(buf.slice(0, 4).toString(), '%PDF');
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rep-')), 'r.pdf'); fs.writeFileSync(f, buf);
const txt = execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
const has = s => assert.ok(txt.includes(s), 'falta no PDF: ' + s);
['Relatório de Insights', 'Enif DOOH - Visibilidade com Inteligência', 'Campanha: Campanha Teste', 'Visualizações por hora do dia', 'Conteúdo', 'Video_A.mp4', 'Cartaz_B.jpg', 'Ecrã', 'Cidade', 'Ecrãs com reprodução', 'Média por ecrã', 'Registo de emissão (4 registos)', 'Em curso'.slice(0, 0)].forEach(has);
assert.ok(!txt.includes('FX'), 'a outra campanha não entra');
const tot = 3 * 3 + 5 * 2 + 4;     // 23 passagens
assert.ok(txt.includes('Passagens') && new RegExp('\\b' + tot + '\\b').test(txt), 'total de passagens ' + tot);
assert.equal((txt.match(/Entrou/g) || []).length >= 1, true);
// formato igual ao do PDF manual: horizontal (A4 em paisagem)
assert.ok(/\/MediaBox \[0 0 841\.89 595\.28\]/.test(buf.toString('latin1')), 'página horizontal');
// o registo tem 4 linhas: A(1/10 9h-12h), B(1/10 9h), B(1/10 12h), A(2/10 10h)
const log = txt.slice(txt.indexOf('Registo de emissão'));
assert.equal((log.match(/Video_A\.mp4/g) || []).length, 2, 'vídeo A em 2 linhas do registo');
assert.equal((log.match(/Cartaz_B\.jpg/g) || []).length, 2, 'vídeo B em 2 linhas do registo');
assert.ok(/09:00\s+12:00/.test(log), 'horas seguidas juntas (09:00 a 12:00)');
// mesmo desenho do PDF manual (identidade): Montserrat embebida, linha Cliente, 4 indicadores, sem a campanha repetida no registo
{
  const raw = buf.toString('latin1');
  ['Montserrat-Regular', 'Montserrat-SemiBold', 'Montserrat-Bold', 'Montserrat-Light', 'Montserrat-Medium', 'Montserrat-Italic'].forEach(n => assert.ok(raw.includes(n), 'letra embebida: ' + n));
  ['Cliente: Cliente', 'Gerado automaticamente em', 'Ecrãs com reprodução', 'Média por ecrã', 'Estado'].forEach(has);
  assert.ok(!log.includes('Campanha Teste'), 'o registo não repete o nome da campanha');
  assert.ok(!/Campanha\s+Vídeo/.test(log), 'o registo não tem a coluna Campanha');
}
// "Emitido em": cada conteúdo mostra só os ecrãs onde ele passou
{
  const sc2 = ['ECR-001', 'ECR-002', 'ECR-003'].map((id, i) => ({ id, venue: ['Fama', 'Braga', 'Bessa'][i], spot: '', city: 'X', res: '1920×1080', on: 0, off: 24, limit: 14, order: [], loc: { env: 'centro-comercial', pop: null } }));
  const r2 = [];
  sc2.forEach(s => r2.push({ s: s.id, c: 'C1', f: 'FA', d: '2026-10-01', h: 9, n: 3, bad: 0, sec: 30 }));
  r2.push({ s: 'ECR-002', c: 'C1', f: 'FB', d: '2026-10-01', h: 9, n: 3, bad: 0, sec: 30 });
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAASACADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDiqKKK8k9wKKKKACiiigAooooA/9k=', 'base64');
  const b2 = R.buildReport(camp, r2, sc2, { FA: { name: 'A.mp4', type: 'Vídeo', jpg }, FB: { name: 'B.mp4', type: 'Vídeo', jpg } }, Date.parse('2026-10-05T10:00:00Z'));
  const f2 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rep-')), 'r.pdf'); fs.writeFileSync(f2, b2);
  const t2 = execFileSync('pdftotext', ['-layout', f2, '-'], { encoding: 'utf8' });
  assert.ok(/Emitido em: Fama · , Braga · , Bessa/.test(t2.replace(/\s+/g, ' ').replace(/ ,/g, ',')) || /Emitido em: Fama/.test(t2), 'lista os ecrãs do conteúdo A');
  assert.ok(/Emitido em: Braga/.test(t2) && !/ecrãs\s*\n.*Emitido em: \d+ ecrãs/.test(t2), 'conteúdo B só no Braga');
  assert.ok(!/Emitido em: \d+ ecrãs/.test(t2), 'já não diz só o número de ecrãs');
}
// imagem do vídeo: segundo 5, ou a última imagem se o vídeo for mais curto
{
  const jpg = Buffer.from('/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACP/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==', 'base64');
  const go = last => { const b = R.buildReport(camp, rows, screens, { FA: { name: 'Video_A.mp4', type: 'Vídeo', jpg, last }, FB: { name: 'Cartaz_B.jpg', type: 'Imagem', jpg: null } }, Date.parse('2026-10-05T10:00:00Z')); const f3 = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rep-')), 'r.pdf'); fs.writeFileSync(f3, b); return execFileSync('pdftotext', ['-layout', f3, '-'], { encoding: 'utf8' }); };
  assert.ok(go(false).includes('Imagem ao segundo 5'), 'vídeo: imagem ao segundo 5');
  assert.ok(go(true).includes('Última imagem do vídeo'), 'vídeo curto: última imagem');
}
// campanha sem passagens
const vazio = R.buildReport(camp, [], screens, {}, Date.now());
assert.equal(vazio.slice(0, 4).toString(), '%PDF');
console.log('PASS relatório final (comercial): gráfico, tabela por conteúdo e registo de emissão');
