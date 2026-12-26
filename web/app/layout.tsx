import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './globals.css';
import Shell from '@/components/Shell';

export const metadata: Metadata = { title: { default: '살림당번', template: '%s | 살림당번' }, description: '장보기는 같이 적고, 집안일은 고르게 나눠요', appleWebApp: { capable: true, title: '살림당번' } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4568EC' };
export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="ko"><body><Shell>{children}</Shell></body></html>;
}
