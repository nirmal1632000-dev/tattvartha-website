import { buildReader, references, verseUrl } from "./sutra-reader.mjs";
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
  ],
  [
    "knowledge",
    "Jñāna",
    "Knowledge",
    "Does knowing always mean perceiving directly?",
    "The text names five kinds of knowledge. It then distinguishes the first two, sensory and scriptural knowledge, from the remaining three on the question of directness.",
    "1.9–12",
    "Chapter 1"
  ],
  [
    "worldly",
    "Saṃsārin",
    "Worldly soul",
    "How can a celestial being still be in saṃsāra?",
    "The text divides souls into those within rebirth and those liberated. Birth among celestial or infernal beings belongs to its account of embodied existence.",
    "2.10 · 2.34",
    "Chapter 2"
  ],
  [
    "infernal",
    "Nāraka",
    "Infernal being",
    "What characterizes the lower realms?",
    "Chapter 3 introduces seven levels below, then describes the beings who inhabit them. Sūtra 3.4 draws attention to suffering they cause one another.",
    "3.1–4",
    "Chapter 3"
  ],
  [
    "celestial",
    "Deva",
    "Celestial being",
    "How does the text classify celestial life?",
    "The opening of chapter 4 divides celestial beings into four groups. Chapter 2 has already placed celestial birth alongside infernal birth as a distinct mode of arising.",
    "4.1 · 2.34",
    "Chapter 4"
  ],
  [
    "vow",
    "Vrata",
    "Vow",
    "What does taking a vow involve?",
    "Five abstentions define the vow, beginning with abstention from injury. The next sūtra distinguishes partial and complete observance. Later, the text returns to define each of the five acts.",
    "7.1–2",
    "Chapter 7"
  ],
  [
    "injury",
    "Hiṃsā",
    "Injury",
    "How does activity enter the definition of injury?",
    "The text connects injury to the taking of vitalities through activity marked by carelessness. This gives the earlier account of bodily, verbal and mental activity a concrete ethical use.",
    "7.13",
    "Chapter 7"
  ],
  [
    "matter",
    "Pudgala",
    "Matter",
    "Which features distinguish matter?",
    "Touch, taste, smell and colour characterize matter. Chapter 8 narrows the question to the matter that a soul affected by passion takes up as karma.",
    "5.23 · 8.2",
    "Chapter 5"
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
  ],
  [
    "knowledge",
    "is one component, when right, of",
    "path",
    "1.1 · 1.9",
    "includes the right form of"
  ],
  [
    "worldly",
    "is one condition of",
    "jiva",
    "2.10",
    "may exist as"
  ],
  [
    "worldly",
    "may be born as",
    "infernal",
    "2.34 · 3.3",
    "is a form of"
  ],
  [
    "worldly",
    "may be born as",
    "celestial",
    "2.34 · 4.1",
    "is a form of"
  ],
  [
    "vow",
    "requires abstention from",
    "injury",
    "7.1 · 7.13",
    "is renounced through"
  ],
  [
    "injury",
    "involves careless",
    "yoga",
    "7.13 · 6.1",
    "when careless, can figure in"
  ],
  [
    "matter",
    "belongs to",
    "ajiva",
    "5.1",
    "includes"
  ],
  [
    "bandha",
    "involves uptake of",
    "matter",
    "8.2",
    "can be taken up in"
  ]
];
const chapters = ["Faith and knowledge", "The soul", "Lower realms and the human world", "Celestial beings", "Substances", "Influx", "Vows and conduct", "Bondage", "Stoppage and shedding", "Liberation"];
const corpus = JSON.parse(readFileSync("scripts/sanskrit.json", "utf8"));
buildReader(corpus, chapters, nodes, edges, notePath);
const excerpts = {};
for (const entry of [...nodes.map(node => node[5]), ...edges.map(edge => edge[3])]) {
  excerpts[entry] = references(entry).map(id => ({id, text: corpus.verses[id], url: verseUrl(id)}));
}
const chapterLinks = chapters.map((title, i) => {
  const number = i + 1;
  return '<a class="chapter" href="' + ("/sutras/" + number) + '"><span>' + String(number).padStart(2, "0") + '</span><b>' + title + '</b><i aria-hidden="true">↗</i></a>';
});
const atlas = readFileSync("scripts/atlas.html", "utf8")
  .replace("__CHAPTERS__", chapterLinks.join("\n"))
  .replace("__NODES__", JSON.stringify(nodes.map(node => [...node.slice(0,-1), notePath(node.at(-1))])))
  .replace("__EDGES__", JSON.stringify(edges))
  .replace("__EXCERPTS__", JSON.stringify(excerpts));
writeFileSync("public/index.html", atlas);
for (const [slug] of pages) {
  if (slug.toLowerCase() === "home") writeFileSync("public/" + slug + ".html", atlas);
}
