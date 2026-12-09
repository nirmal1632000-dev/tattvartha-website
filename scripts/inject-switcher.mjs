// Post-build step: inject the view/lens switcher into every built HTML page.
// Reads public/static/contentIndex.json, embeds a compact graph dataset,
// and appends toolbar + overlay styles and the client script before </body>.
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join } from "node:path";

const publicDir = "public";
const indexPath = join(publicDir, "static", "contentIndex.json");
if (!existsSync(indexPath)) {
  console.error(`Missing ${indexPath} - run the Quartz build first.`);
  process.exit(1);
}

const contentIndex = JSON.parse(readFileSync(indexPath, "utf8"));

function lensFor(slug) {
  if (slug.includes("digambara-perspective") || slug.endsWith("pujyapada")) return "digambara";
  if (slug.includes("svetambara-perspective")) return "svetambara";
  if (slug.includes("kanji-swami") || slug.includes("kundakunda") || slug.includes("samaysar")) return "kanji";
  if (slug.includes("three-traditions-compared")) return "compare";
  return "common";
}

const nodes = [];
const links = [];
const seenNode = new Set();
for (const [slug, entry] of Object.entries(contentIndex)) {
  if (slug.startsWith("tags/")) continue;
  if (slug === "index") continue; // folded into home below
  const nodeSlug = slug;
  if (!seenNode.has(nodeSlug)) {
    seenNode.add(nodeSlug);
    nodes.push({ slug: nodeSlug, title: entry.title || nodeSlug, lens: lensFor(nodeSlug) });
  }
}
// Ensure home exists (index.md duplicates Home.md; point "index" links to home)
if (!seenNode.has("home")) {
  nodes.push({ slug: "home", title: "Home", lens: "common" });
}
const nodeSet = new Set(nodes.map((n) => n.slug));
const norm = (s) => (s === "index" ? "home" : s);

for (const [slug, entry] of Object.entries(contentIndex)) {
  const from = norm(slug);
  if (!nodeSet.has(from)) continue;
  for (const toRaw of entry.links || []) {
    const to = norm(toRaw);
    if (!nodeSet.has(to) || to === from) continue;
    links.push([from, to]);
    links.push([to, from]);
  }
}

const data = { nodes, links };

const css = `
<style>
#ts-switcher{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:1000;display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:999px;background:rgba(255,255,255,.92);border:1px solid rgba(15,23,42,.15);box-shadow:0 8px 30px rgba(15,23,42,.18);backdrop-filter:blur(6px);max-width:96vw;flex-wrap:wrap;justify-content:center}
#ts-switcher .ts-group{display:flex;gap:4px}
#ts-switcher .ts-sep{width:1px;height:20px;background:rgba(15,23,42,.2)}
#ts-switcher button{appearance:none;border:1px solid transparent;background:transparent;color:#1f2937;font:600 13px system-ui,sans-serif;padding:5px 11px;border-radius:999px;cursor:pointer}
#ts-switcher button:hover{background:rgba(180,83,9,.12)}
#ts-switcher button.active{background:#b45309;color:#fff}
#ts-graph-overlay{position:fixed;inset:0;z-index:1001;display:none;flex-direction:column;background:rgba(250,248,245,.98);color:#1f2937}
#ts-graph-overlay.open{display:flex}
@media (prefers-color-scheme: dark){#ts-graph-overlay{background:rgba(22,22,24,.98);color:#e5e7eb}#ts-switcher{background:rgba(22,22,24,.92)}#ts-switcher button{color:#e5e7eb}}
.ts-graph-head{display:flex;align-items:center;gap:10px;padding:12px 16px;border-bottom:1px solid rgba(148,163,184,.35)}
.ts-graph-head strong{margin-right:auto;font-size:15px}
.ts-graph-head button{appearance:none;border:1px solid rgba(148,163,184,.5);background:transparent;color:inherit;font:600 13px system-ui,sans-serif;padding:5px 12px;border-radius:999px;cursor:pointer}
.ts-graph-head button:hover{background:rgba(180,83,9,.15)}
.ts-graph-legend{display:flex;gap:14px;flex-wrap:wrap;padding:8px 16px;font-size:12px;opacity:.85}
.ts-graph-legend i{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}
.ts-graph-legend .ts-hint{margin-left:auto;opacity:.7}
#ts-graph-canvas{flex:1;display:block}
</style>`;

const client = readFileSync("scripts/switcher-client.js", "utf8");
const payload = JSON.stringify(data).replace(/</g, "\\u003c");
const script = `<script>\n${client.replace("/*__GRAPH_DATA__*/ null", payload)}\n</script>`;

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".html")) out.push(p);
  }
  return out;
}

let injected = 0, skipped = 0;
for (const file of walk(publicDir)) {
  const html = readFileSync(file, "utf8");
  if (html.includes('http-equiv="refresh"') || !html.includes("</body>") || html.includes('id="ts-switcher"')) {
    skipped++;
    continue;
  }
  const out = html.replace("</body>", `${css}\n${script}\n</body>`);
  writeFileSync(file, out);
  injected++;
}
console.log(`switcher: injected into ${injected} pages, skipped ${skipped} (nodes=${nodes.length}, links=${links.length})`);
