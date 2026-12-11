import { promises as fs } from "node:fs";
import path from "node:path";

const siteOrigin = "https://www.sukritibhattarai.com.np";
const contentDirectory = path.resolve("content/blog");
const articleOutputDirectory = path.resolve("dist/blog");
const listingOutputPath = path.resolve("dist/blog.html");

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function parseFrontMatter(source, fileName) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) throw new Error(`${fileName}: missing YAML-style front matter.`);
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const separator = line.indexOf(":");
    if (separator === -1) throw new Error(`${fileName}: invalid front matter line: ${line}`);
    const key = line.slice(0, separator).trim();
    let value = line.slice(separator + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body: match[2].trim() };
}

function inlineMarkdown(value) {
  let html = escapeHtml(value);
  html = html.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+)\)/g, '<a href="$2">$1</a>');
  return html;
}

function renderMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const output = [];
  let paragraph = [];
  let listItems = [];

  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${inlineMarkdown(paragraph.join(" "))}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (listItems.length) output.push(`<ul>${listItems.map((item) => `<li>${inlineMarkdown(item)}</li>`).join("")}</ul>`);
    listItems = [];
  };

  for (const line of lines) {
    if (!line.trim()) {
      flushParagraph();
      flushList();
    } else if (line.startsWith("### ")) {
      flushParagraph(); flushList(); output.push(`<h3>${inlineMarkdown(line.slice(4))}</h3>`);
    } else if (line.startsWith("## ")) {
      flushParagraph(); flushList(); output.push(`<h2>${inlineMarkdown(line.slice(3))}</h2>`);
    } else if (line.startsWith("> ")) {
      flushParagraph(); flushList(); output.push(`<blockquote>${inlineMarkdown(line.slice(2))}</blockquote>`);
    } else if (line.startsWith("- ")) {
      flushParagraph(); listItems.push(line.slice(2));
    } else {
      flushList(); paragraph.push(line.trim());
    }
  }
  flushParagraph();
  flushList();
  return output.join("\n        ");
}

function validateArticle(article, fileName) {
  const required = ["title", "slug", "description", "date", "author", "featuredImage", "imageAlt", "imageWidth", "imageHeight", "seoTitle", "metaDescription"];
  for (const field of required) {
    if (!article[field]) throw new Error(`${fileName}: missing required field "${field}".`);
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) throw new Error(`${fileName}: slug must be lowercase and hyphen-separated.`);
  if (Number.isNaN(Date.parse(`${article.date}T00:00:00Z`))) throw new Error(`${fileName}: date must use YYYY-MM-DD.`);
  if (!article.body) throw new Error(`${fileName}: article body cannot be empty.`);
  if (!article.featuredImage.startsWith("/assets/") && !article.featuredImage.startsWith("https://")) {
    throw new Error(`${fileName}: featuredImage must use /assets/ or an https:// URL.`);
  }
}

