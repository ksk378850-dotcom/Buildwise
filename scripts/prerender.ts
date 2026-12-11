import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { formatInr } from '../src/lib/data/retailers';
import type { Goal } from '../src/lib/types';

interface RouteSpec {
  url: string;
  outFile: string;
  title: string;
  description: string;
}

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const SERVER_ENTRY = path.resolve(process.cwd(), 'dist-server/entry-server.js');
const SITE_ORIGIN = (process.env.SITE_ORIGIN ?? 'https://buildwise.pages.dev').replace(/\/$/, '');

function buildRouteList(): RouteSpec[] {
  const routes: RouteSpec[] = [
    {
      url: '/',
      outFile: path.join(DIST_DIR, 'index.html'),
      title: 'BuildWise — Best-Value Indian PC Builder (INR)',
      description:
        'Enter your budget in INR and get a single fully-compatible Gaming or Editing PC build with Indian retailer prices and estimated FPS.',
    },
  ];

  const goals: readonly Goal[] = ['gaming', 'editing'];

  for (let budget = 30_000; budget <= 200_000; budget += 5_000) {
    for (const goal of goals) {
      const label = goal === 'gaming' ? 'Gaming' : 'Editing';
      const formatted = formatInr(budget);
      const slug = `${budget}-${goal}`;

      routes.push({
        url: `/builds/${slug}`,
        outFile: path.join(DIST_DIR, 'builds', slug, 'index.html'),
        title: `${formatted} ${label} PC Build India (2025) — Parts List & FPS`,
        description: `Best-value ${formatted} ${goal} PC build in India (2025): fully compatible parts list, Indian retailer prices, PSU wattage verification, and 1080p/1440p FPS matrix.`,
      });
    }
  }

  return routes;
}

function injectHtml(template: string, appHtml: string, title: string, description: string): string {
  return template
    .replace(/<title>.*?<\/title>/s, `<title>${title}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${description}" />`,
    )
    .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
}

function writeSitemap(routes: readonly RouteSpec[]): void {
  const lastmod = new Date().toISOString().slice(0, 10);
  const urls = routes
    .map(
      (r) =>
        `  <url><loc>${SITE_ORIGIN}${r.url}</loc><lastmod>${lastmod}</lastmod><changefreq>weekly</changefreq></url>`,
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), xml, 'utf-8');
}

async function run() {
  const template = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf-8');
  const { render } = (await import(pathToFileURL(SERVER_ENTRY).href)) as {
    render: (url: string) => string;
  };

  const routes = buildRouteList();

  for (const route of routes) {
    const appHtml = render(route.url);
    const html = injectHtml(template, appHtml, route.title, route.description);
    fs.mkdirSync(path.dirname(route.outFile), { recursive: true });
    fs.writeFileSync(route.outFile, html, 'utf-8');
  }

  writeSitemap(routes);
  console.log(`Prerendered ${routes.length} static routes + sitemap.xml into dist/.`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
