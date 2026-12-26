# Security Architecture — Soul Clothing

## Overview
Soul Clothing is a **client-only static web application** with no backend server, no database, no WebGL/Three.js runtime, no user accounts, and no in-browser payment processing. Orders are composed client-side in Indian Rupees (INR) and handed off directly to the brand via Instagram DM (`@soulout_clothings`) or email (`Souloutclothings@gmail.com`).

## Data Handling & Privacy
- **No PII stored**: Only product IDs, selected sizes (`S`–`XL`), and clamped quantities (`1`–`99`) are persisted locally under `localStorage` key `soul_cart_v2`.
- **Integrity & Schema Validation**: Saved cart payloads carry a lightweight FNV-1a checksum. On load, corrupted or tampered blobs are discarded. Whole-rupee INR prices are always resolved from the compiled product catalog map and never trusted from `localStorage`.
- **Graceful Fallback**: All `localStorage` reads/writes are wrapped in `try/catch` with an in-memory fallback when storage is unavailable or blocked.

## Content Security Policy & Headers
Implemented via `<meta>` in `index.html`:
- `default-src 'self'`
- `script-src 'self'` (No third-party JavaScript CDNs, no Three.js, and no canvas runtime are used.)
- `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`
- `font-src https://fonts.gstatic.com`
- `img-src 'self' data: blob:`
- `connect-src 'self'`
- `manifest-src 'self'`
- `base-uri 'self'`
- `form-action 'self'`

Recommended HTTP response headers when deploying behind a production web server or CDN (these directives are ignored by browsers inside `<meta>` tags):
```http
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
Content-Security-Policy: frame-ancestors 'self'
```
*(Use `frame-ancestors 'none'` only on standalone deployments outside preview iframes.)*

## Rendering & Checkout Safeguards
- Pure DOM + `<img>` photography hero showcase (zero WebGL, zero `<canvas>`).
- No use of `innerHTML`, `dangerouslySetInnerHTML`, or `eval`.
- External links strictly validate against allowlisted brand destinations (`https://www.instagram.com/soulout_clothings` and `Souloutclothings@gmail.com`) and enforce `target="_blank" rel="noopener noreferrer"`.
- Copied Instagram order summaries strip control characters and enforce length caps, falling back to a hidden textarea copy path if the Clipboard API is unavailable.
- Mailto URLs encode both subject and body with `encodeURIComponent` and cap total length to avoid truncation.
