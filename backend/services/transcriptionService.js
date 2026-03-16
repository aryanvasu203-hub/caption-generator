const fs = require("fs/promises");
const path = require("path");

const { runCommand } = require("./commandRunner");
const { extractAudioFromVideo } = require("./videoService");

const WHISPER_BIN = process.env.WHISPER_PATH || "whisper";
const WHISPER_MODEL = process.env.WHISPER_MODEL || "base";
const WHISPER_PROMPT =
  process.env.WHISPER_PROMPT ||
  "Yeh audio Hindi ya Hinglish mein hai. Isko Hindi mein transcribe karo, translate mat karo.";

function normalizeWhisperLanguage(inputLanguage) {
  const normalized = String(inputLanguage || "hindi").trim().toLowerCase();
  const languageMap = {
    hindi: "hi",
    hinglish: "hi",
    hi: "hi",
    english: "en",
    en: "en"
  };
  return languageMap[normalized] || normalized;
}

const WHISPER_LANGUAGE = normalizeWhisperLanguage(process.env.WHISPER_LANGUAGE || "hindi");

function buildWhisperEnv() {
  const ffmpegPath = process.env.FFMPEG_PATH || "";
  const hasFilePath = ffmpegPath.includes("\\") || ffmpegPath.includes("/");
  const ffmpegDir = hasFilePath ? path.dirname(ffmpegPath) : "";

  if (!ffmpegDir) {
    return {
      PYTHONUTF8: "1"
    };
  }

  return {
    PYTHONUTF8: "1",
    PATH: `${ffmpegDir}${path.delimiter}${process.env.PATH || ""}`
  };
}

async function transcribeVideo(videoPath, fileId, options = {}) {
  const expectedDuration = Math.max(0, Number(options.expectedDuration || 0));
  const tempDir = path.join(__dirname, "..", "temp");
  const whisperOutputPrimaryDir = path.join(tempDir, `whisper_${fileId}_primary`);
  const whisperOutputFallbackDir = path.join(tempDir, `whisper_${fileId}_fallback`);
  const audioPath = path.join(tempDir, `${fileId}.wav`);

  await fs.mkdir(whisperOutputPrimaryDir, { recursive: true });
  await extractAudioFromVideo(videoPath, audioPath);

  const primaryResult = await runWhisperPass({
    audioPath,
    outputDir: whisperOutputPrimaryDir,
    language: WHISPER_LANGUAGE,
    initialPrompt: WHISPER_PROMPT
  });

  let finalResult = primaryResult;
  const needsFallback = isLikelyPartial(primaryResult.segments, expectedDuration);

  if (needsFallback) {
    try {
      await fs.mkdir(whisperOutputFallbackDir, { recursive: true });
      const fallbackResult = await runWhisperPass({
        audioPath,
        outputDir: whisperOutputFallbackDir,
        language: null,
        initialPrompt: null
      });

      finalResult = pickBetterTranscript(primaryResult, fallbackResult);
    } catch {
      finalResult = primaryResult;
    }
  }

  return finalResult;
}

async function runWhisperPass({ audioPath, outputDir, language, initialPrompt }) {
  const whisperArgs = [
    audioPath,
    "--model",
    WHISPER_MODEL,
    "--task",
    "transcribe",
    "--output_format",
    "json",
    "--output_dir",
    outputDir,
    "--temperature",
    "0",
    "--fp16",
    "False"
  ];

  if (language) {
    whisperArgs.push("--language", language);
  }
  if (initialPrompt) {
    whisperArgs.push("--initial_prompt", initialPrompt);
  }

  await runCommand(WHISPER_BIN, whisperArgs, { env: buildWhisperEnv() });

  const outputFiles = await fs.readdir(outputDir);
  const jsonFileName = outputFiles
    .filter((file) => file.endsWith(".json"))
    .sort((a, b) => a.localeCompare(b))
    .pop();

  if (!jsonFileName) {
    throw new Error("Whisper completed but no JSON transcript file was generated.");
  }

  const jsonPath = path.join(outputDir, jsonFileName);
  const whisperPayload = JSON.parse(await fs.readFile(jsonPath, "utf8"));

  const transcript = (whisperPayload.text || "").trim();
  const segments = Array.isArray(whisperPayload.segments)
    ? whisperPayload.segments.map((segment) => ({
        start: Number(segment.start || 0),
        end: Number(segment.end || 0),
        text: String(segment.text || "").trim()
      }))
    : [];

  return {
    transcript,
    segments,
    jsonPath
  };
}

function totalSegmentDuration(segments = []) {
  return segments.reduce((sum, segment) => {
    const start = Number(segment.start || 0);
    const end = Number(segment.end || 0);
    return sum + Math.max(0, end - start);
  }, 0);
}

function isLikelyPartial(segments = [], expectedDuration = 0) {
  if (!Array.isArray(segments) || segments.length === 0) {
    return true;
  }

  const covered = totalSegmentDuration(segments);
  const maxEnd = Math.max(...segments.map((segment) => Number(segment.end || 0)));
  const effectiveDuration = expectedDuration > 0 ? expectedDuration : maxEnd;

  if (effectiveDuration <= 0) {
    return segments.length < 2;
  }

  const coverageRatio = covered / effectiveDuration;
  return coverageRatio < 0.4 || (segments.length < 2 && effectiveDuration > 8);
}

function pickBetterTranscript(primaryResult, fallbackResult) {
  const primaryCoverage = totalSegmentDuration(primaryResult.segments);
  const fallbackCoverage = totalSegmentDuration(fallbackResult.segments);

  if (fallbackCoverage > primaryCoverage * 1.1) {
    return fallbackResult;
  }

  if ((fallbackResult.transcript || "").length > (primaryResult.transcript || "").length * 1.2) {
    return fallbackResult;
  }

  return primaryResult;
}

module.exports = {
  transcribeVideo
};
