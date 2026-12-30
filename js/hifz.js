/* حفظ قرآن — دارالحفاظ تفهیم القرآن (tq-v77 spaced review 1/3/7/14/30)
   Student suggestion: daily hifz tracker (سبق جدید / سبقی / منزل),
   604-page / 30-juz map, revision plan, parents guide, student guide.
   v60: account sync + private family code + parent dashboard + manager class.
   Local notebook still works offline; signed-in reports save to own account only. */
(function(){
'use strict';
const TOTAL=604;
/* v72: local notebook belongs to ONE account. Signed-in = per-uid key;
   guest legacy key imports once to first account then is deleted, so a
   second account on same phone never sees/imports the first student's. */
let curKey=(()=>{try{const u=+localStorage.getItem('tq-uid')||0;return u?'tq-hifz-v2-u'+u:'tq-hifz-v2';}catch(e){return 'tq-hifz-v2';}})();
const KEY=curKey;
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todayStr=(d)=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return todayStr(d);};
function load(k){try{const s=JSON.parse(localStorage.getItem(k||curKey)||'{}');
  return {days:s.days||{},pages:Array.isArray(s.pages)?s.pages:[],name:s.name||'',
   reviews:Array.isArray(s.reviews)?s.reviews:[]};}catch(e){return{days:{},pages:[],name:'',reviews:[]};}}
function save(s){try{localStorage.setItem(curKey,JSON.stringify(s));}catch(e){}}
let S=load(),tab='easy',juzOpen=0,FAMCODE='',easySaved=false;
function day(date){date=date||todayStr();
  if(!S.days[date])S.days[date]={sabaq:{from:'',to:'',done:false},sabqi:{from:'',to:'',done:false},
    manzil:{from:'',to:'',done:false},mistakes:'',teacher:''};
  return S.days[date];}
function doneCount(d){return d?['sabaq','sabqi','manzil'].filter(k=>d[k]&&d[k].done).length:0;}
function streak(){let s=0,d=todayStr();if(!doneCount(S.days[d]))d=addDays(d,-1);
  while(doneCount(S.days[d])){s++;d=addDays(d,-1);}return s;}
function pagesDone(){return S.pages.filter(Boolean).length;}
function pct(){return Math.round(pagesDone()/TOTAL*1000)/10;}
function plan(){
  const last=[];for(let i=1;i<=7;i++){const d=S.days[addDays(todayStr(),-i)];
    if(d&&d.sabaq&&(d.sabaq.from||d.sabaq.to))last.push(d.sabaq);}
  const juzDone=Math.floor(pagesDone()/20);
  const manzilJuz=juzDone?((new Date().getDate()-1)%juzDone)+1:0;
  return {sabqi:last,manzilJuz,juzDone};}

/* ---- v77 spaced review: سبق ۱/۳/۷/۱۴/۳۰ روز، اشتباه هر روز تا محکم ---- */
const REVIEW_INTERVALS=[1,3,7,14,30];
const normKey=x=>String(x||'').trim().toLowerCase().replace(/\s+/g,' ');
function splitMistakes(text){return String(text||'').split(/[,،;؛\n·]+/).map(x=>x.trim()).filter(x=>x.length>=2).slice(0,20);}
function reviewItemsFromDay(date,d){const out=[];
 if(d&&d.sabaq&&d.sabaq.done&&(String(d.sabaq.from||'').trim()||String(d.sabaq.to||'').trim()))
  out.push({item_key:'sabaq:'+normKey(d.sabaq.from)+'|'+normKey(d.sabaq.to),kind:'sabaq',
   label_from:d.sabaq.from||'',label_to:d.sabaq.to||'',text:'',source_day:date,step:0,
   due_day:addDays(date,REVIEW_INTERVALS[0]),strong:false});
 for(const m of splitMistakes(d&&d.mistakes))
  out.push({item_key:'mistake:'+normKey(m),kind:'mistake',label_from:'',label_to:'',text:m.slice(0,160),
   source_day:date,step:0,due_day:addDays(date,1),strong:false});
 return out;}
function nextReview(item,today,strong){
 if(!strong)return{step:item.step||0,due_day:addDays(today,1),strong:false};
 if(item.kind==='mistake')return{step:item.step||0,due_day:item.due_day,strong:true};
 const step=(item.step||0)+1;
 if(step>=REVIEW_INTERVALS.length)return{step,due_day:item.due_day,strong:true};
 const planned=addDays(item.source_day,REVIEW_INTERVALS[step]);
 return{step,due_day:planned>today?planned:addDays(today,1),strong:false};}
function ensureLocalReviews(){if(!Array.isArray(S.reviews))S.reviews=[];
 const have=new Set(S.reviews.map(r=>r.item_key));let added=false;
 for(const[date,d]of Object.entries(S.days||{}))
  for(const it of reviewItemsFromDay(date,d))
   if(!have.has(it.item_key)){S.reviews.push(it);have.add(it.item_key);added=true;}
 if(added)save(S);return S.reviews;}
function dueReviews(){ensureLocalReviews();
 return S.reviews.filter(r=>!r.strong&&r.due_day<=todayStr())
  .sort((a,b)=>a.due_day<b.due_day?-1:1);}
function openReviews(){ensureLocalReviews();return S.reviews.filter(r=>!r.strong);}
function reviewHtml(){const due=dueReviews(),open=openReviews();
 const next=open.length?open.map(r=>r.due_day).sort()[0]:null;
 return `<div class="hf-card"><h3>🔁 مرور امروز ${due.length?'· '+fa(due.length)+' درس':''}</h3>
 <div class="hf-muted">سبق بعد از ۱، ۳، ۷، ۱۴ و ۳۰ روز برمی‌گردد. آیهٔ اشتباه هر روز برمی‌گردد تا «محکم شد» بزنی.</div>
 ${due.length?due.slice(0,10).map(r=>`<div class="hf-note">
   <b>${r.kind==='mistake'?'✍️ اشتباه: '+esc(r.text)
     :'🌱 سبق: '+esc(r.label_from)+' تا '+esc(r.label_to)+' · مرور '+fa(REVIEW_INTERVALS[r.step||0]||30)+'روزه'}</b>
   <div class="hf-row"><button class="hf-btn" data-review-strong="${esc(r.item_key)}" style="flex:1">✓ محکم شد</button>
   <button class="hf-btn ghost" data-review-weak="${esc(r.item_key)}" style="flex:1">↻ هنوز سست</button></div></div>`).join('')
   +(due.length>10?`<div class="hf-muted">و ${fa(due.length-10)} مرور دیگر — فردا هم این‌جا هست، عجله نکن.</div>`:'')
  :`<div class="hf-muted">✅ امروز مروری نیست.${next?' مرور بعدی: '+fa(next):''}</div>`}
 </div>`;}
const CSS=`<style>
.hf-tabs{display:flex;gap:6px;margin:4px 0 12px;overflow-x:auto;padding-bottom:2px}
.hf-tabs button{flex:1;white-space:nowrap;background:#0d2d21;border:1px solid #c9a45c33;color:#cfe0d2;font:inherit;font-size:13px;padding:9px 8px;border-radius:13px;cursor:pointer}
.hf-tabs button.on{background:#c9a45c;color:#07201a;font-weight:800}
.hf-card{background:linear-gradient(160deg,#0e3527,#08231a);border:1px solid #c9a45c2e;border-radius:18px;padding:14px;margin:10px 0;box-shadow:0 10px 28px #0007}
.hf-card h3{margin:0 0 4px;font-size:16px;color:#f6e7bd}
.hf-muted{color:#a9bfa9;font-size:13px;line-height:1.8}
.hf-row{display:flex;gap:8px;align-items:center;margin:8px 0}
.hf-row input{flex:1;min-width:0;background:#071f16;border:1px solid #ffffff22;color:#fff;font:inherit;font-size:14px;padding:10px 12px;border-radius:12px;outline:none}
.hf-row input:focus{border-color:#c9a45c}
.hf-tick{flex:0 0 44px;height:44px;border-radius:13px;border:1px solid #c9a45c55;background:#0d2d21;color:#a9bfa9;font-size:19px;cursor:pointer}
.hf-tick.on{background:#c9a45c;color:#07201a;font-weight:900}
.hf-stats{display:flex;gap:8px}.hf-stat{flex:1;text-align:center;background:#071f16;border:1px solid #c9a45c26;border-radius:14px;padding:10px 4px}
.hf-stat b{display:block;font-size:19px;color:#f6e7bd}.hf-stat span{font-size:11.5px;color:#a9bfa9}
.hf-bar{height:9px;background:#071f16;border-radius:99px;overflow:hidden;margin:8px 0}
.hf-bar i{display:block;height:100%;background:linear-gradient(90deg,#2e7d4f,#c9a45c);border-radius:99px;transition:width .4s}
.hf-week{display:flex;gap:6px;align-items:flex-end;height:74px;margin-top:8px}
.hf-week div{flex:1;text-align:center;font-size:11px;color:#a9bfa9}
.hf-week i{display:block;margin:0 auto 4px;width:70%;background:linear-gradient(180deg,#c9a45c,#2e7d4f);border-radius:6px 6px 2px 2px;min-height:4px}
.hf-juz{display:grid;grid-template-columns:repeat(5,1fr);gap:7px;margin:10px 0}
.hf-juz button{background:#0d2d21;border:1px solid #c9a45c33;color:#eef3e6;font:inherit;font-size:12.5px;padding:9px 2px;border-radius:12px;cursor:pointer}
.hf-juz button.full{background:#c9a45c;color:#07201a;font-weight:800}
.hf-juz button.open{border-color:#c9a45c;box-shadow:0 0 0 1px #c9a45c inset}
.hf-pages{display:grid;grid-template-columns:repeat(10,1fr);gap:5px;margin:8px 0}
.hf-pages button{aspect-ratio:1;border-radius:8px;border:1px solid #ffffff1f;background:#071f16;color:#7d927f;font:inherit;font-size:10px;cursor:pointer;padding:0}
.hf-pages button.on{background:#2e7d4f;color:#fff;border-color:#c9a45c;font-weight:800}
.hf-guide p{font-size:14.5px;line-height:1.95;margin:7px 0}
.hf-guide li{font-size:14.5px;line-height:1.9;margin:4px 0}
.hf-guide ul{padding-right:20px;margin:6px 0}
.hf-check{display:flex;gap:9px;align-items:flex-start;background:#071f16;border:1px solid #c9a45c26;border-radius:13px;padding:10px 12px;margin:7px 0;font-size:14px;line-height:1.8;cursor:pointer}
.hf-check input{width:20px;height:20px;accent-color:#c9a45c;flex:0 0 20px;margin-top:2px}
.hf-btn{background:linear-gradient(145deg,#e3c47c,#b98f3e);border:0;color:#07201a;font:inherit;font-size:14px;font-weight:800;padding:10px 16px;border-radius:13px;cursor:pointer}
.hf-btn.ghost{background:#0d2d21;color:#cfe0d2;border:1px solid #c9a45c44}
.hf-btn.big{width:100%;padding:13px;font-size:15.5px;margin-top:8px}
.hf-btn:disabled{opacity:.55}
.hf-code{direction:ltr;text-align:center;font-size:24px;font-weight:900;letter-spacing:2px;color:#f6e7bd;background:#071f16;border:1px dashed #c9a45c77;border-radius:14px;padding:13px;margin:10px 0}
.hf-note{background:#071f16;border:1px solid #c9a45c2e;border-radius:12px;padding:9px 12px;margin:7px 0;font-size:14px;line-height:1.8}
.hf-sync{font-size:12.5px;color:#9fc3a8;text-align:center;margin:2px 0 8px}
.hf-role{display:flex;align-items:center;gap:14px;width:100%;text-align:right;background:linear-gradient(160deg,#0e3527,#08231a);border:1px solid #c9a45c44;border-radius:20px;padding:18px 16px;margin:10px 0;color:#eef3e6;font:inherit;cursor:pointer;box-shadow:0 12px 30px #0007}
.hf-role:active{transform:scale(.99)}
.hf-role .ic{flex:0 0 58px;height:58px;border-radius:17px;background:#071f16;border:1px solid #c9a45c55;display:flex;align-items:center;justify-content:center;font-size:29px}
.hf-role b{display:block;font-size:18.5px;color:#f6e7bd}
.hf-role span{display:block;font-size:13px;color:#a9bfa9;line-height:1.8;margin-top:2px}
.hf-role .chev{margin-inline-start:auto;color:#c9a45c;font-size:22px}
.hf-big{width:100%;display:flex;align-items:center;gap:12px;text-align:right;background:#071f16;border:1.5px solid #ffffff22;border-radius:17px;padding:15px;margin:9px 0;color:#eef3e6;font:inherit;cursor:pointer}
.hf-big.on{border-color:#c9a45c;background:linear-gradient(160deg,#14402f,#0a2a1f)}
.hf-big .box{flex:0 0 46px;height:46px;border-radius:14px;border:1.5px solid #c9a45c66;display:flex;align-items:center;justify-content:center;font-size:23px;color:#a9bfa9}
.hf-big.on .box{background:#c9a45c;color:#07201a;font-weight:900}
.hf-big b{display:block;font-size:16.5px}.hf-big span{font-size:12.5px;color:#a9bfa9;line-height:1.7}
.hf-dots{display:flex;gap:7px;justify-content:center;margin:10px 0;direction:ltr}
.hf-dots i{width:15px;height:15px;border-radius:50%;background:#ffffff1c;border:1px solid #c9a45c33}
.hf-dots i.on{background:#c9a45c;box-shadow:0 0 10px #c9a45c66}
.hf-dots i.part{background:#2e7d4f}
.hf-hero{text-align:center;padding:8px 4px 2px}
.hf-hero .big{font-size:44px;line-height:1.2}
.hf-hero h2{margin:4px 0;font-size:20px;color:#f6e7bd}
.hf-codein{width:100%;box-sizing:border-box;background:#071f16;border:1.5px solid #c9a45c66;color:#fff;font:inherit;font-size:21px;font-weight:800;letter-spacing:2px;text-align:center;padding:15px;border-radius:16px;outline:none;direction:ltr}
.hf-chips{display:flex;gap:8px;margin:10px 0}
.hf-chips button{flex:1;background:#0d2d21;border:1px solid #c9a45c44;color:#cfe0d2;font:inherit;font-size:15px;padding:11px;border-radius:13px;cursor:pointer}
.hf-chips button.on{background:#c9a45c;color:#07201a;font-weight:800}
.hf-back{background:none;border:0;color:#c9a45c;font:inherit;font-size:14px;font-weight:800;cursor:pointer;padding:6px 2px}
</style>`;

/* ---- v60 account sync / family / class ---- */
let ME=null,CHILDREN=null,CLASSD=null,DETAIL={},syncMsg='',loadingMe=false,saveT=null,pageT=null;
function token(){try{return localStorage.getItem('tq-token')||((document.cookie.match(/(?:^|; )tq-token=([^;]*)/)||[])[1]?decodeURIComponent(document.cookie.match(/(?:^|; )tq-token=([^;]*)/)[1]):'');}catch(e){return '';}}
async function api(action,body){
  const r=await fetch('api/group',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token()},
    body:JSON.stringify({action,...(body||{})})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(j.error||'server'),{code:j.error,status:r.status});
  return j;}
