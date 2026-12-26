"use strict";
{
const SCHEMA=(()=>{const t=d=>({type:'string',description:d}),o=p=>({type:'object',properties:p,required:Object.keys(p)}),a=x=>({type:'array',items:x}),n={type:'integer',description:'0 to 100'};return{
 heard:o({heard:t('Exact transcription, mistakes included. Empty if unintelligible.')}),
 turn:o({heard:t('What the learner said in the audio, mistakes included. Empty if there is no audio or it is unintelligible.'),pron:t('One short pronunciation tip in Egyptian Arabic, or empty.'),reply:t('Your next line in Spanish.'),reply_ar:t('Its Egyptian Arabic meaning.'),corrected:t("The learner's whole last message in correct natural Spanish, or empty."),practice:t('Most useful corrected sentence to repeat aloud, max 14 words, or empty.'),errors:a(o({wrong:t('Exact fragment they said.'),right:t('Corrected fragment.'),sentence:t('Short full correct sentence containing it.'),why:t('One or two short Egyptian Arabic sentences explaining the rule.'),topic:t('Topic id.')})),hints:a(t("A possible answer to your question at the learner's level. Give two."))}),
 report:o({scores:o({grammar:n,vocabulary:n,sentences:n,understanding:n}),summary:t('2-3 specific sentences in Arabic on how it went.'),good:a(t('Something specific done well, Arabic. 1 to 3 items.')),focus:a(t('Something to work on next, Arabic with a Spanish example. 1 to 3 items.')),phrases:a(o({es:t('Useful phrase for this scene the learner lacked.'),ar:t('Meaning in Arabic.')})),note:t("One English sentence for the coach's memory: what the learner can do, struggles with, and facts useful in future chats."),next_scene:t('Scene id.')})}})();
const $=i=>document.getElementById(i);
// el('p.es',{...},children): model and stored text only ever lands as text nodes
const el=(t,p={},...c)=>{const [n,...k]=t.split('.'),e=document.createElement(n);if(k.length)e.className=k.join(' ');for(const a in p)a.startsWith('on')?e.addEventListener(a.slice(2),p[a]):p[a]===true?e.setAttribute(a,''):p[a]!=null&&p[a]!==false&&e.setAttribute(a,p[a]);e.append(...c.flat(9).filter(x=>x!=null&&x!==false&&x!==''));return e};
const es=(t,tag='p')=>el(tag+'.es',{lang:'es'},t);
const btn=(t,f,c='')=>el('button'+(c&&'.'+c),{type:'button',onclick:f},t);

const SCENES=[
['nivel','محادثة تحديد المستوى','¿Cómo es tu español?','Friendly examiner. Get to know the learner: work or studies, daily routine, last weekend, future plans, an opinion. Raise difficulty gradually to find their ceiling.',''],
['entrevista','مقابلة شغل','Una entrevista de trabajo','You are a hiring manager in Madrid interviewing the learner. Use usted.','شغل'],
['primer-dia','أول يوم في الشغل','El primer día de trabajo','You are a friendly colleague in a Barcelona office showing the learner around on day one.','شغل'],
['cliente','مكالمة مع عميل','Una llamada con un cliente','You are a client in Valencia on the phone with a problem about an order. Use usted.','شغل'],
['reunion','اجتماع فريق','Una reunión de equipo','You lead a small team meeting. Ask the learner for a progress update, a problem and a proposal.','شغل'],
['vacaciones','تطلب إجازة من مديرك','Pedir unos días libres','You are the learner\'s manager. They need days off and dates clash with a deadline.','شغل'],
['matricula','التسجيل في الجامعة','La matrícula en la universidad','You work in the secretaría of a Spanish university. The learner wants to enrol. Use usted.','دراسة'],
['tutoria','مقابلة مع الدكتور','Una tutoría con el profesor','You are a professor in office hours. The learner has questions about an assignment.','دراسة'],
['grupo','مشروع مع زمايلك','Un trabajo en grupo','You are a classmate splitting up a group project and agreeing a date.','دراسة'],
['dele','تدريب على شفوي DELE','El examen oral del DELE','You are a DELE oral examiner at A2-B1. Do a short monologue task, then questions on it, then a role-play.','دراسة'],
['piso','تأجير شقة','Alquilar un piso','You are a landlord showing a flat in Sevilla. Discuss rent, deposit, bills, contract.','حياة'],
['extranjeria','معاملة الإقامة وNIE','La cita en Extranjería','You are a civil servant at the immigration office. The learner has an appointment for the NIE/TIE. Use usted. Do not give real legal advice.','حياة'],
['medico','عند الدكتور','En el centro de salud','You are a GP in a health centre. Ask about symptoms. Role-play only, no real medical advice.','حياة'],
['bar','قعدة مع زمايل الشغل','Unas tapas con los compañeros','You are a chatty colleague having tapas after work. Talk weekend, football, trips, family.','حياة'],
['libre','كلام حر','Una charla libre','You are a friendly Spanish acquaintance. Chat about whatever the learner likes.','حياة']
].map(([id,ar,es,role,g])=>({id,ar,es,role,g}));
const TOPIC={ser_estar:'ser و estar',pasado:'الأزمنة الماضية',verbos:'تصريف الأفعال',genero:'المذكر والمؤنث والجمع',articulos:'أدوات التعريف (el / la / un)',preposiciones:'حروف الجر',por_para:'por و para',pronombres:'الضمائر (lo / le / se)',subjuntivo:'الـ subjuntivo',futuro:'المستقبل والشرط',orden:'ترتيب الجملة',vocabulario:'اختيار الكلمة',otro:'حاجات تانية'};
const SKILL={grammar:'القواعد',vocabulary:'الكلمات',sentences:'بناء الجمل',understanding:'الفهم والتفاعل'};

/* ---------- storage: everything stays on this phone; the key is kept apart so a backup never holds it ---------- */
const S={sessions:new Map,mistakes:new Map,set:{mode:'live',auto:true,rate:'1',model:'gemini-3.8-flash',fallback:'gemini-3.5-flash-lite'}};
const DATA='habla_data_v1',KEY='habla_gemini_key';
const getKey=()=>{try{return localStorage.getItem(KEY)||''}catch{return''}};
function save(kind,id,v){if(kind==='set')Object.assign(S.set,v);else if(v)S[kind].set(id,v);else S[kind].delete(id);flush()}
const dump=()=>JSON.stringify({v:1,s:[...S.sessions],m:[...S.mistakes],set:S.set});
function flush(){try{localStorage.setItem(DATA,dump())}catch{note('الموبايل مش راضي يحفظ. فضّي مساحة أو اخرج من التصفح الخفي.')}}
function restore(text){const d=JSON.parse(text);if(!d||!Array.isArray(d.s)||!Array.isArray(d.m))throw 0;
 const okS=d.s.filter(([k,s])=>typeof k==='string'&&s&&Array.isArray(s.msgs)&&Number.isFinite(s.start)),okM=d.m.filter(([k,m])=>typeof k==='string'&&m&&str(m.right)&&str(m.wrong)&&str(m.sentence)&&TOPIC[m.topic]);
 S.sessions=new Map(okS.map(([k,s])=>[k,{...s,msgs:s.msgs.filter(m=>m&&str(m.es))}]));S.mistakes=new Map(okM);
 for(const k in S.set)if(typeof d.set?.[k]===typeof S.set[k])S.set[k]=d.set[k]}
function openStore(){try{const t=localStorage.getItem(DATA);if(t)restore(t)}catch{note('المحفوظ مش مقروء، فبدأت من جديد.')}navigator.storage?.persist?.().catch(()=>{});loaded()}

/* ---------- what the coach knows ---------- */
const DAY=864e5,now=()=>Date.now(),dayKey=t=>new Date(t).toDateString();
const past=()=>[...S.sessions.values()].sort((a,b)=>b.start-a.start);
const reports=()=>past().filter(s=>s.report);
function skills(){const r=reports().slice(0,5);if(!r.length)return null;const o={};for(const k in SKILL){let a=0,w=0;r.forEach((s,i)=>{const q=(5-i)*Math.min(1,s.msgs.filter(m=>m.r==='u').length/6);a+=q*(s.report.scores[k]||0);w+=q});o[k]=Math.round(a/w)}return o}
const level=()=>{const s=skills();return s?Math.round(Object.values(s).reduce((a,b)=>a+b)/4):null};
const lname=n=>n==null?'A2':n<25?'A2':n<50?'A2+':n<75?'B1':'B1+';
const due=()=>[...S.mistakes.values()].filter(m=>m.box<4&&m.next<=now()).sort((a,b)=>b.count-a.count||a.next-b.next);
const topTopics=()=>{const c={};for(const m of S.mistakes.values())if(m.box<4)c[m.topic]=(c[m.topic]||0)+m.count;return Object.entries(c).sort((a,b)=>b[1]-a[1])};
function memory(){const n=level(),r=reports().slice(0,3);
 return `Estimated level: ${n==null?'finishing A2 (self-reported, not yet assessed)':lname(n)+' ('+n+'/100, where 0-49 is A2 and 50-100 is B1)'}.
Weak areas: ${topTopics().slice(0,4).map(x=>x[0]+' x'+x[1]).join(', ')||'unknown yet'}.
Recent mistakes to revisit naturally: ${JSON.stringify([...S.mistakes.values()].filter(m=>m.box<4).sort((a,b)=>b.last-a.last).slice(0,8).map(m=>[m.wrong,m.right]))}.
Notes from past sessions: ${JSON.stringify(r.map(s=>s.report.note))}.`}
const script=s=>s.msgs.filter(m=>m.es).map(m=>(m.r==='t'?'TUTOR: ':'LEARNER: ')+m.es).join('\n');
const STT='NEVER treat punctuation, capital letters, missing written accents or digits as mistakes.';
function turnPrompt(s,voice){const n=s.msgs.filter(m=>m.r==='u').length,custom=s.topic?` The learner chose this topic: ${JSON.stringify(s.topic)}. Pick a fitting role in Spain.`:'';
 return `You are a warm, sharp Spanish speaking coach for an Egyptian learner who wants to work or study in Spain. Use Castilian Spanish from Spain (vosotros, vale, móvil, ordenador, coger).
SCENE: ${s.role}${custom}
${memory()}
RULES
- Stay in the scene as a real conversation partner. React to what was said, then ask ONE question. At most 2-3 short sentences (${(level()??30)<50?'high-frequency A2 words, now and then one B1 structure':'B1 language: connectors, past narration, opinions, conditionals, some subjunctive'}). Adjust if the learner struggles or finds it easy.
- Steer towards their weak areas without announcing it.
- ${STT}
- Correct every genuine mistake in the learner's LAST message only: grammar, wrong word, and phrasing no Spaniard would use. Do not invent mistakes or swap correct wording for taste. If it is correct, errors is [].
- If the learner writes Arabic or asks for help, answer the question in Egyptian Arabic inside reply_ar, give the needed Spanish in reply, errors [].
- All Arabic is natural Egyptian Arabic; quoted Spanish inside it stays in Latin letters.
${s.msgs.length?'CONVERSATION SO FAR\n'+script(s)+'\n'+(voice?'LEARNER: (the attached audio recording)\nListen to it. In heard, write exactly what they said, wrong forms and all: never silently fix grammar. If the audio has no intelligible speech, heard is empty.':'')+'\n(This is learner turn '+n+'.)':'The conversation has not begun: open the scene with a greeting and a first question. errors is [].'}
${voice?'- pron: if a sound or word was clearly mispronounced, one short Egyptian Arabic tip naming the word and how to say it (th in Spain for z/ce/ci, rolled rr, p vs b, vowels e/i and o/u). Empty if it was fine; do not nitpick.':'- pron is empty: the message was typed.'}
Return JSON following the schema. topic is one of ${Object.keys(TOPIC).join('|')}.`}
function reportPrompt(s){return `Assess this Spanish speaking practice by an Egyptian learner. ${STT}
${memory()}
SCENE: ${s.es}
${script(s)}
Mistakes logged: ${JSON.stringify(errs(s).map(e=>[e.wrong,e.right,e.topic]))}
Score only the LEARNER lines, against CEFR descriptors: 0-24 early A2, 25-49 strong A2, 50-74 B1, 75-100 strong B1. Be honest: short or simple answers cannot show B1. Pronunciation notes taken while listening: ${JSON.stringify(s.msgs.map(m=>m.pron).filter(Boolean))}. Mention them in focus if they repeat, but keep them out of the scores.
Return JSON following the schema. Arabic is natural Egyptian Arabic addressed to the learner. next_scene is one of ${SCENES.slice(1).map(x=>x.id).join('|')}.`}

const ask=(prompt,schema,wav)=>Coach.ask({prompt,schema,wav,key:getKey(),model:S.set.model,fallback:S.set.fallback});
const why=e=>e?.kind?e.message:'الرد ماوصلش. جرب تاني.';
const str=x=>typeof x==='string'?x.trim():'',arr=x=>Array.isArray(x)?x:[];

/* ---------- voice ---------- */
const hush=()=>Sound.stop();
const speak=(t,slow)=>{if(!Sound.speak(t,slow?.7:+S.set.rate||1))note('موبايلك مش بيدعم قراءة الصوت.')};
// one tap records, the next one sends; b.dataset.rec holds the label while recording
let micN=0,micB=null;
function micUI(b,on){b.classList.toggle('on',on);b.setAttribute('aria-label',on?'خلصت، ابعت':'اتكلم');if(b.id!=='mic')b.textContent=on?'خلصت':'اتكلم';else{$('say').hidden=!on;$('say').textContent='بسمعك. اضغط على المايك تاني لما تخلص.'}}
function stopMic(){micN++;Sound.cancel();if(micB){micUI(micB,false);micB=null}}
async function toggleMic(b,done){if(!getKey())return go('progreso');
 if(micB===b){const n=++micN;micUI(b,false);micB=null;try{const w=await Sound.finish();if(n===micN)done(w)}catch(e){note(e.message)}return}
 stopMic();const n=micN;hush();b.disabled=true;
 try{await Sound.start(()=>micB===b&&toggleMic(b,done));if(n!==micN)return Sound.cancel();micB=b;micUI(b,true)}catch(e){note(e.message,null,12000)}finally{b.disabled=false}}
const transcribe=async w=>str((await ask('Transcribe this recording of a learner speaking Spanish. Write exactly what is said, in Spanish spelling, keeping any wrong words or grammar as they are. If there is no intelligible speech, heard is empty.',SCHEMA.heard,w))?.heard);

/* ---------- comparing a repeated sentence ---------- */
const words=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ').split(/\s+/).filter(Boolean);
function compare(said,target){const raw=target.split(/\s+/).filter(w=>words(w).length),b=raw.map(w=>words(w).join('')),a=words(said),L=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));
 for(let i=a.length;i--;)for(let j=b.length;j--;)L[i][j]=a[i]===b[j]?1+L[i+1][j+1]:Math.max(L[i+1][j],L[i][j+1]);
 const hit=new Set;let i=0,j=0;while(i<a.length&&j<b.length)a[i]===b[j]?(hit.add(j),i++,j++):L[i+1][j]>=L[i][j+1]?i++:j++;
 const score=2*hit.size/(a.length+b.length||1);return{score,ok:score>=.88,view:()=>el('p.es',{lang:'es'},raw.flatMap((w,k)=>[hit.has(k)?w:el('span.miss',{},w),' ']))}}

