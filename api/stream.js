// دارالحفاظ تفهیم القرآن — real-time stream (tq-v62).
// Server holds the connection open (SSE over fetch) and pushes new
// messages / typing / seen / incoming calls the moment they land in
// Neon. Inside, one tiny check query every ~300ms; full rows are
// fetched only when something actually changed. Client falls back to
// adaptive polling if the stream cannot stay up (weak net).
const crypto = require('crypto');
const DB = () => (process.env.TAFHIM_DB_URL || process.env.DATABASE_URL || process.env.POSTGRES_URL || process.env.POSTGRES_PRISMA_URL || process.env.NEON_DATABASE_URL || '').replace(/^psql\s+/, '').replace(/^['"]|['"]$/g, '');
async function sql(q, p = []) {
  const u = DB(); if (!u) throw new Error('db-not-set');
  const url = new URL(u); const host = url.hostname.replace('-pooler', ''); url.searchParams.delete('channel_binding');
  const r = await fetch('https://' + host + '/sql', { method: 'POST', headers: { 'Neon-Connection-String': url.toString(), 'Content-Type': 'application/json' }, body: JSON.stringify({ query: q, params: p }) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('db ' + r.status);
  return j.rows || [];
}
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MSG = `m.id,m.thread_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.cid,m.created_at,m.updated_at,u.name sender_name`;

async function auth(req) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  if (!t) return null;
  const r = await sql(`SELECT u.id,u.name,u.username FROM tq_sessions s JOIN tq_users u ON u.id=s.user_id WHERE s.th=$1 AND s.expires>now()`, [hash(t)]);
  return r[0] || null;
}
async function incoming(me) {
  const r = await sql(`SELECT c.id,c.caller,c.created_at,u.name caller_name,u.username caller_username,
    CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END caller_avatar
    FROM tq_voice_calls c JOIN tq_users u ON u.id=c.caller
    WHERE c.callee=$1 AND c.status='ringing' AND c.created_at>now()-interval '45 seconds'
    ORDER BY c.id DESC LIMIT 1`, [me.id]).catch(() => []);
  return r[0] || null;
}
// One cheap signature query per scope; compare, fetch only on change.
async function signature(me, b) {
  if (b.kind === 'p2p' || b.kind === 'dm') {
    const tbl = b.kind === 'p2p' ? 'tq_p2p_messages' : 'tq_dm_messages';
    const seenTbl = b.kind === 'p2p' ? 'tq_p2p_seen' : 'tq_dm_seen';
    const r = await sql(`SELECT
      (SELECT COALESCE(max(id),0) FROM ${tbl} WHERE thread_id=$1) mx,
      (SELECT COALESCE(max(updated_at)::text,'') FROM ${tbl} WHERE thread_id=$1) mu,
      (SELECT COALESCE(string_agg(last_id::text||':'||COALESCE(typing_until::text,''),',' ORDER BY 1),'') FROM ${seenTbl} WHERE thread_id=$1) sn,
      (SELECT COALESCE(max(id),0) FROM tq_voice_calls WHERE callee=$2 AND status='ringing' AND created_at>now()-interval '45 seconds') vc`,
      [b.thread_id, me.id]);
    return JSON.stringify(r[0]);
  }
  if (b.kind === 'group') {
    const r = await sql(`SELECT
      (SELECT COALESCE(max(id),0) FROM tq_messages WHERE group_id=$1) mx,
      (SELECT COALESCE(max(updated_at)::text,'') FROM tq_messages WHERE group_id=$1) mu,
      (SELECT COALESCE(string_agg(last_id::text||':'||COALESCE(typing_until::text,''),',' ORDER BY 1),'') FROM tq_seen WHERE group_id=$1) sn,
      (SELECT COALESCE(max(id),0) FROM tq_voice_calls WHERE callee=$2 AND status='ringing' AND created_at>now()-interval '45 seconds') vc`,
      [b.group_id, me.id]);
    return JSON.stringify(r[0]);
  }
  if (b.kind === 'channel') {
    const r = await sql(`SELECT (SELECT COALESCE(max(id),0) FROM tq_channel_posts WHERE NOT deleted) mx,
      (SELECT COALESCE(max(updated_at)::text,'') FROM tq_channel_posts) mu,
      (SELECT COALESCE(max(id),0) FROM tq_voice_calls WHERE callee=$1 AND status='ringing' AND created_at>now()-interval '45 seconds') vc`, [me.id]);
    return JSON.stringify(r[0]);
  }
  // list scope: anything new anywhere for me + incoming call
  const r = await sql(`SELECT
    (SELECT COALESCE(max(m.id),0) FROM tq_p2p_messages m JOIN tq_p2p_threads t ON t.id=m.thread_id WHERE t.user_a=$1 OR t.user_b=$1) p2p,
    (SELECT COALESCE(max(id),0) FROM tq_dm_messages) dm,
    (SELECT COALESCE(max(m.id),0) FROM tq_messages m JOIN tq_members mm ON mm.group_id=m.group_id AND mm.user_id=$1) grp,
    (SELECT COALESCE(max(id),0) FROM tq_channel_posts WHERE NOT deleted) ch,
    (SELECT COALESCE(max(id),0) FROM tq_voice_calls WHERE callee=$1 AND status='ringing' AND created_at>now()-interval '45 seconds') vc`, [me.id]);
  return JSON.stringify(r[0]);
}
async function payload(me, b) {
  const after = +b.after || 0, since = b.since || new Date(Date.now() - 20000).toISOString();
  const inc = await incoming(me);
  if (b.kind === 'p2p' || b.kind === 'dm') {
    const tbl = b.kind === 'p2p' ? 'tq_p2p_messages' : 'tq_dm_messages';
    const hid = b.kind === 'p2p' ? 'tq_p2p_hidden' : 'tq_dm_hidden';
    const react = b.kind === 'p2p' ? 'tq_p2p_reactions' : 'tq_dm_reactions';
    const seenTbl = b.kind === 'p2p' ? 'tq_p2p_seen' : 'tq_dm_seen';
    const extra = b.kind === 'dm' ? ',m.from_owner' : '';
    const base = `SELECT ${MSG}${extra},
      COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM ${react} WHERE msg_id=m.id),'[]') reactions
      FROM ${tbl} m JOIN tq_users u ON u.id=m.sender
      WHERE m.thread_id=$1 AND m.id NOT IN (SELECT msg_id FROM ${hid} WHERE user_id=$2)`;
    const [messages, changes, seen] = await Promise.all([
      sql(base + ` AND m.id>$3 ORDER BY m.id LIMIT 100`, [b.thread_id, me.id, after]),
      sql(base + ` AND m.id<=$3 AND m.updated_at>$4 ORDER BY m.updated_at LIMIT 60`, [b.thread_id, me.id, after, since]),
      sql(`SELECT * FROM ${seenTbl} WHERE thread_id=$1`, [b.thread_id])]);
    const last = Math.max(after, messages.at(-1)?.id || 0);
    if (last) {
      if (b.kind === 'p2p') sql(`INSERT INTO tq_p2p_seen(thread_id,user_id,last_id) VALUES($1,$2,$3) ON CONFLICT(thread_id,user_id) DO UPDATE SET last_id=GREATEST(tq_p2p_seen.last_id,$3)`, [b.thread_id, me.id, last]).catch(() => {});
    }
    return { messages, changes, seen, incoming_call: inc, scope_kind: b.kind, thread_id: +b.thread_id, now: new Date().toISOString() };
  }
  if (b.kind === 'group') {
    const [messages, changes, seen, members] = await Promise.all([
      sql(`SELECT m.id,m.group_id,m.sender,m.body,m.kind,m.meta,m.reply_to,m.edited,m.deleted,m.pinned,m.forwarded,m.cid,m.created_at,m.updated_at,u.name sender_name,
        COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
        FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1 AND m.id>$2
        AND m.id NOT IN (SELECT msg_id FROM tq_hidden WHERE user_id=$3) ORDER BY m.id LIMIT 100`, [b.group_id, after, me.id]),
      sql(`SELECT m.id,m.group_id,m.sender,CASE WHEN m.kind='text' THEN m.body ELSE '' END body,m.kind,m.reply_to,m.edited,m.deleted,m.pinned,m.forwarded,m.meta,m.created_at,m.updated_at,u.name sender_name,
        COALESCE((SELECT json_agg(json_build_object('emoji',emoji,'user_id',user_id)) FROM tq_reactions WHERE msg_id=m.id),'[]') reactions
        FROM tq_messages m JOIN tq_users u ON u.id=m.sender WHERE m.group_id=$1 AND m.updated_at>$2 AND m.id<=$3 ORDER BY m.updated_at LIMIT 60`, [b.group_id, since, after]),
      sql(`SELECT user_id,last_id,typing_until FROM tq_seen WHERE group_id=$1`, [b.group_id]),
      sql(`SELECT u.id,u.name,u.username,CASE WHEN length(COALESCE(u.avatar,''))<24000 THEN u.avatar ELSE NULL END avatar,u.bio,u.last_seen,m.role FROM tq_members m JOIN tq_users u ON u.id=m.user_id WHERE m.group_id=$1`, [b.group_id])]);
    return { messages, changes, seen, members, incoming_call: inc, scope_kind: 'group', group_id: +b.group_id, now: new Date().toISOString() };
  }
  return { incoming_call: inc, now: new Date().toISOString() };
}
async function authorize(me, b) {
  if (b.kind === 'p2p') {
    const r = await sql(`SELECT 1 FROM tq_p2p_threads WHERE id=$1 AND (user_a=$2 OR user_b=$2)`, [b.thread_id, me.id]);
    return r.length > 0;
  }
  if (b.kind === 'dm') {
    const oid = (await sql(`SELECT v FROM tq_settings WHERE k='owner_user_id'`))[0];
    if (oid && +oid.v === +me.id) {
      const r = await sql(`SELECT 1 FROM tq_dm_threads WHERE id=$1`, [b.thread_id]);
      return r.length > 0;
    }
    const r = await sql(`SELECT 1 FROM tq_dm_threads WHERE id=$1 AND user_id=$2`, [b.thread_id, me.id]);
    return r.length > 0;
  }
  if (b.kind === 'group') {
    const r = await sql(`SELECT 1 FROM tq_members WHERE group_id=$1 AND user_id=$2`, [b.group_id, me.id]);
    return r.length > 0;
  }
  return b.kind === 'list' || b.kind === 'channel';
}

module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  try {
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const me = await auth(req);
    if (!me) return res.status(401).json({ error: 'login' });
    if (!(await authorize(me, b))) return res.status(403).json({ error: 'private' });
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no'
    });
    let closed = false;
    req.on('close', () => { closed = true; });
    const send = (event, data) => { if (!closed) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`); };
    send('hello', { ok: 1, now: new Date().toISOString() });
    sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`, [me.id]).catch(() => {});
    let lastTouch = Date.now();
    let sig = await signature(me, b).catch(() => '');
    const deadline = Date.now() + 24000; // client reconnects; Vercel-safe
    let lastPing = Date.now();
    while (!closed && Date.now() < deadline) {
      await sleep(400);
      if (closed) break;
      if (Date.now() - lastTouch > 20000) { // stream open = presence fresh (call ringing truth)
        lastTouch = Date.now();
        sql(`UPDATE tq_users SET last_seen=now() WHERE id=$1`, [me.id]).catch(() => {});
      }
      let next;
      try { next = await signature(me, b); } catch (e) { await sleep(700); continue; }
      if (next !== sig) {
        sig = next;
        try { send('change', await payload(me, b)); } catch (e) { send('change', { incoming_call: await incoming(me).catch(() => null) }); }
        lastPing = Date.now();
      } else if (Date.now() - lastPing > 9000) {
        send('ping', { now: new Date().toISOString() });
        lastPing = Date.now();
      }
    }
    send('end', { reconnect: true });
    res.end();
  } catch (e) {
    try { if (!res.headersSent) res.status(500).json({ error: 'server' }); else res.end(); } catch (_) {}
  }
};
module.exports.config = { maxDuration: 30 };
