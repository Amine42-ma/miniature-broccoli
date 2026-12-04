"""اختبار v15: التعلّم من الحوار + الإملاء (شبكة مُحاكاة). التشغيل: python3 test_learn.py"""
import json,os,re,threading,http.server,socketserver,functools
from playwright.sync_api import sync_playwright
H=os.path.dirname(os.path.abspath(__file__));WWW=os.path.join(H,'www')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{srv.server_address[1]}/index.html'
TC=[{"id":i,"n":"m%d"%i,"f":"openai","a":"auto","u":"https://mock.test/v1","k":"test-key-1234567890","m":"model-%d"%i,"on":1} for i in (1,2)]
CF={"ap":0,"cc":50,"th":0.85,"n":2,"lg":"ar","tb":0,"br":1,"spk":0,"lc":1}
CORS={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,OPTIONS'}
FACTS=[{"c":"ينتج التمثيل الضوئي الأكسجين في النباتات الخضراء","conf":0.95},{"c":"اتصل بي على test@example.com لأي سؤال","conf":0.95},{"c":"الأرض مسطحة تماماً بحسب العلم الحديث","conf":0.9}]
def mock(route,request):
    if request.method=='OPTIONS':return route.fulfill(status=204,headers=CORS)
    if request.url.endswith('/models'):return route.fulfill(status=200,headers=CORS,content_type='application/json',body='{"data":[]}')
    b=json.loads(request.post_data);sy=b['messages'][0]['content'];us=b['messages'][-1]['content'];m=b['model']
    if 'planning assistant' in sy:t='خطة'
    elif 'rigorous teacher' in sy:t=json.dumps({"facts":FACTS})
    elif 'fact-checker' in sy:
        cl=[x for x in us.split('CLAIMS:\n')[1].split('\n\nFormat')[0].split('\n') if x.strip()]
        t=json.dumps({"r":[{"i":i,"v":"false" if 'مسطحة' in x else "true","conf":.95} for i,x in enumerate(cl)]})
    else:t='النباتات الخضراء تنتج الأكسجين بالتمثيل الضوئي.'
    route.fulfill(status=200,headers=CORS,content_type='application/json',body=json.dumps({"choices":[{"message":{"content":t}}]}))
R=[]
def check(n,ok,d=''):R.append(bool(ok));print('PASS' if ok else 'FAIL','-',n,'' if ok else '→ '+str(d))
with sync_playwright() as p:
    br=p.chromium.launch();ctx=br.new_context(viewport={'width':390,'height':844})
    ctx.add_init_script("if(!localStorage.getItem('__s')){localStorage.setItem('__s','1');localStorage.setItem('cf2',%s);localStorage.setItem('tc',%s)}"%(json.dumps(json.dumps(CF)),json.dumps(json.dumps(TC))))
    ctx.route(re.compile(r'https://mock\.test/'),mock);pg=ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.goto(URL)
    check('عنوان نبراس',('نبراس' in pg.inner_text('h1')))
    pg.click('[data-t=tA]');pg.fill('#q','كيف تصنع النباتات غذاءها؟');pg.click('#snd');pg.wait_for_function("document.querySelector('#chat').textContent.includes('النتيجة')",timeout=15000)
    kb=pg.evaluate("JSON.parse(localStorage.getItem('kb')||'[]').map(x=>x.c)")
    check('حُفظت الحقيقة المؤكَّدة فقط',len(kb)==1 and 'الأكسجين' in kb[0],kb)
    check('البريد الحساس لم يُحفظ',not any('@' in c for c in kb))
    check('الحقيقة الخاطئة رُفضت',not any('مسطحة' in c for c in kb))
    check('خطوات التعلّم تظهر تحت الردّ',pg.locator('summary',has_text='ماذا تعلّمتُ').count()==1)
    check('لا أخطاء JS',not errs,errs)
    # إملاء عبر واجهة المتصفح (مُحاكاة)
    ctx2=br.new_context(viewport={'width':390,'height':844});ctx2.route(re.compile(r'https://mock\.test/'),mock)
    ctx2.add_init_script("localStorage.setItem('cf2',%s);localStorage.setItem('tc',%s);window.SpeechRecognition=window.webkitSpeechRecognition=function(){this.start=()=>setTimeout(()=>{this.onresult({results:[[{transcript:'ما هي الفوتونات؟'}]]});this.onend()},50)}"%(json.dumps(json.dumps({**CF,"lc":0})),json.dumps(json.dumps(TC))))
    pg2=ctx2.new_page();pg2.goto(URL);pg2.click('[data-t=tA]');pg2.click('#mic');pg2.wait_for_selector('.msg.u',timeout=8000)
    check('الإملاء يرسل السؤال المسموع',pg2.inner_text('.msg.u')=='ما هي الفوتونات؟',pg2.inner_text('#chat'))
    ctx3=br.new_context();pg3=ctx3.new_page();pg3.add_init_script("window.webkitSpeechRecognition=undefined;window.SpeechRecognition=undefined");pg3.goto(URL);pg3.click('[data-t=tA]');pg3.click('#mic')
    check('بلا إملاء: رسالة واضحة لا انهيار','غير متاح' in pg3.inner_text('#ms2'),pg3.inner_text('#ms2'))
    # حساب Google: داخل المتصفح رسالة واضحة، ومع إضافة أصلية مُحاكاة يظهر المستخدم ثم يخرج
    ctx4=br.new_context();pg4=ctx4.new_page();pg4.goto(URL);pg4.click('#gIn')
    check('خارج APK: رسالة واضحة','Android' in pg4.inner_text('#gMsg'),pg4.inner_text('#gMsg'))
    ctx5=br.new_context();ctx5.add_init_script("window.Capacitor={isNativePlatform:()=>true,Plugins:{FirebaseAuthentication:{signInWithGoogle:async()=>({user:{displayName:'Ali',email:'ali@example.com'}}),signOut:async()=>{},getCurrentUser:async()=>({user:null})}}}")
    pg5=ctx5.new_page();e5=[];pg5.on('pageerror',lambda e:e5.append(str(e)));pg5.goto(URL);pg5.click('#gIn');pg5.wait_for_function("document.querySelector('#gUser').textContent.includes('ali@example.com')",timeout=5000)
    check('دخول Google (محاكى): يظهر الحساب وزر الخروج',pg5.is_visible('#gOut') and not pg5.is_visible('#gIn'))
    pg5.click('#gOut');check('تسجيل الخروج يعيد الحالة',pg5.is_visible('#gIn') and 'غير مسجَّل' in pg5.inner_text('#gUser') and not e5,e5)
    br.close()
print(f'{sum(R)}/{len(R)} نجحت')
