import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.APP_URL || 'https://aircare-ai-eight.vercel.app').replace(/\/$/, '');
  const now = new Date();

  const routes = [
    { path: '', priority: 1.0, changeFrequency: 'hourly' as const },
    { path: '/dashboard', priority: 0.9, changeFrequency: 'hourly' as const },
    { path: '/assistant', priority: 0.9, changeFrequency: 'daily' as const },
    { path: '/map', priority: 0.85, changeFrequency: 'hourly' as const },
    { path: '/daily-plan', priority: 0.8, changeFrequency: 'daily' as const },
    { path: '/indoor-air', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/impact', priority: 0.8, changeFrequency: 'weekly' as const },
    { path: '/alerts', priority: 0.75, changeFrequency: 'hourly' as const },
    { path: '/community', priority: 0.7, changeFrequency: 'daily' as const },
    { path: '/login', priority: 0.6, changeFrequency: 'monthly' as const },
    { path: '/signup', priority: 0.6, changeFrequency: 'monthly' as const },
  ];

  return routes.map((r) => ({
    url: `${baseUrl}${r.path}`,
    lastModified: now,
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));
}
