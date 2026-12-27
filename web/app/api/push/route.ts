/* 폰 알림 보내기. 저장소(Supabase)가 보낼 것이 있을 때 깨운다. 누가 불러도 보낼 것이 있을 때 한 번만 나간다.
   SALIM_PUSH_KEY 하나로 알림 서명 열쇠와 저장소 열쇠를 함께 만든다. 키는 Vercel 환경 변수에만 있다 */
import { createECDH, createHmac } from 'node:crypto';
import { sendNotification } from 'web-push';
import { API_URL, PUB } from '@/lib/public';
import { alarms, noteOf, type Alarm, type Group, type Msg } from '@/lib/push';
export const runtime = 'nodejs', dynamic = 'force-dynamic', maxDuration = 60;
const keys = () => {
  const priv = process.env.SALIM_PUSH_KEY?.trim(); if (!priv) return null;
  const e = createECDH('prime256v1'); e.setPrivateKey(Buffer.from(priv, 'base64url'));
  return { privateKey: priv, publicKey: e.getPublicKey('base64url'), secret: createHmac('sha256', priv).update('salim-db').digest('base64url') };
};
const rpc = async (fn: string, args: object) => { const r = await fetch(`${API_URL}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: PUB }, body: JSON.stringify(args), cache: 'no-store', signal: AbortSignal.timeout(12_000) }); if (!r.ok) throw Error(`${fn} ${r.status}`); const j = await r.json(); if (j.err) throw Error(`${fn} ${j.err}`); return j; };

export function GET() { const k = keys(); return Response.json(k ? { key: k.publicKey } : { key: null }, { status: k ? 200 : 503, headers: { 'cache-control': 'no-store' } }); }
export async function POST(q: Request) {
  const k = keys(); if (!k) return Response.json({ err: 'off' }, { status: 503 });
  const tasks = (await q.json().catch(() => ({})))?.tasks === true;
  try {
    const { msgs, groups } = await rpc('salim_push_take', { p_secret: k.secret, p_tasks: tasks }) as { msgs: Msg[]; groups: Group[] };
    const due = alarms(groups, Date.now()); let list: Omit<Alarm, 'k'>[] = [];
    if (due.length) { const { rows } = await rpc('salim_push_claim', { p_secret: k.secret, p_rows: due.map(a => ({ e: a.endpoint, k: a.k })) }) as { rows: { e: string; k: string }[] }, ok = new Set(rows.map(r => `${r.e} ${r.k}`)); list = due.filter(a => ok.has(`${a.endpoint} ${a.k}`)); }
    list.push(...msgs.flatMap(m => { const note = noteOf(m); return note ? [{ endpoint: m.endpoint, p256dh: m.p256dh, auth: m.auth, note }] : []; }));
    const gone: string[] = []; let sent = 0, failed = 0;
    await Promise.all(list.map(async a => {
      const go = () => sendNotification({ endpoint: process.env.SALIM_PUSH_SINK ?? a.endpoint, keys: { p256dh: a.p256dh, auth: a.auth } }, JSON.stringify(a.note), { TTL: 3600, urgency: 'high', timeout: 8000, vapidDetails: { subject: 'https://salim-dangbun.vercel.app', publicKey: k.publicKey, privateKey: k.privateKey } });
      try { await go().catch(e => { if (e?.statusCode && e.statusCode < 500) throw e; return go(); }); sent++; }
      catch (e) { const c = (e as { statusCode?: number }).statusCode; if (c === 404 || c === 410) gone.push(a.endpoint); else { failed++; console.error('push', c ?? (e as Error).message); } }
    }));
    if (gone.length) await rpc('salim_push_gone', { p_secret: k.secret, p_ends: gone });
    return Response.json({ sent, failed, gone: gone.length });
  } catch (e) { console.error('push', (e as Error).message); return Response.json({ err: 'later' }, { status: 502 }); }
}
