// Writes crawler-readable static HTML for content routes after `vite build`.
// Each file is the normal SPA shell with route-specific <title>, description
// and the page's text inside #root; React replaces it on load. Vercel/Netlify
// serve these files before the SPA rewrite, so ad reviewers and search engines
// see real content without executing JavaScript.
import fs from "node:fs";
import path from "node:path";

const DIST = path.resolve(process.cwd(), "dist");
const site = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "src/content/site.json"), "utf8"));
const SITE_URL = (process.env.VITE_SITE_URL || "").replace(/\/$/, "");
const CONTACT_EMAIL = (process.env.VITE_CONTACT_EMAIL || "").trim();
const BUILD_DATE = new Date().toISOString().slice(0, 10);

// Organization + WebSite structured data shared by every page (needs absolute URLs).
const jsonLd = () => {
  const org = {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: "WatchWise",
    url: `${SITE_URL}/`,
    logo: { "@type": "ImageObject", url: `${SITE_URL}/logo-512.png`, width: 512, height: 279 },
    description: site.about.description,
    sameAs: ["https://eioverse.com", "https://github.com/eyadismail133/WatchWise-frontend"],
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer support",
      url: `${SITE_URL}/contact`,
      availableLanguage: ["English"],
      ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
    },
    ...(CONTACT_EMAIL ? { email: CONTACT_EMAIL } : {}),
  };
  const webSite = {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: "WatchWise",
    url: `${SITE_URL}/`,
    description:
      "Movie and TV discovery with AI recommendations, trailers, cast and crew, episode ratings and where-to-watch information.",
    publisher: { "@id": `${SITE_URL}/#organization` },
    inLanguage: "en",
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  };
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": [org, webSite] })}</script>`;
};

const shell = fs
  .readFileSync(path.join(DIST, "index.html"), "utf8")
  .replace("<!--jsonld-->", SITE_URL ? jsonLd() : "");

if (!shell.includes("<!--ssg-start-->") || !shell.includes("<!--ssg-end-->")) {
  console.error("FAIL: dist/index.html is missing the <!--ssg-start--> / <!--ssg-end--> markers.");
  process.exit(1);
}

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const NAV =
  '<nav><a href="/">Home</a> · <a href="/discover">Discover</a> · <a href="/calendar">Release calendar</a> · <a href="/guides">Guides</a> · <a href="/about">About</a> · <a href="/faq">FAQ</a> · <a href="/contact">Contact</a> · <a href="/privacy-policy">Privacy policy</a> · <a href="/terms-of-service">Terms</a></nav>';
const wrap = (inner) =>
  `<main data-ssg style="max-width:48rem;margin:0 auto;padding:3rem 1rem;font-family:system-ui,sans-serif;color:#f5f5f5;background:#0a0a0f;line-height:1.7">${inner}${NAV}</main>`;
const sections = (list) =>
  list.map((s) => `<section><h2>${esc(s.heading)}</h2>${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}</section>`).join("");

const routes = [
  {
    path: "/about",
    title: site.about.title,
    description: site.about.description,
    body: `<h1>${esc(site.about.title)}</h1><p>${esc(site.about.description)}</p>${sections(site.about.sections)}`,
  },
  {
    path: "/privacy-policy",
    title: site.privacy.title,
    description: site.privacy.description,
    body: `<h1>${esc(site.privacy.title)}</h1><p>Last updated ${esc(site.privacy.updated)}</p>${sections(site.privacy.sections)}`,
  },
  {
    path: "/faq",
    title: site.faq.title,
    description: site.faq.description,
    body: `<h1>${esc(site.faq.title)}</h1>${site.faq.items.map((i) => `<h2>${esc(i.q)}</h2><p>${esc(i.a)}</p>`).join("")}`,
  },
  {
    path: "/guides",
    title: "Guides",
    description: "Practical guides to choosing what to watch: moods, genres, hidden gems, streaming filters and better watchlists.",
    body: `<h1>Watch smarter: WatchWise guides</h1><ul>${site.guides
      .map((g) => `<li><a href="/guides/${g.slug}">${esc(g.title)}</a> — ${esc(g.description)}</li>`)
      .join("")}</ul>`,
  },
  ...site.guides.map((g) => ({
    path: `/guides/${g.slug}`,
    title: g.title,
    description: g.description,
    body: `<article><h1>${esc(g.title)}</h1><p>${esc(g.description)}</p>${sections(g.sections)}</article>`,
  })),
  {
    path: "/contact",
    title: "Contact",
    description: "Contact the WatchWise team about your account, privacy requests, incorrect information or partnerships.",
    body:
      "<h1>Contact WatchWise</h1><p>Questions, feedback, privacy requests and bug reports are welcome." +
      (CONTACT_EMAIL ? ` Email <a href="mailto:${esc(CONTACT_EMAIL)}">${esc(CONTACT_EMAIL)}</a>.` : "") +
      " Bugs can be reported on GitHub at github.com/eyadismail133/WatchWise-frontend/issues. For wrong title details, edit the entry on The Movie Database (themoviedb.org); changes appear on WatchWise automatically.</p>",
  },
  {
    path: "/calendar",
    title: "Release calendar",
    description: "See which movies open in theaters near you and which TV shows air new episodes this week.",
    body: "<h1>Release calendar</h1><p>Browse theatrical movie releases for your country and TV shows with new episodes, week by week, with trailers, ratings and where to watch.</p>",
  },
  {
    path: "/discover",
    title: "Discover movies & TV",
    description: "Filter movies and TV shows by genre, decade, rating, runtime, language and streaming service, or ask the WatchWise AI for one perfect pick.",
    body: "<h1>Discover movies and TV shows</h1><p>Ask the WatchWise AI for one recommendation that fits your mood, or filter the catalog by genre, decade, minimum rating, runtime, original language and the streaming services available in your country.</p>",
  },
];

