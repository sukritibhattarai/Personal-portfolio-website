import { promises as fs } from "node:fs";
import path from "node:path";

const siteOrigin = "https://www.sukritibhattarai.com.np";
const outputDirectory = path.resolve("dist");
const excludedDirectories = new Set(["admin", "api", "internal", "private"]);

async function findHtmlFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = await Promise.all(entries.map(async (entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return findHtmlFiles(fullPath);
    return entry.isFile() && entry.name.endsWith(".html") ? [fullPath] : [];
  }));
  return files.flat();
}

function isNoIndex(html) {
  return /<meta\s+[^>]*name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(html)
    || /<meta\s+[^>]*content=["'][^"']*noindex[^"']*["'][^>]*name=["']robots["']/i.test(html);
}

function canonicalUrl(html) {
  const match = html.match(/<link\s+[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
    || html.match(/<link\s+[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
  if (!match) return null;
  const url = new URL(match[1], siteOrigin);
  return url.origin === siteOrigin ? url.href : null;
}

function pageUrl(filePath) {
  const relativePath = path.relative(outputDirectory, filePath).split(path.sep).join("/");
  const segments = relativePath.split("/");
  if (segments.some((segment) => excludedDirectories.has(segment.toLowerCase()))) return null;

  if (relativePath === "index.html") return `${siteOrigin}/`;
  if (relativePath.endsWith("/index.html")) {
    return `${siteOrigin}/${relativePath.slice(0, -"index.html".length)}`;
  }
  return `${siteOrigin}/${relativePath}`;
}

function escapeXml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

const htmlFiles = await findHtmlFiles(outputDirectory);
const urls = [];

for (const filePath of htmlFiles) {
  const html = await fs.readFile(filePath, "utf8");
  if (isNoIndex(html)) continue;
  const url = canonicalUrl(html) || pageUrl(filePath);
  if (url) urls.push(url);
}

const uniqueUrls = [...new Set(urls)].sort((a, b) => {
  if (a === `${siteOrigin}/`) return -1;
  if (b === `${siteOrigin}/`) return 1;
  return a.localeCompare(b);
});

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...uniqueUrls.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`),
  "</urlset>",
  ""
].join("\n");

await fs.writeFile(path.join(outputDirectory, "sitemap.xml"), sitemap, "utf8");
console.log(`Generated sitemap.xml with ${uniqueUrls.length} public URLs.`);
