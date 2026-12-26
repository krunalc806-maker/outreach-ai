# OutreachAI Performance Report

**Date:** December 26, 2026
**Baseline (user-reported live mobile Lighthouse on `7f61943`):**
- Performance: `98`
- Accessibility: `100`
- Best Practices: `100`
- SEO: `100`
- Agentic Browsing: `2/2`

## 1. Fixed
- Disabled `X-Powered-By` response header and added `X-DNS-Prefetch-Control: on` in `next.config.ts`.
- Converted `/demo` and `/evidence` into standalone statically prerendered public pages (`○ /demo`, `○ /evidence`) instead of falling through into the dynamic dashboard catch-all (`ƒ /[...workspace]`).
- Preserved system font stack (zero webfont download blocking, zero font-swap CLS) and avoided adding new heavy dependencies or client wrappers.

## 2. Verified
- `next build` (Next.js 16.2.12 Turbopack): compiled in `4.4s`, TypeScript finished in `6.4s`, `50/50` static pages generated in `1071ms`.
- Desktop Chromium (`1440×900`) rendering check: 13/13 public routes pass (`overflowX=false`, single `<h1>`).
- Mobile Chromium (`412×915`) rendering check: 13/13 public routes have `overflowX=false` and `0` WCAG 2.2 AA contrast failures across `1,145` checked text elements.
- No extra client JS libraries added (`next.config.ts` headers + Server Component pages for `/demo` and `/evidence`).

## 3. Still needs manual action
- After deployment, re-run **mobile and desktop Lighthouse** (via Chrome DevTools or PageSpeed Insights) on `https://outreach-ai-xi-one.vercel.app/` and `/blog/ecommerce-ndr-refund-dispute-guide` to confirm Performance stays `95+` and Accessibility/Best Practices/SEO remain `100`.
- Remove unused default `create-next-app` SVGs in `public/` (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) during a future cleanup if confirmed unreferenced.
- Monitor real-user Core Web Vitals (LCP, INP, CLS) in Vercel Speed Insights or Google Search Console once real traffic arrives.

## 4. Blocked by missing credentials or external approval
- Running the Lighthouse CLI locally from this environment is blocked because `npx lighthouse` cannot download from `registry.npmjs.org` (`UNABLE_TO_VERIFY_LEAF_SIGNATURE` under local TLS root CA). No TLS verification was disabled.
- Field CrUX Core Web Vitals data requires sufficient real-world Chrome user traffic.
