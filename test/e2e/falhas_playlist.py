"""Falhas de reprodução: abrir/fechar a secção não pode mostrar, nem por instantes, a lista toda da playlist (limite de 10 linhas).
Corre: python3 test/e2e/falhas_playlist.py"""
import subprocess, os, json, time, urllib.request, tempfile, zlib, struct
from playwright.sync_api import sync_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); data=tempfile.mkdtemp(); port=8796
env=dict(os.environ, ENIF_DISK_MIN_FREE='0.0001', DATA_DIR=data, ADMIN_NAME='T', ADMIN_EMAIL='t@x.pt', ADMIN_PASS='segredo12', PORT=str(port), CONFIG_FILE=data+'/none.json')
srv=subprocess.Popen(['node','--disable-warning=ExperimentalWarning','server.js'],cwd=ROOT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT); time.sleep(1.5); B='http://127.0.0.1:%d'%port
def _png(w,h):
    raw=b''.join(b'\x00'+b'\x22\x55\xaa'*w for _ in range(h))
    ch=lambda t,d:struct.pack('>I',len(d))+t+d+struct.pack('>I',zlib.crc32(t+d)&0xffffffff)
    return b'\x89PNG\r\n\x1a\n'+ch(b'IHDR',struct.pack('>IIBBBBB',w,h,8,2,0,0,0))+ch(b'IDAT',zlib.compress(raw))+ch(b'IEND',b'')
PNG=_png(385,385)
fails=[]
def ok(n,c):
    print(('PASS ' if c else 'FAIL ')+n)
    if not c: fails.append(n)
def call(m,p,body=None,tok=None):
    h={'Content-Type':'application/json'}
    if tok:h['Authorization']='Bearer '+tok
    try: return json.loads(urllib.request.urlopen(urllib.request.Request(B+p,data=json.dumps(body).encode() if body is not None else None,headers=h,method=m)).read() or b'null')
    except urllib.error.HTTPError as e: print('ERRO',p,e.read()[:300]); raise
try:
    tok=call('POST','/api/login',{'email':'t@x.pt','pass':'segredo12'})['token']
    scr={'id':'ECR-001','venue':'Fórum','city':'Braga','spot':'Átrio','type':'Painel quadrado','res':'385×385','limit':14,'order':[],'draft':None,'loc':{'addr':'','lat':None,'lng':None,'env':'rua','pop':None},'on':0,'off':24}
    call('POST','/api/sync',{'ops':[{'op':'put','coll':'screens','id':'ECR-001','doc':scr}]},tok)
    req=urllib.request.Request(B+'/api/upload?name=a.png&mime=image/png&screens=ECR-001&secs=5',data=PNG,headers={'Authorization':'Bearer '+tok,'Content-Type':'application/octet-stream'},method='PUT')
    f=json.loads(urllib.request.urlopen(req).read())
    ops=[]
    for i in range(1,13):
        cid='C%d'%i
        ops.append({'op':'put','coll':'campaigns','id':cid,'doc':{'id':cid,'name':cid,'client':'c','venues':['Fórum'],'start':'2020-01-01','end':'2099-01-01','h0':0,'h1':24,'ppm':1,'dur':5,'priority':'Normal','manual':False,'color':1+(i%4),'items':[{'f':f['id'],'h0':None,'h1':None,'d0':None,'d1':None,'ppm':1}],'pauses':[]}})
    call('POST','/api/sync',{'ops':ops},tok)
    key=call('GET','/api/state',tok=tok)['screens'][0]['playerKey']
    call('POST','/api/player/plays',{'code':'ECR-001','key':key,'plays':[{'pid':'f%d'%k,'c':'C%d'%(1+k%12),'f':f['id'],'ts':int(time.time()*1000)-k*60000,'dur':0,'ok':0,'why':'não arrancou em 8 segundos'} for k in range(1,16)]})
    with sync_playwright() as p:
        br=p.chromium.launch(); errs=[]; pg=br.new_context(viewport={'width':1280,'height':800}).new_page(); pg.on('pageerror',lambda e: errs.append(str(e)))
        pg.goto(B+'/app/'); pg.wait_for_selector('#lg-email'); pg.fill('#lg-email','t@x.pt'); pg.fill('#lg-pass','segredo12')
        pg.click('form[data-form=login] button[type=submit]'); pg.wait_for_selector('[data-a=nav][data-v=ecras]')
        pg.click('[data-a=nav][data-v=ecras]'); time.sleep(.6); pg.click('[data-a=open-screen]:has-text("ECR-001")'); time.sleep(1)
        vis=lambda: pg.evaluate("()=>{const r=[...document.querySelectorAll('#modal-root .pl-item')];const L=[...document.querySelectorAll('#modal-root .log')];return {pl:[r.length,r.filter(x=>x.offsetParent!==null).length],logs:[L.length,L.filter(x=>x.offsetParent!==null).length],verTudo:[...document.querySelectorAll('#modal-root .lim-more button')].map(b=>b.textContent)}}")
        a=vis(); ok('antes: a playlist mostra 10 de 12 campanhas', a['pl']==[12,10])
        pg.click('[data-a=fails]'); time.sleep(.03); b=vis()
        ok('30 ms depois de abrir as falhas, a playlist continua nas 10 linhas', b['pl']==[12,10])
        ok('as falhas também respeitam o limite de 10 linhas', b['logs'][0]==16 and b['logs'][1]<=11)
        time.sleep(1.2); c=vis(); ok('depois de carregar, a playlist continua nas 10 linhas', c['pl']==[12,10] and c['logs'][0]==16)
        pg.click('[data-a=fails-hide]'); time.sleep(.5); d=vis(); ok('depois de fechar, volta a haver só o registo recente', d['pl']==[12,10] and d['logs']==[1,1])
        ok('zero erros JS', not errs)
        br.close()
finally:
    srv.terminate()
print('\nFALHAS', fails)
raise SystemExit(1 if fails else 0)
