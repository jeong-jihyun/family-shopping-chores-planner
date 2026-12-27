import type { NextConfig } from 'next';
// 배포할 때마다 달라지는 번호. 인터넷 없이 열 화면을 새로 받아 두는 데 쓴다
export default { env: { NEXT_PUBLIC_BUILD: (process.env.VERCEL_GIT_COMMIT_SHA ?? String(Date.now())).slice(0, 13) }, headers: async () => [{ source: '/sw.js', headers: [{ key: 'cache-control', value: 'no-cache' }] }] } satisfies NextConfig;
