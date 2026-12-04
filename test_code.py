"""اختبار v16: مكتبة الأكواد المشتركة (Supabase مُحاكى). التشغيل: python3 test_code.py"""
import json,os,re,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__));WWW=os.path.join(H,'www')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html'
CF={"ap":0,"cc":50,"th":0.85,"n":2,"lg":"ar","tb":0,"br":1,"spk":0,"lc":0,"cloudUrl":"https://proj.supabase.co","cloudKey":"sb_publishable_test","shareOut":0}
TC=[{"id":i,"n":"m%d"%i,"f":"openai","a":"auto","u":"https://mock.test/v1","k":"test-key-1234567890","m":"model-%d"%i,"on":1} for i in (1,2)]
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
LIB=[{"id":"u1","title":"ترتيب مصفوفة من الأصغر للأكبر","filename":"sort.js","language":"js","content":"function sortAsc(a){return [...a].sort((x,y)=>x-y)}"}]
posts=[];mode={'code':'ok'}
def sb(route,request):
    if request.method=='OPTIONS':return route.fulfill(status=204,headers=CORS)
    if request.method=='POST':posts.extend(json.loads(request.post_data));return route.fulfill(status=201,headers=CORS,body='')
    body=json.dumps(LIB) if 'shared_code' in request.url else '[]'
    route.fulfill(status=200,headers=CORS,content_type='application/json',body=body)
def mock(route,request):
    if request.method=='OPTIONS':return route.fulfill(status=204,headers=CORS)
    if request.url.endswith('/models'):return route.fulfill(status=200,headers=CORS,content_type='application/json',body='{"data":[]}')
    b=json.loads(request.post_data);sy=b['messages'][0]['content']
    if 'planning assistant' in sy:t='خطة'
    elif 'strict reviewer' in sy:t='{"ok":true,"issues":[]}'
    elif mode['code']=='secret':t='```js filename=cfg.js\nconst api_key = "abcd1234efgh5678";\nconsole.log(api_key);\n```'
    else:t='```js filename=hello.js\nconsole.log("hello world from my library");\n```'
    route.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({"choices":[{"message":{"content":t}}]}))
R=[]
def check(n,ok,d=''):R.append(bool(ok));print('PASS' if ok else 'FAIL','-',n,'' if ok else '→ '+str(d))
def page(br,tc):
    ctx=br.new_context(viewport={'width':390,'height':844});ctx.route(re.compile(r'https://mock\.test/'),mock);ctx.route(re.compile(r'https://proj\.supabase\.co/'),sb)
    ctx.add_init_script("if(!localStorage.getItem('__s')){localStorage.setItem('__s','1');localStorage.setItem('cf2',%s);%s}"%(json.dumps(json.dumps(CF)),("localStorage.setItem('tc',%s);"%json.dumps(json.dumps(TC))) if tc else ''))
    pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));msgs=[];pg.on('dialog',lambda d:(msgs.append(d.message),d.accept()));pg.goto(URL);return pg,errs,msgs
with sync_playwright() as p:
    br=p.chromium.launch()
    # 1) بلا مفتاح ذكاء اصطناعي: يجد كوداً معتمداً من المكتبة
    pg,errs,_=page(br,False);pg.wait_for_function("document.querySelector('#codeStatus').textContent.includes('1 كود')",timeout=8000)
    check('جلب المكتبة المعتمدة',True)
    pg.click('[data-t=tA]');pg.fill('#q','اكتب لي كود ترتيب مصفوفة');pg.click('#snd');pg.wait_for_selector('button:has-text("sort.js")',timeout=8000)
    check('بلا مفتاح: يعرض كوداً قريباً من المكتبة',True)
    pg.fill('#q','وصفة كيك الشوكولاتة');pg.click('#snd');pg.wait_for_timeout(500)
    check('سؤال غير مرتبط لا يعرض كوداً',pg.locator('button:has-text("sort.js")').count()==1,pg.locator('button:has-text("sort.js")').count())
    check('لا أخطاء JS (1)',not errs,errs)
    # 2) مع مفتاح: مشاركة بموافقة صريحة، ثم منع الكود الذي فيه سرّ
    pg,errs,msgs=page(br,True);pg.click('[data-t=tA]');pg.fill('#q','اكتب لي كود طباعة مرحبا');pg.click('#snd')
    pg.wait_for_selector('button:has-text("شارك hello.js")',timeout=15000)
    check('زر المشاركة يظهر بعد مراجعة مستقلة ناجحة',True)
    pg.click('button:has-text("شارك hello.js")');pg.wait_for_function("document.body.textContent.includes('أُرسل للمراجعة')",timeout=5000)
    check('سُئل المستخدم عن الموافقة',any('توافق' in m for m in msgs),msgs)
    check('أُرسل pending بالمحتوى الصحيح',len(posts)==1 and posts[0]['status']=='pending' and posts[0]['filename']=='hello.js' and 'hello world' in posts[0]['content'],posts)
    mode['code']='secret';pg.fill('#q','اكتب لي كود إعدادات');pg.click('#snd');pg.wait_for_selector('button:has-text("شارك cfg.js")',timeout=15000)
    pg.click('button:has-text("شارك cfg.js")');pg.wait_for_function("window.__x=1",timeout=1000);pg.wait_for_timeout(800)
    check('الكود الذي فيه مفتاح/كلمة سر لا يُرسل',len(posts)==1 and any('منعتُ' in m for m in msgs),(len(posts),msgs))
    check('لا أخطاء JS (2)',not errs,errs)
    br.close()
print(f'{sum(R)}/{len(R)} نجحت')
