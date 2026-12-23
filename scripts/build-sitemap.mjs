/* build-sitemap.mjs — generates public/sitemap.xml from src/pages.
   Runs automatically before every `astro build` via the "prebuild" hook.
   Why not @astrojs/sitemap: zero new dependencies, and the route set is a
   plain directory walk (output:'static', every page is an index.astro under
   src/pages — note: writing a glob with star-star-slash inside a block comment
   terminates the comment, which is why this sentence is spelled out).
   Excludes the API route (server-rendered, not a document) and any draft dir.
   lastmod = latest git commit date across the page file and its backing data
   files (falling back to filesystem mtime if git is unavailable or the file
   is untracked), so unchanged pages keep stable dates across checkouts while
   data-driven updates (e.g. fairs_final.json, editorial/*.md) are reflected. */
import { execFileSync } from 'node:child_process';
import { readdir, stat, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const PAGES = join(ROOT, 'src', 'pages');
const SITE_URL = 'https://chinafactoryhost.com';
const SKIP_DIRS = new Set(['api', 'prototypes']); // server routes / non-published drafts

// Extra data-file dependencies for data-driven routes (POSIX paths relative to repo root).
const ROUTE_DATA_DEPS = {
  '/china-trade-fairs/': [
    'src/data/trade-fairs/fairs_final.json',
    'src/data/trade-fairs/directory.mjs',
  ],
  '/guides/chinese-calendar/': ['src/data/china-calendar.json'],
  '/guides/china-factory-visit-glossary/': ['src/data/factory-visit-glossary.mjs'],
  '/guides/': ['src/data/guide-navigation.json'],
  '/destinations/': ['src/data/destination-directory.ts'],
  '/industries/': ['src/data/industry-directory.ts'],
  '/tools/china-manufacturing-hub-finder/': [
    'src/data/manufacturing-hubs.ts',
    'src/data/hub-finder-editorial.ts',
    'src/data/hub-sources.ts',
    'src/data/sourcing-products.ts',
  ],
  '/tools/factory-visit-scorecard/': ['src/data/supplier-comparison.mjs'],
};

function loadGitDates() {
  const dates = new Map();
  try {
    const out = execFileSync(
      'git',
      ['log', '--format=%x00%cs', '--name-only'],
      { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 },
    );
    let currentDate = '';
    for (const rawLine of out.split(/\r?\n/)) {
      if (!rawLine) continue;
      if (rawLine.charCodeAt(0) === 0) {
        currentDate = rawLine.slice(1).trim();
        continue;
      }
      if (currentDate && !dates.has(rawLine)) {
        dates.set(rawLine, currentDate);
      }
    }
  } catch {
    // No git binary or shallow/tarball deploy without .git — fall back to mtime.
  }
  return dates;
}

async function fileDate(relPosix, gitDates) {
  const fromGit = gitDates.get(relPosix);
  if (fromGit) return fromGit;
  const full = join(ROOT, ...relPosix.split('/'));
  if (!existsSync(full)) return '';
  return (await stat(full)).mtime.toISOString().slice(0, 10);
}

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const urls = [];
  for (const e of entries) {
    if (e.name.startsWith('_') || e.name.startsWith('.')) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      urls.push(...(await walk(full)));
    } else if (e.name === 'index.astro') {
      urls.push(full);
    }
  }
  return urls;
}

const gitDates = loadGitDates();
const files = await walk(PAGES);

const entries = [];
for (const file of files) {
  const relFromPages = relative(PAGES, file);
  // toPosix first: on Windows `sep` is '\', and the split('index.astro') prefix
  // already carries a trailing separator — appending another gave "path//".
  const dir = relFromPages.split('index.astro')[0].split(sep).join('/');
  const urlPath = dir === '' ? '/' : '/' + dir;
  const pageRelPosix = relative(ROOT, file).split(sep).join('/');

  const deps = [pageRelPosix, ...(ROUTE_DATA_DEPS[urlPath] ?? [])];
  // Editorial markdown backing /guides/<slug>/, /destinations/<slug>/, /industries/<slug>/
  const slugMatch = urlPath.match(/^\/(?:guides|destinations|industries)\/([^/]+)\/$/);
  if (slugMatch) {
    const mdRel = `src/data/editorial/${slugMatch[1]}.md`;
    if (existsSync(join(ROOT, ...mdRel.split('/')))) deps.push(mdRel);
  }

  let latest = '';
  for (const dep of deps) {
    const d = await fileDate(dep, gitDates);
    if (d && d > latest) latest = d;
  }
  entries.push({ urlPath, lastmod: latest });
}

entries.sort((a, b) => a.urlPath.localeCompare(b.urlPath));

const rows = entries.map(
  ({ urlPath, lastmod }) =>
    `  <url>\n    <loc>${SITE_URL}${urlPath}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`,
);

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join(
  '\n',
)}\n</urlset>\n`;

await mkdir(join(ROOT, 'public'), { recursive: true });
await writeFile(join(ROOT, 'public', 'sitemap.xml'), xml, 'utf8');
console.log(`sitemap: wrote ${rows.length} urls to public/sitemap.xml`);
