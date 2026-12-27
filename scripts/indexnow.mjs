/**
 * Tells Bing, Yandex, Naver and other IndexNow search engines which pages are new or changed, so
 * they come and look. (Google doesn't take part: it uses the sitemap in Search Console.)
 *
 *   node scripts/indexnow.mjs                 every page in the live sitemap
 *   node scripts/indexnow.mjs /shop/tinny-hunter /shop   just these
 *
 * The key isn't a secret: search engines read it at /bc5863e8665216f061b85ecb84035792.txt to see that we own the site.
 */
const HOST = "knc404.com";
const KEY = "bc5863e8665216f061b85ecb84035792";

const pages = process.argv.slice(2);
const urls = pages.length
  ? pages.map((p) => new URL(p, `https://${HOST}`).href)
  : [...(await (await fetch(`https://${HOST}/sitemap.xml`)).text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urls.length) throw new Error("No pages found: is the site live at this address?");
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: HOST, key: KEY, urlList: urls }),
});
console.log(`${urls.length} pages sent: ${res.status} ${res.status === 200 || res.status === 202 ? "accepted" : await res.text()}`);