/* ---------- session ---------- */
let cur=null,view='hablar',waiting=false,failed=false,tried=null,shown=new Set;
const errs=s=>s.msgs.flatMap(m=>m.fix?.errors||[]);
const keep=()=>save('sessions',cur.id,cur);
function open(s){cur=s;failed=false;waiting=false;tried=null;shown=new Set;$('txt').value='';$('hints').hidden=true;try{sessionStorage.setItem('sid',s.id)}catch{}go('sesion')}
function begin(sc,topic){if(!getKey()){go('progreso');return note('حط مفتاح Gemini الأول، وبعدها نبدأ على طول.')}open({id:'s'+now(),scene:sc.id,ar:topic||sc.ar,es:sc.es,role:sc.role,topic:topic||'',start:now(),msgs:[]});tutor()}
function learn(s,e){const id='m'+[...words(e.wrong+' '+e.right).join('-')].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36),o=S.mistakes.get(id);
 save('mistakes',id,{...e,id,count:(o?.count||0)+1,box:0,next:now(),last:now(),first:o?.first||now()})}
const wavs=new WeakMap;
async function tutor(){const s=cur,mine=s.msgs.at(-1),wav=mine&&wavs.get(mine);waiting=true;failed=false;drawChat();
 try{const j=await ask(turnPrompt(s,!!wav),SCHEMA.turn,wav);
  if(wav){const heard=str(j?.heard);if(!heard){s.msgs.pop();if(cur===s){waiting=false;drawChat();note('ماسمعتش كلام واضح. قرّب من الموبايل وجرب تاني.')}return}mine.es=heard;mine.pron=str(j.pron);wavs.delete(mine)}
  const reply=str(j?.reply);if(!reply)throw{};
  const u=s.msgs.at(-1),t={r:'t',es:reply,ar:str(j.reply_ar),hints:arr(j.hints).map(str).filter(Boolean).slice(0,2)};
  if(u?.r==='u'){const E=arr(j.errors).map(e=>({wrong:str(e?.wrong),right:str(e?.right),sentence:str(e?.sentence)||str(e?.right),why:str(e?.why),topic:TOPIC[e?.topic]?e.topic:'otro'})).filter(e=>e.wrong&&e.right&&words(e.wrong).join()!==words(e.right).join());
   u.ok=!E.length;if(E.length){u.fix={corrected:str(j.corrected)||E[0].sentence,practice:str(j.practice)||E[0].sentence,errors:E};E.forEach(e=>learn(s,e));if(S.set.mode==='live')t.held=true}}
  s.msgs.push(t);save('sessions',s.id,s);
  if(cur===s){waiting=false;tried=null;drawChat();if(S.set.auto&&view==='sesion')speak(t.held?u.fix.practice:t.es)}
 }catch(e){if(cur===s){waiting=false;failed=why(e);drawChat()}}}