function dayPayload(date){const d=S.days[date]||day(date);return{day:date,
  sabaq_from:d.sabaq.from,sabaq_to:d.sabaq.to,sabaq_done:d.sabaq.done,
  sabqi_from:d.sabqi.from,sabqi_to:d.sabqi.to,sabqi_done:d.sabqi.done,
  manzil_from:d.manzil.from,manzil_to:d.manzil.to,manzil_done:d.manzil.done,
  mistakes:d.mistakes,teacher:d.teacher};}
function syncDay(){if(!token())return;syncMsg='⏳ در حال ذخیره…';
  clearTimeout(saveT);saveT=setTimeout(async()=>{
    try{await api('hifz_save_day',dayPayload(todayStr()));syncMsg='☁️ در حساب شما ذخیره شد ✓';}
    catch(e){syncMsg='📴 ذخیره نشد — در تلفون هست، انترنت که آمد دوباره کوشش می‌شود';}
    const el=document.getElementById('hfSync');if(el)el.textContent=syncMsg;},700);}
function syncPages(){if(!token())return;
  clearTimeout(pageT);pageT=setTimeout(async()=>{
    try{await api('hifz_save_pages',{pages:S.pages.map(x=>x?'1':'0').join('')});syncMsg='☁️ نقشه در حساب ذخیره شد ✓';}
    catch(e){syncMsg='📴 نقشه در تلفون ذخیره است';}
    const el=document.getElementById('hfSync');if(el)el.textContent=syncMsg;},700);}
