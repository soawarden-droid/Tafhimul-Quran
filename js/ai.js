/* دارالحفاظ تفهیم القرآن — پرسش AI assistant overlay (v71).
   Floating ✨ icon (home + chat) -> full-screen AI chat. Back / Android
   back / swipe-down closes, returning to the exact previous screen.
   Account required. Key paste only مدیر مدرسه/admin, inside overlay.
   History lives on this phone only. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function token(){try{return localStorage.getItem('tq-token')||'';}catch(e){return'';}}
let S={ready:null,role:'member',remaining:null,limit:10,busy:false,loaded:false,open:false,keyOpen:false,uid:0};
/* v72: AI history belongs to ONE account on this phone. No uid yet =
   show nothing; legacy unkeyed history is deleted, never shown to next account. */
function histKey(){return S.uid?'tq-ai-hist-u'+S.uid:null;} /* only server-confirmed uid this session */
function hist(){try{localStorage.removeItem('tq-ai-hist');const k=histKey();return k?JSON.parse(localStorage.getItem(k)||'[]'):[];}catch(e){return[];}}
function saveHist(h){try{const k=histKey();if(k)localStorage.setItem(k,JSON.stringify(h.slice(-30)));}catch(e){}}
async function api(body,timeout){
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),timeout||45000);
 try{const r=await fetch('api/ai',{method:'POST',signal:ctl.signal,
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},
  body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));return{status:r.status,j};}
 finally{clearTimeout(to);}}
