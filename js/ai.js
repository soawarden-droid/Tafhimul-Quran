/* دارالحفاظ تفهیم القرآن — پرسش AI assistant overlay (v81 beautiful AI redesign; v80 small draggable
   ✨ icon, hides under sheets/modals; v76 Hanafi fiqh; v75 clean student view).
   Floating ✨ icon (home + chat) -> full-screen AI chat. Back / Android
   back / swipe-down closes, returning to the exact previous screen.
   Account required. Key paste only مدیر مدرسه/admin, inside overlay.
   History lives on this phone only. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fa=n=>String(n).replace(/[0-9]/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
function token(){try{return localStorage.getItem('tq-token')||'';}catch(e){return'';}}
let S={ready:null,role:'member',remaining:null,limit:15,busy:false,loaded:false,open:false,keyOpen:false,uid:0,pending:null,error:null,ctl:null};
/* v72: AI history belongs to ONE account on this phone. No uid yet =
   show nothing; legacy unkeyed history is deleted, never shown to next account. */
function histKey(){return S.uid?'tq-ai-hist-u'+S.uid:null;} /* only server-confirmed uid this session */
function hist(){try{localStorage.removeItem('tq-ai-hist');const k=histKey();return k?JSON.parse(localStorage.getItem(k)||'[]'):[];}catch(e){return[];}}
function saveHist(h){try{const k=histKey();if(k)localStorage.setItem(k,JSON.stringify(h.slice(-30)));}catch(e){}}
async function api(body,timeout,signal){
 const ctl=new AbortController();const to=setTimeout(()=>ctl.abort(),timeout||45000);
 if(signal){if(signal.aborted)ctl.abort();else signal.addEventListener('abort',()=>ctl.abort(),{once:true});}
 try{const r=await fetch('api/ai',{method:'POST',signal:ctl.signal,
  headers:{'Content-Type':'application/json','Authorization':'Bearer '+token()},
  body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));return{status:r.status,j};}
 finally{clearTimeout(to);}}
