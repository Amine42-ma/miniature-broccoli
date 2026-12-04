// بريد استلام البلاغات (مطلوب من Google Play لتطبيقات الذكاء الاصطناعي)
const REPORT_EMAIL='';
// طلب تخزين دائم حتى لا يمسح النظام المعرفة
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}

const $=s=>document.querySelector(s),E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},SV=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const SEED=['أساسيات البرمجة والخوارزميات','JavaScript','Python','HTML وCSS','SQL وقواعد البيانات','Git وإدارة الإصدارات','Linux وسطر الأوامر','الشبكات وبروتوكول HTTP','أمن التطبيقات','الذكاء الاصطناعي وتعلّم الآلة','اللغة العربية: النحو والصرف','اللغة الإنجليزية','الرياضيات','الفيزياء والكيمياء','التاريخ والجغرافيا'];
let tc=LS('tc',[]),cfg={br:0,th:.85,n:5,lg:'ar',cc:120,tb:0,ap:1,spk:1,lc:1,cloudUrl:'',cloudKey:'',shareOut:0,...LS('cf2',{})},kb=LS('kb',[]),sharedKB=LS('shared_kb',[]),st=LS('st',{a:0,r:0,c:0}),queue=LS('q',null)||[...SEED],stop=false,run=false,sc=0;

const TS=L=>`You are a rigorous teacher. Output ONLY valid JSON. State only facts you are highly sure of: no guesses, no invented APIs, versions, numbers or names. If unsure, omit the fact or give conf<0.6. Each fact must be atomic, self-contained and checkable. Write in ${L}; keep code and technical terms in English.`;
const VS=`You are a skeptical fact-checker with no stake in the claims. Judge each claim independently from your own knowledge. Verdicts: "true" (certainly correct), "false", "uncertain" (vague, outdated or not sure), "conflict" (contradicts a KNOWN fact). When in doubt choose "uncertain". Output ONLY valid JSON.`;
const CS=`You are a strict reviewer. Compare the DRAFT with the VERIFIED KNOWLEDGE and your own knowledge. List concrete errors, unsupported claims, and missing key points. ok=true only if there are none. Output ONLY valid JSON.`;
const AS=s=>`You are a careful, honest expert who reasons like Claude: work out what is really being asked, consider alternatives, check each claim before stating it, and prefer "I am not sure" to guessing. Answer clearly and concisely in the user's language, citing VERIFIED KNOWLEDGE items like [1]. `+(s?'If it is insufficient, say you have not learned this yet and name what should be learned. Do not answer from outside it.':'Use your own broad knowledge freely to give a complete, useful answer; mark with "(غير موثّق)" only claims you are genuinely unsure of.');

const nu=(f,u)=>f=='anthropic'?u.replace(/\/v1$/,''):f=='cohere'?u.replace(/\/v[12]$/,''):u;
const HD=t=>{const h={'content-type':'application/json'},a=t.a&&t.a!='auto'?t.a:{anthropic:'x-api-key',gemini:'x-goog-api-key',azure:'api-key'}[t.f]||'bearer';
 if(t.f=='anthropic'){h['anthropic-version']='2023-06-01';h['anthropic-dangerous-direct-browser-access']='true'}
 if(a=='bearer')h.authorization='Bearer '+t.k;else if(a!='none')h[a]=t.k;return h};
async function hx(url,h,b){const r=await fetch(url,{method:b?'POST':'GET',headers:h,body:b&&JSON.stringify(b),signal:typeof AbortSignal!='undefined'&&AbortSignal.timeout?AbortSignal.timeout(b?60000:12000):undefined}),tx=await r.text(),j=(()=>{try{return JSON.parse(tx)}catch{return{}}})();if(!r.ok)throw new Error(j.error?.message||(typeof j.error=='string'&&j.error)||j.message||tx.slice(0,160)||'HTTP '+r.status);const u=j.usage||{},g=j.usageMetadata||{};st.tk=(st.tk||0)+(u.total_tokens||((u.input_tokens||0)+(u.output_tokens||0))||g.totalTokenCount||0);return j}
async function llm(t,sys,usr,hs=[]){st.c++;sc++;const h=HD(t),U={role:'user',content:usr},M=[{role:'system',content:sys},...hs,U];
 if(t.f=='anthropic')return(await hx(t.u+'/v1/messages',h,{model:t.m,max_tokens:3000,system:sys,messages:[...hs,U]})).content.map(x=>x.text||'').join('');
 if(t.f=='gemini')return(await hx(`${t.u}/models/${t.m}:generateContent`,h,{systemInstruction:{parts:[{text:sys}]},contents:[...hs.map(x=>({role:x.role=='user'?'user':'model',parts:[{text:x.content}]})),{role:'user',parts:[{text:usr}]}]})).candidates[0].content.parts.map(x=>x.text||'').join('');
 if(t.f=='cohere')return(await hx(t.u+'/v2/chat',h,{model:t.m,messages:M})).message.content.map(x=>x.text||'').join('');
 const az=t.f=='azure',j=await hx(az?(/chat\/completions/.test(t.u)?t.u:`${t.u}/openai/deployments/${t.m}/chat/completions?api-version=2024-10-21`):t.u+'/chat/completions',h,az?{messages:M}:{model:t.m,messages:M});
 const o=j.choices?.[0]?.message?.content;if(o==null)throw new Error(j.error?.message||j.message||'ردّ غير متوقّع من الموقع: '+JSON.stringify(j).slice(0,150));return o}
