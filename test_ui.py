"""اختبارات واجهة فعلية (Chromium بدون واجهة) على شاشة هاتف 390x844 — الشبكة كلها مُحاكاة، لا مفاتيح حقيقية.
التشغيل:  pip install playwright && playwright install chromium && python3 test_ui.py"""
import json,os,sys,threading,http.server,socketserver,functools,re,tempfile
from playwright.sync_api import sync_playwright
_H=os.path.dirname(os.path.abspath(__file__))
WWW=os.environ.get('WWW_DIR') or (os.path.join(_H,'www') if os.path.isdir(os.path.join(_H,'www')) else os.path.join(_H,'..','www'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=WWW));PORT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{PORT}/index.html'
SEED_TC=[{"id":1,"n":"mock","f":"openai","a":"auto","u":"https://mock.test/v1","k":"test-key-1234567890","m":"mock-model","on":1}]
CF={"ap":0,"cc":50,"th":0.85,"n":2,"lg":"ar","tb":0,"br":1,"cloudUrl":"","cloudKey":"","shareOut":0}
R=[];reqs=[]
def check(name,ok,detail=''):
    R.append((name,bool(ok)));print(('PASS' if ok else 'FAIL'),'-',name,('' if ok else '→ '+str(detail)))
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type,x-api-key,api-key,apikey,x-goog-api-key,prefer','access-control-allow-methods':'GET,POST,OPTIONS'}
mode={'planner':'ok'}
def mock(route,request):
    reqs.append((request.method,request.url,request.post_data or ''))
    if request.method=='OPTIONS':return route.fulfill(status=204,headers=CORS)
    u=request.url
    if u.endswith('/models'):return route.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({"data":[{"id":"mock-model"}]}))
    if u.endswith('/chat/completions'):
        b=json.loads(request.post_data);sy=b['messages'][0]['content'];us=b['messages'][-1]['content']
        if us=='ping':t='OK'
        elif 'concise planning assistant' in sy:t='خطة قصيرة'
        elif 'strict reviewer' in sy:t='{"ok":true,"issues":[]}'
        elif 'subtopics' in us:t='{"s":"oops"}' if mode['planner']=='bad' else '{"s":[]}'
        else:t='هذا ملف:\n```js filename=../../evil.js\nconsole.log(1)\n```'
        return route.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({"choices":[{"message":{"content":t}}],"usage":{"total_tokens":5}}))
    route.fulfill(status=404,headers=CORS,body='{}')
def sb(route,request):
    reqs.append((request.method,request.url,request.post_data or ''))
    if request.method=='OPTIONS':return route.fulfill(status=204,headers=CORS)
    route.fulfill(status=201,headers=CORS,body='')
def newpage(br,seed_tc=True,errs=None):
    ctx=br.new_context(viewport={'width':390,'height':844},locale='ar',accept_downloads=True)
    ctx.add_init_script("if(!localStorage.getItem('__s')){localStorage.setItem('__s','1');localStorage.setItem('cf2',%s);%s}"%(json.dumps(json.dumps(CF)),("localStorage.setItem('tc',%s);"%json.dumps(json.dumps(SEED_TC))) if seed_tc else ''))
    ctx.route(re.compile(r'https://mock\.test/'),mock);ctx.route(re.compile(r'https://proj\.supabase\.co/'),sb)
    ctx.route(re.compile(r'http://example\.com/'),lambda r,q:(reqs.append((q.method,q.url,'')),r.abort()))
    pg=ctx.new_page()
    if errs is not None:
        pg.on('pageerror',lambda e:errs.append('pageerror: '+str(e)));pg.on('console',lambda m:errs.append('console: '+m.text) if m.type=='error' and 'favicon' not in m.text else None)
    pg.goto(URL);return ctx,pg
