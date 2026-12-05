import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'bnus. — Just us, always.',
    short_name: 'bnus.',
    description: 'Private couple space for sharing moments, milestones, and voluntary location.',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F7FC',
    theme_color: '#075BEE',
    orientation: 'portrait-primary',
    icons: [
      {
        src: '/brand/BNUS_App_Icon_Light_192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/brand/BNUS_App_Icon_Light_512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