async function J(t,sys,usr){for(let i=0;i<2;i++){const x=await llm(t,sys,usr);try{return JSON.parse(x.match(/\{[\s\S]*\}/)[0])}catch{}}throw new Error('ردّ غير صالح من النموذج (JSON)')}
const KN={openai:['gpt-4o-mini','gpt-4o','deepseek-chat','llama-3.3-70b-versatile','mistral-small-latest','sonar'],anthropic:['claude-sonnet-5-5','claude-haiku-5-5','claude-opus-5-5'],gemini:['gemini-2.5-flash','gemini-2.5-pro','gemini-2.0-flash'],cohere:['command-a-03-2025','command-r-plus','command-r'],azure:[]};
const xl=j=>(Array.isArray(j)?j:j.data||j.models||j.result||[]).map(x=>typeof x=='string'?x:x.id||x.name||x.model||x.model_name||'').map(x=>String(x).replace(/^models\//,'')).filter(Boolean);
const bases=(u,f)=>{u=u.replace(/\/(chat\/completions|completions|messages|models)$/,'');const v=/\/v\d+\w*$/.test(u);return[...new Set(v||['azure','anthropic','cohere'].includes(f)?[u]:[u,u+(f=='gemini'?'/v1beta':'/v1'),...(f=='openai'?[u+'/api/v1']:[])])]};
async function models(t,dg,fast){
 const nat={anthropic:'/v1/models',cohere:'/v1/models',gemini:'/models?pageSize=200'}[t.f]||'/models',
  ps=[nat,...['/models','/v1/models','/api/tags'].filter(x=>x!=nat)],cur=t.a&&t.a!='auto'?t.a:'bearer',
  alt=['bearer','x-api-key','api-key'].filter(a=>a!=cur).map(a=>HD({...t,f:'openai',a})),tr=[];
 ps.forEach((p,i)=>{tr.push([p,HD(t)]);if(!i)alt.forEach(h=>tr.push([p,h]))});
 if(t.f=='gemini')tr.push([nat+'&key='+t.k,{}]);if(fast)tr.length=1;
 for(const[p,h]of tr){try{const l=xl(await hx(t.u+p,h));if(l.length)return l}catch(e){dg.push('GET '+t.u.replace(/^https?:\/\//,'')+p.split('?')[0]+' ← '+e.message)}}
 return[]}

const act=()=>tc.filter(t=>t.on),brain=()=>tc.find(t=>t.id==cfg.br&&t.on)||act()[0];
const tok=s=>s.toLowerCase().match(/[\p{L}\p{N}#+]+/gu)||[];
const sim=(a,b)=>{const x=new Set(tok(a)),y=new Set(tok(b));let i=0;x.forEach(w=>y.has(w)&&i++);return i/(x.size+y.size-i||1)};
function allKnowledge(){return [...kb.map(f=>({...f,source:'محلية'})),...sharedKB.map(f=>({...f,source:'مشتركة'}))]}
function find(q,n=8){const base=allKnowledge(),Q=[...new Set(tok(q))],df={},S=base.map(f=>{const s=new Set(tok(f.t+' '+f.c));s.forEach(w=>df[w]=(df[w]||0)+1);return s});
 return base.map((f,i)=>({f,s:Q.reduce((a,w)=>a+(S[i].has(w)?Math.log(1+base.length/df[w]):0),0)})).filter(x=>x.s>0).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.f)}
const cloudReady=()=>/^https:\/\/[\w.-]+$/.test((cfg.cloudUrl||'').replace(/\/$/,''))&&!!cfg.cloudKey;
async function cloudRequest(path,method='GET',body){if(!cloudReady())throw new Error('أدخل رابط Supabase ومفتاح anon أولاً');const base=cfg.cloudUrl.replace(/\/$/,'');const h={'apikey':cfg.cloudKey,'Authorization':'Bearer '+cfg.cloudKey,'Content-Type':'application/json'};if(method==='POST')h['Prefer']='resolution=ignore-duplicates,return=minimal';const r=await fetch(base+'/rest/v1/'+path,{method,headers:h,body:body?JSON.stringify(body):undefined});if(!r.ok)throw new Error('Supabase HTTP '+r.status+': '+(await r.text()).slice(0,240));return method==='GET'?r.json():true}
async function pullShared(silent=false){pullCode();try{const rows=await cloudRequest('shared_knowledge?select=id,topic,content,confidence,review_count,created_at&status=eq.approved&order=created_at.desc&limit=1000');sharedKB=rows.map(x=>({id:'shared-'+x.id,t:x.topic||'معرفة مشتركة',c:x.content,q:+x.confidence||0,n:+x.review_count||1,source:'مشتركة'}));SV('shared_kb',sharedKB);list();$('#cloudStatus').textContent='✓ تمت مزامنة '+sharedKB.length+' معلومة مشتركة';if(!silent)log('☁️ تم جلب '+sharedKB.length+' معلومة مشتركة','ok');return sharedKB.length}catch(e){$('#cloudStatus').textContent='⚠️ '+e.message;if(!silent)log('تعذرت المزامنة: '+e.message,'no');throw e}}
const SENS=[/[\w.+-]+@[\w-]+\.[\w.-]+/,/(?:\+?\d[\s().-]?){9,}/,/\b(?:sk|gsk|xai|pplx|hf|nvapi|fw|csk|AIza|ghp|github_pat|eyJ)[-_A-Za-z0-9.]{16,}/,/[A-Za-z0-9+\/=_-]{32,}/,/https?:\/\/\S*[?&](?:key|token|apikey|api_key|secret|password)=/i],sensitive=x=>SENS.some(r=>r.test(String(x||'')));
async function submitShared(f){if(!cfg.shareOut||!cloudReady())return false;if(String(f.id||'').startsWith('im-')||f.pk)return false;const row={topic:String(f.t||'معرفة عامة').slice(0,180),content:String(f.c||'').slice(0,1800),confidence:Math.max(0,Math.min(1,+f.q||0)),review_count:Math.max(1,+f.n||1),status:'pending'};if(row.content.length<12||sensitive(row.content)||sensitive(row.topic))return false;await cloudRequest('shared_knowledge?on_conflict=content_hash','POST',[row]);return true}
async function pushLocalPending(){if(!cfg.shareOut)throw new Error('فعّل خيار المساهمة الطوعية أولاً');if(!cloudReady())throw new Error('أدخل إعدادات Supabase أولاً');let sent=0,skip=0;for(const f of kb.slice(-30)){if(f.sharedSubmitted)continue;if(await submitShared(f)){f.sharedSubmitted=1;sent++}else skip++}SV('kb',kb);$('#cloudStatus').textContent='✓ أُرسلت '+sent+' مساهمات إلى قائمة المراجعة؛ لا تظهر للآخرين قبل اعتمادها'+(skip?'\nتم تخطي '+skip+' (مستوردة أو تحتوي بيانات تبدو حساسة)':'');return sent}

let activityLog=LS('activity_log',[]);if(!Array.isArray(activityLog))activityLog=[];
const log=(t,c='')=>{const entry={t:String(t),c:String(c||''),at:Date.now()};activityLog.push(entry);activityLog=activityLog.slice(-300);SV('activity_log',activityLog);const d=document.createElement('div'),L=$('#log');d.className=c;d.textContent=entry.t;L.prepend(d);while(L.children.length>300)L.lastChild.remove()};
// استعادة سجل التعلّم والأسئلة التي أنشأها المخطّط في الجلسات السابقة.
activityLog.slice().reverse().forEach(x=>{const d=document.createElement('div');d.className=x.c||'';d.textContent=x.t||'';$('#log').append(d)});
const add=(c,t,s)=>{const d=document.createElement('div');d.className='msg '+c;d.textContent=t;if(s){const e=document.createElement('details'),p=document.createElement('small');e.innerHTML='<summary class="mu">خطوات التفكير</summary>';p.style.whiteSpace='pre-wrap';p.textContent=s.join('\n\n');e.append(p);d.append(e)}$('#chat').append(d);d.scrollIntoView({block:'end'})};
function R(){SV('kb',kb);SV('st',st);{const t=st.tk||0;$('#s5').textContent=t>=1e6?(t/1e6).toFixed(2)+'M':t>=1e3?(t/1e3).toFixed(1)+'k':t}$('#s1').textContent=kb.length;$('#s2').textContent=st.a+st.r?Math.round(100*st.a/(st.a+st.r))+'%':'–';$('#s3').textContent=st.r;$('#s4').textContent=st.c;list()}
function list(){const q=$('#fq').value.toLowerCase();$('#kl').innerHTML=allKnowledge().filter(f=>(f.t+f.c).toLowerCase().includes(q)).slice(-200).reverse().map(f=>`<div class="msg a"><small>${E(f.source||'محلية')} · ${E(f.t)} · ثقة ${f.q}${f.n>1?' · أكّده '+f.n+' نماذج':''}</small><br>${E(f.c)}${f.source==='مشتركة'?'':'<br><button class="g" data-d="'+E(f.id)+'">حذف</button>'}</div>`).join('')||'<p class="mu">لا توجد معرفة بعد. ابدأ من تبويب «تعلّم».</p>'}
function T(){$('#tl').innerHTML=tc.map(t=>`<div class="card row"><div><b>${E(t.n)}</b><br><small dir="ltr">${t.f} · ${E(t.m)}</small></div><label style="margin:0;flex:0"><input type="checkbox" data-o="${t.id}" ${t.on?'checked':''}>فعّال</label><button class="g" data-x="${t.id}" style="flex:0">حذف</button></div>`).join('')||'<p class="mu">لم تضف أي API بعد.</p>';
 $('#br').innerHTML=tc.map(t=>`<option value="${t.id}">${E(t.n)}</option>`).join('');$('#br').value=cfg.br}

const halt=()=>stop||sc>=cfg.cc||(cfg.tb>0&&(st.tk||0)>=cfg.tb);
async function study(tp,A,P){
 const L=cfg.lg=='ar'?'Arabic':'English';log('📚 موضوع جديد: '+tp);
 const{s}=await J(P,'Output ONLY valid JSON.',`You are a curious, rigorous student who wants to master: "${tp}". Plan ${cfg.n} ordered subtopics (core to advanced). For each, write 3 probing questions a strong learner would ask (how it works, why, common mistakes). Format: {"s":[{"t":"subtopic","q":["...","...","..."]}]}`);
 if(!Array.isArray(s)||!s.length)throw new Error('ردّ المخطِّط لا يحوي مواضيع فرعية صالحة؛ أعد المحاولة أو بدّل النموذج');
 for(const[i,x]of s.entries()){
  if(halt())break;
  const sub=x.t||String(x),qs=Array.isArray(x.q)?x.q:[],tr=A[i%A.length],vs=A.length>1?A.filter(y=>y!=tr).slice(0,1):[tr];
  log('🧩 '+sub+'\n'+qs.map(q=>'💬 '+q).join('\n'));
  const{facts}=await J(tr,TS(L),`Topic: ${tp}\nSubtopic: ${sub}\nAnswer these student questions as 6-10 atomic facts in total, each under 20 words, no filler (include common mistakes):\n${qs.join('\n')}\nFormat: {"facts":[{"c":"...","conf":0.0}]}`);
  const fs=(facts||[]).filter(f=>f.c&&!allKnowledge().some(k=>sim(k.c,f.c)>.8));
  if(!fs.length){log('↩︎ لا جديد');continue}
  log(`🗣️ ${tr.n} أجاب. 🔎 ${vs.map(v=>v.n).join(' + ')} يدقّق ${fs.length} معلومة`);
  const kn=find(sub+' '+fs.map(f=>f.c).join(' '),8).map(f=>'- '+f.c).join('\n')||'(none)',rs=[];
  for(const v of vs)rs.push((await J(v,VS,`KNOWN:\n${kn}\n\nCLAIMS:\n${fs.map((f,i)=>i+'. '+f.c).join('\n')}\n\nFormat: {"r":[{"i":0,"v":"true|false|uncertain|conflict","conf":0.0,"fix":"","why":""}]}`)).r||[]);
  fs.forEach((f,i)=>{const vd=rs.map(r=>r.find(y=>y.i==i)),c=Math.min(+f.conf||.5,...vd.map(y=>+y?.conf||0));
   if(!vd.some(y=>!y||y.v!='true')&&c>=cfg.th){const saved={id:Date.now()+'-'+i,t:tp+' › '+sub,c:f.c,q:+c.toFixed(2),n:A.length>1?1+vs.length:1};kb.push(saved);st.a++;log('✓ '+f.c,'ok');if(cfg.shareOut&&cloudReady())submitShared(saved).then(ok=>{if(ok){saved.sharedSubmitted=1;SV('kb',kb);log('☁️ أُرسلت للمراجعة الجماعية','ok')}else log('⏭ لم تُرسل للمراجعة (غير مؤهلة أو تبدو حساسة)')}).catch(e=>log('تعذّر إرسال المساهمة: '+e.message,'no'))}
   else{const w=vd.find(y=>y&&y.v!='true');st.r++;log('✗ '+f.c+' — '+(w?w.v+(w.why?': '+w.why:'')+(w.fix?' ⇒ '+w.fix:''):'ثقة أو حكم غير كافٍ'),'no')}});
  R()}}
async function auto(first){
 if(run)return;const A=act();if(!A.length)return log('أضف API من تبويب «اتصال» أولاً','no');
 run=true;stop=false;sc=0;$('#go').disabled=true;$('#sp').hidden=false;const P=brain();
 log(A.length>1?`🔀 ${A.length} نماذج: تدقيق متقاطع`:'ℹ️ نموذج واحد: المدقّق هو نفسه. أضف نماذج أخرى لدقة أعلى');
 try{
  while(!halt()){
   let tp=first||queue.shift();first='';
   if(!tp){const known=[...new Set(kb.map(f=>f.t.split(' › ')[0]))].slice(-40).join('; ')||'(nothing)';
    log('🧭 أسأل المعلّم عن المواضيع التالية الأجدر بالتعلّم');
    const{s}=await J(P,'Output ONLY valid JSON.',`You mentor a self-taught learner who wants broad, accurate knowledge: programming first, then languages, science and general knowledge. Already learned: ${known}. Propose 5 NEW topics not yet covered, most valuable first. Format: {"s":["..."]}`);
    queue.push(...(Array.isArray(s)?s:[]).filter(x=>typeof x=='string'));tp=queue.shift();if(!tp)break}
   SV('q',queue);await study(tp,A,P);if(!cfg.ap)break}
  log(cfg.tb>0&&(st.tk||0)>=cfg.tb?"⏸ بلغتُ سقف التوكنات. ارفعه من «اتصال» ثم اضغط «ابدأ» للمتابعة":sc>=cfg.cc?`⏸ بلغتُ الحد الأقصى (${cfg.cc} طلبًا). ارفعه من «اتصال» ثم اضغط «ابدأ» للمتابعة`:stop?'⏹ تم الإيقاف':'✅ انتهى')
 }catch(e){log('⚠️ '+e.message,'no')}
 run=false;$('#go').disabled=false;$('#sp').hidden=true;R()}

const TH=`You are a concise planning assistant. Do not reveal private chain-of-thought. Return only a short summary of the task, constraints, and checks needed before answering.`;
let hist=LS('chat_history',[]);if(!Array.isArray(hist))hist=[];
function saveChat(){hist=hist.slice(-400);SV('chat_history',hist)}
// استعادة الأسئلة والأجوبة السابقة بأمان كنص عادي، دون تفسير HTML.
hist.forEach(m=>{if(m&&['user','assistant'].includes(m.role)&&typeof m.content==='string')add(m.role==='user'?'u':'a',m.content)});
function extractCodeFiles(text){
 const out=[];const re=/```([\w.+-]*)\s*(?:filename|file|name)\s*=\s*["']?([^\s"'`]+)["']?\s*\n([\s\S]*?)```|```([\w.+-]*)\s*\n([\s\S]*?)```/g;let m,i=0;
 while((m=re.exec(text))){let lang=(m[1]||m[4]||'txt').toLowerCase(),name=m[2],body=m[3]??m[5]??'';if(!body.trim())continue;
 const extMap={javascript:'js',js:'js',typescript:'ts',ts:'ts',python:'py',py:'py',html:'html',css:'css',json:'json',xml:'xml',yaml:'yml',yml:'yml',bash:'sh',sh:'sh',sql:'sql',java:'java',kotlin:'kt',csharp:'cs',cs:'cs',cpp:'cpp',c:'c',glsl:'glsl',markdown:'md',md:'md',text:'txt',txt:'txt'};
 let ext=extMap[lang]||lang||'txt';if(!name)name=`generated-file-${++i}.${ext}`;if(!/\.[a-z0-9]{1,8}$/i.test(name))name+='.'+ext;out.push({name,body,lang});}
 return out;
}
const safeName=n=>String(n||'').split(/[\\/]/).pop().replace(/[^\w.\- \u0600-\u06FF]/g,'_').replace(/^\.+/,'').slice(0,80)||'file.txt';
async function downloadTextFile(name,body,type='text/plain'){name=safeName(name);const C=window.Capacitor,P=C&&C.Plugins;if(C&&C.isNativePlatform&&C.isNativePlatform()&&P&&P.Filesystem&&P.Share){try{const w=await P.Filesystem.writeFile({path:name,data:body,directory:'CACHE',encoding:'utf8'});await P.Share.share({title:name,url:w.uri});return}catch(e){if(/cancel|dismiss/i.test(String(e&&e.message||e)))return}}
const blob=new Blob([body],{type:type+';charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.style.display='none';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
function attachFiles(node,files,opts){if(!files.length)return;const wrap=document.createElement('div');wrap.className='file-actions';files.forEach((f,i)=>{const b=document.createElement('button');b.className='g';b.textContent='⬇ '+f.name;b.onclick=()=>downloadTextFile(f.name,f.body,f.name.endsWith('.json')?'application/json':'text/plain');wrap.append(b)});if(opts&&opts.share)files.forEach(f=>{const s=document.createElement('button');s.className='g';s.textContent='🌐 شارك '+f.name+' في المكتبة';s.onclick=async()=>{if(!confirm('سيُرسل هذا الكود إلى قائمة المراجعة العامة، ولن يراه الناس إلا بعد اعتماده. هل توافق؟'))return;try{await shareCode(f,opts.title);s.textContent='✓ أُرسل للمراجعة';s.disabled=true}catch(e){alert(e.message)}};wrap.append(s)});node.append(wrap);const note=document.createElement('div');note.className='file-note';note.textContent=`تم استخراج ${files.length} ملف/ملفات نصية من الإجابة. ملفات APK وGLB لا تُنشأ بمجرد كتابة كود؛ يلزم بناء Android أو تصدير نموذج ثلاثي الأبعاد فعلي.`;node.append(note)}

// ===== نبراس: صوت + تعلّم من الحوار =====
const SRW=window.SpeechRecognition||window.webkitSpeechRecognition;
function speak(t){try{if(!$('#spk').checked||!window.speechSynthesis)return;speechSynthesis.cancel();const x=String(t).replace(/```[\s\S]*?```/g,' ').slice(0,1200),u=new SpeechSynthesisUtterance(x);u.lang=/[\u0600-\u06FF]/.test(x)?'ar-SA':'en-US';speechSynthesis.speak(u)}catch{}}
async function listen(){
 const C=window.Capacitor,N=C&&C.Plugins&&C.Plugins.SpeechRecognition,b=$('#mic'),m=$('#ms2'),lang=cfg.lg=='ar'?'ar-SA':'en-US';
 b.disabled=true;b.textContent='🎙 أسمعك…';let txt='';
 try{
  if(N&&C.isNativePlatform&&C.isNativePlatform()){const p=await N.requestPermissions();if(p&&p.speechRecognition&&p.speechRecognition!='granted')throw new Error('لم تُمنح صلاحية الميكروفون');txt=((await N.start({language:lang,maxResults:1,partialResults:false,popup:false})).matches||[])[0]||''}
  else if(SRW){txt=await new Promise((ok,no)=>{const r=new SRW();r.lang=lang;r.onresult=e=>ok(e.results[0][0].transcript);r.onerror=e=>no(new Error(e.error||'خطأ في الإملاء'));r.onend=()=>ok('');r.start()})}
  else throw new Error('الإملاء الصوتي غير متاح هنا. اكتب سؤالك؛ قراءة الردود بصوت عالٍ تعمل.');
  if(txt){$('#q').value=txt;m.textContent='سمعتُ: '+txt;ask()}else m.textContent='لم أسمع شيئًا، أعد المحاولة.'
 }catch(e){m.textContent='⚠️ '+e.message}
 b.disabled=false;b.textContent='🎙 تحدّث'}
async function learnFromChat(q,a,P,C,d){
 if(!$('#lc').checked||halt())return;
 const box=document.createElement('details'),s=document.createElement('summary'),body=document.createElement('small'),step=t=>{body.textContent+=(body.textContent?'\n':'')+t;log(t)};
 s.className='mu';s.textContent='🧠 ماذا تعلّمتُ من هذا الحوار؟';body.className='th';box.append(s,body);d.append(box);
 try{
  const txt=a.replace(/```[\s\S]*?```/g,'[code]').slice(0,3000);
  step('١) أستخرج حقائق عامة قابلة للتحقق من الردّ');
  const{facts}=await J(P,TS(cfg.lg=='ar'?'Arabic':'English'),`From the ANSWER extract up to 5 atomic, general, checkable facts (each under 20 words). Skip opinions, code, and anything personal about the user.\nQUESTION: ${q}\nANSWER: ${txt}\nFormat: {"facts":[{"c":"...","conf":0.0}]}`);
  const fs=(Array.isArray(facts)?facts:[]).filter(f=>f&&typeof f.c=='string'&&f.c.length>=12&&f.c.length<=400&&!sensitive(f.c)&&!allKnowledge().some(k=>sim(k.c,f.c)>.8)).slice(0,5);
  if(!fs.length)return step('↩︎ لا جديد يستحق الحفظ');
  step(`٢) ${C.n} يدقّق ${fs.length} معلومة`+(C===P?' (النموذج نفسه: تدقيق أضعف، أضف نموذجًا ثانيًا)':''));
  const kn=find(q,8).map(f=>'- '+f.c).join('\n')||'(none)',r=(await J(C,VS,`KNOWN:\n${kn}\n\nCLAIMS:\n${fs.map((f,i)=>i+'. '+f.c).join('\n')}\n\nFormat: {"r":[{"i":0,"v":"true|false|uncertain|conflict","conf":0.0}]}`)).r||[];
  let ok=0;
  fs.forEach((f,i)=>{const y=r.find(x=>x.i==i),c=Math.min(+f.conf||.5,+y?.conf||0);
   if(y&&y.v=='true'&&c>=cfg.th){kb.push({id:Date.now()+'-c'+i,t:'من حوار › '+q.slice(0,50),c:f.c,q:+c.toFixed(2),n:C!==P?2:1});st.a++;ok++;step('✓ حفظتُ: '+f.c)}else{st.r++;step('✗ رفضتُ: '+f.c)}});
  step(`٣) النتيجة: حُفظت ${ok} من ${fs.length}`);R()
 }catch(e){step('⚠️ تعذّر التعلّم من هذا الحوار: '+e.message)}}
async function ask(){
 const q=$('#q').value.trim(),P=brain();if(!q)return;if(!P){$('#q').value='';add('u',q);hist.push({role:'user',content:q});const ks=find(q,6),answer=ks.length?ks.map((f,i)=>(i+1)+'. '+f.c).join('\n')+'\n\n⚠️ محتوى مولَّد بالذكاء الاصطناعي وقد يحتوي أخطاء، تحقّق منه.':(codeFind(q).length?'لا ردّ نصيًا بلا مفتاح ذكاء اصطناعي، لكن وجدتُ كودًا قريبًا في المكتبة المشتركة:':'لم أجد شيئًا عن هذا في المعرفة المحفوظة.');add('a',answer);showLib($('#chat').lastChild,codeFind(q));hist.push({role:'assistant',content:answer});saveChat();return}
 const C=act().find(x=>x!=P)||P,strict=$('#sr').checked,codeMode=$('#codeMode')?.checked||/\b(code|coding|program|script|apk|glb|zip|html|javascript|python)\b|ملف|كود|اكواد|أكواد|برمج|تطبيق|مشروع/i.test(q),reviewOn=$('#codeReview')?.checked!==false,ks=find(q,10),priorHist=hist.slice(-8);$('#q').value='';add('u',q);hist.push({role:'user',content:q});saveChat();
 if(strict&&!ks.length){const answer='لم أتعلّم هذا بعد. تعلّمه من تبويب «تعلّم»، أو ألغِ خيار «من معرفته المتعلَّمة فقط».';add('a',answer);hist.push({role:'assistant',content:answer});saveChat();return}
 const requested=$('#fileType')?.value||'auto',ctx=`VERIFIED KNOWLEDGE:\n${ks.map((f,i)=>`[${i+1}] ${f.c}`).join('\n')||'(none)'}\n\nQuestion: ${q}`,hs=priorHist,d=document.createElement('div');
 d.className='msg a';d.innerHTML='<details open><summary class="mu">جارٍ إعداد الإجابة وفحصها</summary><span class="th"></span></details><div></div>';
 const sm=d.querySelector('summary'),th=d.querySelector('.th'),an=d.lastChild,t0=Date.now(),sec=()=>Math.round((Date.now()-t0)/1000);$('#chat').append(d);
 try{
  const plan=await llm(P,TH,ctx,hs);th.textContent=plan;
  let prompt=AS(strict);
  if(codeMode)prompt+=`\nIf code or files are requested, provide complete, runnable source in fenced code blocks. Put a filename in the opening fence when possible, e.g. \`\`\`js filename=app.js. Include all files needed, explain exact build steps, and never pretend to have compiled or created binary APK/GLB files. If APK is requested, provide Android project source/build workflow. If GLB is requested, provide a real generation/export script or clearly state required geometry/assets. Avoid placeholders and incomplete snippets.`;
  if(requested!=='auto')prompt+=`\nThe user selected output type: ${requested}. Respect it. For apk/glb do not output fake binary content; provide source/build or export steps.`;
  let fin=await llm(P,prompt,ctx+'\n\nTask summary (not private reasoning):\n'+plan,hs),reviewLabel='';
  let files=extractCodeFiles(fin);
  if(codeMode&&files.length&&reviewOn){
   sm.textContent='🔎 أفحص '+files.length+' ملف/كود قبل التسليم…';
   try{const rv=await J(C,CS,ctx+`\n\nFILES TO REVIEW:\n${files.map(f=>`FILE ${f.name}:\n${f.body}`).join('\n\n')}\n\nReview syntax, missing dependencies, security, unsafe operations, likely runtime errors, and whether build instructions are complete. Do not claim you executed code. Format: {"ok":true,"issues":[],"corrected_files":[{"name":"file.js","code":"..."}]}`);
    if(rv.ok===false||rv.issues?.length){reviewLabel='مراجعة الكود: وُجدت ملاحظات وتم طلب تصحيحها.';const corrected=Array.isArray(rv.corrected_files)?rv.corrected_files:[];if(corrected.length){files=corrected.filter(x=>x.name&&typeof x.code==='string').map(x=>({name:x.name,body:x.code,lang:x.name.split('.').pop()}));fin+='\n\nملاحظات الفحص والتصحيح:\n'+(rv.issues||[]).join('\n');}else{files=[];fin+='\n\nلم أرفق ملفات قابلة للتنزيل لأن المراجع وجد مشكلات ولم يقدم نسخة مصححة: '+(rv.issues||[]).join('؛ ');}}
    else reviewLabel=C===P?'فحص ذاتي بالنموذج نفسه؛ ليس تحققاً مستقلاً.':'✓ راجع نموذج آخر الكود ولم يجد مشكلات واضحة.';
   }catch(e){files=[];reviewLabel='تعذّر إكمال فحص النموذج المستقل: '+e.message+' — لم أرفق ملفات للتنزيل؛ لا تعتبر الكود مفحوصاً أو منفّذاً.'}
  } else if(codeMode&&files.length)reviewLabel='فحص النموذج المستقل معطّل من الإعدادات.';
  if(reviewLabel)th.textContent+='\n\n'+reviewLabel;
  sm.textContent='✓ اكتملت الإجابة خلال '+sec()+' ثانية';d.querySelector('details').open=false;an.textContent=fin.replace(/```[\s\S]*?```/g,'[تم تجهيز ملف كود منفصل أدناه]');
  if(files.length)attachFiles(d,files,{share:reviewLabel.startsWith('✓ راجع'),title:q.slice(0,120)});if(codeMode)showLib(d,codeFind(q,2));
  if(codeMode&&/\b(apk|glb)\b/i.test(q)||requested==='apk'||requested==='glb'){const n=document.createElement('div');n.className='file-note';n.textContent=requested==='apk'||/apk/i.test(q)?'لبناء APK حقيقي: ارفع المشروع إلى GitHub وشغّل GitHub Actions (Build APK)، ثم نزّل ملف APK من Artifacts.':'لإنشاء GLB حقيقي: يجب توليد هندسة 3D أو تحويل صورة عبر أداة مناسبة ثم تصديرها بصيغة glTF Binary؛ النص البرمجي وحده ليس ملف GLB.';d.append(n)}
  const b=document.createElement('button');b.className='g';b.textContent='⚑ إبلاغ';b.onclick=()=>{const l=LS('rp',[]);l.push({q,a:fin,t:Date.now()});SV('rp',l);if(REPORT_EMAIL)location.href='mailto:'+REPORT_EMAIL+'?subject='+encodeURIComponent('Report AI content')+'&body='+encodeURIComponent(q+'\n\n'+fin);b.textContent='✓ تم الإبلاغ';b.disabled=true};d.append(b);hist.push({role:'assistant',content:fin});saveChat();R();speak(fin);if(!(codeMode&&files.length))learnFromChat(q,fin,P,C,d)
 }catch(e){sm.textContent='⚠️ تعذّر إكمال الطلب';an.textContent=e.message;hist.push({role:'assistant',content:'تعذّر إكمال الطلب: '+e.message});saveChat()}
 d.scrollIntoView({block:'end'})}

function pickM(ls,m){const bad=/embed|whisper|tts|audio|image|dall|moder|rerank|guard|transcri|realtime|imagen|veo|sora/i,fam=x=>x.split(/[-:._\/]/)[0],
 w=x=>(/sonnet|opus|gpt-5|gpt-4o|pro|deepseek|llama-3\.3|large|command-a|grok/i.test(x)?2:0)-(/mini|small|nano|lite|haiku|instant|\d+b\b/i.test(x)?1:0),
 q=ls.filter(x=>!bad.test(x)).sort((a,b)=>w(b)-w(a)),o=m?[m]:[],f=new Set(o.map(fam));
 for(const x of q)if(!f.has(fam(x))){f.add(fam(x));o.push(x)}
 for(const x of q)if(!o.includes(x))o.push(x);return o.slice(0,12)}
let LB=null;
const BAD=/embed|whisper|tts|audio|image|dall|moder|rerank|guard|transcri|realtime|imagen|veo|sora/i;
function chips(ls,ok){$('#mc').innerHTML=ls.filter(x=>!BAD.test(x)&&!ok.some(t=>t.m==x)).slice(0,40).map(x=>`<button class="g" data-m="${E(x)}">+ ${E(x)}</button>`).join('')}
$('#mc').onclick=async e=>{const m=e.target.dataset.m;if(!m||!LB)return;const t={...LB,id:Date.now(),m,n:LB.n+' · '+m};e.target.disabled=true;
 try{await llm(t,'Reply with OK.','ping');tc.push(t);SV('tc',tc);T();e.target.remove()}catch(x){e.target.textContent='✗ '+m+': '+x.message}};
const pk=s=>{s=String(s);const u=(s.match(/https?:\/\/[^\s'"`<>)\]|,;]+/i)||[''])[0],r=s.replace(u,' '),m=r.match(/(?:bearer|api[_-]?key|x-api-key|key)["'\s:=]+([A-Za-z0-9._~+\/=-]{12,})/i),
 K=/^(sk|gsk|xai|pplx|hf|nvapi|fw|csk|AIza)/,w=r.split(/[\s|,;#@"'`:=]+/).filter(x=>x.length>=12&&/^[\w.~+\/=-]+$/.test(x)).sort((a,b)=>K.test(b)-K.test(a)||b.length-a.length);
 return{u:u.replace(/[.,;]+$/,''),k:(m?m[1]:w[0]||s.trim()).replace(/^Bearer\s+/i,''),m:(s.match(/["']?model["']?\s*[:=]\s*["']([^"']+)["']/i)||[])[1]||''}};
$('#ad').onclick=async()=>{
 const ms=$('#ms'),P0=pk($('#ky').value),k=P0.k,a=$('#au').value,g=$('#fm').value,m0=$('#md').value.trim()||P0.m,dg=[],dm='';
 let u0=($('#ur').value.trim()||P0.u).replace(/\/+$/,'');if(u0&&!/^https?:\/\//i.test(u0))u0='https://'+u0;
 if(!k&&a!='none')return ms.textContent='أدخل المفتاح';
 const insecure=(()=>{try{const x=new URL(u0);return x.protocol==='http:'&&!/^(localhost|127\.\d+\.\d+\.\d+|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+|\[::1\])$/.test(x.hostname)}catch{return false}})();
 if(u0&&insecure&&a!='none')return ms.textContent='⚠️ رفضتُ إرسال المفتاح عبر http غير مشفّر إلى موقع خارجي. استخدم رابط https://';
 $('#mc').innerHTML='';
 const T1=async(f,bu,nm,blind)=>{
  const b={n:nm,f,a:blind?'auto':a,u:nu(f,bu),k,on:1},ls=await models({...b,m:m0},dg,blind);
  if(blind&&!ls.length)return 0;
  $('#ml').innerHTML=ls.map(x=>`<option value="${E(x)}">`).join('');
  const cd=ls.length?pickM(ls,m0):[...new Set([m0,dm,...(KN[f]||[])].filter(Boolean))],ok=[];
  for(let i=0;i<cd.length&&ok.length<3;i+=3){
   ms.textContent=`${nm}: أختبر النماذج ${Math.min(i+3,cd.length)}/${cd.length} ...`;
   (await Promise.allSettled(cd.slice(i,i+3).map((m,j)=>{const t={...b,id:Date.now()+i+j,m,n:nm+' · '+m};return llm(t,'Reply with OK.','ping').then(()=>t)}))).forEach(r=>r.status=='fulfilled'?ok.length<3&&ok.push(r.value):dg.push(r.reason.message))}
  if(!ok.length)return 0;
  tc.push(...ok);if(!tc.some(t=>t.id==cfg.br))cfg.br=ok[0].id;SV('tc',tc);SV('cf2',cfg);T();$('#ky').value='';LB=b;chips(ls,ok);
  ms.textContent=`✓ المصدر: ${nm}. وجدتُ ${ls.length||'؟'} نموذجًا وأضفتُ ${ok.length}:\n`+ok.map(t=>t.m).join('، ')+(ls.length>ok.length?'\nاضغط أي نموذج أدناه لإضافته:':'');
  if(cfg.ap&&!run){document.querySelector('[data-t=tL]').click();auto('')}
  return 1};
 if(!u0)return ms.textContent='المفتاح وحده لا يحمل عنوان موقعه، فأحتاج عنوان موقعك أنت: اكتب رابطه أو اسم نطاقه (مثل example.com) في خانة الرابط، أو الصق مثال الاستخدام من موقعه في خانة المفتاح. لا أرسل مفتاحك إلا إلى النطاق الذي تكتبه.';
 const cand=['openai'],hs=[u0];
  for(const f of cand)for(const h of hs)for(const bu of bases(h,f)){ms.textContent=`أكتشف صيغة الموقع (${f}) على ${bu} ...`;if(await T1(f,bu,new URL(u0).hostname))return}
 const net=dg.length&&dg.every(x=>/fetch|network/i.test(x));
 ms.textContent='⚠️ لم أنجح في الاتصال بـ '+u0+'.'+(dg.some(x=>/unauthori|forbidden|client|HTTP 40[13]/i.test(x))?'\nالموقع نفسه يرفض الطلب (هذا ردّه، لا خطأ في التطبيق): قد يقبل مفتاحك تطبيقاته الخاصة فقط.':'')+(net?'\nالطلبات محجوبة من المتصفح (CORS) أو الرابط خاطئ.':'')+'\n'+[...new Set(dg.map(x=>x.replace(/^GET \S+ ← /,'')))].slice(0,6).map(x=>'• '+x).join('\n')+(m0?'':'\nإن لم يُكتشف النموذج: اكتب اسم نموذج من لوحة الموقع في خانة «النموذج» ثم أعد المحاولة.')};
$('#tl').onclick=e=>{const x=e.target.dataset.x;if(x){tc=tc.filter(t=>t.id!=x);SV('tc',tc);T()}};
$('#tl').onchange=e=>{const o=e.target.dataset.o,t=tc.find(t=>t.id==o);if(t){t.on=e.target.checked?1:0;SV('tc',tc)}};
[['cth','th'],['cn','n'],['cc','cc'],['ctb','tb'],['clg','lg'],['br','br']].forEach(([i,k])=>{const e=$('#'+i);if(i!='br')e.value=cfg[k];e.oninput=()=>{cfg[k]=e.type=='range'||e.type=='number'?+e.value:e.value;$('#thv').textContent=cfg.th;SV('cf2',cfg)}});
document.querySelectorAll('.tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tabs button').forEach(x=>x.classList.toggle('on',x==b));document.querySelectorAll('main section').forEach(s=>s.hidden=s.id!=b.dataset.t)});
$('#go').onclick=()=>auto($('#tp').value.trim());$('#sp').onclick=()=>stop=true;$('#snd').onclick=ask;$('#fq').oninput=list;
$('#kl').onclick=e=>{const d=e.target.dataset.d;if(d){kb=kb.filter(f=>f.id!=d);R()}};
$('#ex').onclick=async()=>{const j=JSON.stringify(kb,null,1);try{const f=new File([j],'knowledge.json',{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'knowledge.json'});return}}catch(e){if(e&&e.name==='AbortError')return}await downloadTextFile('knowledge.json',j,'application/json')};
$('#im').onchange=async e=>{const inp=e.target;try{const j=JSON.parse(await inp.files[0].text());if(!Array.isArray(j))throw 0;const S=new Set(kb.map(k=>k.c));let n=0;j.forEach((f,i)=>{if(!f||typeof f.c!='string'||f.c.length<12||f.c.length>1800||S.has(f.c))return;S.add(f.c);kb.push({id:'im-'+Date.now()+'-'+i,t:String(f.t||'').slice(0,180),c:f.c,q:Math.max(0,Math.min(1,+f.q||0)),n:Math.max(1,Math.min(20,+f.n||1))});n++});R();alert('تم استيراد '+n+' معلومة جديدة')}catch{alert('ملف غير صالح: يجب أن يكون مصفوفة JSON من المعلومات')}inp.value=''};
$('#cl').onclick=()=>confirm('مسح كل المعرفة؟')&&(kb=[],st={a:0,r:0,c:0},R());
$('#spk').checked=!!cfg.spk;$('#spk').onchange=()=>{cfg.spk=$('#spk').checked?1:0;SV('cf2',cfg)};$('#lc').checked=!!cfg.lc;$('#lc').onchange=()=>{cfg.lc=$('#lc').checked?1:0;SV('cf2',cfg)};$('#mic').onclick=listen;
$('#ap').checked=!!cfg.ap;$('#ap').onchange=()=>{cfg.ap=$('#ap').checked?1:0;SV('cf2',cfg)};
$('#thv').textContent=cfg.th;T();R();
// إعداد الذاكرة السحابية الاختيارية: الذاكرة الشخصية لا تغادر الجهاز مطلقاً.
if($('#cloudUrl')){$('#cloudUrl').value=cfg.cloudUrl||'';$('#cloudKey').value=cfg.cloudKey||'';$('#shareOut').checked=!!cfg.shareOut;$('#cloudUrl').onchange=()=>{cfg.cloudUrl=$('#cloudUrl').value.trim().replace(/\/$/,'');SV('cf2',cfg)};$('#cloudKey').onchange=()=>{cfg.cloudKey=$('#cloudKey').value.trim();SV('cf2',cfg)};$('#shareOut').onchange=()=>{cfg.shareOut=$('#shareOut').checked?1:0;SV('cf2',cfg)};$('#cloudTest').onclick=async()=>{try{await pullShared(false)}catch(e){}};$('#cloudPush').onclick=async()=>{try{const n=await pushLocalPending();alert('تم إرسال '+n+' مساهمة إلى المراجعة. لن تظهر للعامة قبل اعتمادها.')}catch(e){alert(e.message)}};$('#cloudPull').onclick=async()=>{try{await pullShared(false)}catch(e){}};if(cloudReady())pullShared(true).catch(()=>{});}

// حزمة المعرفة المرفقة بالتطبيق (www/knowledge.json): تُدمج عند أول تشغيل ولا تحتوي أي مفتاح
(async()=>{try{const r=await fetch('knowledge.json');if(!r.ok)return;const p=await r.json();if(!Array.isArray(p)||LS('pkv','')===String(p.length))return;const S=new Set(kb.map(k=>k.c));p.forEach((f,i)=>{if(f&&f.c&&!S.has(f.c)){S.add(f.c);kb.push({...f,id:'pk-'+i,pk:1})}});SV('pkv',String(p.length));R()}catch{}})();

// مركز بناء APK: يخزن رابط المستودع فقط، ولا يخزن أي رمز GitHub أو سر.
(function initApkBuilder(){
 const repoInput=$('#ghRepo'), status=$('#buildStatus');
 if(!repoInput||!status)return;
 const saved=LS('ghRepo',''); repoInput.value=saved;
 const parseRepo=()=>{
   const raw=repoInput.value.trim().replace(/\.git$/,'').replace(/\/$/,'');
   const m=raw.match(/^(?:https:\/\/)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/i);
   if(!m)throw new Error('أدخل رابطاً صحيحاً مثل https://github.com/username/ai-learner');
   return {owner:m[1],name:m[2],url:`https://github.com/${m[1]}/${m[2]}`};
 };
 $('#saveRepo').onclick=()=>{try{const r=parseRepo();SV('ghRepo',r.url);status.textContent='✓ تم حفظ رابط المستودع على هذا الجهاز فقط: '+r.url;}catch(e){status.textContent='⚠️ '+e.message;}};
 $('#openActions').onclick=()=>{try{const r=parseRepo();SV('ghRepo',r.url);const target=`${r.url}/actions/workflows/build-apk.yml`;status.textContent='افتح صفحة GitHub، ثم شغّل سير العمل يدوياً باستخدام Run workflow.';window.open(target,'_blank','noopener,noreferrer');}catch(e){status.textContent='⚠️ '+e.message;}};
 if(saved)status.textContent='تم تحميل رابط المستودع المحفوظ. اضغط «فتح صفحة بناء APK» للمتابعة.';
})();

// ===== حساب Google (أصلي داخل APK عبر @capacitor-firebase/authentication) =====
(function(){
 const FA=()=>{const C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()&&C.Plugins&&C.Plugins.FirebaseAuthentication||null},
  show=u=>{$('#gUser').textContent=u?'✓ '+(u.displayName||'')+(u.email?' · '+u.email:''):'غير مسجَّل الدخول';$('#gIn').hidden=!!u;$('#gOut').hidden=!u};
 $('#gIn').onclick=async()=>{const F=FA(),m=$('#gMsg');
  if(!F)return m.textContent='تسجيل Google يعمل داخل تطبيق Android فقط (بعد البناء ووضع google-services.json).';
  try{m.textContent='جارٍ فتح نافذة Google…';const r=await F.signInWithGoogle();show(r.user);m.textContent='تم تسجيل الدخول.'}
  catch(e){const s=String(e&&e.message||e);m.textContent='⚠️ '+s+(/10|DEVELOPER/i.test(s)?'\nغالباً بصمة SHA-1 أو ملف google-services.json غير مطابقين لهذا الـAPK.':'')}};
 $('#gOut').onclick=async()=>{try{await FA().signOut()}catch{}show(null);$('#gMsg').textContent='تم تسجيل الخروج.'};
 (async()=>{const F=FA();if(!F)return;try{const r=await F.getCurrentUser();if(r&&r.user)show(r.user)}catch{}})();
})();

// ===== مكتبة الأكواد المشتركة: مشاركة بموافقة المستخدم + مراجعة المالك =====
// الأكواد المسترجعة تُعرض للتنزيل فقط؛ لا تُنفَّذ ولا تُدخل في طلبات النماذج.
let sharedCode=LS('shared_code',[]);if(!Array.isArray(sharedCode))sharedCode=[];
const SENSC=/(?:password|passwd|secret|token|api[_-]?key|مفتاح|كلمة[ _]?المرور)\s*[:=]\s*["'][^"'\s]{6,}["']/i,
 STOP=new Set(['كود','ملف','برنامج','اكتب','لي','اريد','أريد','انشئ','أنشئ','اعمل','هل','يمكنك','من','في','على','عن','code','write','me','a','the','for','to','of','and','create','make','file']),
 nt=s=>tok(s).map(w=>w.replace(/^(وال|بال|لل|ال)(?=.{3})/,''));
const codeStat=t=>{const e=$('#codeStatus');if(e)e.textContent=t};
async function pullCode(){try{if(!cloudReady())return;const rows=await cloudRequest('shared_code?select=id,title,filename,language,content&status=eq.approved&order=created_at.desc&limit=200');let size=0;sharedCode=rows.map(x=>({id:'sc-'+x.id,t:String(x.title||''),n:String(x.filename||'file.txt'),l:String(x.language||'txt'),c:String(x.content||'')})).filter(x=>(size+=x.c.length)<1500000);try{SV('shared_code',sharedCode)}catch{}codeStat('📚 مكتبة الأكواد: '+sharedCode.length+' كود معتمد')}catch(e){codeStat('⚠️ مكتبة الأكواد: '+e.message+' (شغّل ملف SQL المحدَّث في Supabase)')}}
function codeFind(q,n=3){const Q=[...new Set(nt(q).filter(w=>!STOP.has(w)))];if(!Q.length)return[];return sharedCode.map(f=>{const S=new Set(nt(f.t+' '+f.n+' '+f.l+' '+f.c.slice(0,1500)));return{f,s:Q.reduce((a,w)=>a+(S.has(w)?1:0),0)/Q.length}}).filter(x=>x.s>=.5).sort((a,b)=>b.s-a.s).slice(0,n).map(x=>x.f)}
async function shareCode(f,title){
 if(!cloudReady())throw new Error('أدخل رابط Supabase ومفتاح anon من تبويب «اتصال» أولاً');
 const row={title:String(title||f.name).trim().slice(0,120),filename:safeName(f.name),language:String(f.lang||'txt').replace(/[^\w.+-]/g,'').slice(0,20)||'txt',content:String(f.body),status:'pending'};
 if(row.content.length<20||row.content.length>20000)throw new Error('حجم الكود يجب أن يكون بين 20 و20000 حرف');
 if(sensitive(row.content)||sensitive(row.title)||SENSC.test(row.content))throw new Error('منعتُ المشاركة: يبدو أن الكود أو العنوان يحتوي مفتاحًا أو كلمة مرور أو بريدًا أو رقمًا شخصيًا. احذفه ثم أعد المحاولة.');
 await cloudRequest('shared_code?on_conflict=content_hash','POST',[row]);return true}
function showLib(node,hits){if(!node||!hits.length)return;const w=document.createElement('div');w.className='file-actions';hits.forEach(h=>{const b=document.createElement('button');b.className='g';b.textContent='📚 '+h.n+' — '+h.t.slice(0,40);b.onclick=()=>downloadTextFile(h.n,h.c,'text/plain');w.append(b)});node.append(w);const n=document.createElement('div');n.className='file-note';n.textContent='من المكتبة المشتركة: اعتمدها مالك المكتبة يدويًا لكنها ليست مضمونة. راجع الكود قبل تشغيله.';node.append(n)}
if(sharedCode.length)codeStat('📚 مكتبة الأكواد: '+sharedCode.length+' كود معتمد (نسخة محفوظة)');