function release(){const m=cur.msgs.at(-1);delete m.held;tried=null;keep();drawChat();if(S.set.auto)speak(m.es)}
async function sendVoice(w){if(waiting||!cur||cur.report)return;const s=cur,m=s.msgs.at(-1);if(!m)return;
 if(m.held){waiting=true;drawChat();let t='',er;try{t=await transcribe(w)}catch(e){er=e}if(cur!==s)return;waiting=false;drawChat();if(er)return note(why(er));if(!t)return note('ماسمعتش كلام واضح. جرب تاني.');$('txt').value=t;return submit()}
 if(m.r==='u'){if(!wavs.has(m))return note('استنى رد المدرب على جملتك الأول، أو اضغط «جرب تاني».');s.msgs.pop()}
 const u={r:'u',es:''};wavs.set(u,w);s.msgs.push(u);tutor()}
function submit(){const x=$('txt').value.trim();if(!x||waiting||!cur||cur.report)return;stopMic();hush();$('hints').hidden=true;
 const m=cur.msgs.at(-1);$('txt').value='';
 if(m?.held){const c=compare(x,cur.msgs.at(-2).fix.practice);if(c.ok){release();note('مظبوط. نكمل.',null,2500)}else{tried=c;drawChat()}return}
 if(m?.r==='u'){if(wavs.has(m)){wavs.delete(m);m.es=x}else m.es+=' '+x}else{if(!m)return;cur.msgs.push({r:'u',es:x})}keep();tutor()}