const unesc = (s) =>
  s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

// Small HTML-to-Markdown converter for the prerendered bodies above (h1/h2, p, ul/li, a).
function toMarkdown(html, pagePath) {
  const abs = (href) => (href.startsWith("/") ? `${SITE_URL}${href}` : href);
  const md = html
    .replace(/<nav>[\s\S]*?<\/nav>/g, "")
    .replace(/<a href="([^"]+)">([\s\S]*?)<\/a>/g, (_m, href, text) => `[${text}](${abs(href)})`)
    .replace(/<h1>([\s\S]*?)<\/h1>/g, "# $1\n\n")
    .replace(/<h2>([\s\S]*?)<\/h2>/g, "## $1\n\n")
    .replace(/<li>([\s\S]*?)<\/li>/g, "- $1\n")
    .replace(/<\/ul>/g, "\n")
    .replace(/<p>([\s\S]*?)<\/p>/g, "$1\n\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const source = SITE_URL ? `\n\n---\nSource: ${SITE_URL}${pagePath}\n` : "\n";
  return unesc(md) + source;
}

// llms.txt (https://llmstxt.org): a Markdown map of the site for AI tools.
function llmsTxt() {
  const link = (p, title, desc) => `- [${title}](${SITE_URL}${p === "/" ? "/index.md" : `${p}.md`}): ${desc}`;
  const byPath = Object.fromEntries(routes.map((r) => [r.path, r]));
  const pick = (p) => link(p, byPath[p].title, byPath[p].description);
  return [
    "# WatchWise",
    "",
    `> ${site.about.description}`,
    "",
    "WatchWise is a web app. Title, person and collection pages are rendered in the browser from The Movie Database (TMDB); the pages below are available as Markdown.",
    "",
    "## Pages",
    "",
    link("/", "Home", "What WatchWise does and where to start"),
    pick("/discover"),
    pick("/calendar"),
    pick("/about"),
    pick("/faq"),
    pick("/contact"),
    "",
    "## Guides",
    "",
    pick("/guides"),
    ...site.guides.map((g) => link(`/guides/${g.slug}`, g.title, g.description)),
    "",
    "## Optional",
    "",
    pick("/privacy-policy"),
    `- [Search](${SITE_URL}/search?q=): Search movies, TV shows and people; add the query after \`q=\``,
    "",
  ].join("\n");
}

// Per-page structured data: a WebPage for every page, plus FAQPage on /faq and
// Article on guides, built from the same content as the page text.
function pageLd(r) {
  const url = `${SITE_URL}${r.path}`;
  const isGuide = r.path.startsWith("/guides/");
  const node = {
    "@type": r.path === "/faq" ? ["WebPage", "FAQPage"] : r.path === "/about" ? "AboutPage" : r.path === "/contact" ? "ContactPage" : "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: r.title,
    description: r.description,
    inLanguage: "en",
    isPartOf: { "@id": `${SITE_URL}/#website` },
    publisher: { "@id": `${SITE_URL}/#organization` },
    dateModified: BUILD_DATE,
  };
  if (r.path === "/faq") {
    node.mainEntity = site.faq.items.map((i) => ({
      "@type": "Question",
      name: i.q,
      acceptedAnswer: { "@type": "Answer", text: i.a },
    }));
  }
  const graph = [node];
  if (isGuide) {
    graph.push({
      "@type": "Article",
      headline: r.title,
      description: r.description,
      mainEntityOfPage: { "@id": `${url}#webpage` },
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      dateModified: BUILD_DATE,
    });
  }
  return `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}</script>`;
}

