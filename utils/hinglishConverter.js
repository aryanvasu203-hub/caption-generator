const devanagariConsonants = {
  "क": "k",
  "ख": "kh",
  "ग": "g",
  "घ": "gh",
  "ङ": "ng",
  "च": "ch",
  "छ": "chh",
  "ज": "j",
  "झ": "jh",
  "ञ": "ny",
  "ट": "t",
  "ठ": "th",
  "ड": "d",
  "ढ": "dh",
  "ण": "n",
  "त": "t",
  "थ": "th",
  "द": "d",
  "ध": "dh",
  "न": "n",
  "प": "p",
  "फ": "ph",
  "ब": "b",
  "भ": "bh",
  "म": "m",
  "य": "y",
  "र": "r",
  "ल": "l",
  "व": "v",
  "श": "sh",
  "ष": "sh",
  "स": "s",
  "ह": "h",
  "क्ष": "ksh",
  "त्र": "tr",
  "ज्ञ": "gy"
};

const independentVowels = {
  "अ": "a",
  "आ": "aa",
  "इ": "i",
  "ई": "ee",
  "उ": "u",
  "ऊ": "oo",
  "ऋ": "ri",
  "ए": "e",
  "ऐ": "ai",
  "ओ": "o",
  "औ": "au"
};

const matraMap = {
  "ा": "aa",
  "ि": "i",
  "ी": "ee",
  "ु": "u",
  "ू": "oo",
  "ृ": "ri",
  "े": "e",
  "ै": "ai",
  "ो": "o",
  "ौ": "au",
  "ं": "n",
  "ँ": "n",
  "ः": "h",
  "्": ""
};

const commonWordMap = {
  "आज": "Aaj",
  "हम": "hum",
  "के": "ke",
  "बारे": "baare",
  "में": "mein",
  "बात": "baat",
  "करेंगे": "karenge",
  "करना": "karna",
  "कैसे": "kaise",
  "और": "aur",
  "यह": "yeh",
  "इस": "is",
  "हैं": "hain",
  "होगा": "hoga",
  "होगी": "hogi",
  "नहीं": "nahin",
  "बहुत": "bahut",
  "अच्छा": "accha",
  "लोग": "log",
  "वीडियो": "video",
  "आप": "aap",
  "अपना": "apna",
  "अपने": "apne",
  "साथ": "saath",
  "लिए": "liye",
  "नई": "nayi",
  "नया": "naya",
  "बस": "bas",
  "अब": "ab"
};

const punctuationRegex = /^[\s.,!?;:'"()\-]+$/;
const devanagariRegex = /[\u0900-\u097F]/;

const englishPhraseToHinglishMap = [
  [/\byou are trying to\b/gi, "aap koshish kar rahe ho"],
  [/\bi am trying to\b/gi, "main koshish kar raha hoon"],
  [/\bdo we have to\b/gi, "kya hume"],
  [/\bdo i have to\b/gi, "kya mujhe"],
  [/\bwill it work\b/gi, "kya yeh work karega"],
  [/\bwork in office\b/gi, "office mein kaam"],
  [/\btalk about\b/gi, "ke baare mein baat karenge"],
  [/\border lunch\b/gi, "lunch order karna hai"],
  [/\bcan'?t\b/gi, "nahi ho pa raha"],
  [/\blisten\b/gi, "suno"],
  [/\bwe will\b/gi, "hum"],
  [/\bi will\b/gi, "main"]
];

const englishWordToHinglishMap = [
  [/\btoday\b/gi, "aaj"],
  [/\bwe\b/gi, "hum"],
  [/\bI\b/g, "main"],
  [/\byou\b/gi, "aap"],
  [/\babout\b/gi, "ke baare mein"],
  [/\btalk\b/gi, "baat"],
  [/\bdiscuss\b/gi, "charcha"],
  [/\bthis\b/gi, "yeh"],
  [/\bthat\b/gi, "woh"],
  [/\bwith\b/gi, "ke saath"],
  [/\bbut\b/gi, "lekin"],
  [/\band\b/gi, "aur"],
  [/\bin\b/gi, "mein"],
  [/\bfor\b/gi, "ke liye"],
  [/\bhow\b/gi, "kaise"],
  [/\bwhat\b/gi, "kya"],
  [/\bwhy\b/gi, "kyun"],
  [/\bwill\b/gi, "kya"],
  [/\bget\b/gi, "milega"],
  [/\bwork\b/gi, "kaam"],
  [/\boffice\b/gi, "office"]
];

function isLatinToken(token) {
  return /[A-Za-z]/.test(token);
}

function transliterateToken(token) {
  if (!token) {
    return token;
  }

  if (commonWordMap[token]) {
    return commonWordMap[token];
  }

  if (isLatinToken(token) || punctuationRegex.test(token)) {
    return token;
  }

  let result = "";
  const chars = Array.from(token);

  for (let i = 0; i < chars.length; i += 1) {
    const current = chars[i];
    const next = chars[i + 1];

    if (independentVowels[current]) {
      result += independentVowels[current];
      continue;
    }

    if (devanagariConsonants[current]) {
      const base = devanagariConsonants[current];

      if (next && matraMap[next] !== undefined) {
        result += base + matraMap[next];
        i += 1;
      } else {
        result += `${base}a`;
      }
      continue;
    }

    if (matraMap[current] !== undefined) {
      result += matraMap[current];
      continue;
    }

    result += current;
  }

  return result
    .replace(/aae/g, "ae")
    .replace(/aai/g, "ai")
    .replace(/ooe/g, "oe")
    .replace(/nn/g, "n");
}

function englishToHinglishFallback(text) {
  let output = text;

  englishPhraseToHinglishMap.forEach(([regex, replacement]) => {
    output = output.replace(regex, replacement);
  });

  englishWordToHinglishMap.forEach(([regex, replacement]) => {
    output = output.replace(regex, replacement);
  });

  return output
    .replace(/\s+/g, " ")
    .replace(/\s+([?.!,])/g, "$1")
    .trim();
}

function toHinglish(text = "") {
  const tokens = text.split(/(\s+|[.,!?;:'"()\-])/g).filter((token) => token !== "");
  const converted = tokens.map((token) => transliterateToken(token));
  let output = converted.join("");

  // If Whisper returns fully Roman text, nudge common English phrasing toward Hinglish.
  if (!devanagariRegex.test(text) && /[A-Za-z]/.test(output)) {
    output = englishToHinglishFallback(output);
  }

  return output;
}

module.exports = {
  toHinglish
};