async function loadMe(el){
  if(!token()||loadingMe)return;loadingMe=true;
  try{
    ME=await api('hifz_me');
    const uid=ME.summary&&ME.summary.user?ME.summary.user.id:'me';
    try{localStorage.setItem('tq-uid',String(uid));}catch(e){}
    const myKey='tq-hifz-v2-u'+uid;
    if(curKey!==myKey){ // switch notebook to THIS account only
      const mine=load(myKey);
      const guest=(curKey==='tq-hifz-v2')?S:{days:{},pages:[],name:'',reviews:[]};
      S=mine;curKey=myKey;
      const impKey='tq-hifz-imported-'+uid;
      if(!localStorage.getItem(impKey)){
        const localDays=Object.keys(guest.days).length,localPages=(guest.pages||[]).filter(Boolean).length;
        if(localDays||localPages){
          await api('hifz_import',{days:guest.days,pages:guest.pages.map(x=>x?'1':'0').join('')});
          ME=await api('hifz_me');}
        localStorage.setItem(impKey,'1');
        try{localStorage.removeItem('tq-hifz-v2');}catch(e){} // guest notebook consumed, never for next account
      }
    }
    // server -> local merge (done flags union, text server fills blanks)
    (ME.days||[]).forEach(r=>{const d=day(r.day);
      const map=[['sabaq','sabaq'],['sabqi','sabqi'],['manzil','manzil']];
      map.forEach(([k])=>{d[k].done=d[k].done||!!r[k+'_done'];
        if(!d[k].from)d[k].from=r[k+'_from']||'';if(!d[k].to)d[k].to=r[k+'_to']||'';});
      if(!d.mistakes)d.mistakes=r.mistakes||'';if(!d.teacher)d.teacher=r.teacher||'';});
    if(ME.pages){ME.pages.split('').forEach((c,i)=>{if(c==='1')S.pages[i]=true;});}
    ensureLocalReviews();
    (ME.reviews||[]).forEach(r=>{const i=S.reviews.findIndex(x=>x.item_key===r.item_key);
      if(i<0)S.reviews.push(r);
      else if(String(S.reviews[i].updated_at||'')<=String(r.updated_at||''))S.reviews[i]={...S.reviews[i],...r};});
    save(S);syncMsg='☁️ گزارش شما در حساب‌تان ذخیره می‌شود — فقط شما، والدین و مدیر می‌بینند 🔒';
  }catch(e){syncMsg='📴 انترنت ضعیف است — دفتر تلفون کار می‌کند';}
  loadingMe=false;render(el);}
function weekBars(week){
  const names=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
  return `<div class="hf-week">${(week||[]).map(w=>`<div><i style="height:${8+w.done*18}px;${w.reported?'':'opacity:.25'}"></i>${names[new Date(w.day+'T12:00:00').getDay()].slice(0,3)}<br>${fa(w.done)}/۳</div>`).join('')}</div>`;}
function childCard(c,mode){
  const u=c.user||{};const det=DETAIL[u.id];
  return `<div class="hf-card"><h3>${c.reported_today?'✅':'⏳'} ${esc(u.name||'شاگرد')} <span class="hf-muted">@${esc(u.username||'')}</span></h3>
  <div class="hf-stats">
    <div class="hf-stat"><b>${fa(c.today_done)}/۳</b><span>کار امروز</span></div>
    <div class="hf-stat"><b>${fa(c.streak)} 🔥</b><span>روز پی‌درپی</span></div>
    <div class="hf-stat"><b>${fa(c.pct)}٪</b><span>${fa(c.pages_done)} صفحه · ${fa(c.juz)} جزء</span></div>
  </div><div class="hf-bar"><i style="width:${c.pct}%"></i></div>
  ${weekBars(c.week)}
  <div class="hf-muted">${c.reported_today?'امروز گزارش داده است ✓':'امروز هنوز گزارش نداده است'}${c.last_day?' · آخرین گزارش: '+esc(c.last_day):''}${c.class_name?' · صنف: '+esc(c.class_name):''}${c.parents!=null?' · والدین وصل: '+fa(c.parents):''}</div>
  ${c.today?`<div class="hf-muted">🌱 سبق: ${esc(c.today.sabaq_from)} تا ${esc(c.today.sabaq_to)} ${c.today.sabaq_done?'✓':''}<br>
  🔁 سبقی: ${esc(c.today.sabqi_from)} تا ${esc(c.today.sabqi_to)} ${c.today.sabqi_done?'✓':''}<br>
  🏠 منزل: ${esc(c.today.manzil_from)} تا ${esc(c.today.manzil_to)} ${c.today.manzil_done?'✓':''}
  ${c.today.mistakes?'<br>✍️ اشتباه‌ها: '+esc(c.today.mistakes):''}${c.today.teacher?'<br>🖊️ استاد: '+esc(c.today.teacher):''}</div>`:''}
  <div class="hf-muted">🔁 مرور امروز: ${c.review_due?fa(c.review_due)+' درس مانده':'تمام ✓'}${c.review_open?' · '+fa(c.review_open)+' مرور باز':''}</div>
  <div class="hf-row"><button class="hf-btn" data-detail="${u.id}">${det?'بستن':'📋 گزارش روزها'}</button>
  ${mode==='parent'?`<button class="hf-btn" data-ack="${u.id}" ${c.acked_today?'disabled':''}>${c.acked_today?'✓ دیده شد':'👀 دیدم، آفرین'}</button>
  <button class="hf-btn ghost" data-unlink="${u.id}">قطع وصل</button>`:''}</div>
  ${det?`<div class="hf-muted">${(det.days||[]).slice(0,14).map(d=>`📅 ${esc(d.day)} — ${fa(['sabaq_done','sabqi_done','manzil_done'].filter(k=>d[k]).length)}/۳ · سبق ${esc(d.sabaq_from)} تا ${esc(d.sabaq_to)}${d.mistakes?' · اشتباه: '+esc(d.mistakes):''}`).join('<br>')||'هنوز گزارشی نیست'}</div>
  ${(det.notes||[]).map(n=>`<div class="hf-note">${n.author_role==='teacher'?'🕌':'💌'} <b>${esc(n.author_name)}</b>: ${esc(n.body)}</div>`).join('')}`:''}
  <div class="hf-row"><input data-note="${u.id}" placeholder="${mode==='parent'?'💌 پیام تشویقی برای فرزندتان…':'🕌 یادداشت استاد برای شاگرد و والدین…'}">
  <button class="hf-btn" data-sendnote="${u.id}">فرستادن</button></div></div>`;}