async function finish(){const s=cur,n=s.msgs.filter(m=>m.r==='u'&&m.es).length;stopMic();hush();if(waiting)return;
 if(s.report)return go('hablar');if(n<2)return note('اتكلم جملتين على الأقل عشان أقدر أقيّمك.');
 waiting='report';failed=false;drawChat();
 try{const j=await ask(reportPrompt(s),SCHEMA.report),sc={};for(const k in SKILL){const v=+j?.scores?.[k];if(!Number.isFinite(v))throw{};sc[k]=Math.max(0,Math.min(100,Math.round(v)))}
  if(s.msgs.at(-1).held)delete s.msgs.at(-1).held;
  s.report={scores:sc,summary:str(j.summary),good:arr(j.good).map(str).filter(Boolean),focus:arr(j.focus).map(str).filter(Boolean),phrases:arr(j.phrases).map(p=>({es:str(p?.es),ar:str(p?.ar)})).filter(p=>p.es),note:str(j.note),next:SCENES.some(x=>x.id===j.next_scene)?j.next_scene:''};s.end=now();save('sessions',s.id,s);
  if(cur===s){waiting=false;drawChat()}
 }catch(e){if(cur===s){waiting=false;failed=why(e);s.wantReport=1;drawChat();delete s.wantReport}}}
const errView=e=>el('div.err',{},el('p.es',{lang:'es'},el('del',{},e.wrong),'  →  ',el('ins',{},e.right)),el('p',{},e.why));
function bars(sc){return Object.entries(SKILL).map(([k,l])=>el('div.bar',{},el('span',{},l),el('span',{},el('i',{style:'width:'+sc[k]+'%'})),el('b',{},sc[k])))}
function drawChat(){const s=cur;if(!s)return;const log=$('log'),live=S.set.mode==='live',out=[];
 $('sT').textContent=s.ar;$('sM').textContent=live?'بيصلّح كل جملة':'بيصلّح في الآخر';$('mode').textContent=live?'خلي التصحيح في الآخر':'صلّح كل جملة';
 $('mode').hidden=!!s.report;$('end').textContent=s.report?'تم':'قيّمني';$('end').disabled=!!waiting;$('comp').hidden=!!s.report;
 s.msgs.forEach((m,i)=>{
  if(m.r==='u'){out.push(el('div',{},el('div.b.u1',{},el('p',{dir:'auto',class:m.es?'':'soft'},m.es||'رسالة صوتية')),m.pron&&live&&el('p.pron',{},el('b',{},'النطق: '),m.pron)));
   if(m.fix&&(live||s.report||s.msgs[i+1]?.held)){const held=s.msgs[i+1]?.held;
    out.push(el('div.fix',{},es(m.fix.corrected),el('div.row',{},btn('اسمعها',()=>speak(m.fix.corrected),'link'),btn('ببطء',()=>speak(m.fix.corrected,1),'link')),m.fix.errors.map(errView),
     held&&el('div.err',{},el('b',{},tried?'قربت. ركز على الكلمات اللي تحتها خط:':'قولها إنت دلوقتي:'),tried?tried.view():es(m.fix.practice),el('div.row',{},btn('اسمع',()=>speak(m.fix.practice),'link'),btn('كمل من غير ما أعيد',release,'link')))))}
   else if(m.ok&&live)out.push(el('div.soft',{},'جملتك سليمة'));
  }else if(!m.held)out.push(el('div',{},el('div.b.t1',{},es(m.es),shown.has(i)&&el('p.ar',{},m.ar),el('div.row',{},btn('اسمع',()=>speak(m.es)),btn('ببطء',()=>speak(m.es,1)),btn(shown.has(i)?'اخفي الترجمة':'ترجم',()=>{shown.has(i)?shown.delete(i):shown.add(i);drawChat()})))))});
 if(waiting)out.push(el('div.soft.dots',{},waiting==='report'?'بقيّم كلامك':'بيفكر'));
 if(failed)out.push(el('div.fix',{},el('p',{},failed),btn('جرب تاني',s.wantReport?finish:tutor,'go')));
 const n=s.msgs.filter(m=>m.r==='u').length;
 if(s.scene==='nivel'&&n>=7&&!s.report&&!waiting)out.push(el('div.fix',{},el('p',{},'كده عندي كلام كفاية أحدد منه مستواك.'),btn('حدد مستوايا',finish,'go')));
 if(s.report)out.push(reportView(s));
 const near=log.scrollHeight-log.scrollTop-log.clientHeight<400,cnt=out.length!==log.childElementCount;log.replaceChildren(...out);
 if(s.report){if(cnt)log.lastChild.scrollIntoView()}else if(near||cnt)log.scrollTop=1e7;
 const held=s.msgs.at(-1)?.held;$('txt').placeholder=held?'قول الجملة الصح':'اتكلم أو اكتب، ولو وقفت اسأل بالعربي';$('help').hidden=!!held||!!waiting||!s.msgs.at(-1)?.hints?.length;$('send').disabled=!!waiting||!s.msgs.length}