const fullTitle = (t) => `${t} · WatchWise`;
let written = 0;
for (const r of routes) {
  let html = shell
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(fullTitle(r.title))}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/, `$1${esc(r.description)}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${esc(fullTitle(r.title))}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/, `$1${esc(r.description)}$2`)
    .replace(/<!--ssg-start-->[\s\S]*?<!--ssg-end-->/, `<!--ssg-start-->${wrap(r.body)}<!--ssg-end-->`);
  if (SITE_URL) {
    html = html.replace(
      "</head>",
      `  <link rel="canonical" href="${SITE_URL}${r.path}" />\n  ${pageLd(r)}\n  </head>`,
    );
  }
  // "/about" -> dist/about.html. Vercel (cleanUrls), Netlify and vite preview
  // all serve it at the extension-less URL before falling back to the SPA.
  const out = path.join(DIST, `${r.path.replace(/^\//, "")}.html`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
  // Markdown twin ("/about" -> about.md) served to agents that send Accept: text/markdown.
  fs.writeFileSync(out.replace(/\.html$/, ".md"), toMarkdown(r.body, r.path));
  written++;
}

// Home: Markdown twin and canonical link.
const homeBody = shell.match(/<!--ssg-start-->([\s\S]*?)<!--ssg-end-->/)[1];
fs.writeFileSync(path.join(DIST, "index.md"), toMarkdown(homeBody, "/"));
let home = shell;
if (SITE_URL) {
  const homePage = {
    path: "/",
    title: "WatchWise — Find the right movie or show, right now",
    description: shell.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ?? site.about.description,
  };
  home = home.replace("</head>", `  <link rel="canonical" href="${SITE_URL}/" />\n  ${pageLd(homePage)}\n  </head>`);
}
fs.writeFileSync(path.join(DIST, "index.html"), home);

// 404.html: the app shell (React renders its Not Found page) served with a real
// 404 status by public/.htaccess for paths that match no route.
fs.writeFileSync(
  path.join(DIST, "404.html"),
  shell
    .replace(/<title>[\s\S]*?<\/title>/, "<title>Page not found · WatchWise</title>")
    .replace("</head>", '  <meta name="robots" content="noindex" />\n  </head>')
    .replace(
      /<!--ssg-start-->[\s\S]*?<!--ssg-end-->/,
      `<!--ssg-start-->${wrap("<h1>Page not found</h1><p>This page does not exist. Try the links below.</p>")}<!--ssg-end-->`,
    ),
);

if (SITE_URL) {
  const urls = ["/", ...routes.map((r) => r.path)];
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map((u) => `  <url><loc>${SITE_URL}${u}</loc><lastmod>${BUILD_DATE}</lastmod></url>`)
    .join("\n")}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST, "sitemap.xml"), sitemap);
  fs.appendFileSync(path.join(DIST, "robots.txt"), `Sitemap: ${SITE_URL}/sitemap.xml\n`);
  fs.writeFileSync(path.join(DIST, "llms.txt"), llmsTxt());
  // MCP server card describing the backend's public read-only MCP server
  // (WatchWise-backend src/mcp.ts). Written only when the API origin is known.
  const API_URL = (process.env.VITE_BACKEND_URL || "").replace(/\/$/, "");
  if (API_URL) {
    const card = {
      $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
      version: "1.0",
      protocolVersion: "2025-06-18",
      serverInfo: { name: "watchwise", title: "WatchWise", version: "1.0.0" },
      description:
        "Read-only movie and TV discovery tools: search titles, list what is trending and read a title's details (data from TMDB).",
      websiteUrl: `${SITE_URL}/`,
      documentationUrl: `${SITE_URL}/llms.txt`,
      transport: { type: "streamable-http", endpoint: `${API_URL}/api/mcp` },
      capabilities: { tools: { listChanged: false } },
      authentication: { required: false },
      tools: [
        { name: "search_titles", description: "Search movies or TV shows by name." },
        { name: "get_trending", description: "List titles trending today or this week." },
        { name: "get_title_details", description: "Read a title's synopsis, genres, rating, runtime and cast." },
      ],
    };
    const json = `${JSON.stringify(card, null, 2)}\n`;
    fs.mkdirSync(path.join(DIST, ".well-known", "mcp"), { recursive: true });
    fs.writeFileSync(path.join(DIST, ".well-known", "mcp", "server-card.json"), json);
    fs.writeFileSync(path.join(DIST, ".well-known", "mcp.json"), json);
  }
  console.log(`Prerendered ${written} routes, 404.html, Markdown twins, llms.txt and sitemap.xml for ${SITE_URL}`);
} else {
  console.log(`Prerendered ${written} routes (set VITE_SITE_URL to also emit sitemap.xml and canonical links)`);
}