const CSS=`
/* v80: small 44px draggable icon; never above a sheet/modal/call/AI screen */
#tqAiFab{position:fixed;left:12px;bottom:calc(92px + env(safe-area-inset-bottom));z-index:95;
 width:44px;height:44px;border-radius:50%;border:1.5px solid #f0dca8;cursor:grab;padding:0;
 background:linear-gradient(145deg,#e9cd85,#b98f3e);color:#07201a;font-size:19px;line-height:1;
 box-shadow:0 8px 22px #0009;display:grid;place-items:center;font-family:inherit;
 touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
 -webkit-tap-highlight-color:transparent;transition:transform .15s,opacity .15s}
#tqAiFab:active{transform:scale(.94)}
#tqAiFab.dragging{cursor:grabbing;transform:scale(1.08);transition:none;opacity:.95}
#tqAiFab .lbl{position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);pointer-events:none;
 background:#07201a;color:#e8cf96;border:1px solid #c9a45c88;border-radius:99px;
 font-size:9px;font-weight:800;padding:0 6px;line-height:1.7;white-space:nowrap}
body:has(.tc-sheetwrap) #tqAiFab,body:has(.tqpopwrap) #tqAiFab,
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
.tqai-send:disabled{opacity:.5}
.tqai-send.stop{background:#7f1d1d;color:#fff;font-size:15px}
.tqai-a a{color:#e8cf96;text-decoration:underline;text-underline-offset:3px;word-break:break-word}
.tqai-src{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}
.tqai-src a,.tqai-src span{background:#14532d55;border:1px solid #c9a45c55;color:#f0dca8;
 border-radius:99px;padding:3px 11px;font-size:11.5px;font-weight:700;text-decoration:none}
.tqai-src .lesson{background:#c9a45c22}
.tqai-dots{display:inline-flex;gap:4px;vertical-align:middle;margin-inline-start:6px}
.tqai-dots i{width:7px;height:7px;border-radius:50%;background:#e8cf96;animation:tqaiDot 1.1s infinite}
.tqai-dots i:nth-child(2){animation-delay:.18s}.tqai-dots i:nth-child(3){animation-delay:.36s}
@keyframes tqaiDot{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}
.tqai-err{background:#7f1d1d33;border:1px solid #fca5a566;color:#fecaca}
.tqai-fatwa{color:#7d927f;font-size:10.5px;margin:-2px 0 6px}
.tqai-hint{text-align:center;color:#7d927f;font-size:10.5px;margin-top:5px}
#tqAiOverlay{background:radial-gradient(700px 420px at 85% -80px,#c9a45c2e,transparent 60%),radial-gradient(640px 520px at 10% 110%,#14532d55,transparent 60%),linear-gradient(180deg,#071f17,#04120d)}
.tqai-top{border-bottom:1px solid #ffffff14;background:#071f17cc;padding-top:calc(12px + env(safe-area-inset-top));padding-bottom:12px}
.tqai-back{background:#ffffff0d;border:1px solid #ffffff1f;color:#f3efe4;border-radius:99px;padding:8px 15px;backdrop-filter:blur(10px)}
.tqai-orb{width:34px;height:34px;flex:0 0 34px;border-radius:50%;display:grid;place-items:center;font-size:16px;color:#07201a;background:radial-gradient(circle at 32% 28%,#fff3cf,#e3c47c 45%,#9a742f);box-shadow:0 0 0 5px #c9a45c1f,0 8px 22px #0009}
.tqai-title{text-align:right}.tqai-title b{font-size:16px;color:#fff}.tqai-title span{color:#a9c2ae}
.tqai-keybtn{background:#ffffff0d;border:1px solid #ffffff1f}
.tqai-body{padding:18px 16px 12px}
.tqai-hero{text-align:center;padding:26px 8px 8px}
.tqai-hero .bigorb{width:76px;height:76px;margin:0 auto 16px;border-radius:50%;display:grid;place-items:center;font-size:34px;color:#07201a;background:radial-gradient(circle at 32% 26%,#fff8dd,#ecd28f 42%,#a87f35 78%);box-shadow:0 0 0 12px #c9a45c14,0 0 70px #c9a45c55,0 20px 44px #000a;animation:tqaiFloat 4.5s ease-in-out infinite}
@keyframes tqaiFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.tqai-hero h2{margin:0;color:#fff;font-size:23px;line-height:1.6;font-weight:800}
.tqai-hero p{margin:6px auto 0;color:#a9c2ae;font-size:13.5px;line-height:1.9;max-width:330px}
.tqai-cards{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:20px 0 6px}
.tqai-cards button{text-align:right;background:linear-gradient(160deg,#ffffff10,#ffffff05);border:1px solid #ffffff1a;border-radius:20px;padding:15px 14px;color:#f3efe4;font:inherit;cursor:pointer;backdrop-filter:blur(8px);transition:transform .15s,border-color .15s}
.tqai-cards button:active{transform:scale(.97);border-color:#c9a45c88}
.tqai-cards .ic{font-size:21px;display:block;margin-bottom:8px}
.tqai-cards b{display:block;font-size:14px;line-height:1.7}
.tqai-cards span{display:block;color:#93ad99;font-size:11.5px;line-height:1.7;margin-top:2px}
.tqai-msg{border-radius:22px;padding:12px 16px;font-size:15px;box-shadow:0 10px 26px #0006;animation:tqaiMsg .25s ease}
@keyframes tqaiMsg{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.tqai-q{background:linear-gradient(145deg,#2e7d5b,#14532d);border:1px solid #ffffff22}
.tqai-a{background:#ffffff0a;border:1px solid #ffffff17;backdrop-filter:blur(8px)}
.tqai-foot{background:linear-gradient(180deg,transparent,#04120df2 30%);border-top:0;padding-top:14px}
.tqai-composer{background:#ffffff0d;border:1px solid #ffffff24;border-radius:28px;padding:6px;backdrop-filter:blur(16px);box-shadow:0 18px 44px #000a;align-items:center}
.tqai-composer textarea{background:transparent;border:0;padding:10px 14px;min-height:42px}
.tqai-composer textarea:focus{outline:none}
.tqai-composer:focus-within{border-color:#c9a45c99}
.tqai-send{flex-basis:44px;width:44px;height:44px;font-size:18px}
.tqai-acts button{background:#ffffff08;border:1px solid #ffffff1a;color:#d8c690;padding:5px 13px}
.tqai-src a,.tqai-src span{background:#c9a45c17;border:1px solid #c9a45c44}
@media(max-width:360px){.tqai-cards{grid-template-columns:1fr 1fr}.tqai-hero h2{font-size:20px}}
`;
const isMgr=()=>S.role==='manager'||S.role==='admin';
function toast(m){if(window.tqToast)tqToast(m);}
function richText(a){
 let t=esc(a);
 t=t.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g,(m,txt,url)=>
  '<a href="'+url+'" target="_blank" rel="noopener">📚 '+txt+'</a>');
 t=t.replace(/(^|[^"'>])(https?:\/\/[^\s<]+)/g,(m,pre,url)=>{
  const label=url.includes('shamela.ws')?'📚 منبع در شاملة':'🔗 پیوند';
  return pre+'<a href="'+url+'" target="_blank" rel="noopener">'+label+'</a>';});
 t=t.replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>');
 return t;}
