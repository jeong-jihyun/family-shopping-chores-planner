'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { WORDS } from '@/lib/kinds';
import { GEAR } from '@/lib/pics';
import { refresh, register } from '@/lib/phone';
import { undo, useReady, useToast, useView } from '@/lib/store';
import LoginDialog from './LoginDialog';
import { Art, Icon } from './ui';

/** 오른쪽 위: 로그인(안 했을 때만)과 설정. 초대받아 들어온 그룹 안에서는 로그인이 필요 없어 보이지 않는다 */
export function Tools() {
  const { signed, group: g } = useView(), ready = useReady(), list = usePathname() === '/groups', [open, setOpen] = useState(false);
  return <div className="tools">{ready && !signed && (list || g.mine) && <button type="button" className="btn s m" onClick={() => setOpen(true)}>로그인</button>}<Link className="ib" href="/settings" aria-label="설정"><Art svg={GEAR} /></Link>{open && <LoginDialog next={{ do: 'none' }} onClose={() => setOpen(false)} />}</div>;
}
const FULL = ['/shopping/mart', '/chores/start', '/chores/spin', '/chores/split', '/groups', '/settings', '/join', '/auth', '/buy'];
export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), router = useRouter(), toast = useToast(), ready = useReady(), { group: g, pick, off } = useView(), k = WORDS[g.kind], full = FULL.includes(path);
  // 들어온 그룹이 여럿이고 내가 만든 방이 없으면 고르게 한다. 꺼 둔 기능의 주소로 오면 홈으로 보낸다
  const to = !ready ? '' : pick && !['/groups', '/join', '/auth', '/settings', '/buy'].includes(path) ? '/groups' : (!g.shop && path.startsWith('/shopping')) || (!g.task && path.startsWith('/chores')) ? '/' : '';
  useEffect(() => { register(); refresh(); }, []);
  useEffect(() => { if (to) router.replace(to); }, [to, router]);
  const tabs = [['/', '홈', 'home'], ...(g.shop ? [['/shopping', k.shop, 'cart']] : []), ...(g.task ? [['/chores', k.task, 'cal']] : []), ['/people', '사람', 'fam']];
  return (
    <div className={`app${full ? ' full' : ''}`}>
      <main>{off && !g.local && path !== '/buy' && <div className="net" role="status">인터넷이 끊겼어요. 적은 것은 연결되면 함께 보여요</div>}{!full && <div className="tb"><Link className="bk2" href="/groups"><Icon n="back" />내 그룹</Link><b>{ready ? g.name : '\u00a0'}</b><Tools /></div>}{to ? null : children}</main>
      <nav className="nav" aria-label="주요 메뉴" style={{ '--n': tabs.length } as React.CSSProperties}>
        <div className="logo">살림당번</div><Link className="bk3" href="/groups"><Icon n="back" />내 그룹</Link>
        {tabs.map(([href, label, icon]) => <Link key={href} href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined}><Icon n={icon} />{label}</Link>)}
      </nav>
      <div role="status" aria-live="polite">{toast && <div className="toast"><span>{toast.text}</span>{toast.undo ? <button type="button" onClick={undo}>되돌리기</button> : <span style={{ width: 4 }} />}</div>}</div>
    </div>
  );
}
