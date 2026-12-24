// تفهیم القرآن group messaging — separate tables tq_*, never Angi private chat.
const crypto=require('crypto');
const DB=()=> (process.env.TAFHIM_DB_URL||process.env.DATABASE_URL||process.env.POSTGRES_URL||process.env.POSTGRES_PRISMA_URL||process.env.NEON_DATABASE_URL||'').replace(/^psql\s+/,'').replace(/^['"]|['"]$/g,'');
async function sql(q,p=[]){const u=DB();if(!u)throw Object.assign(new Error('db-not-set'),{code:'DB_NOT_SET'});
 const url=new URL(u);const host=url.hostname.replace('-pooler','');url.searchParams.delete('channel_binding');
 const r=await fetch('https://'+host+'/sql',{method:'POST',headers:{'Neon-Connection-String':url.toString(),'Content-Type':'application/json'},body:JSON.stringify({query:q,params:p})});
 const j=await r.json().catch(()=>({}));if(!r.ok)throw new Error('db '+r.status+' '+String(j.message||j.error||'').slice(0,200));return j.rows||[];}
let ready=false;
async function ensure(){if(ready)return;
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
 ready=true;}
const hash=(s)=>crypto.createHash('sha256').update(s).digest('hex');
const passHash=(pw,salt)=>crypto.scryptSync(pw,salt,32).toString('hex');
const esc=s=>String(s||'').slice(0,4000);
const rl=new Map();
function rate(k,limit,win){const now=Date.now();const a=(rl.get(k)||[]).filter(t=>now-t<win);if(a.length>=limit)return false;a.push(now);rl.set(k,a);return true;}
async function auth(req){const t=(req.headers.authorization||'').replace('Bearer ','');if(!t)return null;
 const r=await sql(`SELECT u.id,u.email,u.name,u.avatar FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`,[hash(t)]);return r[0]||null;}
async function member(gid,uid){const r=await sql(`SELECT role FROM tq_members WHERE group_id=$1 AND user_id=$2`,[gid,uid]);return r[0]?.role||null;}
module.exports=async(req,res)=>{
 res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization');
 if(req.method==='OPTIONS')return res.status(200).end();
 try{const b0=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});if(b0.action==='ping')return res.json({ok:1,db:!!DB()});await ensure();const b=typeof req.body==='string'?JSON.parse(req.body||'{}'):(req.body||{});
  const ip=req.headers['x-forwarded-for']||'x';
  if(!rate('ip'+ip,240,60000))return res.status(429).json({error:'slow'});
  const a=b.action;
  if(a==='register'||a==='login'){
   if(!rate('auth'+ip,60,600000))return res.status(429).json({error:'slow'});
   const email=String(b.email||'').trim().toLowerCase(),pw=String(b.password||'');
   if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||pw.length<8)return res.status(400).json({error:'bad'});
   let u;
   if(a==='register'){const name=esc(b.name).trim().slice(0,60);if(!name)return res.status(400).json({error:'name'});
    const salt=crypto.randomBytes(16).toString('hex');
    try{u=(await sql(`INSERT INTO tq_users(email,pass,salt,name,avatar) VALUES($1,$2,$3,$4,$5) RETURNING id,email,name,avatar`,[email,passHash(pw,salt),salt,name,String(b.avatar||'').slice(0,200000)||null]))[0];}
    catch(e){if(/duplicate|unique/i.test(e.message||''))return res.status(409).json({error:'exists'});throw e;}}
   else{const r=await sql(`SELECT * FROM tq_users WHERE email=$1`,[email]);const row=r[0];
    if(!row||crypto.timingSafeEqual(Buffer.from(passHash(pw,row.salt)),Buffer.from(row.pass))===false)return res.status(401).json({error:'wrong'});
    u={id:row.id,email:row.email,name:row.name,avatar:row.avatar};}
   const token=crypto.randomBytes(32).toString('hex');
   await sql(`INSERT INTO tq_sessions(th,user_id,expires) VALUES($1,$2,now()+interval '60 days')`,[hash(token),u.id]);
   return res.json({token,user:u,note:'email-verify-pending'});}
  const me=await auth(req);if(!me)return res.status(401).json({error:'login'});
  if(a==='me')return res.json({user:me});
  if(a==='logout'){await sql(`DELETE FROM tq_sessions WHERE th=$1`,[hash((req.headers.authorization||'').slice(7))]);return res.json({ok:1});}
  if(a==='profile'){await sql(`UPDATE tq_users SET name=$1,avatar=$2 WHERE id=$3`,[esc(b.name).slice(0,60)||me.name,String(b.avatar||'').slice(0,200000)||me.avatar,me.id]);return res.json({ok:1});}
  if(a==='create_group'){const name=esc(b.name).trim().slice(0,80);if(!name)return res.status(400).json({error:'name'});
   const invite=crypto.randomBytes(6).toString('base64url');
   const g=(await sql(`INSERT INTO tq_groups(name,owner,invite) VALUES($1,$2,$3) RETURNING *`,[name,me.id,invite]))[0];
   await sql(`INSERT INTO tq_members(group_id,user_id,role) VALUES($1,$2,'admin')`,[g.id,me.id]);return res.json({group:g});}
  if(a==='join'){const g=(await sql(`SELECT * FROM tq_groups WHERE invite=$1`,[String(b.invite||'').trim()]))[0];
   if(!g)return res.status(404).json({error:'invite'});
   await sql(`INSERT INTO tq_members(group_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING`,[g.id,me.id]);return res.json({group:g});}
  if(a==='list_groups'){const groups=await sql(`SELECT g.*,m.role,(SELECT count(*)::int FROM tq_members WHERE group_id=g.id) members,
   (SELECT body FROM tq_messages WHERE group_id=g.id AND NOT deleted ORDER BY id DESC LIMIT 1) last_body,
   (SELECT max(id) FROM tq_messages WHERE group_id=g.id) last_id,
   COALESCE((SELECT last_id FROM tq_seen WHERE group_id=g.id AND user_id=$1),0) seen_id
   FROM tq_groups g JOIN tq_members m ON m.group_id=g.id AND m.user_id=$1 ORDER BY g.id DESC`,[me.id]);
   return res.json({groups});}
  const gid=+b.group_id;if(!gid)return res.status(400).json({error:'group'});
  const role=await member(gid,me.id);if(!role)return res.status(403).json({error:'not-member'});
  if(a==='members'){const members=await sql(`SELECT u.id,u.name,u.avatar,m.role FROM tq_members m JOIN tq_users u ON u.id=m.user_id WHERE m.group_id=$1 ORDER BY m.joined`,[gid]);
   const seen=await sql(`SELECT user_id,last_id,typing_until FROM tq_seen WHERE group_id=$1`,[gid]);return res.json({members,seen,role});}
  if(a==='leave'){await sql(`DELETE FROM tq_members WHERE group_id=$1 AND user_id=$2`,[gid,me.id]);return res.json({ok:1});}
  if(a==='remove_member'){if(role!=='admin')return res.status(403).json({error:'admin'});
   await sql(`DELETE FROM tq_members WHERE group_id=$1 AND user_id=$2 AND user_id<>$3`,[gid,+b.user_id,me.id]);return res.json({ok:1});}
  if(a==='rotate_invite'){if(role!=='admin')return res.status(403).json({error:'admin'});
   const invite=crypto.randomBytes(6).toString('base64url');
   await sql(`UPDATE tq_groups SET invite=$1 WHERE id=$2`,[invite,gid]);return res.json({invite});}
  if(a==='send'){if(!rate('send'+me.id,60,60000))return res.status(429).json({error:'slow'});
   const kind=['text','photo','voice','file'].includes(b.kind)?b.kind:'text';
   const body=String(b.body||'').slice(0,kind==='text'?4000:700000);if(!body)return res.status(400).json({error:'empty'});
   const m=(await sql(`INSERT INTO tq_messages(group_id,sender,body,kind,reply_to,cid) VALUES($1,$2,$3,$4,$5,$6)
    ON CONFLICT(sender,cid) WHERE cid IS NOT NULL DO UPDATE SET body=tq_messages.body RETURNING *`,
    [gid,me.id,body,kind,b.reply_to||null,String(b.cid||crypto.randomUUID())]))[0];return res.json({message:m});}
  if(a==='poll'){const after=+b.after||0;
   const msgs=await sql(`SELECT m.*,u.name sender_name,u.avatar sender_avatar,
    COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
    FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1 AND m.id>$2
    AND m.sender NOT IN (SELECT blocked FROM tq_blocks WHERE user_id=$3) ORDER BY m.id LIMIT 100`,[gid,after,me.id]);
   const seen=await sql(`SELECT user_id,last_id,typing_until FROM tq_seen WHERE group_id=$1`,[gid]);
   return res.json({messages:msgs,seen});}
  if(a==='history'){const msgs=await sql(`SELECT m.*,u.name sender_name,u.avatar sender_avatar,
    COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
    FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1
    AND m.sender NOT IN (SELECT blocked FROM tq_blocks WHERE user_id=$2) ORDER BY m.id DESC LIMIT 80`,[gid,me.id]);
   return res.json({messages:msgs.reverse()});}
  if(a==='edit'){await sql(`UPDATE tq_messages SET body=$1,edited=true WHERE id=$2 AND sender=$3 AND group_id=$4 AND kind='text'`,[esc(b.body),+b.id,me.id,gid]);return res.json({ok:1});}
  if(a==='delete'){await sql(`UPDATE tq_messages SET deleted=true,body='' WHERE id=$1 AND group_id=$2 AND (sender=$3 OR $4='admin')`,[+b.id,gid,me.id,role]);return res.json({ok:1});}
  if(a==='react'){const e=String(b.emoji||'❤️').slice(0,8);
   const ex=await sql(`SELECT emoji FROM tq_reactions WHERE msg_id=$1 AND user_id=$2`,[+b.id,me.id]);
   if(ex[0]?.emoji===e)await sql(`DELETE FROM tq_reactions WHERE msg_id=$1 AND user_id=$2`,[+b.id,me.id]);
   else await sql(`INSERT INTO tq_reactions(msg_id,user_id,emoji) VALUES($1,$2,$3) ON CONFLICT(msg_id,user_id) DO UPDATE SET emoji=$3`,[+b.id,me.id,e]);
   return res.json({ok:1});}
  if(a==='seen'){await sql(`INSERT INTO tq_seen(group_id,user_id,last_id) VALUES($1,$2,$3) ON CONFLICT(group_id,user_id) DO UPDATE SET last_id=GREATEST(tq_seen.last_id,$3)`,[gid,me.id,+b.last_id||0]);return res.json({ok:1});}
  if(a==='typing'){await sql(`INSERT INTO tq_seen(group_id,user_id,typing_until) VALUES($1,$2,now()+interval '6 seconds') ON CONFLICT(group_id,user_id) DO UPDATE SET typing_until=now()+interval '6 seconds'`,[gid,me.id]);return res.json({ok:1});}
  if(a==='report'){await sql(`INSERT INTO tq_reports(reporter,msg_id,reason) VALUES($1,$2,$3)`,[me.id,+b.id,esc(b.reason)]);return res.json({ok:1});}
  if(a==='block'){await sql(`INSERT INTO tq_blocks(user_id,blocked) VALUES($1,$2) ON CONFLICT DO NOTHING`,[me.id,+b.user_id]);return res.json({ok:1});}
  return res.status(400).json({error:'action'});
 }catch(e){console.error('tq group',e.message);
  if(e.code==='DB_NOT_SET')return res.status(503).json({error:'db-not-set'});
  return res.status(500).json({error:'server'});}};