function familyHtml(){
  if(!token())return `<div class="hf-card"><h3>👨‍👩‍👧 خانواده و والدین</h3>
  <p class="hf-guide">برای این‌که والدین گزارش حفظ فرزندشان را ببینند، <b>حساب لازم است</b> — شاگرد و والدین هر کدام حساب خودشان را می‌سازند و با یک کد خصوصی وصل می‌شوند. هیچ شاگردی گزارش شاگرد دیگر را نمی‌بیند 🔒</p>
  <button class="hf-btn big" data-gochat="1">💬 ساختن حساب در Chat</button></div>`;
  const parents=(ME&&ME.parents)||[];
  return `<div class="hf-card"><h3>🔑 کد خصوصی خانواده</h3>
  <div class="hf-muted">شاگرد این کد را فقط به پدر و مادرش می‌دهد. والدین با این کد وصل می‌شوند و گزارش او را می‌بینند. کد تازه بسازید، کد قبلی باطل می‌شود.</div>
  <div id="hfCode" class="hf-code">${ME&&ME.has_code?'کد ساخته شده است ✓ — برای دیدن دوباره، کد تازه بسازید':'هنوز کدی نیست'}</div>
  <div class="hf-row"><button class="hf-btn" data-newcode="1">🔑 ساختن کد تازه</button>
  <button class="hf-btn ghost" data-copycode="1">📋 کاپی کد</button></div>
  ${parents.length?`<h3 style="margin-top:12px">👨‍👩‍👧 والدین وصل‌شده</h3>`+parents.map(p=>
    `<div class="hf-row"><span style="flex:1">✅ ${esc(p.name)} <span class="hf-muted">@${esc(p.username||'')} ${esc(p.relation||'')}</span></span>
     <button class="hf-btn ghost" data-removeparent="${p.id}">قطع</button></div>`).join('')
    :'<div class="hf-muted">هنوز والدینی وصل نشده است.</div>'}</div>
  <div class="hf-card"><h3>👨‍👩‍👧 من والدین هستم — وصل شدن به فرزندم</h3>
  <div class="hf-muted">کد خصوصی را از فرزندتان بگیرید و این‌جا بنویسید. چند فرزند دارید؟ برای هر کدام جدا وصل شوید.</div>
  <div class="hf-row"><input id="hfLinkCode" placeholder="کد خانواده، مثال HF-ABC123" dir="ltr" style="text-align:left">
  <input id="hfRelation" placeholder="نسبت: پدر / مادر"></div>
  <button class="hf-btn big" data-link="1">🔗 وصل شدن</button>
  <div id="hfLinkMsg" class="hf-muted"></div></div>
  <div id="hfChildren">${CHILDREN===null?'<div class="hf-card"><div class="hf-muted">⏳ گزارش فرزندان بار می‌شود…</div></div>'
    :CHILDREN.length?CHILDREN.map(c=>childCard(c,'parent')).join('')
    :'<div class="hf-card"><div class="hf-muted">هنوز فرزندی وصل نیست. با کد خصوصی وصل شوید تا گزارش روزانه، هفته، اشتباه‌ها و پیشرفت او را همین‌جا ببینید.</div></div>'}</div>
  ${parentsHtml()}`;}
function classHtml(){
  if(!CLASSD)return `<div class="hf-card"><div class="hf-muted">⏳ گزارش صنف بار می‌شود…</div></div>`;
  return `<div class="hf-card"><h3>🕌 گزارش صنف — مدیر مدرسه</h3>
  <div class="hf-stats">
    <div class="hf-stat"><b>${fa(CLASSD.total)}</b><span>شاگرد</span></div>
    <div class="hf-stat"><b>${fa(CLASSD.reported)} ✅</b><span>امروز گزارش داده</span></div>
    <div class="hf-stat"><b>${fa(CLASSD.total-CLASSD.reported)} ⏳</b><span>امروز مانده</span></div>
  </div><div class="hf-muted">🔁 مرور ماندهٔ همه: ${fa(CLASSD.students.reduce((a,c)=>a+(c.review_due||0),0))} درس · شاگرد خودش گزارش روزانه را می‌نویسد؛ استاد لازم نیست برای همه بنویسد. مانده‌ها اول نشان داده می‌شوند.</div></div>
  ${CLASSD.students.map(c=>childCard(c,'manager')).join('')||'<div class="hf-card"><div class="hf-muted">هنوز شاگردی گزارش نداده است.</div></div>'}`;}
async function loadFamily(el){
  if(!token())return;
  try{const j=await api('hifz_children');CHILDREN=j.children;}catch(e){CHILDREN=[];}
  if(tab==='family'||tab==='easy-parent')render(el);}
async function loadClass(el){
  try{CLASSD=await api('hifz_class');}catch(e){CLASSD={students:[],total:0,reported:0};}
  if(tab==='class')render(el);}
function block(key,icon,title,hint){
  const d=day()[key];
  return `<div class="hf-card"><h3>${icon} ${title}</h3><div class="hf-muted">${hint}</div>
  <div class="hf-row"><input data-hf="${key}.from" placeholder="از: سوره و آیه، مثال بقره ۱" value="${esc(d.from)}">
  <input data-hf="${key}.to" placeholder="تا: مثال بقره ۵" value="${esc(d.to)}">
  <button class="hf-tick ${d.done?'on':''}" data-tick="${key}" aria-label="تمام شد">${d.done?'✓':'○'}</button></div></div>`;}
