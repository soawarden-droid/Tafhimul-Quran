// گفتگوی گروهی تفهیم القرآن — Dari UI
(function(){
const $=id=>document.getElementById(id);
let token=localStorage.getItem('tq-token')||'',me=null,groups=[],cur=null,msgs=[],lastId=0,pollT=null,replyTo=null,editId=null,members=[];
async function api(action,data={}){const r=await fetch('api/group',{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify({action,...data})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw Object.assign(new Error(j.error||r.status),{j});return j;}
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(t){const d=document.createElement('div');d.className='tq-toast';d.textContent=t;document.body.appendChild(d);setTimeout(()=>d.remove(),2600);}
window.openChat=async function(){document.getElementById('reader').innerHTML=`<div class="reader"><div class="in" id="chatIn"></div></div>`;
 if(token){try{me=(await api('me')).user;return groupList();}catch(e){token='';localStorage.removeItem('tq-token');}}
 authView();};
function authView(){$('chatIn').innerHTML=`<button class="btn ghost" onclick="closeR()">→ برگشت</button>
 <h1>💬 گفتگوی گروهی</h1><p class="muted">با ایمیل حساب بساز، گروه بساز یا با کد دعوت به گروه بپیوند و فکرهایت را شریک کن.</p>
 <div class="card" style="cursor:default"><input id="cName" placeholder="نام تو"><br><br>
 <input id="cEmail" type="email" placeholder="ایمیل" dir="ltr"><br><br>
 <input id="cPass" type="password" placeholder="رمز (حداقل ۸ حرف)"><br><br>
 <label class="muted">عکس پروفایل (اختیاری) <input id="cAvatar" type="file" accept="image/*"></label><br><br>
 <button class="btn" onclick="tqAuth('register')">حساب بساز</button>
 <button class="btn ghost" onclick="tqAuth('login')">وارد شو</button>
 <p class="muted">یادآوری صادقانه: تأیید ایمیل هنوز فعال نیست؛ ایمیل و رمزت کلید حسابت است، رمز قوی بگذار.</p></div>`;}
function fileData(f,max){return new Promise((res,rej)=>{if(!f)return res('');if(f.size>max)return rej(new Error('big'));
 const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(f);});}
window.tqAuth=async function(mode){try{const avatar=await fileData($('cAvatar').files[0],150000).catch(()=>{toast('عکس بزرگ است');return''});
 const j=await api(mode,{name:$('cName').value,email:$('cEmail').value,password:$('cPass').value,avatar});
 token=j.token;me=j.user;localStorage.setItem('tq-token',token);toast('خوش آمدی '+me.name);groupList();}
 catch(e){toast({'exists':'این ایمیل حساب دارد، وارد شو','wrong':'ایمیل یا رمز غلط است','bad':'ایمیل درست و رمز حداقل ۸ حرف بنویس','name':'نامت را بنویس','slow':'کمی صبر کن، بعد دوباره کوشش کن','db-not-set':'گفتگو هنوز وصل نشده است، کمی بعد دوباره کوشش کن','server':'مشکل سرور شد، کمی بعد دوباره کوشش کن'}[e.message]||'انترنت یا سرور مشکل دارد، دوباره کوشش کن');}};
async function groupList(){clearInterval(pollT);cur=null;
 try{groups=(await api('list_groups')).groups;}catch(e){toast('گروه‌ها نیامد');groups=[];}
 const invite=new URLSearchParams(location.search).get('join')||'';
 $('chatIn').innerHTML=`<button class="btn ghost" onclick="closeR()">→ برگشت</button>
 <h1>💬 گروه‌های من</h1><p class="muted">${me.avatar?`<img class="tq-av" src="${me.avatar}">`:''} ${esc(me.name)} · ${esc(me.email)}
 <button class="btn ghost" onclick="tqLogout()">خروج</button></p>
 <div class="card" style="cursor:default"><input id="gName" placeholder="نام گروه تازه"><br><br>
 <button class="btn" onclick="tqCreate()">＋ گروه بساز</button><br><br>
 <input id="gInvite" placeholder="کد دعوت" value="${esc(invite)}" dir="ltr"><br><br>
 <button class="btn ghost" onclick="tqJoin()">به گروه بپیوند</button></div>
 ${groups.map(g=>`<article class="card" onclick="tqOpen(${g.id})"><h2>👥 ${esc(g.name)}</h2>
 <div class="muted">${g.members} عضو ${g.last_id>g.seen_id?'· 🔴 پیام تازه':''}</div>
 <div class="point">${esc(String(g.last_body||'هنوز پیامی نیست').startsWith('data:')?'📎 پیام رسانه‌ای':String(g.last_body||'هنوز پیامی نیست').slice(0,90))}</div></article>`).join('')||'<p class="muted">هنوز گروهی نداری.</p>'}`;}
window.tqLogout=async()=>{try{await api('logout')}catch(e){}token='';me=null;localStorage.removeItem('tq-token');authView();};
window.tqCreate=async()=>{try{const g=(await api('create_group',{name:$('gName').value})).group;groups=(await api('list_groups')).groups;toast('گروه ساخته شد');tqOpen(g.id);}catch(e){toast(e.message==='name'?'نام گروه را بنویس':'گروه ساخته نشد، دوباره کوشش کن');}};
window.tqJoin=async()=>{try{const g=(await api('join',{invite:$('gInvite').value})).group;groups=(await api('list_groups')).groups;toast('به گروه پیوستی');tqOpen(g.id);}catch(e){toast(e.message==='invite'?'کد دعوت درست نیست':'پیوستن نشد، دوباره کوشش کن');}};
window.tqOpen=async function(id){cur=groups.find(g=>g.id==id)||{id,name:'گروه'};msgs=[];lastId=0;
 $('chatIn').innerHTML=`<div class="tq-head"><button class="btn ghost" onclick="tqBack()">→</button>
 <div><b>👥 ${esc(cur.name)}</b><div class="muted" id="tqSub">…</div></div>
 <button class="btn ghost" onclick="tqMembers()">اعضا</button></div>
 <div id="tqMsgs" class="tq-msgs"></div><div id="tqReply" class="muted"></div>
 <div class="tq-compose"><label class="btn ghost">📎<input id="tqFile" type="file" hidden onchange="tqAttach(this)"></label>
 <textarea id="tqText" rows="1" placeholder="پیام بنویس…" oninput="tqTyping()"></textarea>
 <button class="btn" onclick="tqSend()">بفرست</button></div>`;
 try{msgs=(await api('history',{group_id:id})).messages;lastId=msgs.at(-1)?.id||0;renderMsgs();
  const m=await api('members',{group_id:id});members=m.members;
  $('tqSub').textContent=members.length+' عضو';api('seen',{group_id:id,last_id:lastId});}catch(e){toast('پیام‌ها نیامد');}
 clearInterval(pollT);pollT=setInterval(poll,2500);};
window.tqBack=()=>groupList();
async function poll(){if(!cur)return;try{const j=await api('poll',{group_id:cur.id,after:lastId});
 const fresh=j.messages.filter(m=>!msgs.some(x=>x.id===m.id));
 if(fresh.length){msgs.push(...fresh);lastId=Math.max(lastId,...fresh.map(m=>m.id));renderMsgs(true);
  api('seen',{group_id:cur.id,last_id:lastId});}
 const typing=j.seen.filter(s=>s.user_id!=me.id&&new Date(s.typing_until)>new Date());
 const sub=$('tqSub');if(sub)sub.textContent=typing.length?'در حال نوشتن…':members.length+' عضو';
 }catch(e){}}
let typingAt=0;window.tqTyping=()=>{if(Date.now()-typingAt>4000&&cur){typingAt=Date.now();api('typing',{group_id:cur.id}).catch(()=>{});}};
function bodyHtml(m){if(m.deleted)return '<i class="muted">پیام حذف شد</i>';
 if(m.kind==='photo')return `<img class="tq-photo" src="${m.body}">`;
 if(m.kind==='voice')return `<audio controls src="${m.body}"></audio>`;
 if(m.kind==='file')return `<a href="${m.body}" download="file">📎 فایل را بگیر</a>`;
 return esc(m.body).replace(/\n/g,'<br>');}
function renderMsgs(keep){const box=$('tqMsgs');if(!box)return;const near=box.scrollHeight-box.scrollTop-box.clientHeight<160;
 box.innerHTML=msgs.map(m=>{const mine=m.sender==me.id;const reacts=(m.reactions||[]).map(r=>r.emoji).join(' ');
  const rep=m.reply_to?msgs.find(x=>x.id==m.reply_to):null;
  return `<div class="tq-b ${mine?'mine':''}" onclick="tqMenu(${m.id})">
  <div class="muted">${m.sender_avatar?`<img class="tq-av" src="${m.sender_avatar}">`:''} ${esc(m.sender_name)} · ${new Date(m.created_at).toLocaleTimeString('fa',{hour:'2-digit',minute:'2-digit'})}${m.edited?' · ویرایش شد':''}</div>
  ${rep?`<div class="point">↩ ${esc(String(rep.body).slice(0,70))}</div>`:''}<div>${bodyHtml(m)}</div>
  ${reacts?`<div>${reacts}</div>`:''}</div>`;}).join('')||'<p class="muted">اولین پیام را تو بنویس 🌙</p>';
 if(!keep||near)box.scrollTop=box.scrollHeight;}
window.tqSend=async function(){const t=$('tqText').value.trim();if(!t)return;
 try{if(editId){await api('edit',{group_id:cur.id,id:editId,body:t});const m=msgs.find(x=>x.id===editId);if(m){m.body=t;m.edited=true;}editId=null;renderMsgs(true);}
  else{const j=await api('send',{group_id:cur.id,body:t,reply_to:replyTo,cid:Date.now()+'-'+Math.random()});
   j.message.sender_name=me.name;j.message.sender_avatar=me.avatar;j.message.reactions=[];
   if(!msgs.some(x=>x.id===j.message.id))msgs.push(j.message);lastId=Math.max(lastId,j.message.id);renderMsgs();}
  $('tqText').value='';replyTo=null;$('tqReply').textContent='';}catch(e){toast('پیام نرفت');}};
window.tqAttach=async function(inp){const f=inp.files[0];if(!f)return;
 const kind=f.type.startsWith('image/')?'photo':f.type.startsWith('audio/')?'voice':'file';
 try{const data=await fileData(f,500000);const j=await api('send',{group_id:cur.id,body:data,kind,cid:Date.now()+'-'+Math.random()});
  j.message.sender_name=me.name;j.message.reactions=[];msgs.push(j.message);lastId=Math.max(lastId,j.message.id);renderMsgs();}
 catch(e){toast('فایل بزرگ است (حداکثر حدود نیم مگابایت)');}inp.value='';};
window.tqMenu=function(id){const m=msgs.find(x=>x.id===id);if(!m||m.deleted)return;const mine=m.sender==me.id;
 const acts=['❤️ واکنش','↩ پاسخ'];if(mine&&m.kind==='text')acts.push('✏️ ویرایش');if(mine)acts.push('🗑 حذف');
 if(!mine)acts.push('🚩 گزارش','⛔ بند کردن فرستنده');
 const pick=prompt(acts.map((a,i)=>(i+1)+'. '+a).join('\n')+'\nشماره را بنویس');const act=acts[+pick-1];if(!act)return;
 if(act.includes('واکنش'))api('react',{group_id:cur.id,id,emoji:'❤️'}).then(()=>{m.reactions=[...(m.reactions||[]),{emoji:'❤️',user_id:me.id}];renderMsgs(true);});
 if(act.includes('پاسخ')){replyTo=id;$('tqReply').textContent='↩ پاسخ به: '+String(m.body).slice(0,60);$('tqText').focus();}
 if(act.includes('ویرایش')){editId=id;$('tqText').value=m.body;$('tqText').focus();}
 if(act.includes('حذف')&&confirm('حذف شود؟'))api('delete',{group_id:cur.id,id}).then(()=>{m.deleted=true;m.body='';renderMsgs(true);});
 if(act.includes('گزارش'))api('report',{group_id:cur.id,id,reason:'user'}).then(()=>toast('گزارش ثبت شد'));
 if(act.includes('بند'))api('block',{group_id:cur.id,user_id:m.sender}).then(()=>{msgs=msgs.filter(x=>x.sender!=m.sender);renderMsgs(true);toast('بند شد');});};
window.tqMembers=async function(){const m=await api('members',{group_id:cur.id});members=m.members;
 const link=location.origin+location.pathname+'?join='+(cur.invite||'');
 alert('اعضا:\n'+members.map(x=>'• '+x.name+(x.role==='admin'?' (مدیر)':'')).join('\n')+
  (cur.invite?'\n\nکد دعوت: '+cur.invite+'\nلینک دعوت:\n'+link:''));
 if(m.role==='admin'){const name=prompt('مدیر هستی. برای بیرون کردن عضو نامش را بنویس، یا خالی بگذار'); 
  const u=members.find(x=>x.name===name&&x.id!=me.id);
  if(u&&confirm(u.name+' بیرون شود؟')){await api('remove_member',{group_id:cur.id,user_id:u.id});toast('بیرون شد');}}};
})();
