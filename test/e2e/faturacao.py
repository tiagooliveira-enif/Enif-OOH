"""Relatórios › «Faturação»: separador (só administrador), cartões por cliente (5 + «Ver mais»), ordem por ecrãs, pesquisa, mês (em curso + 3),
e-mails da contabilidade editáveis, «Enviar agora» (confirmação, e-mail com PDF e Cc num servidor SMTP falso), registo de envios («Ver o enviado»),
lembrete na IA, «Exportar PDF» e mês sem campanhas.
Corre: python3 test/e2e/faturacao.py"""
import subprocess, os, json, time, urllib.request, tempfile, datetime, socketserver, threading, re, base64
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8841

# servidor SMTP falso (guarda as mensagens; recusa «recusa@»)
inbox = []
class H(socketserver.StreamRequestHandler):
    def handle(self):
        w = lambda s: self.wfile.write((s + '\r\n').encode('latin1'))
        w('220 fake'); tos = []
        while True:
            l = self.rfile.readline()
            if not l: return
            l = l.decode('latin1').rstrip('\r\n'); u = l.upper()
            if u.startswith('EHLO'): w('250-fake'); w('250-AUTH PLAIN LOGIN'); w('250 8BITMIME')
            elif u.startswith('AUTH'): w('235 ok')
            elif u.startswith('MAIL FROM'): tos = []; w('250 ok')
            elif u.startswith('RCPT TO'):
                t = re.search(r'<([^>]+)>', l).group(1); tos.append(t)
                w('550 5.1.1 destinatario inexistente' if t.startswith('recusa@') else '250 ok')
            elif u.startswith('DATA'):
                w('354 go'); buf = b''
                while True:
                    x = self.rfile.readline()
                    if x == b'.\r\n': break
                    buf += x
                inbox.append({'tos': tos, 'raw': buf.decode('latin1')}); w('250 2.0.0 ok queued')
            elif u.startswith('QUIT'): w('221 bye'); return
            else: w('500 ?')
socketserver.ThreadingTCPServer.allow_reuse_address = True
smtp = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); threading.Thread(target=smtp.serve_forever, daemon=True).start()
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data + '/none.json',
           SMTP_HOST='127.0.0.1', SMTP_PORT=str(smtp.server_address[1]), SMTP_PLAIN='1', SMTP_USER='u', SMTP_PASS='p', SMTP_FROM='Enif DOOH <rel@enif.pt>')