function todayHtml(){
  const d=day(),p=plan(),wk=[];
  for(let i=6;i>=0;i--){const dt=addDays(todayStr(),-i);
    wk.push({dt,n:doneCount(S.days[dt])});}
  const dayNames=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
  return `
  <div class="hf-card"><div class="hf-stats">
    <div class="hf-stat"><b>${fa(streak())} 🔥</b><span>روز پی‌درپی</span></div>
    <div class="hf-stat"><b>${fa(doneCount(d))}/۳</b><span>کار امروز</span></div>
    <div class="hf-stat"><b>${fa(pct())}٪</b><span>از کل قرآن</span></div>
  </div>
  <div class="hf-bar"><i style="width:${pct()}%"></i></div>
  <div class="hf-muted">${fa(pagesDone())} از ${fa(TOTAL)} صفحه حفظ شده · تقریباً ${fa(p.juzDone)} جزء</div>
  <div class="hf-week">${wk.map(w=>`<div><i style="height:${8+w.n*18}px"></i>${dayNames[new Date(w.dt+'T12:00:00').getDay()].slice(0,3)}<br>${fa(w.n)}/۳</div>`).join('')}</div>
  <div class="hf-muted">نمودار هفته: هر ستون = کارهای تمام‌شدهٔ آن روز (سبق، سبقی، منزل)</div></div>
  ${reviewHtml()}
  ${block('sabaq','🌱','سبق جدید','درس تازهٔ امروز را با استاد بخوان، بعد حفظ کن.')}
  ${block('sabqi','🔁','سبقی — درس‌های ۷ روز گذشته','درس‌های تازهٔ هفتهٔ گذشته را هر روز تکرار کن تا محکم شود.'+
    (p.sabqi.length?'<br>پیشنهاد امروز: '+p.sabqi.map(s=>esc(s.from)+' تا '+esc(s.to)).join(' · '):''))}
  ${block('manzil','🏠','منزل — حفظ قدیمی','حفظ قدیمی را به نوبت بچرخان تا فراموش نشود.'+
    (p.manzilJuz?'<br>پیشنهاد امروز: جزء '+fa(p.manzilJuz):'<br>وقتی چند جزء حفظ شد، نوبت منزل اینجا نشان داده می‌شود.'))}
  <div class="hf-card"><h3>✍️ اشتباه‌های امروز</h3>
  <div class="hf-row"><input data-hf="mistakes" placeholder="کجا اشتباه شد؟ مثال: بقره ۳، کلمهٔ …" value="${esc(d.mistakes)}"></div>
  <h3 style="margin-top:12px">🖊️ امضای استاد</h3>
  <div class="hf-row"><input data-hf="teacher" placeholder="نام استاد / نشان تأیید" value="${esc(d.teacher)}"></div>
  <div class="hf-muted">گزارش روزانه را خودت بنویس؛ والدین و مدیر مدرسه آن را می‌بینند، شاگردان دیگر نمی‌بینند 🔒</div></div>`;}
function mapHtml(){
  let juz='';
  for(let j=0;j<30;j++){const start=j*20,end=Math.min(TOTAL,start+20);
    let n=0;for(let i=start;i<end;i++)if(S.pages[i])n++;
    juz+=`<button data-juz="${j}" class="${n===end-start?'full':''} ${juzOpen===j?'open':''}">جزء ${fa(j+1)}<br>${fa(n)}/${fa(end-start)}</button>`;}
  const start=juzOpen*20,end=Math.min(TOTAL,start+20);let pages='';
  for(let i=start;i<end;i++)pages+=`<button data-page="${i}" class="${S.pages[i]?'on':''}">${fa(i+1)}</button>`;
  return `<div class="hf-card"><h3>🗺️ نقشهٔ حفظ — ${fa(TOTAL)} صفحه، ۳۰ جزء</h3>
  <div class="hf-bar"><i style="width:${pct()}%"></i></div>
  <div class="hf-muted">${fa(pagesDone())} صفحه حفظ شده · ${fa(pct())}٪ از کل قرآن. جزء را بزن، بعد صفحه‌های حفظ‌شده را نشان کن.</div>
  <div class="hf-juz">${juz}</div>
  <h3>صفحه‌های جزء ${fa(juzOpen+1)}</h3><div class="hf-pages">${pages}</div>
  <div class="hf-muted">صفحهٔ سبز = حفظ شده. دوباره بزنی، نشان برداشته می‌شود.</div></div>`;}
const PARENT_CHECKS=['سبق جدید امروز شنیده شد','سبقی (۷ روز گذشته) شنیده شد','منزل (حفظ قدیمی) شنیده شد','اشتباه‌ها با مهربانی اصلاح شد','خواب و غذای امروز خوب بود','تلفون و بازی محدود بود','یک آفرین و دعا برای طفل'];
function parentsHtml(){
  const key='parents-'+(localStorage.getItem('tq-uid')||'guest')+'-'+todayStr();let checks=[];
  try{checks=JSON.parse(localStorage.getItem('tq-hifz-'+key)||'[]');}catch(e){}
  return `<div class="hf-card hf-guide"><h3>👨‍👩‍👧 راهنمای والدین</h3>
  <p>حفظ قرآن کار یک روز نیست؛ کار هر روزِ کم و پیوسته است. نقش شما: <b>محیط آرام، وقت ثابت، گوش دادن و تشویق</b>.</p>
  <h3>🌅 برنامهٔ روزانهٔ ساده</h3><ul>
  <li><b>صبح زود</b> (بعد از نماز فجر) بهترین وقت حفظ است؛ ذهن تازه است.</li>
  <li>هر روز سه کار: <b>سبق جدید</b> کم اما محکم، <b>سبقی</b> درس‌های ۷ روز گذشته، <b>منزل</b> حفظ قدیمی به نوبت.</li>
  <li>وقت ثابت و جای ثابت؛ هر روز همان ساعت، حتی در رخصتی — کم ولی قطع نشود.</li></ul>
  <h3>👂 گوش دادن به طفل</h3><ul>
  <li>کتاب را پیش خود بگیرید و بگذارید طفل از حفظ بخواند؛ شما با چشم دنبال کنید.</li>
  <li>اشتباه شد؟ اول بگذارید خودش کوشش کند، بعد با مهربانی یک کلمه را یادآوری کنید — سرزنش و عجله، حفظ را سست می‌کند.</li>
  <li>اشتباه‌های تکرارشونده را در بخش «اشتباه‌های امروز» بنویسید تا استاد ببیند.</li></ul>
  <h3>😴 خواب، غذا، تلفون</h3><ul>
  <li>خواب کافی (برای طفلان ۹ تا ۱۱ ساعت) حفظ را در ذهن می‌نشاند؛ شبِ کم‌خواب، درس فردا سست است.</li>
  <li>صبحانهٔ سبک و آب کافی؛ گرسنگی و تشنگی تمرکز را می‌برد.</li>
  <li>تلفون و بازی بعد از درس، با وقت معین؛ پیش از خواب صفحه‌ها بسته شود.</li></ul>
  <h3>🌟 تشویق</h3><ul>
  <li>آفرین مشخص بگویید: «امروز سبقی را بدون اشتباه خواندی» — از جایزهٔ بزرگ، آفرین روزانه قوی‌تر است.</li>
  <li>پیشرفت را در نقشهٔ ۶۰۴ صفحه با هم ببینید؛ هر صفحهٔ سبز یک جشن کوچک است.</li>
  <li>با طفلان دیگر مقایسه نکنید؛ هر طفل سرعت خودش را دارد.</li></ul>
  <h3>🕌 با استاد و مدیر مدرسه</h3><ul>
  <li>هر هفته یک بار از استاد بپرسید: سبق چقدر باشد؟ اشتباه‌ها کجاست؟</li>
  <li>مشکلی بود، از بخش «پیام به مدیر مدرسه» خصوصی پیام بفرستید.</li></ul>
  <h3>✅ چک‌لیست امروز والدین</h3>
  ${PARENT_CHECKS.map((c,i)=>`<label class="hf-check"><input type="checkbox" data-pcheck="${i}" ${checks[i]?'checked':''}><span>${c}</span></label>`).join('')}
  </div>`;}
