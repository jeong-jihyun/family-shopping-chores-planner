import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { name: '살림당번', short_name: '살림당번', description: '장보기는 같이 적고, 집안일은 고르게 나눠요', lang: 'ko', start_url: '/', display: 'standalone', background_color: '#F7F9FF', theme_color: '#4568EC',
    icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] };
}