function chipsHtml(m){
 const src=(m.sources||[]).map(x=>x.url
  ?'<a href="'+esc(x.url)+'" target="_blank" rel="noopener">📚 '+esc(x.dari||x.title||'شاملة')+'</a>'
  :'<span>📚 '+esc(x.dari||x.title||'شاملة')+'</span>').join('');
 const les=(m.lessons||[]).map(x=>'<span class="lesson">📖 درس: '+esc(typeof x==='string'?x:(x.title||''))+'</span>').join('');
 return (src||les)?'<div class="tqai-src">'+src+les+'</div>':'';}
function msgHtml(m,i,last){
 return `<div class="tqai-msg tqai-q" dir="auto">${esc(m.q)}</div>
 <div class="tqai-msg tqai-a" dir="auto">${richText(m.a)}</div>
 ${chipsHtml(m)}<div class="tqai-fatwa">یادگیری است، فتوا نیست.</div>
 <div class="tqai-acts"><button data-copy="${i}">📋 کاپی</button><button data-share="${i}">📤 اشتراک</button>${last&&!S.busy?`<button data-regen="${i}">🔄 جواب تازه</button>`:''}</div>`;}
function keyHtml(){
 if(!isMgr()||!S.keyOpen)return'';
 return `<div class="tqai-key"><b>🔑 تنظیمات پرسش AI</b>
  <p>فقط مدیر مدرسه / ادمین. کلید رمزگذاری می‌شود، هیچ شاگردی آن را نمی‌بیند. در چت نفرستید.</p>
  <input id="tqAiKey" type="password" autocomplete="off" placeholder="AIza… کلید را بچسپانید">
  <button id="tqAiSaveKey">ذخیرهٔ کلید ✓</button>
  ${S.ready?'<button id="tqAiRemoveKey" class="ghost">حذف کلید</button>':''}
  <p style="margin-top:11px">حد عادلانهٔ هر شاگرد در روز (۱ تا ۱۰۰):</p>
  <input id="tqAiLimit" type="number" min="1" max="100" value="${S.limit}" style="text-align:center">
  <button id="tqAiSaveLimit" class="ghost">ذخیرهٔ حد ✓</button></div>`;
}
function render(opts){
 const ov=document.getElementById('tqAiOverlay');if(!ov)return;
 const draft=(opts&&opts.clearDraft)?'':((ov.querySelector('#tqAiQ')||{}).value||'');
 const h=hist();
 ov.innerHTML=`<style>${CSS}</style>
 <div class="tqai-top" id="tqAiTop">
  <button class="tqai-back" id="tqAiBack">برگشت ›</button>
  <div class="tqai-orb">✨</div><div class="tqai-title"><b>پرسش AI</b><span>${S.remaining!==null?'ماندهٔ امروز '+fa(S.remaining):''}</span></div>
  ${isMgr()?'<button class="tqai-keybtn" id="tqAiKeyToggle" aria-label="تنظیمات پرسش AI">🔑</button>':'<span style="flex:0 0 38px"></span>'}
 </div>
 <div class="tqai-body" id="tqAiBody">
  ${keyHtml()}
  ${h.length?'':`<div class="tqai-hero"><div class="bigorb">✨</div><h2>سلام 🌙</h2><p>سؤال دینی یا درسی بپرسید — جواب ساده، با منبع قرآن و حدیث.</p></div>`}
  ${S.ready===false&&!isMgr()?`<div class="tqai-note">🌙 پرسش هنوز آماده نیست.</div>`:''}
  ${h.length?`<div class="tqai-chips">
   <button data-q="معنای سورهٔ فاتحه به زبان ساده چیست؟">معنای فاتحه</button>
   <button data-q="فضیلت نماز جماعت با حدیث صحیح چیست؟">فضیلت نماز جماعت</button>
   <button data-q="What does the Quran say about patience?">Patience in Quran</button>
  </div>`:`<div class="tqai-cards">
   <button data-q="معنای سورهٔ فاتحه به زبان ساده چیست؟"><span class="ic">📖</span><b>معنای فاتحه</b><span>به زبان ساده</span></button>
   <button data-q="فضیلت نماز جماعت با حدیث صحیح چیست؟"><span class="ic">🕌</span><b>نماز جماعت</b><span>با حدیث صحیح</span></button>
   <button data-q="حکم نماز وتر به مذهب حنفی چیست؟"><span class="ic">⚖️</span><b>حکم نماز وتر</b><span>به مذهب حنفی</span></button>
   <button data-q="What does the Quran say about patience?"><span class="ic">🌿</span><b>Patience</b><span>In the Quran</span></button>
  </div>`}
  <div id="tqAiList">${h.map((m,i)=>msgHtml(m,i,i===h.length-1)).join('')}
  ${S.pending?`<div class="tqai-msg tqai-q" dir="auto">${esc(S.pending)}</div>
   <div class="tqai-msg tqai-a tqai-typing" dir="auto">📚 در شاملة و درس‌ها می‌گردم<span class="tqai-dots"><i></i><i></i><i></i></span></div>`:''}
  ${S.error?`<div class="tqai-msg tqai-q" dir="auto">${esc(S.error.q)}</div>
   <div class="tqai-msg tqai-a tqai-err" dir="auto">${esc(S.error.msg)}</div>
   <div class="tqai-acts"><button id="tqAiRetry">🔄 دوباره کوشش</button></div>`:''}
  </div>
  ${h.length?'<div class="tqai-acts"><button id="tqAiClear">🗑 پاک کردن تاریخچهٔ این تلفن</button></div>':''}
 </div>
 <div class="tqai-foot"><div class="tqai-composer">
  <textarea id="tqAiQ" maxlength="2000" rows="1" enterkeyhint="send" placeholder="سؤال خود را بنویسید…"></textarea>
  <button class="tqai-send${S.busy?' stop':''}" id="tqAiSend" aria-label="${S.busy?'متوقف کن':'بپرس'}">${S.busy?'⏹':'✨'}</button>
 </div><div class="tqai-hint">Enter = فرستادن · Shift+Enter = خط تازه</div></div>`;
 const box=ov.querySelector('#tqAiQ');box.value=draft;
 box.addEventListener('input',()=>{box.style.height='auto';box.style.height=Math.min(120,box.scrollHeight)+'px';});
 ov.querySelector('#tqAiBack').onclick=closeAi;
 const kt=ov.querySelector('#tqAiKeyToggle');if(kt)kt.onclick=()=>{S.keyOpen=!S.keyOpen;render();};
 // swipe down on header closes
 const top=ov.querySelector('#tqAiTop');let y0=null;
 top.addEventListener('touchstart',e=>{y0=e.touches[0].clientY;},{passive:true});
 top.addEventListener('touchmove',e=>{if(y0!==null&&e.touches[0].clientY-y0>80){y0=null;closeAi();}},{passive:true});
 ov.querySelectorAll('.tqai-chips button,.tqai-cards button').forEach(b=>b.onclick=()=>ask(b.dataset.q));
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
 if(slim)slim.onclick=async()=>{const n=Math.min(100,Math.max(1,parseInt(ov.querySelector('#tqAiLimit').value,10)||15));
  try{const{status,j}=await api({action:'set_limit',limit:n});
   if(status===200){S.limit=j.limit;toast('حد روزانه ذخیره شد ✓');}else toast(j.message||'ذخیره نشد');
  }catch(e){toast('انترنت ضعیف است');}render();};
 const rem=ov.querySelector('#tqAiRemoveKey');
 if(rem)rem.onclick=async()=>{try{await api({action:'remove_key'});S.ready=false;}catch(e){}render();};
 ov.querySelector('#tqAiSend').onclick=()=>{if(S.busy){if(S.ctl)S.ctl.abort();}else ask();};
 box.addEventListener('keydown',e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!S.busy)ask();}});
 ov.querySelectorAll('[data-regen]').forEach(b=>b.onclick=()=>{
  const m=hist()[+b.dataset.regen];if(m)ask(m.q,{replace:+b.dataset.regen});});
 const retry=ov.querySelector('#tqAiRetry');
 if(retry)retry.onclick=()=>{const q=S.error&&S.error.q;S.error=null;if(q)ask(q);};
 const body=ov.querySelector('#tqAiBody');body.scrollTop=body.scrollHeight;
}
async function ask(qOverride,opts){
 if(S.busy)return;
 const ov=document.getElementById('tqAiOverlay');if(!ov)return;
 const q=String(qOverride||ov.querySelector('#tqAiQ').value||'').trim();
 if(!q){toast('سؤال خود را بنویسید ✨');return;}
 if(!token()){toast('برای پرسش، اول حساب بسازید و وارد شوید');closeAiDom(true);if(window.openChat)openChat();return;}
 /* ChatGPT feel: form clears INSTANTLY, question becomes a bubble,
    thinking dots show, input is free for the next question. */
 S.busy=true;S.pending=q;S.error=null;S.ctl=new AbortController();
 render({clearDraft:true});
 const history=hist().slice(-3).flatMap(m=>[{role:'user',text:m.q},{role:'model',text:m.a}]);
 try{
  const{status,j}=await api({action:'ask',question:q,history},60000,S.ctl.signal);
  S.busy=false;S.pending=null;S.ctl=null;
  if(status===200&&j.answer){
   const entry={q,a:j.answer,at:Date.now(),sources:j.sources||[],lessons:j.lessons||[]};
   const h=hist();
   if(opts&&typeof opts.replace==='number'&&h[opts.replace])h[opts.replace]=entry;else h.push(entry);
   saveHist(h);
   if(typeof j.remaining==='number')S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.ready=true;
   render({clearDraft:true});focusBox();return;
  }
  if(status===503)S.ready=false;
  S.error={q,msg:j.message||'جواب نیامد — دوباره کوشش کنید 🔄'};
 }catch(e){
  const stopped=e&&(e.name==='AbortError');
  S.busy=false;S.pending=null;S.ctl=null;
  S.error={q,msg:stopped?'⏹ متوقف شد.':'انترنت ضعیف است — دوباره کوشش کنید 🔄'};
 }
 render({clearDraft:true});focusBox();
}
function focusBox(){const b=document.querySelector('#tqAiQ');
 if(b&&window.matchMedia&&matchMedia('(pointer:fine)').matches)b.focus();}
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
 if(window.visualViewport&&!ov._vv){ov._vv=1;
  const fit=()=>{const o=document.getElementById('tqAiOverlay');
   if(o)o.style.height=window.visualViewport.height+'px';};
  window.visualViewport.addEventListener('resize',fit);fit();}
 if(window.tqNavPush)tqNavPush('ai',()=>closeAiDom(false));
 if(window.tqPing)tqPing('ai');
 render();
 if(!token()){S.ready=null;S.role='member';S.keyOpen=false;S.loaded=true;render();return;}
 try{const{status,j}=await api({action:'status'},15000);
  if(status===200){S.ready=!!j.ready;S.role=j.role||'member';if(j.uid){S.uid=j.uid;try{localStorage.setItem('tq-uid',String(j.uid));}catch(e){}}S.remaining=j.remaining;if(j.limit)S.limit=j.limit;S.loaded=true;
   S.keyOpen=isMgr()&&!S.ready; /* settings auto-open only مدیر/ادمین when not ready */}
  else if(status===401){S.loaded=true;S.role='member';S.keyOpen=false;}
 }catch(e){S.loaded=true;S.keyOpen=false;}
 if(S.open)render();
}
/* v80 drag: pointer events (touch + mouse), tap opens, drag only moves.
   Position remembered per device as a fraction, clamped in viewport. */
