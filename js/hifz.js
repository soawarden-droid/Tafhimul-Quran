/* حفظ قرآن — دارالحفاظ تفهیم القرآن (tq-v59)
   Student suggestion: daily hifz tracker (سبق جدید / سبقی / منزل),
   604-page / 30-juz map, revision plan, parents guide, student guide.
   Data stays on this phone (localStorage tq-hifz-v2), works offline.
   Account optional: no account needed; device is the notebook. */
(function(){
'use strict';
const KEY='tq-hifz-v2',TOTAL=604;
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todayStr=(d)=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return todayStr(d);};
function load(){try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');
  return {days:s.days||{},pages:Array.isArray(s.pages)?s.pages:[],name:s.name||''};}catch(e){return{days:{},pages:[],name:''};}}
function save(s){try{localStorage.setItem(KEY,JSON.stringify(s));}catch(e){}}
let S=load(),tab='today',juzOpen=0;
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
</style>`;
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
  ${block('sabaq','🌱','سبق جدید','درس تازهٔ امروز را با استاد بخوان، بعد حفظ کن.')}
  ${block('sabqi','🔁','سبقی — درس‌های ۷ روز گذشته','درس‌های تازهٔ هفتهٔ گذشته را هر روز تکرار کن تا محکم شود.'+
    (p.sabqi.length?'<br>پیشنهاد امروز: '+p.sabqi.map(s=>esc(s.from)+' تا '+esc(s.to)).join(' · '):''))}
  ${block('manzil','🏠','منزل — حفظ قدیمی','حفظ قدیمی را به نوبت بچرخان تا فراموش نشود.'+
    (p.manzilJuz?'<br>پیشنهاد امروز: جزء '+fa(p.manzilJuz):'<br>وقتی چند جزء حفظ شد، نوبت منزل اینجا نشان داده می‌شود.'))}
  <div class="hf-card"><h3>✍️ اشتباه‌های امروز</h3>
  <div class="hf-row"><input data-hf="mistakes" placeholder="کجا اشتباه شد؟ مثال: بقره ۳، کلمهٔ …" value="${esc(d.mistakes)}"></div>
  <h3 style="margin-top:12px">🖊️ امضای استاد</h3>
  <div class="hf-row"><input data-hf="teacher" placeholder="نام استاد / نشان تأیید" value="${esc(d.teacher)}"></div>
  <div class="hf-muted">همه‌چیز در همین تلفون ذخیره می‌شود و بدون انترنت هم کار می‌کند. حساب لازم نیست.</div></div>`;}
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
  const key='parents-'+todayStr();let checks=[];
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
function render(el){
  S=load();
  const tabs=[['today','🌱 امروز حفظ'],['map','🗺️ نقشهٔ ۶۰۴'],['parents','👨‍👩‍👧 والدین'],['student','🎓 شاگرد']];
  el.innerHTML=CSS+`<div class="hf-tabs">${tabs.map(t=>
    `<button data-tab="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('')}</div>`
    +(tab==='today'?todayHtml():tab==='map'?mapHtml():tab==='parents'?parentsHtml():studentHtml());
  el.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render(el);});
  el.querySelectorAll('[data-hf]').forEach(inp=>inp.oninput=()=>{
    const[k,f]=inp.dataset.hf.split('.');const d=day();
    if(f)d[k][f]=inp.value;else d[k]=inp.value;save(S);});
  el.querySelectorAll('[data-tick]').forEach(b=>b.onclick=()=>{
    const d=day()[b.dataset.tick];d.done=!d.done;save(S);render(el);
    if(d.done&&window.tqToast)tqToast('آفرین! تمام شد ✓','🌿');});
  el.querySelectorAll('[data-juz]').forEach(b=>b.onclick=()=>{juzOpen=+b.dataset.juz;render(el);});
  el.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{
    const i=+b.dataset.page;S.pages[i]=!S.pages[i];save(S);render(el);});
  el.querySelectorAll('[data-pcheck]').forEach(c=>c.onchange=()=>{
    const key='tq-hifz-parents-'+todayStr();let a=[];
    try{a=JSON.parse(localStorage.getItem(key)||'[]');}catch(e){}
    a[+c.dataset.pcheck]=c.checked;localStorage.setItem(key,JSON.stringify(a));});
}
window.tqHifzRender=render;
globalThis.HIFZ59={TOTAL,todayStr,addDays,doneCount};
})();
