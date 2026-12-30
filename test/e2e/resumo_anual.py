"""Relatórios › «Resumo anual por cliente»: separadores, cliente e ano, só contam as passagens do ano (31/12 e 1/1 ficam
cada um no seu ano), outro cliente não entra, e o PDF leva os mesmos números (PDF simulado, sem depender da internet).
Corre: python3 test/e2e/resumo_anual.py"""
import subprocess, os, json, time, urllib.request, tempfile, sqlite3, datetime
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8832
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json')
B = 'http://127.0.0.1:%d' % port
def start():
    p = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5); return p
srv = start(); fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
FAKE = """window.__pdf=[];window.jspdf={jsPDF:function(){const rec={texts:[],tables:[]};window.__pdf.push(rec);
const base={internal:{pageSize:{getWidth:()=>842,getHeight:()=>595}},splitTextToSize:t=>[String(t)],getTextWidth:()=>50,text:t=>{rec.texts.push(String(t));},
autoTable:function(o){rec.tables.push({head:o.head,body:o.body});this.lastAutoTable={finalY:(o.startY||0)+60};},lastAutoTable:{finalY:100},getNumberOfPages:()=>1,output:()=>new ArrayBuffer(8)};
return new Proxy(base,{get:(t,k)=>k in t?t[k]:(()=>({}))});}};"""
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    def camp(i, nome, cli, ven):
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': cli, 'venues': [ven], 'start': '2020-01-01', 'end': '2099-12-31', 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'sector': '', 'sales': '', 'pauses': []}}
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-001', 'doc': dict(base, id='ECR-001')}, {'op': 'put', 'coll': 'screens', 'id': 'ECR-002', 'doc': dict(base, id='ECR-002', venue='Outro Local', city='Porto', spot='Entrada')}])
    sync([camp('C1', 'Alfa Anual', 'Cliente Norte', 'Fórum do Minho'), camp('C2', 'Beta Anual', 'Cliente Norte', 'Fórum do Minho'), camp('C3', 'Gama Anual', 'Cliente Sul', 'Fórum do Minho'), camp('C4', 'Delta Anual', ' cliente  NORTE ', 'Fórum do Minho')])   # C4: o mesmo cliente escrito de outra maneira, sem nenhuma passagem
    srv.terminate(); srv.wait()
    Y = datetime.date.today().year; P = Y - 1
    con = sqlite3.connect(data + '/enif-data.db', timeout=10)
    def play(scr, camp_, dia, hora, n):
        con.execute('INSERT OR REPLACE INTO plays_agg(screen,camp,file,day,hour,n,bad,sec) VALUES(?,?,?,?,?,?,?,?)', (scr, camp_, 'f1', dia, hora, n, 0, 300))
    play('ECR-001', 'C1', '%d-03-10' % P, 10, 30); play('ECR-001', 'C1', '%d-03-10' % P, 11, 20)      # Alfa, março
    play('ECR-002', 'C1', '%d-03-11' % P, 10, 15)                                                       # Alfa, outro ecrã
    play('ECR-001', 'C2', '%d-07-05' % P, 12, 40)                                                       # Beta, julho
    play('ECR-001', 'C1', '%d-12-31' % P, 9, 5)                                                         # último dia do ano passado: conta
    play('ECR-001', 'C1', '%d-01-01' % Y, 9, 7)                                                         # 1 de janeiro deste ano: não conta no ano passado
    play('ECR-001', 'C1', '%d-12-31' % (P - 1), 9, 3)                                                   # há dois anos: não conta
    play('ECR-001', 'C3', '%d-03-10' % P, 10, 9)                                                        # outro cliente
    con.commit(); con.close()
    srv = start()
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        ctx = br.new_context(viewport={'width': 1280, 'height': 1100}, accept_downloads=True); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.add_init_script(FAKE)
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=relatorios]'); time.sleep(1)
        tabs = [x.strip() for x in pg.locator('[data-a=rep-tab]').all_inner_texts()]
        ok('três separadores: Visão geral, Resumo anual por cliente e Faturação (o administrador)', tabs == ['Visão geral', 'Resumo anual por cliente', 'Faturação'])
        ok('a Visão geral é a que abre, com o botão Exportar PDF e o período', pg.locator('[data-a=rep-tab][data-t="0"][aria-pressed=true]').count() == 1 and pg.locator('[data-a=export]').count() == 1 and pg.locator('[data-a=period]').count() > 0)
        pg.click('[data-a=rep-tab][data-t="1"]'); time.sleep(1.8)
        ok('o separador do resumo anual fica ativo', pg.locator('[data-a=rep-tab][data-t="1"][aria-pressed=true]').count() == 1)
        ok('mostra o cliente e o ano, e abre no ano passado', pg.input_value('#an-cli') == 'cliente norte' and pg.input_value('#an-ano') == str(P))
        ok('nomes parecidos (maiúsculas, espaços a mais) contam como um só cliente', pg.locator('#an-cli option').all_inner_texts() == ['Cliente Norte', 'Cliente Sul'])
        ok('os anos vão do primeiro ano das campanhas até ao atual', pg.locator('#an-ano option').count() == Y - 2020 + 1)
        k = [x.strip() for x in pg.locator('.kpis .kpi .val').all_inner_texts()]
        ok('totais do ano passado: 3 campanhas (2 com passagens + 1 sem), 110 passagens, 2 ecrãs (conta 31/12, não conta 1/1 nem o ano anterior)', len(k) == 4 and k[0] == '3' and k[1] == '110' and k[3] == '2')
        notes = [x.replace('\u00a0', ' ').strip() for x in pg.locator('.kpis .kpi .note').all_inner_texts()]
        ok('a campanha sem passagens é contada e avisada', notes[0] == '1 sem passagens')
        ok('compara com o ano anterior (face a %d)' % (P - 1), notes[1].startswith('+') and notes[1].endswith('face a %d' % (P - 1)) and notes[2].endswith('face a %d' % (P - 1)))
        txt = pg.inner_text('.an-sum').replace('\u00a0', ' ')
        ok('frase-resumo em português corrido', txt.startswith('Em %d, Cliente Norte teve 3 campanhas em 2 ecrãs, com 110 passagens' % P) and 'O mês mais forte foi março.' in txt)
        ok('as visualizações estimadas aparecem', len(k) == 4 and k[2] not in ('', '0'))
        ok('a nota «Sobre estes números» vem fechada e abre com a setinha', pg.locator('details.fit-det summary').inner_text().strip() == 'Sobre estes números' and not pg.locator('details.fit-det').evaluate('d=>d.open') and not pg.locator('details.fit-det p').is_visible())
        pg.click('details.fit-det summary'); time.sleep(.3)
        ok('aberta, mostra o período e o aviso de estimativa', pg.locator('details.fit-det p').is_visible() and 'não são uma contagem exata' in pg.locator('details.fit-det p').inner_text())
        pg.click('details.fit-det summary')
        ok('o botão de cima é «Exportar PDF» do resumo', pg.locator('[data-a=anual-pdf]').count() == 1 and pg.locator('[data-a=export]').count() == 0)
        t1 = pg.locator('table.tbl').nth(0)
        rows = [x.replace('\u00a0', ' ') for x in t1.locator('tbody tr').all_inner_texts()]
        ok('por campanha: só as do cliente, da maior para a menor', len(rows) == 3 and 'Alfa Anual' in rows[0] and 'Beta Anual' in rows[1] and 'Delta Anual' in rows[2] and 'Sem passagens' in rows[2] and 'Gama Anual' not in pg.inner_text('main, #page, body'))
        ok('por campanha: as datas e as passagens certas', '10 mar a 31 dez' in rows[0] and '5 jul a 5 jul' in rows[1] and '\t2\t70\t' in rows[0] and '\t1\t40\t' in rows[1])
        t2 = pg.evaluate("[...document.querySelectorAll('table.tbl')[1].querySelectorAll('tbody tr')].map(r=>[...r.children].slice(0,4).map(c=>c.textContent.trim()))")
        ok('por mês: 12 linhas, com março (1 campanha, 65), julho (1, 40) e dezembro (1, 5) preenchidos, janeiro vazio', len(t2) == 12 and t2[2][:3] == ['Março', '1', '65'] and t2[6][:3] == ['Julho', '1', '40'] and t2[11][:3] == ['Dezembro', '1', '5'] and t2[0][1] == '—')
        ok('mostra os 12 meses sem «Ver tudo» (a regra das 10 linhas não corta o resumo)', pg.locator('table.tbl').nth(1).locator('tbody tr:visible').count() == 12 and pg.locator('.lim-more').count() == 0)
        ok('por mês: os meses somam o total das visualizações', pg.evaluate("""(function(){const n=s=>+String(s).replace(/[^0-9]/g,'')||0;const r=[...document.querySelectorAll('table.tbl')[1].querySelectorAll('tbody tr')].map(x=>n(x.children[3].innerText));return r.reduce((a,b)=>a+b,0)===n(document.querySelectorAll('.kpis .kpi .val')[2].innerText)})()"""))
        pg.select_option('#an-cli', label='Cliente Sul'); time.sleep(1.5)
        k = [x.strip() for x in pg.locator('.kpis .kpi .val').all_inner_texts()]
        ok('outro cliente: 1 campanha, 9 passagens, 1 ecrã', len(k) == 4 and k[0] == '1' and k[1] == '9' and k[3] == '1')
        pg.select_option('#an-cli', label='Cliente Norte'); pg.select_option('#an-ano', str(Y)); time.sleep(1.8)
        k = [x.strip() for x in pg.locator('.kpis .kpi .val').all_inner_texts()]
        ok('ano em curso: só o 1 de janeiro (7 passagens, 3 campanhas)', len(k) == 4 and k[0] == '3' and k[1] == '7')
        ok('o ano em curso diz «até hoje»', 'até hoje' in pg.locator('#an-ano option[selected], #an-ano').first.inner_text())
        pg.select_option('#an-ano', str(P - 1)); time.sleep(1.8)
        k = [x.strip() for x in pg.locator('.kpis .kpi .val').all_inner_texts()]
        ok('há dois anos: 3 passagens', len(k) == 4 and k[1] == '3')
        ok('sem passagens no ano anterior, diz-o em vez de inventar uma percentagem', pg.locator('.kpis .kpi .note').nth(1).inner_text().strip() == 'Sem passagens em %d' % (P - 2))
        pg.select_option('#an-ano', str(2020)); time.sleep(1.8)
        ok('ano sem passagens diz que não há reproduções', 'Sem reprodu' in pg.inner_text('body') and pg.locator('.kpis').count() == 0)
        pg.select_option('#an-ano', str(P)); time.sleep(1.8)
        with pg.expect_download() as dl:
            pg.click('[data-a=anual-pdf]')
        ok('o PDF descarrega com o nome do cliente e do ano', dl.value.suggested_filename == 'resumo-anual-cliente-norte-%d.pdf' % P)
        rec = pg.evaluate('window.__pdf[window.__pdf.length-1]')
        ok('o PDF tem o título, o cliente e o ano', 'Resumo anual de campanhas' in rec['texts'] and 'Cliente Norte' in rec['texts'] and str(P) in rec['texts'])
        tb = rec['tables']
        ok('o PDF traz os mesmos totais', tb[0]['body'][0][0] == '3' and tb[0]['body'][0][1] == '110' and tb[0]['body'][0][3] == '2')
        ok('o PDF traz as campanhas só do cliente', [r[0] for r in tb[1]['body']] == ['Alfa Anual', 'Beta Anual', 'Delta Anual'])
        ok('o PDF traz os meses (12) e os ecrãs onde passou (2)', len(tb[2]['body']) == 12 and len(tb[3]['body']) == 2)
        # períodos: semestres e trimestres
        ok('o seletor de período tem «Ano inteiro» e dois grupos (semestres e trimestres) com os meses', pg.locator('#an-per optgroup').count() == 2 and pg.locator('#an-per option').count() == 7 and '1.º trimestre (jan a mar)' in pg.locator('#an-per').inner_text())
        def kv(): return [x.strip() for x in pg.locator('.kpis .kpi .val').all_inner_texts()]
        def months(): return pg.evaluate("[...document.querySelectorAll('table.tbl')[1].querySelectorAll('tbody tr')].map(r=>[...r.children].slice(0,4).map(c=>c.textContent.trim()))")
        pg.select_option('#an-per', 't1'); time.sleep(1.8)
        k = kv(); m = months()
        ok('1.º trimestre: 65 passagens (só março) e 3 campanhas (1 com passagens, 2 sem)', k[0] == '3' and k[1] == '65')
        ok('1.º trimestre: a tabela por mês só tem janeiro, fevereiro e março', [r[0] for r in m] == ['Janeiro', 'Fevereiro', 'Março'] and m[2][2] == '65')
        ok('1.º trimestre: a frase-resumo diz o período', pg.inner_text('.an-sum').replace('\u00a0', ' ').startswith('No 1.º trimestre de %d, Cliente Norte' % P))
        ok('1.º trimestre: compara com o mesmo trimestre do ano anterior (sem passagens)', 'Sem passagens em %d' % (P - 1) in pg.inner_text('.kpis'))
        pg.select_option('#an-per', 't3'); time.sleep(1.8)
        k = kv(); m = months()
        ok('3.º trimestre: 40 passagens (julho) e meses julho a setembro', k[1] == '40' and [r[0] for r in m] == ['Julho', 'Agosto', 'Setembro'])
        pg.select_option('#an-per', 's2'); time.sleep(1.8)
        k = kv(); m = months()
        ok('2.º semestre: 45 passagens (julho 40 + dezembro 5) e seis meses', k[1] == '45' and len(m) == 6 and m[0][0] == 'Julho' and m[5][0] == 'Dezembro')
        with pg.expect_download() as dl2:
            pg.click('[data-a=anual-pdf]')
        ok('PDF do semestre: nome com a sigla do período', dl2.value.suggested_filename == 'resumo-cliente-norte-%d-s2.pdf' % P)
        rec2 = pg.evaluate('window.__pdf[window.__pdf.length-1]')
        ok('PDF do semestre: título sem «anual», período escrito e 6 meses', 'Resumo de campanhas' in rec2['texts'] and any('2.º semestre' in x for x in rec2['texts']) and len(rec2['tables'][2]['body']) == 6)
        pg.select_option('#an-per', 'ano'); time.sleep(1.8)
        ok('voltar a «Ano inteiro» repõe os 12 meses e os totais', kv()[1] == '110' and len(months()) == 12)
        pg.click('[data-a=rep-tab][data-t="0"]'); time.sleep(1)
        ok('voltar à Visão geral mostra o período e o Exportar PDF de sempre', pg.locator('[data-a=export]').count() == 1 and pg.locator('[data-a=period]').count() > 0 and pg.locator('#an-cli').count() == 0)
        pg.click('[data-a=rep-tab][data-t="1"]'); time.sleep(1.5)
        ok('ao voltar ao resumo anual mantém o cliente e o ano', pg.input_value('#an-cli') == 'cliente norte' and pg.input_value('#an-ano') == str(P))
        pg.set_viewport_size({'width': 390, 'height': 800}); time.sleep(.8)
        ok('no telemóvel não há deslocação para o lado', pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1'))
        ok('sem erros na consola da página', not errs)
        if errs: print(errs)
        br.close()
finally:
    srv.terminate()
print('\n%d falhas' % len(fails) if fails else '\nTUDO OK')
raise SystemExit(1 if fails else 0)