const CSS=`
#tqAiFab{position:fixed;left:14px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:95;
 width:54px;height:54px;border-radius:50%;border:1.5px solid #f0dca8;cursor:pointer;
 background:linear-gradient(145deg,#e9cd85,#b98f3e);color:#07201a;font-size:25px;line-height:1;
 box-shadow:0 12px 30px #000a;display:grid;place-items:center;font-family:inherit;
 transition:transform .18s,opacity .18s}
#tqAiFab:active{transform:scale(.92)}
#tqAiFab .lbl{position:absolute;bottom:-7px;left:50%;transform:translateX(-50%);
 background:#07201a;color:#e8cf96;border:1px solid #c9a45c88;border-radius:99px;
 font-size:10px;font-weight:800;padding:1px 8px;white-space:nowrap}
body:has(.tcapp) #tqAiFab{bottom:calc(92px + env(safe-area-inset-bottom))}
body:has(.tc-call) #tqAiFab,body:has(#tqAiOverlay) #tqAiFab{display:none}
#tqAiOverlay{position:fixed;inset:0;z-index:150;height:100dvh;display:flex;flex-direction:column;
 background:radial-gradient(560px 340px at 50% -60px,#14532d66,transparent),#051612;
 color:#eef3e6;font-family:system-ui,'Segoe UI',Tahoma,sans-serif;animation:tqaiIn .22s ease}
@keyframes tqaiIn{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
.tqai-top{display:flex;align-items:center;gap:9px;max-width:560px;width:100%;margin:0 auto;box-sizing:border-box;
 padding:calc(9px + env(safe-area-inset-top)) 12px 9px;border-bottom:1px solid #c9a45c33;
 background:#07201ae8;backdrop-filter:blur(14px);touch-action:none}
.tqai-back{flex:0 0 auto;background:#0a2a21;border:1px solid #c9a45c55;color:#e8cf96;border-radius:99px;
 padding:7px 14px;font:inherit;font-size:13.5px;font-weight:800;cursor:pointer}
.tqai-title{flex:1;min-width:0;text-align:center}
.tqai-title b{display:block;color:#f6e7bd;font-size:16.5px;line-height:1.4}
.tqai-title span{display:block;color:#9db8a4;font-size:11.5px}
.tqai-keybtn{flex:0 0 auto;width:38px;height:38px;border-radius:50%;background:#0a2a21;
 border:1px solid #c9a45c55;font-size:17px;cursor:pointer}
.tqai-body{flex:1;overflow-y:auto;width:100%;max-width:560px;margin:0 auto;box-sizing:border-box;
 padding:12px 14px 8px;scroll-behavior:smooth}
.tqai-welcome{text-align:center;color:#cfe0d2;font-size:13.5px;line-height:1.9;padding:8px 10px 2px}
.tqai-welcome b{color:#f6e7bd;font-size:15.5px}
.tqai-note{background:#c9a45c14;border:1px solid #c9a45c3d;border-radius:11px;padding:7px 11px;
 margin:9px 0;font-size:12px;line-height:1.8;color:#e6d5a8;text-align:center}
.tqai-chips{display:flex;gap:7px;overflow-x:auto;padding:4px 1px 8px;scrollbar-width:none}
.tqai-chips::-webkit-scrollbar{display:none}
.tqai-chips button{flex:0 0 auto;background:#0a2a21;border:1px solid #c9a45c4d;color:#e8cf96;
 border-radius:99px;padding:6px 13px;font:inherit;font-size:12.5px;cursor:pointer}
.tqai-msg{border-radius:16px;padding:10px 13px;margin:7px 0;line-height:1.95;font-size:14.5px;
 white-space:pre-wrap;word-break:break-word;max-width:88%}
.tqai-q{background:linear-gradient(145deg,#1d5c3a,#14532d);color:#fff;margin-inline-start:auto;
 border-end-end-radius:5px}
.tqai-a{background:#0a2a21;border:1px solid #c9a45c33;color:#eef3e6;margin-inline-end:auto;
 border-end-start-radius:5px}
.tqai-typing{color:#9db8a4;font-size:13px;padding:4px 6px}
.tqai-acts{display:flex;gap:6px;margin:0 0 8px}
.tqai-acts button{background:none;border:1px solid #c9a45c4d;color:#cdb271;border-radius:99px;
 padding:3px 11px;font:inherit;font-size:11.5px;cursor:pointer}
.tqai-key{background:#0a2a21;border:1px solid #c9a45c66;border-radius:15px;padding:12px 14px;margin:0 0 10px}
.tqai-key b{color:#f6e7bd;font-size:14.5px}
.tqai-key p{font-size:12.5px;line-height:1.85;color:#cfe0d2;margin:5px 0 9px}
.tqai-key input{width:100%;box-sizing:border-box;background:#07201a;border:1px solid #c9a45c66;
 border-radius:11px;color:#fff;font:inherit;font-size:15px;padding:11px;direction:ltr;text-align:left}
.tqai-key button{margin-top:8px;background:linear-gradient(145deg,#e3c47c,#b98f3e);border:0;color:#07201a;
 border-radius:11px;padding:11px;font:inherit;font-size:14.5px;font-weight:900;cursor:pointer;width:100%}
.tqai-key button.ghost{background:none;border:1px solid #c9a45c4d;color:#e8cf96}
.tqai-foot{width:100%;max-width:560px;margin:0 auto;box-sizing:border-box;
 padding:8px 12px calc(10px + env(safe-area-inset-bottom));
 background:#07201ae8;backdrop-filter:blur(14px);border-top:1px solid #c9a45c2e}
.tqai-composer{display:flex;gap:8px;align-items:flex-end}
.tqai-composer textarea{flex:1;box-sizing:border-box;background:#0a2a21;border:1px solid #c9a45c44;
 border-radius:17px;color:#fff;font:inherit;font-size:15px;padding:11px 14px;min-height:46px;
 max-height:120px;resize:none;line-height:1.7}
.tqai-send{flex:0 0 46px;width:46px;height:46px;border-radius:50%;border:0;cursor:pointer;font-size:19px;
 background:linear-gradient(145deg,#e3c47c,#b98f3e);color:#07201a;box-shadow:0 8px 20px #0008}
.tqai-send:disabled{opacity:.5}`;
function toast(m){if(window.tqToast)tqToast(m);}
function msgHtml(m,i){
 return `<div class="tqai-msg tqai-q" dir="auto">${esc(m.q)}</div>
 <div class="tqai-msg tqai-a" dir="auto">${esc(m.a)}</div>
 <div class="tqai-acts"><button data-copy="${i}">📋 کاپی</button><button data-share="${i}">📤 اشتراک</button></div>`;}