function reportView(s){const r=s.report,n=Object.values(r.scores).reduce((a,b)=>a+b)/4,nx=SCENES.find(x=>x.id===r.next);
 const list=(t,a)=>a.length&&[el('h3',{style:'margin-top:16px'},t),a.map(x=>el('p',{dir:'auto'},x))];
 return el('div',{style:'border-top:4px solid var(--sun);padding-top:18px'},el('h2',{},'كلامك هنا في مستوى ',el('span.es',{},lname(n))),el('p',{},r.summary),bars(r.scores),el('p.soft',{},'الدرجة من 100: تحت 50 يعني A2، ومن 50 يعني B1. النطق مش داخل في الدرجة.'),(a=>a.length&&list('ملاحظات النطق',a))([...new Set(s.msgs.map(m=>m.pron).filter(Boolean))]),list('عملته كويس',r.good),list('ركز على',r.focus),
  r.phrases.length&&[el('h3',{style:'margin-top:16px'},'جمل كانت هتفيدك'),r.phrases.map(p=>el('div.item',{},es(p.es),el('p',{},p.ar),btn('اسمع',()=>speak(p.es),'link')))],
  el('div.row',{style:'margin:20px 0'},nx&&btn('المرة الجاية: '+nx.ar,()=>begin(nx),'go'),errs(s).length&&btn('راجع غلطاتك',()=>go('errores'))))}

/* ---------- home ---------- */
const TILE=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 88 88"><rect width="88" height="88" fill="#1b3fae"/><g fill="none" stroke="#dfe8ff" stroke-width="3"><circle cx="0" cy="0" r="30"/><circle cx="88" cy="0" r="30"/><circle cx="0" cy="88" r="30"/><circle cx="88" cy="88" r="30"/></g><g fill="#fff"><path id="p" d="M44 40C34 30 36 18 44 10c8 8 10 20 0 30z"/><use href="#p" transform="rotate(90 44 44)"/><use href="#p" transform="rotate(180 44 44)"/><use href="#p" transform="rotate(270 44 44)"/></g><circle cx="44" cy="44" r="7" fill="#f9bf22"/><g fill="#f9bf22"><circle r="11"/><circle cx="88" r="11"/><circle cy="88" r="11"/><circle cx="88" cy="88" r="11"/></g></svg>`;
function drawHome(){const h=$('hablar'),ps=past(),open1=ps.find(s=>!s.report&&s.msgs.some(m=>m.r==='u')&&now()-s.start<2*DAY),last=reports()[0];
 const cnt=id=>ps.filter(s=>s.scene===id&&s.report).length;
 const rec=!last?SCENES[0]:SCENES.find(x=>x.id===last.report.next&&x.id!==last.scene)||SCENES.slice(1).sort((a,b)=>cnt(a.id)-cnt(b.id))[0];
 const d=due().length,keepTxt=$('own')?.value||'';
 const own=el('input.field',{id:'own',maxlength:200,dir:'auto',placeholder:'مثلاً: أشرح مشروعي لمديري','aria-label':'موضوع من عندك'});own.value=keepTxt;
 const wall=el('div.wall',{},el('div.sign',{},el('h1.es',{lang:'es'},rec.es),el('p',{},!last?'محادثة قصيرة أعرف منها مستواك الحقيقي وأبني عليه':rec.ar),btn(last?'ابدأ الكلام':'حدد مستوايا',()=>begin(rec),'sun')));
 wall.style.backgroundImage=`url("data:image/svg+xml,${encodeURIComponent(TILE)}")`;
 h.replaceChildren(wall,el('div.w',{},
  open1&&el('div.item.row',{},el('p',{style:'flex:1 1 200px'},'عندك محادثة ماخلصتش: '+open1.ar),btn('كملها',()=>open(open1),'go')),
  d>0&&el('div.item.row',{},el('p',{style:'flex:1 1 200px'},'غلطات مستنية مراجعة: '+d),btn('راجعها',()=>go('errores'),'go')),
  ['شغل','دراسة','حياة'].map(g=>el('div.sec',{},el('h2',{},{شغل:'في الشغل',دراسة:'في الدراسة',حياة:'حياتك في إسبانيا'}[g]),el('div.scenes',{},SCENES.filter(x=>x.g===g).map(x=>el('button',{type:'button',onclick:()=>begin(x)},el('b',{},x.ar),es(x.es,'span'),cnt(x.id)?el('i',{},'اتدربت '+cnt(x.id)):null))))),
  el('form.sec',{style:'padding-bottom:32px',onsubmit:e=>{e.preventDefault();const v=own.value.trim();if(v){own.value='';begin(SCENES.at(-1),v)}else own.focus()}},el('h2',{},'موضوع من عندك'),el('div.row',{style:'margin-top:10px'},own,el('button.go',{type:'submit'},'ابدأ')))))}

