/* دفتر حفظ قرآن — دارالحفاظ تفهیم القرآن (tq-v27)
   Science-based hifz notebook companion: sabaq/sabqi/manzil tracker,
   spaced-revision due queue, recall test, schedule calculator, streak,
   teacher view. Data stays on this phone (localStorage tq-hifz-v1). */
(function(){
'use strict';
const INTERVALS=[1,3,7,14,30,60,120,240];
const TOTAL_PAGES=604,TOTAL_AYAHS=6236,TOTAL_JUZ=30;
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const todayStr=(d)=>{d=d||new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');};
const addDays=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return todayStr(d);};
const daysBetween=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
/* ---- pure logic (tested in test-hifz.mjs) ---- */
function gradeItem(item,grade,today){
  const it={...item};it.reviews=(it.reviews||0)+1;it.last=today;
  if(grade==='again'){it.step=0;it.due=addDays(today,1);it.mistakes=(it.mistakes||0)+1;}
  else if(grade==='hard'){it.due=addDays(today,Math.max(1,Math.round(INTERVALS[Math.min(it.step,INTERVALS.length-1)]/2)));}
  else if(grade==='easy'){it.step=Math.min(it.step+2,INTERVALS.length-1);it.due=addDays(today,INTERVALS[it.step]);}
  else{it.step=Math.min(it.step+1,INTERVALS.length-1);it.due=addDays(today,INTERVALS[it.step]);}
  return it;
}
function dueQueue(items,today){return items.filter(i=>i.due<=today)
  .sort((a,b)=>a.due<b.due?-1:a.due>b.due?1:(b.mistakes||0)-(a.mistakes||0));}
/* interleaving: mix newest and oldest due items instead of one block */
function interleave(list){const a=list.slice(),out=[];let i=0,j=a.length-1;
  while(i<=j){out.push(a[i++]);if(i<=j)out.push(a[j--]);}return out;}
function streak(entries,today){
  const days=new Set(entries.filter(e=>e.done&&(e.done.sabaq||e.done.sabqi||e.done.manzil)).map(e=>e.date));
  let s=0,d=today;if(!days.has(d))d=addDays(d,-1);
  while(days.has(d)){s++;d=addDays(d,-1);}return s;
}
function calcPlan(o){ /* {perDay,unit:'pages'|'ayahs',daysPerWeek,already,start} */
  const total=o.unit==='ayahs'?TOTAL_AYAHS:TOTAL_PAGES;
  const left=Math.max(0,total-(o.already||0));
  const perDay=Math.max(0.01,o.perDay),dpw=Math.min(7,Math.max(1,o.daysPerWeek||6));
  const studyDays=Math.ceil(left/perDay);
  const weeks=studyDays/dpw, calDays=Math.ceil(weeks*7);
  return {total,left,studyDays,calDays,weeks:Math.round(weeks*10)/10,
    months:Math.round(calDays/30.44*10)/10,years:Math.round(calDays/365.25*100)/100,
    finish:addDays(o.start||todayStr(),calDays)};
}
function neededPerDay(o){ /* {unit,daysPerWeek,already,years,start} */
  const total=o.unit==='ayahs'?TOTAL_AYAHS:TOTAL_PAGES;
  const left=Math.max(0,total-(o.already||0));
  const studyDays=Math.max(1,(o.years||1)*52.18*(o.daysPerWeek||6));
  return Math.round(left/studyDays*100)/100;
}
function stats(entries,today){
  const sum=(f)=>entries.reduce((a,e)=>a+(+f(e)||0),0);
  const inLast=n=>entries.filter(e=>daysBetween(e.date,today)<n&&daysBetween(e.date,today)>=0);
  const pages=sum(e=>e.pages),ayahs=sum(e=>e.ayahs);
  return {days:entries.length,pages:Math.round(pages*10)/10,ayahs,
    juz:Math.round(pages/(TOTAL_PAGES/TOTAL_JUZ)*10)/10,
    pct:Math.round(pages/TOTAL_PAGES*1000)/10,
    minutes:sum(e=>e.minutes),mistakes:sum(e=>e.mistakes),
    week:inLast(7).length,month:inLast(30).length,year:inLast(365).length,
    streak:streak(entries,today)};
}
globalThis.HIFZ={INTERVALS,TOTAL_PAGES,TOTAL_AYAHS,gradeItem,dueQueue,interleave,
  streak,calcPlan,neededPerDay,stats,addDays,todayStr};
if(typeof document==='undefined')return;
/* ---- storage ---- */
const KEY='tq-hifz-v1';
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');
  if(o&&o.students&&o.students.length)return o;}catch(e){}
  return {cur:'s1',students:[{id:'s1',name:'شاگرد',entries:[],items:[]}]};}