function keyHtml(){
 const mgr=S.role==='manager'||S.role==='admin';
 if(!S.keyOpen)return'';
 if(mgr)return `<div class="tqai-key"><b>🔑 کلید Gemini را اینجا بچسپانید</b>
  <p>فقط مدیر مدرسه / ادمین. کلید رمزگذاری می‌شود، هیچ شاگردی آن را نمی‌بیند. در چت نفرستید.</p>
  <input id="tqAiKey" type="password" autocomplete="off" placeholder="AIza… کلید را بچسپانید">
  <button id="tqAiSaveKey">ذخیرهٔ کلید ✓</button>
  ${S.ready?'<button id="tqAiRemoveKey" class="ghost">حذف کلید</button>':''}
  <p style="margin-top:11px">حد عادلانهٔ هر شاگرد در روز (۱ تا ۱۰۰):</p>
  <input id="tqAiLimit" type="number" min="1" max="100" value="${S.limit}" style="text-align:center">
  <button id="tqAiSaveLimit" class="ghost">ذخیرهٔ حد ✓</button></div>`;
 if(!token())return `<div class="tqai-key"><b>🔑 کلید Gemini کجا گذاشته می‌شود؟</b>
  <p>اول وارد حساب شوید. بعد اگر مدیر مدرسه یا ادمین باشید، جعبهٔ کلید همین‌جا دیده می‌شود.</p>
  <button id="tqAiSignIn">ورود به حساب ✓</button></div>`;
 if(S.loaded)return `<div class="tqai-key"><b>🔑 شما ادمین نیستید</b>
  <p>کلید را فقط مدیر مدرسه یا ادمین می‌گذارد. <b>راه ثبت نقش:</b> 💬 Chat ← عکس پروفایل ←
  «من مدیر مدرسه هستم — کد مدیر» ← کد مدیر ← «ثبت نقش من». اولین نفر = 🕌 مدیر مدرسه (برادر) ·
  دومین نفر = ⭐ ادمین. بعد برگردید اینجا.</p>
  <button id="tqAiGoProfile">💬 رفتن به Chat و پروفایل</button></div>`;
 return `<div class="tqai-note">⏳ در حال بررسی نقش شما…</div>`;
}
function render(){
 const ov=document.getElementById('tqAiOverlay');if(!ov)return;
 const draft=(ov.querySelector('#tqAiQ')||{}).value||'';
 const h=hist();
 ov.innerHTML=`<style>${CSS}</style>
 <div class="tqai-top" id="tqAiTop">
  <button class="tqai-back" id="tqAiBack">برگشت ›</button>
  <div class="tqai-title"><b>✨ پرسش AI</b><span>جواب ساده با منبع قرآن و حدیث${S.remaining!==null?' · ماندهٔ امروز '+fa(S.remaining)+' از '+fa(S.limit):''}</span></div>
  <button class="tqai-keybtn" id="tqAiKeyToggle" aria-label="کلید Gemini">🔑</button>
 </div>
 <div class="tqai-body" id="tqAiBody">
  ${keyHtml()}
  ${h.length?'':`<div class="tqai-welcome"><b>سلام 🌙 سؤال دینی یا درسی بپرسید</b><br>
   به دری یا English — جواب ساده با منبع، از درس‌های امروز و آرشیف و کتابخانهٔ شاملة.<br>🔑 یک کلید مشترک مدرسه برای همه؛ شاگرد کلید شخصی نمی‌خواهد.</div>`}
  <div class="tqai-note">⚠️ برای <b>یادگیری</b> است، <b>فتوا نیست</b> — فتوا را از مدیر مدرسه بپرسید.</div>
  ${S.ready===false?`<div class="tqai-note">🌙 هنوز آماده نیست — مدیر مدرسه باید کلید Gemini را با دکمهٔ 🔑 بالا بگذارد.</div>`:''}
  <div class="tqai-chips">
   <button data-q="معنای سورهٔ فاتحه به زبان ساده چیست؟">معنای فاتحه</button>
   <button data-q="فضیلت نماز جماعت با حدیث صحیح چیست؟">فضیلت نماز جماعت</button>
   <button data-q="What does the Quran say about patience?">Patience in Quran</button>
  </div>
  <div id="tqAiList">${h.map((m,i)=>msgHtml(m,i)).join('')}</div>
  ${S.busy?'<div class="tqai-typing">✨ در حال فکر کردن…</div>':''}
  ${h.length?'<div class="tqai-acts"><button id="tqAiClear">🗑 پاک کردن تاریخچهٔ این تلفن</button></div>':''}
 </div>
 <div class="tqai-foot"><div class="tqai-composer">
  <textarea id="tqAiQ" maxlength="2000" rows="1" placeholder="سؤال خود را بنویسید… / Ask…"></textarea>
  <button class="tqai-send" id="tqAiSend" ${S.busy?'disabled':''} aria-label="بپرس">✨</button>
 </div></div>`;
 const box=ov.querySelector('#tqAiQ');box.value=draft;
 box.addEventListener('input',()=>{box.style.height='auto';box.style.height=Math.min(120,box.scrollHeight)+'px';});
 ov.querySelector('#tqAiBack').onclick=closeAi;
 ov.querySelector('#tqAiKeyToggle').onclick=()=>{S.keyOpen=!S.keyOpen;render();};
 // swipe down on header closes
 const top=ov.querySelector('#tqAiTop');let y0=null;
 top.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;},{passive:true});
 top.addEventListener('touchmove',e=>{if(y0!==null&&e.touches[0].clientY-y0>80){y0=null;closeAi();}},{passive:true});
 ov.querySelectorAll('.tqai-chips button').forEach(b=>b.onclick=()=>{box.value=b.dataset.q;box.focus();});
 ov.querySelectorAll('[data-copy]').forEach(b=>b.onclick=async()=>{
  const m=hist()[+b.dataset.copy];if(!m)return;
  try{await navigator.clipboard.writeText(m.q+'\n\n'+m.a);toast('کاپی شد 📋');}catch(e){toast('کاپی نشد');}});
 ov.querySelectorAll('[data-share]').forEach(b=>b.onclick=async()=>{
  const m=hist()[+b.dataset.share];if(!m)return;const text=m.q+'\n\n'+m.a;
  if(navigator.share){try{await navigator.share({title:'پرسش — تفهیم القرآن',text});return;}catch(e){if(e.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(text);toast('کاپی شد 📋');}catch(e){}});
 const clear=ov.querySelector('#tqAiClear');
 if(clear)clear.onclick=()=>{saveHist([]);render();};
 const goChat=()=>{closeAiDom(true);if(window.openChat)openChat();};
 const goP=ov.querySelector('#tqAiGoProfile');if(goP)goP.onclick=goChat;
 const goS=ov.querySelector('#tqAiSignIn');if(goS)goS.onclick=goChat;
 const save=ov.querySelector('#tqAiSaveKey');
 if(save)save.onclick=async()=>{
  const key=ov.querySelector('#tqAiKey').value.trim();
  if(!key){toast('کلید را بچسپانید 🔑');return;}
  save.disabled=true;save.textContent='⏳ بررسی کلید…';
  try{const{status,j}=await api({action:'set_key',key});
   if(status===200&&j.ready){S.ready=true;S.keyOpen=false;toast('کلید ذخیره شد ✓ پرسش آماده است');}
   else toast(j.message||'کلید ذخیره نشد');
  }catch(e){toast('انترنت ضعیف است — دوباره کوشش کنید');}
  render();};
 const slim=ov.querySelector('#tqAiSaveLimit');
 if(slim)slim.onclick=async()=>{const n=Math.min(100,Math.max(1,parseInt(ov.querySelector('#tqAiLimit').value,10)||10));
  try{const{status,j}=await api({action:'set_limit',limit:n});
   if(status===200){S.limit=j.limit;toast('حد روزانه ذخیره شد ✓');}else toast(j.message||'ذخیره نشد');
  }catch(e){toast('انترنت ضعیف است');}render();};
 const rem=ov.querySelector('#tqAiRemoveKey');
 if(rem)rem.onclick=async()=>{try{await api({action:'remove_key'});S.ready=false;}catch(e){}render();};
 ov.querySelector('#tqAiSend').onclick=ask;
 const body=ov.querySelector('#tqAiBody');body.scrollTop=body.scrollHeight;
}
async function ask(){
 if(S.busy)return;
 const ov=document.getElementById('tqAiOverlay');if(!ov)return;
 const q=ov.querySelector('#tqAiQ').value.trim();
 if(!q){toast('سؤال خود را بنویسید ✨');return;}
 if(!token()){toast('برای پرسش، اول حساب بسازید و وارد شوید');closeAiDom(true);if(window.openChat)openChat();return;}
 S.busy=true;render();
 const history=hist().slice(-3).flatMap(m=>[{role:'user',text:m.q},{role:'model',text:m.a}]);
 try{
  const{status,j}=await api({action:'ask',question:q,history});
  if(status===200&&j.answer){
   const h=hist();h.push({q,a:j.answer,at:Date.now()});saveHist(h);
   if(typeof j.remaining==='number')S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.ready=true;
   S.busy=false;render();return;
  }
  if(status===503)S.ready=false;
  toast(j.message||'جواب نیامد — دوباره کوشش کنید');
 }catch(e){toast('انترنت ضعیف است — سؤال شما ماند، دوباره بپرسید');}
 S.busy=false;render();
 const b2=document.querySelector('#tqAiQ');if(b2)b2.value=q;
}
function closeAiDom(silent){
 const ov=document.getElementById('tqAiOverlay');if(ov)ov.remove();
 S.open=false;document.body.style.overflow='';
 if(silent&&window.tqNavClose)tqNavClose('ai');
}
function closeAi(){ // back button / swipe: pop history layer, popstate closes
 if(window.tqNavBack&&tqNavBack('ai'))return;
 closeAiDom(false);
}
async function openAi(){
 if(S.open)return;S.open=true;
 const ov=document.createElement('div');ov.id='tqAiOverlay';ov.setAttribute('role','dialog');
 ov.setAttribute('aria-label','پرسش AI');document.body.appendChild(ov);
 document.body.style.overflow='hidden';
 if(window.tqNavPush)tqNavPush('ai',()=>closeAiDom(false));
 if(window.tqPing)tqPing('ai');
 render();
 if(!token()){S.ready=null;S.loaded=true;S.keyOpen=true;render();return;}
 try{const{status,j}=await api({action:'status'},15000);
  if(status===200){S.ready=!!j.ready;S.role=j.role||'member';if(j.uid){S.uid=j.uid;try{localStorage.setItem('tq-uid',String(j.uid));}catch(e){}}S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.loaded=true;
   if(!S.ready)S.keyOpen=true; /* key not set yet: show paste/claim road at once */}
  else if(status===401){S.loaded=true;S.keyOpen=true;}
 }catch(e){S.loaded=true;S.keyOpen=true;}
 if(S.open)render();
}
function mountFab(){
 if(document.getElementById('tqAiFab'))return;
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 const b=document.createElement('button');b.id='tqAiFab';
 b.setAttribute('aria-label','پرسش AI — دستیار');
 b.innerHTML='✨<span class="lbl">پرسش AI</span>';
 b.onclick=openAi;document.body.appendChild(b);
}
window.tqAiOpen=openAi;window.tqAiClose=closeAi;
window.tqAiRender=function(){openAi();}; /* legacy section road -> overlay */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountFab);
else mountFab();
})();
