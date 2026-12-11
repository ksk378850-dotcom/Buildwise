# BuildWise

Indian PC-builder web app that computes the single best-value, fully compatible PC parts list for any budget in INR (`Gaming` or `Editing`), complete with multi-retailer Indian pricing and estimated 1080p/1440p FPS across popular titles.

- **Zero paid services or API keys** required in v1.
- **Zero network calls on first load** — real Indian SKU seed data is bundled as JSON, with an optional Supabase adapter stub in `src/lib/repo.ts`.
- **Pure TypeScript engine** in `src/lib/engine/*` (strict mode, no `any`, no React imports).
- **70 prerendered static build pages** (`/builds/30000-gaming` through `/builds/200000-editing` in ₹5,000 steps) with unique `<title>` and `<meta description>` tags.

## Local Setup

```bash
npm install
npm test
npm run dev
npm run build
npm run preview
```

## Deploy to Cloudflare Pages (Free Tier)

1. Push this repository to GitHub or GitLab.
2. In the **Cloudflare Dashboard**, go to **Workers & Pages -> Create -> Pages -> Connect to Git**.
3. Configure build settings:
   - **Framework preset**: `None`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
   - **Environment variable**: `NODE_VERSION=20`
4. Click **Save and Deploy**.