function studentHtml(){
  return `<div class="hf-card hf-guide"><h3>🎓 راهنمای شاگرد — چطور حفظ کنم؟</h3>
  <h3>🌱 سبق جدید، قدم به قدم</h3><ul>
  <li><b>۱. گوش کن:</b> اول آیه را از استاد یا قاری درست بشنو؛ غلطِ اول، سخت اصلاح می‌شود.</li>
  <li><b>۲. معنی را بدان:</b> معنی سادهٔ آیه را بفهم؛ چیزی که فهمیده شود، دیر فراموش می‌شود.</li>
  <li><b>۳. آیه‌آیه تکرار کن:</b> هر آیه را چند بار با صدای بلند و نگاه به کتاب بخوان، بعد بدون کتاب.</li>
  <li><b>۴. وصل کن:</b> آیهٔ تازه را با آیهٔ قبلی وصل کن و از اول صفحه بخوان.</li>
  <li><b>۵. بنویس:</b> آیه را یک بار از حفظ بنویس؛ نوشتن، اشتباه‌های پنهان را نشان می‌دهد.</li>
  <li><b>۶. به استاد بشنوان:</b> سبق وقتی تمام است که استاد شنیده و تأیید کرده باشد.</li></ul>
  <h3>🔁 تکرار، راز حفظ</h3><ul>
  <li><b>سبقی:</b> درس‌های ۷ روز گذشته را هر روز بخوان؛ حفظ تازه مثل نهال است، هر روز آب می‌خواهد.</li>
  <li><b>منزل:</b> حفظ قدیمی را به نوبت بچرخان؛ هر جزء دست‌کم هفته‌ای یک بار.</li>
  <li>کمِ هر روز، از زیادِ یک روز بهتر است: «محبوب‌ترین عمل نزد خدا، پیوسته‌ترین آن است.»</li></ul>
  <h3>⚠️ اشتباه‌ها</h3><ul>
  <li>جای اشتباه را نشان کن و همان آیه را ده بار درست بخوان.</li>
  <li>آیه‌های شبیه هم (متشابهات) را جدا یادداشت کن و با هم مقایسه کن.</li>
  <li>اشتباه را پنهان نکن؛ به استاد بگو، راه اصلاح همان‌جاست.</li></ul>
  <h3>🌙 عادت‌های حافظ</h3><ul>
  <li>هر روز در نماز، از حفظ تازه‌ات بخوان.</li>
  <li>پیش از خواب، سبق فردا را یک بار نگاه کن.</li>
  <li>دعا کن: «رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي» — پروردگارا سینه‌ام را بگشا و کارم را آسان کن.</li></ul>
  </div>`;}

/* ---- v61 Easy Mode: 3 doors, wizards, dots ---- */
function weekDotsLocal(){
  let out='';
  for(let i=6;i>=0;i--){const n=doneCount(S.days[addDays(todayStr(),-i)]);
    out+=`<i class="${n===3?'on':n?'part':''}"></i>`;}
  return `<div class="hf-dots">${out}</div><div class="hf-muted" style="text-align:center">هفتهٔ شما — هر نقطه یک روز، طلایی = هر سه کار تمام</div>`;}
function weekDots(week){
  return `<div class="hf-dots">${(week||[]).map(w=>
    `<i class="${w.done===3?'on':w.done?'part':''}"></i>`).join('')}</div>
  <div class="hf-muted" style="text-align:center">هفتهٔ فرزندتان — هر نقطه یک روز</div>`;}
function easyHome(isMgr){
  const d=day();
  return `<div class="hf-hero"><div class="big">🌿</div><h2>حفظ قرآن — آسان</h2>
  <div class="hf-muted">شما کی هستید؟ یک دکمه را بزنید، تمام.</div></div>
  <button class="hf-role" data-role="student"><span class="ic">🎓</span>
    <span><b>من شاگرد هستم</b><span>امروز چی حفظ کردم؟ سه دکمه، ذخیره، تمام ${doneCount(d)?'· امروز '+fa(doneCount(d))+'/۳ ✓':''}${dueReviews().length?' · 🔁 '+fa(dueReviews().length)+' مرور امروز':''}</span></span>
    <span class="chev">‹</span></button>
  <button class="hf-role" data-role="parent"><span class="ic">👨‍👩‍👧</span>
    <span><b>من والدین هستم</b><span>کد فرزندم را می‌نویسم و پیشرفت او را می‌بینم</span></span>
    <span class="chev">‹</span></button>
  ${isMgr?`<button class="hf-role" data-role="manager"><span class="ic">🕌</span>
    <span><b>مدیر مدرسه</b><span>همهٔ شاگردان — کی گزارش داده، کی مانده</span></span>
    <span class="chev">‹</span></button>`:''}
  ${weekDotsLocal()}
  <button class="hf-btn ghost big" data-role="details">جزئیات بیشتر — نقشهٔ ۶۰۴، راهنما، گزارش روزها</button>`;}
function easyBig(key,icon,title,hint){
  const d=day()[key];
  return `<button class="hf-big ${d.done?'on':''}" data-easytick="${key}">
    <span class="box">${d.done?'✓':'○'}</span>
    <span><b>${icon} ${title}</b><span>${hint}${d.from||d.to?' · '+esc(d.from)+' تا '+esc(d.to):''}</span></span></button>`;}
function shareMsg(){
  return 'سلام! کد خصوصی خانواده برای دیدن گزارش حفظ من در برنامهٔ دارالحفاظ تفهیم القرآن: '+FAMCODE+
    '\nبرنامه را باز کنید، بخش 🌿 حفظ، دکمهٔ «من والدین هستم» را بزنید و این کد را بنویسید.'+
    '\nhttps://tafhimul-quran.vercel.app';}
