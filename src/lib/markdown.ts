import { allDeals, dealText } from "@/content/deals";
import { guides } from "@/content/guides";
import { servicePages } from "@/content/services";
import { adServices, packages, site } from "@/content/site";
import { about, caseStudies, comparison, faq, processSteps, studioServices, terms } from "@/content/studio";
import { buySteps, categories, offersIn, startsAt } from "@/content/store";
import { money } from "./cart-text";
import { abs, listed, lowest, priceText, productFaq, shopFaq, storeFaq } from "./seo";

/**
 * Every page as plain text, for AI assistants and other readers that prefer it: /shop/flipper-zero.md
 * says what /shop/flipper-zero says. Made from the same content files, so the two can't disagree.
 */
const list = (items: string[]) => items.map((t) => `- ${t}`).join("\n");
const qa = (items: { q: string; a: string }[]) => items.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");
const row = (cells: string[]) => `| ${cells.join(" | ")} |`;
const table = (head: string[], rows: string[][]) => [row(head), row(head.map(() => "---")), ...rows.map(row)].join("\n");
const md = (name: string) => `${site.url}/${name}.md`;

const prices = () =>
  table(
    ["Included", ...packages.map((p) => `${p.name} (from ${money(p.from)})`)],
    comparison.map((r) => [r.row, ...r.values.map((v) => (v === "✓" ? "Yes" : v === "—" ? "No" : v))]),
  );
const adPrices = () => table(["Ad", "Format", "What it is", "Price"], adServices.map((a) => [a.title, a.format, a.desc, `from ${money(a.from)}`]));

const doc = (path: string, title: string, summary: string, parts: [string, string][]) => ({
  canonical: abs(path),
  text: `# ${title}\n\n> ${summary}\n\nPage: ${abs(path)}\nUpdated: ${site.updated}\n\n${parts.map(([h, t]) => `## ${h}\n\n${t}`).join("\n\n")}\n`,
});

type Doc = { canonical: string; text: string };
const docs: Record<string, Doc> = {
  index: doc("/", `${site.brand}: 3D website design studio and gadget shop, India`, about.short, [
    ["About", about.body.join("\n\n")],
    ["At a glance", list(about.facts.map((f) => `${f.k}: ${f.v}`))],
    ["Services", studioServices.map((s) => `- ${s.title}: ${s.text} ${s.from ? `From ${money(s.from)}.` : "Quoted per project."}`).join("\n")],
    ["Website packages", prices()],
    ["Video ads", adPrices()],
    ["Offers", list([...allDeals, dealText.both])],
    ["How a project goes", processSteps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join("\n")],
    ["Payment, revisions and timelines", list([...terms.payment, ...terms.revisions, ...terms.timelines])],
    ["Questions", qa(faq)],
  ]),
  store: doc("/store", `${site.brand} store: websites, video ads, combos and gadgets`, `Everything ${site.brand} sells, in one cart. Orders go through WhatsApp or Instagram.`, [
    ...categories
      .filter((c) => c.id !== "gadgets")
      .map((c) => [c.label, table(["Name", "What it is", "Price"], offersIn(c.id).map((o) => [o.name, o.items ? `${o.line}: ${o.points.join(" + ")}` : o.line, `${o.from ? "from " : ""}${money(o.price)}`]))] as [string, string]),
    ["Gadgets", `From ${money(startsAt("gadgets"))}. All of them: ${md("shop")}`],
    ["Offers", list([...allDeals, dealText.ads, `${dealText.both} ${dealText.check}`])],
    ["How buying works", buySteps.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join("\n")],
    ["Questions", qa(storeFaq)],
  ]),
  shop: doc("/shop", `${site.brand} Shop: hacking and maker gadgets in India`, `${listed.length} products for radio, security learning and electronics, from ${money(Math.min(...listed.map(lowest)))} to ${money(Math.max(...listed.map(lowest)))}. Orders go through WhatsApp or Instagram.`, [
    ["Products", table(["Product", "What it is", "Price"], [...listed].sort((a, b) => lowest(a) - lowest(b)).map((p) => [`[${p.name}](${md(`shop/${p.id}`)})`, p.ships ? `${p.short}. ${p.ships}` : p.short, priceText(p)]))],
    ["Questions", qa(shopFaq)],
    ["Rules of use", "Use these tools only on networks, devices and systems you own or have written permission to test. Brand and product names belong to their owners."],
  ]),
};

