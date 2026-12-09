// Display transliteration only. The edition's Roman reading remains beside it.
const vowels = {a:["अ",""],ā:["आ","ा"],i:["इ","ि"],ī:["ई","ी"],u:["उ","ु"],ū:["ऊ","ू"],ṛ:["ऋ","ृ"],e:["ए","े"],ai:["ऐ","ै"],o:["ओ","ो"],au:["औ","ौ"]};
const consonants = {k:"क",kh:"ख",g:"ग",gh:"घ",ṅ:"ङ",ń:"ङ",c:"च",ch:"छ",j:"ज",jh:"झ",ñ:"ञ",ṭ:"ट",ṭh:"ठ",ḍ:"ड",ḍh:"ढ",ṇ:"ण",t:"त",th:"थ",d:"द",dh:"ध",n:"न",p:"प",ph:"फ",b:"ब",bh:"भ",m:"म",y:"य",r:"र",l:"ल",v:"व",ś:"श",ṣ:"ष",s:"स",h:"ह"};
export function devanagari(text) {
  const tokens = text.normalize("NFC").match(/ai|au|[kgcjṭḍtdpb]h|\|\||./gu) || [];
  let result = "", pending = false;
  for (const token of tokens) {
    if (Object.hasOwn(vowels,token)) {
      result += vowels[token][pending ? 1 : 0];
      pending = false;
      continue;
    }
    if (pending) result += "्";
    pending = Object.hasOwn(consonants,token);
    result += consonants[token] ?? ({"ṃ":"ं","ḥ":"ः","’":"ऽ","'":"ऽ","||":"॥","|":"।"})[token] ?? token;
  }
  return result + (pending ? "्" : "");
}