function easyStudent(){
  const d=day(),n=doneCount(d);
  return `<button class="hf-back" data-role="home">› برگشت</button>
  <div class="hf-hero"><div class="big">${n===3?'🌟':'🎓'}</div>
  <h2>امروز چی حفظ کردی؟</h2>
  <div class="hf-muted">${n===3?'آفرین! هر سه کار امروز تمام شد 🎉':'هر کاری را که تمام کردی، دکمه‌اش را بزن.'} · ${fa(streak())} 🔥 روز پی‌درپی</div></div>
  ${easyBig('sabaq','🌱','سبق جدید','درس تازهٔ امروز')}
  ${easyBig('sabqi','🔁','سبقی','درس‌های ۷ روز گذشته')}
  ${easyBig('manzil','🏠','منزل','حفظ قدیمی')}
  ${weekDotsLocal()}
  ${reviewHtml()}
  <button class="hf-btn big" data-easysave="1">${easySaved?'ذخیره شد ✓':'💾 ذخیره کن'}</button>
  <div class="hf-card"><h3>👨‍👩‍👧 کد برای پدر و مادر</h3>
  ${token()?`<div class="hf-muted">این کد را فقط به والدین بده تا گزارشت را ببینند.</div>
    ${FAMCODE?`<div class="hf-code">${esc(FAMCODE)}</div>
    <div class="hf-row"><a class="hf-btn" style="flex:1;text-align:center;text-decoration:none" target="_blank" rel="noopener"
      href="https://wa.me/?text=${encodeURIComponent(shareMsg())}">💬 فرستادن با واتساپ</a>
    <button class="hf-btn ghost" data-sharecopy="1">📋 کاپی پیام</button></div>`
    :`<button class="hf-btn big" data-newcode="1">🔑 ساختن کد خانواده</button>`}`
  :`<div class="hf-muted">برای کد خانواده و دیدن والدین، اول حساب بساز — یک دقیقه.</div>
    <button class="hf-btn big" data-gochat="1">💬 ساختن حساب</button>`}
  </div>
  <button class="hf-btn ghost big" data-role="details">جزئیات بیشتر — سوره و آیه، اشتباه‌ها، نقشه</button>`;}
function easyChild(c){
  const u=c.user||{};
  return `<div class="hf-card" style="text-align:center">
  <div style="font-size:40px">${c.reported_today?'✅':'⏳'}</div>
  <h3 style="font-size:18px">${esc(u.name||'فرزند شما')}</h3>
  <div class="hf-muted">${c.reported_today
    ?'امروز گزارش داده است — '+fa(c.today_done)+'/۳ کار تمام ✓'
    :'امروز هنوز گزارش نداده است'}</div>
  ${weekDots(c.week)}
  <div class="hf-muted">${fa(c.streak)} 🔥 روز پی‌درپی · ${fa(c.pages_done)} صفحه · ${fa(c.pct)}٪ قرآن<br>🔁 مرور امروز: ${c.review_due?fa(c.review_due)+' درس مانده':'تمام ✓'}</div>
  <button class="hf-btn big" data-ack="${u.id}" ${c.acked_today?'disabled':''}>${c.acked_today?'✓ آفرین شما رسید':'💌 آفرین بگو'}</button>
  </div>`;}
function easyParent(){
  if(!token())return `<button class="hf-back" data-role="home">› برگشت</button>
  <div class="hf-hero"><div class="big">👨‍👩‍👧</div><h2>پیشرفت فرزندتان</h2>
  <div class="hf-muted">اول حساب خودتان را بسازید — یک دقیقه. بعد کد فرزندتان را می‌نویسید.</div></div>
  <button class="hf-btn big" data-gochat="1">💬 ساختن حساب</button>
  <button class="hf-btn ghost big" data-role="details">جزئیات بیشتر — راهنمای والدین</button>`;
  const kids=CHILDREN;
  return `<button class="hf-back" data-role="home">› برگشت</button>
  <div class="hf-hero"><div class="big">👨‍👩‍👧</div><h2>پیشرفت فرزندتان</h2>
  <div class="hf-muted">${kids&&kids.length?'امروز چی شد؟ همین‌جا ببینید.':'کد خصوصی را از فرزندتان بگیرید و این‌جا بنویسید.'}</div></div>
  ${kids===null?'<div class="hf-card"><div class="hf-muted">⏳ بار می‌شود…</div></div>'
    :kids.map(easyChild).join('')}
  <div class="hf-card"><h3>🔑 ${kids&&kids.length?'فرزند دیگر هم دارید؟':'کد خانواده'}</h3>
  <input id="hfLinkCode" class="hf-codein" placeholder="HF-XXXXXX" autocomplete="off" autocapitalize="characters">
  <div class="hf-chips"><button data-rel="پدر" class="on">پدر</button><button data-rel="مادر">مادر</button></div>
  <input id="hfRelation" type="hidden" value="پدر">
  <div class="hf-row"><button class="hf-btn ghost" data-paste="1" style="flex:1">📋 چسپاندن کد</button>
  <button class="hf-btn" data-link="1" style="flex:2">🔗 وصل شدن</button></div>
  <div id="hfLinkMsg" class="hf-muted"></div></div>
  <button class="hf-btn ghost big" data-role="details">جزئیات بیشتر — گزارش روزها و راهنما</button>`;}

