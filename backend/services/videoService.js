const fs = require("fs/promises");
const path = require("path");

const { runCommand } = require("./commandRunner");

const FFMPEG_BIN = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE_BIN = process.env.FFPROBE_PATH || "ffprobe";

function parseTimeToSeconds(value) {
  if (!value) {
    return 0;
  }

  const [hours, minutes, seconds] = value.split(":");
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

function hexToAssColor(hex, alpha = "00") {
  const fallback = "FFFFFF";
  const trimmed = typeof hex === "string" ? hex.replace("#", "") : fallback;
  const expanded =
    trimmed.length === 3
      ? trimmed
          .split("")
          .map((value) => `${value}${value}`)
          .join("")
      : trimmed;
  const normalized = (expanded || fallback).padEnd(6, "F").slice(0, 6);

  const rr = normalized.slice(0, 2);
  const gg = normalized.slice(2, 4);
  const bb = normalized.slice(4, 6);
  return `&H${alpha}${bb}${gg}${rr}`.toUpperCase();
}

function escapeForSubtitleFilter(filePath) {
  return filePath.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function resolveStylePreset(stylePreset = "classic") {
  const presets = {
    classic: {
      fontName: "Verdana",
      fontSize: 46,
      fontColor: "#FFFFFF",
      backgroundColor: "#000000",
      backgroundHighlight: true,
      centerAlign: true,
      bold: false
    },
    "bold-reels": {
      fontName: "Impact",
      fontSize: 58,
      fontColor: "#FFE600",
      backgroundColor: "#111111",
      backgroundHighlight: true,
      centerAlign: true,
      bold: true
    },
    podcast: {
      fontName: "Trebuchet MS",
      fontSize: 44,
      fontColor: "#FFFFFF",
      backgroundColor: "#073B4C",
      backgroundHighlight: true,
      centerAlign: true,
      bold: false
    }
  };

  return presets[stylePreset] || presets.classic;
}

function buildForceStyle(stylePreset, styleOptions) {
  const presetStyle = resolveStylePreset(stylePreset);
  const finalStyle = {
    ...presetStyle,
    ...(styleOptions || {})
  };

  const primaryColour = hexToAssColor(finalStyle.fontColor || "#FFFFFF", "00");
  const backColour = finalStyle.backgroundHighlight
    ? hexToAssColor(finalStyle.backgroundColor || "#000000", "66")
    : "&HFF000000";
  const outlineColour = hexToAssColor("#000000", "00");

  const borderStyle = finalStyle.backgroundHighlight ? 3 : 1;
  const outline = finalStyle.backgroundHighlight ? 0 : 2;
  const shadow = finalStyle.backgroundHighlight ? 0 : 1;
  const alignment = finalStyle.centerAlign ? 2 : 1;
  const bold = finalStyle.bold ? 1 : 0;

  return [
    `FontName=${finalStyle.fontName || "Verdana"}`,
    `FontSize=${Math.max(24, Number(finalStyle.fontSize) || 46)}`,
    `PrimaryColour=${primaryColour}`,
    `BackColour=${backColour}`,
    `OutlineColour=${outlineColour}`,
    `BorderStyle=${borderStyle}`,
    `Outline=${outline}`,
    `Shadow=${shadow}`,
    `Alignment=${alignment}`,
    `Bold=${bold}`,
    "MarginV=44"
  ].join(",");
}

async function probeVideo(videoPath) {
  const { stdout } = await runCommand(FFPROBE_BIN, [
    "-v",
    "error",
    "-print_format",
    "json",
    "-show_streams",
    "-show_format",
    videoPath
  ]);
  const parsed = JSON.parse(stdout || "{}");
  const videoStream = Array.isArray(parsed.streams)
    ? parsed.streams.find((stream) => stream.codec_type === "video")
    : null;

  return {
    width: Number(videoStream?.width || 0),
    height: Number(videoStream?.height || 0),
    duration: Number(videoStream?.duration || parsed?.format?.duration || 0)
  };
}

async function extractAudioFromVideo(videoPath, outputAudioPath) {
  await fs.mkdir(path.dirname(outputAudioPath), { recursive: true });
  await runCommand(FFMPEG_BIN, [
    "-y",
    "-i",
    videoPath,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-acodec",
    "pcm_s16le",
    outputAudioPath
  ]);

  return outputAudioPath;
}

async function burnSubtitlesIntoVideo({
  inputPath,
  subtitlePath,
  outputPath,
  resolution = "original",
  durationSeconds = 0,
  stylePreset = "classic",
  styleOptions = {},
  onProgress
}) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const filters = [];
  if (resolution === "1080p") {
    filters.push("scale=-2:1080:flags=lanczos");
  }
  if (resolution === "4k") {
    filters.push("scale=3840:2160:force_original_aspect_ratio=decrease");
    filters.push("pad=3840:2160:(ow-iw)/2:(oh-ih)/2");
  }

  const subtitleFilterPath = escapeForSubtitleFilter(subtitlePath);
  const style = buildForceStyle(stylePreset, styleOptions);
  filters.push(`subtitles='${subtitleFilterPath}':force_style='${style}'`);

  const args = [
    "-y",
    "-i",
    inputPath,
    "-vf",
    filters.join(","),
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "18",
    "-c:a",
    "copy",
    "-movflags",
    "+faststart",
    outputPath
  ];

  await runCommand(FFMPEG_BIN, args, {
    onStdErrLine: (line) => {
      if (!durationSeconds || !onProgress) {
        return;
      }

      const match = line.match(/time=(\d{2}:\d{2}:\d{2}\.\d+)/);
      if (!match) {
        return;
      }

      const currentSeconds = parseTimeToSeconds(match[1]);
      const progress = Math.min(99, Math.max(1, (currentSeconds / durationSeconds) * 100));
      onProgress(progress, `Rendering video... ${Math.round(progress)}%`);
    }
  });

  return outputPath;
}

module.exports = {
  probeVideo,
  extractAudioFromVideo,
  burnSubtitlesIntoVideo
};