function formatDate(date) {
  return new Intl.DateTimeFormat("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}

function sharedHeader(activePage = "blog") {
  return `<a class="skip-link" href="#main">Skip to content</a>
  <header class="site-header"><div class="container nav-wrap"><a class="brand" href="/"><img class="brand-logo" src="/assets/sukriti-digital-logo-v2.webp" width="600" height="240" alt="Sukriti Digital"></a><button class="menu-button" aria-label="Open navigation" aria-expanded="false" aria-controls="site-navigation"><span></span><span></span><span></span></button><nav class="site-nav" id="site-navigation" aria-label="Main navigation"><a href="/">Home</a><a href="/about">About</a><a href="/services">Services</a><a href="/blog"${activePage === "blog" ? ' aria-current="page"' : ""}>Blog</a><a href="/contact">Contact</a><a class="button button-small" data-booking href="/contact#consultation">Book a Free Consultation Call</a></nav></div></header>`;
}

function sharedFooter() {
  return `<footer class="site-footer"><div class="container"><div class="footer-grid"><div><a class="brand" href="/"><img class="brand-logo" src="/assets/sukriti-digital-logo-v2.webp" width="600" height="240" alt="Sukriti Digital"></a><p class="footer-note"><strong>Sukriti Bhattarai — AI Marketing Expert</strong><br>Helping small and medium businesses generate more leads, attract more customers, and grow with AI-powered Digital Marketing.</p></div><div><h3>Explore</h3><a href="/about">About</a><a href="/services">Services</a><a href="/blog">Blog</a></div><div><h3>Connect</h3><a href="/contact">Contact</a><a data-booking href="/contact#consultation">Book a Free Consultation Call</a></div></div><div class="footer-bottom"><span>© <span data-year></span> Sukriti Digital</span><span>Clear strategy. Smarter marketing. Real growth.</span></div></div></footer>`;
}

function articleCard(article) {
  return `<article class="blog-card">
          <a class="blog-card-image" href="/blog/${escapeHtml(article.slug)}" aria-label="Read ${escapeHtml(article.title)}"><img src="${escapeHtml(article.featuredImage)}" width="${escapeHtml(article.imageWidth)}" height="${escapeHtml(article.imageHeight)}" alt="${escapeHtml(article.imageAlt)}" loading="lazy" decoding="async"></a>
          <div class="blog-card-body"><time datetime="${escapeHtml(article.date)}">${escapeHtml(formatDate(article.date))}</time><h2><a href="/blog/${escapeHtml(article.slug)}">${escapeHtml(article.title)}</a></h2><p>${escapeHtml(article.description)}</p><a class="text-link" href="/blog/${escapeHtml(article.slug)}">Read article</a></div>
        </article>`;
}

function listingPage(articles) {
  const content = articles.length
    ? `<div class="blog-card-grid">${articles.map(articleCard).join("\n")}</div>`
    : `<div class="blog-empty"><span class="eyebrow">Articles coming soon</span><h2>Practical marketing insights are on the way.</h2><p>I’m preparing clear, useful articles about AI-powered digital marketing, lead generation, and business growth. Please check back soon.</p><a class="button" href="/contact#consultation">Book a Free Consultation Call</a></div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>AI Marketing Insights | Sukriti Digital</title>
  <meta name="description" content="Clear, practical guidance on AI-powered digital marketing, lead generation, and connected marketing systems for growing businesses.">
  <link rel="canonical" href="${siteOrigin}/blog">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"Blog","@id":"${siteOrigin}/blog#blog","url":"${siteOrigin}/blog","name":"Sukriti Digital Marketing Insights","description":"Clear, practical guidance on AI-powered digital marketing for growing businesses.","publisher":{"@type":"Organization","name":"Digital Sukriti Aura","url":"${siteOrigin}/"}}</script>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%23080808'/%3E%3Cpath d='M17 42c4 4 18 4 18-4 0-9-17-5-17-16 0-9 15-11 22-4' fill='none' stroke='%23fff' stroke-width='7' stroke-linecap='round'/%3E%3Cpath d='M38 42V19h6c10 0 13 6 13 11s-3 12-13 12Z' fill='none' stroke='%23a84ee7' stroke-width='6'/%3E%3Ccircle cx='12' cy='31' r='4' fill='%23c987ef'/%3E%3C/svg%3E">
  <link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
  ${sharedHeader()}
  <main id="main">
    <section class="page-hero"><div class="container"><span class="eyebrow">Marketing insights</span><h1>Clear thinking for smarter <span class="display-accent">business growth.</span></h1><p>Practical guidance to help you replace scattered tactics with a useful marketing system.</p></div></section>
    <section class="section"><div class="container">${content}</div></section>
  </main>
  ${sharedFooter()}
  <script src="/assets/site.js" defer></script>
</body>
</html>
`;
}

function articlePage(article) {
  const canonical = `${siteOrigin}/blog/${article.slug}`;
  const absoluteImage = article.featuredImage.startsWith("/") ? siteOrigin + article.featuredImage : article.featuredImage;
  const wordCount = article.body.split(/\s+/).filter(Boolean).length;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(article.seoTitle)}</title>
  <meta name="description" content="${escapeHtml(article.metaDescription)}">
  <link rel="canonical" href="${canonical}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="${escapeHtml(article.seoTitle)}">
  <meta property="og:description" content="${escapeHtml(article.metaDescription)}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${escapeHtml(absoluteImage)}">
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"BlogPosting","headline":${JSON.stringify(article.title)},"description":${JSON.stringify(article.metaDescription)},"image":${JSON.stringify(absoluteImage)},"datePublished":"${escapeHtml(article.date)}","dateModified":"${escapeHtml(article.date)}","author":{"@type":"Organization","name":${JSON.stringify(article.author)}},"publisher":{"@type":"Organization","name":"Digital Sukriti Aura","url":"${siteOrigin}/","logo":{"@type":"ImageObject","url":"${siteOrigin}/assets/sukriti-digital-logo-v2.webp"}},"mainEntityOfPage":{"@type":"WebPage","@id":"${canonical}"},"inLanguage":"en"}</script>
  <link rel="stylesheet" href="/assets/styles.css">
</head>
<body>
  ${sharedHeader()}
  <main id="main">
    <article class="blog-article">
      <header class="blog-article-header"><div class="container blog-article-narrow"><a class="blog-back" href="/blog">← All articles</a><span class="eyebrow">Marketing insights</span><h1>${escapeHtml(article.title)}</h1><p class="blog-article-intro">${escapeHtml(article.description)}</p><div class="blog-byline"><span>By ${escapeHtml(article.author)}</span><time datetime="${escapeHtml(article.date)}">${escapeHtml(formatDate(article.date))}</time><span>${readingTime} min read</span></div></div></header>
      <figure class="container blog-featured-image"><img src="${escapeHtml(article.featuredImage)}" width="${escapeHtml(article.imageWidth)}" height="${escapeHtml(article.imageHeight)}" decoding="async" alt="${escapeHtml(article.imageAlt)}"></figure>
      <div class="container blog-article-body">
        ${renderMarkdown(article.body)}
      </div>
    </article>
    <section class="final-cta"><div class="container"><div><span class="eyebrow">Apply it to your business</span><h2>Turn these ideas into a customized Digital Marketing Plan.</h2></div><a class="button" data-booking href="/contact#consultation">Book a Free Consultation Call</a></div></section>
  </main>
  ${sharedFooter()}
  <script src="/assets/site.js" defer></script>
</body>
</html>
`;
}

await fs.mkdir(contentDirectory, { recursive: true });
await fs.rm(articleOutputDirectory, { recursive: true, force: true });
await fs.mkdir(articleOutputDirectory, { recursive: true });

const sourceFiles = (await fs.readdir(contentDirectory))
  .filter((name) => name.endsWith(".md") && name.toLowerCase() !== "readme.md" && !name.startsWith("_"));
const articles = [];

for (const fileName of sourceFiles) {
  const source = await fs.readFile(path.join(contentDirectory, fileName), "utf8");
  const { data, body } = parseFrontMatter(source, fileName);
  if (data.draft?.toLowerCase() === "true") continue;
  const article = { ...data, body };
  validateArticle(article, fileName);
  articles.push(article);
}

articles.sort((a, b) => b.date.localeCompare(a.date));
if (new Set(articles.map((article) => article.slug)).size !== articles.length) throw new Error("Article slugs must be unique.");

await fs.writeFile(listingOutputPath, listingPage(articles), "utf8");
for (const article of articles) {
  await fs.writeFile(path.join(articleOutputDirectory, `${article.slug}.html`), articlePage(article), "utf8");
}
console.log(`Generated blog listing and ${articles.length} published article page(s).`);