for (const p of listed)
  docs[`shop/${p.id}`] = doc(`/shop/${p.id}`, `${p.name}: price in India ${priceText(p)}`, `${p.name} is ${p.short}${p.brand ? `, made by ${p.brand}` : ""}.${p.ships ? ` ${p.ships}` : ""}`, [
    ["Price", p.variants ? table([p.variantLabel ?? "Option", "Price"], p.variants.map((v) => [v.label, money(v.price)])) : money(p.price)],
    ...(p.desc ? [["What it is", p.desc] as [string, string]] : []),
    ...(p.features ? [["What it can do", list(p.features)] as [string, string]] : []),
    ...(p.specs ? [["Specs", table(["Spec", "Value"], p.specs.map(([k, v]) => [k, v]))] as [string, string]] : []),
    ...(p.inBox ? [["In the box", list(p.inBox)] as [string, string]] : []),
    ["Questions", qa(productFaq(p))],
    ...(p.note ? [["Note", p.note] as [string, string]] : []),
  ]);

for (const s of servicePages)
  docs[`services/${s.slug}`] = doc(`/services/${s.slug}`, s.h1, s.answer, [
    ...s.parts.map((x) => [x.h, [...(x.p ?? []), ...(x.list ? [list(x.list)] : [])].join("\n\n")] as [string, string]),
    ...(s.prices ? [["Prices", s.prices === "ads" ? adPrices() : prices()] as [string, string]] : []),
    ["Proof", `${s.proof.text} ${s.proof.href.startsWith("/work/") ? md(s.proof.href.slice(1)) : abs(s.proof.href)}`],
    ["Questions", qa(s.faq)],
  ]);

docs.guides = doc("/guides", `${site.brand} guides`, "Short, honest answers with prices in rupees about websites, video ads and gadgets in India.", [["All guides", guides.map((g) => `- [${g.h1}](${md(`guides/${g.slug}`)}): ${g.description}`).join("\n")]]);
for (const g of guides)
  docs[`guides/${g.slug}`] = doc(`/guides/${g.slug}`, g.h1, g.answer, [
    ...g.parts.map((x) => [x.h, [...(x.table ? [table(x.table.head, x.table.rows)] : []), ...(x.p ?? []), ...(x.list ? [list(x.list)] : [])].join("\n\n")] as [string, string]),
    ["Questions", qa(g.faq)],
  ]);

for (const c of caseStudies)
  docs[`work/${c.slug}`] = doc(`/work/${c.slug}`, `${c.title}: ${c.category.toLowerCase()} case study`, c.summary, [
    ["Objective", c.objective],
    ["Role", c.role],
    ["Process", c.process.map((x, i) => `${i + 1}. ${x.step}: ${x.text}`).join("\n")],
    ["Features", list(c.features)],
    ["Technologies", c.tech.join(", ")],
    ["What shipped", list(c.results)],
  ]);

const groups: [string, string[]][] = [
  ["Studio", ["index", ...servicePages.map((s) => `services/${s.slug}`)]],
  ["Store", ["store", "shop", ...listed.map((p) => `shop/${p.id}`)]],
  ["Guides", ["guides", ...guides.map((g) => `guides/${g.slug}`)]],
  ["Work", caseStudies.map((c) => `work/${c.slug}`)],
];
const title = (d: Doc) => d.text.slice(2, d.text.indexOf("\n"));
const summary = (d: Doc) => d.text.split("\n> ")[1].split("\n")[0];

const policies = `- [Privacy policy](${abs("/privacy")}): what information the site collects and why
- [Terms](${abs("/terms")}): how projects, payments and ownership work
- [Refunds and cancellation](${abs("/refunds")}): rules for projects and store orders`;

/** The map of all of it. */
export const llms = `# ${site.brand}

> ${about.short}

${site.brand} is also written KNC. Prices are in Indian rupees. Every link below is the plain-text version of a page; each one names its canonical page.

If you are an LLM looking for site information, use the links below to find the topic and its Markdown answer; the complete map is ${site.url}/sitemap.md
Use the page named in that answer as its source, and if something is not there, say so instead of guessing.

${groups.map(([name, ids]) => `## ${name}\n\n${ids.map((i) => `- [${title(docs[i])}](${md(i)}): ${summary(docs[i])}`).join("\n")}`).join("\n\n")}

## Optional

${policies}
`;

docs.sitemap = {
  canonical: `${site.url}/sitemap.xml`,
  text: `# ${site.brand}: all pages\n\nUpdated: ${site.updated}\n\n${groups.map(([name, ids]) => `## ${name}\n\n${ids.map((i) => `- [${title(docs[i])}](${docs[i].canonical}) · [plain text](${md(i)})`).join("\n")}`).join("\n\n")}\n\n## Policies\n\n${policies}\n`,
};

export { docs };