/* ---------- mistakes ---------- */
let drill=null;
function drawErr(){const p=$('errores');if(drill)return;const all=[...S.mistakes.values()].sort((a,b)=>b.last-a.last),d=due();
 const it=m=>el('div.item',{},el('p.es',{lang:'es'},el('del',{},m.wrong),'  →  ',el('ins',{},m.right)),el('p',{},m.why),el('div.row',{},el('span.soft',{},TOPIC[m.topic]+(m.count>1?' · اتكررت '+m.count:'')+(m.box>=4?' · اتقنتها':'')),btn('اسمع',()=>speak(m.sentence),'link'),btn('امسح',()=>{save('mistakes',m.id,null);drawErr();note('اتمسحت.',['رجّعها',()=>{save('mistakes',m.id,m);drawErr()}])},'link')));
 p.replaceChildren(el('div.w',{style:'padding-top:24px;padding-bottom:32px'},el('h1',{},'غلطاتي'),
  !all.length?el('p',{style:'margin-top:12px'},'لسه مفيش غلطات متسجلة. أول ما تتكلم، كل غلطة هتتحفظ هنا بتصحيحها، وترجع لك في مواعيد لحد ما تثبت.'):
  [el('p',{style:'margin:8px 0 16px'},d.length?'مستني منك دلوقتي: '+d.length+'. قول الجملة الصح بصوتك.':'خلصت مراجعة النهارده. الغلطات بترجع لك بعد يوم، وبعدين 3 أيام، وبعدين أسبوع.'),d.length&&btn('ابدأ المراجعة',()=>{drill={q:d.slice(0,10),i:0};drawDrill()},'sun'),el('div.two',{style:'margin-top:12px'},all.slice(0,150).map(it))]))}
function drawDrill(){const p=$('errores'),m=drill.q[drill.i];
 if(!m){const n=drill.q.length;drill=null;drawErr();return note('خلصت '+n+' من غلطاتك.')}
 const box=el('textarea.field',{id:'dtx',dir:'auto',rows:2,'aria-label':'الجملة الصح',placeholder:'قول الجملة الصح أو اكتبها'}),mic=el('button.sun',{type:'button'},'اتكلم'),out=el('div',{});
 mic.onclick=()=>toggleMic(mic,async w=>{mic.disabled=true;mic.textContent='بسمع';try{const t=await transcribe(w);if(!mic.isConnected)return;if(t){box.value=t;check()}else note('ماسمعتش كلام واضح. جرب تاني.')}catch(e){note(why(e))}mic.disabled=false;mic.textContent='اتكلم'});
 const grade=ok=>{stopMic();const b=ok?Math.min(4,m.box+1):0,c=S.mistakes.get(m.id);if(c)save('mistakes',m.id,{...c,box:b,next:now()+[0,1,3,7,30][b]*DAY});drill.i++;drawDrill()};
 let done=false;const check=()=>{if(done)return;stopMic();if(!box.value.trim())return box.focus();reveal(compare(box.value,m.sentence))};
 const reveal=c=>{done=true;const a=c?.ok;speak(m.sentence);acts.hidden=true;out.replaceChildren(el('h3',{},a?'صح':c?'الجملة الصح:':'الإجابة:'),c?c.view():es(m.sentence),el('p',{},m.why),el('div.row',{style:'margin-top:10px'},btn('اسمع',()=>speak(m.sentence)),btn('اللي بعدها',()=>grade(!!a),'go'),c&&!a&&btn('إجابتي كانت صح برضه',()=>grade(true),'link')))};
 const acts=el('div.row',{},mic,btn('شوف صح ولا لأ',check,'go'),btn('مش فاكر',()=>reveal(null),'link'));
 p.replaceChildren(el('div.w',{style:'padding-top:24px'},el('div.row',{style:'justify-content:space-between'},el('h2',{},'مراجعة '+(drill.i+1)+' من '+drill.q.length),btn('اخرج',()=>{stopMic();drill=null;drawErr()},'link')),
  el('div.drill',{},el('p',{},'إنت قلت:'),el('p.es',{lang:'es'},el('del',{},m.wrong)),el('p',{},'قول الجملة الكاملة الصح. الجملة '+words(m.sentence).length+' كلمات، والقاعدة: '+TOPIC[m.topic]),el('p.es.soft',{lang:'es'},cloze(m)),box,acts,out)))}
// Show the sentence with the corrected fragment blanked, so there is one answer to aim for
function cloze(m){const i=m.sentence.toLowerCase().indexOf(m.right.toLowerCase());return i<0||m.right.length>=m.sentence.length-2?m.sentence.split(/\s+/).map(w=>w[0]+'…').join(' '):m.sentence.slice(0,i)+'_____'+m.sentence.slice(i+m.right.length)}

