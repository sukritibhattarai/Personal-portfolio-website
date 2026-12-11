# Publishing blog articles with Codex

Ask Codex to create a new Markdown file in this folder using the template below, then review and publish the website. The build automatically creates the listing card, article page, canonical URL and sitemap entry.

```md
---
title: "Article title shown to readers"
slug: "short-seo-friendly-url"
description: "A concise summary shown on the blog card and article page."
date: "2026-12-11"
author: "Sukriti Bhattarai"
featuredImage: "/assets/article-image.jpg"
imageAlt: "A useful description of the featured image"
imageWidth: "1400"
imageHeight: "800"
seoTitle: "Unique SEO Title | Digital Sukriti Aura"
metaDescription: "A compelling, unique description for search results."
draft: "false"
---

Opening paragraph for the article.

## First section heading

Article text can use **bold text** and [helpful links](https://example.com).

- List item one
- List item two

> A useful highlighted takeaway.
```

Set `draft: "true"` to keep an article out of the website and sitemap. Published articles require every field shown above and a featured image in `dist/assets/` (referenced as `/assets/filename.jpg`) or an HTTPS image URL.