function render(el){
  S=load();
  if(token()&&!ME&&!loadingMe)loadMe(el);
  const isMgr=ME&&(ME.role==='manager'||ME.role==='admin');
  const tabs=[['today','🌱 امروز حفظ'],['map','🗺️ نقشهٔ ۶۰۴'],['family','👨‍👩‍👧 خانواده'],
    ...(isMgr?[['class','🕌 صنف']]:[]),['parents','📖 راهنمای والدین'],['student','🎓 شاگرد']];
  if(tab==='class'&&!isMgr)tab='today';
  const easyTabs=['easy','easy-student','easy-parent'];
  el.innerHTML=CSS+(easyTabs.includes(tab)?'':`<div class="hf-tabs">${tabs.map(t=>
    `<button data-tab="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('')}</div>`)
    +(tab==='easy'?easyHome(isMgr):tab==='easy-student'?easyStudent()
      :tab==='easy-parent'?easyParent()
      :tab==='today'?todayHtml():tab==='map'?mapHtml():tab==='family'?familyHtml()
      :tab==='class'?classHtml():tab==='parents'?parentsHtml():studentHtml());
  el.querySelectorAll('[data-role]').forEach(b=>b.onclick=()=>{
    const r=b.dataset.role;easySaved=false;
    if(r==='home')tab='easy';
    else if(r==='student')tab='easy-student';
    else if(r==='parent'){tab='easy-parent';if(CHILDREN===null)loadFamily(el);}
    else if(r==='manager'){tab='class';if(!CLASSD)loadClass(el);}
    else if(r==='details')tab='today';
    render(el);});
  el.querySelectorAll('[data-easytick]').forEach(b=>b.onclick=()=>{
    const d=day()[b.dataset.easytick];d.done=!d.done;easySaved=false;
    save(S);syncDay();render(el);
    if(d.done&&window.tqToast)tqToast('آفرین! تمام شد ✓','🌿');});

  el.querySelectorAll('[data-review-strong],[data-review-weak]').forEach(b=>b.onclick=async()=>{
    const strong=b.hasAttribute('data-review-strong');
    const key=strong?b.dataset.reviewStrong:b.dataset.reviewWeak;
    ensureLocalReviews();const it=S.reviews.find(r=>r.item_key===key);if(!it)return;
    Object.assign(it,nextReview(it,todayStr(),strong),
      {last_tick_day:todayStr(),updated_at:new Date().toISOString()});
    save(S);render(el);
    if(window.tqToast)tqToast(strong?'محکم شد ✓ آفرین':'فردا دوباره برمی‌گردد ↻','🔁');
    if(token()){try{const j=await api('hifz_review_tick',{item_key:key,strong});
      const i=S.reviews.findIndex(r=>r.item_key===key);
      if(i>=0&&j.item)S.reviews[i]={...S.reviews[i],...j.item};save(S);}
     catch(e){/* local tick kept, server merges next load */}}});
  const es=el.querySelector('[data-easysave]');
  if(es)es.onclick=()=>{save(S);syncDay();easySaved=true;render(el);
    if(window.tqToast)tqToast(token()?'گزارش امروز ذخیره شد — والدین می‌بینند ✓'
      :'در تلفون ذخیره شد ✓ حساب بسازی، والدین هم می‌بینند','💾');};
  el.querySelectorAll('[data-rel]').forEach(b=>b.onclick=()=>{
    el.querySelectorAll('[data-rel]').forEach(x=>x.classList.toggle('on',x===b));
    const h=document.getElementById('hfRelation');if(h)h.value=b.dataset.rel;});
  const pa=el.querySelector('[data-paste]');
  if(pa)pa.onclick=async()=>{try{const t=await navigator.clipboard.readText();
    const inp=document.getElementById('hfLinkCode');
    const m=String(t).toUpperCase().match(/HF-[A-Z0-9]{6}/);
    if(inp)inp.value=m?m[0]:String(t).trim();
    if(window.tqToast)tqToast('کد چسپانده شد ✓','📋');
  }catch(e){if(window.tqToast)tqToast('کد را با دست بنویسید','🔑');}};
  const sc2=el.querySelector('[data-sharecopy]');
  if(sc2)sc2.onclick=async()=>{try{await navigator.clipboard.writeText(shareMsg());
    if(window.tqToast)tqToast('پیام کاپی شد ✓','📋');}catch(e){}};
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;
    if(tab==='family'&&CHILDREN===null)loadFamily(el);
    if(tab==='class'&&!CLASSD)loadClass(el);
    render(el);});
  el.querySelectorAll('[data-hf]').forEach(inp=>inp.oninput=()=>{
    const[k,f]=inp.dataset.hf.split('.');const d=day();
    if(f)d[k][f]=inp.value;else d[k]=inp.value;save(S);syncDay();});
  el.querySelectorAll('[data-tick]').forEach(b=>b.onclick=()=>{
    const d=day()[b.dataset.tick];d.done=!d.done;save(S);syncDay();render(el);
    if(d.done&&window.tqToast)tqToast('آفرین! تمام شد ✓','🌿');});
  el.querySelectorAll('[data-juz]').forEach(b=>b.onclick=()=>{juzOpen=+b.dataset.juz;render(el);});
  el.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.page;S.pages[i]=!S.pages[i];save(S);syncPages();render(el);});
  el.querySelectorAll('[data-pcheck]').forEach(c=>c.onchange=()=>{
    const key='tq-hifz-parents-'+(localStorage.getItem('tq-uid')||'guest')+'-'+todayStr();let a=[];
    try{a=JSON.parse(localStorage.getItem(key)||'[]');}catch(e){}
    a[+c.dataset.pcheck]=c.checked;localStorage.setItem(key,JSON.stringify(a));});
  const go=el.querySelector('[data-gochat]');
  if(go)go.onclick=()=>{if(window.setF)setF('chat');};
  const nc=el.querySelector('[data-newcode]');
  if(nc)nc.onclick=async()=>{nc.disabled=true;nc.textContent='⏳…';
    try{const j=await api('hifz_code_new');
      const box=document.getElementById('hfCode');if(box)box.textContent=j.code;
      el.dataset.code=j.code;FAMCODE=j.code;if(ME)ME.has_code=true;if(tab==='easy-student')render(el);
      if(window.tqToast)tqToast('کد خصوصی ساخته شد — فقط به والدین بدهید','🔑');
    }catch(e){if(window.tqToast)tqToast('کد ساخته نشد — انترنت را بررسی کنید','⚠️');}
    nc.disabled=false;nc.textContent='🔑 ساختن کد تازه';};
  const cc=el.querySelector('[data-copycode]');
  if(cc)cc.onclick=async()=>{const code=el.dataset.code||'';
    if(!code){if(window.tqToast)tqToast('اول کد تازه بسازید','🔑');return;}
    try{await navigator.clipboard.writeText(code);
      if(window.tqToast)tqToast('کد کاپی شد ✓','📋');}catch(e){}};
  const lk=el.querySelector('[data-link]');
  if(lk)lk.onclick=async()=>{lk.disabled=true;lk.textContent='⏳ در حال وصل شدن…';
    const msg=document.getElementById('hfLinkMsg');
    try{const j=await api('hifz_link',{code:document.getElementById('hfLinkCode').value,
      relation:document.getElementById('hfRelation').value});
      CHILDREN=null;await loadFamily(el);
      if(window.tqToast)tqToast('وصل شدید ✓ گزارش فرزندتان این‌جاست','👨‍👩‍👧');
    }catch(e){if(msg)msg.textContent=e.code==='bad-family-code'
      ?'⚠️ کد درست نیست — از فرزندتان کد تازه بگیرید':'⚠️ وصل نشد — انترنت را بررسی کنید';
      lk.disabled=false;lk.textContent='🔗 وصل شدن';}};
  el.querySelectorAll('[data-removeparent]').forEach(b=>b.onclick=async()=>{
    try{await api('hifz_remove_parent',{parent_id:+b.dataset.removeparent});
      ME=await api('hifz_me');render(el);}catch(e){}});
  el.querySelectorAll('[data-unlink]').forEach(b=>b.onclick=async()=>{
    try{await api('hifz_unlink',{student_id:+b.dataset.unlink});
      CHILDREN=null;await loadFamily(el);}catch(e){}});
  el.querySelectorAll('[data-ack]').forEach(b=>b.onclick=async()=>{
    try{await api('hifz_ack',{student_id:+b.dataset.ack});
      CHILDREN=null;await loadFamily(el);
      if(window.tqToast)tqToast('آفرین شما رسید ✓','💌');}catch(e){}});
  el.querySelectorAll('[data-detail]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.detail;
    if(DETAIL[id]){delete DETAIL[id];render(el);return;}
    b.textContent='⏳…';
    try{DETAIL[id]=await api('hifz_child',{student_id:+id});}catch(e){}
    render(el);});
  el.querySelectorAll('[data-sendnote]').forEach(b=>b.onclick=async()=>{
    const id=b.dataset.sendnote;
    const inp=el.querySelector(`[data-note="${id}"]`);
    const body=inp?inp.value.trim():'';if(!body)return;
    b.disabled=true;
    try{await api('hifz_note',{student_id:+id,body});
      if(inp)inp.value='';
      if(DETAIL[id])DETAIL[id]=await api('hifz_child',{student_id:+id});
      if(window.tqToast)tqToast('پیام فرستاده شد ✓','💌');render(el);
    }catch(e){b.disabled=false;
      if(window.tqToast)tqToast('پیام فرستاده نشد','⚠️');}});
}
window.tqHifzRender=render;
globalThis.HIFZ77={REVIEW_INTERVALS,splitMistakes,reviewItemsFromDay,nextReview};globalThis.HIFZ61={TOTAL,todayStr,addDays,doneCount};globalThis.HIFZ60={TOTAL,todayStr,addDays,doneCount};globalThis.HIFZ59=globalThis.HIFZ60;
})();