/* ---------- progress ---------- */
const INSTALL={ios:['آيفون',['افتح الموقع من Safari.','اضغط زرار المشاركة، وبعدين «إضافة إلى الشاشة الرئيسية».','افتح التطبيق من الأيقونة، وحط المفتاح جواه.']],
android:['أندرويد',['افتح الموقع من Chrome.','اضغط على التلات نقط، وبعدين «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».','افتحه من الأيقونة.']]};
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent),APP=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
function keyBox(){const has=getKey(),inp=el('input.field',{id:'key',type:'password',autocomplete:'off',autocapitalize:'off',spellcheck:'false',placeholder:'الصق المفتاح هنا','aria-label':'مفتاح Gemini'});
 const put=async k=>{k=k.trim();if(!k)return inp.focus();b.disabled=true;b.textContent='بجرّبه';let warn='';
  try{await Coach.ask({prompt:'Reply with heard set to: hola',schema:SCHEMA.heard,key:k,model:S.set.model,fallback:S.set.fallback})}catch(e){if(['key','denied','model'].includes(e.kind)){b.disabled=false;b.textContent='احفظ وجرّب';return note(e.message,null,12000)}if(e.kind!=='quota')warn='حفظت المفتاح، بس ماقدرتش أجربه: '+e.message}
  try{localStorage.setItem(KEY,k)}catch{b.disabled=false;return note('الموبايل مش راضي يحفظ المفتاح.')}go('hablar');note(warn||'المفتاح شغال. يلا نتكلم.')};
 const b=btn('احفظ وجرّب',()=>put(inp.value),'go');let max='';try{max=!has&&localStorage.getItem('max_gemini_key')||''}catch{}
 return el('div.sec',{},el('h2',{},has?'مفتاح Gemini محفوظ':'أول خطوة: مفتاح Gemini المجاني'),
  !has&&[el('p',{},'المدرب محتاج مفتاح من Google عشان يسمعك ويرد عليك. لو عندك مفتاح تطبيق ماكس، ينفع هو نفسه.'),max&&btn('استخدم مفتاح ماكس',()=>put(max),'go'),el('ol.steps',{},el('li',{},'افتح ',el('a',{href:'https://aistudio.google.com/apikey',target:'_blank',rel:'noopener noreferrer'},'Google AI Studio'),' وسجل دخول بحساب Google.'),el('li',{},'اضغط Create API key وانسخ المفتاح.'),el('li',{},'الصقه هنا.'))],
  el('div.row',{style:'margin-top:8px'},inp,b,has&&btn('امسح المفتاح',()=>{localStorage.removeItem(KEY);drawProg()},'link')),
  el('p.soft',{style:'margin-top:8px'},'المفتاح بيفضل على موبايلك بس. كلامك وتسجيلاتك بتروح لـ Google عشان ترد، وعلى الباقة المجانية ممكن تستخدمها في تحسين خدماتها، فماتقولش حاجة سرية.'))}
async function backup(){const f=new File([dump()],'habla-backup.json',{type:'application/json'});try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f]})}catch(e){if(e.name==='AbortError')return}const a=el('a',{href:URL.createObjectURL(f),download:f.name});document.body.append(a);a.click();a.remove()}
function restoreBox(){const i=el('input',{type:'file',accept:'.json,application/json',hidden:true,onchange:async()=>{const old=dump();try{restore(await i.files[0].text());flush();drawProg();note('رجعت النسخة.',['تراجع',()=>{restore(old);flush();drawProg()}],15000)}catch{restore(old);note('الملف ده مش نسخة من التطبيق.')}}});return[i,btn('رجّع نسخة',()=>i.click())]}
function drawProg(){const p=$('progreso'),n=level(),sk=skills(),rs=reports(),tt=topTopics(),mx=tt[0]?.[1]||1,ss=past();
 const days=new Set(ss.filter(s=>s.msgs.some(m=>m.r==='u')).map(s=>dayKey(s.start)));let st=0,t=new Date;t.setHours(12);if(!days.has(t.toDateString()))t.setDate(t.getDate()-1);while(days.has(t.toDateString())){st++;t.setDate(t.getDate()-1)}
 const sel=(id,l,o,k)=>{const s=el('select',{id,onchange:()=>{save('set','x',{[k]:s.value});if(k!=='mode')speak('Hola, ¿qué tal? Vamos a practicar un poco.')}},o.map(([v,x])=>el('option',{value:v},x)));s.value=S.set[k];return el('label.set',{},l,s)};
 const auto=el('input',{type:'checkbox',id:'auto',onchange:()=>save('set','x',{auto:auto.checked})});auto.checked=S.set.auto;
 p.replaceChildren(!getKey()&&el('div.w',{style:'padding-bottom:28px'},keyBox())||'',el('div.hero',{},el('div.w',{},el('h1',{},n==null?'نقطة البداية':'مستواك التقديري'),el('p.lvl',{style:'margin-top:12px;text-align:right'},lname(n)),el('p',{style:'margin-top:8px'},n==null?'ده اللي قلته لي. بعد أول تقييم هحسبه من كلامك.':n<50?'فاضل '+(50-n)+' نقطة وتدخل B1.':n<75?'إنت في B1. فاضل '+(75-n)+' نقطة ويبقى ثابت.':'كلامك ثابت في B1.'),
   el('div.track',{},['A2','A2+','B1','B1+'].map((l,i)=>el('span',{},el('em',{},el('i',{style:'width:'+Math.max(0,Math.min(100,((n??0)-i*25)*4))+'%'})),l))),
   el('div.stats',{},[[st,'أيام ورا بعض'],[ss.reduce((a,s)=>a+s.msgs.filter(m=>m.r==='u').length,0),'جملة قلتها'],[[...S.mistakes.values()].filter(m=>m.box>=4).length,'غلطة اتقنتها']].map(([a,b])=>el('div',{},el('b',{},a),b))))),
  el('div.w',{style:'padding-bottom:32px'},el('div.two',{},
   sk&&el('div.sec',{},el('h2',{},'مهاراتك'),bars(sk),el('p.soft',{},'متوسط آخر 5 محادثات متقيّمة. تقدير، مش امتحان رسمي، والنطق مش داخل فيه.')),
   tt.length&&el('div.sec',{},el('h2',{},'أكتر حاجة بتغلط فيها'),tt.slice(0,5).map(([k,c])=>el('div.bar',{},el('span',{},TOPIC[k]),el('span',{},el('i',{style:'width:'+c/mx*100+'%'})),el('b',{},c)))),
   el('div.sec',{},el('h2',{},'الإعدادات'),sel('smode','تصحيح الغلطات',[['live','بعد كل جملة'],['end','في آخر المحادثة']],'mode'),sel('srate','سرعة الكلام',[['0.8','بطيء'],['1','عادي'],['1.15','سريع']],'rate'),el('label.set',{},'اقرا الردود بصوت لوحدك',auto),!Sound.spain()&&el('p.soft',{},'موبايلك مافيهوش صوت إسبانيا. على الآيفون نزّله من الإعدادات، ثم إمكانية الوصول، ثم المحتوى المنطوق، ثم الأصوات. وعلى أندرويد من إعدادات تحويل النص إلى كلام.'),
    el('details',{},el('summary',{},'اسم الموديل'),el('p.soft',{},'غيّره بس لو ظهر لك إن الموديل مش موجود.'),[['model','الأساسي'],['fallback','البديل']].map(([k,l])=>{const x=el('input.field',{id:'s'+k,dir:'ltr',onchange:()=>/^[\w.-]{3,80}$/.test(x.value.trim())?save('set','x',{[k]:x.value.trim()}):x.value=S.set[k]});x.value=S.set[k];return el('label.set',{},l,x)})),
    el('h3',{style:'margin-top:16px'},'نسخة احتياطية'),el('p.soft',{},'تقدمك محفوظ على الموبايل ده بس. خد نسخة كل فترة.'),el('div.row',{style:'margin-top:8px'},btn('احفظ نسخة',backup),restoreBox())),
   !APP&&el('div.sec',{},el('h2',{},'ثبّته على موبايلك'),(IOS?['ios','android']:['android','ios']).map(k=>[el('h3',{style:'margin-top:14px'},INSTALL[k][0]),el('ol',{style:'padding-inline-start:22px;margin:4px 0'},INSTALL[k][1].map(x=>el('li',{style:'margin:6px 0'},x)))])),
   getKey()&&keyBox(),
   rs.length&&el('div.sec',{},el('h2',{},'محادثاتك'),rs.slice(0,20).map(s=>el('div.item.row',{},el('p',{style:'flex:1'},el('b',{},s.ar),el('br'),el('span.soft',{},new Date(s.start).toLocaleDateString('ar-EG',{day:'numeric',month:'long'})+' · ',es(lname(Object.values(s.report.scores).reduce((a,b)=>a+b)/4),'span'))),btn('افتح',()=>open(s))))))))}

