import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { designCss } from "./design-system.mjs";
import { editorialGuides, editorialSources } from "../content/editorial-guides.mjs";

const ROOT = process.cwd();
const DATA_FILE = path.join(ROOT, "content", "site-data.json");
const DIST = path.join(ROOT, "dist");
const SITE_URL = "https://www.minoxidilencdmx.com";
const SITE_RELEASE_DATE = "2026-12-19";
const SITE_RELEASE = "cdmx-20261219-01";
const GTM_ID = "GTM-5HCGBGWL";
const META_PIXEL_ID = "1103563572544229";
const BUSINESS_WHATSAPP_PHONE = "525569380408";
const CATEGORY_REDIRECTS = new Map([
  ["/categoria-producto/kits-2/", "/categoria-producto/barba-y-bigote/kits/"]
]);

const writtenRoutes = new Set();
const noindexRoutes = new Set();
let imageMetaMap = new Map();

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function decodeEntities(value = "") {
  return value
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#039;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function repairMojibake(value = "") {
  let text = String(value);
  const replacements = [
    ["ÃƒÂ¡", "á"], ["ÃƒÂ©", "é"], ["ÃƒÂ­", "í"], ["ÃƒÂ³", "ó"], ["ÃƒÂº", "ú"], ["ÃƒÂ±", "ñ"],
    ["ÃƒÂ ", "Á"], ["ÃƒÂ‰", "É"], ["ÃƒÂ ", "Í"], ["ÃƒÂ“", "Ó"], ["ÃƒÂš", "Ú"], ["ÃƒÂ‘", "Ñ"],
    ["Ã¡", "á"], ["Ã©", "é"], ["Ã­", "í"], ["Ã³", "ó"], ["Ãº", "ú"], ["Ã±", "ñ"],
    ["Ã ", "Á"], ["Ã‰", "É"], ["Ã ", "Í"], ["Ã“", "Ó"], ["Ãš", "Ú"], ["Ã‘", "Ñ"],
    ["Â¿", "¿"], ["Â¡", "¡"], ["Â«", "«"], ["Â»", "»"], ["Â°", "°"], ["Â£", "£"],
    ["â€“", "–"], ["â€”", "—"], ["â€œ", "“"], ["â€ ", "”"], ["â€˜", "‘"], ["â€™", "’"], ["â€¦", "…"],
    ["âœ✓", "✓"], ["â˜…", "★"], ["â™¥", "♥"], ["â–£", "▣"], ["â—‡", "◇"], ["â—·", "◷"],
    ["âŒ–", "⌖"], ["â†—", "↗"], ["âœ‰", "✉"], ["â–¯", "▯"], ["Â", ""],
    ["recuperaciÃ³n", "recuperación"], ["aplicaciÃ³n", "aplicación"], ["atenciÃ³n", "atención"],
    ["direcciÃ³n", "dirección"], ["Ciudad de MÃ©xico", "Ciudad de México"], ["NezahualcÃ³yotl", "Nezahualcóyotl"]
  ];
  for (let pass = 0; pass < 2; pass += 1) {
    for (const [bad, good] of replacements) text = text.replaceAll(bad, good);
  }
  return text;
}