with sync_playwright() as p:
    br=p.chromium.launch()
    # 1 تحميل + RTL + عدم وجود تمرير أفقي
    errs=[];ctx,pg=newpage(br,errs=errs)
    check('تحميل بلا أخطاء JS',not errs,errs)
    check('اتجاه RTL واللغة العربية',pg.evaluate("document.documentElement.dir=='rtl'&&document.documentElement.lang=='ar'"))
    check('لا تمرير أفقي على 390px',pg.evaluate("document.documentElement.scrollWidth<=window.innerWidth+1"),pg.evaluate("document.documentElement.scrollWidth"))
    check('عنوان نبراس v16',('v16' in pg.inner_text('h1')))
    os.makedirs('/tmp/shots',exist_ok=True);pg.screenshot(path='/tmp/shots/home.png')
    # 2 التبويبات
    ok=True
    for t in ['tC','tL','tA','tK','tB']:
        pg.click(f'[data-t={t}]');vis=pg.evaluate("[...document.querySelectorAll('main section')].filter(s=>!s.hidden).map(s=>s.id)")
        ok&=(vis==[t])
    check('التبويبات الخمسة تعرض قسماً واحداً فقط',ok)
    ctx.close()
    # 3 إضافة API + الحفظ بعد إعادة التشغيل
    ctx,pg=newpage(br,seed_tc=False)
    pg.fill('#ur','https://mock.test/v1');pg.fill('#ky','sk-testkey1234567890abc');pg.click('#ad')
    try:pg.wait_for_function("document.querySelector('#ms').textContent.includes('✓')",timeout=15000)
    except Exception:pass
    check('إضافة API مُحاكى واكتشاف نموذج',('✓' in pg.inner_text('#ms')),pg.inner_text('#ms'))
    pg.reload();check('الإعداد يبقى بعد إعادة فتح التطبيق','mock.test' in pg.inner_text('#tl'),pg.inner_text('#tl'))
    ctx.close()
    # 4 حارس http
    ctx,pg=newpage(br,seed_tc=False);reqs.clear()
    pg.fill('#ur','http://example.com');pg.fill('#ky','sk-testkey1234567890abc');pg.click('#ad');pg.wait_for_timeout(500)
    check('رفض إرسال المفتاح عبر http لموقع خارجي','رفضتُ' in pg.inner_text('#ms') and not any('example.com' in r[1] for r in reqs),pg.inner_text('#ms'))
    pg.fill('#ur','http://localhost:9');pg.click('#ad');pg.wait_for_timeout(1500)
    check('http المحلي (localhost) لا يُرفض مسبقاً','رفضتُ' not in pg.inner_text('#ms'),pg.inner_text('#ms'))
    ctx.close()
    # 5 وضع الكود بالعربية + اسم ملف آمن + مراجعة + تنزيل
    ctx,pg=newpage(br);reqs.clear()
    pg.click('[data-t=tA]');pg.fill('#q','اكتب لي ملف جافاسكربت');pg.click('#snd')
    try:pg.wait_for_selector('.file-actions button',timeout=15000)
    except Exception:pass
    bodies=' '.join(r[2] for r in reqs)
    check('كلمة «ملف» العربية تُفعّل وضع الكود تلقائياً','runnable source' in bodies)
    check('أُرسل طلب مراجعة الكود','strict reviewer' in bodies)
    with pg.expect_download(timeout=8000) as d:pg.click('.file-actions button')
    check('اسم الملف المنزَّل مُنقّى من ../',d.value.suggested_filename=='evil.js',d.value.suggested_filename)
    pg.screenshot(path='/tmp/shots/ask.png')
    ctx.close()
    # 6 استيراد المعرفة
    ctx,pg=newpage(br);dl=[];pg.on('dialog',lambda x:(dl.append(x.message),x.accept()))
    good=json.dumps([{"t":"a","c":"معلومة صحيحة طويلة بما يكفي","q":0.9},{"t":"b","c":"short"},{"t":"c","c":"x"*2000},{"t":"d","c":"Another valid imported fact here","q":5}]).encode()
    pg.click('[data-t=tK]');pg.set_input_files('#im',files=[{'name':'k.json','mimeType':'application/json','buffer':good}])
    pg.wait_for_timeout(400);n1=pg.evaluate('kb.length')
    pg.set_input_files('#im',files=[{'name':'k.json','mimeType':'application/json','buffer':good}]);pg.wait_for_timeout(400)
    check('استيراد: يقبل الصالح فقط (2 من 4) ويحدّ الثقة ≤ 1',n1==2 and pg.evaluate('kb.every(f=>f.q<=1)'),(n1,dl))
    check('إعادة استيراد نفس الملف تعمل ولا تكرّر',len(dl)==2 and 'استيراد 0' in dl[1] and pg.evaluate('kb.length')==2,dl)
    pg.set_input_files('#im',files=[{'name':'bad.json','mimeType':'application/json','buffer':b'{"a":1}'}]);pg.wait_for_timeout(400)
    check('ملف غير صالح يعطي رسالة واضحة','غير صالح' in dl[-1],dl)
    pg.reload();check('المعرفة المستوردة تبقى بعد إعادة الفتح',pg.evaluate('kb.length')==2)
    pg.click('[data-t=tK]')
    with pg.expect_download(timeout=8000) as d:pg.click('#ex')
    check('تصدير المعرفة ينزّل knowledge.json',d.value.suggested_filename=='knowledge.json')
    ctx.close()
    # 7 تنقية المشاركة الجماعية
    ctx,pg=newpage(br);reqs.clear()
    s=pg.evaluate("[sensitive('write to a@b.com now please'),sensitive('key sk-abcdefghijklmnopqrstuv'),sensitive('Water boils at 100 C at sea level.')]")
    check('مرشّح الحساسية: بريد/مفتاح يُمنعان والمعلومة العامة تمر',s==[True,True,False],s)
    pg.evaluate("""cfg.shareOut=1;cfg.cloudUrl='https://proj.supabase.co';cfg.cloudKey='anon-test-key';
    kb=[{id:'a1',t:'T',c:'Water boils at 100 degrees Celsius at sea level.',q:.9,n:1},{id:'a2',t:'T',c:'Contact me at someone@example.com for details please',q:.9,n:1},{id:'im-1',t:'T',c:'A clean imported fact that must not be shared',q:.9,n:1}]""")
    sent=pg.evaluate('pushLocalPending()');posts=[r for r in reqs if r[0]=='POST' and 'supabase' in r[1]]
    check('المشاركة: تُرسل المعلومة النظيفة فقط (1 من 3) بحالة pending',sent==1 and len(posts)==1 and '"status":"pending"' in posts[0][2] and 'Water boils' in posts[0][2],(sent,len(posts)))
    check('رسالة الحالة تذكر المتخطّى','تخطي 2' in pg.inner_text('#cloudStatus'),pg.inner_text('#cloudStatus'))
    check('لا يغادر مفتاح مزود الذكاء الاصطناعي إلى Supabase',not any('test-key-1234567890' in (r[2]+r[1]) for r in reqs if 'supabase' in r[1]))
    ctx.close()
    # 8 ردّ مخطِّط غير صالح
    mode['planner']='bad';ctx,pg=newpage(br)
    pg.click('[data-t=tL]');pg.fill('#tp','Topic');pg.click('#go')
    try:pg.wait_for_function("document.querySelector('#log').textContent.includes('⚠️')",timeout=15000)
    except Exception:pass
    lg=pg.inner_text('#log');check('ردّ مخطِّط معطوب يعطي خطأً مفهوماً (لا TypeError)','مواضيع فرعية صالحة' in lg and 'Cannot read' not in lg,lg[:200])
    ctx.close();br.close()
f=[n for n,o in R if not o];print(f'\n{len(R)-len(f)}/{len(R)} نجحت');sys.exit(1 if f else 0)