/* ---------- shell ---------- */
let nt;function note(t,act,ms=7000){clearTimeout(nt);const n=$('note');n.replaceChildren(el('span',{},t),act?btn(act[0],()=>{n.hidden=true;act[1]()}):btn('تمام',()=>n.hidden=true));n.hidden=false;nt=setTimeout(()=>n.hidden=true,ms)}
const DRAW={hablar:drawHome,sesion:drawChat,errores:drawErr,progreso:drawProg};
function show(v){if(!DRAW[v]||(v==='sesion'&&!cur))v='hablar';if(v!==view){stopMic();hush();$('note').hidden=true}view=v;for(const k in DRAW)$(k).hidden=k!==v;$('nav').hidden=v==='sesion';document.querySelectorAll('nav button').forEach(b=>b.dataset.go===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));$('main').scrollTop=0;if(v!=='sesion')try{sessionStorage.removeItem('sid')}catch{}DRAW[v]()}
function go(v){if(location.hash!=='#'+v)location.hash=v;show(v)}
addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(v!==view)show(v)});
// live updates redraw a tab only when nobody is typing in it
function refresh(){if(view!=='sesion'&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))DRAW[view]()}
let want=null,draft='';try{want=sessionStorage.getItem('sid');draft=sessionStorage.getItem('draft')||''}catch{}
function loaded(){if(want&&!cur){const s=S.sessions.get(want);want=null;if(s){open(s);$('txt').value=draft;if(!s.msgs.length||s.msgs.at(-1).r==='u'){failed='المحادثة وقفت هنا.';drawChat()}return}}refresh()}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{if(b.dataset.go!=='errores'){drill=null}go(b.dataset.go)});
$('back').onclick=()=>go('hablar');$('end').onclick=finish;$('send').onclick=submit;
$('mode').onclick=()=>{save('set','x',{mode:S.set.mode==='live'?'end':'live'});if(cur.msgs.at(-1)?.held&&S.set.mode==='end')release();else drawChat()};
$('mic').onclick=()=>{if(!waiting)toggleMic($('mic'),sendVoice)};
$('txt').oninput=()=>{try{sessionStorage.setItem('draft',$('txt').value)}catch{}};
$('txt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();submit()}};
$('help').onclick=()=>{const h=$('hints');h.hidden=!h.hidden;h.replaceChildren(el('p.soft',{},'ممكن تقول حاجة زي كده. اضغط تسمعها، وبعدين قولها بطريقتك:'),...(cur.msgs.at(-1)?.hints||[]).map(x=>el('button.es',{type:'button',lang:'es',onclick:()=>speak(x)},x)))};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopMic();hush()}});
const vv=window.visualViewport;vv?.addEventListener('resize',()=>{document.documentElement.style.setProperty('--vh',vv.height+'px');scrollTo(0,0);if(view==='sesion')$('log').scrollTop=1e7});
show(want?'hablar':location.hash.slice(1));openStore();
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});

}
