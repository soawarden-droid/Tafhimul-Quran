// تفهیم القرآن group messaging — separate tables tq_*, never Angi private chat.
const crypto=require('crypto');
const DB=()=> (process.env.TAFHIM_DB_URL||process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.POSTGRES_PRISMA_URL||process.env.NEON_DATABASE_URL||'').replace(/^psql\s+/,'').replace(/^['"]|['"]$/g,'');
async function sql(q,p=[]){const u=DB();if(!u)throw Object.assign(new Error('db-not-set'),{code:'DB_NOT_SET'});
 const url=new URL(u);const host=url.hostname.replace('-pooler','');url.searchParams.delete('channel_binding');
 const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Neon-Connection-String':url.toString(),'Content-Type':'application/json'},body:JSON.stringify({query:q,params:p})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('db '+r.status+' '+String(j.message||j.error||'').slice(0,200));return j.rows||[];}
let ready=false;
async function schema30(){
 await sql(`CREATE TABLE IF NOT EXISTS tq_p2p_hidden(user_id BIGINT NOT NULL,msg_id BIGINT NOT NULL,PRIMARY KEY(user_id,msg_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_dm_hidden(user_id BIGINT NOT NULL,msg_id BIGINT NOT NULL,PRIMARY KEY(user_id,msg_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_voice_calls(id BIGSERIAL PRIMARY KEY,caller BIGINT NOT NULL,callee BIGINT NOT NULL,status TEXT DEFAULT 'ringing',created_at TIMESTAMPTZ DEFAULT now(),answered_at TIMESTAMPTZ,ended_at TIMESTAMPTZ)`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_voice_signals(id BIGSERIAL PRIMARY KEY,call_id BIGINT NOT NULL,from_user BIGINT NOT NULL,to_user BIGINT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_voice_callee ON tq_voice_calls(callee,status,created_at DESC)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_voice_sig ON tq_voice_signals(call_id,to_user,id)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_p2p_msg_upd ON tq_p2p_messages(thread_id,updated_at)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_dm_msg_upd ON tq_dm_messages(thread_id,updated_at)`);
 await sql(`INSERT INTO tq_settings(k,v) VALUES('schema_v','30') ON CONFLICT(k) DO UPDATE SET v='30'`);}
async function schema31(){
 await sql(`ALTER TABLE tq_voice_calls ADD COLUMN IF NOT EXISTS end_reason TEXT DEFAULT ''`);
 await sql(`ALTER TABLE tq_voice_calls ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now()`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_voice_caller ON tq_voice_calls(caller,status,created_at DESC)`);
 await sql(`INSERT INTO tq_settings(k,v) VALUES('schema_v','31') ON CONFLICT(k) DO UPDATE SET v='31'`);}
async function schema32(){
 // v77 Hifz spaced review: sabaq returns 1/3/7/14/30 days, mistake ayahs
 // return every day until the student ticks them strong.
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_reviews(user_id BIGINT NOT NULL,item_key TEXT NOT NULL,kind TEXT NOT NULL,label_from TEXT DEFAULT '',label_to TEXT DEFAULT '',text TEXT DEFAULT '',source_day TEXT NOT NULL,step INT DEFAULT 0,due_day TEXT NOT NULL,strong BOOLEAN DEFAULT false,last_tick_day TEXT,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(user_id,item_key))`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_hifz_reviews_due ON tq_hifz_reviews(user_id,strong,due_day)`);
 await sql(`INSERT INTO tq_settings(k,v) VALUES('schema_v','32') ON CONFLICT(k) DO UPDATE SET v='32'`);}
async function schema33(){
 // v78 Islamic gifts: kind='gift' in private DM + manager thread (body is a
 // validated gift id, art is drawn client-side); profile shelf = up to 3 ids.
 await sql(`ALTER TABLE tq_users ADD COLUMN IF NOT EXISTS gift_shelf TEXT DEFAULT '[]'`);
 await sql(`INSERT INTO tq_settings(k,v) VALUES('schema_v','33') ON CONFLICT(k) DO UPDATE SET v='33'`);}
async function ensure(){if(ready)return;
 // Fast path (v25): schema already built -> ONE tiny check instead of ~40
 // sequential DDL round-trips on every cold start (that was the slow chat).
 try{const v=await sql(`SELECT v FROM tq_settings WHERE k='schema_v'`);
  if(v[0]&&v[0].v==='33'){ready=true;return;}
  if(v[0]&&v[0].v==='32'){await schema33();ready=true;return;}
  if(v[0]&&v[0].v==='31'){await schema32();await schema33();ready=true;return;}
  if(v[0]&&v[0].v==='30'){await schema31();await schema32();await schema33();ready=true;return;}
  if(v[0]&&v[0].v==='29'){await schema30();await schema31();await schema32();await schema33();ready=true;return;}}catch(e){/* first run: build below */}
 await sql(`CREATE TABLE IF NOT EXISTS tq_users(id BIGSERIAL PRIMARY KEY,email TEXT UNIQUE NOT NULL,pass TEXT NOT NULL,salt TEXT NOT NULL,name TEXT NOT NULL,avatar TEXT,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_sessions(th TEXT PRIMARY KEY,user_id BIGINT NOT NULL,expires TIMESTAMPTZ NOT NULL)`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_groups(id BIGSERIAL PRIMARY KEY,name TEXT NOT NULL,owner BIGINT NOT NULL,invite TEXT UNIQUE NOT NULL,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_members(group_id BIGINT NOT NULL,user_id BIGINT NOT NULL,role TEXT DEFAULT 'member',joined TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(group_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_messages(id BIGSERIAL PRIMARY KEY,group_id BIGINT NOT NULL,sender BIGINT NOT NULL,body TEXT NOT NULL,kind TEXT DEFAULT 'text',reply_to BIGINT,edited BOOLEAN DEFAULT false,deleted BOOLEAN DEFAULT false,cid TEXT,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE UNIQUE INDEX IF NOT EXISTS tq_msg_cid ON tq_messages(sender,cid) WHERE cid IS NOT NULL`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_reactions(msg_id BIGINT NOT NULL,user_id BIGINT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(msg_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_seen(group_id BIGINT NOT NULL,user_id BIGINT NOT NULL,last_id BIGINT DEFAULT 0,typing_until TIMESTAMPTZ,PRIMARY KEY(group_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_reports(id BIGSERIAL PRIMARY KEY,reporter BIGINT,msg_id BIGINT,reason TEXT,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_blocks(user_id BIGINT,blocked BIGINT,PRIMARY KEY(user_id,blocked))`);
 await sql(`ALTER TABLE tq_users ADD COLUMN IF NOT EXISTS bio TEXT DEFAULT ''`);
 await sql(`ALTER TABLE tq_users ADD COLUMN IF NOT EXISTS last_seen TIMESTAMPTZ DEFAULT now()`);
 await sql(`ALTER TABLE tq_groups ADD COLUMN IF NOT EXISTS description TEXT DEFAULT ''`);
 await sql(`ALTER TABLE tq_groups ADD COLUMN IF NOT EXISTS photo TEXT`);
 await sql(`ALTER TABLE tq_messages ADD COLUMN IF NOT EXISTS pinned BOOLEAN DEFAULT false`);
 await sql(`ALTER TABLE tq_messages ADD COLUMN IF NOT EXISTS forwarded BOOLEAN DEFAULT false`);
 await sql(`ALTER TABLE tq_messages ADD COLUMN IF NOT EXISTS meta TEXT DEFAULT ''`);
 await sql(`ALTER TABLE tq_messages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now()`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_hidden(user_id BIGINT,msg_id BIGINT,PRIMARY KEY(user_id,msg_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_calls(id BIGSERIAL PRIMARY KEY,group_id BIGINT NOT NULL,starter BIGINT NOT NULL,active BOOLEAN DEFAULT true,created_at TIMESTAMPTZ DEFAULT now(),ended_at TIMESTAMPTZ)`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_call_members(call_id BIGINT,user_id BIGINT,joined TIMESTAMPTZ DEFAULT now(),left_at TIMESTAMPTZ,PRIMARY KEY(call_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_call_signals(id BIGSERIAL PRIMARY KEY,call_id BIGINT NOT NULL,from_user BIGINT NOT NULL,to_user BIGINT NOT NULL,kind TEXT NOT NULL,payload TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_settings(k TEXT PRIMARY KEY,v TEXT)`);
 await sql(`ALTER TABLE tq_users ADD COLUMN IF NOT EXISTS username TEXT`);
 await sql(`ALTER TABLE tq_users ALTER COLUMN email DROP NOT NULL`);
 await sql(`CREATE UNIQUE INDEX IF NOT EXISTS tq_users_username ON tq_users(lower(username)) WHERE username IS NOT NULL`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_dm_threads(id BIGSERIAL PRIMARY KEY,user_id BIGINT UNIQUE NOT NULL,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_dm_messages(id BIGSERIAL PRIMARY KEY,thread_id BIGINT NOT NULL,sender BIGINT NOT NULL,from_owner BOOLEAN DEFAULT false,body TEXT NOT NULL,cid TEXT,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE UNIQUE INDEX IF NOT EXISTS tq_dm_cid ON tq_dm_messages(sender,cid) WHERE cid IS NOT NULL`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_dm_seen(thread_id BIGINT NOT NULL,who TEXT NOT NULL,last_id BIGINT DEFAULT 0,PRIMARY KEY(thread_id,who))`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS kind TEXT DEFAULT 'text'`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS meta TEXT DEFAULT ''`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS reply_to BIGINT`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS edited BOOLEAN DEFAULT false`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS deleted BOOLEAN DEFAULT false`);
 await sql(`ALTER TABLE tq_dm_messages ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT now()`);
 await sql(`ALTER TABLE tq_dm_seen ADD COLUMN IF NOT EXISTS typing_until TIMESTAMPTZ`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_dm_reactions(msg_id BIGINT NOT NULL,user_id BIGINT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(msg_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_claim_attempts(user_id BIGINT PRIMARY KEY,fails INT DEFAULT 0,locked_until TIMESTAMPTZ)`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_p2p_threads(id BIGSERIAL PRIMARY KEY,user_a BIGINT NOT NULL,user_b BIGINT NOT NULL,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now(),UNIQUE(user_a,user_b))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_p2p_messages(id BIGSERIAL PRIMARY KEY,thread_id BIGINT NOT NULL,sender BIGINT NOT NULL,body TEXT NOT NULL,kind TEXT DEFAULT 'text',meta TEXT DEFAULT '',reply_to BIGINT,edited BOOLEAN DEFAULT false,deleted BOOLEAN DEFAULT false,cid TEXT,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE UNIQUE INDEX IF NOT EXISTS tq_p2p_cid ON tq_p2p_messages(sender,cid) WHERE cid IS NOT NULL`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_p2p_reactions(msg_id BIGINT NOT NULL,user_id BIGINT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(msg_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_p2p_seen(thread_id BIGINT NOT NULL,user_id BIGINT NOT NULL,last_id BIGINT DEFAULT 0,typing_until TIMESTAMPTZ,PRIMARY KEY(thread_id,user_id))`);
 await sql(`ALTER TABLE tq_users ADD COLUMN IF NOT EXISTS username_changed_at TIMESTAMPTZ`);
 // Stage B channel (tq-v42): one madrasa broadcast channel.
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel(id INT PRIMARY KEY,handle TEXT UNIQUE NOT NULL,name TEXT NOT NULL,bio TEXT DEFAULT '',photo TEXT,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel_subs(user_id BIGINT PRIMARY KEY,muted BOOLEAN DEFAULT false,last_read BIGINT DEFAULT 0,joined TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel_admins(user_id BIGINT PRIMARY KEY,added_by BIGINT,added_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel_posts(id BIGSERIAL PRIMARY KEY,author BIGINT NOT NULL,body TEXT DEFAULT '',photo TEXT,pinned BOOLEAN DEFAULT false,deleted BOOLEAN DEFAULT false,edited BOOLEAN DEFAULT false,cid TEXT,created_at TIMESTAMPTZ DEFAULT now(),updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE UNIQUE INDEX IF NOT EXISTS tq_chpost_cid ON tq_channel_posts(author,cid) WHERE cid IS NOT NULL`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel_reactions(post_id BIGINT NOT NULL,user_id BIGINT NOT NULL,emoji TEXT NOT NULL,PRIMARY KEY(post_id,user_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_channel_views(post_id BIGINT NOT NULL,user_id BIGINT NOT NULL,PRIMARY KEY(post_id,user_id))`);
 await sql(`INSERT INTO tq_channel(id,handle,name,bio) VALUES(1,'tafhimul_quran','دارالحفاظ تفهیم القرآن','کانال رسمی دارالحفاظ تفهیم القرآن — اعلان‌ها و درس‌های کوتاه') ON CONFLICT(id) DO NOTHING`);
 // v55 speed indexes: thread/group/channel message lookups + sessions
 await sql(`CREATE INDEX IF NOT EXISTS tq_p2p_msg_thread ON tq_p2p_messages(thread_id,id)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_msg_group ON tq_messages(group_id,id)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_dm_msg_thread ON tq_dm_messages(thread_id,id)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_chpost_id ON tq_channel_posts(id) WHERE NOT deleted`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_sessions_user ON tq_sessions(user_id)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_users_email ON tq_users(lower(email)) WHERE email IS NOT NULL`);
 // v60 Hifz student/parent reporting (schema 29): private per-student
 // records, family link codes (hash only), parent read-only + encouragement,
 // manager class overview. Privacy enforced in every hifz_* action.
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_profiles(user_id BIGINT PRIMARY KEY,kind TEXT DEFAULT 'student',class_name TEXT DEFAULT '',updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_days(user_id BIGINT NOT NULL,day TEXT NOT NULL,sabaq_from TEXT DEFAULT '',sabaq_to TEXT DEFAULT '',sabaq_done BOOLEAN DEFAULT false,sabqi_from TEXT DEFAULT '',sabqi_to TEXT DEFAULT '',sabqi_done BOOLEAN DEFAULT false,manzil_from TEXT DEFAULT '',manzil_to TEXT DEFAULT '',manzil_done BOOLEAN DEFAULT false,mistakes TEXT DEFAULT '',teacher TEXT DEFAULT '',updated_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(user_id,day))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_pages(user_id BIGINT PRIMARY KEY,pages TEXT DEFAULT '',updated_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_family_codes(student_id BIGINT PRIMARY KEY,code_hash TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_family_links(parent_id BIGINT NOT NULL,student_id BIGINT NOT NULL,relation TEXT DEFAULT '',created_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(parent_id,student_id))`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_notes(id BIGSERIAL PRIMARY KEY,student_id BIGINT NOT NULL,author_id BIGINT NOT NULL,author_role TEXT DEFAULT 'parent',body TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now())`);
 await sql(`CREATE TABLE IF NOT EXISTS tq_hifz_acks(parent_id BIGINT NOT NULL,student_id BIGINT NOT NULL,day TEXT NOT NULL,created_at TIMESTAMPTZ DEFAULT now(),PRIMARY KEY(parent_id,student_id,day))`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_hifz_days_user ON tq_hifz_days(user_id,day DESC)`);
 await sql(`CREATE INDEX IF NOT EXISTS tq_family_student ON tq_family_links(student_id)`);
 await schema30();await schema31();await schema32();await schema33();
 ready=true;}
const hash=(s)=>crypto.createHash('sha256').update(s).digest('hex');
const passHash=(pw,salt)=>crypto.scryptSync(pw,salt,32).toString('hex');
const esc=s=>String(s||'').slice(0,4000);
const RESERVED=new Set(['tafhimulquran','admin','administrator','owner','support','tafhim','madrasa','system','root','help','official']);
const cleanUsername=v=>String(v||'').trim().replace(/^@/,'').toLowerCase();
const validUsername=u=>/^[a-z][a-z0-9_]{2,19}$/.test(u);
const validAvatar=v=>!v||(typeof v==='string'&&v.length<=82000&&/^data:image\/jpeg;base64,/.test(v));
async function usernameSuggestions(base){const out=[];const cands=[base+'1',base+'2',base+'_official',base+'_quran',base+'123',base+'_af',base+'7',base+'_student'];
 for(const c of cands){if(out.length>=4)break;if(!validUsername(c)||RESERVED.has(c))continue;
  if(!(await sql(`SELECT 1 FROM tq_users WHERE lower(username)=$1`,[c])).length)out.push(c);}return out;}
const GIFT_IDS=['rose','tulip','mirror','lantern','tasbih','rehal','crescent','dome','dates'];
const cleanGift=v=>GIFT_IDS.includes(String(v||''))?String(v):null;
function cleanGiftShelf(v){let a=v;if(typeof a==='string'){try{a=JSON.parse(a);}catch(e){a=[];}}
 if(!Array.isArray(a))return[];const out=[];
 for(const x of a){const g=cleanGift(x);if(g&&!out.includes(g))out.push(g);if(out.length>=3)break;}return out;}
const pubUser=u=>u?{id:u.id,name:u.name,username:u.username||null,avatar:u.avatar||null,bio:u.bio||'',last_seen:u.last_seen||null,gift_shelf:cleanGiftShelf(u.gift_shelf)}:null;
const rl=new Map();
function rate(k,limit,win){const now=Date.now();const a=(rl.get(k)||[]).filter(t=>now-t<win);if(a.length>=limit)return false;a.push(now);rl.set(k,a);return true;}
async function auth(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return null;
 const r=await sql(`SELECT u.id,u.email,u.username,u.name,u.avatar,u.bio,u.last_seen,u.username_changed_at,u.gift_shelf FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`,[hash(t)]);return r[0]||null;}
async function member(gid,uid){const r=await sql(`SELECT role FROM tq_members WHERE group_id=$1 AND user_id=$2`,[gid,uid]);return r[0]?.role||null;}

// Owner private inbox: public handle @tafhimulquran. One private thread per
// person; only that person and the claimed owner can read it. Owner is set by
// TAFHIM_OWNER_EMAIL env, or one-time claim code (only its SHA-256 hash is in
// code; Zain gives the code to his brother). After claim the code is dead.
const OWNER_HANDLE='@tafhimulquran',OWNER_NAME='عزت الله متواضع';
const OWNER_CLAIM_HASH='a7129ddf6f09dad2224d628cec9c940737af7e91afd6115d73b0fa5f6d13367a';
// v48: same shared manager code as private stats (hash only). First claim
// = مدیر مدرسه (brother), second claim = admin (Zain), later claims rejected.
const MANAGER_CODE_HASH='b1c8475c0587e6f8f6d6e4bb5de90eb6f4f5507e20a40da90be73a1e87a883db';
const verifyManagerCode=c=>{c=String(c||'').trim().toUpperCase();return c.length>=8&&crypto.timingSafeEqual(Buffer.from(hash(c)),Buffer.from(MANAGER_CODE_HASH));};
async function isAdminId(uid){return (await sql(`SELECT 1 FROM tq_channel_admins WHERE user_id=$1`,[uid])).length>0;}
async function roleFor(me){const oid=await ownerId(me);if(oid&&+oid===+me.id)return'manager';return await isAdminId(me.id)?'admin':'member';}
let _oidCache={v:null,at:0};
async function ownerId(me){
 if(Date.now()-_oidCache.at<30000)return _oidCache.v;
 const envEmail=(process.env.TAFHIM_OWNER_EMAIL||'').trim().toLowerCase();
 if(envEmail){const r=await sql(`SELECT id FROM tq_users WHERE email=$1`,[envEmail]);
  if(r[0]){await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[String(r[0].id)]);return +r[0].id;}}
 const r=await sql(`SELECT v FROM tq_settings WHERE k='owner_user_id'`);
 _oidCache={v:r[0]?+r[0].v:null,at:Date.now()};return _oidCache.v;}
async function dmThreadFor(uid){let t=(await sql(`SELECT * FROM tq_dm_threads WHERE user_id=$1`,[uid]))[0];
 if(!t)t=(await sql(`INSERT INTO tq_dm_threads(user_id) VALUES($1) ON CONFLICT(user_id) DO UPDATE SET updated_at=tq_dm_threads.updated_at RETURNING *`,[uid]))[0];
 return t;}
const MSG_COLS=`m.id,m.thread_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.cid,m.created_at,m.updated_at,u.name sender_name`;
async function dmMessages(tid,meId,after,since){
 const base=`SELECT ${MSG_COLS},m.from_owner,
  COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_dm_reactions WHERE msg_id=m.id),'[]') reactions
  FROM tq_dm_messages m JOIN tq_users u ON u.id=m.sender
  WHERE m.thread_id=$1 AND m.id NOT IN (SELECT msg_id FROM tq_dm_hidden WHERE user_id=$2)`;
 if(after){const[messages,changes]=await Promise.all([
   sql(base+` AND m.id>$3 ORDER BY m.id LIMIT 100`,[tid,meId,after]),
   sql(base+` AND m.id<=$3 AND m.updated_at>$4 ORDER BY m.updated_at LIMIT 60`,[tid,meId,after,since||new Date(Date.now()-15000).toISOString()])]);
  return{messages,changes};}
 const rows=await sql(base+` ORDER BY m.id DESC LIMIT 60`,[tid,meId]);
 return{messages:rows.reverse(),changes:[]};}
async function p2pThread(meId,otherId){const a=Math.min(+meId,+otherId),b=Math.max(+meId,+otherId);
 let t=(await sql(`SELECT * FROM tq_p2p_threads WHERE user_a=$1 AND user_b=$2`,[a,b]))[0];
 if(!t)t=(await sql(`INSERT INTO tq_p2p_threads(user_a,user_b) VALUES($1,$2) ON CONFLICT(user_a,user_b) DO UPDATE SET updated_at=tq_p2p_threads.updated_at RETURNING *`,[a,b]))[0];
 return t;}
async function p2pMessages(tid,meId,after,since){
 const base=`SELECT ${MSG_COLS},
  COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_p2p_reactions WHERE msg_id=m.id),'[]') reactions
  FROM tq_p2p_messages m JOIN tq_users u ON u.id=m.sender
  WHERE m.thread_id=$1 AND m.id NOT IN (SELECT msg_id FROM tq_p2p_hidden WHERE user_id=$2)`;
 if(after){const[messages,changes]=await Promise.all([
   sql(base+` AND m.id>$3 ORDER BY m.id LIMIT 100`,[tid,meId,after]),
   sql(base+` AND m.id<=$3 AND m.updated_at>$4 ORDER BY m.updated_at LIMIT 60`,[tid,meId,after,since||new Date(Date.now()-15000).toISOString()])]);
  return{messages,changes};}
 const rows=await sql(base+` ORDER BY m.id DESC LIMIT 60`,[tid,meId]);
 return{messages:rows.reverse(),changes:[]};}
// v65 voice call, same road as Angi: STUN always; TURN from env if set,
// else public OpenRelay TURN best-effort (shared creds can be limited).
function callIceServers(){
 const servers=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302','stun:stun.cloudflare.com:3478']}];
 const tu=String(process.env.TQ_TURN_URLS||process.env.ANGI_TURN_URLS||'').split(',').map(x=>x.trim()).filter(x=>/^turns?:/.test(x));
 const tun=process.env.TQ_TURN_USERNAME||process.env.ANGI_TURN_USERNAME;
 const tcr=process.env.TQ_TURN_CREDENTIAL||process.env.ANGI_TURN_CREDENTIAL;
 if(tu.length&&tun&&tcr){servers.push({urls:tu,username:tun,credential:tcr});return{iceServers:servers,turn:'own'};}
 servers.push({urls:['turn:openrelay.metered.ca:80','turn:openrelay.metered.ca:443','turns:openrelay.metered.ca:443?transport=tcp'],
  username:'openrelayproject',credential:'openrelayproject'});
 return{iceServers:servers,turn:'public-best-effort'};}
const PRESENCE_FRESH_SEC=75; // heartbeat 20s + stream touch: fresh = app open
async function callEntry(call,kind){
 // missed/busy/declined/ended entry in the p2p chat, once per call (cid)
 try{
  const thread=await p2pThread(call.caller,call.callee);
  const dur=call.answered_at?Math.max(0,Math.round((Date.now()-new Date(call.answered_at))/1000)):0;
  const label=kind==='missed'?'📞 تماس از دست رفت · Missed voice call'
   :kind==='offline'?'📞 تماس از دست رفت — آفلاین بود · Missed call (offline)'
   :kind==='busy'?'📞 تماس — مصروف بود · Busy'
   :kind==='declined'?'📞 تماس رد شد · Call declined'
   :'📞 تماس صوتی · Voice call'+(dur?' · '+Math.floor(dur/60)+':'+String(dur%60).padStart(2,'0'):'');
  await sql(`INSERT INTO tq_p2p_messages(thread_id,sender,body,kind,cid) VALUES($1,$2,$3,'system',$4)
   ON CONFLICT(sender,cid) WHERE cid IS NOT NULL DO NOTHING`,
   [thread.id,call.caller,label,'call-'+call.id]);
  await sql(`UPDATE tq_p2p_threads SET updated_at=now() WHERE id=$1`,[thread.id]);
 }catch(e){}}
async function expireStaleCalls(){
 try{
  const stale=await sql(`UPDATE tq_voice_calls SET status='missed',end_reason='timeout',ended_at=now(),updated_at=now()
   WHERE status='ringing' AND created_at<now()-interval '40 seconds' RETURNING *`);
  for(const c of stale)await callEntry(c,'missed');
  await sql(`UPDATE tq_voice_calls SET status='ended',end_reason='lost',ended_at=now(),updated_at=now()
   WHERE status='active' AND updated_at<now()-interval '180 seconds'`);
 }catch(e){}}
async function incomingCallFor(me){try{const r=await sql(`SELECT c.id,c.caller,c.created_at,u.name caller_name,u.username caller_username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END caller_avatar
 FROM tq_voice_calls c JOIN tq_users u ON u.id=c.caller
 WHERE c.callee=$1 AND c.status='ringing' AND c.created_at>now()-interval '45 seconds' ORDER BY c.id DESC LIMIT 1`,[me.id]);
 return r[0]||null;}catch(e){return null;}}
async function verifyPassword(uid,pw){const r=(await sql(`SELECT pass,salt FROM tq_users WHERE id=$1`,[uid]))[0];
 if(!r||!pw)return false;const h=passHash(String(pw),r.salt);
 return h.length===r.pass.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(r.pass));}
async function ownerCodeHash(){const r=await sql(`SELECT v FROM tq_settings WHERE k='owner_code_hash'`);
 return r[0]?r[0].v:null;}
async function verifyOwnerCode(code){code=String(code||'').trim().toUpperCase();if(code.length<8)return false;
 const stored=await ownerCodeHash();
 const envCode=(process.env.TAFHIM_OWNER_CODE||'').trim().toUpperCase();
 if(stored)return crypto.timingSafeEqual(Buffer.from(hash(code)),Buffer.from(stored));
 if(envCode)return code===envCode;
 return crypto.timingSafeEqual(Buffer.from(hash(code)),Buffer.from(OWNER_CLAIM_HASH));}

// v25 speed: one 'home' request returns groups + owner + directs together,
// queries in parallel, instead of 4 sequential phone round-trips.
async function groupsFor(me){return sql(`SELECT g.id,g.name,g.owner,g.invite,g.description,CASE WHEN length(COALESCE(g.photo,''))<24000 THEN g.photo ELSE NULL END photo,m.role,(SELECT count(*)::int FROM tq_members WHERE group_id=g.id) members,
   (SELECT count(*)::int FROM tq_members mm JOIN tq_users uu ON uu.id=mm.user_id WHERE mm.group_id=g.id AND uu.last_seen>now()-interval '45 seconds') online_count,
   (SELECT body FROM tq_messages WHERE group_id=g.id AND NOT deleted AND kind IN ('text','system') ORDER BY id DESC LIMIT 1) last_body,
   (SELECT kind FROM tq_messages WHERE group_id=g.id AND NOT deleted ORDER BY id DESC LIMIT 1) last_kind,
   (SELECT u2.name FROM tq_messages mm2 JOIN tq_users u2 ON u2.id=mm2.sender WHERE mm2.group_id=g.id AND NOT mm2.deleted ORDER BY mm2.id DESC LIMIT 1) last_sender,
   (SELECT created_at FROM tq_messages WHERE group_id=g.id ORDER BY id DESC LIMIT 1) last_at,
   (SELECT id FROM tq_calls WHERE group_id=g.id AND active AND created_at>now()-interval '2 hours' ORDER BY id DESC LIMIT 1) active_call_id,
   (SELECT count(*)::int FROM tq_messages WHERE group_id=g.id AND sender<>$1 AND id>COALESCE((SELECT last_id FROM tq_seen WHERE group_id=g.id AND user_id=$1),0)) unread
   FROM tq_groups g JOIN tq_members m ON m.group_id=g.id AND m.user_id=$1 ORDER BY last_at DESC NULLS LAST,g.id DESC`,[me.id]);}
async function directsFor(me){const rows=await sql(`SELECT t.id,t.updated_at,
    CASE WHEN t.user_a=$1 THEN t.user_b ELSE t.user_a END other_id,
    (SELECT CASE WHEN deleted THEN '' WHEN kind IN ('text','gift') THEN body ELSE '' END FROM tq_p2p_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_body,
    (SELECT kind FROM tq_p2p_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_kind,
    (SELECT sender FROM tq_p2p_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_sender,
    (SELECT created_at FROM tq_p2p_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_at,
    (SELECT count(*)::int FROM tq_p2p_messages m WHERE m.thread_id=t.id AND m.sender<>$1 AND m.id>COALESCE((SELECT last_id FROM tq_p2p_seen WHERE thread_id=t.id AND user_id=$1),0)) unread,
    u.id ou_id,u.name ou_name,u.username ou_username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END ou_avatar,u.bio ou_bio,u.last_seen ou_last_seen
    FROM tq_p2p_threads t JOIN tq_users u ON u.id=(CASE WHEN t.user_a=$1 THEN t.user_b ELSE t.user_a END)
    WHERE (t.user_a=$1 OR t.user_b=$1)
    AND EXISTS(SELECT 1 FROM tq_p2p_messages WHERE thread_id=t.id) ORDER BY last_at DESC NULLS LAST`,[me.id]);
 return rows.map(t=>({id:t.id,updated_at:t.updated_at,other_id:t.other_id,last_body:t.last_body,last_kind:t.last_kind,last_sender:t.last_sender,last_at:t.last_at,unread:t.unread,
  other:{id:t.ou_id,name:t.ou_name,username:t.ou_username,avatar:t.ou_avatar,bio:t.ou_bio||'',last_seen:t.ou_last_seen}}));}
async function ownerInfoFor(me){const oid=await ownerId(me),isOwner=!!(oid&&+oid===+me.id);
 const unreadQ=isOwner
  ?sql(`SELECT count(*)::int c FROM tq_dm_messages m WHERE NOT m.from_owner AND m.id>COALESCE((SELECT last_id FROM tq_dm_seen WHERE thread_id=m.thread_id AND who='owner'),0)`)
  :sql(`SELECT count(*)::int c FROM tq_dm_messages m JOIN tq_dm_threads t ON t.id=m.thread_id WHERE t.user_id=$1 AND m.from_owner AND m.id>COALESCE((SELECT last_id FROM tq_dm_seen WHERE thread_id=m.thread_id AND who='user'),0)`,[me.id]);
 const[ownerRows,unreadRows,admin]=await Promise.all([
  oid?sql(`SELECT id,name,username,CASE WHEN length(COALESCE(avatar,''))<24000 THEN avatar ELSE NULL END avatar,bio,last_seen FROM tq_users WHERE id=$1`,[oid]):Promise.resolve([]),
  unreadQ,isAdminId(me.id)]);
 return{handle:OWNER_HANDLE,owner_name:OWNER_NAME,claimed:!!oid,is_owner:isOwner,is_admin:admin,role:isOwner?'manager':(admin?'admin':'member'),owner:ownerRows[0]||null,unread:unreadRows[0].c};}

// ---- Stage B channel helpers ----
const CH_REACT=['🤲','❤️','👍'];
async function channelRow(){return (await sql(`SELECT * FROM tq_channel WHERE id=1`))[0];}
async function channelCanPost(me){const oid=await ownerId(me);
 if(oid&&+oid===+me.id)return true;
 return (await sql(`SELECT 1 FROM tq_channel_admins WHERE user_id=$1`,[me.id])).length>0;}
async function channelInfoFor(me,light){
 const[ch,oid]=await Promise.all([channelRow(),ownerId(me)]);
 if(oid&&!light){const n=(await sql(`SELECT count(*)::int c FROM tq_channel_posts`))[0].c;
  if(!n)await sql(`INSERT INTO tq_channel_posts(author,body,cid,pinned) VALUES($1,$2,'welcome-1',true) ON CONFLICT(author,cid) WHERE cid IS NOT NULL DO NOTHING`,
   [oid,'السلام علیکم و رحمت الله 🌙\nبه کانال رسمی دارالحفاظ تفهیم القرآن خوش آمدید.\nاعلان‌ها و درس‌های کوتاه این‌جا نشر می‌شود.']).catch(()=>{});}
 const[subRows,subsRows,lastRows,admin]=await Promise.all([
  sql(`SELECT *,(SELECT count(*)::int FROM tq_channel_posts WHERE NOT deleted AND id>last_read) unread_c FROM tq_channel_subs WHERE user_id=$1`,[me.id]),
  sql(`SELECT count(*)::int c FROM tq_channel_subs`),
  sql(`SELECT id,body,created_at FROM tq_channel_posts WHERE NOT deleted ORDER BY id DESC LIMIT 1`),
  isAdminId(me.id)]);
 const sub=subRows[0]||null,subs=subsRows[0].c,last=lastRows[0]||null;
 const unread=sub?(sub.unread_c||0):0;
 const isOwner=!!(oid&&+oid===+me.id);
 return{id:1,handle:ch.handle,name:ch.name,bio:ch.bio||'',photo:ch.photo||null,subscribers:subs,
  joined:!!sub,muted:!!(sub&&sub.muted),unread,can_post:isOwner||admin,
  is_owner:isOwner,is_admin:admin,owner_claimed:!!oid,
  last_body:last?(last.body||'📷 Photo'):'',last_at:last?last.created_at:null,last_post_id:last?last.id:null};}
async function channelPosts(me,limit){
 const posts=await sql(`SELECT p.id,p.author,p.body,p.photo,p.pinned,p.edited,p.created_at,p.updated_at,
  u.name author_name,
  (SELECT count(*)::int FROM tq_channel_views WHERE post_id=p.id) views,
  COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_channel_reactions WHERE post_id=p.id),'[]') reactions
  FROM tq_channel_posts p JOIN tq_users u ON u.id=p.author WHERE NOT p.deleted ORDER BY p.id DESC LIMIT $1`,[limit||50]);
 return posts.reverse();}

// ---- v60 Hifz reporting helpers ----
const HIFZ_DAY=/^\d{4}-\d{2}-\d{2}$/;
const hifzToday=()=>new Date(Date.now()+4.5*3600e3).toISOString().slice(0,10); // Asia/Kabul
function hifzDone(d){return d?['sabaq_done','sabqi_done','manzil_done'].filter(k=>d[k]).length:0;}
function hifzStreak(days){const m={};days.forEach(d=>m[d.day]=hifzDone(d));
 let s=0,cur=new Date(hifzToday()+'T12:00:00Z');
 if(!m[cur.toISOString().slice(0,10)])cur.setUTCDate(cur.getUTCDate()-1);
 while(m[cur.toISOString().slice(0,10)]){s++;cur.setUTCDate(cur.getUTCDate()-1);}return s;}

// ---- v77 spaced review (pure logic, unit-tested) ----
const REVIEW_INTERVALS=[1,3,7,14,30];
const normKey=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
function addDaysStr(day,n){const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);}
function splitMistakes(text){return String(text||'').split(/[,،;؛\n·]+/).map(x=>x.trim()).filter(x=>x.length>=2).slice(0,20);}
function reviewItemsFromDay(day,d){const out=[];
 if(d&&d.sabaq_done&&(String(d.sabaq_from||'').trim()||String(d.sabaq_to||'').trim()))
  out.push({item_key:'sabaq:'+normKey(d.sabaq_from)+'|'+normKey(d.sabaq_to),kind:'sabaq',
   label_from:String(d.sabaq_from||'').slice(0,80),label_to:String(d.sabaq_to||'').slice(0,80),text:'',
   source_day:day,step:0,due_day:addDaysStr(day,REVIEW_INTERVALS[0]),strong:false});
 for(const m of splitMistakes(d&&d.mistakes))
  out.push({item_key:'mistake:'+normKey(m),kind:'mistake',label_from:'',label_to:'',text:m.slice(0,160),
   source_day:day,step:0,due_day:addDaysStr(day,1),strong:false});
 return out;}
function nextReview(item,today,strong){ // tick: strong advances, weak returns tomorrow
 if(!strong)return{step:item.step||0,due_day:addDaysStr(today,1),strong:false};
 if(item.kind==='mistake')return{step:item.step||0,due_day:item.due_day,strong:true};
 const step=(item.step||0)+1;
 if(step>=REVIEW_INTERVALS.length)return{step,due_day:item.due_day,strong:true};
 const planned=addDaysStr(item.source_day,REVIEW_INTERVALS[step]);
 return{step,due_day:planned>today?planned:addDaysStr(today,1),strong:false};}
async function ensureReviews(uid){ // backfill from saved days, never duplicates/resets
 const days=await sql(`SELECT * FROM tq_hifz_days WHERE user_id=$1 AND day>=$2 ORDER BY day LIMIT 120`,
  [uid,addDaysStr(hifzToday(),-120)]);
 for(const d of days)for(const it of reviewItemsFromDay(d.day,d))
  await sql(`INSERT INTO tq_hifz_reviews(user_id,item_key,kind,label_from,label_to,text,source_day,step,due_day,strong)
   VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,false) ON CONFLICT(user_id,item_key) DO NOTHING`,
   [uid,it.item_key,it.kind,it.label_from,it.label_to,it.text,it.source_day,it.step,it.due_day]);}
async function reviewsFor(uid){await ensureReviews(uid);
 return sql(`SELECT item_key,kind,label_from,label_to,text,source_day,step,due_day,strong,last_tick_day,updated_at
  FROM tq_hifz_reviews WHERE user_id=$1 ORDER BY strong,due_day,source_day LIMIT 300`,[uid]);}
function reviewSummary(reviews,today){const open=(reviews||[]).filter(r=>!r.strong);
 const due=open.filter(r=>r.due_day<=today);
 return{review_due:due.length,review_open:open.length,
  review_due_list:due.slice(0,10),review_next:open.length?open.map(r=>r.due_day).sort()[0]:null};}
async function hifzSummary(uid){
 const[days,pagesRows,userRows,reviews]=await Promise.all([
  sql(`SELECT * FROM tq_hifz_days WHERE user_id=$1 ORDER BY day DESC LIMIT 90`,[uid]),
  sql(`SELECT pages,updated_at FROM tq_hifz_pages WHERE user_id=$1`,[uid]),
  sql(`SELECT id,name,username,avatar,last_seen FROM tq_users WHERE id=$1`,[uid]),
  reviewsFor(uid)]);
 const pages=pagesRows[0]?pagesRows[0].pages:'';
 const pagesDone=(pages.match(/1/g)||[]).length;
 const today=hifzToday(),td=days.find(d=>d.day===today)||null;
 const week=[];for(let i=6;i>=0;i--){const d=new Date(today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-i);
  const ds=d.toISOString().slice(0,10);const row=days.find(x=>x.day===ds);
  week.push({day:ds,done:hifzDone(row),reported:!!row});}
 return{user:userRows[0]?pubUser(userRows[0]):null,today:td,today_done:hifzDone(td),
  reported_today:!!td,streak:hifzStreak(days),pages_done:pagesDone,
  pct:Math.round(pagesDone/604*1000)/10,juz:Math.floor(pagesDone/20),
  week,...reviewSummary(reviews,today),last_day:days[0]?days[0].day:null,
  last_activity:days[0]?days[0].updated_at:(pagesRows[0]?pagesRows[0].updated_at:null)};}
async function hifzCanView(me,studentId){
 if(+me.id===+studentId)return 'self';
 const role=await roleFor(me);if(role==='manager'||role==='admin')return role;
 const link=await sql(`SELECT 1 FROM tq_family_links WHERE parent_id=$1 AND student_id=$2`,[me.id,studentId]);
 return link.length?'parent':null;}
function cleanPages(v){let s='';
 if(Array.isArray(v))s=v.slice(0,604).map(x=>x?'1':'0').join('');
 else s=String(v||'').replace(/[^01]/g,'').slice(0,604);
 return s.padEnd(604,'0');}
async function hifzSaveDay(uid,day,d){
 await sql(`INSERT INTO tq_hifz_days(user_id,day,sabaq_from,sabaq_to,sabaq_done,sabqi_from,sabqi_to,sabqi_done,manzil_from,manzil_to,manzil_done,mistakes,teacher,updated_at)
  VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,now())
  ON CONFLICT(user_id,day) DO UPDATE SET sabaq_from=$3,sabaq_to=$4,sabaq_done=$5,sabqi_from=$6,sabqi_to=$7,sabqi_done=$8,manzil_from=$9,manzil_to=$10,manzil_done=$11,mistakes=$12,teacher=$13,updated_at=now()`,
  [uid,day,esc(d.sabaq_from).slice(0,80),esc(d.sabaq_to).slice(0,80),!!d.sabaq_done,
   esc(d.sabqi_from).slice(0,80),esc(d.sabqi_to).slice(0,80),!!d.sabqi_done,
   esc(d.manzil_from).slice(0,80),esc(d.manzil_to).slice(0,80),!!d.manzil_done,
   esc(d.mistakes).slice(0,300),esc(d.teacher).slice(0,80)]);}
module.exports=async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
 if(req.method==='OPTIONS')return res.status(200).end();
 try{const b0=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});if(b0.action==='ping')return res.json({ok:1,db:!!DB()});await ensure();const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const ip=req.headers['x-forwarded-for']||'x';
  if(!rate('ip'+ip,240,60000))return res.status(429).json({error:'slow'});
  const a=b.action;
  if(a==='register'||a==='login'){
   if(!rate('auth'+ip,60,600000))return res.status(429).json({error:'slow'});
   const pw=String(b.password||'');
   if(a==='register'&&pw.length<8)return res.status(400).json({error:'bad-pass'}); if(!pw)return res.status(400).json({error:'bad-pass'});
   let u;
   if(a==='register'){
    const name=esc(b.name).trim().slice(0,60);if(!name)return res.status(400).json({error:'name'});
    const username=cleanUsername(b.username);
    if(!validUsername(username))return res.status(400).json({error:'bad-username'});
    if(RESERVED.has(username))return res.status(409).json({error:'username-reserved'});
    const email=String(b.email||'').trim().toLowerCase()||null;
    if(email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return res.status(400).json({error:'bad-email'});
    const salt=crypto.randomBytes(16).toString('hex');
    if(!validAvatar(b.avatar))return res.status(413).json({error:'avatar-big'});
    try{u=(await sql(`INSERT INTO tq_users(email,username,pass,salt,name,avatar,bio) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,email,username,name,avatar,bio`,[email,username,passHash(pw,salt),salt,name,b.avatar||null,esc(b.bio).slice(0,160)]))[0];}
    catch(e){if(/duplicate|unique/i.test(e.message||''))return res.status(409).json({error:/email/i.test(e.message||'')?'email-exists':'username-exists',suggestions:await usernameSuggestions(username).catch(()=>[])});throw e;}}
   else{
    const ident=String(b.identifier||b.username||b.email||'').trim().toLowerCase().replace(/^@/,'');
    if(!ident)return res.status(400).json({error:'bad'});
    const r=ident.includes('@')
      ?await sql(`SELECT * FROM tq_users WHERE email=$1`,[ident])
      :await sql(`SELECT * FROM tq_users WHERE lower(username)=$1`,[ident]);
    const row=r[0];
    const _h=row?passHash(pw,row.salt):'';if(!row||row.pass.length!==_h.length||!crypto.timingSafeEqual(Buffer.from(_h),Buffer.from(row.pass)))return res.status(401).json({error:'wrong'});
    u={id:row.id,email:row.email,username:row.username||null,name:row.name,avatar:row.avatar,bio:row.bio||''};}
   const token=crypto.randomBytes(32).toString('hex');
   await sql(`INSERT INTO tq_sessions(th,user_id,expires) VALUES($1,$2,now()+interval '60 days')`,[hash(token),u.id]);
   return res.json({token,user:u});}
  if(a==='owner_code_reset'){
   // Emergency recovery, only when Zain+Muse set TAFHIM_OWNER_RESET_TOKEN in
   // Vercel env for the repair, then remove it. Generates a NEW one-time
   // code (returned once, hash stored), owner account + all private
   // messages are untouched — they belong to the account, not the code.
   const envTok=(process.env.TAFHIM_OWNER_RESET_TOKEN||'').trim();
   if(!envTok)return res.status(404).json({error:'not-enabled'});
   if(!rate('ownreset'+ip,5,3600000))return res.status(429).json({error:'slow'});
   const given=String(b.reset_token||'');
   if(given.length!==envTok.length||!crypto.timingSafeEqual(Buffer.from(given),Buffer.from(envTok)))
     return res.status(403).json({error:'bad-token'});
   const code='TQ-'+crypto.randomBytes(3).toString('hex').toUpperCase()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
   await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_code_hash',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[hash(code)]);
   await sql(`DELETE FROM tq_claim_attempts`);
   const oidR=await sql(`SELECT v FROM tq_settings WHERE k='owner_user_id'`);
   return res.json({ok:1,new_code:code,owner_claimed:!!oidR[0],
    note:'Give this code to the owner privately, then remove TAFHIM_OWNER_RESET_TOKEN from Vercel env.'});}
  if(a==='check_username'){const username=cleanUsername(b.username);
   if(!validUsername(username))return res.json({ok:false,reason:'bad-username'});
   if(RESERVED.has(username))return res.json({ok:false,reason:'username-reserved'});
   const taken=(await sql(`SELECT 1 FROM tq_users WHERE lower(username)=$1`,[username])).length>0;
   return res.json({ok:!taken,reason:taken?'username-exists':null,suggestions:taken?await usernameSuggestions(username):[]});}

  if(a==='chat_backup_export'||a==='chat_reset_v48'){
   if(!rate('chatreset'+ip,10,3600000))return res.status(429).json({error:'slow'});
   if(!verifyManagerCode(b.code))return res.status(403).json({error:'bad-code'});
   const TABLES=['tq_users','tq_sessions','tq_groups','tq_members','tq_messages','tq_reactions','tq_seen','tq_reports','tq_blocks','tq_hidden','tq_calls','tq_call_members','tq_call_signals','tq_dm_threads','tq_dm_messages','tq_dm_seen','tq_dm_reactions','tq_claim_attempts','tq_p2p_threads','tq_p2p_messages','tq_p2p_reactions','tq_p2p_seen','tq_channel_subs','tq_channel_admins','tq_channel_posts','tq_channel_reactions','tq_channel_views','tq_device_stats'];
   const counts={};for(const t of TABLES){try{counts[t]=(await sql(`SELECT count(*)::int c FROM ${t}`))[0].c;}catch(e){counts[t]=null;}}
   if(a==='chat_backup_export'){
    // v72 privacy (Zain): manager code must NEVER read other people's chats.
    // Counts only — no message text, no user list, no thread map.
    return res.json({ok:1,exported_at:new Date().toISOString(),counts,privacy:'counts-only'});}
   const done=(await sql(`SELECT v FROM tq_settings WHERE k='chat_reset_v48_done'`))[0];
   if(done)return res.status(410).json({error:'reset-already-done'});
   if(b.confirm!=='RESET-TQ-CHAT-48')return res.status(400).json({error:'confirm-required'});
   const WIPE=TABLES.filter(t=>t!=='tq_device_stats');
   for(const t of WIPE){try{await sql(`TRUNCATE TABLE ${t} RESTART IDENTITY CASCADE`);}catch(e){try{await sql(`DELETE FROM ${t}`);}catch(e2){}}}
   await sql(`DELETE FROM tq_settings WHERE k IN ('owner_user_id','owner_code_hash','stats_user_id','stats_claim_burned','stats_claim_fails','stats_claim_lock')`);
   await sql(`INSERT INTO tq_channel(id,handle,name,bio,photo) VALUES(1,'tafhimul_quran','دارالحفاظ تفهیم القرآن','کانال رسمی دارالحفاظ تفهیم القرآن — اعلان‌ها و درس‌های کوتاه',NULL)
    ON CONFLICT(id) DO UPDATE SET handle='tafhimul_quran',name='دارالحفاظ تفهیم القرآن',bio='کانال رسمی دارالحفاظ تفهیم القرآن — اعلان‌ها و درس‌های کوتاه',photo=NULL`);
   await sql(`INSERT INTO tq_settings(k,v) VALUES('chat_reset_v48_done',now()::text) ON CONFLICT(k) DO UPDATE SET v=now()::text`);
   const after={};for(const t of TABLES){try{after[t]=(await sql(`SELECT count(*)::int c FROM ${t}`))[0].c;}catch(e){after[t]=null;}}
   return res.json({ok:1,wiped_counts:counts,after});}
  const me=await auth(req);if(!me)return res.status(401).json({error:'login'});
  me.gift_shelf=cleanGiftShelf(me.gift_shelf);
  if(a==='me')return res.json({user:me});
  if(a==='home'){sql(`UPDATE tq_sessions SET expires=now()+interval '60 days' WHERE th=$1 AND expires<now()+interval '30 days'`,[hash((req.headers.authorization||'').slice(7))]).catch(()=>{});
   const[groups,owner,directs,channel,incoming_call]=await Promise.all([groupsFor(me),ownerInfoFor(me),directsFor(me),channelInfoFor(me,true),incomingCallFor(me)]);
   sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]).catch(()=>{});
   me.role=owner.role;return res.json({user:me,groups,owner,directs,channel,incoming_call});}
  if(a==='logout'){await sql(`DELETE FROM tq_sessions WHERE th=$1`,[hash((req.headers.authorization||'').slice(7))]);return res.json({ok:1});}


  // ---- v60 Hifz student/parent reporting ----
  if(a.startsWith('hifz_')){
   const role=await roleFor(me);
   if(a==='hifz_me'){
    const[summary,days,pagesRows,profile,codeRows,parents,children,notes]=await Promise.all([
     hifzSummary(me.id),
     sql(`SELECT * FROM tq_hifz_days WHERE user_id=$1 ORDER BY day DESC LIMIT 60`,[me.id]),
     sql(`SELECT pages FROM tq_hifz_pages WHERE user_id=$1`,[me.id]),
     sql(`SELECT kind,class_name FROM tq_hifz_profiles WHERE user_id=$1`,[me.id]),
     sql(`SELECT created_at FROM tq_family_codes WHERE student_id=$1`,[me.id]),
     sql(`SELECT u.id,u.name,u.username,u.avatar,l.relation,l.created_at FROM tq_family_links l JOIN tq_users u ON u.id=l.parent_id WHERE l.student_id=$1 ORDER BY l.created_at`,[me.id]),
     sql(`SELECT student_id,relation FROM tq_family_links WHERE parent_id=$1`,[me.id]),
     sql(`SELECT n.id,n.body,n.author_role,n.created_at,u.name author_name FROM tq_hifz_notes n JOIN tq_users u ON u.id=n.author_id WHERE n.student_id=$1 ORDER BY n.id DESC LIMIT 20`,[me.id])]);
    return res.json({ok:1,role,summary,reviews:await reviewsFor(me.id),days,pages:pagesRows[0]?pagesRows[0].pages:'',
     profile:profile[0]||{kind:'student',class_name:''},has_code:!!codeRows[0],
     parents:parents.map(x=>({id:x.id,name:x.name,username:x.username,avatar:x.avatar,relation:x.relation})),
     children_count:children.length,notes});}
   if(a==='hifz_profile'){const kind=b.kind==='parent'?'parent':'student';
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind,class_name,updated_at) VALUES($1,$2,$3,now())
     ON CONFLICT(user_id) DO UPDATE SET kind=$2,class_name=$3,updated_at=now()`,
     [me.id,kind,esc(b.class_name).slice(0,60)]);
    return res.json({ok:1,kind});}
   if(a==='hifz_save_day'){const day=String(b.day||hifzToday());
    if(!HIFZ_DAY.test(day)||day>hifzToday())return res.status(400).json({error:'bad-day'});
    await hifzSaveDay(me.id,day,b);
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind) VALUES($1,'student') ON CONFLICT(user_id) DO NOTHING`,[me.id]);
    return res.json({ok:1,summary:await hifzSummary(me.id)});}
   if(a==='hifz_save_pages'){const pages=cleanPages(b.pages);
    await sql(`INSERT INTO tq_hifz_pages(user_id,pages,updated_at) VALUES($1,$2,now())
     ON CONFLICT(user_id) DO UPDATE SET pages=$2,updated_at=now()`,[me.id,pages]);
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind) VALUES($1,'student') ON CONFLICT(user_id) DO NOTHING`,[me.id]);
    return res.json({ok:1,pages_done:(pages.match(/1/g)||[]).length});}
   if(a==='hifz_import'){ // first sign-in: merge phone notebook, never shrink
    const daysIn=(b.days&&typeof b.days==='object')?b.days:{};
    let imported=0;
    for(const[day,d]of Object.entries(daysIn).slice(0,400)){
     if(!HIFZ_DAY.test(day)||day>hifzToday()||!d)continue;
     const ex=(await sql(`SELECT * FROM tq_hifz_days WHERE user_id=$1 AND day=$2`,[me.id,day]))[0];
     const merged={sabaq_from:(d.sabaq&&d.sabaq.from)||'',sabaq_to:(d.sabaq&&d.sabaq.to)||'',sabaq_done:!!(d.sabaq&&d.sabaq.done),
      sabqi_from:(d.sabqi&&d.sabqi.from)||'',sabqi_to:(d.sabqi&&d.sabqi.to)||'',sabqi_done:!!(d.sabqi&&d.sabqi.done),
      manzil_from:(d.manzil&&d.manzil.from)||'',manzil_to:(d.manzil&&d.manzil.to)||'',manzil_done:!!(d.manzil&&d.manzil.done),
      mistakes:d.mistakes||'',teacher:d.teacher||''};
     if(ex){for(const k of['sabaq_done','sabqi_done','manzil_done'])merged[k]=merged[k]||ex[k];
      for(const k of['sabaq_from','sabaq_to','sabqi_from','sabqi_to','manzil_from','manzil_to','mistakes','teacher'])
       if(!merged[k])merged[k]=ex[k]||'';}
     await hifzSaveDay(me.id,day,merged);imported++;}
    if(b.pages){const cur=(await sql(`SELECT pages FROM tq_hifz_pages WHERE user_id=$1`,[me.id]))[0];
     const incoming=cleanPages(b.pages),old=cur?cleanPages(cur.pages):'0'.repeat(604);
     const merged=old.split('').map((c,i)=>(c==='1'||incoming[i]==='1')?'1':'0').join('');
     await sql(`INSERT INTO tq_hifz_pages(user_id,pages,updated_at) VALUES($1,$2,now())
      ON CONFLICT(user_id) DO UPDATE SET pages=$2,updated_at=now()`,[me.id,merged]);}
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind) VALUES($1,'student') ON CONFLICT(user_id) DO NOTHING`,[me.id]);
    return res.json({ok:1,imported,summary:await hifzSummary(me.id)});}
   if(a==='hifz_review_tick'){ // own review only — no student_id accepted
    const key=String(b.item_key||'').slice(0,300);
    await ensureReviews(me.id);
    const item=(await sql(`SELECT * FROM tq_hifz_reviews WHERE user_id=$1 AND item_key=$2`,[me.id,key]))[0];
    if(!item)return res.status(404).json({error:'review'});
    if(item.strong)return res.json({ok:1,item});
    const nx=nextReview(item,hifzToday(),!!b.strong);
    const row=(await sql(`UPDATE tq_hifz_reviews SET step=$3,due_day=$4,strong=$5,last_tick_day=$6,updated_at=now()
     WHERE user_id=$1 AND item_key=$2 RETURNING item_key,kind,label_from,label_to,text,source_day,step,due_day,strong,last_tick_day,updated_at`,
     [me.id,key,nx.step,nx.due_day,nx.strong,hifzToday()]))[0];
    return res.json({ok:1,item:row,summary:await hifzSummary(me.id)});}
   if(a==='hifz_code_new'){if(!rate('hfcode'+me.id,10,3600000))return res.status(429).json({error:'slow'});
    const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';let code='HF-';
    for(let i=0;i<6;i++)code+=ABC[crypto.randomInt(ABC.length)];
    await sql(`INSERT INTO tq_family_codes(student_id,code_hash,created_at) VALUES($1,$2,now())
     ON CONFLICT(student_id) DO UPDATE SET code_hash=$2,created_at=now()`,[me.id,hash(code)]);
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind) VALUES($1,'student') ON CONFLICT(user_id) DO NOTHING`,[me.id]);
    return res.json({ok:1,code});} // plain code shown once; only hash stored
   if(a==='hifz_link'){if(!rate('hflink'+me.id,20,3600000)||!rate('hflinkip'+ip,20,3600000))
     return res.status(429).json({error:'slow'});
    const code=String(b.code||'').trim().toUpperCase().replace(/\s+/g,'');
    const row=(await sql(`SELECT student_id FROM tq_family_codes WHERE code_hash=$1`,[hash(code)]))[0];
    if(!row)return res.status(404).json({error:'bad-family-code'});
    if(+row.student_id===+me.id)return res.status(400).json({error:'self'});
    await sql(`INSERT INTO tq_family_links(parent_id,student_id,relation) VALUES($1,$2,$3)
     ON CONFLICT(parent_id,student_id) DO UPDATE SET relation=$3`,
     [me.id,row.student_id,esc(b.relation).slice(0,40)]);
    await sql(`INSERT INTO tq_hifz_profiles(user_id,kind) VALUES($1,'parent') ON CONFLICT(user_id) DO UPDATE SET kind='parent',updated_at=now()`,[me.id]);
    return res.json({ok:1,child:await hifzSummary(row.student_id)});}
   if(a==='hifz_children'){
    const links=await sql(`SELECT student_id,relation,created_at FROM tq_family_links WHERE parent_id=$1 ORDER BY created_at`,[me.id]);
    const children=[];
    for(const l of links){const sum=await hifzSummary(l.student_id);
     const ack=await sql(`SELECT 1 FROM tq_hifz_acks WHERE parent_id=$1 AND student_id=$2 AND day=$3`,[me.id,l.student_id,hifzToday()]);
     children.push({...sum,relation:l.relation,acked_today:!!ack.length});}
    return res.json({ok:1,children});}
   if(a==='hifz_child'){const sid=+b.student_id;
    const via=await hifzCanView(me,sid);
    if(!via)return res.status(403).json({error:'private'});
    const[summary,days,notes]=await Promise.all([hifzSummary(sid),
     sql(`SELECT * FROM tq_hifz_days WHERE user_id=$1 ORDER BY day DESC LIMIT 30`,[sid]),
     sql(`SELECT n.id,n.body,n.author_role,n.created_at,u.name author_name FROM tq_hifz_notes n JOIN tq_users u ON u.id=n.author_id WHERE n.student_id=$1 ORDER BY n.id DESC LIMIT 20`,[sid])]);
    return res.json({ok:1,via,summary,days,notes});}
   if(a==='hifz_unlink'){await sql(`DELETE FROM tq_family_links WHERE parent_id=$1 AND student_id=$2`,[me.id,+b.student_id]);
    return res.json({ok:1});}
   if(a==='hifz_remove_parent'){await sql(`DELETE FROM tq_family_links WHERE parent_id=$1 AND student_id=$2`,[+b.parent_id,me.id]);
    return res.json({ok:1});}
   if(a==='hifz_note'){const sid=+b.student_id,body=esc(b.body).trim().slice(0,500);
    if(!body)return res.status(400).json({error:'empty'});
    const via=await hifzCanView(me,sid);
    if(!via||via==='self')return res.status(403).json({error:'private'});
    const n=(await sql(`INSERT INTO tq_hifz_notes(student_id,author_id,author_role,body) VALUES($1,$2,$3,$4) RETURNING id,body,author_role,created_at`,
     [sid,me.id,via==='parent'?'parent':'teacher',body]))[0];
    return res.json({ok:1,note:{...n,author_name:me.name}});}
   if(a==='hifz_ack'){const sid=+b.student_id;
    const via=await hifzCanView(me,sid);
    if(via!=='parent')return res.status(403).json({error:'private'});
    await sql(`INSERT INTO tq_hifz_acks(parent_id,student_id,day) VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,
     [me.id,sid,hifzToday()]);
    return res.json({ok:1});}
   if(a==='hifz_class'){if(role!=='manager'&&role!=='admin')
     return res.status(403).json({error:'manager-only'});
    const rows=await sql(`SELECT u.id,u.name,u.username,u.avatar,u.last_seen,
      COALESCE(p.kind,'student') kind,COALESCE(p.class_name,'') class_name,
      (SELECT count(*)::int FROM tq_family_links l WHERE l.student_id=u.id) parents
     FROM tq_users u LEFT JOIN tq_hifz_profiles p ON p.user_id=u.id
     WHERE COALESCE(p.kind,'student')='student'
       AND (p.user_id IS NOT NULL OR EXISTS(SELECT 1 FROM tq_hifz_days d WHERE d.user_id=u.id))
     ORDER BY u.name LIMIT 300`);
    const students=[];
    for(const r of rows){const sum=await hifzSummary(r.id);
     students.push({...sum,class_name:r.class_name,parents:r.parents});}
    students.sort((x,y)=>(x.reported_today===y.reported_today?0:x.reported_today?1:-1));
    return res.json({ok:1,students,
     reported:students.filter(x=>x.reported_today).length,total:students.length});}
   return res.status(400).json({error:'action'});}
  if(a==='manager_claim'){
   const curRole=await roleFor(me);
   if(curRole!=='member')return res.json({ok:1,role:curRole,already:true});
   const att=(await sql(`SELECT * FROM tq_claim_attempts WHERE user_id=$1`,[me.id]))[0];
   if(att&&att.locked_until&&new Date(att.locked_until)>new Date())return res.status(429).json({error:'locked'});
   if(!rate('mgrclaim'+me.id,20,3600000)||!rate('mgrclaimip'+ip,20,3600000))return res.status(429).json({error:'slow'});
   if(!verifyManagerCode(b.code)){const fails=(att?+att.fails:0)+1;
    await sql(`INSERT INTO tq_claim_attempts(user_id,fails,locked_until) VALUES($1,$2,CASE WHEN $2>=5 THEN now()+interval '1 hour' ELSE NULL END)
     ON CONFLICT(user_id) DO UPDATE SET fails=$2,locked_until=CASE WHEN $2>=5 THEN now()+interval '1 hour' ELSE NULL END`,[me.id,fails]);
    return res.status(fails>=5?429:403).json({error:fails>=5?'locked':'bad-code'});}
   await sql(`DELETE FROM tq_claim_attempts WHERE user_id=$1`,[me.id]);
   const oid=await ownerId(me);
   if(!oid){await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[String(me.id)]);
    return res.json({ok:1,role:'manager'});}
   const admins=(await sql(`SELECT count(*)::int c FROM tq_channel_admins`))[0].c;
   if(admins>=1)return res.status(409).json({error:'claims-full'});
   await sql(`INSERT INTO tq_channel_admins(user_id,added_by) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,oid]);
   return res.json({ok:1,role:'admin'});}
  if(a==='admin_promote'||a==='admin_demote'){
   const oid=await ownerId(me);if(!oid||+oid!==+me.id)return res.status(403).json({error:'manager-only'});
   const ident=cleanUsername(b.username);
   const u=(await sql(`SELECT id,name,username FROM tq_users WHERE lower(username)=$1`,[ident]))[0];
   if(!u)return res.status(404).json({error:'no-user'});
   if(+u.id===+me.id)return res.status(400).json({error:'self'});
   if(a==='admin_promote')await sql(`INSERT INTO tq_channel_admins(user_id,added_by) VALUES($1,$2) ON CONFLICT DO NOTHING`,[u.id,me.id]);
   else await sql(`DELETE FROM tq_channel_admins WHERE user_id=$1`,[u.id]);
   return res.json({ok:1,user:u,role:a==='admin_promote'?'admin':'member'});}
  if(a==='delete_account'){const oidD=await ownerId(me);
   if(oidD&&+oidD===+me.id)return res.status(403).json({error:'owner-cannot-delete'});
   if(!(await verifyPassword(me.id,b.current_password)))return res.status(403).json({error:'wrong-password'});
   const uid=me.id;
   await sql(`DELETE FROM tq_p2p_reactions WHERE user_id=$1 OR msg_id IN (SELECT id FROM tq_p2p_messages WHERE thread_id IN (SELECT id FROM tq_p2p_threads WHERE user_a=$1 OR user_b=$1))`,[uid]);
   await sql(`DELETE FROM tq_p2p_seen WHERE user_id=$1 OR thread_id IN (SELECT id FROM tq_p2p_threads WHERE user_a=$1 OR user_b=$1)`,[uid]);
   await sql(`DELETE FROM tq_p2p_messages WHERE thread_id IN (SELECT id FROM tq_p2p_threads WHERE user_a=$1 OR user_b=$1)`,[uid]);
   await sql(`DELETE FROM tq_p2p_threads WHERE user_a=$1 OR user_b=$1`,[uid]);
   await sql(`DELETE FROM tq_dm_reactions WHERE user_id=$1 OR msg_id IN (SELECT id FROM tq_dm_messages WHERE thread_id IN (SELECT id FROM tq_dm_threads WHERE user_id=$1))`,[uid]);
   await sql(`DELETE FROM tq_dm_seen WHERE thread_id IN (SELECT id FROM tq_dm_threads WHERE user_id=$1)`,[uid]);
   await sql(`DELETE FROM tq_dm_messages WHERE sender=$1 OR thread_id IN (SELECT id FROM tq_dm_threads WHERE user_id=$1)`,[uid]);
   await sql(`DELETE FROM tq_dm_threads WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_channel_reactions WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_channel_views WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_channel_subs WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_channel_admins WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_reactions WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_seen WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hidden WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_blocks WHERE user_id=$1 OR blocked=$1`,[uid]);
   await sql(`DELETE FROM tq_members WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_messages WHERE sender=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_notes WHERE student_id=$1 OR author_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_acks WHERE parent_id=$1 OR student_id=$1`,[uid]);
   await sql(`DELETE FROM tq_family_links WHERE parent_id=$1 OR student_id=$1`,[uid]);
   await sql(`DELETE FROM tq_family_codes WHERE student_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_reviews WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_days WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_pages WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_hifz_profiles WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_p2p_hidden WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_dm_hidden WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_voice_signals WHERE from_user=$1 OR to_user=$1`,[uid]);
   await sql(`DELETE FROM tq_voice_calls WHERE caller=$1 OR callee=$1`,[uid]);
   for(const q of [
    `DELETE FROM tq_reports WHERE reporter=$1 OR reported=$1`,
    `DELETE FROM tq_claim_attempts WHERE user_id=$1`,
    `DELETE FROM tq_ai_usage WHERE user_id=$1`,
    `DELETE FROM tq_call_signals WHERE from_user=$1`,
    `DELETE FROM tq_call_members WHERE user_id=$1`,
    `DELETE FROM tq_p2p_hidden WHERE user_id=$1`,
   ]){try{await sql(q,[uid]);}catch(e){}}
   await sql(`DELETE FROM tq_sessions WHERE user_id=$1`,[uid]);
   await sql(`DELETE FROM tq_users WHERE id=$1`,[uid]);
   return res.json({ok:1,deleted:true});}
  if(a==='heartbeat'){await sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]);return res.json({ok:1,now:new Date().toISOString()});}
  if(a==='profile'){if(b.avatar!==undefined&&!validAvatar(b.avatar))return res.status(413).json({error:'avatar-big'});
   const avatar=b.avatar===undefined?me.avatar:(b.avatar||null);let usernameChanged=false;
   let username=me.username||null;
   if(b.username!==undefined&&cleanUsername(b.username)&&cleanUsername(b.username)!==(me.username||'')){
    const oid0=await ownerId(me);
    if(oid0&&+oid0===+me.id)return res.status(403).json({error:'owner-username-locked'});
    username=cleanUsername(b.username);
    if(!validUsername(username))return res.status(400).json({error:'bad-username'});
    if(RESERVED.has(username))return res.status(409).json({error:'username-reserved'});
    if(me.username&&me.username_changed_at&&(Date.now()-new Date(me.username_changed_at))<7*864e5)
     return res.status(429).json({error:'username-cooldown',days:Math.ceil((7*864e5-(Date.now()-new Date(me.username_changed_at)))/864e5)});
    if((await sql(`SELECT 1 FROM tq_users WHERE lower(username)=$1 AND id<>$2`,[username,me.id])).length)return res.status(409).json({error:'username-exists',suggestions:await usernameSuggestions(username)});
    usernameChanged=true;}
   let email=me.email||null;
   if(b.email!==undefined){email=String(b.email||'').trim().toLowerCase()||null;
    if(email&&!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))return res.status(400).json({error:'bad-email'});
    if(email&&(await sql(`SELECT 1 FROM tq_users WHERE email=$1 AND id<>$2`,[email,me.id])).length)return res.status(409).json({error:'email-exists'});}
   const shelf=b.gift_shelf===undefined?cleanGiftShelf(me.gift_shelf):cleanGiftShelf(b.gift_shelf);
   const u=(await sql(`UPDATE tq_users SET name=$1,avatar=$2,bio=$3,username=$4,email=$5,last_seen=now(),gift_shelf=$8,username_changed_at=CASE WHEN $7 THEN now() ELSE username_changed_at END WHERE id=$6 RETURNING id,email,username,name,avatar,bio,gift_shelf`,[esc(b.name).slice(0,60)||me.name,avatar,esc(b.bio??me.bio).slice(0,160),username,email,me.id,usernameChanged,JSON.stringify(shelf)]))[0];
   u.gift_shelf=cleanGiftShelf(u.gift_shelf);return res.json({ok:1,user:u});}
  if(a==='search_users'){const q=String(b.q||'').trim().replace(/^@/,'').toLowerCase().slice(0,40);
   if(q.length<2)return res.json({users:[]});
   const oidS=await ownerId(me);
   const like=q.replace(/[\\%_]/g,'\\$&');
   const users=await sql(`SELECT id,name,username,CASE WHEN length(COALESCE(avatar,''))<24000 THEN avatar ELSE NULL END avatar,bio,last_seen FROM tq_users
    WHERE username IS NOT NULL AND id<>$3 AND (lower(username) LIKE $1 ESCAPE '\\' OR lower(name) LIKE $2 ESCAPE '\\') ORDER BY (lower(username)=$4) DESC,username LIMIT 20`,[like+'%','%'+like+'%',me.id,q]);
   return res.json({users:users.map(u=>({...pubUser(u),is_owner:!!oidS&&+u.id===+oidS}))});}
  if(a==='get_profile'){const ident=cleanUsername(b.username||'');
   const u=(b.user_id?await sql(`SELECT id,name,username,avatar,bio,last_seen,created_at,gift_shelf FROM tq_users WHERE id=$1`,[+b.user_id])
    :await sql(`SELECT id,name,username,avatar,bio,last_seen,created_at,gift_shelf FROM tq_users WHERE lower(username)=$1`,[ident]))[0];
   if(!u)return res.status(404).json({error:'no-user'});
   const oidP=await ownerId(me);
   const common=await sql(`SELECT g.id,g.name,m2.role FROM tq_members m1 JOIN tq_members m2 ON m2.group_id=m1.group_id AND m2.user_id=$2
    JOIN tq_groups g ON g.id=m1.group_id WHERE m1.user_id=$1 LIMIT 10`,[me.id,u.id]);
   return res.json({user:{...pubUser(u),created_at:u.created_at,is_owner:!!oidP&&+u.id===+oidP,is_you:+u.id===+me.id},common_groups:common});}
  if(a==='create_group'){const name=esc(b.name).trim().slice(0,80);if(!name)return res.status(400).json({error:'name'});
   const invite=crypto.randomBytes(6).toString('base64url');
   const g=(await sql(`INSERT INTO tq_groups(name,owner,invite) VALUES($1,$2,$3) RETURNING *`,[name,me.id,invite]))[0];
   await sql(`INSERT INTO tq_members(group_id,user_id,role) VALUES($1,$2,'admin')`,[g.id,me.id]);
   await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,cid) VALUES($1,$2,$3,'system',$4)`,[g.id,me.id,me.name+' created the group 🌙','sys-'+g.id+'-'+me.id]).catch(()=>{});
   return res.json({group:g});}
  if(a==='join_preview'){const g=(await sql(`SELECT id,name,description,photo,owner FROM tq_groups WHERE invite=$1`,[String(b.invite||'').trim()]))[0];
   if(!g)return res.status(404).json({error:'invite'});
   const c=(await sql(`SELECT count(*)::int c FROM tq_members WHERE group_id=$1`,[g.id]))[0].c;
   const already=!!(await member(g.id,me.id));
   return res.json({group:{id:g.id,name:g.name,description:g.description,photo:g.photo,members:c,already}});}
  if(a==='join'){const g=(await sql(`SELECT * FROM tq_groups WHERE invite=$1`,[String(b.invite||'').trim()]))[0];
   if(!g)return res.status(404).json({error:'invite'});
   const ins=await sql(`INSERT INTO tq_members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING RETURNING user_id`,[g.id,me.id]);
   const joined=ins.length>0;
   if(joined)await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,cid) VALUES($1,$2,$3,'system',$4)`,[g.id,me.id,me.name+' joined the group 🌙','sys-join-'+g.id+'-'+me.id+'-'+Date.now()]).catch(()=>{});
   return res.json({group:g,joined});}
  if(a==='list_groups'){const groups=await groupsFor(me);return res.json({groups});}

  // ---- Owner private inbox (Ask the owner) ----
  if(a==='owner_info'||a==='owner_claim'||a==='owner_transfer'||a==='owner_release'||a==='owner_change_code'||a==='change_password'||a.startsWith('dm_')){
   const oid=await ownerId(me),isOwner=oid&&+oid===+me.id;
   if(a==='owner_info'){let owner=null;
    if(oid)owner=(await sql(`SELECT id,name,username,avatar,bio,last_seen FROM tq_users WHERE id=$1`,[oid]))[0]||null;
    let unread=0;
    if(isOwner)unread=(await sql(`SELECT count(*)::int c FROM tq_dm_messages m WHERE NOT m.from_owner AND m.id>COALESCE((SELECT last_id FROM tq_dm_seen WHERE thread_id=m.thread_id AND who='owner'),0)`))[0].c;
    else{const t=(await sql(`SELECT id FROM tq_dm_threads WHERE user_id=$1`,[me.id]))[0];
     if(t)unread=(await sql(`SELECT count(*)::int c FROM tq_dm_messages m WHERE m.thread_id=$1 AND m.from_owner AND m.id>COALESCE((SELECT last_id FROM tq_dm_seen WHERE thread_id=$1 AND who='user'),0)`,[t.id]))[0].c;}
    return res.json({handle:OWNER_HANDLE,owner_name:OWNER_NAME,claimed:!!oid,is_owner:!!isOwner,owner,unread});}
   if(a==='owner_claim'){if(oid&&!isOwner)return res.status(409).json({error:'already-claimed'});
    if(isOwner)return res.json({ok:1,is_owner:true,handle:OWNER_HANDLE});
    const att=(await sql(`SELECT * FROM tq_claim_attempts WHERE user_id=$1`,[me.id]))[0];
    if(att&&att.locked_until&&new Date(att.locked_until)>new Date())return res.status(429).json({error:'locked'});
    if(!rate('claim'+me.id,20,3600000)||!rate('claimip'+ip,20,3600000))return res.status(429).json({error:'slow'});
    const ok=await verifyOwnerCode(b.code);
    if(!ok){const fails=(att?+att.fails:0)+1;
     await sql(`INSERT INTO tq_claim_attempts(user_id,fails,locked_until) VALUES($1,$2,CASE WHEN $2>=5 THEN now()+interval '1 hour' ELSE NULL END)
      ON CONFLICT(user_id) DO UPDATE SET fails=$2,locked_until=CASE WHEN $2>=5 THEN now()+interval '1 hour' ELSE NULL END`,[me.id,fails]);
     return res.status(fails>=5?429:403).json({error:fails>=5?'locked':'bad-code'});}
    await sql(`DELETE FROM tq_claim_attempts WHERE user_id=$1`,[me.id]);
    await sql(`UPDATE tq_users SET username='tafhimulquran' WHERE id=$1`,[me.id]);
    await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[String(me.id)]);
    // One-time means one-time: activation code hash is replaced with a random
    // unknown hash. Owner sets his own code later (password proof).
    await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_code_hash',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[hash(crypto.randomBytes(24).toString('hex'))]);
    return res.json({ok:1,is_owner:true,handle:OWNER_HANDLE,username:'tafhimulquran'});}
   if(a==='owner_release'){if(!isOwner)return res.status(403).json({error:'owner-only'});
    // Zain claimed by mistake; brother must be separate ID. Release keeps
    // every queued Ask-the-Owner thread/message, frees @tafhimulquran,
    // gives Zain his own username, and mints a NEW one-time code for brother.
    if(!rate('ownrel'+me.id,5,3600000))return res.status(429).json({error:'slow'});
    if(!(await verifyPassword(me.id,b.current_password)))return res.status(403).json({error:'wrong-password'});
    const envEmail=(process.env.TAFHIM_OWNER_EMAIL||'').trim().toLowerCase();
    if(envEmail&&me.email&&envEmail===String(me.email).toLowerCase())return res.status(409).json({error:'env-owner'});
    const username=cleanUsername(b.username);
    if(!validUsername(username))return res.status(400).json({error:'bad-username'});
    if(RESERVED.has(username))return res.status(409).json({error:'username-reserved'});
    if((await sql(`SELECT 1 FROM tq_users WHERE lower(username)=$1 AND id<>$2`,[username,me.id])).length)return res.status(409).json({error:'username-exists'});
    const code='TQ-'+crypto.randomBytes(3).toString('hex').toUpperCase()+'-'+crypto.randomBytes(3).toString('hex').toUpperCase();
    await sql(`DELETE FROM tq_settings WHERE k='owner_user_id'`);
    await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_code_hash',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[hash(code)]);
    await sql(`DELETE FROM tq_claim_attempts`);
    await sql(`UPDATE tq_users SET username=$1 WHERE id=$2`,[username,me.id]);
    return res.json({ok:1,is_owner:false,claimed:false,username,new_code:code,
     note:'Give this NEW code only to your brother. He creates his own account, then Profile > Owner > enter code. Queued questions stay and will appear in his inbox.'});}
   if(a==='owner_change_code'){if(!isOwner)return res.status(403).json({error:'owner-only'});
    if(!rate('owncode'+me.id,10,3600000))return res.status(429).json({error:'slow'});
    if(!(await verifyPassword(me.id,b.current_password)))return res.status(403).json({error:'wrong-password'});
    const nc=String(b.new_code||'').trim().toUpperCase();
    if(nc.length<8||nc.length>64)return res.status(400).json({error:'bad-new-code'});
    // Only the SHA-256 hash is stored. Plain code is known only to the owner;
    // the previous code (including the first activation code) is dead now.
    await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_code_hash',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[hash(nc)]);
    return res.json({ok:1});}
   if(a==='change_password'){
    if(!rate('chpass'+me.id,10,3600000))return res.status(429).json({error:'slow'});
    if(!(await verifyPassword(me.id,b.current_password)))return res.status(403).json({error:'wrong-password'});
    const np=String(b.new_password||'');
    if(np.length<8)return res.status(400).json({error:'bad-pass'});
    const salt=crypto.randomBytes(16).toString('hex');
    await sql(`UPDATE tq_users SET pass=$1,salt=$2 WHERE id=$3`,[passHash(np,salt),salt,me.id]);
    // Sign out every other session; this phone stays signed in.
    const curHash=hash((req.headers.authorization||'').slice(7));
    await sql(`DELETE FROM tq_sessions WHERE user_id=$1 AND th<>$2`,[me.id,curHash]);
    return res.json({ok:1});}
   if(a==='owner_transfer'){if(!isOwner)return res.status(403).json({error:'owner-only'});
    const proofOk=(b.current_password&&await verifyPassword(me.id,b.current_password))
      ||(b.owner_code&&await verifyOwnerCode(b.owner_code));
    if(!proofOk)return res.status(403).json({error:'proof-required'});
    const ident=String(b.username||b.email||'').trim().toLowerCase().replace(/^@/,'');
    const u=(ident.includes('@')
      ?await sql(`SELECT id,name,username FROM tq_users WHERE email=$1`,[ident])
      :await sql(`SELECT id,name,username FROM tq_users WHERE lower(username)=$1`,[ident]))[0];
    if(!u)return res.status(404).json({error:'no-user'});
    await sql(`UPDATE tq_users SET username=NULL WHERE id=$1`,[me.id]);
    await sql(`UPDATE tq_users SET username='tafhimulquran' WHERE id=$1`,[u.id]);
    await sql(`INSERT INTO tq_settings(k,v) VALUES('owner_user_id',$1) ON CONFLICT(k) DO UPDATE SET v=$1`,[String(u.id)]);
    return res.json({ok:1,transferred_to:u.name});}
   if(a==='dm_inbox'){if(!isOwner)return res.status(403).json({error:'owner-only'});
    const threads=await sql(`SELECT t.id,t.user_id,t.updated_at,u.name,u.username,u.avatar,u.bio,u.last_seen,
     (SELECT CASE WHEN deleted THEN '' WHEN kind IN ('text','gift') THEN body ELSE '' END FROM tq_dm_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_body,
     (SELECT kind FROM tq_dm_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_kind,
     (SELECT from_owner FROM tq_dm_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_from_owner,
     (SELECT created_at FROM tq_dm_messages WHERE thread_id=t.id ORDER BY id DESC LIMIT 1) last_at,
     (SELECT count(*)::int FROM tq_dm_messages m WHERE m.thread_id=t.id AND NOT m.from_owner AND m.id>COALESCE((SELECT last_id FROM tq_dm_seen WHERE thread_id=t.id AND who='owner'),0)) unread
     FROM tq_dm_threads t JOIN tq_users u ON u.id=t.user_id
     WHERE EXISTS(SELECT 1 FROM tq_dm_messages WHERE thread_id=t.id)
     ORDER BY last_at DESC NULLS LAST`,[]);
    return res.json({threads,handle:OWNER_HANDLE});}
   // Resolve thread with privacy: non-owner can only ever touch own thread.
   let thread=null;
   if(isOwner&&b.thread_id)thread=(await sql(`SELECT * FROM tq_dm_threads WHERE id=$1`,[+b.thread_id]))[0]||null;
   else if(!isOwner)thread=await dmThreadFor(me.id);
   if(a==='dm_thread'){if(isOwner&&!thread)return res.status(400).json({error:'use-inbox'});
    if(!thread)return res.status(404).json({error:'thread'});
    const after=+b.after||0;
    const[{messages,changes},otherRows,incoming_call]=await Promise.all([
      dmMessages(thread.id,me.id,after,b.since),
      after?Promise.resolve(null):sql(`SELECT id,name,username,CASE WHEN length(COALESCE(avatar,''))<24000 THEN avatar ELSE NULL END avatar,bio,last_seen FROM tq_users WHERE id=$1`,[isOwner?thread.user_id:oid]),
      incomingCallFor(me)]);
    const other=otherRows?(otherRows[0]||null):undefined;
    const last=Math.max(after,messages.at(-1)?.id||0);
    const[seen]=await Promise.all([
      sql(`SELECT who,last_id,typing_until FROM tq_dm_seen WHERE thread_id=$1`,[thread.id]),
      last?sql(`INSERT INTO tq_dm_seen(thread_id,who,last_id) VALUES($1,$2,$3) ON CONFLICT(thread_id,who) DO UPDATE SET last_id=GREATEST(tq_dm_seen.last_id,$3)`,[thread.id,isOwner?'owner':'user',last]):Promise.resolve([])]);
    return res.json({thread_id:thread.id,messages,changes,other,seen,incoming_call,now:new Date().toISOString(),self_thread:+thread.user_id===+me.id,handle:OWNER_HANDLE,owner_name:OWNER_NAME,claimed:!!oid,is_owner:!!isOwner});}
   if(a==='dm_send'){if(!rate('dmsend'+me.id,60,60000))return res.status(429).json({error:'slow'});
    if(!thread)return res.status(400).json({error:'thread'});
    // Self-thread edge: owner claimed on the same account he asked from.
    // Replying must work (it is his own private thread), never dead-end.
    if(!isOwner&&oid){const bl=await sql(`SELECT 1 FROM tq_blocks WHERE user_id=$1 AND blocked=$2`,[oid,me.id]);
     if(bl.length)return res.status(403).json({error:'blocked'});}
    const kind=['text','photo','voice','video','file','gift'].includes(b.kind)?b.kind:'text';
    const body=kind==='text'?esc(b.body).trim():kind==='gift'?(cleanGift(b.body)||''):String(b.body||'').slice(0,700000);
    if(kind==='gift'&&!body)return res.status(400).json({error:'bad-gift'});
    if(!body)return res.status(400).json({error:'empty'});
    let replyTo=b.reply_to?+b.reply_to:null;
    const m=(await sql(`INSERT INTO tq_dm_messages(thread_id,sender,from_owner,body,cid,kind,meta,reply_to) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT(sender,cid) WHERE cid IS NOT NULL DO UPDATE SET body=tq_dm_messages.body RETURNING *`,
     [thread.id,me.id,!!isOwner,body,String(b.cid||crypto.randomUUID()),kind,esc(b.meta).slice(0,300),replyTo]))[0];
    m.reactions=[];
    await sql(`UPDATE tq_dm_threads SET updated_at=now() WHERE id=$1`,[thread.id]);
    m.sender_name=me.name;
    return res.json({message:m,thread_id:thread.id});}
   if(a==='dm_seen'){if(!thread)return res.status(404).json({error:'thread'});
    await sql(`INSERT INTO tq_dm_seen(thread_id,who,last_id) VALUES($1,$2,$3) ON CONFLICT(thread_id,who) DO UPDATE SET last_id=GREATEST(tq_dm_seen.last_id,$3)`,[thread.id,isOwner?'owner':'user',+b.last_id||0]);
    return res.json({ok:1});}
   if(a==='dm_typing'){if(!thread)return res.status(404).json({error:'thread'});
    await sql(`INSERT INTO tq_dm_seen(thread_id,who,typing_until) VALUES($1,$2,now()+interval '6 seconds')
     ON CONFLICT(thread_id,who) DO UPDATE SET typing_until=now()+interval '6 seconds'`,[thread.id,isOwner?'owner':'user']);
    return res.json({ok:1});}
   if(a==='dm_edit'){if(!thread)return res.status(404).json({error:'thread'});
    await sql(`UPDATE tq_dm_messages SET body=$1,edited=true,updated_at=now() WHERE id=$2 AND thread_id=$3 AND sender=$4 AND kind='text' AND NOT deleted`,[esc(b.body),+b.id,thread.id,me.id]);
    return res.json({ok:1});}
   if(a==='dm_delete'){if(!thread)return res.status(404).json({error:'thread'});
    if(b.mode==='me'){await sql(`INSERT INTO tq_dm_hidden(user_id,msg_id) SELECT $1,id FROM tq_dm_messages WHERE id=$2 AND thread_id=$3 ON CONFLICT DO NOTHING`,[me.id,+b.id,thread.id]);return res.json({ok:1,mode:'me'});}
    const r=await sql(`UPDATE tq_dm_messages SET deleted=true,body='',updated_at=now() WHERE id=$1 AND thread_id=$2 AND sender=$3 AND created_at>now()-interval '48 hours' RETURNING id`,[+b.id,thread.id,me.id]);
    if(!r.length)return res.status(403).json({error:'delete-window'});
    return res.json({ok:1,mode:'both'});}
   if(a==='dm_react'){if(!thread)return res.status(404).json({error:'thread'});
    const msg=(await sql(`SELECT id FROM tq_dm_messages WHERE id=$1 AND thread_id=$2 AND NOT deleted`,[+b.id,thread.id]))[0];
    if(!msg)return res.status(404).json({error:'message'});
    const e=String(b.emoji||'❤️').slice(0,8);
    const ex=await sql(`SELECT emoji FROM tq_dm_reactions WHERE msg_id=$1 AND user_id=$2`,[msg.id,me.id]);
    if(ex[0]?.emoji===e)await sql(`DELETE FROM tq_dm_reactions WHERE msg_id=$1 AND user_id=$2`,[msg.id,me.id]);
    else await sql(`INSERT INTO tq_dm_reactions(msg_id,user_id,emoji) VALUES($1,$2,$3) ON CONFLICT(msg_id,user_id) DO UPDATE SET emoji=$3`,[msg.id,me.id,e]);
    await sql(`UPDATE tq_dm_messages SET updated_at=now() WHERE id=$1`,[msg.id]);
    return res.json({ok:1});}
   if(a==='dm_block'){if(!isOwner||!thread)return res.status(403).json({error:'owner-only'});
    await sql(`INSERT INTO tq_blocks(user_id,blocked) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,thread.user_id]);
    return res.json({ok:1});}
   return res.status(400).json({error:'action'});}

  // ---- Stage B channel: owner/admins post, students join/read/react ----
  if(a.startsWith('channel_')){
   const info=await channelInfoFor(me);
   if(a==='channel_info')return res.json({channel:info});
   if(a==='channel_open'||a==='channel_poll'){
    const after=+b.after||0;
    const[posts,admins,incoming_call]=await Promise.all([channelPosts(me,50),
      sql(`SELECT u.id,u.name,u.username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END avatar FROM tq_channel_admins ca JOIN tq_users u ON u.id=ca.user_id ORDER BY ca.added_at`),
      incomingCallFor(me)]);
    const maxId=posts.length?posts[posts.length-1].id:0;
    await Promise.all([
      sql(`INSERT INTO tq_channel_views(post_id,user_id) SELECT id,$1 FROM tq_channel_posts WHERE NOT deleted ON CONFLICT DO NOTHING`,[me.id]).catch(()=>[]),
      info.joined&&maxId?sql(`UPDATE tq_channel_subs SET last_read=GREATEST(last_read,$1) WHERE user_id=$2`,[maxId,me.id]):Promise.resolve([])]);
    const out=after?posts.filter(x=>+x.id>after||new Date(x.updated_at)>new Date(b.since||0)):posts;
    return res.json({channel:{...info,unread:0},posts:out,admins,incoming_call,now:new Date().toISOString()});}
   if(a==='channel_join'){await sql(`INSERT INTO tq_channel_subs(user_id,last_read) VALUES($1,COALESCE((SELECT max(id) FROM tq_channel_posts),0)) ON CONFLICT(user_id) DO NOTHING`,[me.id]);
    return res.json({ok:1,channel:await channelInfoFor(me)});}
   if(a==='channel_leave'){await sql(`DELETE FROM tq_channel_subs WHERE user_id=$1`,[me.id]);
    return res.json({ok:1,channel:await channelInfoFor(me)});}
   if(a==='channel_mute'){await sql(`INSERT INTO tq_channel_subs(user_id,muted) VALUES($1,$2) ON CONFLICT(user_id) DO UPDATE SET muted=$2`,[me.id,!!b.muted]);
    return res.json({ok:1,channel:await channelInfoFor(me)});}
   if(a==='channel_post'){if(!info.can_post)return res.status(403).json({error:'channel-posters-only'});
    if(!rate('chpost'+me.id,30,60000))return res.status(429).json({error:'slow'});
    const body=esc(b.body).trim();const photo=b.photo?String(b.photo):null;
    if(photo&&(!/^data:image\/jpeg;base64,/.test(photo)||photo.length>273100))return res.status(413).json({error:'photo-big'});
    if(!body&&!photo)return res.status(400).json({error:'empty'});
    const post=(await sql(`INSERT INTO tq_channel_posts(author,body,photo,cid) VALUES($1,$2,$3,$4)
     ON CONFLICT(author,cid) WHERE cid IS NOT NULL DO UPDATE SET body=tq_channel_posts.body RETURNING *`,
     [me.id,body,photo,String(b.cid||crypto.randomUUID())]))[0];
    post.author_name=me.name;post.author_avatar=me.avatar;post.views=0;post.reactions=[];
    return res.json({post});}
   if(a==='channel_edit'){const body=esc(b.body).trim();if(!body)return res.status(400).json({error:'empty'});
    const r=await sql(`UPDATE tq_channel_posts SET body=$1,edited=true,updated_at=now() WHERE id=$2 AND author=$3 AND NOT deleted RETURNING id`,[body,+b.id,me.id]);
    if(!r.length)return res.status(403).json({error:'own-post-only'});return res.json({ok:1});}
   if(a==='channel_delete'){const r=await sql(`UPDATE tq_channel_posts SET deleted=true,body='',photo=NULL,pinned=false,updated_at=now() WHERE id=$1 AND NOT deleted AND (author=$2 OR $3) RETURNING id`,[+b.id,me.id,info.is_owner]);
    if(!r.length)return res.status(403).json({error:'own-post-only'});return res.json({ok:1});}
   if(a==='channel_pin'){if(!info.can_post)return res.status(403).json({error:'channel-posters-only'});
    if(b.pinned)await sql(`UPDATE tq_channel_posts SET pinned=false,updated_at=now() WHERE pinned`);
    await sql(`UPDATE tq_channel_posts SET pinned=$1,updated_at=now() WHERE id=$2 AND NOT deleted`,[!!b.pinned,+b.id]);
    return res.json({ok:1});}
   if(a==='channel_react'){if(!info.joined)return res.status(403).json({error:'join-first'});
    const e=String(b.emoji||'');if(!CH_REACT.includes(e))return res.status(400).json({error:'emoji'});
    const post=(await sql(`SELECT id FROM tq_channel_posts WHERE id=$1 AND NOT deleted`,[+b.id]))[0];
    if(!post)return res.status(404).json({error:'post'});
    const ex=await sql(`SELECT emoji FROM tq_channel_reactions WHERE post_id=$1 AND user_id=$2`,[post.id,me.id]);
    if(ex[0]?.emoji===e)await sql(`DELETE FROM tq_channel_reactions WHERE post_id=$1 AND user_id=$2`,[post.id,me.id]);
    else await sql(`INSERT INTO tq_channel_reactions(post_id,user_id,emoji) VALUES($1,$2,$3) ON CONFLICT(post_id,user_id) DO UPDATE SET emoji=$3`,[post.id,me.id,e]);
    await sql(`UPDATE tq_channel_posts SET updated_at=now() WHERE id=$1`,[post.id]);
    return res.json({ok:1});}
   if(a==='channel_search'){const q='%'+esc(b.q).slice(0,80)+'%';
    const posts=await sql(`SELECT p.id,p.author,p.body,p.photo,p.pinned,p.edited,p.created_at,u.name author_name,
     (SELECT count(*)::int FROM tq_channel_views WHERE post_id=p.id) views,'[]'::json reactions
     FROM tq_channel_posts p JOIN tq_users u ON u.id=p.author
     WHERE NOT p.deleted AND p.body ILIKE $1 ORDER BY p.id DESC LIMIT 50`,[q]);
    return res.json({posts:posts.reverse()});}
   if(a==='channel_update'){if(!info.can_post)return res.status(403).json({error:'channel-posters-only'});
    const photo=b.photo===undefined?info.photo:(b.photo||null);
    if(photo&&String(photo).length>82000)return res.status(413).json({error:'photo-big'});
    await sql(`UPDATE tq_channel SET name=$1,bio=$2,photo=$3 WHERE id=1`,
     [esc(b.name).trim().slice(0,80)||info.name,esc(b.bio).slice(0,300),photo]);
    return res.json({ok:1,channel:await channelInfoFor(me)});}
   if(a==='channel_admin_add'){if(!info.is_owner)return res.status(403).json({error:'owner-only'});
    const ident=cleanUsername(b.username);
    const u=(await sql(`SELECT id,name,username FROM tq_users WHERE lower(username)=$1`,[ident]))[0];
    if(!u)return res.status(404).json({error:'no-user'});
    await sql(`INSERT INTO tq_channel_admins(user_id,added_by) VALUES($1,$2) ON CONFLICT DO NOTHING`,[u.id,me.id]);
    return res.json({ok:1,admin:u});}
   if(a==='channel_admin_remove'){if(!info.is_owner)return res.status(403).json({error:'owner-only'});
    await sql(`DELETE FROM tq_channel_admins WHERE user_id=$1`,[+b.user_id]);return res.json({ok:1});}
   return res.status(400).json({error:'action'});}
  // ---- Private direct chat between any two people (@username) ----
  if(a==='list_direct'){const threads=await directsFor(me);return res.json({threads});}
  if(a.startsWith('p2p_')){
   let thread=null,other=null;
   if(b.thread_id){thread=(await sql(`SELECT * FROM tq_p2p_threads WHERE id=$1 AND (user_a=$2 OR user_b=$2)`,[+b.thread_id,me.id]))[0]||null;}
   else if(b.user_id&&+b.user_id!==+me.id){
    other=(await sql(`SELECT id,name,username,avatar,bio,last_seen FROM tq_users WHERE id=$1`,[+b.user_id]))[0]||null;
    if(other)thread=await p2pThread(me.id,other.id);}
   if(!thread)return res.status(404).json({error:'thread'});
   const otherId=+thread.user_a===+me.id?+thread.user_b:+thread.user_a;
   if(a==='p2p_thread'){const after=+b.after||0;
    const[{messages,changes},otherRows,incoming_call]=await Promise.all([
      p2pMessages(thread.id,me.id,after,b.since),
      sql(`SELECT id,name,username,CASE WHEN length(COALESCE(avatar,''))<24000 THEN avatar ELSE NULL END avatar,bio,last_seen FROM tq_users WHERE id=$1`,[otherId]),
      incomingCallFor(me)]);
    other=otherRows[0]||null;
    const last=Math.max(after,messages.at(-1)?.id||0);
    const[seen]=await Promise.all([
      sql(`SELECT user_id,last_id,typing_until FROM tq_p2p_seen WHERE thread_id=$1`,[thread.id]),
      last?sql(`INSERT INTO tq_p2p_seen(thread_id,user_id,last_id) VALUES($1,$2,$3) ON CONFLICT(thread_id,user_id) DO UPDATE SET last_id=GREATEST(tq_p2p_seen.last_id,$3)`,[thread.id,me.id,last]):Promise.resolve([])]);
    return res.json({thread_id:thread.id,messages,changes,other:pubUser(other),seen,incoming_call,now:new Date().toISOString()});}
   if(a==='p2p_send'){if(!rate('p2psend'+me.id,60,60000))return res.status(429).json({error:'slow'});
    const bl=await sql(`SELECT 1 FROM tq_blocks WHERE user_id=$1 AND blocked=$2`,[otherId,me.id]);
    if(bl.length)return res.status(403).json({error:'blocked'});
    const kind=['text','photo','voice','video','file','gift'].includes(b.kind)?b.kind:'text';
    const body=kind==='text'?esc(b.body).trim():kind==='gift'?(cleanGift(b.body)||''):String(b.body||'').slice(0,700000);
    if(kind==='gift'&&!body)return res.status(400).json({error:'bad-gift'});
    if(!body)return res.status(400).json({error:'empty'});
    let replyTo=b.reply_to?+b.reply_to:null;
    const m=(await sql(`INSERT INTO tq_p2p_messages(thread_id,sender,body,kind,meta,reply_to,cid) VALUES($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT(sender,cid) WHERE cid IS NOT NULL DO UPDATE SET body=tq_p2p_messages.body RETURNING *`,
     [thread.id,me.id,body,kind,esc(b.meta).slice(0,300),replyTo,String(b.cid||crypto.randomUUID())]))[0];
    m.sender_name=me.name;m.reactions=[];
    await sql(`UPDATE tq_p2p_threads SET updated_at=now() WHERE id=$1`,[thread.id]);
    return res.json({message:m,thread_id:thread.id});}
   if(a==='p2p_typing'){await sql(`INSERT INTO tq_p2p_seen(thread_id,user_id,typing_until) VALUES($1,$2,now()+interval '6 seconds')
     ON CONFLICT(thread_id,user_id) DO UPDATE SET typing_until=now()+interval '6 seconds'`,[thread.id,me.id]);return res.json({ok:1});}
   if(a==='p2p_seen'){await sql(`INSERT INTO tq_p2p_seen(thread_id,user_id,last_id) VALUES($1,$2,$3) ON CONFLICT(thread_id,user_id) DO UPDATE SET last_id=GREATEST(tq_p2p_seen.last_id,$3)`,[thread.id,me.id,+b.last_id||0]);return res.json({ok:1});}
   if(a==='p2p_edit'){await sql(`UPDATE tq_p2p_messages SET body=$1,edited=true,updated_at=now() WHERE id=$2 AND thread_id=$3 AND sender=$4 AND kind='text' AND NOT deleted`,[esc(b.body),+b.id,thread.id,me.id]);return res.json({ok:1});}
   if(a==='p2p_delete'){
    if(b.mode==='me'){await sql(`INSERT INTO tq_p2p_hidden(user_id,msg_id) SELECT $1,id FROM tq_p2p_messages WHERE id=$2 AND thread_id=$3 ON CONFLICT DO NOTHING`,[me.id,+b.id,thread.id]);return res.json({ok:1,mode:'me'});}
    const r=await sql(`UPDATE tq_p2p_messages SET deleted=true,body='',updated_at=now() WHERE id=$1 AND thread_id=$2 AND sender=$3 AND created_at>now()-interval '48 hours' RETURNING id`,[+b.id,thread.id,me.id]);
    if(!r.length)return res.status(403).json({error:'delete-window'});
    return res.json({ok:1,mode:'both'});}
   if(a==='p2p_react'){const msg=(await sql(`SELECT id FROM tq_p2p_messages WHERE id=$1 AND thread_id=$2 AND NOT deleted`,[+b.id,thread.id]))[0];
    if(!msg)return res.status(404).json({error:'message'});
    const e=String(b.emoji||'❤️').slice(0,8);
    const ex=await sql(`SELECT emoji FROM tq_p2p_reactions WHERE msg_id=$1 AND user_id=$2`,[msg.id,me.id]);
    if(ex[0]?.emoji===e)await sql(`DELETE FROM tq_p2p_reactions WHERE msg_id=$1 AND user_id=$2`,[msg.id,me.id]);
    else await sql(`INSERT INTO tq_p2p_reactions(msg_id,user_id,emoji) VALUES($1,$2,$3) ON CONFLICT(msg_id,user_id) DO UPDATE SET emoji=$3`,[msg.id,me.id,e]);
    await sql(`UPDATE tq_p2p_messages SET updated_at=now() WHERE id=$1`,[msg.id]);
    return res.json({ok:1});}
   if(a==='p2p_block'){await sql(`INSERT INTO tq_blocks(user_id,blocked) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,otherId]);return res.json({ok:1});}
   if(a==='p2p_report'){await sql(`INSERT INTO tq_reports(reporter,msg_id,reason) VALUES($1,$2,$3)`,[me.id,+b.id||null,esc(b.reason)]);return res.json({ok:1});}
   return res.status(400).json({error:'action'});}
  if(a.startsWith('voice_')){
   if(a==='voice_config')return res.json(callIceServers());
   await expireStaleCalls();
   if(a==='voice_start'){const callee=+b.user_id;if(!callee||callee===+me.id)return res.status(400).json({error:'user'});
    if(!rate('vcall'+me.id,10,60000))return res.status(429).json({error:'slow'});
    const u=(await sql(`SELECT id,name,username,last_seen,
      (last_seen IS NOT NULL AND last_seen>now()-interval '${PRESENCE_FRESH_SEC} seconds') online
      FROM tq_users WHERE id=$1`,[callee]))[0];
    if(!u)return res.status(404).json({error:'no-user'});
    const bl=await sql(`SELECT 1 FROM tq_blocks WHERE user_id=$1 AND blocked=$2`,[callee,me.id]);
    if(bl.length)return res.status(403).json({error:'blocked'});
    await sql(`UPDATE tq_voice_calls SET status='ended',ended_at=now(),updated_at=now() WHERE caller=$1 AND status IN ('ringing','active')`,[me.id]);
    // busy: callee already ringing/active with someone — honest busy, no fake ring
    const busy=(await sql(`SELECT id FROM tq_voice_calls WHERE (caller=$1 OR callee=$1)
      AND status IN ('ringing','active') AND created_at>now()-interval '3 minutes' LIMIT 1`,[callee]))[0];
    if(busy){
     const c=(await sql(`INSERT INTO tq_voice_calls(caller,callee,status,end_reason,ended_at) VALUES($1,$2,'busy','busy',now()) RETURNING *`,[me.id,callee]))[0];
     await callEntry(c,'busy');
     return res.json({busy:true,call:c,callee:u});}
    // offline: presence stale — NO ringing, missed entry only
    if(!u.online){
     const c=(await sql(`INSERT INTO tq_voice_calls(caller,callee,status,end_reason,ended_at) VALUES($1,$2,'missed','offline',now()) RETURNING *`,[me.id,callee]))[0];
     await callEntry(c,'offline');
     return res.json({offline:true,call:c,callee:u});}
    const c=(await sql(`INSERT INTO tq_voice_calls(caller,callee) VALUES($1,$2) RETURNING *`,[me.id,callee]))[0];
    return res.json({call:c,callee:u,ringing:true,...callIceServers()});}
   if(a==='voice_incoming')return res.json({incoming_call:await incomingCallFor(me)});
   const call=(await sql(`SELECT * FROM tq_voice_calls WHERE id=$1 AND (caller=$2 OR callee=$2)`,[+b.call_id,me.id]))[0];
   if(!call)return res.status(404).json({error:'call'});
   const peer=+call.caller===+me.id?+call.callee:+call.caller;
   if(a==='voice_poll'){const signals=await sql(`SELECT id,kind,payload,from_user,created_at FROM tq_voice_signals WHERE call_id=$1 AND to_user=$2 AND id>$3 ORDER BY id LIMIT 80`,[call.id,me.id,+b.after||0]);
    sql(`UPDATE tq_voice_calls SET updated_at=now() WHERE id=$1 AND status IN ('ringing','active')`,[call.id]).catch(()=>{});
    sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]).catch(()=>{});
    return res.json({call,signals});}
   if(a==='voice_signal'){if(!['offer','answer','ice'].includes(b.kind))return res.status(400).json({error:'kind'});
    const payload=String(b.payload||'');if(payload.length>60000)return res.status(413).json({error:'big'});
    const r=(await sql(`INSERT INTO tq_voice_signals(call_id,from_user,to_user,kind,payload) VALUES($1,$2,$3,$4,$5) RETURNING id`,[call.id,me.id,peer,b.kind,payload]))[0];
    sql(`UPDATE tq_voice_calls SET updated_at=now() WHERE id=$1`,[call.id]).catch(()=>{});
    return res.json({ok:1,id:r.id});}
   if(a==='voice_answer'){if(+call.callee!==+me.id||call.status!=='ringing')return res.status(409).json({error:'call-state'});
    await sql(`UPDATE tq_voice_calls SET status='active',answered_at=now(),updated_at=now() WHERE id=$1`,[call.id]);
    sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]).catch(()=>{});
    return res.json({ok:1,status:'active',...callIceServers()});}
   if(a==='voice_decline'){if(+call.callee!==+me.id)return res.status(403).json({error:'call-state'});
    const busy=b.reason==='busy';
    const r=await sql(`UPDATE tq_voice_calls SET status=$2,end_reason=$2,ended_at=now(),updated_at=now()
     WHERE id=$1 AND status='ringing' RETURNING *`,[call.id,busy?'busy':'declined']);
    if(r[0])await callEntry(r[0],busy?'busy':'declined');
    return res.json({ok:1});}
   if(a==='voice_end'){
    const r=await sql(`UPDATE tq_voice_calls SET
      status=CASE WHEN status='ringing' THEN 'missed' ELSE 'ended' END,
      end_reason=CASE WHEN status='ringing' THEN 'cancelled' ELSE 'ended' END,
      ended_at=now(),updated_at=now()
      WHERE id=$1 AND status IN ('ringing','active') RETURNING *`,[call.id]);
    if(r[0])await callEntry(r[0],r[0].status==='missed'?'missed':'ended');
    return res.json({ok:1});}
   return res.status(400).json({error:'action'});}
  const gid=+b.group_id;if(!gid)return res.status(400).json({error:'group'});
  const role=await member(gid,me.id);if(!role)return res.status(403).json({error:'not-member'});
  if(a==='members'){const members=await sql(`SELECT u.id,u.name,u.username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END avatar,u.bio,u.last_seen,m.role,m.joined FROM tq_members m JOIN tq_users u ON u.id=m.user_id WHERE m.group_id=$1 ORDER BY m.joined`,[gid]);
   const seen=await sql(`SELECT user_id,last_id,typing_until FROM tq_seen WHERE group_id=$1`,[gid]);
   const group=(await sql(`SELECT * FROM tq_groups WHERE id=$1`,[gid]))[0];
   const call=(await sql(`SELECT c.*,(SELECT json_agg(json_build_object('id',u.id,'name',u.name,'avatar',u.avatar)) FROM tq_call_members cm JOIN tq_users u ON u.id=cm.user_id WHERE cm.call_id=c.id AND cm.left_at IS NULL) participants FROM tq_calls c WHERE c.group_id=$1 AND c.active AND c.created_at>now()-interval '2 hours' ORDER BY c.id DESC LIMIT 1`,[gid]))[0]||null;
   return res.json({members,seen,role,group,call});}
  if(a==='leave'){await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,cid) VALUES($1,$2,$3,'system',$4)`,[gid,me.id,me.name+' left the group','sys-leave-'+gid+'-'+me.id+'-'+Date.now()]).catch(()=>{});
   await sql(`DELETE FROM tq_members WHERE group_id=$1 AND user_id=$2`,[gid,me.id]);return res.json({ok:1});}
  if(a==='set_role'){const g=(await sql(`SELECT owner FROM tq_groups WHERE id=$1`,[gid]))[0];
   if(!g||+g.owner!==+me.id)return res.status(403).json({error:'group-owner-only'});
   const target=+b.user_id,newRole=b.role==='admin'?'admin':'member';
   if(!target||target===+me.id)return res.status(400).json({error:'target'});
   await sql(`UPDATE tq_members SET role=$1 WHERE group_id=$2 AND user_id=$3`,[newRole,gid,target]);
   return res.json({ok:1,role:newRole});}
  if(a==='remove_member'){if(role!=='admin')return res.status(403).json({error:'admin'});
   const g=(await sql(`SELECT owner FROM tq_groups WHERE id=$1`,[gid]))[0];
   if(g&&+b.user_id===+g.owner)return res.status(403).json({error:'cannot-remove-owner'});
   await sql(`DELETE FROM tq_members WHERE group_id=$1 AND user_id=$2 AND user_id<>$3`,[gid,+b.user_id,me.id]);return res.json({ok:1});}
  if(a==='rotate_invite'){if(role!=='admin')return res.status(403).json({error:'admin'});
   const invite=crypto.randomBytes(6).toString('base64url');
   await sql(`UPDATE tq_groups SET invite=$1 WHERE id=$2`,[invite,gid]);return res.json({invite});}
  if(a==='send'){if(!rate('send'+me.id,60,60000))return res.status(429).json({error:'slow'});
   const kind=['text','photo','voice','video','file'].includes(b.kind)?b.kind:'text';
   const body=String(b.body||'').slice(0,kind==='text'?4000:700000);if(!body)return res.status(400).json({error:'empty'});
   const m=(await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,reply_to,cid,meta,forwarded) VALUES($1,$2,$3,$4,$5,$6,$7,$8)
    ON CONFLICT(sender,cid) WHERE cid IS NOT NULL DO UPDATE SET body=tq_messages.body RETURNING *`,
    [gid,me.id,body,kind,b.reply_to||null,String(b.cid||crypto.randomUUID()),esc(b.meta).slice(0,300),!!b.forwarded]))[0];
   await sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]);return res.json({message:m});}
  if(a==='poll'){const after=+b.after||0;
   const msgs=await sql(`SELECT m.id,m.group_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.pinned,m.forwarded,m.cid,m.created_at,m.updated_at,u.name sender_name,
    COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
    FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1 AND m.id>$2
    AND m.sender NOT IN (SELECT blocked FROM tq_blocks WHERE user_id=$3) AND m.id NOT IN (SELECT msg_id FROM tq_hidden WHERE user_id=$3) ORDER BY m.id LIMIT 100`,[gid,after,me.id]);
   const seen=await sql(`SELECT user_id,last_id,typing_until FROM tq_seen WHERE group_id=$1`,[gid]);
   const since=b.since||new Date(Date.now()-10000).toISOString();
   const changes=await sql(`SELECT m.id,m.group_id,m.sender,CASE WHEN m.kind='text' THEN m.body ELSE '' END body,m.kind,m.reply_to,m.edited,m.deleted,m.pinned,m.forwarded,m.meta,m.created_at,m.updated_at,u.name sender_name,
    COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
    FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1 AND m.updated_at>$2 AND m.id<=$3 ORDER BY m.updated_at LIMIT 60`,[gid,since,after]);
   const members=await sql(`SELECT u.id,u.name,u.username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END avatar,u.bio,u.last_seen,m.role FROM tq_members m JOIN tq_users u ON u.id=m.user_id WHERE m.group_id=$1`,[gid]);
   const call=(await sql(`SELECT c.*,(SELECT json_agg(json_build_object('id',u.id,'name',u.name,'avatar',u.avatar)) FROM tq_call_members cm JOIN tq_users u ON u.id=cm.user_id WHERE cm.call_id=c.id AND cm.left_at IS NULL) participants FROM tq_calls c WHERE c.group_id=$1 AND c.active AND c.created_at>now()-interval '2 hours' ORDER BY c.id DESC LIMIT 1`,[gid]))[0]||null;
   return res.json({messages:msgs,seen,changes,members,call,now:new Date().toISOString()});}
  if(a==='history'){const msgs=await sql(`SELECT m.id,m.group_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.pinned,m.forwarded,m.cid,m.created_at,m.updated_at,u.name sender_name,
    COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
    FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1
    AND m.sender NOT IN (SELECT blocked FROM tq_blocks WHERE user_id=$2) AND m.id NOT IN (SELECT msg_id FROM tq_hidden WHERE user_id=$2) ORDER BY m.id DESC LIMIT 60`,[gid,me.id]);
   return res.json({messages:msgs.reverse()});}
  if(a==='edit'){await sql(`UPDATE tq_messages SET body=$1,edited=true,updated_at=now() WHERE id=$2 AND sender=$3 AND group_id=$4 AND kind='text'`,[esc(b.body),+b.id,me.id,gid]);return res.json({ok:1});}
  if(a==='delete'){const r=await sql(`UPDATE tq_messages SET deleted=true,body='',pinned=false,updated_at=now() WHERE id=$1 AND group_id=$2 AND ((sender=$3 AND created_at>now()-interval '48 hours') OR $4='admin') RETURNING id`,[+b.id,gid,me.id,role]);if(!r.length)return res.status(403).json({error:'delete-window'});return res.json({ok:1,mode:'both'});}
  if(a==='react'){const e=String(b.emoji||'❤️').slice(0,8);await sql(`UPDATE tq_messages SET updated_at=now() WHERE id=$1 AND group_id=$2`,[+b.id,gid]);
   const ex=await sql(`SELECT emoji FROM tq_reactions WHERE msg_id=$1 AND user_id=$2`,[+b.id,me.id]);
   if(ex[0]?.emoji===e)await sql(`DELETE FROM tq_reactions WHERE msg_id=$1 AND user_id=$2`,[+b.id,me.id]);
   else await sql(`INSERT INTO tq_reactions(msg_id,user_id,emoji) VALUES($1,$2,$3) ON CONFLICT(msg_id,user_id) DO UPDATE SET emoji=$3`,[+b.id,me.id,e]);
   return res.json({ok:1});}
  if(a==='seen'){await sql(`INSERT INTO tq_seen(group_id,user_id,last_id) VALUES($1,$2,$3) ON CONFLICT(group_id,user_id) DO UPDATE SET last_id=GREATEST(tq_seen.last_id,$3)`,[gid,me.id,+b.last_id||0]);return res.json({ok:1});}
  if(a==='typing'){await sql(`INSERT INTO tq_seen(group_id,user_id,typing_until) VALUES($1,$2,now()+interval '6 seconds') ON CONFLICT(group_id,user_id) DO UPDATE SET typing_until=now()+interval '6 seconds'`,[gid,me.id]);return res.json({ok:1});}
  if(a==='pin'){if(role!=='admin')return res.status(403).json({error:'admin'});
   await sql(`UPDATE tq_messages SET pinned=$1,updated_at=now() WHERE id=$2 AND group_id=$3 AND NOT deleted`,[!!b.pinned,+b.id,gid]);return res.json({ok:1});}
  if(a==='delete_me'){await sql(`INSERT INTO tq_hidden(user_id,msg_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,+b.id]);return res.json({ok:1});}
  if(a==='search'){const q='%'+esc(b.q).slice(0,80)+'%';
   const msgs=await sql(`SELECT m.id,m.group_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.created_at,m.updated_at,u.name sender_name,'[]'::json reactions FROM tq_messages m JOIN tq_users u ON u.id=m.sender
   WHERE m.group_id=$1 AND m.kind='text' AND NOT m.deleted AND m.body ILIKE $2 ORDER BY m.id DESC LIMIT 50`,[gid,q]);
   return res.json({messages:msgs.reverse()});}
  if(a==='forward'){const target=+b.target_group_id;if(!target||!(await member(target,me.id)))return res.status(403).json({error:'not-member'});
   const src=(await sql(`SELECT * FROM tq_messages WHERE id=$1 AND group_id=$2 AND NOT deleted`,[+b.id,gid]))[0];
   if(!src)return res.status(404).json({error:'message'});
   const m=(await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,cid,meta,forwarded) VALUES($1,$2,$3,$4,$5,$6,true) RETURNING *`,
   [target,me.id,src.body,src.kind,String(b.cid||crypto.randomUUID()),src.meta||'']))[0];return res.json({message:m});}
  if(a==='group_update'){if(role!=='admin')return res.status(403).json({error:'admin'});
   const old=(await sql(`SELECT photo FROM tq_groups WHERE id=$1`,[gid]))[0];
   const g=(await sql(`UPDATE tq_groups SET name=$1,description=$2,photo=$3 WHERE id=$4 RETURNING *`,
   [esc(b.name).slice(0,80)||'Group',esc(b.description).slice(0,300),b.photo===undefined?(old?.photo||null):(String(b.photo||'').slice(0,200000)||null),gid]))[0];
   return res.json({group:g});}
  if(a==='call_start'){let call=(await sql(`SELECT * FROM tq_calls WHERE group_id=$1 AND active AND created_at>now()-interval '2 hours' ORDER BY id DESC LIMIT 1`,[gid]))[0];
   if(!call)call=(await sql(`INSERT INTO tq_calls(group_id,starter) VALUES($1,$2) RETURNING *`,[gid,me.id]))[0];
   await sql(`INSERT INTO tq_call_members(call_id,user_id) VALUES($1,$2) ON CONFLICT(call_id,user_id) DO UPDATE SET left_at=NULL,joined=now()`,[call.id,me.id]);
   await sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`,[me.id]);return res.json({call});}
  if(a==='call_leave'){await sql(`UPDATE tq_call_members SET left_at=now() WHERE call_id=$1 AND user_id=$2`,[+b.call_id,me.id]);
   const left=await sql(`SELECT count(*)::int c FROM tq_call_members WHERE call_id=$1 AND left_at IS NULL`,[+b.call_id]);
   if(!left[0].c)await sql(`UPDATE tq_calls SET active=false,ended_at=now() WHERE id=$1`,[+b.call_id]);return res.json({ok:1});}
  if(a==='call_signal'){const call=(await sql(`SELECT * FROM tq_calls WHERE id=$1 AND group_id=$2 AND active`,[+b.call_id,gid]))[0];
   if(!call)return res.status(404).json({error:'call'});
   await sql(`INSERT INTO tq_call_signals(call_id,from_user,to_user,kind,payload) VALUES($1,$2,$3,$4,$5)`,
   [call.id,me.id,+b.to_user,String(b.kind||'').slice(0,20),String(b.payload||'').slice(0,60000)]);return res.json({ok:1});}
  if(a==='call_poll'){const after=+b.after||0;
   const signals=await sql(`SELECT * FROM tq_call_signals WHERE call_id=$1 AND to_user=$2 AND id>$3 ORDER BY id LIMIT 80`,[+b.call_id,me.id,after]);
   const participants=await sql(`SELECT u.id,u.name,u.avatar FROM tq_call_members cm JOIN tq_users u ON u.id=cm.user_id WHERE cm.call_id=$1 AND cm.left_at IS NULL`,[+b.call_id]);
   const call=(await sql(`SELECT * FROM tq_calls WHERE id=$1 AND group_id=$2`,[+b.call_id,gid]))[0]||null;
   return res.json({signals,participants,call});}
  if(a==='report'){await sql(`INSERT INTO tq_reports(reporter,msg_id,reason) VALUES($1,$2,$3)`,[me.id,+b.id,esc(b.reason)]);return res.json({ok:1});}
  if(a==='block'){await sql(`INSERT INTO tq_blocks(user_id,blocked) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,+b.user_id]);return res.json({ok:1});}
  return res.status(400).json({error:'action'});
 }catch(e){console.error('tq group',e.message);
  if(e.code==='DB_NOT_SET')return res.status(503).json({error:'db-not-set'});
  return res.status(500).json({error:'server'});}};

module.exports._test={REVIEW_INTERVALS,splitMistakes,reviewItemsFromDay,nextReview,reviewSummary,addDaysStr,GIFT_IDS,cleanGift,cleanGiftShelf};