function save(){try{localStorage.setItem(KEY,JSON.stringify(DB));}catch(e){}}
let DB=load(),tab='today',testQueue=[],testIdx=0,testStart=0;
const stu=()=>DB.students.find(s=>s.id===DB.cur)||DB.students[0];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const val=id=>{const e=document.getElementById(id);return e?e.value.trim():'';};
const num=id=>parseFloat(val(id))||0;
function toast(t){if(window.tqToast)tqToast(t);}
/* ---- screen ---- */
window.openHifz=function(){readerOpen=true;try{history.pushState({tqReader:'hifz'},'')}catch(e){}draw();};
function head(){const s=stu(),st=stats(s.entries,todayStr()),due=dueQueue(s.items,todayStr()).length;
return `<div class="rtool"><button class="back" onclick="closeR()">${ICO.back} برگشت</button>
<span class="ttl">🧠 دفتر حفظ قرآن</span>
<button class="ic" aria-label="اشتراک گزارش" onclick="hzShare()">${ICO.share}</button></div>
<div class="hz-hero"><div class="hz-title">🧠 دفتر حفظ قرآن کریم</div>
<div class="muted">سبق · سبقی · منزل — با روش علمی مغز: یادآوری، فاصله، خواب</div>
<div class="hz-chips"><span>🔥 ${fa(st.streak)} روز پی‌درپی</span><span>📄 ${fa(st.pages)} صفحه</span>
<span>📚 ${fa(st.juz)} جزء · ${fa(st.pct)}٪</span><span>⏰ مرور امروز: ${fa(due)}</span></div>
<div class="bk-prog"><i style="width:${Math.min(100,st.pct)}%"></i></div></div>
<div class="hz-tabs">${[['today','🏠 امروز'],['plan','🗓️ برنامه'],['due','⏰ مرور'],['test','🎯 امتحان یادآوری'],['teacher','👨‍🏫 استاد'],['science','🧠 علم حفظ']]
.map(t=>`<button class="${tab===t[0]?'on':''}" onclick="hzTab('${t[0]}')">${t[1]}</button>`).join('')}</div>`;}
window.hzTab=function(t){tab=t;draw();};
function draw(){const body={today:tabToday,plan:tabPlan,due:tabDue,test:tabTest,teacher:tabTeacher,science:tabScience}[tab]();
document.getElementById('reader').innerHTML=`<div class="reader"><div class="in">${head()}${body}
<p class="src">دفتر حفظ در همین تلفون ذخیره می‌شود. نسخهٔ چاپی برای شاگردان: دکمهٔ «دفتر چاپی PDF» در بخش برنامه.</p>
</div></div>`;const r=document.querySelector('.reader');if(r)r.scrollTop=0;}
function entryToday(){return stu().entries.find(e=>e.date===todayStr())||{};}
function tabToday(){const e=entryToday(),s=stu(),st=stats(s.entries,todayStr());
const due=dueQueue(s.items,todayStr());
return `<div class="card" style="cursor:default"><div class="sec">🌅 کار امروز — اول مرور، بعد سبق تازه</div>
<h2>${esc(s.name)} · امروز</h2>
<div class="point">۱) ⏰ <b>مرور سررسید:</b> ${fa(due.length)} بخش ${due.length?'— از بخش «مرور» شروع کن':'— آفرین، چیزی سررسید نیست ✅'}</div>
<div class="point">۲) 📗 <b>سبقی:</b> درس‌های ۷ روز گذشته را از حفظ بخوان.</div>
<div class="point">۳) 📘 <b>منزل:</b> بخش قدیمی امروز را بچرخان (هر روز یک بخش).</div>
<div class="point">۴) 🌱 <b>سبق تازه:</b> بعد از فجر، کم ولی هر روز. اول معنا را بفهم، آیه‌آیه حفظ کن، آخرها را به هم وصل کن.</div></div>
<div class="card" style="cursor:default"><h2>✍️ ثبت امروز</h2>
<label class="hz-l">🌱 سبق تازه (سوره و آیه‌ها)</label><input id="hzSabaq" value="${esc(e.sabaq||'')}" placeholder="مثلاً: بقره ۱ تا ۵">
<label class="hz-l">📗 سبقی (مرور ۷ روز گذشته)</label><input id="hzSabqi" value="${esc(e.sabqi||'')}" placeholder="مثلاً: صفحهٔ ۲ تا ۶">
<label class="hz-l">📘 منزل (بخش قدیمی)</label><input id="hzManzil" value="${esc(e.manzil||'')}" placeholder="مثلاً: جزء ۳۰">
<div class="hz-grid">
<div><label class="hz-l">صفحهٔ تازه</label><input id="hzPages" type="number" min="0" step="0.5" value="${e.pages||''}"></div>
<div><label class="hz-l">آیهٔ تازه</label><input id="hzAyahs" type="number" min="0" value="${e.ayahs||''}"></div>
<div><label class="hz-l">دقیقه</label><input id="hzMin" type="number" min="0" value="${e.minutes||''}"></div>
<div><label class="hz-l">غلط‌ها</label><input id="hzMist" type="number" min="0" value="${e.mistakes||''}"></div>
<div><label class="hz-l">خواب دیشب (ساعت)</label><input id="hzSleep" type="number" min="0" step="0.5" value="${e.sleep||''}"></div>
<div><label class="hz-l">کیفیت (۱ تا ۵)</label><input id="hzGrade" type="number" min="1" max="5" value="${e.grade||''}"></div></div>
<div class="hz-checks">
<label><input type="checkbox" id="hzDS" ${e.done&&e.done.sabaq?'checked':''}> سبق خواندم</label>
<label><input type="checkbox" id="hzDQ" ${e.done&&e.done.sabqi?'checked':''}> سبقی خواندم</label>
<label><input type="checkbox" id="hzDM" ${e.done&&e.done.manzil?'checked':''}> منزل خواندم</label></div>
<button class="btn" style="width:100%" onclick="hzSaveDay()">💾 ذخیرهٔ امروز</button>
<p class="muted">سبق تازه خودبه‌خود وارد صف مرور می‌شود: فردا، ۳ روز، ۷ روز، ۱۴ روز، ۱ ماه…</p></div>
<div class="card" style="cursor:default"><h2>📊 راه تو</h2>
<div class="point">این هفته: ${fa(st.week)} روز · این ماه: ${fa(st.month)} روز · امسال: ${fa(st.year)} روز</div>
<div class="point">همه: ${fa(st.pages)} صفحه (${fa(st.juz)} جزء، ${fa(st.pct)}٪ قرآن) · ${fa(st.minutes)} دقیقه · ${fa(st.mistakes)} غلط ثبت‌شده</div>
${s.entries.slice(-7).reverse().map(x=>`<div class="qa"><b>${esc(x.date)}</b> — 🌱 ${esc(x.sabaq||'—')} · 📗 ${esc(x.sabqi||'—')} · 📘 ${esc(x.manzil||'—')}<br><span class="muted">${fa(x.pages||0)} صفحه · ${fa(x.minutes||0)} دقیقه · غلط ${fa(x.mistakes||0)}${x.sleep?' · خواب '+fa(x.sleep)+' ساعت':''}</span></div>`).join('')||'<p class="muted">هنوز روزی ثبت نشده. امروز اولین روز است 🌙</p>'}
</div>`;}
window.hzSaveDay=function(){const s=stu(),t=todayStr();
const e={date:t,sabaq:val('hzSabaq'),sabqi:val('hzSabqi'),manzil:val('hzManzil'),
pages:num('hzPages'),ayahs:num('hzAyahs'),minutes:num('hzMin'),mistakes:num('hzMist'),
sleep:num('hzSleep'),grade:num('hzGrade'),
done:{sabaq:document.getElementById('hzDS').checked,sabqi:document.getElementById('hzDQ').checked,
manzil:document.getElementById('hzDM').checked}};
const old=s.entries.findIndex(x=>x.date===t);
if(old>=0)s.entries[old]=e;else s.entries.push(e);
if(e.sabaq&&!s.items.some(i=>i.label===e.sabaq&&i.created===t))
s.items.push({id:'i'+Date.now(),label:e.sabaq,created:t,step:0,due:addDays(t,1),mistakes:0,reviews:0});
save();toast('💾 امروز ذخیره شد ✓');draw();};
function tabPlan(){return `<div class="card" style="cursor:default"><h2>🧮 حساب‌گر برنامهٔ حفظ</h2>
<div class="hz-grid">
<div><label class="hz-l">هر روز چند صفحه؟</label><input id="hzPer" type="number" min="0.1" step="0.5" value="1"></div>
<div><label class="hz-l">یا هر روز چند آیه؟</label><input id="hzPerA" type="number" min="1" value="10"></div>
<div><label class="hz-l">روز در هفته</label><input id="hzDpw" type="number" min="1" max="7" value="6"></div>
<div><label class="hz-l">صفحهٔ حفظ‌شده تا حال</label><input id="hzAlready" type="number" min="0" max="604" value="0"></div>
<div><label class="hz-l">هدف: در چند سال؟</label><input id="hzYears" type="number" min="0.5" step="0.5" value="2"></div></div>
<button class="btn" style="width:100%" onclick="hzCalc()">حساب کن</button><div id="hzCalcOut"></div>
<p class="muted">مصحف مدینه ۶۰۴ صفحه و قرآن ۶۲۳۶ آیه است. یک روز در هفته فقط مرور و استراحت — مغز در استراحت و خواب حفظ می‌کند.</p></div>
<div class="card" style="cursor:default"><h2>🗓️ برنامهٔ روز، هفته، ماه، سال</h2>
<div class="qa"><b>🌅 هر روز</b><p>بعد از فجر: سبق تازه (کم). بعداً: سبقی ۷ روز گذشته. عصر/شب: منزل قدیمی. پیش از خواب: سبق امروز را یک بار از حفظ بخوان، بعد بخواب — خواب آن را محکم می‌کند.</p></div>
<div class="qa"><b>📅 هر هفته</b><p>۵ روز سبق تازه + مرور · ۱ روز فقط مرور هفته و غلط‌ها · ۱ روز سبک: شنواندن به استاد/خانواده و استراحت.</p></div>
<div class="qa"><b>🌙 هر ماه</b><p>همهٔ حفظ‌شده یک دور کامل مرور شود (منزل). امتحان ماهانه: از هر جزء چند جای تصادفی. صفحه‌های ضعیف برگردند به سبقی.</p></div>
<div class="qa"><b>🎯 هر سال</b><p>هدف صفحه/جزء سال را بنویس. هر ۳ ماه یک امتحان بزرگ. در رمضان سبق را کم و مرور را زیاد کن.</p></div>
<table class="hz-t"><tr><th>سرعت</th><th>روز در هفته</th><th>تمام قرآن</th></tr>
<tr><td>نیم صفحه</td><td>۶</td><td>حدود ۳ سال و ۱۰ ماه</td></tr>
<tr><td>۱ صفحه</td><td>۶</td><td>حدود ۱ سال و ۱۱ ماه</td></tr>
<tr><td>۲ صفحه</td><td>۶</td><td>حدود ۱ سال</td></tr>
<tr><td>۵ آیه</td><td>۶</td><td>حدود ۴ سال</td></tr>
<tr><td>۱۰ آیه</td><td>۶</td><td>حدود ۲ سال</td></tr></table>
<p><a class="btn" style="display:block;text-align:center;text-decoration:none" href="assets/hifz-notebook.pdf" target="_blank">🖨️ دفتر چاپی PDF — برای دادن به شاگردان</a></p></div>`;}
window.hzCalc=function(){const dpw=num('hzDpw')||6,already=num('hzAlready');
const p=calcPlan({perDay:num('hzPer')||1,unit:'pages',daysPerWeek:dpw,already});
const a=calcPlan({perDay:num('hzPerA')||10,unit:'ayahs',daysPerWeek:dpw,already:0});
const need=neededPerDay({unit:'pages',daysPerWeek:dpw,already,years:num('hzYears')||2});
document.getElementById('hzCalcOut').innerHTML=
`<div class="point">📄 با <b>${fa(num('hzPer')||1)} صفحه در روز</b>، ${fa(dpw)} روز در هفته: ${fa(p.studyDays)} روز درس · حدود ${fa(p.months)} ماه (${fa(p.years)} سال) · پایان تقریبی: <b>${esc(p.finish)}</b></div>
<div class="point">📿 با <b>${fa(num('hzPerA')||10)} آیه در روز</b>: حدود ${fa(a.months)} ماه (${fa(a.years)} سال) · پایان تقریبی: <b>${esc(a.finish)}</b></div>
<div class="point">🎯 برای تمام کردن در <b>${fa(num('hzYears')||2)} سال</b>: هر روز درس حدود <b>${fa(need)} صفحه</b> سبق تازه لازم است — مرور جدا از این است.</div>`;};
function tabDue(){const s=stu(),t=todayStr(),due=interleave(dueQueue(s.items,t));
const next=s.items.filter(i=>i.due>t).sort((a,b)=>a.due<b.due?-1:1).slice(0,8);
return `<div class="card" style="cursor:default"><h2>⏰ صف مرور امروز (${fa(due.length)})</h2>
<p class="muted">اول از حفظ بخوان، نگاه نکن. بعد راست بگو چطور بود — برنامه خودش فاصلهٔ بعدی را می‌سازد: ۱، ۳، ۷، ۱۴، ۳۰، ۶۰، ۱۲۰ روز. بخش‌های تازه و قدیمی درهم چیده شده‌اند تا مغز قوی شود.</p>
${due.map(i=>`<div class="qa"><b>${esc(i.label)}</b> <span class="muted">· سررسید ${esc(i.due)} · غلط ${fa(i.mistakes||0)} · مرور ${fa(i.reviews||0)} بار</span>
<div class="hz-grades">
<button onclick="hzGrade('${i.id}','again')">😖 یادم رفت<br><small>فردا</small></button>
<button onclick="hzGrade('${i.id}','hard')">😐 سخت بود<br><small>زودتر</small></button>
<button onclick="hzGrade('${i.id}','good')">🙂 خوب بود<br><small>فاصله بیشتر</small></button>
<button onclick="hzGrade('${i.id}','easy')">😄 آسان بود<br><small>خیلی بیشتر</small></button></div></div>`).join('')
||'<div class="point">✅ امروز چیزی سررسید نیست. آفرین!</div>'}
<label class="hz-l">➕ بخش تازه به صف مرور (سوره/آیه/صفحه)</label>
<input id="hzNewItem" placeholder="مثلاً: ملک ۱ تا ۱۰">
<button class="btn" style="width:100%;margin-top:8px" onclick="hzAddItem()">افزودن — مرور اول فردا</button></div>
<div class="card" style="cursor:default"><h2>🔜 مرورهای نزدیک</h2>
${next.map(i=>`<div class="qa"><b>${esc(i.label)}</b> <span class="muted">· ${esc(i.due)}</span></div>`).join('')||'<p class="muted">چیزی در راه نیست.</p>'}</div>`;}
window.hzAddItem=function(){const label=val('hzNewItem');if(!label)return;
stu().items.push({id:'i'+Date.now(),label,created:todayStr(),step:0,due:addDays(todayStr(),1),mistakes:0,reviews:0});
save();toast('➕ افزوده شد — مرور فردا');draw();};
window.hzGrade=function(id,g){const s=stu(),i=s.items.findIndex(x=>x.id===id);if(i<0)return;
s.items[i]=gradeItem(s.items[i],g,todayStr());save();
toast('⏰ مرور بعدی: '+s.items[i].due);draw();};
function tabTest(){const s=stu(),due=interleave(dueQueue(s.items,todayStr()));
if(!testQueue.length)return `<div class="card" style="cursor:default"><h2>🎯 امتحان یادآوری</h2>
<p>مصحف را ببند. برنامه یک بخش را می‌گوید، تو از حفظ بلند بخوان — مثل شنواندن به استاد. نگاه کردن به متن پیش از کوشش، حفظ را ضعیف می‌کند؛ کوشش و بعد نگاه کردن، آن را قوی می‌کند.</p>
<div class="point">امروز ${fa(due.length)} بخش سررسید است. ${due.length?'':'اول از بخش «مرور» یک بخش بیفزا.'}</div>
${due.length?'<button class="btn" style="width:100%" onclick="hzStartTest()">▶️ شروع امتحان</button>':''}
<div class="qa"><b>🧩 آیه‌های همانند (متشابهات)</b><p>جاهای همانند را کنار هم بنویس و فرقشان را بگو؛ مغز با دیدن فرق، کمتر اشتباه می‌کند.</p></div></div>`;
const i=testQueue[testIdx];
if(!i)return `<div class="card" style="cursor:default"><h2>🏆 امتحان تمام شد</h2>
<div class="point">${fa(testQueue.length)} بخش خوانده شد. غلط‌ها فردا برمی‌گردند — این شکست نیست، راه مغز است. 🌱</div>
<button class="btn" style="width:100%" onclick="hzEndTest()">تمام</button></div>`;
return `<div class="card" style="cursor:default"><div class="sec">🎯 بخش ${fa(testIdx+1)} از ${fa(testQueue.length)}</div>
<h2>${esc(i.label)}</h2><p>از حفظ بلند بخوان. تمام شد؟ راست بگو:</p>
<div class="hz-grades">
<button onclick="hzTestGrade('again')">😖 یادم رفت</button>
<button onclick="hzTestGrade('hard')">😐 سخت بود</button>
<button onclick="hzTestGrade('good')">🙂 خوب بود</button>
<button onclick="hzTestGrade('easy')">😄 آسان بود</button></div>
<button class="btn ghost" style="width:100%" onclick="hzEndTest()">بستن امتحان</button></div>`;}
window.hzStartTest=function(){testQueue=interleave(dueQueue(stu().items,todayStr()));testIdx=0;testStart=Date.now();draw();};
window.hzTestGrade=function(g){const i=testQueue[testIdx],s=stu();
const k=s.items.findIndex(x=>x.id===i.id);if(k>=0)s.items[k]=gradeItem(s.items[k],g,todayStr());
save();testIdx++;draw();};
window.hzEndTest=function(){testQueue=[];testIdx=0;draw();};
function tabTeacher(){const t=todayStr();
return `<div class="card" style="cursor:default"><h2>👨‍🏫 نمای استاد</h2>
<p class="muted">هر شاگرد در این تلفون دفتر جدا دارد. استاد می‌تواند شاگرد را عوض کند، راه او را ببیند و گزارش را بفرستد. داده‌ها در همین تلفون است.</p>
${DB.students.map(s=>{const st=stats(s.entries,t),due=dueQueue(s.items,t).length;
return `<div class="qa"><b>${esc(s.name)}</b> ${s.id===DB.cur?'· ✅ دفتر باز':''}<br>
<span class="muted">🔥 ${fa(st.streak)} روز پی‌درپی · ${fa(st.pages)} صفحه (${fa(st.pct)}٪) · مرور سررسید ${fa(due)} · غلط ${fa(st.mistakes)} · این هفته ${fa(st.week)} روز</span>
<div class="sharebar"><button class="btn ${s.id===DB.cur?'ghost':''}" onclick="hzSwitch('${s.id}')">باز کردن دفتر</button>
<button class="btn ghost" onclick="hzReport('${s.id}')">📋 گزارش</button></div></div>`;}).join('')}
<label class="hz-l">➕ شاگرد تازه</label><input id="hzStuName" placeholder="نام شاگرد">
<button class="btn" style="width:100%;margin-top:8px" onclick="hzAddStudent()">افزودن شاگرد</button>
<label class="hz-l">نام شاگرد دفتر باز</label><input id="hzMyName" value="${esc(stu().name)}">
<button class="btn ghost" style="width:100%;margin-top:8px" onclick="hzRename()">ذخیرهٔ نام</button></div>`;}
window.hzSwitch=function(id){DB.cur=id;testQueue=[];save();tab='today';draw();};
window.hzAddStudent=function(){const name=val('hzStuName');if(!name)return;
const id='s'+Date.now();DB.students.push({id,name,entries:[],items:[]});DB.cur=id;save();draw();};
window.hzRename=function(){const name=val('hzMyName');if(name)stu().name=name;save();toast('✓ نام ذخیره شد');draw();};
function reportText(s){const st=stats(s.entries,todayStr()),due=dueQueue(s.items,todayStr());
return '🧠 گزارش حفظ قرآن — دارالحفاظ تفهیم القرآن\nشاگرد: '+s.name+
'\n🔥 روزهای پی‌درپی: '+st.streak+'\n📄 حفظ‌شده: '+st.pages+' صفحه ('+st.juz+' جزء، '+st.pct+'٪)'+
'\n⏰ مرور سررسید امروز: '+due.length+(due.length?' — '+due.map(i=>i.label).join('، '):'')+
'\n📅 این هفته '+st.week+' روز · این ماه '+st.month+' روز\nغلط‌های ثبت‌شده: '+st.mistakes+
'\nhttps://tafhimul-quran.vercel.app/?v=27';}
window.hzReport=async function(id){const s=DB.students.find(x=>x.id===id)||stu();
toast(await copyText(reportText(s))?'📋 گزارش کاپی شد ✓':'کاپی نشد');};
window.hzShare=async function(){const text=reportText(stu());
if(navigator.share){try{await navigator.share({title:'گزارش حفظ قرآن',text});return;}catch(e){if(e&&e.name==='AbortError')return;}}
toast(await copyText(text)?'📋 گزارش کاپی شد ✓':'اشتراک نشد');};
function tabScience(){return `<div class="card" style="cursor:default"><h2>🧠 مغز چطور حفظ می‌کند؟</h2>
<p class="muted">به زبان ساده، از پژوهش‌های مغز و حافظه — و همان چیزی که استادان حفظ از قرن‌ها می‌دانستند: سبق، سبقی، منزل.</p>
${[
['۱) فراموشی تند است','بدون مرور، بیشترِ درس تازه در همان روز اول کم می‌شود (ابینگهاوس، ۱۸۸۵). برای همین مرور اول فرداست، نه هفتهٔ بعد.'],
['۲) یادآوری، نه بازخوانی','بستن مصحف و از حفظ خواندن، از دوباره نگاه کردن قوی‌تر است. در پژوهش کارپیک و رودگر (۲۰۰۸) گروه یادآوری پس از یک هفته حدود ۸۰٪ را به یاد داشت، گروه بازخوانی حدود ۳۶٪.'],
['۳) فاصله‌های بزرگ‌شونده','مرور امروز، فردا، ۳ روز، ۷ روز، ۱۴ روز، ۱ ماه… هر مرور موفق، فراموشی را کندتر می‌کند (سپدا و همکاران، ۲۰۰۶؛ دانلوسکی و همکاران، ۲۰۱۳: یادآوری و فاصله، بهترین روش‌ها).'],
['۴) خواب، نیمی از حفظ است','مغز در خواب درس روز را دوباره پخش و محکم می‌کند. سبق را پیش از خواب یک بار از حفظ بخوان و خوب بخواب؛ بی‌خوابی حفظ فردا را کم می‌کند.'],
['۵) تکه‌های کوچک','حافظهٔ کوتاه مغز حدود ۴ تکه را یکجا نگه می‌دارد. آیه‌آیه حفظ کن، معنا را بفهم، بعد تکه‌ها را به هم وصل کن — مثل ساختن دیوار خشت‌به‌خشت.'],
['۶) درهم خواندن','بخش‌های تازه و قدیمی و آیه‌های همانند را درهم بخوان. سخت‌تر حس می‌شود، ولی مغز فرق‌ها را یاد می‌گیرد و کمتر اشتباه می‌کند.'],
['۷) یک مصحف، یک جا، یک وقت','همیشه از یک مصحف با همان صفحه‌بندی، در یک جای آرام و وقت ثابت (بعد از فجر). چشم جای آیه را هم به یاد می‌سپارد.'],
['۸) غلط، نقشه است','هر غلط را بنویس. بخش پرغلط برگردد به سبقی و یک هفته هر روز خوانده شود. غلط پنهان، فردا بزرگ می‌شود.'],
['۹) در نماز بخوان','آنچه در نماز می‌خوانی، می‌ماند. سبق هفته را در نمازهای سنت و شب بخوان.'],
['۱۰) هیچ‌وقت دو روز پشت سر هم رها نکن','یک روز گذشت، اشکالی ندارد: فردا سبق تازه را بگذار و اول مرور کن. زنجیره را نگه دار.']]
.map(x=>`<div class="qa"><b>${x[0]}</b><p>${x[1]}</p></div>`).join('')}
<p class="src">منابع: Ebbinghaus 1885 · Cepeda et al. 2006, 2008 · Karpicke &amp; Roediger, Science 2008 · Dunlosky et al. 2013 · پژوهش خواب و حافظه (Klinzing, Niethard &amp; Born 2019) · روش سبق/سبقی/منزل مدارس حفظ.</p></div>`;}
})();
