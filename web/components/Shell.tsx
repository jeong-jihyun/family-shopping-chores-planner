'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { undo, useToast } from '@/lib/store';
import { Icon } from './ui';

const TABS = [['/', '홈', 'home'], ['/shopping', '장보기', 'cart'], ['/chores', '집안일', 'cal'], ['/family', '가족', 'fam'], ['/settings', '설정', 'set']];
export default function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), toast = useToast(), full = path === '/shopping/mart' || path === '/chores/start';
  return (
    <div className={`app${full ? ' full' : ''}`}>
      <main>{children}</main>
      <nav className="nav" aria-label="주요 메뉴">
        <div className="logo">살림당번</div>
        {TABS.map(([href, label, icon]) => <Link key={href} href={href} aria-current={(href === '/' ? path === '/' : path.startsWith(href)) ? 'page' : undefined}><Icon n={icon} />{label}</Link>)}
      </nav>
      <div role="status" aria-live="polite">{toast && <div className="toast"><span>{toast.text}</span>{toast.undo ? <button type="button" onClick={undo}>되돌리기</button> : <span style={{ width: 4 }} />}</div>}</div>
    </div>
  );
}
