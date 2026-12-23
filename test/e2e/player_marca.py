"""Player: ecrã da marca (grafite, estrela, «Enif DOOH»); anima só enquanto espera a primeira playlist; cabe em ecrã horizontal e vertical."""
import subprocess, os, time, tempfile, urllib.request
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
data = tempfile.mkdtemp(); port = 8794
env = dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port))
srv = subprocess.Popen(['node', '--disable-warning=ExperimentalWarning', 'server.js'], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
B = 'http://127.0.0.1:%d' % port
for _ in range(60):
    try: urllib.request.urlopen(B + '/app/'); break
    except Exception: time.sleep(.25)
fails = []
def ok(n, c):
    print(('PASS ' if c else 'FAIL ') + n)
    if not c: fails.append(n)
try:
    with sync_playwright() as p:
        br = p.chromium.launch(); errs = []
        for nome, vw, vh in (('horizontal', 1280, 720), ('vertical', 720, 1280)):
            ctx = br.new_context(viewport={'width': vw, 'height': vh}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.goto(B + '/player/?code=ECR-001&key=errada'); time.sleep(2.5)
            q = lambda js: pg.evaluate(js)
            ok(nome + ': a arrancar sem playlist mostra o ecrã da marca', q("getComputedStyle(document.querySelector('#brand')).display") == 'grid')
            ok(nome + ': fundo grafite', q("getComputedStyle(document.querySelector('#brand')).backgroundColor") == 'rgb(10, 11, 14)')
            ok(nome + ': tem a estrela, «Enif DOOH» e «A aguardar playlist»', q("!!document.querySelector('#brand svg') && /Enif\\s*DOOH/.test(document.querySelector('#brand').innerText) && /A aguardar playlist/.test(document.querySelector('#brand').innerText)"))
            ok(nome + ': à espera da playlist o brilho anima', q("getComputedStyle(document.querySelector('#brand .halo')).animationName") == 'bresp')
            ok(nome + ': cabe no ecrã (sem barras)', q("document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight"))
            ok(nome + ': o texto cabe dentro do ecrã', q("(function(){const r=document.querySelector('#brand .bx').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight;})()"))
            q("document.querySelector('#brand').classList.remove('wait'); document.querySelector('#brand-t').textContent = 'Praça Marquês'")
            ok(nome + ': só com o nome do local fica parado', q("getComputedStyle(document.querySelector('#brand .halo')).animationName") == 'none')
            ctx.close()
        ctx = br.new_context(viewport={'width': 1280, 'height': 720}); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(B + '/player/'); time.sleep(1.5)
        ok('«Configurar ecrã»: aparece sem código nem chave', pg.evaluate("getComputedStyle(document.querySelector('#setup')).display") == 'grid')
        ok('«Configurar ecrã»: fundo grafite, botão claro e marca', pg.evaluate("getComputedStyle(document.querySelector('#setup')).backgroundColor") == 'rgb(10, 11, 14)' and pg.evaluate("getComputedStyle(document.querySelector('#setup button')).backgroundColor") == 'rgb(241, 242, 244)' and pg.evaluate("!!document.querySelector('#setup svg') && /Enif\\s*DOOH/.test(document.querySelector('#setup').innerText)"))
        pg.fill('#setup input[name=code]', 'ECR-001'); pg.fill('#setup input[name=key]', 'chave-qualquer'); pg.click('#setup button'); time.sleep(1.5)
        ok('«Configurar ecrã»: Guardar e iniciar guarda o ecrã e deixa de pedir', pg.evaluate("localStorage.getItem('enif.code')") == 'ECR-001' and pg.evaluate("getComputedStyle(document.querySelector('#setup')).display") == 'none')
        ctx.close()
        ctx = br.new_context(viewport={'width': 1280, 'height': 720}, reduced_motion='reduce'); pg = ctx.new_page(); pg.goto(B + '/player/?code=ECR-001&key=errada'); time.sleep(2)
        ok('com «reduzir movimento» não anima', pg.evaluate("getComputedStyle(document.querySelector('#brand .halo')).animationName") == 'none')
        ok('sem erros na página', not errs)
        br.close()
finally:
    srv.terminate()
print('FALHAS:', len(fails))