B = 'http://127.0.0.1:%d' % port
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT); time.sleep(1.5)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    h = {'Content-Type': 'application/json'}
    tok = json.loads(urllib.request.urlopen(urllib.request.Request(B + '/api/login', data=json.dumps({'email': 't@x.pt', 'pass': 'segredo12'}).encode(), headers=h)).read())['token']
    h['Authorization'] = 'Bearer ' + tok
    def sync(ops): urllib.request.urlopen(urllib.request.Request(B + '/api/sync', data=json.dumps({'ops': ops}).encode(), headers=h, method='POST'))
    base = {'venue': 'Fórum do Minho', 'city': 'Braga', 'spot': 'Restauração', 'type': 'Painel horizontal', 'res': '1920×1080', 'limit': 4, 'order': [], 'draft': None, 'loc': {'addr': '', 'lat': None, 'lng': None, 'env': '', 'pop': None}}
    td = datetime.date.today(); first = td.replace(day=1); prev_first = (first - datetime.timedelta(days=1)).replace(day=1)
    iso = lambda d: d.isoformat()
    def camp(i, nome, cli, vens, sales='', start=prev_first, end=None):
        end = end or td + datetime.timedelta(days=10)
        return {'op': 'put', 'coll': 'campaigns', 'id': i, 'doc': {'id': i, 'name': nome, 'client': cli, 'venues': vens, 'start': iso(start), 'end': iso(end), 'h0': 0, 'h1': 24, 'ppm': 1, 'dur': 10, 'priority': 'Normal', 'manual': False, 'color': 1, 'items': [], 'sector': '', 'sales': sales, 'pauses': []}}
    V = ['Fórum do Minho', 'Aeroporto Sul', 'Centro Atlântico', 'Estação']
    sync([{'op': 'put', 'coll': 'screens', 'id': 'ECR-%03d' % (n + 1), 'doc': dict(base, id='ECR-%03d' % (n + 1), venue=V[n % 4], spot='Ecrã %d' % (n + 1))} for n in range(6)])
    sync([camp('C1', 'Alfa A', 'Alfa', V[:1], 'v@x.pt'), camp('C2', 'Alfa B', 'ALFA', V[:1], 'v@x.pt'),
          camp('C3', 'Beta', 'Beta', V[:3]), camp('C4', 'Gama', 'Gama', V[:2]), camp('C5', 'Delta', 'Delta', V[:1]),
          camp('C6', 'Epsilon', 'Épsilon', V[:1]), camp('C7', 'Zeta', 'Zeta', V[:4]), camp('C8', 'Oferta Natal', 'Ofertas', V[:1]), camp('C11', 'Oferta Boavista', 'Ofertas Marquês/Boavista', V[:2]),
          camp('C9', 'Sem cliente', '', V[:1]), camp('C10', 'Só este mês', 'Eta', V[:1], start=td, end=td + datetime.timedelta(days=3))])
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        ctx = br.new_context(viewport={'width': 1280, 'height': 1100}, accept_downloads=True); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email', 't@x.pt'); pg.fill('#lg-pass', 'segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]'); time.sleep(1)
        pg.click('[data-a=nav][data-v=relatorios]'); time.sleep(1)
        tabs = [x.strip() for x in pg.locator('[data-a=rep-tab]').all_inner_texts()]
        ok('o administrador vê três separadores, com «Faturação» no fim', tabs == ['Visão geral', 'Resumo anual por cliente', 'Faturação'])
        pg.click('[data-a=rep-tab][data-t="2"]'); time.sleep(1)
        ok('o separador fica ativo e o botão de cima é só «Exportar PDF»', pg.locator('[data-a=rep-tab][data-t="2"][aria-pressed=true]').count() == 1 and pg.locator('#head [data-a=fat-pdf]').count() == 1 and pg.locator('#head [data-a=fat-send]').count() == 0)
        opts = [x.strip() for x in pg.locator('#fat-mes option').all_inner_texts()]
        ok('o mês: o em curso e os 3 anteriores, e abre no que acabou', len(opts) == 4 and opts[0].endswith('(em curso)') and pg.input_value('#fat-mes') == str(prev_first.year * 12 + prev_first.month - 1))
        names = [x.strip() for x in pg.locator('#fat-list .card-h h2').all_inner_texts()]
        ok('no ecrã: 5 clientes, os que passam em mais ecrãs primeiro (depois alfabético), e «Ofertas» à parte no fim', names == ['Zeta', 'Beta', 'Gama', 'Alfa', 'Délta'.replace('é', 'e') if False else 'Delta', 'Ofertas (sem faturação)'])
        ok('os dois clientes «Ofertas» ficam juntos no fim, numa só caixa', pg.locator('#fat-list .card-h h2').all_inner_texts()[-1].strip() == 'Ofertas (sem faturação)' and pg.locator('#fat-list .card:has(h2:has-text("Ofertas")) tbody tr').count() == 2 and 'Ofertas Marquês/Boavista' in pg.locator('#fat-list .card:has(h2:has-text("Ofertas"))').inner_text() and 'Marquês' not in ' '.join(pg.locator('#fat-list .card-h h2').all_inner_texts()[:-1]))
        ok('«Ver mais» mostra quantos faltam; «Ver menos» volta', pg.locator('[data-a=fat-more]').inner_text().strip() == 'Ver mais (1 cliente)')
        pg.click('[data-a=fat-more]'); time.sleep(.3)
        ok('com tudo aberto aparece o último cliente', pg.locator('#fat-list .card-h h2').count() == 7 and 'Épsilon' in pg.locator('#fat-list').inner_text() and pg.locator('[data-a=fat-more]').inner_text().strip() == 'Ver menos')
        pg.click('[data-a=fat-more]'); time.sleep(.2)
        pg.click('[data-a=fat-of-open]'); time.sleep(.4)
        ok('«Escolher clientes» lista os clientes; os «Ofertas…» já vêm marcados e fixos', pg.locator('#modal-root form[data-form=fatof]').count() == 1 and pg.locator('#modal-root input[name=of]').count() == 9 and pg.locator('#modal-root input[name=of]:disabled:checked').count() == 2)
        pg.locator('#modal-root label:has-text("Delta") input').check(); pg.click('#modal-root button[type=submit]'); time.sleep(1.2)
        ok('o cliente escolhido passa para a caixa «Ofertas» e sai da lista', pg.locator('#fat-list .card:has(h2:has-text("Ofertas")) tbody tr').count() == 3 and 'Delta' not in ' '.join(pg.locator('#fat-list .card-h h2').all_inner_texts()[:-1]))
        pg.click('[data-a=fat-of-open]'); time.sleep(.4)
        ok('fica guardado ao reabrir', pg.locator('#modal-root label:has-text("Delta") input').is_checked())
        pg.locator('#modal-root label:has-text("Delta") input').uncheck(); pg.click('#modal-root button[type=submit]'); time.sleep(1.2)
        ok('retirar devolve o cliente à lista normal', pg.locator('#fat-list .card:has(h2:has-text("Ofertas")) tbody tr').count() == 2)
        pg.click('#fat-q'); pg.keyboard.type('alf'); time.sleep(.4)
        ok('a pesquisa filtra os clientes (sem acentos nem maiúsculas)', [x.strip() for x in pg.locator('#fat-list .card-h h2').all_inner_texts()] == ['Alfa'] and pg.locator('#fat-list tbody tr').count() == 2)
        pg.fill('#fat-q', ''); pg.keyboard.type('zeta'); time.sleep(.4)
        cel = pg.locator('#fat-list tbody tr td:nth-child(3)').first
        ok('locais: só 2 à vista, sem códigos, com «Ver mais» discreto', 'ECR-' not in cel.inner_text() and cel.locator('.fat-rest').is_hidden() and cel.locator('.fat-vs').inner_text() == 'Ver mais' and len(cel.inner_text().split('\n')) <= 3)
        cel.locator('.fat-vs').click(); time.sleep(.2)
        ok('«Ver mais» abre os restantes e passa a «Ver menos»', cel.locator('.fat-rest').is_visible() and cel.locator('.fat-vs').inner_text() == 'Ver menos')
        cel.locator('.fat-vs').click(); time.sleep(.2)
        ok('«Ver menos» volta a fechar', cel.locator('.fat-rest').is_hidden())
        pg.fill('#fat-q', ''); pg.keyboard.type('zzz'); time.sleep(.4)
        ok('sem resultados: mensagem simples', 'Nenhum cliente corresponde' in pg.inner_text('#fat-list'))
        pg.fill('#fat-q', ''); pg.keyboard.type(' '); pg.fill('#fat-q', ''); pg.keyboard.press('Backspace'); time.sleep(.3)
        ok('mostra quantas campanhas ficaram de fora por não terem cliente', 'campanha sem cliente não aparece' in pg.inner_text('.main, #view') .replace('\u00a0', ' '))
        ok('o registo começa vazio, com «Alterar e-mails» e «Enviar agora» no topo do cartão e o texto explicativo fechado', 'Ainda não há envios.' in pg.inner_text('#view') and pg.locator('.card-h [data-a=fat-mails-open]').count() == 1 and pg.locator('.card-h [data-a=fat-send]').count() == 1 and pg.locator('details.fit-det summary:has-text("Como funciona o envio")').count() == 1 and not pg.locator('details.fit-det').last.evaluate('d=>d.open'))
        # sem e-mails da contabilidade
        pg.click('[data-a=fat-send]'); time.sleep(.5)
        ok('sem e-mails da contabilidade: avisa em vez de enviar', 'Indique primeiro os e-mails' in pg.inner_text('body') and len(inbox) == 0 and pg.locator('#modal-root form').count() == 0)
        # e-mails editáveis (janela)
        pg.click('[data-a=fat-mails-open]'); time.sleep(.4)
        ok('«Alterar e-mails» abre uma janela com Para e Cc', pg.locator('#modal-root form[data-form=fatmails]').count() == 1 and pg.locator('#fat-to').count() == 1 and pg.locator('#fat-cc').count() == 1)
        pg.fill('#fat-to', 'mau'); pg.click('#modal-root button[type=submit]'); time.sleep(.5)
        ok('e-mail inválido: o aviso aparece na janela, que não fecha', 'inválido' in pg.inner_text('#form-err') and pg.locator('#modal-root form').count() == 1)
        pg.fill('#fat-to', 'conta@x.pt; outra@x.pt'); pg.fill('#fat-cc', 't@x.pt'); pg.click('#modal-root button[type=submit]'); time.sleep(1.2)
        ok('guarda e fecha', pg.locator('#modal-root form').count() == 0 and 'E-mails guardados' in pg.inner_text('body'))
        pg.click('[data-a=fat-mails-open]'); time.sleep(.4)
        ok('ao reabrir mostra o que foi guardado', pg.input_value('#fat-to') == 'conta@x.pt, outra@x.pt' and pg.input_value('#fat-cc') == 't@x.pt'); pg.click('#modal-root [data-a=close] >> nth=1'); time.sleep(.3)
        # enviar agora
        pg.click('[data-a=fat-send]'); time.sleep(.4)
        ok('«Enviar agora» pede confirmação, diz para onde segue e não envia ainda', pg.locator('#modal-root form[data-form=fatsend]').count() == 1 and 'conta@x.pt e outra@x.pt' in pg.inner_text('#modal-root') and 'cópia (Cc) para t@x.pt' in pg.inner_text('#modal-root') and len(inbox) == 0)
        pg.click('#modal-root .modal-f [data-a=close]'); time.sleep(.3)
        ok('cancelar não envia', len(inbox) == 0 and pg.locator('#modal-root form').count() == 0)
        pg.click('[data-a=fat-send]'); time.sleep(.4); pg.click('#modal-root button[type=submit]'); time.sleep(2.5)
        ok('enviado: chegou um e-mail à contabilidade, com cópia, e o PDF em anexo', len(inbox) == 1 and inbox[0]['tos'] == ['conta@x.pt', 'outra@x.pt', 't@x.pt'] and 'application/pdf' in inbox[0]['raw'] and 'faturacao-' in inbox[0]['raw'])
        m = re.search(r'filename="[^"]+"\r\nContent-Transfer-Encoding: base64\r\n\r\n([\s\S]*?)\r\n--', inbox[0]['raw'])
        ok('o anexo é um PDF', m is not None and base64.b64decode(re.sub(r'\s+', '', m.group(1)))[:5] == b'%PDF-')
        rows = pg.locator('.card:has([data-a=fat-send]) tbody tr')
        ok('o registo mostra o envio (mês, clientes, destinatários, Cc, estado) e «Ver o enviado»', rows.count() == 1 and 'conta@x.pt, outra@x.pt' in rows.first.inner_text() and 'Cc: t@x.pt' in rows.first.inner_text() and 'Enviado' in rows.first.inner_text() and 'manual' in rows.first.inner_text())
        pg.click('[data-a=fat-snap]'); time.sleep(.5)
        ok('«Ver o enviado» mostra a lista tal como seguiu, com o aviso e «Voltar à pré-visualização»', 'tal como seguiu' in pg.inner_text('#view') and pg.locator('[data-a=fat-back]').count() == 1 and pg.locator('#head [data-a=fat-pdf]').count() == 0 and pg.locator('#fat-list .card-h h2').count() >= 1)
        pg.click('[data-a=fat-back]'); time.sleep(.4)
        ok('voltar traz a pré-visualização', pg.locator('#fat-mes').count() == 1)
        # IA
        pg.click('[data-a=nav][data-v=painel]'); time.sleep(1.2)
        ok('lembrete na IA: «Faturação de … enviada à contabilidade»', 'enviada à contabilidade' in pg.inner_text('#view') and pg.locator('[data-a=fat-sug]').count() == 1)
        pg.click('[data-a=fat-sug]'); time.sleep(.8)
        ok('«Ver o enviado» no lembrete abre o envio em Relatórios', pg.locator('[data-a=fat-back]').count() == 1 and 'tal como seguiu' in pg.inner_text('#view'))
        pg.click('[data-a=fat-back]'); time.sleep(.3)
        # exportar
        with pg.expect_download() as d: pg.click('#head [data-a=fat-pdf]')
        f = d.value.path(); ok('«Exportar PDF» descarrega o PDF do mês', open(f, 'rb').read(5) == b'%PDF-' and d.value.suggested_filename.startswith('faturacao-'))
        # mês sem campanhas
        pg.select_option('#fat-mes', index=3); time.sleep(.5)
        ok('mês sem campanhas: diz-o', 'Sem campanhas em' in pg.inner_text('#view'))
        n = len(inbox); pg.click('[data-a=fat-send]'); time.sleep(.6)
        ok('e não envia nada', len(inbox) == n and 'não há nada a enviar' in pg.inner_text('body') and pg.locator('#modal-root form').count() == 0)
        pg.click('#head [data-a=fat-pdf]'); time.sleep(.5)
        ok('nem exporta', 'não há nada a exportar' in pg.inner_text('body'))
        # falha: destinatário recusado
        pg.select_option('#fat-mes', index=0); time.sleep(.4)
        pg.click('[data-a=fat-mails-open]'); time.sleep(.3); pg.fill('#fat-to', 'recusa@x.pt'); pg.click('#modal-root button[type=submit]'); time.sleep(1.2)
        pg.click('[data-a=fat-send]'); time.sleep(.4); pg.click('#modal-root button[type=submit]'); time.sleep(2)
        ok('destinatário recusado: o erro aparece na janela e o botão volta a ficar ativo', '550' in pg.inner_text('#form-err') and not pg.locator('#modal-root button[type=submit]').is_disabled())
        pg.click('#modal-root .modal-f [data-a=close]'); time.sleep(.5)
        pg.click('[data-a=nav][data-v=relatorios]'); time.sleep(.5); pg.click('[data-a=rep-tab][data-t="2"]'); time.sleep(.6)
        ok('a tentativa falhada fica no registo como «Falhou», com o motivo', 'Falhou' in pg.inner_text('.card:has([data-a=fat-send])') and '550' in pg.inner_text('.card:has([data-a=fat-send])'))
        ok('o separador anual continua a funcionar (e fecha a Faturação)', (pg.click('[data-a=rep-tab][data-t="1"]'), time.sleep(1.5), pg.locator('#fat-mes').count() == 0 and pg.locator('#an-cli').count() == 1)[2])
        ok('sem erros na página', errs == [])
        br.close()
finally:
    srv.terminate(); smtp.shutdown()
print('%d falhas' % len(fails)); raise SystemExit(1 if fails else 0)