const FAB_KEY='tq-ai-fab-pos';
function fabMoved(dx,dy){return dx*dx+dy*dy>36;} /* >6px = drag, not tap */
function fabClamp(x,y,w,h,vw,vh,ins){ins=ins||{};const m=8;
 const minX=m+(ins.l||0),minY=m+(ins.t||0);
 const maxX=Math.max(minX,vw-w-m-(ins.r||0));
 const maxY=Math.max(minY,vh-h-m-6-(ins.b||0)); /* 6px for the tiny label */
 return{x:Math.min(Math.max(x,minX),maxX),y:Math.min(Math.max(y,minY),maxY)};}
function safeInsets(){try{const p=document.createElement('div');
 p.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
 document.body.appendChild(p);const c=getComputedStyle(p);
 const v={t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,
  b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0};
 p.remove();return v;}catch(e){return{t:0,r:0,b:0,l:0};}}
function placeFab(b,x,y){
 const p=fabClamp(x,y,b.offsetWidth||44,b.offsetHeight||44,
  window.innerWidth,window.innerHeight,safeInsets());
 b.style.left=p.x+'px';b.style.top=p.y+'px';b.style.bottom='auto';return p;}
function loadFab(){try{const p=JSON.parse(localStorage.getItem(FAB_KEY)||'null');
 if(p&&isFinite(p.fx)&&isFinite(p.fy))return{fx:Math.min(1,Math.max(0,p.fx)),fy:Math.min(1,Math.max(0,p.fy))};
 }catch(e){}return null;}
