function toSeconds(value) {
  if (typeof value === "number") {
    return value;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatSrtTime(secondsInput) {
  const seconds = Math.max(0, toSeconds(secondsInput));
  const hours = Math.floor(seconds / 3600)
    .toString()
    .padStart(2, "0");
  const minutes = Math.floor((seconds % 3600) / 60)
    .toString()
    .padStart(2, "0");
  const wholeSeconds = Math.floor(seconds % 60)
    .toString()
    .padStart(2, "0");
  const milliseconds = Math.floor((seconds - Math.floor(seconds)) * 1000)
    .toString()
    .padStart(3, "0");

  return `${hours}:${minutes}:${wholeSeconds},${milliseconds}`;
}

function chunkArray(items, chunkSize) {
  const result = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    result.push(items.slice(i, i + chunkSize));
  }
  return result;
}

function createCaptionLines(text, maxWordsPerLine = 4) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  return chunkArray(words, maxWordsPerLine).map((lineWords) => lineWords.join(" "));
}

function splitSegmentToCues(segment, options = {}) {
  const maxWordsPerLine = Math.max(1, options.maxWordsPerLine || 4);
  const maxLinesPerCaption = Math.max(1, options.maxLinesPerCaption || 2);
  const segmentStart = toSeconds(segment.start);
  const segmentEnd = Math.max(segmentStart + 0.2, toSeconds(segment.end));
  const lines = createCaptionLines(segment.text || "", maxWordsPerLine);

  if (lines.length === 0) {
    return [];
  }

  const lineBlocks = chunkArray(lines, maxLinesPerCaption);
  const blockDuration = (segmentEnd - segmentStart) / lineBlocks.length;

  return lineBlocks.map((block, index) => {
    const start = segmentStart + blockDuration * index;
    const end = index === lineBlocks.length - 1 ? segmentEnd : segmentStart + blockDuration * (index + 1);
    return {
      start,
      end,
      text: block.join("\n")
    };
  });
}

function createCaptionCues(transcriptSegments = [], options = {}) {
  return transcriptSegments.flatMap((segment) => splitSegmentToCues(segment, options));
}

function generateSrt(cues = []) {
  return cues
    .map((cue, index) => {
      return `${index + 1}\n${formatSrtTime(cue.start)} --> ${formatSrtTime(cue.end)}\n${cue.text}\n`;
    })
    .join("\n");
}

module.exports = {
  createCaptionCues,
  generateSrt,
  formatSrtTime
};
