/**
 * Last step of `npm run build`: makes sure the finished site names one address, and only one.
 *
 * The address is written in several places: each page's canonical link and link-preview tags, the
 * structured data, the sitemap, robots.txt, the app's own code, and the CNAME file that tells GitHub
 * Pages which address to serve the site on. If one of them names a different address, search engines
 * and shared links are sent somewhere that is not this site. If CNAME is missing from what gets
 * published, GitHub takes the site off its address altogether.
 *
 * CNAME is the reference: it is the address the site is actually served on. Everything else has to
 * agree with it, or the build stops here instead of producing something that would be published.
 *
 * It also checks that every address listed in the sitemap is a page the build contains, so the
 * sitemap never sends a search engine to a redirect or to a page that is not there.
 */
import fs from 'node:fs';
import path from 'node:path';

const distBrowserDir = path.resolve('dist/mindkatha-app-ng/browser');
const cnamePath = path.join(distBrowserDir, 'CNAME');

function stop(lines) {
  console.error('\nError: the site address check failed.');
  for (const line of lines) console.error(`  - ${line}`);
  console.error('Nothing should be published from this build.\n');
  process.exit(1);
}

if (!fs.existsSync(cnamePath)) {
  stop([`CNAME is missing from ${distBrowserDir}. src/CNAME must exist and be listed under "assets" in angular.json.`]);
}

const siteAddress = fs.readFileSync(cnamePath, 'utf8').trim().toLowerCase();
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(siteAddress)) {
  stop([`CNAME should hold one address and nothing else (for example mindkatha.com). It holds: "${siteAddress}"`]);
}

// The address used in a link: https://mindkatha.<anything>, with or without www.
const AS_LINK = /https?:\/\/(?:www\.)?(mindkatha\.[a-z0-9-]+(?:\.[a-z0-9-]+)*)/gi;
// The address written out in text, as in a page title: "MindKatha (mindkatha.in)".
const WRITTEN_OUT = /\bmindkatha\.(?:co\.in|com|in|org|net|co|info|io|app)\b/gi;
const TEXT_FILE = /\.(html|js|css|xml|txt|json)$/;

function filesUnder(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(full) : [full];
  });
}

const problems = [];
let checked = 0;

for (const file of filesUnder(distBrowserDir)) {
  if (!TEXT_FILE.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  const named = new Set([
    ...Array.from(text.matchAll(AS_LINK), (match) => match[1].toLowerCase()),
    ...Array.from(text.matchAll(WRITTEN_OUT), (match) => match[0].toLowerCase())
  ]);
  checked += 1;
  for (const address of named) {
    if (address !== siteAddress) problems.push(`${path.relative(distBrowserDir, file)} names ${address}`);
  }
}

if (problems.length > 0) {
  stop([`CNAME says the site is served on ${siteAddress}, but:`, ...problems]);
}

// GitHub Pages answers /services directly only if services.html exists. With just services/index.html
// it redirects to /services/ first, and with neither it answers "not found".
const sitemapPath = path.join(distBrowserDir, 'sitemap.xml');
if (!fs.existsSync(sitemapPath)) {
  stop([`sitemap.xml is missing from ${distBrowserDir}.`]);
}
const listed = Array.from(fs.readFileSync(sitemapPath, 'utf8').matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g), (match) => match[1]);
if (listed.length === 0) {
  stop(['sitemap.xml lists no addresses.']);
}
const withoutPage = listed.filter((address) => {
  const pagePath = new URL(address).pathname.replace(/^\/+|\/+$/g, '');
  return !fs.existsSync(path.join(distBrowserDir, pagePath === '' ? 'index.html' : `${pagePath}.html`));
});
if (withoutPage.length > 0) {
  stop([
    'The sitemap lists addresses that have no page in the build:',
    ...withoutPage,
    'Add the route to scripts/prerender-routes.mjs, or take the address out of src/sitemap.xml.'
  ]);
}

console.log(
  `Address check passed: ${checked} files, all naming ${siteAddress} (the address in CNAME); ` +
    `all ${listed.length} sitemap addresses have their page`
);
