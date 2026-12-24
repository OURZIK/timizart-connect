import type { MetadataRoute } from 'next';
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Timizart Connect', short_name: 'Timizart', lang: 'fr', start_url: '/', scope: '/', display: 'standalone', background_color: '#174c3c', theme_color: '#174c3c',
    icons: [{ src: '/icone-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icone-512.png', sizes: '512x512', type: 'image/png' }] };
}
