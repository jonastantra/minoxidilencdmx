/** Visual layer appended after the structural stylesheet. No remote assets. */
export const designCss = `
:root {
  --brand: #c81e1e;
  --brand-hover: #a31616;
  --brand-light: #fef2f2;
  --brand-light-border: #fecaca;
  --dark-slate: #0f1115;
  --dark-surface: #171a21;
  --dark-card: #1f242e;
  --bg-page: #ffffff;
  --bg-card: #ffffff;
  --bg-subtle: #f4f5f7;
  --bg-elevated: #f8f9fb;
  --text-main: #111318;
  --text-secondary: #4b5563;
  --text-muted: #6b7280;
  --border: #e5e7eb;
  --border-subtle: #eef0f3;
  --wa-green: #15803d;
  --wa-green-hover: #166534;
  --wa-green-dark: #14532d;
  --gold: #c81e1e;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 18px;
  --shadow-sm: 0 2px 10px rgba(15, 17, 21, 0.05);
  --shadow-md: 0 12px 30px rgba(15, 17, 21, 0.08);
  --shadow-lg: 0 20px 50px rgba(15, 17, 21, 0.12);
}

html, body {
  overflow-x: clip;
  scroll-padding-top: 96px;
}

body {
  font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  font-size: 16px;
  line-height: 1.6;
  background: var(--bg-page);
  color: var(--text-main);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

main { min-width: 0; }
.container { width: min(1240px, calc(100% - 40px)); }
h1, h2, h3, h4 { text-wrap: balance; color: var(--text-main); }
h1, h2 { letter-spacing: -0.03em; }
a, button, input, summary { -webkit-tap-highlight-color: transparent; }
a { text-underline-offset: 4px; }
a:focus-visible, button:focus-visible, input:focus-visible, summary:focus-visible {
  outline: 3px solid var(--brand);
  outline-offset: 3px;
}
button, input, select, textarea { font: inherit; }
p { overflow-wrap: break-word; }
img, iframe { max-width: 100%; }

.section { padding: clamp(44px, 5.5vw, 78px) 0; }
.bg-subtle, .section-alt { background: var(--bg-subtle); }

/* Announcement bar */
.top-announcement {
  display: block;
  background: var(--dark-slate);
  color: #f3f4f6;
  font-size: 14px;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}
.top-announcement a { color: #fde68a; font-weight: 600; }
.top-announcement-inner {
  justify-content: center;
  gap: 8px 22px;
  text-align: center;
  line-height: 1.4;
}

/* Header */
.site-header {
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(10px);
  box-shadow: 0 1px 0 var(--border);
  border-bottom: 1px solid var(--border);
  position: sticky;
  top: 0;
  z-index: 60;
}
.nav-wrap { min-height: 72px; gap: 20px; }
.brand { min-width: 0; flex-shrink: 0; color: var(--text-main); }
.mc-wordmark {
  display: flex;
  flex-direction: column;
  font-size: 19px;
  line-height: 1.05;
  letter-spacing: -0.02em;
  font-weight: 900;
  color: var(--text-main);
}
.mc-wordmark span {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  margin-top: 2px;
  color: var(--brand);
}
.brand-logo-img { max-width: 200px; height: 40px; border-radius: 4px; }
.nav-menu { gap: 18px; font-size: 15px; font-weight: 600; }
.nav-menu > a { min-height: 44px; display: flex; align-items: center; color: var(--text-main); }
.nav-menu > a:not(.nav-btn):hover { color: var(--brand); text-decoration: none; }
.nav-btn {
  background: var(--wa-green) !important;
  color: #ffffff !important;
  font-size: 15px;
  font-weight: 700;
  box-shadow: none;
  padding: 10px 16px;
  border-radius: 8px;
}
.nav-btn:hover { background: var(--wa-green-hover) !important; }
.menu-toggle {
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: #fff;
  color: var(--text-main);
}

/* Buttons */
.btn {
  min-height: 48px;
  font-size: 15px;
  padding: 12px 22px;
  border-radius: 10px;
  font-weight: 700;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease, transform 150ms ease;
  box-shadow: none;
}
.btn-large { min-height: 52px; font-size: 16px; padding: 14px 26px; }
.btn-sm { min-height: 42px; font-size: 14px; padding: 8px 16px; }
.btn-gold {
  background: var(--brand);
  color: #ffffff;
  border-color: var(--brand);
}
.btn-gold:hover {
  background: var(--brand-hover);
  color: #ffffff;
  border-color: var(--brand-hover);
}
.btn-outline, .btn-secondary {
  border: 1px solid #d1d5db;
  background: #ffffff;
  color: var(--text-main);
}
.btn-outline:hover, .btn-secondary:hover {
  background: var(--bg-subtle);
  border-color: var(--text-main);
  color: var(--text-main);
}
.btn-primary {
  background: var(--wa-green);
  color: #ffffff;
  border-color: var(--wa-green);
}
.btn-primary:hover { background: var(--wa-green-hover); border-color: var(--wa-green-hover); }
.btn-wa-sm {
  min-width: 42px;
  min-height: 42px;
  background: var(--wa-green);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}
.btn-wa-sm:hover { background: var(--wa-green-hover); }

/* Labels (clean sentence case, no heavy tracked uppercase eyebrows) */
.section-tag, .eyebrow-tag, .mc-eyebrow {
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0;
  line-height: 1.4;
  text-transform: none;
  color: var(--brand);
}
.section-header, .section-header-row { margin-bottom: 28px; }
.section-header h2, .section-header-row h2, .mc-section-head h2 {
  font-size: clamp(28px, 3.2vw, 40px);
  line-height: 1.14;
  font-weight: 800;
  margin: 0 0 10px;
}
.section-header p { color: var(--text-secondary); font-size: 17px; }

/* Hero */
.mc-hero {
  padding: clamp(32px, 4.5vw, 60px) 0 40px;
  background:
    radial-gradient(ellipse 60% 60% at 88% 15%, rgba(200, 30, 30, 0.06), transparent 60%),
    linear-gradient(180deg, #f8f9fb 0%, #ffffff 100%);
  border-bottom: 1px solid var(--border);
}
.mc-hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 0.85fr);
  align-items: center;
  gap: clamp(28px, 5vw, 68px);
}
.mc-eyebrow { display: inline-block; margin: 0 0 14px; }
.mc-hero-copy { min-width: 0; }
.mc-hero-copy h1 {
  font-size: clamp(34px, 4.6vw, 56px);
  line-height: 1.07;
  font-weight: 900;
  margin: 0 0 18px;
  max-width: 720px;
  color: var(--text-main);
  overflow-wrap: break-word;
}
.mc-hero-copy h1 span, .mc-hero-copy em {
  font-style: normal;
  color: var(--brand);
}
.mc-hero-copy > p {
  font-size: clamp(16px, 1.4vw, 19px);
  line-height: 1.65;
  color: var(--text-secondary);
  max-width: 580px;
  margin: 0 0 24px;
}
.mc-hero-copy .hero-ctas { display: flex; flex-wrap: wrap; gap: 12px; margin: 0 0 18px; }
.mc-mini-note { font-size: 14px !important; color: var(--text-muted); margin: 12px 0 0; }

.mc-hero-media {
  min-width: 0;
  position: relative;
  border: 1px solid var(--border);
  background: #ffffff;
  border-radius: 18px;
  padding: clamp(16px, 2.5vw, 28px);
  box-shadow: var(--shadow-md);
}
.mc-hero-product {
  width: 100%;
  height: auto;
  max-height: 400px;
  aspect-ratio: 1 / 1;
  object-fit: contain;
  border-radius: 12px;
  background: #f8f9fb;
}
.mc-hero-media > p, .mc-hero-media figcaption {
  font-size: 14px;
  color: var(--text-secondary);
  margin: 14px 0 0;
}
.mc-hero-media > .badge { position: absolute; top: 20px; left: 20px; }

.mc-proof {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  gap: 18px;
  padding: 20px 0;
  margin-top: 28px;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}
.mc-proof > * { margin: 0; padding: 0 18px; border-left: 1px solid var(--border); }
.mc-proof > :first-child { border-left: 0; padding-left: 0; }
.mc-proof strong { display: block; color: var(--text-main); font-size: 16px; font-weight: 800; line-height: 1.35; margin-bottom: 2px; }
.mc-proof span, .mc-proof p { font-size: 14px; color: var(--text-secondary); margin: 0; }

/* Categories */
.mc-section-head {
  display: flex;
  gap: 24px;
  justify-content: space-between;
  align-items: end;
  margin-bottom: 28px;
}
.mc-section-head > div { max-width: 760px; }
.mc-section-head p { color: var(--text-secondary); margin: 0; max-width: 680px; }
.mc-section-head > a { flex-shrink: 0; }
.mc-category-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; }
.mc-category {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: 14px;
  padding: 24px;
  min-width: 0;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.mc-category h3 { font-size: 20px; font-weight: 800; line-height: 1.25; margin: 0 0 8px; letter-spacing: -0.02em; }
.mc-category p { color: var(--text-secondary); font-size: 15px; margin: 0 0 16px; flex: 1; }
.mc-category > span, .mc-category > a { font-weight: 700; font-size: 14px; color: var(--brand); min-height: 40px; display: inline-flex; align-items: center; }
.mc-category:hover { border-color: var(--brand); box-shadow: var(--shadow-sm); }

/* Dark Authority / Visit Block */
.mc-visit {
  background: var(--dark-slate);
  color: #f3f4f6;
}
.mc-visit-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(28px, 5vw, 64px);
  align-items: center;
}
.mc-visit .mc-eyebrow, .mc-visit .section-tag { color: #f87171; }
.mc-visit h2 { color: #ffffff; font-size: clamp(28px, 3.6vw, 42px); line-height: 1.12; margin: 0 0 18px; font-weight: 800; }
.mc-visit p, .mc-visit address { color: #d1d5db; font-style: normal; }
.mc-visit img { width: 100%; max-height: 400px; aspect-ratio: 4 / 3; object-fit: cover; border-radius: 14px; }
.mc-visit .btn-outline, .mc-visit .btn-secondary {
  color: #ffffff;
  background: transparent;
  border-color: rgba(255, 255, 255, 0.35);
}
.mc-visit .btn-outline:hover, .mc-visit .btn-secondary:hover {
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  border-color: #ffffff;
}
.mc-visit .sidebar-box {
  background: #ffffff;
  color: var(--text-main);
  border-color: var(--border);
}
.mc-visit .sidebar-box p { color: var(--text-secondary); }
.mc-visit .sidebar-box h3, .mc-visit .sidebar-box h4 { color: var(--text-main); }

/* Legacy Hero fallback */
.hero-section { background: var(--bg-subtle); }
.hero-headline { font-weight: 900; letter-spacing: -0.03em; color: var(--text-main); }
.hero-eyebrow { font-size: 14px; border-radius: 6px; color: var(--brand); }
.hero-card-frame { box-shadow: var(--shadow-sm); background: #fff; border: 1px solid var(--border); }
.hero-card-badge { color: var(--brand); background: var(--brand-light); font-size: 13px; }
.hero-card-desc, .hero-card-link, .hero-trust-list, .intent-card p, .intent-action { font-size: 15px; }

/* Product Grid & Cards */
.product-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 18px; }
.product-card {
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: 14px;
  box-shadow: none;
  overflow: hidden;
  transition: border-color 150ms ease, box-shadow 150ms ease;
}
.product-card:hover {
  transform: none;
  border-color: #cbd5e1;
  box-shadow: var(--shadow-md);
}
.product-img-link {
  padding: 20px;
  background: #f8f9fb;
  border-bottom: 1px solid var(--border-subtle);
  aspect-ratio: 1 / 1;
}
.product-img-link img { width: 100%; height: 100%; object-fit: contain; }
.product-card:hover .product-img-link img { transform: none; }
.product-info { padding: 16px; gap: 6px; }
.product-title {
  font-size: 15px;
  line-height: 1.4;
  letter-spacing: -0.01em;
  font-weight: 700;
  color: var(--text-main);
}
.product-title a { display: block; min-height: 42px; color: var(--text-main); }
.product-title a:hover { color: var(--brand); }
.product-cat { font-size: 13px; color: var(--text-muted); }
.badge { border-radius: 6px; font-weight: 700; font-size: 12px; padding: 4px 8px; }
.badge-kirkland { color: var(--brand); background: var(--brand-light); border: 1px solid var(--brand-light-border); }
.product-price-row { gap: 10px; flex-wrap: wrap; margin-top: auto; padding-top: 8px; align-items: center; }
.price-val { color: var(--text-main); font-weight: 800; font-size: 20px; letter-spacing: -0.02em; }

/* Page Banners */
.page-title-banner {
  background: var(--bg-subtle);
  color: var(--text-main);
  text-align: left;
  padding: clamp(28px, 4.5vw, 52px) 0;
  border-bottom: 1px solid var(--border);
}
.page-title-banner h1 {
  font-size: clamp(30px, 3.8vw, 48px);
  line-height: 1.1;
  font-weight: 900;
  max-width: 900px;
  margin: 8px 0 14px;
  color: var(--text-main);
}
.page-title-banner p { color: var(--text-secondary); max-width: 760px; margin: 0; font-size: 17px; }
.page-title-banner .eyebrow-tag { color: var(--brand); }

/* Shop Layout */
.shop-layout { grid-template-columns: 248px minmax(0, 1fr); gap: 28px; }
.shop-layout .product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.sidebar-box {
  background: #ffffff;
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 20px;
}
.cat-pill, .cat-count, .search-input, .sidebar-help p, .sidebar-help h4 { font-size: 14px; }
.cat-pill { min-height: 44px; gap: 10px; border-radius: 8px; }
.cat-pill.active, .cat-pill:hover { background: var(--brand-light); color: var(--brand); border-color: var(--brand-light-border); }
.cat-pill.active .cat-count, .cat-pill:hover .cat-count { color: var(--brand); background: rgba(200, 30, 30, 0.12); }
.sidebar-help { background: #f0fdf4; border-color: #bbf7d0; }
.sidebar-help p, .sidebar-help h4 { color: #166534; }
.search-input { min-height: 46px; border: 1px solid #cbd5e1; border-radius: 10px; width: min(380px, 100%); background: #fff; color: var(--text-main); }

/* Product Detail */
.product-detail-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(28px, 4.5vw, 64px); }
.main-image-wrap {
  padding: clamp(18px, 3vw, 40px);
  border-radius: 16px;
  background: #f8f9fb;
  border: 1px solid var(--border);
}
.detail-title { font-size: clamp(28px, 3.2vw, 42px); font-weight: 900; letter-spacing: -0.03em; color: var(--text-main); }
.detail-price-box {
  border: 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
  border-radius: 0;
  background: transparent;
  padding: 18px 0;
}
.stock-status, .secure-buy-info, .breadcrumb-trail { font-size: 14px; }
.stock-status { color: var(--wa-green); font-weight: 700; }

/* Articles / Editorial Guides */
.article-page-wrap { background: #ffffff; }
.article-header {
  background: var(--bg-subtle);
  color: var(--text-main);
  padding: clamp(32px, 4.5vw, 60px) 0;
  border-bottom: 1px solid var(--border);
}
.article-header-inner { max-width: 1040px; }
.article-title {
  font-size: clamp(30px, 4vw, 50px);
  font-weight: 900;
  line-height: 1.09;
  max-width: 960px;
  margin: 0 0 18px;
  color: var(--text-main);
}
.article-cat-badge {
  color: var(--brand);
  background: var(--brand-light);
  border: 1px solid var(--brand-light-border);
  border-radius: 6px;
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0;
  margin-bottom: 16px;
}
.article-meta-row, .guide-summary-lead { color: var(--text-secondary); font-size: 17px; }
.guide-summary-lead { max-width: 780px; }
.article-layout { grid-template-columns: minmax(0, 740px) minmax(0, 300px); gap: 52px; padding: 44px 0 68px; }
.article-main-content, .article-sidebar, .shop-main { min-width: 0; }
.article-prose { font-size: 17px; line-height: 1.8; color: #374151; max-width: 72ch; }
.article-prose h2 { font-size: clamp(24px, 2.8vw, 32px); font-weight: 800; letter-spacing: -0.025em; margin-top: 40px; scroll-margin-top: 96px; color: var(--text-main); }
.article-prose h3 { font-size: 21px; font-weight: 700; line-height: 1.35; scroll-margin-top: 96px; color: var(--text-main); }
.article-prose a:not(.btn) { color: var(--brand); text-decoration: underline; text-decoration-thickness: 1px; }
.article-prose ul, .article-prose ol { padding-left: 24px; }
.article-prose img { height: auto; border-radius: 12px; margin: 24px auto; }
.article-prose table { display: block; overflow-x: auto; max-width: 100%; border-collapse: collapse; font-size: 15px; }
.article-prose th, .article-prose td { border: 1px solid var(--border); padding: 11px 13px; min-width: 120px; text-align: left; }
.article-prose th { background: var(--bg-subtle); color: var(--text-main); font-weight: 700; }
.article-body-wrap { max-width: 880px; }
.article-featured-image { background: #f8f9fb; border: 1px solid var(--border); border-radius: 12px; overflow: hidden; }
.article-featured-image img { max-height: 480px; object-fit: contain; }
.article-featured-image figcaption { font-size: 14px; text-align: left; padding: 12px 16px; color: var(--text-secondary); }
.article-toc, .toc, .guide-toc {
  border: 1px solid var(--border);
  padding: 20px;
  border-radius: 12px;
  background: var(--bg-subtle);
  margin: 0 0 28px;
}
.article-toc a, .toc a, .guide-toc a { min-height: 40px; display: inline-flex; align-items: center; text-decoration: underline; color: var(--text-main); }
.editorial-note, .medical-note, .safety-disclaimer {
  border: 1px solid var(--brand-light-border);
  border-left: 4px solid var(--brand);
  background: var(--brand-light);
  padding: 20px;
  border-radius: 8px;
  font-size: 15px;
}
.safety-disclaimer p, .safety-disclaimer strong { color: #7f1d1d; font-size: 15px; }
.local-cdmx-callout {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  border-radius: 12px;
  padding: 22px;
}
.local-cdmx-callout h3, .local-cdmx-callout p { color: #166534; }
.cdmx-badge { font-size: 13px; background: var(--wa-green); color: #fff; }
.guide-sources-box { border-top: 1px solid var(--border); margin-top: 32px; padding-top: 22px; overflow-wrap: anywhere; }
.guide-sources-box li { margin-bottom: 10px; }
.guide-index { display: block; }
.guide-index-heading { flex-wrap: wrap; gap: 8px; }
.guide-index li a { grid-template-columns: 24px minmax(0, 1fr); padding: 10px 6px; min-height: 42px; line-height: 1.4; }
.guide-index li a[aria-current="page"] { background: var(--brand-light); color: var(--brand); font-weight: 700; border-radius: 8px; }
.guide-index li a[aria-current="page"] span { color: var(--brand); }
.sticky-sidebar { top: 92px; }
.guide-sequence-nav { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.guide-sequence-index { grid-column: 1 / -1; order: 3; min-height: 44px; }
.guide-card-full { border: 1px solid var(--border); border-radius: 14px; overflow: hidden; background: #fff; box-shadow: none; }
.guide-card-full:hover { border-color: var(--brand); box-shadow: var(--shadow-md); transform: none; }
.guide-card-full:hover .guide-card-img img { transform: none; }
.guide-card-topic { font-size: 13px; background: var(--dark-slate); color: #fff; text-transform: none; letter-spacing: 0; border-radius: 6px; }
.guide-card-body { padding: 22px; }
.guide-card-title { font-size: 21px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.25; color: var(--text-main); }
.guide-read-time, .guide-card-desc, .guide-wa-link, .guide-preview-content p { font-size: 15px; }
.guide-wa-link, .guide-wa-link:visited { color: var(--wa-green); font-weight: 700; }
.guide-wa-link:hover { color: var(--wa-green-hover); }
.read-more { color: var(--brand); font-weight: 700; display: inline-flex; min-height: 42px; align-items: center; }

/* FAQ, Location, Contact */
.faq-item { padding: 0 22px; border-radius: 12px; border: 1px solid var(--border); background: #fff; box-shadow: none; }
.faq-item summary { padding: 18px 0; min-height: 58px; font-size: 17px; font-weight: 700; line-height: 1.45; color: var(--text-main); }
.faq-item p { font-size: 15px; margin: 0 0 18px; color: var(--text-secondary); }
.faq-item[open] { border-color: var(--brand); }
.location-box { box-shadow: none; border-radius: 16px; border: 1px solid var(--border); overflow: hidden; }
.location-details { background: #ffffff; }
.location-map iframe { width: 100%; min-height: 360px; border: 0; }
.contact-card { box-shadow: none; padding: 24px; border: 1px solid var(--border); border-radius: 14px; background: #fff; }
.contact-link { min-height: 44px; display: flex; justify-content: center; align-items: center; overflow-wrap: anywhere; }

/* Final CTA & Footer */
.final-cta-box {
  background: var(--dark-slate);
  color: #fff;
  box-shadow: none;
  padding: clamp(28px, 4.5vw, 56px);
  border-radius: 18px;
}
.final-cta-box h2 { font-weight: 900; color: #fff; }
.final-cta-box p { color: #d1d5db; }

.site-footer {
  background: var(--dark-slate);
  color: #d1d5db;
  padding-top: 52px;
  padding-bottom: 96px;
}
.site-footer h3, .site-footer h4 { color: #ffffff; }
.site-footer .mc-wordmark { color: #ffffff; }
.site-footer .mc-wordmark span { color: #fca5a5; }
.site-footer .footer-bottom p { color: #9ca3af; }
.footer-grid { gap: 32px; grid-template-columns: 1.35fr 1fr 1fr 1fr; }
.footer-col p, .footer-col a, .footer-col li, .footer-guarantee, .footer-bottom-inner { font-size: 14px; color: #d1d5db; }
.footer-links a { min-height: 38px; display: inline-flex; align-items: center; }
.footer-guarantee { color: #fca5a5; font-weight: 600; }
.footer-col a:hover { color: #ffffff; text-decoration: underline; }
.footer-logo-img { filter: none; border-radius: 4px; }

/* Floating WhatsApp */
.wa-float {
  background: var(--wa-green);
  color: #ffffff;
  bottom: 20px;
  right: 20px;
  min-width: 52px;
  min-height: 52px;
  box-shadow: 0 8px 24px rgba(21, 128, 61, 0.35);
  animation: none;
}
.wa-float:hover { background: var(--wa-green-hover); }
.wa-float-text { font-size: 15px; font-weight: 700; }
.wa-pulse { animation: none; }

/* Promo banner (top) */
.bf-promo {
  position: relative;
  overflow: hidden;
  background: linear-gradient(90deg, #991b1b, #c81e1e 50%, #991b1b);
  color: #ffffff;
  text-align: center;
  padding: 9px 16px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.4;
}
.bf-promo-link { color: #ffffff; text-decoration: none; }
.bf-promo-link:hover { text-decoration: underline; }
.bf-promo .bf-spark { display: none; }

/* Responsive */
@media (max-width: 1100px) {
  .nav-menu { gap: 12px; }
  .nav-btn { padding: 9px 12px; }
  .brand-logo-img { max-width: 175px; }
  .shop-layout .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .article-layout { gap: 32px; grid-template-columns: minmax(0, 1fr) minmax(0, 270px); }
}

@media (max-width: 960px) {
  .nav-wrap { min-height: 64px; }
  .menu-toggle { display: flex; }
  .nav-menu {
    display: none;
    position: absolute;
    top: 64px;
    left: 0;
    right: 0;
    padding: 16px;
    background: #ffffff;
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-md);
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    max-height: calc(100dvh - 80px);
    overflow-y: auto;
  }
  .nav-menu.open { display: flex; }
  .nav-menu > a { padding: 10px 12px; }
  .nav-menu .nav-btn { justify-content: center; margin-top: 8px; }
  .product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .mc-category-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .shop-layout { grid-template-columns: 1fr; }
  .cat-pill-list { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .article-layout { grid-template-columns: minmax(0, 1fr); max-width: 820px; }
  .sticky-sidebar { position: static; }
  .guide-index ol { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .footer-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 700px) {
  .container { width: calc(100% - 28px); }
  .top-announcement-inner { gap: 4px; justify-content: center; text-align: center; }
  .mc-hero { padding: 24px 0 32px; }
  .mc-hero-grid, .mc-visit-grid { grid-template-columns: minmax(0, 1fr); gap: 24px; }
  .mc-hero-copy h1 { font-size: clamp(30px, 8vw, 42px); }
  .mc-hero-copy > p { font-size: 16px; }
  .mc-hero-copy .hero-ctas .btn { flex: 1 1 200px; justify-content: center; }
  .mc-hero-media { padding: 16px; border-radius: 14px; }
  .mc-hero-product { max-height: 300px; aspect-ratio: 4 / 3; }
  .mc-proof { grid-template-columns: minmax(0, 1fr) !important; gap: 12px; margin-top: 20px; padding: 18px 0; }
  .mc-proof > * { border-left: 0; padding: 0; }
  .mc-section-head { flex-direction: column; align-items: flex-start; gap: 12px; }
  .mc-category-grid { grid-template-columns: minmax(0, 1fr); }
  .mc-category { padding: 20px; }
  .product-grid, .shop-layout .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .product-img-link { padding: 12px; }
  .product-info { padding: 12px; gap: 6px; }
  .product-title { font-size: 14px; }
  .price-val { font-size: 17px; }
  .product-detail-grid { grid-template-columns: minmax(0, 1fr); gap: 22px; }
  .detail-title { font-size: 28px; }
  .article-title { font-size: clamp(26px, 6.8vw, 38px); }
  .article-layout { padding: 28px 0 44px; }
  .guide-index ol { grid-template-columns: minmax(0, 1fr); }
  .guide-sequence-nav { grid-template-columns: minmax(0, 1fr); gap: 12px; }
  .footer-grid { grid-template-columns: minmax(0, 1fr); gap: 24px; margin-bottom: 24px; }
  .site-footer { padding-bottom: 84px; }
  .wa-float { right: 14px; bottom: 14px; }
}

@media (max-width: 360px) {
  .product-grid, .shop-layout .product-grid { grid-template-columns: minmax(0, 1fr); }
  .cat-pill-list { grid-template-columns: minmax(0, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  *, *::before, *::after { animation: none !important; transition: none !important; }
}
`;
