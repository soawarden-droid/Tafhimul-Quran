/* دارالحفاظ تفهیم القرآن — پرسش AI sidebar (v69). Lazy-loaded.
   Account required. Key paste only for مدیر مدرسه/admin, inside app.
   History lives on this phone only. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function token(){try{return localStorage.getItem('tq-token')||'';}catch(e){return'';}}
let S={ready:null,role:'member',remaining:null,limit:10,busy:false,loaded:false};
function hist(){try{return JSON.parse(localStorage.getItem('tq-ai-hist')||'[]');}catch(e){return[];}}
function saveHist(h){try{localStorage.setItem('tq-ai-hist',JSON.stringify(h.slice(-30)));}catch(e){}}
async function api(body,timeout){
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),timeout||45000);
 try{const r=await fetch('api/ai',{method:'POST',signal:ctl.signal,
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},
  body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));return{status:r.status,j};}
 finally{clearTimeout(to);}}
const CSS=`.tqai{max-width:560px;margin:0 auto}
.tqai-head{background:linear-gradient(160deg,#0b3529,#07201a);border:1px solid #c9a45c66;border-radius:18px;padding:16px;text-align:center}
.tqai-head h2{margin:0;color:#f6e7bd;font-size:21px}.tqai-head p{margin:6px 0 0;color:#cfe0d2;font-size:13.5px;line-height:1.9}
.tqai-note{background:#c9a45c1f;border:1px solid #c9a45c55;border-radius:12px;padding:9px 12px;margin:10px 0;font-size:13px;line-height:1.9;color:#f0e2bb}
.tqai-msg{border-radius:16px;padding:12px 14px;margin:9px 0;line-height:2;font-size:15px;white-space:pre-wrap;word-break:break-word}
.tqai-q{background:#1d5c3a;color:#fff;margin-inline-start:34px}
.tqai-a{background:#0a2a21;border:1px solid #c9a45c44;color:#eef3e6;margin-inline-end:20px}
.tqai-acts{display:flex;gap:7px;margin:-2px 0 10px}
.tqai-acts button{background:none;border:1px solid #c9a45c66;color:#e8cf96;border-radius:99px;padding:5px 14px;font:inherit;font-size:12.5px;cursor:pointer}
.tqai-box{position:sticky;bottom:86px;background:#07201af2;backdrop-filter:blur(12px);border:1px solid #c9a45c66;border-radius:18px;padding:10px;margin-top:12px}
.tqai-box textarea{width:100%;box-sizing:border-box;background:#0a2a21;border:1px solid #c9a45c44;border-radius:13px;color:#fff;font:inherit;font-size:15px;padding:11px;min-height:56px;resize:vertical}
.tqai-send{width:100%;margin-top:8px;background:linear-gradient(145deg,#e3c47c,#b98f3e);border:0;color:#07201a;border-radius:13px;padding:12px;font:inherit;font-size:16px;font-weight:900;cursor:pointer}
.tqai-send:disabled{opacity:.55}
.tqai-chips{display:flex;gap:7px;flex-wrap:wrap;margin:10px 0}
.tqai-chips button{background:#0a2a21;border:1px solid #c9a45c55;color:#e8cf96;border-radius:99px;padding:7px 13px;font:inherit;font-size:13px;cursor:pointer}
.tqai-key{background:linear-gradient(160deg,#123f2f,#0a2a21);border:2px solid #c9a45c;border-radius:18px;padding:16px;margin:0 0 12px;box-shadow:0 10px 30px #0007}
.tqai-key input{width:100%;box-sizing:border-box;background:#07201a;border:1px solid #c9a45c88;border-radius:12px;color:#fff;font:inherit;font-size:16px;padding:15px;direction:ltr;text-align:left}
.tqai-key button{margin-top:10px;background:linear-gradient(145deg,#e3c47c,#b98f3e);border:0;color:#07201a;border-radius:12px;padding:14px 22px;font:inherit;font-size:16px;font-weight:900;cursor:pointer;width:100%}
.tqai-key button.ghost{background:none;border:1px solid #c9a45c66;color:#e8cf96}`;
function toast(m){if(window.tqToast)tqToast(m);}
function render(el){
 const h=hist();
 const mgr=S.role==='manager'||S.role==='admin';
 const signedIn=!!token();
 el.innerHTML=`<style>${CSS}</style><div class="tqai">
 ${mgr?`<div class="tqai-key"><b style="font-size:17px;color:#f6e7bd">🔑 کلید Gemini را اینجا بچسپانید</b>
  <p style="font-size:13.5px;line-height:1.9;color:#cfe0d2">فقط مدیر مدرسه / ادمین. کلید رمزگذاری می‌شود، هیچ شاگردی آن را نمی‌بیند. در چت نفرستید.</p>
  <input id="tqAiKey" type="password" autocomplete="off" placeholder="AIza… کلید را بچسپانید">
  <button id="tqAiSaveKey">ذخیرهٔ کلید ✓</button>
  ${S.ready?'<button id="tqAiRemoveKey" class="ghost">حذف کلید</button>':''}
  <p style="font-size:13px;line-height:1.9;color:#cfe0d2;margin:14px 0 0">حد عادلانهٔ هر شاگرد در روز (۱ تا ۱۰۰):</p>
  <input id="tqAiLimit" type="number" min="1" max="100" value="${S.limit}" style="direction:ltr;text-align:center">
  <button id="tqAiSaveLimit" class="ghost">ذخیرهٔ حد ✓</button></div>`
 :!signedIn?`<div class="tqai-key"><b style="font-size:17px;color:#f6e7bd">🔑 کلید Gemini کجا گذاشته می‌شود؟</b>
  <p style="font-size:14px;line-height:2;color:#cfe0d2">اول وارد حساب شوید. بعد اگر مدیر مدرسه یا ادمین باشید، جعبهٔ چسپاندن کلید همین‌جا در بالای صفحه دیده می‌شود.</p>
  <button id="tqAiSignIn">ورود به حساب ✓</button></div>`
 :S.loaded?`<div class="tqai-key"><b style="font-size:17px;color:#f6e7bd">🔑 شما ادمین نیستید</b>
  <p style="font-size:14px;line-height:2;color:#cfe0d2">به همین دلیل جعبهٔ کلید Gemini دیده نمی‌شود — کلید را فقط مدیر مدرسه یا ادمین می‌گذارد.<br>
  <b>راه ثبت نقش:</b> 💬 Chat ← عکس پروفایل شما (بالا) ← «من مدیر مدرسه هستم — کد مدیر» ← کد مدیر را بنویسید ← «ثبت نقش من».<br>
  اولین نفر با کد = 🕌 مدیر مدرسه (برادر) · دومین نفر = ⭐ ادمین. بعد برگردید اینجا، جعبهٔ کلید در بالا دیده می‌شود.</p>
  <button id="tqAiGoProfile">💬 رفتن به Chat و پروفایل</button></div>`
 :`<div class="tqai-note">⏳ در حال بررسی نقش شما…</div>`}
 <div class="tqai-head"><h2>✨ پرسش</h2>
 <p>سؤال دینی و درسی خود را به دری یا English بپرسید.<br>جواب با منبع قرآن و حدیث، به زبان ساده.<br>🔑 یک کلید مشترک مدرسه برای همه — شاگرد کلید شخصی نمی‌خواهد.</p></div>
 <div class="tqai-note">⚠️ این جواب برای <b>یادگیری</b> است، <b>فتوا نیست</b>. برای فتوا و مسئلهٔ شخصی از مدیر مدرسه بپرسید.
 ${S.remaining!==null?`<br>پرسش ماندهٔ امروز: <b>${fa(S.remaining)}</b> از ${fa(S.limit)}`:''}</div>
 ${S.ready===false?`<div class="tqai-note">🌙 پرسش هنوز آماده نیست — مدیر مدرسه باید کلید Gemini را داخل برنامه بگذارد.</div>`:''}
 <div class="tqai-chips">
  <button data-q="معنای سورهٔ فاتحه به زبان ساده چیست؟">معنای فاتحه</button>
  <button data-q="فضیلت نماز جماعت با حدیث صحیح چیست؟">فضیلت نماز جماعت</button>
  <button data-q="What does the Quran say about patience?">Patience in Quran</button>
 </div>
 <div id="tqAiList">${h.map((m,i)=>msgHtml(m,i)).join('')||'<p style="text-align:center;color:#9db8a4">هنوز سؤالی نیست — اولین سؤال را بنویسید 🌙</p>'}</div>
 ${h.length?'<div class="tqai-acts"><button id="tqAiClear">🗑 پاک کردن تاریخچهٔ این تلفن</button></div>':''}
 <div class="tqai-box"><textarea id="tqAiQ" maxlength="2000" placeholder="سؤال خود را بنویسید… / Ask your question…"></textarea>
 <button class="tqai-send" id="tqAiSend" ${S.busy?'disabled':''}>${S.busy?'⏳ در حال فکر کردن…':'✨ بپرس'}</button></div>
 </div>`;
 el.querySelectorAll('.tqai-chips button').forEach(b=>b.onclick=()=>{
  el.querySelector('#tqAiQ').value=b.dataset.q;el.querySelector('#tqAiQ').focus();});
 el.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
  const m=hist()[+b.dataset.copy];if(!m)return;
  try{await navigator.clipboard.writeText(m.q+'\n\n'+m.a);toast('کاپی شد 📋');}catch(e){toast('کاپی نشد');}});
 el.querySelectorAll('[data-share]').forEach(b=>b.onclick=async()=>{
  const m=hist()[+b.dataset.share];if(!m)return;const text=m.q+'\n\n'+m.a;
  if(navigator.share){try{await navigator.share({title:'پرسش — تفهیم القرآن',text});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(text);toast('کاپی شد 📋');}catch(e){}});
 const clear=el.querySelector('#tqAiClear');
 if(clear)clear.onclick=()=>{saveHist([]);render(el);};
 const goP=el.querySelector('#tqAiGoProfile');if(goP)goP.onclick=()=>{if(window.openChat)openChat();};
 const goS=el.querySelector('#tqAiSignIn');if(goS)goS.onclick=()=>{if(window.openChat)openChat();};
 const save=el.querySelector('#tqAiSaveKey');
 if(save)save.onclick=async()=>{
  const key=el.querySelector('#tqAiKey').value.trim();
  if(!key){toast('کلید را بچسپانید 🔑');return;}
  save.disabled=true;save.textContent='⏳ بررسی کلید…';
  try{const{status,j}=await api({action:'set_key',key});
   if(status===200&&j.ready){S.ready=true;toast('کلید ذخیره شد ✓ پرسش آماده است');}
   else toast(j.message||'کلید ذخیره نشد');
  }catch(e){toast('انترنت ضعیف است — دوباره کوشش کنید');}
  render(el);};
 const slim=el.querySelector('#tqAiSaveLimit');
 if(slim)slim.onclick=async()=>{const n=Math.min(100,Math.max(1,parseInt(el.querySelector('#tqAiLimit').value,10)||10));
  try{const{status,j}=await api({action:'set_limit',limit:n});
   if(status===200){S.limit=j.limit;toast('حد روزانه ذخیره شد ✓');}else toast(j.message||'ذخیره نشد');
  }catch(e){toast('انترنت ضعیف است');}render(el);};
 const rem=el.querySelector('#tqAiRemoveKey');
 if(rem)rem.onclick=async()=>{try{await api({action:'remove_key'});S.ready=false;}catch(e){}render(el);};
 el.querySelector('#tqAiSend').onclick=()=>ask(el);
}
function msgHtml(m,i){
 return `<div class="tqai-msg tqai-q" dir="auto">${esc(m.q)}</div>
 <div class="tqai-msg tqai-a" dir="auto">${esc(m.a)}</div>
 <div class="tqai-acts"><button data-copy="${i}">📋 کاپی</button><button data-share="${i}">📤 اشتراک</button></div>`;}
async function ask(el){
 if(S.busy)return;
 const box=el.querySelector('#tqAiQ');const q=box.value.trim();
 if(!q){toast('سؤال خود را بنویسید ✨');return;}
 if(!token()){toast('برای پرسش، اول حساب بسازید و وارد شوید');if(window.openChat)openChat();return;}
 S.busy=true;render(el);
 const history=hist().slice(-3).flatMap(m=>[{role:'user',text:m.q},{role:'model',text:m.a}]);
 try{
  const{status,j}=await api({action:'ask',question:q,history});
  if(status===200&&j.answer){
   const h=hist();h.push({q,a:j.answer,at:Date.now()});saveHist(h);
   if(typeof j.remaining==='number')S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.ready=true;
  }else{
   if(status===503)S.ready=false;
   if(status===401&&window.openChat){toast(j.message||'وارد شوید');openChat();}
   else toast(j.message||'جواب نیامد — دوباره کوشش کنید');
   S.busy=false;render(el);
   const b2=el.querySelector('#tqAiQ');if(b2)b2.value=q;return;
  }
 }catch(e){toast('انترنت ضعیف است — سؤال شما ماند، دوباره بپرسید');
  S.busy=false;render(el);const b2=el.querySelector('#tqAiQ');if(b2)b2.value=q;return;}
 S.busy=false;render(el);
 window.scrollTo(0,document.body.scrollHeight);
}
window.tqAiRender=async function(el){
 render(el);
 if(!token()){S.ready=null;S.loaded=true;render(el);return;}
 try{const{status,j}=await api({action:'status'},15000);
  if(status===200){S.ready=!!j.ready;S.role=j.role||'member';S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.loaded=true;render(el);}
  else if(status===401){S.loaded=true;render(el);}
 }catch(e){S.loaded=true;render(el);/* weak net: show claim road, not blank */}
};
})();
