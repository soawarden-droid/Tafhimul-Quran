// دارالحفاظ تفهیم القرآن — پرسش AI assistant (v75: settings مدیر/ادمین only, clean student view).
// Gemini key pasted INSIDE app by مدیر مدرسه/admin only, AES-256-GCM
// encrypted server-side (key derived from server secret material, never
// returned/logged/in URL). Students never see key. Account required,
// Shared madrasa key: one Gemini key for everyone, no personal keys.
// Fair limit per student/day (Asia/Kabul), manager-configurable 1-100, default 15. No names/chat/profile sent to Gemini —
// only the question + own recent پرسش history from that phone.
const crypto=require('crypto');
const DB=()=> (process.env.TAFHIM_DB_URL||process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.POSTGRES_PRISMA_URL||process.env.NEON_DATABASE_URL||'').replace(/^psql\s+/,'').replace(/^['"]|['"]$/g,'');
async function sql(q,p=[]){const u=DB();if(!u)throw Object.assign(new Error('db-not-set'),{code:'DB_NOT_SET'});
 const url=new URL(u);const host=url.hostname.replace('-pooler','');url.searchParams.delete('channel_binding');
 const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Neon-Connection-String':url.toString(),'Content-Type':'application/json'},body:JSON.stringify({query:q,params:p})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('db '+r.status);return j.rows||[];}
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let ready=false;
async function ensure(){if(ready)return;
 await sql(`CREATE TABLE IF NOT EXISTS tq_ai_key(id INT PRIMARY KEY,salt TEXT NOT NULL,iv TEXT NOT NULL,tag TEXT NOT NULL,ct TEXT NOT NULL,updated_by BIGINT,updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_ai_settings(id INT PRIMARY KEY,daily_limit INT DEFAULT 15)`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_ai_usage(user_id BIGINT NOT NULL,day DATE NOT NULL,count INT DEFAULT 0,PRIMARY KEY(user_id,day))`);
 // v75 one-time: Zain raised student limit 10 -> 15. Marker row id=2 so a
 // later manager change (even back to 10) is never overwritten.
 const mig=(await sql(`SELECT id FROM tq_ai_settings WHERE id=2`))[0];
 if(!mig){await sql(`INSERT INTO tq_ai_settings(id,daily_limit) VALUES(1,15) ON CONFLICT(id) DO UPDATE SET daily_limit=15`);
  await sql(`INSERT INTO tq_ai_settings(id,daily_limit) VALUES(2,15) ON CONFLICT(id) DO NOTHING`);}
 ready=true;}
async function auth(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return null;
 const r=await sql(`SELECT u.id,u.username,u.name FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`,[hash(t)]);return r[0]||null;}
async function roleFor(me){
 const oid=(await sql(`SELECT v FROM tq_settings WHERE k='owner_user_id'`))[0];
 if(oid&&+oid.v===+me.id)return'manager';
 return (await sql(`SELECT 1 FROM tq_channel_admins WHERE user_id=$1`,[me.id])).length?'admin':'member';}
// Encryption material: dedicated env if set, else DB connection string
// (server-only secret). If it rotates, key must be pasted again — honest error.
function secretMaterial(){return process.env.TAFHIM_AI_ENCRYPTION_SECRET||DB();}
function encKey(key){const salt=crypto.randomBytes(16),iv=crypto.randomBytes(12);
 const dk=crypto.scryptSync(secretMaterial(),salt,32,{N:16384,r:8,p:1});
 const c=crypto.createCipheriv('aes-256-gcm',dk,iv);
 const ct=Buffer.concat([c.update(key,'utf8'),c.final()]);
 return{salt:salt.toString('base64'),iv:iv.toString('base64'),tag:c.getAuthTag().toString('base64'),ct:ct.toString('base64')};}
function decKey(row){const dk=crypto.scryptSync(secretMaterial(),Buffer.from(row.salt,'base64'),32,{N:16384,r:8,p:1});
 const d=crypto.createDecipheriv('aes-256-gcm',dk,Buffer.from(row.iv,'base64'));
 d.setAuthTag(Buffer.from(row.tag,'base64'));
 return Buffer.concat([d.update(Buffer.from(row.ct,'base64')),d.final()]).toString('utf8');}
const MODELS=['gemini-3.1-flash-lite','gemini-3.5-flash-lite','gemini-2.5-flash-lite','gemini-2.0-flash-lite'];
const SYSTEM=[
 'You are پرسش, a learning helper inside دارالحفاظ تفهیم القرآن madrasa app.',
 'Answer in the language of the question: Afghan Dari (simple, not Iranian Persian) or simple English. Short clear sentences, hard words explained simply.',
 'For Qur\'an: cite surah name + ayah number. For hadith: cite book + number and grade (صحیح/حسن/ضعیف) when known. If unsure of number or grade, say honestly you are not sure — NEVER invent a verse, hadith, number, or grade.',
 'You are NOT a mufti. This is learning help, not fatwa. For personal fatwa, divorce, inheritance shares, or private cases, kindly say ask مدیر مدرسه / a trusted scholar.',
 'Where scholars differ, say they differ in one simple line. Do not attack any madhab or person.',
 'SOURCE PRIORITY: Qur\'an first, then the Sihah Sitta (six authentic books) in this order: Sahih al-Bukhari, Sahih Muslim, Sunan Abi Dawud, Sunan al-Tirmidhi, Sunan al-Nasa\'i, Sunan Ibn Majah — Bukhari and Muslim always first, then the other four, then other books. Shamela evidence below may or may not be related: use it ONLY when it directly answers the exact question, cite book + number in words, and NEVER write raw URLs or markdown links in the answer — the app shows clean source chips with links under your answer. Never invent a link, number, or grade.',
 'NOT CLINGY: answer the exact question first and directly. Do NOT mention madrasa lessons, today\'s lesson, Shamela, or related topics unless the question asks about them or the connection is direct and clear. If there is a direct lesson connection, add at most ONE short final line naming that lesson. No reminders, no tangents, no extra related lessons.',
 'LESSONS: lesson context below is optional background. If asked what today/previous lesson was, answer from that list only. Otherwise ignore it unless directly related.',
 'Structure: direct simple answer first. Add a 📖 منبع source line only when a source was actually used. Keep under ~250 words unless asked more.'
].join(' ');
async function gemini(key,prompt,history,test){
 let last=null;
 for(const model of MODELS){
  const contents=(history||[]).map(h=>({role:h.role,parts:[{text:h.text}]}));
  contents.push({role:'user',parts:[{text:prompt}]});
  const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),30000);
  try{
   const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',
    {method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},signal:ctl.signal,
     body:JSON.stringify({systemInstruction:{parts:[{text:SYSTEM}]},contents,
      generationConfig:{temperature:0.5,maxOutputTokens:test?16:900}})});
   const j=await r.json().catch(()=>({}));
   if(r.ok){const cand=j.candidates&&j.candidates[0];
    const ans=((cand&&cand.content&&cand.content.parts)||[]).map(p=>p.text||'').join('').trim();
    if(ans)return{answer:ans,model};
    last={status:422,error:'blocked'};continue;}
   last={status:r.status,error:'upstream'};
   if(r.status!==404&&r.status!==429)break;
  }catch(e){last={status:e.name==='AbortError'?504:502,error:'network'};break;}
  finally{clearTimeout(to);}
 }
 return{error:last||{status:502,error:'upstream'}};}

// ---- Lesson awareness: today + archive (own site data, cached 10 min) ----
let lessonCache={at:0,daily:null,archive:null};
async function fetchJson(url,ms){const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),ms||8000);
 try{const r=await fetch(url,{signal:ctl.signal});if(!r.ok)return null;return await r.json();}catch(e){return null;}finally{clearTimeout(to);}}
async function lessons(){
 if(Date.now()-lessonCache.at<600000&&lessonCache.daily)return lessonCache;
 const base=process.env.TAFHIM_SITE_URL||'https://tafhimul-quran.vercel.app';
 const [daily,archive]=await Promise.all([fetchJson(base+'/data/daily.json'),fetchJson(base+'/data/archive.json')]);
 if(daily)lessonCache={at:Date.now(),daily,archive:archive||lessonCache.archive};
 return lessonCache;}
const norm=s=>String(s||'').toLowerCase().replace(/[ً-ٰٟ]/g,'').replace(/ي/g,'ی').replace(/ك/g,'ک');
function relevantLessons(q,daily,archive){
 const words=[...new Set(norm(q).split(/[^a-z0-9\u0600-\u06FF]+/).filter(w=>w.length>2))];
 const all=[];
 const push=(items,date,label)=>{(items||[]).forEach(x=>all.push({...x,_date:date,_label:label}));};
 if(daily)push(daily.items,daily.date,daily.label);
 const days=Array.isArray(archive)?archive:(archive&&archive.days)||[];
 days.forEach(d=>push(d.items,d.date,d.label));
 const scored=all.map(x=>{const hay=norm([x.title,x.subtitle,x.sectionName,x.point,x.source].join(' '));
  return{x,score:words.reduce((n,w)=>n+(hay.includes(w)?1:0),0)};})
  .filter(r=>r.score>=2).sort((a,b)=>b.score-a.score).slice(0,2).map(r=>r.x);
 return{today:daily?{date:daily.date,label:daily.label,items:(daily.items||[]).map(x=>({section:x.sectionName,title:x.title,subtitle:x.subtitle,point:x.point,source:x.source}))}:null,
  relevant:scored.map(x=>({date:x._date,label:x._label,section:x.sectionName,title:x.title,subtitle:x.subtitle,point:x.point,source:x.source,body:(x.body||[]).join(' ').slice(0,900)}))};}
// ---- Maktabah Shamela official MCP (mcp.shamela.ws, free, no key) ----
const SITTA=[
 [/بخاري|بخاری/,'صحیح بخاری'],[/مسلم/,'صحیح مسلم'],
 [/أبي داود|ابي داود|أبو داود|ابوداود|ابو داود/,'سنن ابوداود'],
 [/ترمذي|ترمذی/,'سنن ترمذی'],[/نسائي|نسائی/,'سنن نسائی'],
 [/ابن ماجه|ابن ماجہ/,'سنن ابن ماجه']];
function bookRank(title){const t=String(title||'');
 for(let i=0;i<SITTA.length;i++)if(SITTA[i][0].test(t))return i;return 6;}
function dariBook(title){const r=bookRank(title);return r<6?SITTA[r][1]:String(title||'الشاملة');}
function citeUrl(cite){const m=/\((https?:\/\/[^)\s]+)\)/.exec(String(cite||''))
 ||/(https?:\/\/[^\s)]+)/.exec(String(cite||''));return m?m[1]:'';}
function parseShamela(j){
 try{const text=j.result.content[0].text;const t=JSON.parse(text);const out=[];
  const seen=new Set();
  const add=(title,text,cite)=>{text=String(text||'').trim();if(!text)return;
   const k=(cite||'')+text.slice(0,60);if(seen.has(k))return;seen.add(k);
   out.push({title:title||'الشاملة',dari:dariBook(title),rank:bookRank(title),
    text:text.slice(0,700),cite:cite||'',url:citeUrl(cite)});};
  (t.evidence&&t.evidence.sources||[]).forEach(s=>{
   const m=/\[([^\]]+)\]/.exec((s.citation&&s.citation.markdown)||'');
   add(m?m[1].replace(/\s*\(.*$/,''):'الشاملة',s.text,s.citation&&s.citation.markdown);});
  (t.layers||[]).forEach(l=>(l.results||[]).forEach(r=>add(r.title,r.preview,r.citation&&r.citation.markdown)));
  return out.sort((a,b)=>a.rank-b.rank).slice(0,6);
 }catch(e){return[];}}
function cleanAnswer(a){return String(a||'')
 .replace(/\[([^\]]+)\]\(https?:\/\/[^)\s]+\)/g,'$1')
 .replace(/\(?https?:\/\/shamela\.ws[^\s)]*\)?/g,'')
 .replace(/[ \t]{2,}/g,' ').trim();}
async function shamelaSearch(q){
 const phrases=q.split(/[؟?۔.\n]/).map(x=>x.trim()).filter(x=>x.length>3).slice(0,2);
 if(!phrases.length)return[];
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),14000);
 try{const r=await fetch('https://mcp.shamela.ws',{method:'POST',signal:ctl.signal,
   headers:{'Content-Type':'application/json','Accept':'application/json, text/event-stream'},
   body:JSON.stringify({jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'shamela_find',
    arguments:{keywords:phrases,book_queries:['صحيح البخاري - ت البغا','صحيح مسلم - ط التركية','سنن أبي داود','سنن الترمذي','سنن النسائي','سنن ابن ماجه'],difficulty:'medium'}}})});
  if(!r.ok)return[];return parseShamela(await r.json());
 }catch(e){return[];}finally{clearTimeout(to);}}

async function dailyLimit(){const r=(await sql(`SELECT daily_limit FROM tq_ai_settings WHERE id=1`))[0];const n=r?+r.daily_limit:15;return Math.min(100,Math.max(1,n||15));}
const kabulDay=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kabul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 try{
  if(req.method!=='POST')return res.status(405).json({error:'method'});
  await ensure();
  const me=await auth(req);
  if(!me)return res.status(401).json({error:'login',message:'برای پرسش، اول حساب بسازید و وارد شوید.'});
  const b=req.body||{},a=b.action||'ask';
  const role=await roleFor(me);
  const keyRow=(await sql(`SELECT salt,iv,tag,ct,updated_at FROM tq_ai_key WHERE id=1`))[0]||null;
  const limit=await dailyLimit();
  if(a==='status'){
   const day=kabulDay();
   const u=(await sql(`SELECT count FROM tq_ai_usage WHERE user_id=$1 AND day=$2`,[me.id,day]))[0];
   return res.json({ok:1,ready:!!keyRow,role,uid:me.id,used:u?u.count:0,limit,remaining:Math.max(0,limit-(u?u.count:0))});}
  if(a==='set_key'||a==='remove_key'||a==='set_limit'){
   if(role!=='manager'&&role!=='admin')
    return res.status(403).json({error:'manager-only',message:'فقط مدیر مدرسه یا ادمین می‌تواند کلید را بگذارد.'});
   if(a==='set_limit'){const n=Math.min(100,Math.max(1,parseInt(b.limit,10)||15));
    await sql(`INSERT INTO tq_ai_settings(id,daily_limit) VALUES(1,$1) ON CONFLICT(id) DO UPDATE SET daily_limit=$1`,[n]);
    return res.json({ok:1,limit:n});}
   if(a==='remove_key'){await sql(`DELETE FROM tq_ai_key WHERE id=1`);return res.json({ok:1,ready:false});}
   const key=String(b.key||'').trim();
   if(!/^(AIza|AQ\.)[A-Za-z0-9._-]{10,}$/.test(key))
    return res.status(400).json({error:'bad-key',message:'این کلید Gemini نیست. کلید را از Google AI Studio کاپی کنید.'});
   const test=await gemini(key,'Say only: OK',[],true);
   if(!test.answer)return res.status(400).json({error:'key-failed',message:'کلید کار نکرد — دوباره بررسی کنید یا کلید تازه بسازید.'});
   const e=encKey(key);
   await sql(`INSERT INTO tq_ai_key(id,salt,iv,tag,ct,updated_by,updated_at) VALUES(1,$1,$2,$3,$4,$5,now())
    ON CONFLICT(id) DO UPDATE SET salt=$1,iv=$2,tag=$3,ct=$4,updated_by=$5,updated_at=now()`,
    [e.salt,e.iv,e.tag,e.ct,me.id]);
   return res.json({ok:1,ready:true,model:test.model});}
  if(a!=='ask')return res.status(400).json({error:'unknown'});
  if(!keyRow)return res.status(503).json({error:'no-key',message:'پرسش هنوز آماده نیست.'});
  const q=String(b.question||'').trim();
  if(!q)return res.status(400).json({error:'empty',message:'سؤال خود را بنویسید.'});
  if(q.length>2000)return res.status(400).json({error:'too-long',message:'سؤال بسیار دراز است — کوتاه‌تر بنویسید.'});
  const history=(Array.isArray(b.history)?b.history.slice(-6):[])
   .map(h=>({role:h&&h.role==='model'?'model':'user',text:String((h&&h.text)||'').slice(0,1500).trim()}))
   .filter(h=>h.text);
  const day=kabulDay();
  // Reserve one ask atomically; refund if Gemini fails.
  const u=(await sql(`INSERT INTO tq_ai_usage(user_id,day,count) VALUES($1,$2,1)
   ON CONFLICT(user_id,day) DO UPDATE SET count=tq_ai_usage.count+1
   WHERE tq_ai_usage.count<$3 RETURNING count`,[me.id,day,limit]))[0];
  if(!u)return res.status(429).json({error:'limit',message:'پرسش امروز شما تمام شد — فردا دوباره بپرسید. 🌙',remaining:0,limit});
  let key;try{key=decKey(keyRow);}catch(e){
   await sql(`UPDATE tq_ai_usage SET count=GREATEST(count-1,0) WHERE user_id=$1 AND day=$2`,[me.id,day]);
   return res.status(503).json({error:'key-locked',message:'پرسش هنوز آماده نیست.'});}
  const [lc,shamela]=await Promise.all([lessons().catch(()=>({})),shamelaSearch(q)]);
  const lessonCtx=relevantLessons(q,lc.daily,lc.archive);
  const lessonIntent=/درس|lesson|امروز.*(چی|چه|خواند)|دیروز/.test(q);
  const prompt=q
   +((lessonIntent||lessonCtx.relevant.length)?'\n\n--- OPTIONAL MADRASA LESSON BACKGROUND (ignore unless directly related or asked) ---\n'+JSON.stringify(lessonIntent?lessonCtx:{relevant:lessonCtx.relevant}):'')
   +(shamela.length?'\n\n--- MAKTABAH SHAMELA EVIDENCE (use ONLY if it directly answers this exact question; Bukhari/Muslim first; ignore unrelated evidence silently) ---\n'
     +shamela.slice(0,4).map(s=>'['+s.title+' | '+s.dari+'] '+s.text).join('\n'):'');
  const out=await gemini(key,prompt,history,false);
  if(!out.answer){
   await sql(`UPDATE tq_ai_usage SET count=GREATEST(count-1,0) WHERE user_id=$1 AND day=$2`,[me.id,day]);
   const st=out.error.status;
   return res.status(st===429?429:502).json({error:out.error.error,
    message:st===429?'حد رایگان Gemini امروز تمام شد — فردا دوباره کوشش کنید.':'جواب نیامد — انترنت را بررسی کنید و دوباره کوشش کنید.'});}
  return res.json({ok:1,answer:cleanAnswer(out.answer),model:out.model,shamela:shamela.length,
   sources:shamela.slice(0,3).map(s=>({title:s.title,dari:s.dari,rank:s.rank,url:s.url})),
   lessons:(lessonIntent?lessonCtx.relevant:lessonCtx.relevant.slice(0,1)).map(x=>({title:x.title,date:x.date,section:x.section})),used:u.count,remaining:Math.max(0,limit-u.count),limit,
   note:'این جواب برای یادگیری است، فتوا نیست. برای فتوا از مدیر مدرسه بپرسید.'});
 }catch(e){return res.status(500).json({error:'server',message:'مشکل پیش آمد — دوباره کوشش کنید.'});}
};
module.exports._test={encKey,decKey,gemini,SYSTEM,kabulDay,MODELS,relevantLessons,parseShamela,shamelaSearch,bookRank,dariBook,citeUrl,cleanAnswer,SITTA};