function placeFabFrac(b,p){
 placeFab(b,p.fx*Math.max(0,window.innerWidth-(b.offsetWidth||44)),
  p.fy*Math.max(0,window.innerHeight-(b.offsetHeight||44)));}
function saveFab(b){try{const r=b.getBoundingClientRect();
 localStorage.setItem(FAB_KEY,JSON.stringify({
  fx:r.left/Math.max(1,window.innerWidth-r.width),
  fy:r.top/Math.max(1,window.innerHeight-r.height)}));}catch(e){}}
function mountFab(){
 if(document.getElementById('tqAiFab'))return;
 const st=document.createElement('style');st.textContent=CSS;document.head.appendChild(st);
 const b=document.createElement('button');b.id='tqAiFab';
 b.setAttribute('aria-label','پرسش AI — دستیار');
 b.innerHTML='✨<span class="lbl">پرسش</span>';
 document.body.appendChild(b);
 const saved=loadFab();if(saved)placeFabFrac(b,saved);
 let drag=null,suppressClick=0;
 b.addEventListener('pointerdown',e=>{
  if(e.button!==undefined&&e.button>0)return;
  const r=b.getBoundingClientRect();
  drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:r.left,oy:r.top,moved:false};
  try{b.setPointerCapture(e.pointerId);}catch(err){}
  e.preventDefault();});
 b.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;
  if(!drag.moved&&fabMoved(dx,dy)){drag.moved=true;b.classList.add('dragging');}
  if(drag.moved){placeFab(b,drag.ox+dx,drag.oy+dy);e.preventDefault();}});
 const endDrag=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const wasDrag=drag.moved;drag=null;b.classList.remove('dragging');
  suppressClick=Date.now()+400; /* the click after pointerup must not reopen */
  if(wasDrag)saveFab(b);
  else if(e.type==='pointerup')openAi();};
 b.addEventListener('pointerup',endDrag);
 b.addEventListener('pointercancel',endDrag);
 b.addEventListener('click',e=>{ /* keyboard Enter/Space only */
  if(Date.now()<suppressClick)return;if(e.detail===0)openAi();});
 b.addEventListener('contextmenu',e=>e.preventDefault());
 const reclamp=()=>{const p=loadFab();
  if(p)placeFabFrac(b,p);
  else if(b.style.left)placeFab(b,parseFloat(b.style.left)||12,parseFloat(b.style.top)||12);};
 addEventListener('resize',reclamp);
 addEventListener('orientationchange',reclamp);
}
window.__tqAiFab={clamp:fabClamp,moved:fabMoved};
window.tqAiOpen=openAi;window.tqAiClose=closeAi;
window.tqAiRender=function(){openAi();}; /* legacy section road -> overlay */
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountFab);
else mountFab();
})();
