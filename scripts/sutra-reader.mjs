import { devanagari } from "./devanagari.mjs";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";

export function references(label) {
  return label.split(" · ").flatMap(part => {
    const match = /^(\d+)\.(\d+)(?:–(\d+))?$/.exec(part);
    if (!match) throw new Error("Invalid reference " + part);
    const [, chapter, first, last = first] = match;
    return Array.from({length: Number(last) - Number(first) + 1}, (_, i) => chapter + "." + (Number(first) + i));
  });
}
export function verseUrl(id) {
  return "/sutras/" + id.split(".")[0] + "#s" + id;
}
const glosses = {
  "1.1":"Read the three qualities together. The singular mokṣamārgaḥ names one path. In §4–5 of the commentary, Pūjyapāda stresses their conjunction and applies ‘right’ to each member.",
  "1.2":"The text now asks what makes seeing or trusting ‘right’. Its answer turns on confidence in the realities, which 1.4 names.",
  "1.4":"This compact list supplies the seven entry points to the atlas. Later chapters return to individual terms and define them.",
  "2.8":"Upayoga, the exercise of awareness, is the distinguishing mark under discussion. The next sūtra divides it further.",
  "3.4":"Read with 3.3. The subjects are beings in the lower realms, and the suffering described here arises through their dealings with one another.",
  "4.1":"The chapter begins with a classification of celestial beings. Compare 2.34, which places them within the account of birth.",
  "5.1":"Dharma and adharma here name substances associated with motion and rest. Space and matter complete this list of non-soul extended substances.",
  "5.21":"The short phrase parasparopagraha describes the mutual assistance living beings give one another.",
  "6.1":"Yoga here groups three kinds of activity: bodily, verbal and mental.",
  "6.2":"The opening sa (‘that’) points straight back to yoga in 6.1. Read the two together to see what the text calls influx.",
  "7.1":"The vow concerns abstention from injury, falsehood, stealing, sexual misconduct and possession. Sūtra 7.2 immediately qualifies its scope.",
  "8.1":"Five causes of bondage are named: wrong view, lack of restraint, carelessness, passions and activity.",
  "8.2":"The soul affected by passions takes up matter suitable for karma. This is the text’s definition of bondage.",
  "9.1":"The wording defines stoppage in relation to influx. Reading it beside 6.2 clarifies exactly what is checked.",
  "9.3":"The brief word ca (‘also’) matters. In §791, Pūjyapāda explains why austerity is singled out: it has a role in both stoppage and shedding.",
  "10.2":"Two conditions converge: absence of the causes of bondage and shedding. The scope of release is expressed by kṛtsna, ‘all’."
};
const esc = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
export function buildReader(corpus, chapters, nodes, edges, notePath) {
  const related = new Map();
  function associate(label, node) {
    for (const id of references(label)) {
      if (!corpus.verses[id]) throw new Error("Missing sūtra " + id);
      if (!related.has(id)) related.set(id, new Map());
      related.get(id).set(node[0],node[1]);
    }
  }
  for (const node of nodes) associate(node[5],node);
  for (const [from,,to,label] of edges) {
    for (const id of [from,to]) associate(label,nodes.find(node => node[0] === id));
  }
  for (const node of nodes.slice(0,7)) associate("1.4",node);
  const dir = "public/sutras";
  mkdirSync(dir,{recursive:true});
  const bibliography = '<aside id="edition"><h2>About this text</h2><p>'+esc(corpus.edition)+' Sanskrit transcription by '+esc(corpus.digitalEdition)+'. The numbered root sūtras appear in the transcription’s IAST with a generated Devanāgarī rendering. The Sanskrit headings and colophons follow the edition. English subject titles and close readings are editorial. Expand Sarvārthasiddhi for the commentary in source order, including transitional questions leading into the next sūtra. English reading notes are editorial explanations. Verse numbers follow this edition and may vary elsewhere.</p><p>'+esc(corpus.adaptation)+'</p><a href="'+corpus.source+'">Source transcription</a> · <a href="https://dipal.org/dcv/Tattv%C4%81rtha/">Editions and facsimiles</a> · <a href="'+corpus.licenseUrl+'">Sanskrit dataset © Jayandra Soni 2022 · CC BY-SA 4.0</a></aside>';
  const css = 'html{scroll-padding-top:1rem}*{box-sizing:border-box}body{margin:0;background:#f8f6ed;color:#253d32;font:16px/1.6 system-ui,sans-serif}main,header{max-width:780px;margin:auto;padding:1.2rem}header,nav,.jump{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}header,article,aside{border-bottom:1px solid #c4c8b9}a{color:#27593e;text-underline-offset:.22em}h1,h2,.sanskrit{font-family:Georgia,serif;font-weight:normal}h1{font-size:clamp(2.5rem,7vw,4.5rem);line-height:1.05;margin:.3rem 0 1rem}h2{font-size:1.6rem}.sanskrit{font-size:clamp(1.35rem,4vw,1.8rem);line-height:1.65;overflow-wrap:anywhere;margin:.4rem 0}.meta,.verse-id{font-size:.85rem;font-weight:650;color:#775736}article{padding:1.35rem .7rem}article:target{background:#e8eee1;border-left:3px solid #527758}.related{display:flex;gap:.6rem;flex-wrap:wrap}.related a{font-size:.9rem}aside{margin:2rem 0;padding:1rem 0}.jump{justify-content:flex-start;margin:1rem 0}.jump a{padding:.25rem .45rem}.note{max-width:65ch}a:focus-visible,summary:focus-visible{outline:3px solid #a25431}';
  const readings = JSON.parse(readFileSync("scripts/close-readings.json","utf8"));
  const englishPages = [13,45,72,88,101,115,127,144,161,179];
  chapters.forEach((title,i) => {
    const chapter = i + 1;
    const commentary = JSON.parse(readFileSync("scripts/sarvarthasiddhi/" + chapter + ".json","utf8"));
    const english = "https://jainqq.org/explore/011035/" + englishPages[i];
    const verses = Object.entries(corpus.verses).filter(([id]) => id.startsWith(chapter + "."));
    const counts = [33,53,39,42,42,27,39,26,47,9];
    if (verses.length !== counts[i] || verses.some(([id],j) => id !== chapter + "." + (j+1))) throw new Error("Invalid chapter " + chapter);
    const entries = verses.map(([id,sanskrit]) => {
      const links = [...(related.get(id) || [])].map(([key,name]) => '<a href="/#concept-'+key+'">'+esc(name)+'</a>').join(" ");
      if (!commentary.after[id]) throw Error("Missing commentary at " + id);
      const reading = readings[id];
      const discussion = reading ? '<section class="reading"><h3>'+esc(reading[0])+'</h3><p><strong>English rendering.</strong> '+esc(reading[1])+'</p><p>'+esc(reading[2])+' <a href="#p'+reading[3]+'">§'+reading[3]+'</a></p></section>' : '';
      return '<article id="s'+id+'"><a class="verse-id" href="#s'+id+'">Sūtra '+id+'</a><p class="deva" lang="sa">'+esc(devanagari(sanskrit))+'</p><p class="sanskrit" lang="sa-Latn">'+esc(sanskrit)+'</p>'+discussion+(!reading && glosses[id]?'<p class="note"><strong>Reading note.</strong> '+esc(glosses[id])+'</p>':'')+(links?'<div class="related">In the atlas '+links+'</div>':'')+'<details class="comment"><summary>Pūjyapāda · Sarvārthasiddhi</summary><div lang="sa-Latn">'+commentary.after[id]+'</div></details></article>';
    });
    const jump = verses.map(([id])=>'<a href="#s'+id+'">'+id+'</a>').join("");
    const bookends = '<nav aria-label="Adjacent chapters">'+(chapter>1?'<a href="/sutras/'+i+'">← Chapter '+i+'</a>':'<a href="/#chapters">All chapters</a>')+(chapter<10?'<a href="/sutras/'+(chapter+1)+'">Chapter '+(chapter+1)+' →</a>':'<a href="/">Concept atlas →</a>')+'</nav>';
    const apparatus = Object.entries(commentary.notes).map(([n,notes])=>'<p><a href="#p'+n+'">§'+n+'</a> '+notes.map(esc).join(' · ')+'</p>').join('');
    const end = '<section><h2>Chapter colophon</h2><p lang="sa-Latn">'+esc(commentary.colophon)+'</p></section>' + (apparatus?'<details class="comment"><summary>Soni’s transcription notes</summary>'+apparatus+'</details>':'');
    const opener = '<details class="comment"><summary>Opening of the commentary</summary><div lang="sa-Latn">'+commentary.opening+'</div></details>';
    const html = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>'+esc(title)+' · Tattvārtha Sūtra</title><style>'+css+' .subject{font:1.45rem Georgia,serif}.deva{font:1.65rem/1.85 Nirmala UI,Noto Sans Devanagari,serif;margin:.6rem 0 0;overflow-wrap:anywhere}.sanskrit{font-size:1.1rem;color:#465d50}.comment{margin:1rem 0;padding:.75rem 1rem;border-left:2px solid #a5b6a4;background:#edf0e6}.comment summary{cursor:pointer;font-weight:600}.para,.stanza{margin:.8rem 0;overflow-wrap:anywhere}.line{display:block}.reading{border-top:1px solid #d6d8cb;margin-top:1rem}.reading h3{font:1.4rem Georgia,serif}.para:target{background:#fff4c7}h1{font-size:clamp(2.4rem,5vw,3.7rem)}</style></head><body><header><a href="/">❖ Tattvārtha Sūtra</a><a href="/#chapters">All chapters</a></header><main><p class="meta">Chapter '+chapter+' · '+verses.length+' sūtras</p><h1 lang="sa-Latn">'+esc(commentary.head)+'</h1><p class="subject">'+esc(title)+'</p><p><a href="'+notePath("Chapter "+chapter)+'">Chapter overview</a> · <a href="'+english+'">J. L. Jaini’s English edition ↗</a> · <a href="#edition">Source edition</a></p><details><summary>Jump to a sūtra</summary><div class="jump">'+jump+'</div></details>'+opener+entries.join("")+end+bookends+bibliography+'</main></body></html>';
    writeFileSync(dir + "/" + chapter + ".html",html);
  });
}