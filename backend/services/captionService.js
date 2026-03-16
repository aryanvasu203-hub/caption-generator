const { toHinglish } = require("../../utils/hinglishConverter");
const { createCaptionCues, generateSrt } = require("../../utils/srtGenerator");

const emojiMap = [
  { regex: /\bgrowth\b/i, emoji: " 📈" },
  { regex: /\bmarketing\b/i, emoji: " 🚀" },
  { regex: /\bsale|sales\b/i, emoji: " 💸" },
  { regex: /\bmoney\b/i, emoji: " 💰" },
  { regex: /\bengagement\b/i, emoji: " 🔥" },
  { regex: /\binstagram\b/i, emoji: " 📱" }
];

const highlightKeywordList = [
  "growth",
  "instagram",
  "viral",
  "reels",
  "hook",
  "audience",
  "engagement"
];

const hookTemplateMap = {
  none: "",
  "high-energy": "Stop scrolling! Yeh aapke liye hai",
  educator: "Aaj ka quick breakdown",
  podcast: "Naya episode drop ho gaya"
};

function applyEmojiCaption(text) {
  for (const entry of emojiMap) {
    if (entry.regex.test(text)) {
      return `${text}${entry.emoji}`;
    }
  }
  return text;
}

function highlightKeywords(text) {
  let output = text;
  highlightKeywordList.forEach((keyword) => {
    const regex = new RegExp(`\\b${keyword}\\b`, "gi");
    output = output.replace(regex, (match) => match.toUpperCase());
  });
  return output;
}

function normalizeSegments(transcriptSegments = [], options = {}) {
  return transcriptSegments
    .map((segment) => {
      const hinglishText = toHinglish(segment.text || "");
      let finalText = hinglishText;

      if (options.highlightKeywords) {
        finalText = highlightKeywords(finalText);
      }
      if (options.autoEmojiCaptions) {
        finalText = applyEmojiCaption(finalText);
      }

      return {
        start: Number(segment.start || 0),
        end: Number(segment.end || 0),
        text: finalText.trim()
      };
    })
    .filter((segment) => segment.text);
}

function injectHookCaption(cues, template) {
  const hookText = hookTemplateMap[template] || "";
  if (!hookText) {
    return cues;
  }

  const firstCue = cues[0];
  const hookEnd = firstCue ? Math.min(1.4, Math.max(0.8, firstCue.start || 1.2)) : 1.2;

  return [
    {
      start: 0,
      end: hookEnd,
      text: hookText
    },
    ...cues
  ];
}

function applyCaptionTemplate(cues, template) {
  if (!Array.isArray(cues) || cues.length === 0) {
    return cues;
  }

  if (template === "listicle") {
    return cues.map((cue, index) => ({
      ...cue,
      text: `${index + 1}. ${cue.text}`
    }));
  }

  if (template === "podcast-lower-third") {
    return cues.map((cue) => ({
      ...cue,
      text: `Podcast: ${cue.text}`
    }));
  }

  return cues;
}

function generateCaptionArtifacts(transcriptSegments = [], options = {}) {
  const normalizedSegments = normalizeSegments(transcriptSegments, options);
  let cues = createCaptionCues(normalizedSegments, {
    maxWordsPerLine: options.maxWordsPerLine || 4,
    maxLinesPerCaption: options.maxLinesPerCaption || 2
  });

  if (options.autoHookCaptions) {
    cues = injectHookCaption(cues, options.hookTemplate || "high-energy");
  }

  cues = applyCaptionTemplate(cues, options.captionTemplate || "none");

  const srtContent = generateSrt(cues);
  const hinglishTranscript = normalizedSegments.map((segment) => segment.text).join(" ").trim();

  return {
    captions: cues,
    srtContent,
    hinglishTranscript
  };
}

module.exports = {
  generateCaptionArtifacts,
  generateSrt
};