function stripTags(value = "") {
  return decodeEntities(String(value).replace(/<[^>]+>/g, " "))
    .replace(/\[[^\]]+\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeText(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function cleanHtml(value = "") {
  return repairMojibake(String(value)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<form[\s\S]*?<\/form>/gi, "")
    .replace(/\[[^\]]+\]/g, "")
    .replace(/https:\/\/minoxidilencdmx\.com/g, "")
    .replace(/\s(style|id|width|height)="[^"]*"/gi, "")
    .replace(/<p>\s*<\/p>/gi, "")
    .trim());
}

function routeToFile(route) {
  const clean = route.replace(/^\/+|\/+$/g, "");
  return path.join(DIST, clean, "index.html");
}

async function writeRoute(route, html) {
  const file = routeToFile(route);
  await mkdir(path.dirname(file), { recursive: true });
  const output = optimizeHtmlImages(localizeWordPressMedia(repairMojibake(html)));
  await writeFile(file, output, "utf8");
  const normalized = normalizeRoute(route);
  writtenRoutes.add(normalized);
  if (/<meta name="robots" content="noindex/i.test(output)) {
    noindexRoutes.add(normalized);
  }
}

function imageKeyFromSrc(src = "") {
  try {
    const clean = src.startsWith("http") ? new URL(src).pathname : src;
    if (!clean.startsWith("/assets/images/")) return "";
    return decodeURIComponent(clean.split(/[?#]/)[0]).toLowerCase();
  } catch {
    return "";
  }
}

function optimizedImageSrc(src = "") {
  const key = imageKeyFromSrc(src);
  const meta = key ? imageMetaMap.get(key) : null;
  return meta?.webp || src;
}

function optimizeInlineImageUrls(html = "") {
  return String(html).replace(/url\((['"]?)(\/assets\/images\/[^)'"]+\.(?:jpe?g|png))\1\)/gi, (_match, quote = "", src) => {
    const optimized = optimizedImageSrc(src);
    return `url(${quote}${optimized}${quote})`;
  });
}

function addOrReplaceAttr(tag, name, value) {
  const attr = `${name}="${escapeHtml(value)}"`;
  if (new RegExp(`\\s${name}=`, "i").test(tag)) return tag.replace(new RegExp(`\\s${name}="[^"]*"`, "i"), ` ${attr}`);
  return tag.replace(/>$/, ` ${attr}>`);
}

function optimizeHtmlImages(html = "") {
  let content = optimizeInlineImageUrls(html);
  let meaningfulImageIndex = 0;
  content = content.replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = tag.match(/\ssrc="([^"]+)"/i);
    const originalSrc = srcMatch ? srcMatch[1] : "";
    const key = imageKeyFromSrc(originalSrc);
    const meta = key ? imageMetaMap.get(key) : null;
    let next = tag;
    if (meta?.webp) next = addOrReplaceAttr(next, "src", meta.webp);
    if (meta?.width && meta?.height) {
      next = addOrReplaceAttr(next, "width", String(meta.width));
      next = addOrReplaceAttr(next, "height", String(meta.height));
    }
    if (!/decoding=/i.test(next)) next = addOrReplaceAttr(next, "decoding", "async");
    const isHeroOrLogo = /brand-logo|hero/i.test(next) || meaningfulImageIndex === 0;
    if (isHeroOrLogo) {
      next = addOrReplaceAttr(next, "loading", "eager");
      next = addOrReplaceAttr(next, "fetchpriority", "high");
    } else {
      if (!/loading=/i.test(next)) next = addOrReplaceAttr(next, "loading", "lazy");
    }
    meaningfulImageIndex += 1;
    return next;
  });
  return content;
}

function localizeWordPressMedia(html = "") {
  return String(html)
    .replace(/https?:\/\/minoxidilencdmx\.com\/wp-content\/uploads\/(\d{4}\/\d{2}\/)?([^"'\s>]+)/gi, (_match, _date, file) => {
      const cleanName = path.basename(file).split("?")[0];
      return `/assets/images/${cleanName}`;
    })
    .replace(/src="data:image\/gif;base64,[^"]*"\s+data-src="([^"]+)"/gi, 'src="$1"')
    .replace(/\s+data-src="\/assets\/images\/([^"]+)"/gi, "")
    .replace(/\s+srcset="[^"]*"/gi, "")
    .replace(/\s+data-srcset="[^"]*"/gi, "");
}

async function optimizeImageAssets() {
  imageMetaMap = new Map();
  let sharp = null;
  try {
    const sharpModule = await import("sharp");
    sharp = sharpModule.default || sharpModule;
  } catch {
    console.log("Aviso: módulo sharp no instalado, omitiendo compresión dinámica WebP.");
    return;
  }
  const imagesDir = path.join(DIST, "assets", "images");
  let files = [];
  try {
    files = readdirSync(imagesDir, { withFileTypes: true }).filter((file) => file.isFile()).map((file) => file.name);
  } catch {
    return;
  }
  await Promise.all(files.map(async (file) => {
    const ext = path.extname(file).toLowerCase();
    if (![".jpg", ".jpeg", ".png"].includes(ext)) return;
    const absolute = path.join(imagesDir, file);
    const sourcePath = `/assets/images/${file}`;
    const key = sourcePath.toLowerCase();
    try {
      const image = sharp(absolute, { failOn: "none" }).rotate();
      const metadata = await image.metadata();
      if (!metadata.width || !metadata.height) return;
      const targetWidth = Math.min(metadata.width, 1600);
      const ratio = targetWidth / metadata.width;
      const targetHeight = Math.round(metadata.height * ratio);
      const webpName = `${path.basename(file, ext)}.webp`;
      const webpPath = path.join(imagesDir, webpName);
      await sharp(absolute, { failOn: "none" })
        .rotate()
        .resize({ width: targetWidth, withoutEnlargement: true })
        .webp({ quality: 80, effort: 4 })
        .toFile(webpPath);
      imageMetaMap.set(key, {
        width: targetWidth,
        height: targetHeight,
        webp: `/assets/images/${webpName}`
      });
      imageMetaMap.set(`/assets/images/${webpName}`.toLowerCase(), {
        width: targetWidth,
        height: targetHeight,
        webp: `/assets/images/${webpName}`
      });
    } catch {
      imageMetaMap.set(key, { width: 0, height: 0, webp: sourcePath });
    }
  }));
}

function normalizeRoute(route = "/") {
  let clean = String(route).trim();
  if (!clean) return "/";
  try {
    if (/^https?:\/\//i.test(clean)) clean = new URL(clean).pathname;
  } catch {
    clean = "/";
  }
  try {
    clean = decodeURIComponent(clean);
  } catch {
    clean = clean.replace(/%([0-9a-f]{2})/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  clean = clean.split("?")[0].split("#")[0].replace(/\\/g, "/");
  if (!clean.startsWith("/")) clean = `/${clean}`;
  clean = clean.replace(/\/{2,}/g, "/");
  if (!path.extname(clean) && !clean.endsWith("/")) clean = `${clean}/`;
  return clean;
}

function routeKey(route = "/") {
  return normalizeRoute(route)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function pathFromUrl(url) {
  if (!url) return "";
  try {
    return normalizeRoute(new URL(url).pathname);
  } catch {
    return normalizeRoute(url);
  }
}

function guidePathForPost(post) {
  const text = normalizeText(`${post.title} ${post.slug}`);
  if (/original|clon|pirata|falso|falsificad|autentic|copia/.test(text)) return "/guias/minoxidil-kirkland-original-vs-clon/";
  if (/como.*usar|aplicar|aplicacion|rutina|manual|tutorial|dosis/.test(text)) return "/guias/como-aplicar-minoxidil/";
  if (/efectos.*secundarios|reaccion|seguridad|peligro|riesgo|contraindicacion/.test(text)) return "/guias/efectos-secundarios-minoxidil/";
  if (/shedding|resultados|tiempo|cuanto.*tarda|meses|antes.*despues/.test(text)) return "/guias/resultados-minoxidil-shedding/";
  if (/barba|bigote|candado|mejillas|huecos|crecimiento.*barba/.test(text)) return "/guias/minoxidil-para-barba/";
  if (/mujer|mujeres|femenino|cejas|pestanas/.test(text)) return "/guias/minoxidil-mujeres/";
  if (/espuma|foam|liquido|shampoo|gotero|presentacion/.test(text)) return "/guias/minoxidil-liquido-vs-espuma/";
  if (/comprar|cdmx|mexico|tienda|precio|sucursal|donde.*comprar/.test(text)) return "/guias/comprar-minoxidil-cdmx/";
  if (/alopecia|caida|perdida|dermatologo|diagnostico|entradas|coronilla/.test(text)) return "/guias/caida-cabello-cuando-dermatologo/";
  return "/guias/minoxidil-topico/";
}

function legacyRedirects(data) {
  const rules = new Map();
  const categoryBySlug = new Map(data.categories.map((category) => [category.slug, category.path]));
  const productBySlug = new Map(data.products.map((product) => [product.slug, product.path]));
  const pageBySlug = new Map(data.pages.map((page) => [page.slug, page.path]));

  const addRedirect = (from, to, reason) => {
    const f = normalizeRoute(from);
    const t = normalizeRoute(to);
    // A published canonical route must never be overwritten by a legacy rule.
    if (!f || !t || f === t || f === "/" || writtenRoutes.has(f)) return;
    rules.set(routeKey(f), { from: f, to: t, status: 301, reason });
  };

  for (const item of [...data.products, ...data.pages]) {
    if (item.oldUrl) addRedirect(pathFromUrl(item.oldUrl), item.path, "imported oldUrl");
  }

  addRedirect("/no-sabes-como-aplicarte-el-minoxidil-checa-aqui-las-instrucciones-en-video/", "/guias/como-aplicar-minoxidil/", "historical route confirmed in Search Console");
  addRedirect("/producto/", "/shop/", "woocommerce base product archive");
  addRedirect("/producto", "/shop/", "woocommerce base product archive");
  addRedirect("/%e2%9c%85como-identificar-minoxidil-kirkland-original-vs-pirata-una-guia-facil/", "/guias/minoxidil-kirkland-original-vs-clon/", "cleaned emoji post slug");
  addRedirect("/%e2%9c%85como-identificar-minoxidil-kirkland-original-vs-pirata-una-guia-facil-2/", "/guias/minoxidil-kirkland-original-vs-clon/", "cleaned emoji post slug");
  addRedirect("/como-identificar-minoxidil-kirkland-original-vs-pirata-una-guia-facil-2/", "/guias/minoxidil-kirkland-original-vs-clon/", "cleaned duplicate post slug");
  addRedirect("/como-identificar-minoxidil-kirkland-original-vs-pirata-una-guia-facil/", "/guias/minoxidil-kirkland-original-vs-clon/", "cleaned duplicate post slug");

  for (const [from, to] of CATEGORY_REDIRECTS) {
    addRedirect(from, to, "consolidated duplicate category");
  }

  // Prune & consolidate all 293 legacy thin posts to authoritative topical pillar guides
  for (const post of data.posts) {
    const target = guidePathForPost(post);
    addRedirect(post.path, target, "legacy post pillar redirect");
    if (post.oldUrl) addRedirect(pathFromUrl(post.oldUrl), target, "legacy post oldUrl");
  }

  // Redirect legacy blog pagination to /blog/
  for (let p = 2; p <= 50; p++) {
    addRedirect(`/blog/page/${p}/`, "/blog/", "legacy blog pagination redirect");
  }

  for (const product of data.products) {
    addRedirect(`/product/${product.slug}/`, product.path, "woocommerce english product");
    addRedirect(`/shop/${product.slug}/`, product.path, "shop product alias");
    addRedirect(`/producto/${product.slug}`, product.path, "missing trailing slash");

    for (const image of product.images || []) {
      if (image.original && image.local) {
        addRedirect(pathFromUrl(image.original), image.local, "wordpress upload image");
      }
    }
  }

  for (const category of data.categories) {
    addRedirect(`/product-category/${category.slug}/`, category.path, "woocommerce english category");
    addRedirect(`/product_cat/${category.slug}/`, category.path, "woocommerce taxonomy");
    addRedirect(`/categoria/${category.slug}/`, category.path, "spanish category alias");
    addRedirect(`/categoria-producto/${category.slug}/`, category.path, "flattened product category");
  }

  const postCategoryTargets = {
    alopecia: categoryBySlug.get("anticaida-y-recuperar-cabello") || "/blog/",
    minoxidil: categoryBySlug.get("minoxidil") || "/blog/",
    cabello: categoryBySlug.get("anticaida-y-recuperar-cabello") || "/blog/",
    barba: categoryBySlug.get("crecimiento-de-barba") || "/blog/",
    slider: "/",
    "sin-categoria": "/blog/",
    testimonios: "/#testimonios",
    uncategorized: "/blog/",
    youtube: "/blog/",
    productos: "/shop/"
  };
  for (const [slug, target] of Object.entries(postCategoryTargets)) {
    addRedirect(`/category/${slug}/`, target, "wordpress post category");
  }

  const aliases = {
    "/home-2/": "/",
    "/about/": "/quienes-somos/",
    "/blog-2/": "/blog/",
    "/contacto/": "/contact/",
    "/videos/": "/blog/",
    "/youtube-videos/": "/blog/",
    "/cart/": "/shop/",
    "/carrito/": "/shop/",
    "/checkout/": "/shop/",
    "/finalizar-comprar/": "/shop/",
    "/mi-cuenta/": "/contact/",
    "/sucursal/": "/sucursales-y-entregas/",
    "/aviso-de-privacidad/": "/politicas-de-privacidad/",
    "/mayoreo/": "/contact/",
    "/distribuye-mayoreo/": "/contact/"
  };
  for (const [from, to] of Object.entries(aliases)) {
    addRedirect(from, to, "alias");
  }

  return [...rules.values()].sort((a, b) => a.from.localeCompare(b.from));
}

function redirectIndex(data, routes, redirects) {
  const routeItems = [];
  for (const route of routes) routeItems.push({ path: normalizeRoute(route), title: route === "/" ? "Inicio" : route.replace(/^\/|\/$/g, "") });
  for (const product of data.products) routeItems.push({ path: product.path, title: product.name, type: "producto" });
  for (const category of data.categories) routeItems.push({ path: category.path, title: category.name, type: "categoria" });
  for (const page of data.pages) routeItems.push({ path: page.path, title: page.title, type: "pagina" });
  for (const guide of editorialGuides) routeItems.push({ path: guide.path, title: guide.title, type: "guia" });
  const uniqueRoutes = [...new Map(routeItems.map((item) => [routeKey(item.path), item])).values()];
  return {
    generatedAt: new Date().toISOString(),
    redirects,
    routes: uniqueRoutes
  };
}

function whatsappLink(data, productName = "") {
  const text = productName
    ? `Hola, vi su sitio web de Minoxidil en CDMX y quiero informes para comprar: ${productName}`
    : "Hola, vi su sitio web de Minoxidil en CDMX y quiero informes sobre tratamientos originales para barba o cabello";
  return `https://api.whatsapp.com/send?phone=${data.whatsapp}&text=${encodeURIComponent(text)}`;
}

function businessWhatsappLink() {
  const text = "Hola, quiero información del Bálsamo Minoxidil 20%";
  return `https://wa.me/${BUSINESS_WHATSAPP_PHONE}?text=${encodeURIComponent(text)}`;
}

function pickImage(data, includes, fallbackIndex = 0) {
  const hit = data.heroImages.find((image) => image.toLowerCase().includes(includes));
  return hit || data.heroImages[fallbackIndex] || data.products[0]?.image || "";
}

function formatDate(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat("es-MX", { year: "numeric", month: "long", day: "numeric" }).format(new Date(date));
}

function isoDate(date) {
  if (!date) return `${SITE_RELEASE_DATE}T00:00:00.000Z`;
  return new Date(date).toISOString();
}

function metaText(value = "", limit = 160) {
  const plain = stripTags(value).replace(/\bBarbba\b/gi, "Barba").replace(/\s*[|–—-]\s*$/, "").trim();
  if (plain.length <= limit) return plain;
  const candidate = plain.slice(0, limit + 1);
  const lastSpace = candidate.lastIndexOf(" ");
  return candidate
    .slice(0, lastSpace > limit * 0.7 ? lastSpace : limit)
    .replace(/\s*[|–—.,;:-]\s*$/, "")
    .trim();
}

function imageExists(src = "") {
  if (!src) return false;
  const rel = src.replace(/^\/+/, "");
  return existsSync(path.join(DIST, rel)) || existsSync(path.join(ROOT, "public", rel));
}

function productImage(product, data) {
  const image = product.images?.[0]?.src || product.image;
  return imageExists(image) ? image : pickImage(data, "kirkland", 0);
}

function layout(data, page) {
  const rawPageTitle = (page.seoTitle || page.title || data.siteTitle)
    .replace(/\bBarbba\b/gi, "Barba")
    .replace(/\s*[|–—-]\s*$/, "")
    .trim();
  const alreadyBranded = normalizeText(rawPageTitle).includes("minoxidil en cdmx");
  let titleCandidate;
  if (page.path === "/") {
    titleCandidate = "Minoxidil Kirkland Original en CDMX | Tienda Plaza Guelatao";
  } else if (alreadyBranded || rawPageTitle.length > 48) {
    titleCandidate = rawPageTitle;
  } else {
    titleCandidate = `${rawPageTitle} | Minoxidil en CDMX`;
  }
  const title = metaText(titleCandidate, 70);
  const description = metaText(page.description || data.description);
  const image = page.image || data.products[0]?.image || "";
  const socialImage = page.socialImage || "/assets/images/og-minoxidil-todo-mexico.png";
  const canonical = `${SITE_URL}${page.path || "/"}`.replace(/\/+$/, "/");
  const robotsTag = page.robots || "index, follow, max-image-preview:large";

  return `<!doctype html>
<html lang="es-MX">
<head>
  <!-- Google Tag Manager -->
  <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');</script>
  <!-- End Google Tag Manager -->
  <!-- Meta Pixel Code -->
  <script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${META_PIXEL_ID}');fbq('track','PageView');</script>
  <!-- End Meta Pixel Code -->
  <meta charset="utf-8">
  <meta name="site-release" content="${SITE_RELEASE}">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="${escapeHtml(robotsTag)}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:type" content="${page.type || "website"}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:locale" content="es_MX">
  <meta property="og:site_name" content="Minoxidil en CDMX">
  <meta property="og:image" content="${SITE_URL}${escapeHtml(socialImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${SITE_URL}${escapeHtml(socialImage)}">
  <link rel="icon" type="image/svg+xml" href="/icon.svg">
  <link rel="stylesheet" href="/assets/site.css?v=${SITE_RELEASE}">
  <script type="application/ld+json">${JSON.stringify(structuredData(data, page))}</script>
</head>
<body class="${page.bodyClass || ""}">
  <!-- Google Tag Manager (noscript) -->
  <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${GTM_ID}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
  <!-- End Google Tag Manager (noscript) -->
  <!-- Meta Pixel Code (noscript) -->
  <noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1" alt=""></noscript>
  <!-- End Meta Pixel Code (noscript) -->
  <a class="skip-link" href="#contenido">Saltar al contenido principal</a>
  <div class="top-announcement">
    <div class="container top-announcement-inner">
      <span>📍 <strong>Sucursal CDMX:</strong> Plaza Guelatao Local 76 (Metro Guelatao Línea A)</span>
      <span>💬 <strong>WhatsApp:</strong> 55 6938 0408</span>
      <span>🕒 <strong>Horario:</strong> Martes a sábado · 12:30 a 4:30 pm</span>
    </div>
  </div>
  <div class="bf-promo" id="season-promo-strip">
    <span class="bf-spark s1" aria-hidden="true">✦</span>
    <span class="bf-spark s2" aria-hidden="true">✦</span>
    <span class="bf-spark s3" aria-hidden="true">✦</span>
    <span class="bf-spark s4" aria-hidden="true">✦</span>
    <a class="bf-promo-link" href="https://maximus-inc.com.mx/products/1-balsamo-de-minoxidil-al-20-4-oz-crecimiento-de-barba-y-bigote-extra-fuerte-cierra-huecos?variant=47619198222498&utm_source=minoxidilencdmx&utm_medium=banner_top&utm_campaign=temporada_2026" target="_blank" rel="noopener"><strong>Solo hoy 24 de diciembre: 1 bálsamo $749 y tónico gratis con 2 bálsamos.</strong> Precios de temporada hasta el 6 de enero: Pack 6 bálsamos + Tónico GRATIS ($1,390) · Envío gratis desde $599 →</a>
  </div>
  <header class="site-header">
    <div class="container nav-wrap">
      <a class="brand" href="/">
        <span class="mc-wordmark">MINOXIDIL <span>EN CDMX</span></span>
      </a>
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="menu" aria-label="Abrir menú">
        <span class="menu-icon"></span>
      </button>
      <nav class="nav-menu" id="menu" aria-label="Principal">
        <a href="/">Inicio</a>
        <a href="/shop/">Tienda</a>
        <a href="/sucursales-y-entregas/">Sucursales y Entregas</a>
        <a href="/guias/minoxidil-kirkland-original-vs-clon/">Compra informada</a>
        <a href="/blog/">Guías</a>
        <a href="/contact/">Contacto</a>
        <a class="nav-btn" href="${whatsappLink(data)}">💬 WhatsApp: 55 6938 0408</a>
      </nav>
    </div>
  </header>
  <main id="contenido">${page.body}</main>
  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-col brand-col">
        <a href="/" class="footer-brand-logo">
          <span class="mc-wordmark">MINOXIDIL <span>EN CDMX</span></span>
        </a>
        <p>Catálogo de minoxidil y cuidado de barba y cabello. Atención en Plaza Guelatao, CDMX; consulta disponibilidad, etiqueta y condiciones de compra antes de pedir.</p>
        <div class="footer-guarantee">
          <span>Información del producto · Atención directa en tienda</span>
        </div>
      </div>
      <div class="footer-col">
        <h3>Sucursal en CDMX</h3>
        <p><strong>Plaza Guelatao:</strong> Local 76, Pasillo 5.<br>Av. Ignacio Zaragoza, Juan Escutia, Iztapalapa, CDMX (Metro Guelatao Línea A).</p>
        <p><strong>Horario:</strong> Martes a sábado, 12:30 a 4:30 pm. Confirma tu visita por WhatsApp.</p>
        <p><strong>Entregas:</strong> Bajo cita, en puntos acordados de CDMX y Nezahualcóyotl.</p>
      </div>
      <div class="footer-col">
        <h3>Contacto Directo</h3>
        <p><strong>WhatsApp:</strong> <a href="${whatsappLink(data)}">55 6938 0408</a></p>
        <p><strong>Email:</strong> <a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></p>
        <p><strong>Envíos:</strong> Consulta cobertura, costo y plazo para tu código postal.</p>
      </div>
      <div class="footer-col">
        <h3>Información y Guías</h3>
        <ul class="footer-links">
          <li><a href="/shop/">Catálogo de Productos</a></li>
          <li><a href="/sucursales-y-entregas/">Sucursales y Entregas Personales</a></li>
          <li><a href="/guias/minoxidil-kirkland-original-vs-clon/">Kirkland Compra informada</a></li>
          <li><a href="/blog/">Guías y Consejos de Uso</a></li>
          <li><a href="/envios-a-todo-mexico/">Envíos a Todo México</a></li>
          <li><a href="/terminos-y-condiciones/">Términos y Condiciones</a></li>
          <li><a href="/politicas-de-privacidad/">Aviso de Privacidad</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container footer-bottom-inner">
        <p>© ${new Date().getFullYear()} Minoxidil en CDMX. Todos los derechos reservados.</p>
        <p>Atención personalizada por WhatsApp.</p>
      </div>
    </div>
  </footer>
  <a class="wa-float" href="${businessWhatsappLink()}" target="_blank" rel="noopener" aria-label="Abrir WhatsApp de Maximus Inc">
    <span class="wa-pulse"></span>
    <svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.04 3C8.86 3 3 8.77 3 15.86c0 2.27.62 4.49 1.78 6.43L3.1 29l6.88-1.77a13.1 13.1 0 0 0 6.06 1.48C23.23 28.71 29 22.95 29 15.86S23.23 3 16.04 3Zm0 23.47c-1.91 0-3.77-.51-5.4-1.48l-.39-.23-4.08 1.05 1.08-3.96-.26-.41a10.54 10.54 0 0 1-1.62-5.58c0-5.86 4.79-10.62 10.67-10.62 5.87 0 10.64 4.76 10.64 10.62 0 5.85-4.77 10.61-10.64 10.61Zm5.84-7.94c-.32-.16-1.88-.92-2.17-1.03-.29-.1-.5-.16-.71.16-.21.31-.82 1.02-1 1.23-.18.21-.37.23-.69.08-.32-.16-1.35-.49-2.57-1.58-.95-.84-1.59-1.88-1.78-2.2-.18-.31-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.31.32-.52.11-.21.05-.39-.03-.55-.08-.16-.71-1.7-.97-2.32-.26-.61-.52-.53-.71-.54h-.61c-.21 0-.55.08-.84.39-.29.31-1.11 1.08-1.11 2.64s1.14 3.07 1.3 3.28c.16.21 2.25 3.41 5.45 4.78.76.33 1.35.52 1.81.67.76.24 1.46.21 2.01.13.61-.09 1.88-.76 2.14-1.5.26-.73.26-1.36.18-1.5-.08-.13-.29-.21-.61-.37Z"/></svg>
    <span class="wa-float-text">¿Dudas? Escríbenos</span>
  </a>
  <script src="/assets/site.js?v=${SITE_RELEASE}" defer></script>
  <!-- Medición de clics (Poly, 4-dic-2026): eventos al dataLayer de GTM-5HCGBGWL (whatsapp_click / comprar_click). -->
  <script>
  (function(){
    window.dataLayer = window.dataLayer || [];
    document.addEventListener('click', function(e){
      var a = e.target.closest ? e.target.closest('a') : null;
      if(!a || !a.href) return;
      var name = null;
      if(a.href.indexOf('wa.me/') !== -1 || a.href.indexOf('api.whatsapp.com') !== -1) name = 'whatsapp_click';
      else if(a.href.indexOf('maximus-inc.com.mx') !== -1) name = 'comprar_click';
      if(name) window.dataLayer.push({event: name, link_url: a.href, link_text: (a.textContent || '').trim().slice(0, 80), page_path: location.pathname});
    }, true);
  })();
  </script>
</body>
</html>`;
}

function structuredData(data, page) {
  const graphs = [
    organizationSchema(data),
    webSiteSchema(data)
  ];
  if (Array.isArray(page.schema)) {
    graphs.push(...page.schema);
  } else if (page.schema) {
    graphs.push(page.schema);
  }
  return {
    "@context": "https://schema.org",
    "@graph": graphs
  };
}

function organizationSchema(data) {
  return {
    "@type": ["Store", "LocalBusiness"],
    "@id": `${SITE_URL}/#localbusiness`,
    name: "Minoxidil en CDMX",
    alternateName: "Minoxidil Kirkland México",
    url: SITE_URL,
    image: `${SITE_URL}/assets/images/minoxidil-mexico.jpg`,
    telephone: "+52 55 6938 0408",
    email: data.email,
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: "Plaza Guelatao Local 76, Pasillo 5, Av. Ignacio Zaragoza",
      addressLocality: "Iztapalapa",
      addressRegion: "Ciudad de México",
      postalCode: "09100",
      addressCountry: "MX"
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 19.3861,
      longitude: -99.0363
    },
    hasMap: "https://www.google.com/maps/search/?api=1&query=Plaza+Guelatao+Local+76+Pasillo+5+Iztapalapa+Ciudad+de+Mexico",
    openingHoursSpecification: {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "12:30",
      closes: "16:30"
    },
    areaServed: [
      { "@type": "City", name: "Ciudad de México" },
      { "@type": "City", name: "Nezahualcóyotl" },
      { "@type": "State", name: "Estado de México" },
      { "@type": "Country", name: "México" }
    ],
    sameAs: [
      data.social.facebook,
      data.social.instagram,
      data.social.tiktok
    ]
  };
}

function webSiteSchema(data) {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    url: SITE_URL,
    name: "Minoxidil en CDMX | Venta en Sucursal y Entregas Personales",
    description: data.description,
    inLanguage: "es-MX",
    publisher: { "@id": `${SITE_URL}/#localbusiness` }
  };
}

function breadcrumbSchema(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`
    }))
  };
}

function faqSchema(faqs) {
  if (!faqs?.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: faqs.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: stripTags(answer) }
    }))
  };
}

function productSchema(product, data) {
  const numericPrice = parseFloat(String(product.price || "").replace(/[^0-9.]/g, ""));
  return {
    "@type": "Product",
    "@id": `${SITE_URL}${product.path}#product`,
    name: product.name,
    image: `${SITE_URL}${product.image}`,
    description: stripTags(product.excerpt || product.description).slice(0, 200),
    sku: `MX-${product.id}`,
    brand: {
      "@type": "Brand",
      name: /kirkland/i.test(product.name) ? "Kirkland Signature" : "Minoxidil en CDMX"
    },
    offers: {
      "@type": "Offer",
      url: `${SITE_URL}${product.path}`,
      priceCurrency: "MXN",
      price: numericPrice,
      ...(String(product.inStock).toLowerCase() === "true"
        ? { availability: "https://schema.org/InStock" }
        : {}),
      seller: { "@id": `${SITE_URL}/#localbusiness` }
    }
  };
}

function articleSchema(post, data) {
  return {
    "@type": "Article",
    headline: post.title,
    description: post.excerpt || post.description || post.summary,
    ...(post.datePublished || post.date ? {datePublished: isoDate(post.datePublished || post.date)} : {}),
    ...(post.dateModified || post.modified || post.date ? {dateModified: isoDate(post.dateModified || post.modified || post.date)} : {}),
    author: {
      "@type": "Organization",
      name: "Equipo Minoxidil en CDMX",
      url: `${SITE_URL}/quienes-somos/`
    },
    publisher: { "@id": `${SITE_URL}/#localbusiness` },
    image: post.image ? `${SITE_URL}${post.image}` : `${SITE_URL}/assets/images/og-minoxidil-todo-mexico.png`,
    mainEntityOfPage: `${SITE_URL}${post.path}`,
    inLanguage: "es-MX"
  };
}

function itemListSchema(name, pathName, items) {
  return {
    "@type": "ItemList",
    name,
    url: `${SITE_URL}${pathName}`,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url: `${SITE_URL}${item.path}`,
      name: item.name || item.title
    }))
  };
}

function sitemapEntry(route, data, meta) {
  const normalized = normalizeRoute(route);
  const item = meta.get(normalized) || {};
  const lastmod = item.lastmod || SITE_RELEASE_DATE;
  return [
    "  <url>",
    `    <loc>${SITE_URL}${normalized}</loc>`,
    `    <lastmod>${lastmod}</lastmod>`,
    "  </url>"
  ].join("\n");
}

function sitemapMeta(data) {
  const meta = new Map();
  const set = (route, values) => meta.set(normalizeRoute(route), values);

  set("/", { lastmod: SITE_RELEASE_DATE });
  set("/shop/", { lastmod: SITE_RELEASE_DATE });
  set("/sucursales-y-entregas/", { lastmod: SITE_RELEASE_DATE });
  set("/blog/", { lastmod: SITE_RELEASE_DATE });
  set("/contact/", { lastmod: SITE_RELEASE_DATE });

  for (const product of data.products) {
    set(product.path, { lastmod: (product.modified || product.date || SITE_RELEASE_DATE).slice(0, 10) });
  }

  for (const category of data.categories) {
    set(category.path, { lastmod: SITE_RELEASE_DATE });
  }

  for (const guide of editorialGuides) {
    set(guide.path, { lastmod: (guide.dateModified || guide.datePublished || SITE_RELEASE_DATE).slice(0, 10) });
  }

  for (const route of ["/envios-a-todo-mexico/", "/devoluciones-y-reembolsos/", "/politicas-de-privacidad/", "/terminos-y-condiciones/", "/quienes-somos/"]) {
    set(route, { lastmod: SITE_RELEASE_DATE });
  }

  return meta;
}

// ----------------------------------------------------
// UI Page Generators
// ----------------------------------------------------

function productCard(product, data) {
  const image = productImage(product, data);
  const categoryNames = /kirkland/i.test(product.name) ? (/foam|espuma/i.test(product.name) ? "Minoxidil en espuma" : "Minoxidil líquido") : "Cuidado y accesorios";
  const isKirkland = /kirkland/i.test(product.name);
  const badgeText = isKirkland ? "Kirkland Signature" : "Consulta disponibilidad";

  return `
    <article class="product-card" data-category="${product.categories.map((c) => c.slug).join(" ")}">
      <div class="product-badge-wrap">
        <span class="badge ${isKirkland ? "badge-kirkland" : "badge-neutral"}">${badgeText}</span>
      </div>
      <a class="product-img-link" href="${product.path}">
        <img src="${image}" alt="${escapeHtml(product.name)}" loading="lazy">
      </a>
      <div class="product-info">
        <span class="product-cat">${escapeHtml(categoryNames)}</span>
        <h3 class="product-title">
          <a href="${product.path}">${escapeHtml(product.name.replace(/\s*\|.*$/, ""))}</a>
        </h3>
        <div class="product-price-row">
          <span class="price-val">${escapeHtml(product.price || product.priceHtml || "Consultar")}</span>
          <a class="btn-wa-sm" href="${whatsappLink(data, product.name)}" aria-label="Pedir por WhatsApp">
            Pedir
          </a>
        </div>
      </div>
    </article>`;
}

function categoryLinks(data, activeSlug = "") {
  return data.categories
    .filter((cat) => !CATEGORY_REDIRECTS.has(normalizeRoute(cat.path)))
    .map((cat) => ({ ...cat, effectiveCount: productsForCategory(cat, data).length }))
    .filter((cat) => cat.effectiveCount > 0)
    .sort((a, b) => b.effectiveCount - a.effectiveCount)
    .map((cat) => {
      const activeClass = cat.slug === activeSlug ? " active" : "";
      return `<a class="cat-pill${activeClass}" href="${cat.path}">${escapeHtml(cat.name)} <span class="cat-count">(${cat.effectiveCount})</span></a>`;
    })
    .join("");
}

function productsForCategory(category, data) {
  const categoryPath = normalizeRoute(category.path);
  const acceptedSlugs = new Set([category.slug]);
  if (category.slug === "kits") acceptedSlugs.add("kits-2");
  return data.products.filter((product) => product.categories.some((item) => {
    const itemPath = normalizeRoute(item.path || "");
    return acceptedSlugs.has(item.slug) || itemPath.startsWith(categoryPath);
  }));
}

function homePage(data) {
  const featured = [5483,5571,5572,8876].map(id=>data.products.find(p=>p.id===id)).filter(Boolean);
  const faqs = [
    ["¿Dónde está la tienda?", "En Plaza Guelatao, Local 76, Pasillo 5, en Ciudad de México, cerca de Metro Guelatao. Atendemos de martes a sábado, de 12:30 a 4:30 pm; confirma tu visita por WhatsApp."],
    ["¿Puedo recoger mi pedido?", "Sí. Consulta primero existencia y precio vigente, y acuerda tu visita o entrega bajo cita. No salgas hacia un punto de entrega sin confirmación."],
    ["¿Cómo se confirma una compra?", "Este sitio es un catálogo, no cobra ni solicita datos bancarios. Por WhatsApp te confirmamos presentación, importe total, forma de pago y entrega antes de realizar tu pedido. No hay pago contra entrega."],
    ["¿Qué debo revisar antes de usar minoxidil?", "La etiqueta de la presentación y la indicación de tu profesional de salud. El uso en barba está fuera de la indicación habitual para el cuero cabelludo; no podemos garantizar resultados ni recomendar una dosis personal por este sitio."],
    ["¿Cuánto cuesta el minoxidil Kirkland?", "Depende de la presentación: el precio por frasco baja en los paquetes de 2, 3, 6 y 12 meses frente al frasco suelto. La existencia cambia, así que confirma el precio vigente de la presentación exacta por WhatsApp antes de venir."],
    ["¿Venden minoxidil oral o en pastillas?", "No. Solo vendemos minoxidil tópico: líquido, espuma y bálsamo. El minoxidil oral es un medicamento sistémico que requiere prescripción y supervisión médica; no lo vendemos ni lo recomendamos por este medio."]
  ];
  const body = `
  <section class="mc-hero"><div class="container mc-hero-grid">
    <div class="mc-hero-copy"><span class="mc-eyebrow">PLAZA GUELATAO · CIUDAD DE MÉXICO</span>
      <h1>Minoxidil en CDMX.<br><em>Compra con información.</em></h1>
      <p>Explora minoxidil Kirkland y productos para el cuidado de barba y cabello. Consulta la presentación que buscas y acuerda tu visita a nuestra tienda. ¿Lo buscas para la barba? Empieza por la <a href="/guias/minoxidil-para-barba/">guía de minoxidil para barba</a> y la <a href="/categoria-producto/barba-y-bigote/crecimiento-de-barba/">categoría de crecimiento de barba</a>.</p>
      <div class="hero-ctas"><a class="btn btn-gold" href="/shop/">Explorar catálogo <span aria-hidden="true">↗</span></a><a class="btn btn-primary" href="${whatsappLink(data,'Quiero consultar una presentación y agendar mi visita a Plaza Guelatao')}">Consultar por WhatsApp</a></div>
      <div class="mc-proof"><span>Tienda física · Local 76, Pasillo 5</span><span>Martes a sábado · Entregas bajo cita</span></div>
    </div>
    <div class="mc-hero-media"><span class="mc-eyebrow">CONOCE LAS PRESENTACIONES</span><a href="/producto/minoxidil-6-meses-kirkland-liquido-5-2/"><img class="mc-hero-product" src="/assets/images/6-meses.jpg" width="600" height="600" alt="Presentación de minoxidil Kirkland líquido del catálogo" loading="eager" fetchpriority="high"></a><p>Presentación, etiqueta y disponibilidad.<br><strong>Antes de comprar, confirma los detalles.</strong></p></div>
  </div></section>
  <section class="section"><div class="container">
    <div class="mc-section-head"><div><span class="mc-eyebrow">ENCUENTRA LO QUE BUSCAS</span><h2>Un catálogo, varias opciones.</h2></div><p>Compara formatos y conoce qué estás comprando, sin promesas de resultados.</p></div>
    <div class="mc-category-grid">
      <a class="mc-category" href="/categoria-producto/marcas/kirkland/"><span>01 / MINOXIDIL</span><h3>Kirkland</h3><p>Líquido, espuma y presentaciones del catálogo.</p><span>Ver productos ↗</span></a>
      <a class="mc-category" href="/categoria-producto/barba-y-bigote/"><span>02 / CUIDADO DIARIO</span><h3>Barba y bigote</h3><p>Aceites, bálsamos, ceras y accesorios.</p><span>Explorar cuidado ↗</span></a>
      <a class="mc-category" href="/blog/"><span>03 / ANTES DE EMPEZAR</span><h3>Guías para decidir</h3><p>Uso responsable, precauciones y preguntas frecuentes.</p><span>Leer las guías ↗</span></a>
    </div>
  </div></section>
  <section class="section section-products"><div class="container"><div class="mc-section-head"><div><span class="mc-eyebrow">CATÁLOGO DE LA TIENDA</span><h2>Presentaciones de minoxidil.</h2></div><a class="btn btn-outline" href="/shop/">Ver todo el catálogo ↗</a></div>
    <div class="product-grid">${featured.map(p=>productCard(p,data)).join('')}</div>
    <p class="mc-mini-note">Los precios del catálogo deben confirmarse antes del pago. La disponibilidad y el costo de envío se acuerdan por WhatsApp; no hay pago contra entrega.</p>
  </div></section>
  <section class="section mc-visit" id="sucursales"><div class="container mc-visit-grid"><div><span class="mc-eyebrow">CERCA DE METRO GUELATAO</span><h2>Nos vemos en<br>Plaza Guelatao.</h2><p>Local 76 · Pasillo 5<br>Colonia Juan Escutia, Ciudad de México.</p><p>Sobre Calzada Ignacio Zaragoza, en el límite de Iztapalapa con Nezahualcóyotl y a unos pasos del Metro Guelatao. Atención de martes a sábado, de 12:30 a 4:30 pm. Confirma tu visita para revisar existencia y recibir indicaciones de llegada.</p><a class="btn btn-outline" href="/sucursales-y-entregas/">Cómo llegar a la tienda ↗</a></div><div class="sidebar-box"><h3>Tu compra, paso a paso.</h3><ol><li>Elige una presentación del catálogo.</li><li>Confirma precio vigente y disponibilidad por WhatsApp.</li><li>Acuerda recogida, entrega bajo cita o envío.</li></ol><a class="btn btn-primary" href="${whatsappLink(data,'Quiero confirmar una visita al Local 76, Pasillo 5 de Plaza Guelatao')}">Agendar una visita</a><p class="mc-mini-note">Para envíos, comparte tu código postal y consulta costo y plazo antes de pagar.</p></div></div></section>
  <section class="section"><div class="container"><div class="mc-section-head"><div><span class="mc-eyebrow">INFORMACIÓN SIN MITOS</span><h2>Lee primero. Decide mejor.</h2></div><a class="btn btn-outline" href="/blog/">Todas las guías ↗</a></div><div class="blog-grid">${editorialGuides.filter(g=>['autenticidad','aplicacion','seguridad'].includes(g.topic)).map(g=>guideCard(g,data)).join('')}</div><p class="mc-mini-note">También en las guías: <a href="/guias/minoxidil-para-barba/">minoxidil para barba, explicado sin promesas</a> · <a href="/guias/minoxidil-topico/">Kirkland frente a genéricos y otras marcas: qué cambia y qué no</a></p></div></section>
  <section class="section section-faq"><div class="container faq-container"><span class="mc-eyebrow">ANTES DE TU VISITA</span><h2>Lo que conviene saber.</h2><div class="faq-list">${faqs.map(([q,a])=>`<details class="faq-item"><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></div></section>`;
  return layout(data,{title:'Minoxidil Kirkland Original en CDMX | Tienda Plaza Guelatao',path:'/',description:'Compra minoxidil Kirkland 5% original en CDMX (líquido y espuma), kits y bálsamos Maximus. Recoge en Plaza Guelatao o recibe envío a todo México. Pide por WhatsApp.',schema:[faqSchema(faqs)].filter(Boolean),bodyClass:'home-page',body});
}

function shopPage(data) {
  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">CATÁLOGO DE PRODUCTOS</span>
        <h1>Tienda de Minoxidil, Barba y Cuidado Capilar</h1>
        <p>El catálogo completo de la tienda: revisa cada presentación, confirma existencia por WhatsApp y acuerda recogida en Plaza Guelatao o envío a tu código postal.</p>
      </div>
    </section>
    <section class="section shop-section">
      <div class="container shop-layout">
        <aside class="shop-sidebar">
          <div class="sidebar-box">
            <h3>Categorías</h3>
            <div class="cat-pill-list">
              <a class="cat-pill active" href="/shop/">Todos los productos <span class="cat-count">(${data.products.length})</span></a>
              ${categoryLinks(data)}
            </div>
          </div>
          <div class="sidebar-help">
            <h4>¿No sabes qué elegir?</h4>
            <p>Te orientamos por WhatsApp para comparar presentaciones y leer la etiqueta de cada opción antes de elegir.</p>
            <a class="btn btn-primary btn-full" href="${whatsappLink(data, "Hola, necesito asesoría para elegir un producto de minoxidil")}">
              Pedir Asesoría
            </a>
          </div>
        </aside>
        <div class="shop-main">
          <div class="shop-toolbar">
            <span class="count-badge">${data.products.length} productos disponibles</span>
            <input id="search" type="search" class="search-input" placeholder="Buscar producto (Kirkland, biotina, espuma...)" aria-label="Buscar productos">
          </div>
          <div class="product-grid searchable">
            ${data.products.map((product) => productCard(product, data)).join("")}
          </div>
        </div>
      </div>
    </section>`;

  return layout(data, {
    title: "Tienda de Minoxidil y Cuidado Capilar | Precios en CDMX",
    path: "/shop/",
    description: "Catálogo de Minoxidil Kirkland líquido y espuma, biotina, dermaroller y kits para barba y cabello con entrega en CDMX y envíos a México.",
    schema: [
      itemListSchema("Catálogo de productos Minoxidil en CDMX", "/shop/", data.products),
      breadcrumbSchema([{ name: "Inicio", path: "/" }, { name: "Tienda", path: "/shop/" }])
    ],
    body
  });
}

// Contenido único por categoría (SEO local): una intención de búsqueda principal por página.
// Las categorías sin entrada usan la descripción genérica mejorada de categoryPage.
const categoryContent = {
  "minoxidil-kirkland": {
    title: "Minoxidil Kirkland en CDMX | Líquido 5%, 1 a 12 Meses",
    description: "Minoxidil Kirkland original en CDMX: líquido al 5% en presentaciones de 1, 2, 3, 6 y 12 meses. Recoge en Plaza Guelatao (Metro Guelatao) o pide envío.",
    intro: "Kirkland Signature es la marca de Costco en Estados Unidos. Aquí vendemos el minoxidil líquido al 5% en todas sus presentaciones, de un frasco a la caja de doce, con el precio por frasco bajando conforme crece el paquete.",
    extra: `<h2>Comprar minoxidil Kirkland en CDMX, sin intermediarios raros</h2>
<p>Somos una tienda física en Plaza Guelatao, Local 76, Pasillo 5, en Iztapalapa, a unos pasos del Metro Guelatao y en el límite con Nezahualcóyotl. Puedes venir, ver la caja cerrada, revisar lote, caducidad y el panel Drug Facts impreso antes de pagar. Si compras por envío, te mandamos fotos del producto real por WhatsApp.</p>
<p>Para elegir presentación: un frasco rinde alrededor de un mes a la dosis de la etiqueta. La caja de 6 meses es la que más conviene por precio si ya lo usas de forma continua. En la guía de <a href="/guias/minoxidil-kirkland-original-vs-clon/">Kirkland original</a> explicamos qué revisar de la caja y qué no demuestra autenticidad, y en la de <a href="/guias/minoxidil-topico/">minoxidil tópico</a> comparamos Kirkland frente a genéricos y otras marcas de farmacia.</p>`
  },
  "minoxidil": {
    title: "Comprar Minoxidil en CDMX | Líquido y Espuma al 5%",
    description: "Comprar minoxidil en CDMX: líquido y espuma al 5%, Kirkland y bálsamos Maximus. Tienda en Plaza Guelatao, Iztapalapa; recogida bajo cita y envíos a todo México.",
    intro: "Todas las presentaciones de minoxidil del catálogo en un solo lugar: líquido con gotero, espuma sin propilenglicol y bálsamos en crema. Compara formato, concentración y precio antes de decidir.",
    extra: `<h2>Tienda de minoxidil en CDMX, con dirección real</h2>
<p>Atendemos en Plaza Guelatao, Local 76, Pasillo 5 (Metro Guelatao, Línea A), de martes a sábado, de 12:30 a 4:30 pm. Antes de venir, confirma existencia y precio por WhatsApp: las presentaciones se agotan y se reponen, y preferimos que no des la vuelta en balde. También enviamos a todo México, cotizando costo y plazo con tu código postal.</p>
<p>¿No sabes qué formato te conviene? La guía <a href="/guias/minoxidil-liquido-vs-espuma/">líquido vs espuma</a> compara aplicación, ingredientes y costo por mes sin marketing, y la de <a href="/guias/comprar-minoxidil-cdmx/">comprar minoxidil en CDMX</a> trae el checklist de compra segura.</p>`
  },
  "minoxidil-foam-espuma": {
    title: "Minoxidil en Espuma Kirkland 5% en CDMX | Sin Propilenglicol",
    description: "Minoxidil en espuma Kirkland al 5% en CDMX: foam sin propilenglicol y de secado rápido. De 1 a 6 meses; recoge en Plaza Guelatao o pide envío a México.",
    intro: "La espuma de minoxidil (foam) al 5% de Kirkland: se aplica con los dedos, seca rápido y no contiene el propilenglicol de las fórmulas líquidas, la causa más común de irritación con el líquido.",
    extra: `<h2>¿Para quién es la espuma?</h2>
<p>Sobre todo para quienes el líquido les irritó la piel: la espuma Kirkland no lleva propilenglicol. No funciona más rápido —la concentración es la misma, 5%— y cuesta más por mes que el líquido; su ventaja es la tolerancia y la aplicación sin escurrimientos. La presentación directa es la <a href="/producto/minoxidil-kirkland-5-foam-espuma-tratamiento-100-importado/">lata de espuma Kirkland de un mes</a>, y también está en paquetes de 6 meses dentro de la categoría <a href="/categoria-producto/minoxidil/minoxidil-kirkland/">Minoxidil Kirkland</a>. Compara ambas en la guía <a href="/guias/minoxidil-liquido-vs-espuma/">minoxidil líquido vs espuma</a>.</p>`
  },
  "barba-y-bigote": {
    title: "Minoxidil y Productos para Barba y Bigote en CDMX",
    description: "Productos para barba y bigote en CDMX: minoxidil, bálsamos, aceites, ceras y jabones de bergamota. Catálogo en Plaza Guelatao y envíos a todo México.",
    intro: "Todo lo del cuidado de la barba y el bigote en un solo catálogo: minoxidil en líquido, espuma y bálsamo, más aceites, ceras, jabones y accesorios para el arreglo diario.",
    extra: `<h2>Barba y bigote: información antes que promesas</h2>
<p>El minoxidil se etiqueta para el cuero cabelludo; su uso en barba es un uso fuera de indicación y en esta tienda lo explicamos así, sin prometer crecimiento ni plazos. Lo que sí hacemos es mostrarte cada presentación con su etiqueta completa para que decidas informado. Lee la guía de <a href="/guias/minoxidil-para-barba/">minoxidil para barba</a> antes de comprar.</p>`
  },
  "crecimiento-de-barba": {
    title: "Minoxidil para Barba en CDMX | Kirkland, Bálsamos y Dermaroller",
    description: "Minoxidil para barba en CDMX: Kirkland líquido y en espuma, bálsamos Maximus en crema y dermaroller. Lee la guía de uso fuera de indicación antes de comprar.",
    intro: "Las presentaciones que la gente busca al escribir «minoxidil barba»: minoxidil Kirkland líquido y en espuma, bálsamos de minoxidil en crema y accesorios como el dermaroller.",
    extra: `<h2>Lo que conviene saber antes de comprar</h2>
<p>Las etiquetas del minoxidil se refieren al cuero cabelludo; la barba es un uso fuera de indicación. No prometemos que se llene una zona ni damos plazos: te mostramos el producto real, su concentración y su etiqueta para que decidas con información. La guía de <a href="/guias/minoxidil-para-barba/">minoxidil para barba</a> explica los límites y riesgos con claridad, y si prefieres el formato en crema, revisa los <a href="/categoria-producto/barba-y-bigote/balsamos/">bálsamos de minoxidil</a>.</p>`
  },
  "cabello": {
    title: "Minoxidil para Cabello en CDMX | Kirkland y Cuidado Capilar",
    description: "Minoxidil para cabello en CDMX: líquido y espuma Kirkland al 5%, shampoos y cuidado capilar. Tienda en Plaza Guelatao; envíos a todo México.",
    intro: "Productos para el cabello del catálogo: minoxidil líquido y en espuma —la indicación original de su etiqueta— y shampoos de apoyo para la rutina.",
    extra: `<h2>Minoxidil para cabello, con la etiqueta por delante</h2>
<p>El minoxidil tópico al 5% está etiquetado para ciertos casos de pérdida de cabello en el cuero cabelludo. Antes de comprar, vale más saber si tu caso es de esos: la guía <a href="/guias/caida-cabello-cuando-dermatologo/">cuándo ir primero con dermatología</a> ayuda a distinguir una compra razonable de un problema que necesita diagnóstico.</p>`
  },
  "kirkland": {
    title: "Kirkland Signature en CDMX | Minoxidil Líquido y Espuma",
    description: "Marca Kirkland Signature en CDMX: minoxidil líquido y en espuma importado de EE. UU. Presentaciones de 1 a 12 meses en Plaza Guelatao.",
    intro: "Kirkland Signature es la marca propia de Costco. En esta tienda la trabajamos en minoxidil líquido al 5% (de 1 a 12 frascos) y en espuma, con empaque cerrado y caducidad visible."
  },
  "balsamos": {
    title: "Bálsamo de Minoxidil para Barba en CDMX | Maximus",
    description: "Bálsamo de minoxidil para barba y bigote en CDMX: formato en crema al 5% y al 12%, sin gotero. Recoge en Plaza Guelatao o pide envío.",
    intro: "Los bálsamos en crema del catálogo: minoxidil al 5% y al 12% en tarro, para aplicar con los dedos sobre la barba y el bigote, además de bálsamos de cuidado como el de bergamota.",
    extra: `<h2>Bálsamo o gotero: la diferencia práctica</h2>
<p>El bálsamo se aplica como una crema, sin medir mililitros ni escurrimientos; el líquido Kirkland se dosifica con gotero y su etiqueta está pensada para el cuero cabelludo. Revisa la concentración y los ingredientes de cada tarro antes de elegir, y no asumas que un porcentaje mayor es automáticamente mejor para tu piel.</p>`
  },
  "kits": {
    title: "Kits de Minoxidil y Barba en CDMX | Paquetes del Catálogo",
    description: "Kits en CDMX: paquetes de minoxidil con bálsamo, jabones y biotina a mejor precio por pieza. Recoge en Plaza Guelatao o pide envío.",
    intro: "Paquetes que combinan varias piezas del catálogo —minoxidil con bálsamo, jabones o biotina— para quien prefiere comprar la rutina completa de una vez."
  },
  "mujer": {
    title: "Productos para Mujer en CDMX | Cabello, Pestañas y Cejas",
    description: "Productos para mujer en CDMX: cuidado de cabello, pestañas y cejas del catálogo. Lee la etiqueta de cada presentación antes de comprar.",
    intro: "La selección para mujer del catálogo. En minoxidil, la presentación y la etiqueta importan: existen productos dirigidos a hombres que no deben trasladarse sin más."
  },
  "promociones": {
    title: "Promociones en CDMX | Presentaciones con Mejor Precio",
    description: "Promociones del catálogo en CDMX: presentaciones con mejor precio por pieza. Confirma vigencia y existencia por WhatsApp antes de pagar.",
    intro: "Presentaciones con precio especial o mejor costo por pieza. La vigencia se confirma por WhatsApp antes de pagar: no publicamos promociones sin existencia."
  },
  "aceite": {
    title: "Aceite para Barba en CDMX | Bergamota y Cuidado Diario",
    description: "Aceite para barba en CDMX: suaviza el vello, reduce la resequedad y da brillo natural. Aceite de bergamota Maximus y aceite básico de 30 ml.",
    intro: "Los aceites para barba del catálogo: gotas que suavizan el vello y cuidan la piel debajo. Son cosméticos de cuidado diario, sin minoxidil.",
    extra: `<h2>Para qué sirve un aceite de barba (y para qué no)</h2>
<p>Sirve para la barba que ya tienes: la deja más suave, más fácil de peinar y con mejor aspecto, y ayuda a que la piel debajo no se reseque. No hace crecer vello nuevo y no sustituye ningún tratamiento. En el catálogo hay dos perfiles: el <a href="/producto/aceite-tonico-bergamota-para-barbba-y-bigote-citrix-30-ml-maximus/">aceite de bergamota Maximus</a>, con el aroma cítrico de la casa, y el <a href="/producto/aceite-para-la-barba-30-ml/">aceite básico de 30 ml</a>. La dosis correcta son gotas, no chorros: con demasiado aceite cualquier barba se ve grasosa.</p>`
  },
  "ceras-para-barba-y-bigote": {
    title: "Cera para Bigote y Barba en CDMX | Maximus y Quioco",
    h1: "Cera para Bigote y Barba",
    description: "Cera para bigote y barba en CDMX: define, peina y mantiene la forma todo el día sin resecar. Cera Maximus de bergamota y cera Quioco en Plaza Guelatao.",
    intro: "La cera para bigote es el paso final de la rutina: define el bigote, da forma a la barba y mantiene el peinado todo el día sin recurrir a geles de cabello, que resecan y dejan residuos.",
    extra: `<h2>Cera, bálsamo o gel: no son lo mismo</h2>
<p>La cera da forma y fijación; el bálsamo acondiciona; el gel de cabello reseca y deja residuos, por eso no lo recomendamos para la barba. Aquí hay dos ceras: la <a href="/producto/cera-con-bergamota-marca-propia/">Maximus con bergamota, jojoba y karité</a> y la <a href="/producto/cera-para-barba-y-bigote-quioco/">cera Quioco</a>. En tienda puedes ver la consistencia y el aroma de ambas antes de elegir: con las ceras, esa prueba vale más que cualquier descripción.</p>`
  },
  "jabones": {
    title: "Jabón para Barba en CDMX | Bergamota, Menta y Avena",
    description: "Jabón para barba en CDMX: barras de 100 g de bergamota, menta y abeja y avena para lavar barba y bigote. Sueltos o en kits de 2 a 5 piezas.",
    intro: "Los jabones en barra de 100 g para lavar la barba: bergamota para el diario, menta y abeja para frescura y suavidad, avena para exfoliar suave.",
    extra: `<h2>La limpieza es el paso que sostiene la rutina</h2>
<p>Sobre una barba sucia se acumulan grasa, sudor y residuos de cera y aceite; cualquier producto que apliques encima trabaja sobre eso. Por eso el jabón, aunque sea el producto más simple del catálogo, es el que más se repone. Cada barra cuesta $100 suelta y baja a $90 u $80 por pieza en los <a href="/categoria-producto/kit-jabones/">kits de jabones</a>. Ningún jabón hace crecer vello: su trabajo es dejar la barba limpia y manejable, y en eso sí se nota la diferencia entre un jabón pensado para barba y el de manos.</p>`
  },
  "peines": {
    title: "Peine para Barba y Delineador en CDMX | Beardbro y Accesorios",
    h1: "Peine para Barba y Delineador",
    description: "Peine para barba en CDMX: plantilla delineadora Beardbro para marcar el contorno al afeitar, peines y accesorios de arreglo. Plaza Guelatao y envíos.",
    intro: "El peine para barba y la plantilla delineadora: accesorios para peinar y desenredar el vello, y para marcar el contorno de mejillas y cuello con precisión al afeitar.",
    extra: `<h2>El contorno marca la diferencia</h2>
<p>Entre una barba cuidada y una descuidada, la diferencia visible suele ser el borde: mejillas y cuello delineados parejo. La plantilla <a href="/producto/beardpro-peine-y-delineador-de-barba/">Beardbro</a> sirve de guía para afeitar ese contorno simétrico sin medir a ojo. Es un accesorio reutilizable, sin consumibles: se compra una vez y acompaña cualquier rutina.</p>`
  },
  "anticaida-y-recuperar-cabello": {
    title: "Productos para Caída de Cabello en CDMX | Rutina y Apoyo",
    description: "Productos relacionados con la caída de cabello en CDMX: minoxidil Kirkland al 5%, shampoos y biotina. Primero el diagnóstico; luego la compra.",
    intro: "Lo del catálogo relacionado con la caída del cabello: el minoxidil tópico —la presentación con indicación en su etiqueta—, shampoos de apoyo y biotina.",
    extra: `<h2>El orden correcto: diagnóstico antes que anaquel</h2>
<p>«Anticaída» agrupa productos muy distintos: el minoxidil al 5% está etiquetado para ciertos casos de pérdida hereditaria en el cuero cabelludo; un shampoo es higiene; la biotina solo tiene sentido si hay deficiencia. Comprar los tres sin saber la causa es gastar a ciegas. La guía <a href="/guias/caida-cabello-cuando-dermatologo/">cuándo ir primero con dermatología</a> explica qué señales cambian el orden. Para el minoxidil en sí, la categoría principal es <a href="/categoria-producto/cabello/">minoxidil para cabello</a>.</p>`
  },
  "pomade": {
    title: "Pomada para Cabello en CDMX | Suavecito Original y Firme",
    description: "Pomada para cabello en CDMX: Suavecito Original de fijación media, Firme Hold para peinados estructurados y acabado Matte sin brillo. Tarros de 4 oz.",
    intro: "Pomadas de peinado para cabello: fijación media, fijación fuerte y acabado mate, en tarros de 113 g de base agua que se retiran con el lavado.",
    extra: `<h2>Cuál pomada según el peinado</h2>
<p>La <a href="/producto/suavecito-pomade-original-4oz/">Suavecito Original</a> es la de diario: fijación media con brillo. La <a href="/producto/suavecito-pomade-firme-hold-4oz/">Firme Hold</a> es para cabello grueso o peinados que no deben moverse. La <a href="/producto/pomada-matte-113g/">Matte</a> fija sin brillo, para un acabado natural. Las tres son para cabello, no para barba: la barba se peina con <a href="/categoria-producto/barba-y-bigote/ceras-para-barba-y-bigote/">cera</a>, que tiene otra consistencia y otro fin.</p>`
  },
  "shampoo": {
    title: "Shampoo en CDMX | Cabello, Barba y Fórmulas Maximus",
    description: "Shampoo en CDMX: de bergamota, biotina, coco anticaspa y con minoxidil de Maximus, más shampoo para barba y bigote de 125 ml. Compara fórmulas.",
    intro: "Todos los shampoos del catálogo: los Maximus de 500 ml para cabello y el shampoo específico para barba y bigote en presentación de 125 ml.",
    extra: `<h2>Elige por tu caso, no por el ingrediente de moda</h2>
<p>Cada shampoo de esta lista responde a algo distinto: el de coco es para la rutina de caspa, el de biotina para cabello que se siente fino, el de bergamota es el de limpieza frecuente con el aroma de la casa y el de minoxidil lleva ese activo en su fórmula —sin sustituir al minoxidil tópico que se deja aplicado. La línea completa está en <a href="/categoria-producto/marcas/maximus/shampoos-maximus/">shampoos Maximus</a>; en tienda puedes comparar etiquetas lado a lado.</p>`
  },
  "kit-jabones": {
    title: "Kit de Jabones para Barba en CDMX | 2, 3, 4 y 5 Piezas",
    description: "Kit de jabones para barba en CDMX: paquetes de 2 a 5 barras Maximus de 100 g a tu elección, con mejor precio por pieza que el jabón suelto.",
    intro: "Los paquetes de jabones Maximus: tú eliges la combinación de bergamota, menta y abeja y avena, y el precio por jabón baja con la cantidad.",
    extra: `<h2>Cómo se arma un kit</h2>
<p>Cada jabón suelto cuesta $100. En kit de 2, 3 o 4 quedan en $90 por pieza; en el de 5, en unos $80. La combinación típica para conocer la línea es uno de cada tipo en el <a href="/producto/kit-de-3-jabones-crecimiento-para-barba-arma-tu-kit-de-jabones/">kit de 3</a>; quien ya tiene su favorito suele repetirlo en el <a href="/producto/kit-de-5-jabones-crecimiento-para-barba-arma-tu-kit-de-jabones/">kit de 5</a>. Los kits se arman en tienda al momento de tu pedido: confirma la combinación por WhatsApp y verificamos existencia de cada aroma.</p>`
  },
  "marcas": {
    title: "Marcas en CDMX | Kirkland, Maximus, Quioco y Suavecito",
    description: "Las marcas del catálogo en CDMX: Kirkland Signature, Maximus y Maximus Beard, Quioco y Suavecito. Qué hace cada una y dónde verla en tienda.",
    intro: "El catálogo trabaja cuatro marcas, cada una con su papel: Kirkland en minoxidil, Maximus en la línea de la casa, Quioco en cuidado de barba mexicano y Suavecito en pomadas.",
    extra: `<h2>Qué marca para qué cosa</h2>
<p><a href="/categoria-producto/marcas/kirkland/">Kirkland Signature</a> es la marca de Costco y aquí significa minoxidil líquido y en espuma importado. <a href="/categoria-producto/marcas/maximus/">Maximus</a> y <a href="/categoria-producto/marcas/maximus-beard/">Maximus Beard</a> son la línea propia: bálsamos, jabones, ceras, aceites y shampoos, casi todo con bergamota. <a href="/categoria-producto/marcas/quioco/">Quioco</a> es cuidado de barba mexicano y <a href="/categoria-producto/marcas/suavecito/">Suavecito</a> es la referencia en pomadas para cabello. Comprar por marca ayuda cuando ya conoces una fórmula; si empiezas, conviene más partir por la categoría del producto que buscas.</p>`
  },
  "maximus": {
    title: "Productos Maximus en CDMX | La Línea de la Casa",
    description: "Productos Maximus en CDMX: bálsamos de minoxidil, shampoos, loción al 10% y cuidado de barba de la marca propia, en Plaza Guelatao.",
    intro: "Maximus es la marca propia de esta tienda: bálsamos en crema con minoxidil, la loción al 10% y la línea de cuidado con bergamota.",
    extra: `<h2>La línea propia, explicada sin rodeos</h2>
<p>De Maximus, lo distintivo frente a Kirkland es el formato: donde Kirkland es líquido con gotero o espuma al 5%, Maximus trabaja bálsamos en crema al <a href="/producto/balsamo-para-el-crecimiento-de-barba-al-5-3-oz-maximus/">5%</a> y al <a href="/producto/balsamo-para-el-crecimiento-de-barba-al-12-4-oz-maximus/">12%</a>, una loción al 10% con bergamota y los jabones, ceras y shampoos de cuidado. Las concentraciones altas no son «mejores» por defecto: también irritan más, y la etiqueta de cada tarro es lo que manda. En tienda puedes revisar cada presentación en persona antes de decidir entre marca importada y marca propia.</p>`
  },
  "maximus-beard": {
    title: "Maximus Beard en CDMX | Bergamota para Barba y Bigote",
    description: "Línea Maximus Beard en CDMX: bálsamo, aceite, cera y shampoo de bergamota para barba y bigote. El aroma cítrico de la casa en toda la rutina.",
    intro: "Maximus Beard es la línea de cuidado de barba de la casa, construida alrededor de la bergamota: bálsamo, aceite tónico, cera y shampoo con el mismo perfil cítrico.",
    extra: `<h2>Una rutina con un solo aroma</h2>
<p>La idea de la línea es que lavado, cuidado y peinado compartan el mismo aroma: el <a href="/producto/jabon-maximus-bergamota-crecimiento-100-gr/">jabón de bergamota</a> para lavar, el <a href="/producto/aceite-tonico-bergamota-para-barbba-y-bigote-citrix-30-ml-maximus/">aceite tónico Citrix</a> para suavizar, el <a href="/producto/balsamo-bergamota-maximus-beard-45-gr/">bálsamo de bergamota</a> para dar forma ligera y la cera cuando se necesita más fijación. Todo es cuidado cosmético de la barba que ya tienes; los productos Maximus con minoxidil están en la categoría de <a href="/categoria-producto/barba-y-bigote/balsamos/">bálsamos</a>.</p>`
  },
  "quioco": {
    title: "Quioco en CDMX | Cera, Bálsamo y Black Gel para Barba",
    description: "Quioco en CDMX: marca mexicana de cuidado de barba con cera, bálsamo estimulante y Black Gel de 120 g. En Plaza Guelatao, Local 76.",
    intro: "Quioco es una marca mexicana de productos para barba. En el catálogo están su cera, su bálsamo estimulante y el Black Gel.",
    extra: `<h2>La opción mexicana de cuidado de barba</h2>
<p>De Quioco vendemos tres productos con funciones claras: la <a href="/producto/cera-para-barba-y-bigote-quioco/">cera</a> para peinar y mantener la forma, el <a href="/producto/balsamo-estimulante-quioco-60-grs/">bálsamo estimulante</a> en crema para acondicionar y el <a href="/producto/black-gel-quioco-120-gr/">Black Gel</a>, el gel oscuro que oscurece visualmente el vello mientras está puesto y se va con el lavado. Son productos de arreglo y cuidado, sin minoxidil: en tienda puedes revisar la etiqueta y la consistencia de cada uno.</p>`
  },
  "suavecito": {
    title: "Suavecito en CDMX | Pomade Original, Firme y Suavecita",
    description: "Suavecito en CDMX: pomadas Original y Firme Hold, acabado Matte y la línea femenina Suavecita. Tarros de 4 oz, base agua, en Plaza Guelatao.",
    intro: "Suavecito es la marca californiana de pomadas base agua. Aquí están sus tarros de 4 oz: Original, Firme Hold, Matte y Suavecita, su línea para mujer.",
    extra: `<h2>Fijación media, fuerte o mate: la diferencia real</h2>
<p>La <a href="/producto/suavecito-pomade-original-4oz/">Original</a> (fijación media, con brillo) es la de uso diario; la <a href="/producto/suavecito-pomade-firme-hold-4oz/">Firme Hold</a> sostiene peinados estructurados y cabello grueso; la <a href="/producto/pomada-matte-113g/">Matte</a> fija sin brillo; y <a href="/producto/pomada-suavecita-113g/">Suavecita</a> es la versión de la línea femenina. Todas se retiran con el lavado normal, a diferencia de las pomadas de cera de antes. Son productos para cabello: la barba se arregla con cera, no con pomada.</p>`
  },
  "rimel-crecimiento-de-pestanas-y-cejas": {
    title: "Rímel para Pestañas y Cejas en CDMX | Minoxidil 5%",
    description: "Rímel con minoxidil 5% y biotina para pestañas y cejas en CDMX: pieza individual y paquetes de 2 y 3. Lee la etiqueta: se aplica junto a los ojos.",
    intro: "Los rímeles con minoxidil al 5% y biotina, con aplicador tipo cepillo para pestañas y cejas: pieza individual y paquetes de dos y tres.",
    extra: `<h2>Un producto que exige leer la etiqueta completa</h2>
<p>Este formato se aplica junto a los ojos, y eso cambia el nivel de cuidado: el minoxidil se etiqueta para el cuero cabelludo, así que su uso en pestañas y cejas es otra decisión, que debe tomarse leyendo la etiqueta del producto y, si hay ojos sensibles o tratamientos oculares, con un profesional de salud. No compartas el aplicador y suspende ante irritación. Las tres presentaciones son el mismo producto en distinta cantidad: la <a href="/producto/crecimiento-de-pestanas-minoxidil-5-y-biotina/">pieza individual</a> para probar el formato y los paquetes de 2 y 3 con mejor precio por unidad. El contexto de uso está en la guía de <a href="/guias/minoxidil-mujeres/">minoxidil en mujeres</a>.</p>`
  },
  "shampoos-maximus": {
    title: "Shampoos Maximus en CDMX | Bergamota, Biotina, Coco y Minoxidil",
    description: "Shampoos Maximus de 500 ml en CDMX: bergamota, biotina, coco anticaspa y shampoo con minoxidil. Cuál conviene según tu tipo de cabello.",
    intro: "Los cuatro shampoos Maximus de 500 ml: bergamota, biotina, coco anticaspa y el shampoo con minoxidil. Misma botella, fórmulas y usos distintos.",
    extra: `<h2>Cuatro shampoos, cuatro trabajos distintos</h2>
<p>El de <a href="/producto/shampoo-bergamota-crecimiento-acelerado-maximus/">bergamota</a> es el de limpieza frecuente con el aroma de la casa. El de <a href="/producto/shampoo-biotina-engrosar-y-fortalecimiento-maximus/">biotina</a> está dirigido al cabello que se siente fino o quebradizo. El de <a href="/producto/shampoo-artesanal-de-coco-anticaspa-maximus/">coco</a> es para la rutina de control de caspa. Y el <a href="/producto/shampoo-minoxidil-control-caida-y-regeneracion-de-cabello-maximus/">shampoo con minoxidil</a> lleva ese activo en su fórmula, sin sustituir al minoxidil tópico de aplicación directa. En tienda comparamos etiquetas contigo para que elijas por tu caso, no por el nombre más llamativo.</p>`
  }
};

function categoryPage(category, data) {
  const products = productsForCategory(category, data);
  const content = categoryContent[category.slug] || {};

  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">CATEGORÍA</span>
        <h1>${escapeHtml(content.h1 || category.name)}</h1>
        <p>${content.intro ? escapeHtml(content.intro) : `Explora nuestras opciones disponibles de ${escapeHtml(category.name.toLowerCase())} para recoger bajo cita en CDMX o consultar envío a tu código postal.`}</p>
      </div>
    </section>
    <section class="section shop-section">
      <div class="container shop-layout">
        <aside class="shop-sidebar">
          <div class="sidebar-box">
            <h3>Categorías</h3>
            <div class="cat-pill-list">
              <a class="cat-pill" href="/shop/">Todos los productos</a>
              ${categoryLinks(data, category.slug)}
            </div>
          </div>
        </aside>
        <div class="shop-main">
          <div class="product-grid">
            ${products.map((product) => productCard(product, data)).join("")}
          </div>
        </div>
      </div>
    </section>${content.extra ? `
    <section class="section">
      <div class="container article-body-wrap">
        <div class="article-prose">
          ${content.extra}
        </div>
      </div>
    </section>` : ""}`;

  return layout(data, {
    title: content.title || `${category.name} | Minoxidil en CDMX`,
    path: category.path,
    description: content.description || `Productos de ${category.name} en CDMX: presentaciones, precios y disponibilidad. Recoge en Plaza Guelatao (Iztapalapa) o pide envío a todo México.`,
    robots: products.length < 2 ? "noindex, follow" : "index, follow, max-image-preview:large",
    schema: [
      itemListSchema(`Productos de ${category.name}`, category.path, products),
      breadcrumbSchema([
        { name: "Inicio", path: "/" },
        { name: "Tienda", path: "/shop/" },
        { name: category.name, path: category.path }
      ])
    ],
    body
  });
}

function productPage(product, data) {
  const image = productImage(product, data);
  const isKirkland = /kirkland/i.test(product.name);
  const related = data.products
    .filter((p) => p.id !== product.id && p.categories.some((c) => product.categories.some((own) => own.slug === c.slug)))
    .slice(0, 4);

  const cleanDescription = cleanHtml(product.description || product.excerpt || "");

  const body = `
    <section class="section product-detail-section">
      <div class="container product-detail-grid">
        <div class="product-gallery">
          <div class="main-image-wrap">
            <img src="${image}" alt="${escapeHtml(product.name)}" class="product-main-img">
          </div>
        </div>
        <div class="product-summary-col">
          <div class="breadcrumb-trail">
            <a href="/">Inicio</a> / <a href="/shop/">Tienda</a> / <span>${escapeHtml(product.categories[0]?.name || "Producto")}</span>
          </div>
          <span class="badge ${isKirkland ? "badge-kirkland" : "badge-neutral"}">${isKirkland ? "Kirkland Signature" : "Catálogo"}</span>
          <h1 class="detail-title">${escapeHtml(product.name)}</h1>
          <div class="detail-price-box">
            <span class="detail-price">${escapeHtml(product.price || product.priceHtml || "Consultar precio")}</span>
            <span class="stock-status">Confirma precio vigente y disponibilidad antes de pagar</span>
          </div>
          <div class="detail-highlights">
            <p>${escapeHtml(product.excerpt || "")}</p>
          </div>
          <div class="detail-ctas">
            <a class="btn btn-primary btn-large btn-full" href="${whatsappLink(data, product.name)}">
              💬 Pedir por WhatsApp: 55 6938 0408
            </a>
            <div class="secure-buy-info">
              <span>Consulta etiqueta, lote y caducidad</span>
              <span>📍 Recoge en Plaza Guelatao Local 76</span>
              <span>Envíos: consulta cobertura y costo</span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section product-desc-section">
      <div class="container article-body-wrap">
        <h2>Detalles e Información del Producto</h2>
        <div class="article-prose">
          ${cleanDescription}
        </div>

        <div class="local-cdmx-callout">
          <div class="cdmx-badge">📍 Tienda Física en CDMX</div>
          <h3>¿Cómo comprar este producto en Ciudad de México?</h3>
          <p>
            Puedes pasar directamente a nuestra sucursal ubicada en <strong>Plaza Guelatao Local 76 (Pasillo 5, Iztapalapa, Metro Guelatao Línea A)</strong> en horario de martes a sábado, de 12:30 a 4:30 pm, confirmando tu visita por WhatsApp, o acordar entrega personal en puntos de CDMX.
          </p>
          <a class="btn btn-primary" href="${whatsappLink(data, product.name)}">
            Confirmar existencia y entrega por WhatsApp
          </a>
        </div>
      </div>
    </section>

    ${related.length ? `
      <section class="section section-related">
        <div class="container">
          <div class="section-header">
            <h2>Productos Relacionados</h2>
          </div>
          <div class="product-grid">
            ${related.map((p) => productCard(p, data)).join("")}
          </div>
        </div>
      </section>
    ` : ""}
  `;

  return layout(data, {
    title: product.name,
    seoTitle: `${product.name.replace(/\s*\|.*$/, "")} | Minoxidil en CDMX`,
    path: product.path,
    description: stripTags(product.excerpt || product.description).slice(0, 160),
    image,
    type: "product",
    robots: "index, follow, max-image-preview:large",
    schema: [
      productSchema(product, data),
      breadcrumbSchema([
        { name: "Inicio", path: "/" },
        { name: "Tienda", path: "/shop/" },
        { name: product.name, path: product.path }
      ])
    ],
    body
  });
}

const guideJourneys = [
  {
    title: "Quiero empezar bien",
    description: "Entiende qué hace el minoxidil, cómo se aplica y qué señales no debes ignorar.",
    topics: ["fundamentos", "para-que-sirve", "aplicacion", "seguridad"]
  },
  {
    title: "Quiero elegir una opción",
    description: "Compara presentaciones y revisa consideraciones específicas para barba o mujeres.",
    topics: ["barba", "mujeres", "comparativa"]
  },
  {
    title: "Quiero evaluar mi caso",
    description: "Aprende a medir cambios y reconoce cuándo conviene consultar dermatología.",
    topics: ["resultados", "funciona", "suspender", "diagnostico"]
  },
  {
    title: "Quiero comprar en CDMX",
    description: "Revisa autenticidad, precio, entrega y los datos de nuestra tienda física.",
    topics: ["compra", "autenticidad"]
  }
];
const guidedReadingOrder = guideJourneys
  .flatMap((journey) => journey.topics)
  .map((topic) => editorialGuides.find((guide) => guide.topic === topic))
  .filter(Boolean);

function guideCard(guide, data) {
  return `
    <article class="guide-card-full">
      <a class="guide-card-img" href="${guide.path}">
        <img src="${guide.image}" alt="${escapeHtml(guide.title)}" loading="lazy">
        <span class="guide-card-topic">${escapeHtml(guide.topic)}</span>
      </a>
      <div class="guide-card-body">
        <span class="guide-read-time">5 min de lectura · Guía revisada</span>
        <h3 class="guide-card-title">
          <a href="${guide.path}">${escapeHtml(guide.title)}</a>
        </h3>
        <p class="guide-card-desc">${escapeHtml(guide.description)}</p>
        <div class="guide-card-footer">
          <a class="btn btn-outline btn-sm" href="${guide.path}">Leer guía completa →</a>
          <a class="guide-wa-link" href="${whatsappLink(data, guide.title)}">Preguntar por WhatsApp</a>
        </div>
      </div>
    </article>`;
}

function blogPage(data) {
  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">CENTRO EDITORIAL Y ASESORÍA</span>
        <h1>Guías de Minoxidil, Barba y Cuidado Capilar</h1>
        <p>Aprende a usar Minoxidil con bases reales, expectativas honestas y protocolos seguros para barba y cabello en Ciudad de México.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-header text-center guides-hub-intro">
          <h2>Elige el recorrido que responde tu duda</h2>
          <p>No necesitas leer todo en orden. Empieza por el tema que se parece a tu situación y continúa con las guías relacionadas.</p>
        </div>

        <nav class="guide-journey-nav" aria-label="Recorridos de lectura">
          ${guideJourneys.map((journey, index) => `
            <a href="#recorrido-${index + 1}">
              <strong>${escapeHtml(journey.title)}</strong>
              <span>${escapeHtml(journey.description)}</span>
            </a>
          `).join("")}
        </nav>

        <div class="guide-groups">
          ${guideJourneys.map((journey, index) => {
            const guides = editorialGuides.filter((guide) => journey.topics.includes(guide.topic));
            return `
              <section class="guide-group" id="recorrido-${index + 1}">
                <div class="guide-group-heading">
                  <h2>${escapeHtml(journey.title)}</h2>
                  <p>${escapeHtml(journey.description)}</p>
                </div>
                <div class="guides-main-grid">
                  ${guides.map((guide) => guideCard(guide, data)).join("")}
                </div>
              </section>`;
          }).join("")}
        </div>
      </div>
    </section>

    <section class="section section-help-banner">
      <div class="container">
        <div class="final-cta-box">
          <h2>¿Tienes una duda específica sobre tu caso?</h2>
          <p>Escríbenos por WhatsApp con tu duda sobre presentaciones, etiquetas o compra en CDMX. Te orientamos sobre el catálogo sin compromiso; las decisiones de uso y dosis corresponden a tu profesional de salud.</p>
          <a class="btn btn-primary btn-large" href="${whatsappLink(data, "Hola, tengo dudas sobre mi caso para usar Minoxidil")}">
            Consultar por WhatsApp
          </a>
        </div>
      </div>
    </section>
  `;

  return layout(data, {
    title: "Guías y Consejos de Minoxidil en CDMX | Barba y Cabello",
    path: "/blog/",
    description: "Guías y consejos prácticos sobre minoxidil en CDMX: aplicación en barba y cabello, cómo revisar un producto antes de comprar, shedding y tiempos reales.",
    robots: "index, follow, max-image-preview:large",
    schema: [
      itemListSchema("Guías de Minoxidil en CDMX", "/blog/", guidedReadingOrder),
      breadcrumbSchema([{ name: "Inicio", path: "/" }, { name: "Blog", path: "/blog/" }])
    ],
    body
  });
}

function articlePage(post, data) {
  const isBeard = /barba|bigote|candado|mejillas/i.test(`${post.slug} ${post.title}`);
  const tagText = isBeard ? "Crecimiento de Barba" : "Cuidado Capilar";

  const relatedProducts = data.products
    .filter((p) => isBeard ? /barba|kirkland/i.test(p.name) : /cabello|shampoo|biotina/i.test(p.name))
    .slice(0, 3);

  const body = `
    <article class="article-page-wrap">
      <header class="article-header">
        <div class="container article-header-inner">
          <div class="breadcrumb-trail">
            <a href="/">Inicio</a> / <a href="/blog/">Blog</a> / <span>${escapeHtml(post.title)}</span>
          </div>
          <span class="article-cat-badge">${tagText}</span>
          <h1 class="article-title">${escapeHtml(post.title)}</h1>
          <div class="article-meta-row">
            <span>📅 Publicado: ${formatDate(post.date)}</span>
            <span>⏱️ Lectura: 4 minutos</span>
            <span>📍 Asesoría en CDMX</span>
          </div>
        </div>
      </header>

      <div class="container article-layout">
        <div class="article-main-content">
          <div class="article-prose">
            ${cleanHtml(post.content)}
          </div>

          <div class="article-share-wa">
            <strong>¿Tienes dudas sobre tu caso de barba o cabello?</strong>
            <p>Escríbenos directamente y te asesoramos sobre el producto adecuado y las opciones de entrega hoy en CDMX.</p>
            <a class="btn btn-primary btn-large" href="${whatsappLink(data, `Hola, leí el artículo sobre "${post.title}" y quiero orientación para comprar en CDMX`)}">
              💬 Enviar Consulta por WhatsApp
            </a>
          </div>
        </div>

        <aside class="article-sidebar">
          <div class="sidebar-box sticky-sidebar">
            <h3>Comprar Minoxidil en CDMX</h3>
            <p>Producto 100% Kirkland Original con entrega en sucursal o envío a domicilio.</p>

            <div class="sidebar-products-list">
              ${relatedProducts.map((prod) => `
                <a class="sidebar-prod-item" href="${prod.path}">
                  <img src="${productImage(prod, data)}" alt="${escapeHtml(prod.name)}" loading="lazy">
                  <div>
                    <strong>${escapeHtml(prod.name.replace(/\s*\|.*$/, ""))}</strong>
                    <span class="sidebar-prod-price">${escapeHtml(prod.price || "Ver precio")}</span>
                  </div>
                </a>
              `).join("")}
            </div>

            <a class="btn btn-gold btn-full" href="${whatsappLink(data, `Hola, vi el artículo sobre "${post.title}" y quiero comprar en CDMX`)}">
              Pedir por WhatsApp
            </a>

            <div class="sidebar-loc-reminder">
              <small>📍 <strong>Sucursal:</strong> Plaza Guelatao Local 76 (Metro Guelatao, CDMX).</small>
            </div>
          </div>
        </aside>
      </div>
    </article>
  `;

  return layout(data, {
    title: post.title,
    seoTitle: `${post.title} | Minoxidil en CDMX`,
    path: post.path,
    description: metaText(post.excerpt, 155),
    image: post.image,
    type: "article",
    robots: "index, follow, max-image-preview:large",
    schema: [
      articleSchema(post, data),
      breadcrumbSchema([
        { name: "Inicio", path: "/" },
        { name: "Blog", path: "/blog/" },
        { name: post.title, path: post.path }
      ])
    ],
    body
  });
}

function guidePage(guide, data) {
  const sources = editorialSources[guide.topic] || [];
  const currentIndex = guidedReadingOrder.findIndex((item) => item.path === guide.path);
  const previousGuide = currentIndex > 0 ? guidedReadingOrder[currentIndex - 1] : null;
  const nextGuide = currentIndex < guidedReadingOrder.length - 1 ? guidedReadingOrder[currentIndex + 1] : null;

  const body = `
    <article class="article-page-wrap guide-page-wrap">
      <header class="article-header">
        <div class="container article-header-inner">
          <div class="breadcrumb-trail">
            <a href="/">Inicio</a> / <a href="/blog/">Guías</a> / <span>${escapeHtml(guide.title)}</span>
          </div>
          <span class="article-cat-badge">Guía ${currentIndex + 1} de ${guidedReadingOrder.length}</span>
          <h1 class="article-title">${escapeHtml(guide.title)}</h1>
          <p class="guide-summary-lead">${escapeHtml(guide.summary)}</p>
        </div>
      </header>

      <div class="container article-layout">
        <div class="article-main-content">
          ${guide.image ? `
            <figure class="article-featured-image">
              <img src="${guide.image}" alt="${escapeHtml(guide.title)}" loading="lazy">
            </figure>
          ` : ""}

          ${guide.video ? `
            <div class="article-video-embed" style="max-width:340px;margin:0 auto 24px;aspect-ratio:9/16;">
              <iframe src="https://www.tiktok.com/embed/v2/${guide.video.id}" title="${escapeHtml(guide.video.title || guide.title)}" style="width:100%;height:100%;border:0;border-radius:12px;" allowfullscreen scrolling="no" allow="encrypted-media;" loading="lazy"></iframe>
            </div>
          ` : ""}

          <p class="editorial-meta">Información general de la tienda · Actualizada el ${formatDate(guide.dateModified)}. No es una consulta médica.</p>
          <nav class="guide-toc" aria-label="En esta guía"><strong>En esta guía</strong>${guide.sections.map(([title],i)=>`<a href="#seccion-${i+1}">${escapeHtml(title)}</a>`).join("")}</nav>
          <div class="article-prose">
            ${guide.sections.map(([title, text],index) => `
              <section id="seccion-${index+1}">
                <h2>${escapeHtml(title)}</h2>
                <p>${escapeHtml(text)}</p>
              </section>
            `).join("")}

            ${guide.faqs?.length ? `
              <div class="guide-faqs-wrap">
                <h2>Preguntas Frecuentes sobre este tema</h2>
                ${guide.faqs.map(([q, a]) => `
                  <details class="faq-item">
                    <summary>${escapeHtml(q)}</summary>
                    <p>${escapeHtml(a)}</p>
                  </details>
                `).join("")}
              </div>
            ` : ""}

            <div class="local-cdmx-callout">
              <div class="cdmx-badge">📍 Tienda Física en CDMX</div>
              <h3>Compra minoxidil Kirkland en Ciudad de México, revisando el empaque</h3>
              <p>Visita nuestra tienda en Plaza Guelatao Local 76 (Metro Guelatao) o pide tu envío: en tienda puedes revisar empaque, lote y caducidad antes de pagar, y por WhatsApp te mandamos fotos del producto real.</p>
              <a class="btn btn-primary" href="${whatsappLink(data, `Hola, leí la guía sobre "${guide.title}" y quiero informes en CDMX`)}">
                Consultar por WhatsApp
              </a>
            </div>

            ${sources.length ? `
              <div class="guide-sources-box">
                <h4>Fuentes Oficiales y Referencias Médicas</h4>
                <ul>
                  ${sources.map(([name, url]) => `
                    <li><a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(name)} ↗</a></li>
                  `).join("")}
                </ul>
              </div>
            ` : ""}
          </div>

          <nav class="guide-sequence-nav" aria-label="Continuar leyendo guías">
            ${previousGuide ? `
              <a class="guide-sequence-link guide-sequence-previous" href="${previousGuide.path}">
                <span>← Guía anterior</span>
                <strong>${escapeHtml(previousGuide.title)}</strong>
              </a>
            ` : `<span class="guide-sequence-spacer" aria-hidden="true"></span>`}
            <a class="guide-sequence-index" href="/blog/">Ver las ${guidedReadingOrder.length} guías</a>
            ${nextGuide ? `
              <a class="guide-sequence-link guide-sequence-next" href="${nextGuide.path}">
                <span>Siguiente guía →</span>
                <strong>${escapeHtml(nextGuide.title)}</strong>
              </a>
            ` : `
              <a class="guide-sequence-link guide-sequence-next" href="/blog/">
                <span>Terminaste el recorrido</span>
                <strong>Volver al índice de guías</strong>
              </a>
            `}
          </nav>
        </div>

        <aside class="article-sidebar">
          <div class="guide-sidebar-stack sticky-sidebar">
            <nav class="sidebar-box guide-index" aria-label="Índice de guías">
              <div class="guide-index-heading">
                <h3>Índice de guías</h3>
                <a href="/blog/">Ver índice</a>
              </div>
              <ol>
                ${guidedReadingOrder.map((item, index) => `
                  <li>
                    <a href="${item.path}"${item.path === guide.path ? ` aria-current="page"` : ""}>
                      <span>${index + 1}</span>
                      ${escapeHtml(item.title)}
                    </a>
                  </li>
                `).join("")}
              </ol>
            </nav>
            <div class="sidebar-box guide-buy-box">
              <h3>Comprar en CDMX</h3>
              <p>Consulta presentación, lote, precio y disponibilidad antes de visitar la sucursal.</p>
              <a class="btn btn-primary btn-full" href="${whatsappLink(data, `Hola, leí la guía de ${guide.title} y quiero comprar`)}">
                Consultar por WhatsApp
              </a>
              <div class="sidebar-loc-reminder">
                <small>Plaza Guelatao Local 76, CDMX.</small>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </article>
  `;

  return layout(data, {
    title: guide.title,
    path: guide.path,
    description: guide.description,
    image: guide.image,
    type: "article",
    robots: "index, follow, max-image-preview:large",
    schema: [
      articleSchema(guide, data),
      breadcrumbSchema([
        { name: "Inicio", path: "/" },
        { name: "Blog", path: "/blog/" },
        { name: guide.title, path: guide.path }
      ]),
      faqSchema(guide.faqs),
      guide.video ? {
        "@type": "VideoObject",
        name: guide.video.title || guide.title,
        description: guide.description,
        uploadDate: guide.video.uploadDate,
        embedUrl: `https://www.tiktok.com/embed/v2/${guide.video.id}`,
        contentUrl: `https://www.tiktok.com/@john_barbas/video/${guide.video.id}`,
        thumbnailUrl: guide.image ? `${SITE_URL}${guide.image}` : `${SITE_URL}/assets/images/og-minoxidil-todo-mexico.png`,
        publisher: { "@id": `${SITE_URL}/#localbusiness` },
        inLanguage: "es-MX"
      } : null
    ].filter(Boolean),
    body
  });
}

function locationsPage(data) {
  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">UBICACIONES Y PUNTOS DE ENTREGA</span>
        <h1>Sucursales y Entregas Personales en CDMX</h1>
        <p>Compra minoxidil Kirkland en tienda física, revisa el empaque antes de pagar, o agenda una entrega personal acordada en Ciudad de México.</p>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="location-box">
          <div class="location-details">
            <span class="section-tag">TIENDA PRINCIPAL</span>
            <h2>Plaza Guelatao Local 76</h2>
            <p>Nuestra sucursal física está establecida para que puedas revisar tus productos con total tranquilidad antes de pagar:</p>

            <div class="loc-item">
              <span class="loc-icon">📍</span>
              <div>
                <strong>Dirección Completa:</strong>
                <p>Plaza Guelatao, Local 76 (Pasillo 5).<br>Av. Ignacio Zaragoza, Colonia Juan Escutia, Alcaldía Iztapalapa, C.P. 09100, Ciudad de México.</p>
              </div>
            </div>

            <div class="loc-item">
              <span class="loc-icon">🚇</span>
              <div>
                <strong>Cómo llegar en transporte público:</strong>
                <p>La plaza se ubica a unos pasos de la estación del <strong>Metro Guelatao (Línea A)</strong>, con acceso directo sobre Calzada Ignacio Zaragoza.</p>
              </div>
            </div>

            <div class="loc-item">
              <span class="loc-icon">🕒</span>
              <div>
                <strong>Horario de Atención:</strong>
                <p>Martes a sábado, de 12:30 a 4:30 pm. Confirma tu visita por WhatsApp.</p>
              </div>
            </div>

            <div class="loc-item">
              <span class="loc-icon">📦</span>
              <div>
                <strong>Entregas Acordadas en Metro CDMX:</strong>
                <p>Para mayor comodidad, coordinamos entregas personales en estaciones del metro en CDMX y puntos de Ciudad Nezahualcóyotl.</p>
              </div>
            </div>

            <div class="loc-actions">
              <a class="btn btn-primary" href="${whatsappLink(data, "Hola, quiero informes para visitar la sucursal de Plaza Guelatao o agendar entrega en CDMX")}">
                💬 Coordinar Entrega por WhatsApp
              </a>
            </div>
          </div>

          <div class="location-map">
            <iframe
              title="Ubicación Plaza Guelatao Local 76 Minoxidil en CDMX"
              src="https://www.google.com/maps?q=Plaza%20Guelatao%20Local%2076%20Ciudad%20de%20Mexico&output=embed"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade">
            </iframe>
          </div>
        </div>
      </div>
    </section>
  `;

  return layout(data, {
    title: "Sucursales y Entregas Personales en CDMX | Minoxidil",
    path: "/sucursales-y-entregas/",
    description: "Sucursal en Plaza Guelatao Local 76 (Iztapalapa, Metro Guelatao) y puntos de entrega acordados en CDMX. Revisa empaque, lote y caducidad antes de pagar.",
    robots: "index, follow, max-image-preview:large",
    schema: breadcrumbSchema([
      { name: "Inicio", path: "/" },
      { name: "Sucursales y Entregas", path: "/sucursales-y-entregas/" }
    ]),
    body
  });
}

function contactPage(data, route = "/contact/") {
  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">ATENCIÓN AL CLIENTE</span>
        <h1>Contacto y Asesoría Directa en CDMX</h1>
        <p>Resolvemos todas tus preguntas sobre Minoxidil Kirkland, lotes, existencias y entregas.</p>
      </div>
    </section>

    <section class="section">
      <div class="container contact-grid">
        <div class="contact-card">
          <span class="contact-icon">💬</span>
          <h3>WhatsApp Directo</h3>
          <p>La forma más rápida de consultar precios, existencias y coordinar una visita o entrega bajo cita:</p>
          <a class="contact-link" href="${whatsappLink(data)}">55 6938 0408</a>
          <p class="contact-time">Atención de martes a sábado, de 12:30 a 4:30 pm. Las entregas se acuerdan bajo cita.</p>
        </div>

        <div class="contact-card">
          <span class="contact-icon">🏬</span>
          <h3>Tienda Física en CDMX</h3>
          <p>Plaza Guelatao Local 76, Pasillo 5.<br>Av. Ignacio Zaragoza, Juan Escutia, CDMX.<br>A pasos de Metro Guelatao.</p>
          <a class="contact-link" href="/sucursales-y-entregas/">Ver cómo llegar →</a>
        </div>

        <div class="contact-card">
          <span class="contact-icon">✉️</span>
          <h3>Correo Electrónico</h3>
          <p>Para dudas sobre compras, mayoreo o facturación:</p>
          <a class="contact-link" href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a>
        </div>
      </div>
    </section>
  `;

  return layout(data, {
    title: "Contacto y tienda en Plaza Guelatao | Minoxidil CDMX",
    path: route,
    description: "Contacto por WhatsApp al 55 6938 0408 y sucursal en Plaza Guelatao Local 76, Iztapalapa, CDMX.",
    robots: "index, follow",
    body
  });
}

const trustPages = {
 "/quienes-somos/": {title:"Quiénes somos | Minoxidil en CDMX",description:"Conoce la tienda Minoxidil en CDMX, en Plaza Guelatao Local 76, Pasillo 5, y cómo confirmar presentaciones, visitas y pedidos por WhatsApp.",eyebrow:"ATENCIÓN LOCAL",lead:"Una tienda física y un catálogo para consultar antes de comprar.",sections:[["Nuestra tienda","Atendemos en Plaza Guelatao, Local 76, Pasillo 5, Ciudad de México. Consulta presentaciones y existencia antes de tu visita. No somos un consultorio médico."],["Información para decidir","El catálogo describe productos y las guías enlazan fuentes de salud. La respuesta a un tratamiento depende del diagnóstico; no prometemos resultados ni sustituimos una consulta dermatológica."],["Visitas y contacto","Atención de martes a sábado, de 12:30 a 4:30 pm. Las entregas personales se acuerdan bajo cita por WhatsApp al 55 6938 0408."]]},
 "/envios-a-todo-mexico/": {title:"Envíos y recogida | Minoxidil en CDMX",description:"Consulta costo de envío, cobertura y plazo para tu código postal, o coordina una recogida en Plaza Guelatao antes de confirmar tu pedido.",eyebrow:"ELIGE TU ENTREGA",lead:"Confirma las condiciones antes de pagar.",sections:[["Recogida en CDMX","Puedes acordar una visita a Plaza Guelatao, Local 76, Pasillo 5. Confirma existencia por WhatsApp; la tienda atiende de martes a sábado, de 12:30 a 4:30 pm. Las entregas personales son bajo cita."],["Cotización de envío","Comparte tu código postal para confirmar cobertura, paquetería, costo y plazo estimado. No publicamos una promesa universal de entrega ni de envío gratis."],["Confirmación del pedido","Antes del pago confirma presentación, cantidad e importe total. No hay pago contra entrega."]]},
 "/devoluciones-y-reembolsos/": {title:"Ayuda con tu pedido | Minoxidil en CDMX",description:"Cómo solicitar atención si recibiste un pedido diferente, incompleto o dañado: datos que ayudan a revisar tu caso sin exponer información bancaria.",eyebrow:"ATENCIÓN POSVENTA",lead:"Si algo no coincide con lo acordado, contacta a la tienda.",sections:[["Qué información compartir","Escribe al WhatsApp de la tienda con tu referencia de compra, fecha y una descripción del problema. Si hay daños o diferencias, conserva empaque y fotografías del producto."],["Revisión de tu caso","La tienda revisará la compra y te informará las opciones aplicables conforme a lo acordado y a tus derechos como consumidor. No envíes datos de tarjeta, contraseñas ni documentos sensibles por este sitio."]]},
 "/politicas-de-privacidad/": {title:"Privacidad y contacto | Minoxidil en CDMX",description:"Información sobre el catálogo de Minoxidil en CDMX, las consultas por WhatsApp y el uso de datos necesarios para coordinar pedidos y entregas.",eyebrow:"TUS DATOS",lead:"Este catálogo no solicita pagos ni datos de tarjeta.",sections:[["Consultas y pedidos","Al contactarnos por WhatsApp o correo puedes compartir los datos necesarios para atender tu consulta y coordinar una entrega. No envíes contraseñas ni datos bancarios sensibles."],["Servicios externos","Los enlaces de WhatsApp y los mapas de Google llevan a servicios con sus propias políticas. Puedes consultar el catálogo sin enviar datos personales a la tienda."],["Aclaraciones","Para consultar sobre el manejo de tus datos o solicitar una aclaración, utiliza el correo o WhatsApp publicados en la sección Contacto."]]},
 "/terminos-y-condiciones/": {title:"Condiciones de consulta y compra | Minoxidil CDMX",description:"Consulta las condiciones del catálogo de Minoxidil en CDMX: confirmación de precio y existencia, entregas bajo cita y límites de la información de salud.",eyebrow:"ANTES DE COMPRAR",lead:"El pedido se confirma directamente con la tienda.",sections:[["Catálogo informativo","Confirma precio vigente, existencia, importe total y condiciones de entrega antes de pagar. El sitio no tiene checkout ni cobra en línea; no hay pago contra entrega."],["Uso responsable","Las guías son información general, no una receta ni un diagnóstico. Lee la etiqueta y consulta a un profesional de salud. No se garantizan resultados; una presentación distinta puede requerir indicaciones distintas."]]},
};

function trustPage(route, data) {
  const page = trustPages[route];
  const body = `
    <section class="page-title-banner">
      <div class="container">
        <span class="eyebrow-tag">${escapeHtml(page.eyebrow)}</span>
        <h1>${escapeHtml(page.title)}</h1>
        <p>${escapeHtml(page.lead)}</p>
      </div>
    </section>
    <section class="section">
      <div class="container article-body-wrap">
        <div class="article-prose">
          ${page.sections.map(([title, text]) => `
            <section>
              <h2>${escapeHtml(title)}</h2>
              <p>${escapeHtml(text)}</p>
            </section>
          `).join("")}
        </div>
      </div>
    </section>
  `;

  return layout(data, {
    title: page.title,
    path: route,
    description: page.description,
    robots: "index, follow",
    body
  });
}

function notFoundPage(data, index) {
  const body = `
    <section class="section not-found-section">
      <div class="container not-found-container">
        <div class="not-found-code">404</div>
        <h1>Página No Encontrada</h1>
        <p>La página que buscas ha cambiado de dirección o no existe. Te invitamos a explorar nuestras secciones principales:</p>
        <div class="hero-ctas">
          <a class="btn btn-primary" href="/">Ir a la Página Principal</a>
          <a class="btn btn-secondary" href="/shop/">Ver Catálogo de Productos</a>
          <a class="btn btn-secondary" href="/blog/">Ver Blog y Guías</a>
        </div>
      </div>
    </section>
  `;

  return layout(data, {
    title: "Página No Encontrada | Minoxidil en CDMX",
    path: "/404.html",
    description: "La página solicitada no fue encontrada.",
    robots: "noindex, follow",
    body
  });
}

// ----------------------------------------------------
// Modern Unified Stylesheet
// ----------------------------------------------------

const css = `
:root {
  --brand: #B45309;
  --brand-hover: #92400E;
  --brand-light: #FEF3C7;
  --brand-light-border: #FDE68A;
  --dark-slate: #1C1917;
  --dark-surface: #292524;
  --dark-card: #0F172A;
  --bg-page: #FAF9F6;
  --bg-card: #FFFFFF;
  --bg-subtle: #F5F3EF;
  --text-main: #1C1917;
  --text-secondary: #44403C;
  --text-muted: #78716C;
  --border: #E7E5E4;
  --border-subtle: #F0EEEB;
  --wa-green: #25D366;
  --wa-green-hover: #1EBE5D;
  --wa-green-dark: #128C7E;
  --radius-sm: 6px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-full: 9999px;
  --shadow-sm: 0 1px 3px rgba(28,25,23,0.04);
  --shadow-md: 0 4px 16px rgba(28,25,23,0.06);
  --shadow-lg: 0 12px 32px rgba(28,25,23,0.1);
  --font-sans: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

*, *::before, *::after { box-sizing: border-box; }
html { scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: var(--font-sans);
  color: var(--text-main);
  background: var(--bg-page);
  line-height: 1.6;
  font-size: 16px;
  overflow-x: clip;
}
img { max-width: 100%; height: auto; display: block; }
a { color: inherit; text-decoration: none; }

.container {
  width: min(1200px, calc(100% - 2rem));
  margin-left: auto;
  margin-right: auto;
}

/* Accessibility: Hidden Skip Link */
.skip-link {
  position: absolute;
  top: -9999px;
  left: -9999px;
  background: var(--brand);
  color: #FFFFFF;
  padding: 0.65rem 1.25rem;
  z-index: 10000;
  font-weight: 700;
  text-decoration: none;
  border-radius: 0 0 6px 6px;
  box-shadow: var(--shadow-md);
}
.skip-link:focus {
  top: 0;
  left: 1rem;
}

/* Top Announcement Bar */
.top-announcement {
  background: var(--dark-slate);
  color: #F5F5F4;
  font-size: 0.85rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid rgba(255,255,255,0.08);
}
.top-announcement-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.75rem;
}
@media (max-width: 768px) {
  .top-announcement { display: none; }
}

/* Header & Nav */
.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: #FFFFFF;
  border-bottom: 1px solid var(--border);
  box-shadow: 0 2px 10px rgba(28,25,23,0.03);
}
.nav-wrap {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 72px;
  gap: 1rem;
}
.brand {
  display: flex;
  align-items: center;
}
.brand-logo-img {
  height: 44px;
  width: auto;
  max-width: 220px;
  object-fit: contain;
  display: block;
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 1.4rem;
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--text-secondary);
}
.nav-menu a {
  transition: color 0.15s ease;
}
.nav-menu a:hover {
  color: var(--brand);
}
.nav-btn {
  background: var(--wa-green) !important;
  color: #FFFFFF !important;
  padding: 0.6rem 1.1rem;
  border-radius: var(--radius-sm);
  transition: background 0.15s ease !important;
  font-weight: 800;
  box-shadow: 0 2px 8px rgba(37,211,102,0.3);
}
.nav-btn:hover {
  background: var(--wa-green-hover) !important;
}

.menu-toggle {
  display: none;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 0.5rem;
  cursor: pointer;
}
.menu-icon {
  display: block;
  width: 22px;
  height: 2px;
  background: var(--dark-slate);
  position: relative;
}
.menu-icon::before, .menu-icon::after {
  content: "";
  position: absolute;
  width: 22px;
  height: 2px;
  background: var(--dark-slate);
  left: 0;
}
.menu-icon::before { top: -6px; }
.menu-icon::after { top: 6px; }

@media (max-width: 900px) {
  .menu-toggle { display: block; }
  .nav-menu {
    display: none;
    position: absolute;
    top: 72px;
    left: 0;
    right: 0;
    background: #FFFFFF;
    flex-direction: column;
    align-items: flex-start;
    padding: 1.5rem;
    border-bottom: 1px solid var(--border);
    box-shadow: var(--shadow-lg);
  }
  .nav-menu.open { display: flex; }
  .nav-btn { width: 100%; text-align: center; margin-top: 0.5rem; }
}

/* Buttons */
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem 1.4rem;
  border-radius: var(--radius-sm);
  font-weight: 700;
  font-size: 0.95rem;
  cursor: pointer;
  transition: all 0.15s ease;
  border: 1px solid transparent;
  text-align: center;
  line-height: 1.3;
}
.btn-primary {
  background: var(--wa-green);
  color: #FFFFFF;
}
.btn-primary:hover {
  background: var(--wa-green-hover);
  color: #FFFFFF;
}
.btn-secondary {
  background: #FFFFFF;
  color: var(--dark-slate);
  border-color: var(--border);
}
.btn-secondary:hover {
  background: #F5F5F4;
  border-color: #D6D3D1;
  color: var(--dark-slate);
}
.btn-dark {
  background: var(--dark-slate);
  color: #FFFFFF;
}
.btn-dark:hover {
  background: var(--dark-surface);
  color: #FFFFFF;
}
.btn-gold {
  background: var(--brand);
  color: #FFFFFF;
}
.btn-gold:hover {
  background: var(--brand-hover);
  color: #FFFFFF;
}
.btn-outline {
  border-color: var(--border);
  background: transparent;
  color: var(--dark-slate);
}
.btn-outline:hover {
  border-color: var(--brand);
  color: var(--brand);
}
.btn-large {
  padding: 0.95rem 1.8rem;
  font-size: 1.05rem;
}
.btn-full { width: 100%; }
.btn-sm {
  padding: 0.5rem 0.9rem;
  font-size: 0.85rem;
}

/* Split Hero Section */
.hero-section {
  background: linear-gradient(180deg, #FAF9F6 0%, #F5F3EF 100%);
  border-bottom: 1px solid var(--border);
  padding: 3.5rem 0 4.5rem;
}
.hero-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 3.5rem;
  align-items: center;
}
.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  background: var(--brand-light);
  color: var(--brand-hover);
  border: 1px solid var(--brand-light-border);
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  padding: 0.4rem 0.85rem;
  border-radius: var(--radius-full);
  margin-bottom: 1.25rem;
}
.hero-headline {
  font-size: clamp(2.1rem, 4.5vw, 3.1rem);
  line-height: 1.15;
  font-weight: 900;
  color: var(--dark-slate);
  letter-spacing: -0.025em;
  margin: 0 0 1.25rem;
  text-wrap: balance;
}
.hero-subtitle {
  font-size: 1.12rem;
  line-height: 1.65;
  color: var(--text-secondary);
  margin: 0 0 2rem;
}
.hero-ctas {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 2rem;
}
.hero-trust-list {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.65rem;
  list-style: none;
  padding: 0;
  margin: 0;
  font-size: 0.92rem;
  color: var(--text-secondary);
  font-weight: 600;
}
.hero-trust-list li {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.hero-trust-check {
  color: #059669;
  font-weight: 900;
}

.hero-card-frame {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-lg);
  position: relative;
}
.hero-card-img {
  width: 100%;
  aspect-ratio: 4/3;
  object-fit: cover;
}
.hero-card-content {
  padding: 1.5rem;
}
.hero-card-badge {
  display: inline-block;
  background: #DCFCE7;
  color: #166534;
  font-size: 0.75rem;
  font-weight: 800;
  padding: 0.25rem 0.6rem;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}
.hero-card-title {
  font-size: 1.15rem;
  font-weight: 800;
  color: var(--dark-slate);
  margin: 0 0 0.4rem;
}
.hero-card-desc {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin: 0 0 1rem;
  line-height: 1.5;
}
.hero-card-link {
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--brand);
}

@media (max-width: 900px) {
  .hero-grid { grid-template-columns: 1fr; gap: 2.5rem; }
  .hero-trust-list { grid-template-columns: 1fr; }
}

/* 4 Intent Funnel Tiles */
.section-intents {
  padding: 0 0 2rem;
}
.intent-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
  margin-top: -2.5rem;
  position: relative;
  z-index: 10;
}
.intent-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.5rem;
  box-shadow: var(--shadow-md);
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
  text-decoration: none;
  color: inherit;
}
.intent-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
  border-color: var(--brand);
}
.intent-icon {
  font-size: 2rem;
  margin-bottom: 0.75rem;
}
.intent-card h3 {
  font-size: 1.05rem;
  font-weight: 800;
  margin: 0 0 0.5rem;
  color: var(--dark-slate);
}
.intent-card p {
  font-size: 0.88rem;
  color: var(--text-muted);
  margin: 0 0 1rem;
  line-height: 1.5;
  flex: 1;
}
.intent-action {
  font-size: 0.85rem;
  font-weight: 800;
  color: var(--brand);
}
@media (max-width: 1024px) {
  .intent-grid { grid-template-columns: repeat(2, 1fr); margin-top: 2rem; }
}
@media (max-width: 550px) {
  .intent-grid { grid-template-columns: 1fr; }
}

/* Sections */
.section { padding: 4.5rem 0; }
.section-header { margin-bottom: 3rem; }
.section-header.text-center { text-align: center; max-width: 760px; margin-left: auto; margin-right: auto; }
.section-tag {
  display: inline-block;
  color: var(--brand);
  font-weight: 800;
  font-size: 0.82rem;
  letter-spacing: 0.08em;
  margin-bottom: 0.5rem;
}
.section-header h2 {
  font-size: clamp(1.8rem, 3.5vw, 2.6rem);
  font-weight: 900;
  letter-spacing: -0.02em;
  margin: 0 0 0.75rem;
  color: var(--dark-slate);
}
.section-header p {
  color: var(--text-muted);
  font-size: 1.05rem;
  margin: 0;
}
.section-header-row {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  margin-bottom: 2.5rem;
  flex-wrap: wrap;
  gap: 1rem;
}

/* Authenticity Showcase */
.authenticity-layout {
  display: grid;
  grid-template-columns: 0.85fr 1.15fr;
  gap: 3.5rem;
  align-items: center;
}
.auth-image-box {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}
.auth-image-box img {
  width: 100%;
  aspect-ratio: 4/5;
  object-fit: cover;
}
.auth-caption {
  padding: 1rem 1.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
  text-align: center;
  background: var(--bg-page);
  border-top: 1px solid var(--border);
}
.auth-points-list {
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
}
.auth-point {
  display: flex;
  gap: 1.25rem;
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.25rem 1.5rem;
  transition: transform 0.15s ease;
}
.auth-point:hover {
  transform: translateX(4px);
  border-color: var(--brand);
}
.auth-point-num {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: var(--brand-light);
  color: var(--brand-hover);
  font-weight: 900;
  font-size: 1.1rem;
  display: grid;
  place-items: center;
  flex-shrink: 0;
}
.auth-point h3 {
  font-size: 1.05rem;
  font-weight: 800;
  margin: 0 0 0.35rem;
  color: var(--dark-slate);
}
.auth-point p {
  font-size: 0.9rem;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.5;
}
@media (max-width: 900px) {
  .authenticity-layout { grid-template-columns: 1fr; gap: 2rem; }
}

/* Timeline Customer Results */
.timeline-photo-box {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
  margin-bottom: 2.5rem;
  text-align: center;
}
.timeline-photo-box img {
  width: 100%;
  max-height: 480px;
  object-fit: cover;
}
.timeline-caption {
  padding: 1rem;
  font-size: 0.88rem;
  color: var(--text-muted);
  background: var(--bg-subtle);
  border-top: 1px solid var(--border);
}
.timeline-stages-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.25rem;
}
.timeline-stage-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.5rem;
  border-top: 4px solid var(--brand);
  box-shadow: var(--shadow-sm);
}
.stage-time-tag {
  display: inline-block;
  font-size: 0.75rem;
  font-weight: 800;
  color: var(--brand);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
}
.timeline-stage-card h3 {
  font-size: 1.05rem;
  font-weight: 800;
  margin: 0 0 0.5rem;
  color: var(--dark-slate);
}
.timeline-stage-card p {
  font-size: 0.88rem;
  color: var(--text-secondary);
  margin: 0;
  line-height: 1.5;
}
@media (max-width: 990px) {
  .timeline-stages-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 550px) {
  .timeline-stages-grid { grid-template-columns: 1fr; }
}

/* Pricing Grid */
.section-pricing { background: #FFFFFF; border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.pricing-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
  align-items: stretch;
}
.pricing-card {
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 2rem 1.5rem;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.pricing-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}
.pricing-card.featured-pricing {
  background: #FFFFFF;
  border: 2px solid var(--brand);
  box-shadow: 0 8px 30px rgba(180,83,9,0.15);
  transform: scale(1.02);
  z-index: 2;
}
.pricing-card.featured-pricing:hover {
  transform: scale(1.02) translateY(-4px);
}
.badge-popular {
  background: var(--brand);
  color: #FFFFFF;
  padding: 0.3rem 0.7rem;
  border-radius: var(--radius-sm);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  display: inline-block;
  margin-bottom: 0.75rem;
}
.pricing-badge {
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--text-muted);
  letter-spacing: 0.05em;
  margin-bottom: 0.5rem;
}
.pricing-card h3 {
  font-size: 1.3rem;
  margin: 0 0 0.5rem;
  color: var(--dark-slate);
}
.pricing-price {
  font-size: 2.3rem;
  font-weight: 900;
  color: var(--dark-slate);
  line-height: 1;
  margin-bottom: 0.5rem;
}
.pricing-price small {
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--text-muted);
}
.pricing-desc {
  font-size: 0.9rem;
  color: var(--text-muted);
  margin: 0 0 1.5rem;
  min-height: 2.8em;
}
.pricing-features {
  list-style: none;
  padding: 0;
  margin: 0 0 2rem;
  font-size: 0.88rem;
  color: var(--text-secondary);
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.pricing-card .btn { margin-top: auto; }
@media (max-width: 990px) {
  .pricing-grid { grid-template-columns: repeat(2, 1fr); }
  .pricing-card.featured-pricing { transform: none; }
  .pricing-card.featured-pricing:hover { transform: translateY(-4px); }
}
@media (max-width: 550px) {
  .pricing-grid { grid-template-columns: 1fr; }
}

/* Product Cards & Grid */
.product-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
}
.product-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  box-shadow: var(--shadow-sm);
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.product-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
}
.product-badge-wrap {
  position: absolute;
  top: 0.75rem;
  left: 0.75rem;
  z-index: 3;
}
.badge {
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 800;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-full);
}
.badge-kirkland { background: #DCFCE7; color: #166534; }
.badge-neutral { background: #F5F5F4; color: #57534E; }

.product-img-link {
  aspect-ratio: 1;
  background: #FAFAF9;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  padding: 1.5rem;
}
.product-img-link img {
  max-width: 100%;
  max-height: 100%;
  object-fit: contain;
  transition: transform 0.2s ease;
}
.product-card:hover .product-img-link img { transform: scale(1.05); }

.product-info {
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.product-cat {
  font-size: 0.75rem;
  text-transform: uppercase;
  color: var(--text-muted);
  font-weight: 700;
  margin-bottom: 0.35rem;
}
.product-title {
  font-size: 1.02rem;
  font-weight: 800;
  line-height: 1.3;
  margin: 0 0 1rem;
  min-height: 2.6em;
}
.product-title a:hover { color: var(--brand); }
.product-price-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: auto;
  gap: 0.5rem;
}
.price-val {
  font-size: 1.3rem;
  font-weight: 900;
  color: var(--dark-slate);
}
.btn-wa-sm {
  background: var(--wa-green);
  color: #FFFFFF;
  font-size: 0.85rem;
  font-weight: 800;
  padding: 0.45rem 0.95rem;
  border-radius: var(--radius-sm);
  transition: background 0.15s ease;
}
.btn-wa-sm:hover { background: var(--wa-green-hover); color: #FFFFFF; }

@media (max-width: 1024px) {
  .product-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 768px) {
  .product-grid { grid-template-columns: repeat(2, 1fr); gap: 1rem; }
}
@media (max-width: 480px) {
  .product-grid { grid-template-columns: 1fr; }
}

/* Location Section */
.location-box {
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 2.5rem;
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  box-shadow: var(--shadow-md);
}
.location-details {
  padding: 3rem;
}
.loc-item {
  display: flex;
  gap: 1rem;
  margin: 1.5rem 0;
}
.loc-icon { font-size: 1.5rem; flex-shrink: 0; line-height: 1.2; }
.loc-item strong { display: block; font-size: 1.05rem; color: var(--dark-slate); margin-bottom: 0.25rem; }
.loc-item p { margin: 0; font-size: 0.95rem; color: var(--text-secondary); }
.loc-actions {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 2rem;
}
.location-map iframe {
  width: 100%;
  height: 100%;
  min-height: 420px;
  border: 0;
}
@media (max-width: 900px) {
  .location-box { grid-template-columns: 1fr; }
  .location-details { padding: 2rem; }
  .location-map iframe { min-height: 320px; }
}

/* Guides Grid (Preview & Full) */
.guides-preview-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}
.guide-preview-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
}
.guide-preview-card img {
  width: 100%;
  aspect-ratio: 16/9;
  object-fit: cover;
}
.guide-preview-content {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.guide-badge {
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  color: var(--brand);
  letter-spacing: 0.05em;
  margin-bottom: 0.4rem;
}
.guide-preview-content h3 {
  font-size: 1.15rem;
  line-height: 1.3;
  margin: 0 0 0.75rem;
  color: var(--dark-slate);
}
.guide-preview-content p {
  font-size: 0.92rem;
  color: var(--text-muted);
  margin: 0 0 1.25rem;
  flex: 1;
}
.read-more {
  font-weight: 700;
  color: var(--brand);
  font-size: 0.9rem;
}
@media (max-width: 768px) {
  .guides-preview-grid { grid-template-columns: 1fr; }
}

/* Full Guides Hub (/blog/) */
.guides-hub-intro { margin-bottom: 2rem; }
.guide-journey-nav {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
  margin-bottom: 4rem;
}
.guide-journey-nav a {
  min-height: 132px;
  padding: 1.25rem;
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  color: var(--dark-slate);
  box-shadow: var(--shadow-sm);
  transition: border-color 0.2s ease, transform 0.2s ease, box-shadow 0.2s ease;
}
.guide-journey-nav a:hover,
.guide-journey-nav a:focus-visible {
  border-color: var(--brand);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}
.guide-journey-nav strong {
  display: block;
  font-size: 1rem;
  line-height: 1.3;
  margin-bottom: 0.55rem;
}
.guide-journey-nav span {
  display: block;
  color: var(--text-secondary);
  font-size: 0.86rem;
  line-height: 1.5;
}
.guide-groups {
  display: flex;
  flex-direction: column;
  gap: 4.5rem;
}
.guide-group { scroll-margin-top: 100px; }
.guide-group-heading {
  max-width: 720px;
  margin-bottom: 1.5rem;
}
.guide-group-heading h2 {
  font-size: clamp(1.55rem, 3vw, 2rem);
  margin: 0 0 0.5rem;
  color: var(--dark-slate);
}
.guide-group-heading p {
  margin: 0;
  color: var(--text-secondary);
  line-height: 1.6;
}
.guides-main-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 2rem;
}
.guide-card-full {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: var(--shadow-sm);
  display: flex;
  flex-direction: column;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.guide-card-full:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-md);
  border-color: var(--brand);
}
.guide-card-img {
  width: 100%;
  aspect-ratio: 16/9;
  position: relative;
  overflow: hidden;
  background: var(--bg-subtle);
}
.guide-card-img img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s ease;
}
.guide-card-full:hover .guide-card-img img {
  transform: scale(1.04);
}
.guide-card-topic {
  position: absolute;
  top: 1rem;
  left: 1rem;
  background: rgba(28,25,23,0.85);
  color: #FFFFFF;
  font-size: 0.72rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.3rem 0.65rem;
  border-radius: 4px;
  backdrop-filter: blur(4px);
}
.guide-card-body {
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  flex: 1;
}
.guide-read-time {
  font-size: 0.78rem;
  color: var(--text-muted);
  margin-bottom: 0.5rem;
}
.guide-card-title {
  font-size: 1.25rem;
  font-weight: 800;
  line-height: 1.3;
  margin: 0 0 0.75rem;
  color: var(--dark-slate);
}
.guide-card-title a:hover { color: var(--brand); }
.guide-card-desc {
  font-size: 0.92rem;
  color: var(--text-secondary);
  line-height: 1.55;
  margin: 0 0 1.5rem;
  flex: 1;
}
.guide-card-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  padding-top: 1rem;
  border-top: 1px solid var(--border);
}
.guide-wa-link {
  font-size: 0.88rem;
  font-weight: 700;
  color: #059669;
}
@media (max-width: 768px) {
  .guide-journey-nav {
    grid-template-columns: 1fr;
    gap: 0.75rem;
    margin-bottom: 3rem;
  }
  .guide-journey-nav a { min-height: auto; }
  .guide-groups { gap: 3.5rem; }
  .guides-main-grid { grid-template-columns: 1fr; }
}
@media (min-width: 769px) and (max-width: 1050px) {
  .guide-journey-nav { grid-template-columns: repeat(2, 1fr); }
}

/* FAQ */
.faq-container { max-width: 800px; }
.faq-list { display: flex; flex-direction: column; gap: 0.75rem; }
.faq-item {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.2rem 1.5rem;
}
.faq-item summary {
  font-weight: 800;
  font-size: 1.05rem;
  color: var(--dark-slate);
  cursor: pointer;
}
.faq-item p {
  margin: 0.85rem 0 0;
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.6;
}

/* Final CTA */
.final-cta-section { padding-bottom: 5rem; }
.final-cta-box {
  background: linear-gradient(135deg, var(--dark-slate) 0%, var(--dark-surface) 100%);
  color: #FFFFFF;
  padding: 3.5rem 2rem;
  border-radius: var(--radius-lg);
  text-align: center;
  box-shadow: var(--shadow-lg);
}
.final-cta-box h2 {
  font-size: clamp(1.8rem, 4vw, 2.6rem);
  font-weight: 900;
  margin: 0 0 1rem;
}
.final-cta-box p {
  font-size: 1.1rem;
  color: #D6D3D1;
  max-width: 650px;
  margin: 0 auto 2rem;
}

/* Shop Layout */
.page-title-banner {
  background: var(--dark-slate);
  color: #FFFFFF;
  padding: 3.5rem 0;
  text-align: center;
}
.page-title-banner h1 {
  font-size: clamp(2rem, 4vw, 2.8rem);
  font-weight: 900;
  margin: 0.5rem 0;
}
.page-title-banner p {
  color: #D6D3D1;
  max-width: 650px;
  margin: 0 auto;
  font-size: 1.05rem;
}
.shop-layout {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 2.5rem;
}
.shop-sidebar { display: flex; flex-direction: column; gap: 1.5rem; }
.sidebar-box {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.5rem;
}
.sidebar-box h3 {
  font-size: 1.15rem;
  margin: 0 0 1rem;
  color: var(--dark-slate);
}
.cat-pill-list { display: flex; flex-direction: column; gap: 0.4rem; }
.cat-pill {
  padding: 0.6rem 0.85rem;
  border-radius: var(--radius-sm);
  font-size: 0.92rem;
  font-weight: 600;
  color: var(--text-secondary);
  display: flex;
  justify-content: space-between;
  align-items: center;
  transition: all 0.15s ease;
}
.cat-pill:hover { background: #F5F5F4; color: var(--brand); }
.cat-pill.active { background: var(--dark-slate); color: #FFFFFF; }
.cat-pill.active .cat-count { color: #FFFFFF; opacity: 0.8; }
.cat-count { font-size: 0.8rem; color: var(--text-muted); }

.sidebar-help {
  background: #DCFCE7;
  border: 1px solid #BBF7D0;
  border-radius: var(--radius-md);
  padding: 1.5rem;
}
.sidebar-help h4 { margin: 0 0 0.5rem; color: #166534; font-size: 1.05rem; }
.sidebar-help p { font-size: 0.88rem; color: #15803D; margin: 0 0 1rem; }

.shop-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  gap: 1rem;
  flex-wrap: wrap;
}
.count-badge { font-weight: 700; color: var(--dark-slate); }
.search-input {
  width: min(360px, 100%);
  padding: 0.75rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 0.95rem;
  background: #FFFFFF;
  outline: none;
}
.search-input:focus { border-color: var(--brand); box-shadow: 0 0 0 3px rgba(180,83,9,0.15); }
@media (max-width: 900px) {
  .shop-layout { grid-template-columns: 1fr; }
}

/* Product Detail */
.product-detail-grid {
  display: grid;
  grid-template-columns: 1fr 1.1fr;
  gap: 3.5rem;
  align-items: start;
}
.main-image-wrap {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  padding: 2.5rem;
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
.main-image-wrap img { max-width: 100%; max-height: 100%; object-fit: contain; }
.breadcrumb-trail {
  font-size: 0.88rem;
  color: var(--text-muted);
  margin-bottom: 1rem;
}
.breadcrumb-trail a { color: var(--brand); font-weight: 600; }
.detail-title {
  font-size: clamp(1.8rem, 3.5vw, 2.5rem);
  line-height: 1.2;
  margin: 0.75rem 0 1.25rem;
  color: var(--dark-slate);
}
.detail-price-box {
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 1.25rem;
  margin-bottom: 1.5rem;
}
.detail-price {
  display: block;
  font-size: 2rem;
  font-weight: 900;
  color: var(--dark-slate);
}
.stock-status {
  display: inline-block;
  font-size: 0.85rem;
  font-weight: 700;
  color: #059669;
  margin-top: 0.35rem;
}
.detail-highlights { margin-bottom: 2rem; font-size: 1.05rem; color: var(--text-secondary); }
.secure-buy-info {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  margin-top: 1.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}
.product-desc-section { background: #FFFFFF; border-top: 1px solid var(--border); }
@media (max-width: 768px) {
  .product-detail-grid { grid-template-columns: 1fr; gap: 2rem; }
}

/* Article & Guide */
.article-page-wrap { background: #FFFFFF; }
.article-header {
  background: var(--dark-slate);
  color: #FFFFFF;
  padding: 3.5rem 0;
}
.article-header-inner { max-width: 860px; }
.article-cat-badge {
  display: inline-block;
  background: rgba(180,83,9,0.3);
  color: #FBBF24;
  border: 1px solid rgba(251,191,36,0.3);
  font-size: 0.75rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 0.25rem 0.65rem;
  border-radius: var(--radius-full);
  margin-bottom: 0.75rem;
}
.article-title {
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 900;
  line-height: 1.18;
  margin: 0 0 1rem;
}
.article-meta-row {
  display: flex;
  gap: 1.5rem;
  font-size: 0.88rem;
  color: #D6D3D1;
  flex-wrap: wrap;
}
.guide-summary-lead {
  font-size: 1.15rem;
  color: #E7E5E4;
  line-height: 1.6;
  margin: 0.5rem 0 0;
}

.article-layout {
  display: grid;
  grid-template-columns: 1fr 340px;
  gap: 3.5rem;
  padding: 3.5rem 1rem;
  max-width: 1200px;
}
.article-main-content { min-width: 0; }
.article-featured-image {
  margin: 0 0 2rem;
  border-radius: var(--radius-lg);
  overflow: hidden;
  border: 1px solid var(--border);
}
.article-featured-image img { width: 100%; aspect-ratio: 16/9; object-fit: cover; }
.article-featured-image figcaption {
  font-size: 0.8rem;
  color: var(--text-muted);
  text-align: center;
  padding: 0.5rem;
}

.article-prose {
  font-size: 1.08rem;
  line-height: 1.75;
  color: var(--text-secondary);
}
.article-prose p { margin: 0 0 1.4rem; }
.article-prose h2 {
  font-size: 1.65rem;
  font-weight: 900;
  color: var(--dark-slate);
  margin: 2.5rem 0 1rem;
  line-height: 1.25;
}
.article-prose h3 {
  font-size: 1.3rem;
  font-weight: 800;
  color: var(--dark-slate);
  margin: 2rem 0 0.85rem;
}
.article-prose ul, .article-prose ol {
  margin: 0 0 1.5rem;
  padding-left: 1.4rem;
}
.article-prose li { margin-bottom: 0.6rem; }
.article-prose strong { color: var(--dark-slate); font-weight: 800; }

.treatment-stages-grid {
  display: grid;
  gap: 1rem;
  margin: 1.5rem 0 2rem;
}
.stage-item {
  background: var(--bg-page);
  border: 1px solid var(--border);
  border-left: 4px solid var(--brand);
  border-radius: var(--radius-sm);
  padding: 1.25rem;
}
.stage-item strong { display: block; font-size: 1.05rem; margin-bottom: 0.4rem; color: var(--dark-slate); }
.stage-item p { margin: 0; font-size: 0.95rem; }

.local-cdmx-callout {
  background: #F0FDF4;
  border: 1px solid #BBF7D0;
  border-radius: var(--radius-md);
  padding: 2rem;
  margin: 2.5rem 0;
}
.cdmx-badge {
  display: inline-block;
  background: #059669;
  color: #FFFFFF;
  font-weight: 800;
  font-size: 0.78rem;
  padding: 0.25rem 0.6rem;
  border-radius: var(--radius-sm);
  margin-bottom: 0.75rem;
}
.local-cdmx-callout h3 {
  color: #065F46;
  font-size: 1.4rem;
  margin: 0 0 0.75rem;
}
.local-cdmx-callout p { color: #166534; font-size: 0.98rem; }
.callout-actions {
  display: flex;
  gap: 1rem;
  flex-wrap: wrap;
  margin-top: 1.25rem;
}

.safety-disclaimer {
  background: #FFFBEB;
  border-left: 4px solid var(--brand);
  padding: 1.25rem;
  border-radius: var(--radius-sm);
  margin: 2rem 0;
}
.safety-disclaimer strong { display: block; color: #92400E; margin-bottom: 0.25rem; }
.safety-disclaimer p { margin: 0; font-size: 0.9rem; color: #78350F; }

.article-share-wa {
  background: var(--dark-slate);
  color: #FFFFFF;
  padding: 2.5rem;
  border-radius: var(--radius-md);
  text-align: center;
  margin-top: 3rem;
}
.article-share-wa strong { font-size: 1.3rem; display: block; margin-bottom: 0.5rem; }
.article-share-wa p { color: #D6D3D1; max-width: 500px; margin: 0 auto 1.5rem; font-size: 0.95rem; }

.sticky-sidebar {
  position: sticky;
  top: 90px;
}
.guide-sidebar-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}
.guide-index { padding: 1.2rem; }
.guide-index-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.75rem;
}
.guide-index-heading h3 { margin: 0; }
.guide-index-heading a {
  color: var(--brand);
  font-size: 0.8rem;
  font-weight: 700;
  white-space: nowrap;
}
.guide-index ol {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}
.guide-index li a {
  display: grid;
  grid-template-columns: 1.6rem 1fr;
  gap: 0.55rem;
  align-items: start;
  padding: 0.55rem 0.45rem;
  border-radius: var(--radius-sm);
  color: var(--text-secondary);
  font-size: 0.82rem;
  line-height: 1.35;
}
.guide-index li a:hover { background: var(--bg-page); color: var(--brand); }
.guide-index li a[aria-current="page"] {
  background: var(--dark-slate);
  color: #FFFFFF;
  font-weight: 700;
}
.guide-index li span {
  color: var(--brand);
  font-variant-numeric: tabular-nums;
  font-weight: 800;
  text-align: center;
}
.guide-index li a[aria-current="page"] span { color: #FBBF24; }
.guide-buy-box p {
  color: var(--text-secondary);
  font-size: 0.9rem;
  line-height: 1.55;
}
.guide-sequence-nav {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  gap: 1rem;
  align-items: stretch;
  margin-top: 3.5rem;
  padding-top: 2rem;
  border-top: 1px solid var(--border);
}
.guide-sequence-link {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 112px;
  padding: 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  color: var(--dark-slate);
  transition: border-color 0.2s ease, background 0.2s ease;
}
.guide-sequence-link:hover { border-color: var(--brand); background: var(--bg-page); }
.guide-sequence-link span {
  color: var(--brand);
  font-size: 0.78rem;
  font-weight: 800;
  margin-bottom: 0.35rem;
}
.guide-sequence-link strong { font-size: 0.9rem; line-height: 1.35; }
.guide-sequence-next { text-align: right; }
.guide-sequence-index {
  align-self: center;
  color: var(--brand);
  font-size: 0.85rem;
  font-weight: 800;
  padding: 0.75rem 0.5rem;
  text-align: center;
}
.sidebar-products-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  margin: 1.25rem 0;
}
.sidebar-prod-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  transition: all 0.15s ease;
}
.sidebar-prod-item:hover { border-color: var(--brand); background: var(--bg-page); }
.sidebar-prod-item img {
  width: 54px;
  height: 54px;
  object-fit: contain;
  background: #FFFFFF;
}
.sidebar-prod-item strong { display: block; font-size: 0.88rem; line-height: 1.2; color: var(--dark-slate); }
.sidebar-prod-price { font-size: 0.85rem; color: var(--brand); font-weight: 800; }
.sidebar-loc-reminder { margin-top: 1rem; text-align: center; color: var(--text-muted); }

@media (max-width: 900px) {
  .article-layout { grid-template-columns: 1fr; }
  .sticky-sidebar { position: static; }
  .guide-index { display: none; }
  .guide-buy-box { max-width: 680px; }
}
@media (max-width: 640px) {
  .guide-sequence-nav { grid-template-columns: 1fr; }
  .guide-sequence-spacer { display: none; }
  .guide-sequence-index { order: 3; }
  .guide-sequence-next { text-align: left; }
  .guide-sequence-link { min-height: auto; }
}

/* Contact Grid */
.contact-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1.5rem;
}
.contact-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 2.2rem;
  text-align: center;
  box-shadow: var(--shadow-sm);
}
.contact-icon { font-size: 2.5rem; display: block; margin-bottom: 1rem; }
.contact-card h3 { font-size: 1.3rem; margin: 0 0 0.6rem; color: var(--dark-slate); }
.contact-card p { color: var(--text-muted); font-size: 0.92rem; margin: 0 0 1rem; }
.contact-link { font-size: 1.15rem; font-weight: 800; color: var(--brand); display: block; }
.contact-time { font-size: 0.8rem; color: var(--text-muted); margin-top: 0.5rem; }
@media (max-width: 768px) {
  .contact-grid { grid-template-columns: 1fr; }
}

/* 404 */
.not-found-section { text-align: center; padding: 6rem 0; }
.not-found-code { font-size: 6rem; font-weight: 900; color: var(--brand); line-height: 1; margin-bottom: 1rem; }

/* Footer */
.site-footer {
  background: var(--dark-slate);
  color: #D6D3D1;
  padding-top: 4.5rem;
  border-top: 1px solid rgba(255,255,255,0.08);
}
.footer-grid {
  display: grid;
  grid-template-columns: 1.5fr 1fr 1fr 1fr;
  gap: 2.5rem;
  margin-bottom: 3.5rem;
}
.footer-logo-img {
  height: 40px;
  width: auto;
  max-width: 200px;
  object-fit: contain;
  display: block;
  margin-bottom: 1rem;
  filter: brightness(0) invert(1);
}
.footer-brand p { font-size: 0.92rem; line-height: 1.6; color: #A8A29E; }
.footer-guarantee {
  margin-top: 1rem;
  font-size: 0.85rem;
  font-weight: 700;
  color: #FBBF24;
}
.footer-col h3 { font-size: 1.05rem; color: #FFFFFF; margin: 0 0 1.25rem; font-weight: 800; }
.footer-col p { font-size: 0.9rem; line-height: 1.55; margin: 0 0 0.85rem; }
.footer-col a { color: #F5F5F4; }
.footer-col a:hover { color: #34D399; }
.footer-links { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 0.55rem; font-size: 0.9rem; }
.footer-bottom {
  border-top: 1px solid rgba(255,255,255,0.08);
  padding: 1.5rem 0;
  font-size: 0.85rem;
  color: #78716C;
}
.footer-bottom-inner {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 0.5rem;
}
@media (max-width: 900px) {
  .footer-grid { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 500px) {
  .footer-grid { grid-template-columns: 1fr; }
}

/* Floating WhatsApp */
.wa-float {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 999;
  background: var(--wa-green);
  color: #FFFFFF;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.75rem 1.25rem;
  border-radius: var(--radius-full);
  box-shadow: 0 8px 25px rgba(37,211,102,0.4);
  font-weight: 800;
  font-size: 0.95rem;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.wa-float:hover {
  transform: translateY(-3px) scale(1.02);
  box-shadow: 0 12px 30px rgba(37,211,102,0.5);
  color: #FFFFFF;
}
.wa-float svg { width: 26px; height: 26px; flex-shrink: 0; }
.wa-pulse {
  position: absolute;
  inset: -4px;
  border-radius: var(--radius-full);
  border: 2px solid var(--wa-green);
  animation: wa-pulse-anim 2s infinite;
  pointer-events: none;
}
@keyframes wa-pulse-anim {
  0% { transform: scale(1); opacity: 0.8; }
  100% { transform: scale(1.3); opacity: 0; }
}
@media (max-width: 600px) {
  .wa-float { padding: 0.75rem; border-radius: 50%; }
  .wa-float-text { display: none; }
}
`;

const js = `
document.addEventListener('DOMContentLoaded', () => {
  const toggle = document.querySelector('.menu-toggle');
  const menu = document.querySelector('#menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
  }

  document.addEventListener('keydown', e=>{if(e.key==='Escape' && menu?.classList.contains('open')){menu.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Abrir menú');toggle.focus();}});
  menu?.addEventListener('click',e=>{if(e.target.closest('a')){menu.classList.remove('open');toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-label','Abrir menú');}});
  const search = document.querySelector('#search');
  if (search) {
    const cards = [...document.querySelectorAll('.searchable .product-card')];
    search.addEventListener('input', () => {
      const query = search.value.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').trim();
      for (const card of cards) {
        const text = card.textContent.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '');
        card.style.display = query && !text.includes(query) ? 'none' : '';
      }
    });
  }
});
`;

async function main() {
  console.log("Iniciando build de Minoxidil en CDMX...");
  const rawData = await readFile(DATA_FILE, "utf8");
  const data = JSON.parse(repairMojibake(rawData));

  await rm(DIST, { recursive: true, force: true });
  await mkdir(path.join(DIST, "assets"), { recursive: true });
  await cp(path.join(ROOT, "public"), DIST, { recursive: true, force: true });
  await mkdir(path.join(DIST, "assets"), { recursive: true });

  console.log("Optimizando imágenes...");
  await optimizeImageAssets();

  await writeFile(path.join(DIST, "assets", "site.css"), (css + "\n" + designCss).trim(), "utf8");
  await writeFile(path.join(DIST, "assets", "site.js"), js.trim(), "utf8");
  await writeFile(path.join(DIST, ".nojekyll"), "", "utf8");

  // Generate Core Pages
  await writeRoute("/", homePage(data));
  await writeRoute("/shop/", shopPage(data));
  await writeRoute("/contact/", contactPage(data, "/contact/"));
  await writeRoute("/sucursales-y-entregas/", locationsPage(data));
  await writeRoute("/blog/", blogPage(data));

  // Generate Trust Pages
  for (const route of Object.keys(trustPages)) {
    await writeRoute(route, trustPage(route, data));
  }

  // Generate 10 Foundational Guides
  for (const guide of editorialGuides) {
    await writeRoute(guide.path, guidePage(guide, data));
  }
  console.log(`${editorialGuides.length} guías pilares compiladas con éxito.`);

  // Generate Products
  for (const product of data.products) {
    await writeRoute(product.path, productPage(product, data));
  }

  // Generate Categories
  for (const category of data.categories) {
    if (CATEGORY_REDIRECTS.has(normalizeRoute(category.path))) continue;
    await writeRoute(category.path, categoryPage(category, data));
  }

  // Routes for Sitemap (high-authority canonical URLs only)
  const routes = [
    "/",
    "/shop/",
    "/blog/",
    ...editorialGuides.map((item) => item.path),
    ...Object.keys(trustPages),
    ...data.products.map((item) => item.path),
    ...data.categories.filter((item) => !CATEGORY_REDIRECTS.has(normalizeRoute(item.path))).map((item) => item.path),
    "/contact/",
    "/sucursales-y-entregas/"
  ];

  const uniqueRoutes = [...new Set(routes)].filter(Boolean);
  const sitemapRoutes = [...writtenRoutes].filter((route) => !noindexRoutes.has(route)).sort();
  const meta = sitemapMeta(data);

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapRoutes.map((route) => sitemapEntry(route, data, meta)).join("\n")}\n</urlset>\n`;
  await writeFile(path.join(DIST, "sitemap.xml"), sitemap, "utf8");
  await writeFile(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${SITE_URL}/sitemap.xml\n`, "utf8");

  // Redirects for Vercel, Netlify and Apache
  const redirects = legacyRedirects(data);
  const index = redirectIndex(data, uniqueRoutes, redirects);

  await writeFile(path.join(DIST, "redirects.json"), `${JSON.stringify(index, null, 2)}\n`, "utf8");
  await writeFile(path.join(DIST, "404.html"), optimizeHtmlImages(localizeWordPressMedia(repairMojibake(notFoundPage(data, index)))), "utf8");

  const netlifyLines = [
    "# Legacy WordPress -> static site redirects",
    ...redirects.map((rule) => `${rule.from} ${rule.to} ${rule.status}!`),
    "/product/:slug /producto/:slug 301",
    "/product-category/:slug /categoria-producto/:slug 301",
    "/tag/:slug /blog/ 301",
    "/author/:slug /blog/ 301",
    "/* /404.html 404"
  ];
  await writeFile(path.join(DIST, "_redirects"), `${netlifyLines.join("\n")}\n`, "utf8");

  const htaccessLines = [
    "ErrorDocument 404 /404.html",
    "RewriteEngine On",
    ...redirects.map((rule) => `Redirect 301 ${rule.from} ${rule.to}`)
  ];
  await writeFile(path.join(DIST, ".htaccess"), `${htaccessLines.join("\n")}\n`, "utf8");

  const vercel = {
    buildCommand: "npm run build",
    outputDirectory: "dist",
    cleanUrls: true,
    trailingSlash: true,
    headers: [
      {
        source: "/(.*)",
        has: [{ type: "host", value: "minoxidilencdmx.vercel.app" }],
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }
        ]
      },
      {
        source: "/assets/(.*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, must-revalidate" }]
      }
    ],
    redirects: [
      { source: "/", has: [{ type: "host", value: "minoxidilencdmx.com" }], destination: `${SITE_URL}/`, statusCode: 301 },
      { source: "/:path*", has: [{ type: "host", value: "minoxidilencdmx.com" }], destination: `${SITE_URL}/:path*`, statusCode: 301 },
      { source: "/", has: [{ type: "host", value: "minoxidilencdmx.vercel.app" }], destination: `${SITE_URL}/`, statusCode: 301 },
      { source: "/:path*", has: [{ type: "host", value: "minoxidilencdmx.vercel.app" }], destination: `${SITE_URL}/:path*`, statusCode: 301 },
      { source: "/tienda-plaza-guelatao/", destination: "/sucursales-y-entregas/", statusCode: 301 },
      { source: "/sucursal-/", destination: "/sucursales-y-entregas/", statusCode: 301 },
      { source: "/sucursal-", destination: "/sucursales-y-entregas/", statusCode: 301 },
      { source: "/category/barba/page/8/", destination: "/categoria-producto/barba-y-bigote/", statusCode: 301 },
      { source: "/etiqueta-producto/minoxidil-ads-barba-y-cabell/", destination: "/categoria-producto/barba-y-bigote/crecimiento-de-barba/", statusCode: 301 },
      ...redirects.slice(0, 1020).map((rule) => ({
        source: rule.from,
        destination: rule.to,
        statusCode: 301
      }))
    ]
  };
  await writeFile(path.join(DIST, "vercel.json"), `${JSON.stringify(vercel, null, 2)}\n`, "utf8");
  await writeFile(path.join(ROOT, "vercel.json"), `${JSON.stringify(vercel, null, 2)}\n`, "utf8");

  console.log(`\n=============================================`);
  console.log(`Build completado exitosamente en ${DIST}`);
  console.log(`- Productos: ${data.products.length}`);
  console.log(`- Categorías: ${data.categories.length}`);
  console.log(`- Guías pilares: ${editorialGuides.length}`);
  console.log(`- Entradas heredadas 301 consolidadas: ${data.posts.length}`);
  console.log(`- URLs totales en sitemap.xml: ${sitemapRoutes.length}`);
  console.log(`- Redirecciones 301 generadas: ${redirects.length}`);
  console.log(`=============================================\n`);
}

main().catch((error) => {
  console.error("Error en build.mjs:", error);
  process.exit(1);
});
