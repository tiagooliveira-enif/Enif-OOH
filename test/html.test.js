/* Verifica a estrutura da página: um só bloco <style>, chavetas equilibradas e nenhum CSS solto fora dele. */
const fs = require('fs'), assert = require('assert');
for (const f of ['public/app/index.html', 'public/player/index.html']) {
  const s = fs.readFileSync(f, 'utf8');
  const sem = s.replace(/<script[\s\S]*?<\/script>/g, '');
  const blocos = sem.match(/<style[\s\S]*?<\/style>/g) || [];
  assert.ok(blocos.length <= 1, f + ': mais de um bloco <style> (CSS pode ficar como texto)');
  const css = blocos.join('');
  assert.strictEqual(css.split('{').length, css.split('}').length, f + ': chavetas do CSS desequilibradas');
  const fora = sem.replace(/<style[\s\S]*?<\/style>/g, '');
  assert.ok(!/@media|\n\s*\.[\w-]+\s*\{/.test(fora), f + ': CSS fora do bloco <style>');
  console.log('PASS estrutura da página ' + f);
}

/* O gerador de PDF (jsPDF e fonte) carrega-se só ao gerar um PDF: não pode voltar a pesar no arranque. */
const app = fs.readFileSync('public/app/index.html', 'utf8');
assert.ok(!/<script[^>]+src="https:\/\/cdnjs[^>]+jspdf/i.test(app), 'jsPDF voltou a carregar no arranque');
assert.ok(!/const MONT = \{/.test(app), 'a fonte do PDF voltou para dentro da página');
assert.ok(/window\.MONT = \{/.test(fs.readFileSync('public/app/montserrat.js', 'utf8')), 'montserrat.js em falta');
assert.ok(app.length < 700000, 'index.html cresceu demais: ' + app.length);
console.log('PASS o PDF carrega-se a pedido e a página fica leve');
