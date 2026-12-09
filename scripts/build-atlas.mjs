import { readFileSync, writeFileSync } from "node:fs";

const index = JSON.parse(readFileSync("public/static/contentIndex.json", "utf8"));
const normalize = text => text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const pages = Object.entries(index).filter(([slug]) => !slug.startsWith("tags/"));
function notePath(name) {
  const requested = normalize(name);
  const entry = pages.find(([slug]) => {
    const base = normalize(slug.split("/").pop());
    return base === requested || (/^chapter \d+$/.test(requested) && base.startsWith(requested + " "));
  });
  if (!entry) throw new Error("Missing study note: " + name);
  return "/" + entry[0].split("/").map(encodeURIComponent).join("/");
}
const nodes = [
 [
  "jiva",
  "Jīva",
  "Soul",
  "What makes something alive?",
  "The mark of a soul is upayoga, the presence of knowing or perceiving. Chapters 2–4 explore embodied lives, from the smallest living beings to the inhabitants of the heavens.",
  "2.8",
  "Jiva"
 ],
 [
  "ajiva",
  "Ajīva",
  "Non-soul",
  "What can interact with a soul?",
  "Matter is one kind of non-soul substance. Jain accounts of karma depend on that distinction: a soul can bind subtle matter, while space and the media of motion and rest have other roles.",
  "5.1–3",
  "Ajiva"
 ],
 [
  "asrava",
  "Āsrava",
  "Influx",
  "How does karma enter?",
  "Activity of body, speech and mind is called yoga. The text identifies this activity as the channel of karmic influx. The next question is what makes incoming matter bind to the soul.",
  "6.1–2",
  "Asrava"
 ],
 [
  "bandha",
  "Bandha",
  "Bondage",
  "What makes karma bind?",
  "A soul affected by passions takes up matter fit to become karma. The text distinguishes the arrival of karma from its binding, and names passions among the conditions of bondage.",
  "8.1–2",
  "Bandha"
 ],
 [
  "samvara",
  "Saṃvara",
  "Stoppage",
  "How can influx cease?",
  "Saṃvara is the checking of karmic influx. Care in action, restraint and conduct belong here. This explains why the ethics of daily activity matters to the text’s account of liberation.",
  "9.1–2",
  "Samvara"
 ],
 [
  "nirjara",
  "Nirjarā",
  "Shedding",
  "What happens to bound karma?",
  "Nirjarā is the shedding of karma already bound to the soul. Chapter 9 draws attention to austerity, which contributes both to checking influx and to shedding accumulated karma.",
  "9.3",
  "Nirjara"
 ],
 [
  "moksha",
  "Mokṣa",
  "Liberation",
  "When is a soul liberated?",
  "Liberation is complete freedom from karma. The text brings two threads together here: the causes of further bondage cease, and the karma already bound falls away.",
  "10.2",
  "Moksha"
 ],
 [
  "yoga",
  "Yoga",
  "Activity",
  "Which activities allow influx?",
  "Here yoga means the activity of body, speech and mind. This technical sense makes the opening of chapter 6 a bridge between the soul and the account of karma.",
  "6.1–2",
  "Chapter 6"
 ],
 [
  "tapas",
  "Tapas",
  "Austerity",
  "Why does chapter 9 discuss austerity?",
  "Austerity has two roles in the argument. It can help restrain fresh influx and bring about the shedding of bound karma.",
  "9.2–3",
  "Chapter 9"
 ],
 [
  "path",
  "Ratnatraya",
  "Three jewels",
  "What is the path to liberation?",
  "The opening sūtra places right faith, right knowledge and right conduct together. The second relates right faith to apprehending the realities that the text goes on to enumerate.",
  "1.1–4",
  "Chapter 1"
 ]
];
const edges = [
 [
  "jiva",
  "acts through",
  "yoga",
  "6.1",
  "is activity of"
 ],
 [
  "yoga",
  "allows",
  "asrava",
  "6.1–2",
  "arises through"
 ],
 [
  "asrava",
  "can lead to",
  "bandha",
  "6.2 · 8.1–2",
  "can follow"
 ],
 [
  "ajiva",
  "includes matter bound in",
  "bandha",
  "5.1 · 8.2",
  "involves matter within"
 ],
 [
  "bandha",
  "binds karma to",
  "jiva",
  "8.2",
  "can undergo"
 ],
 [
  "samvara",
  "checks",
  "asrava",
  "9.1",
  "is checked by"
 ],
 [
  "nirjara",
  "sheds karma held in",
  "bandha",
  "9.3 · 10.2",
  "is diminished through"
 ],
 [
  "tapas",
  "supports",
  "samvara",
  "9.2–3",
  "is supported by"
 ],
 [
  "tapas",
  "supports",
  "nirjara",
  "9.3",
  "is supported by"
 ],
 [
  "nirjara",
  "when complete, contributes to",
  "moksha",
  "10.2",
  "requires complete"
 ],
 [
  "path",
  "leads to",
  "moksha",
  "1.1",
  "is reached through"
 ],
 [
  "moksha",
  "is liberation of",
  "jiva",
  "10.2",
  "can attain"
 ]
];
const chapters = ["Faith and knowledge", "The soul", "Lower realms and the human world", "Celestial beings", "Substances", "Influx", "Vows and conduct", "Bondage", "Stoppage and shedding", "Liberation"];
const chapterLinks = chapters.map((title, i) => {
  const number = i + 1;
  return '<a class="chapter" href="' + notePath("Chapter " + number) + '"><span>' + String(number).padStart(2, "0") + '</span><b>' + title + '</b><i aria-hidden="true">↗</i></a>';
});
const atlas = readFileSync("scripts/atlas.html", "utf8")
  .replace("__CHAPTERS__", chapterLinks.join("\n"))
  .replace("__NODES__", JSON.stringify(nodes.map(node => [...node.slice(0,-1), notePath(node.at(-1))])))
  .replace("__EDGES__", JSON.stringify(edges));
writeFileSync("public/index.html", atlas);
for (const [slug] of pages) {
  if (slug.toLowerCase() === "home") writeFileSync("public/" + slug + ".html", atlas);
}
