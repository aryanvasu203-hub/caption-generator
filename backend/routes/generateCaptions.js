const fs = require("fs/promises");
const path = require("path");
const express = require("express");

const { getRecord, updateRecord } = require("../services/fileStore");
const { generateCaptionArtifacts } = require("../services/captionService");
const { transcribeVideo } = require("../services/transcriptionService");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const { fileId, options = {} } = req.body || {};
    if (!fileId) {
      return res.status(400).json({ error: "fileId is required." });
    }

    const record = getRecord(fileId);
    if (!record) {
      return res.status(404).json({ error: "Uploaded video not found." });
    }

    let transcriptSegments = Array.isArray(record.transcriptSegments) ? record.transcriptSegments : [];

    if (transcriptSegments.length === 0) {
      const transcribed = await transcribeVideo(record.inputPath, fileId, {
        expectedDuration: Number(record.duration || 0)
      });

      transcriptSegments = transcribed.segments || [];

      updateRecord(fileId, {
        transcript: transcribed.transcript,
        transcriptSegments: transcribed.segments,
        whisperJsonPath: transcribed.jsonPath
      });
    }

    if (!Array.isArray(transcriptSegments) || transcriptSegments.length === 0) {
      return res.status(400).json({ error: "Unable to generate transcript for this video." });
    }

    const artifacts = generateCaptionArtifacts(transcriptSegments, options);
    const srtPath = path.join(__dirname, "..", "temp", `captions-${fileId}.srt`);

    await fs.writeFile(srtPath, artifacts.srtContent, "utf8");

    updateRecord(fileId, {
      hinglishTranscript: artifacts.hinglishTranscript,
      captions: artifacts.captions,
      srtPath,
      captionOptions: options
    });

    return res.json({
      fileId,
      transcript: artifacts.hinglishTranscript,
      captions: artifacts.captions,
      srtPreview: artifacts.srtContent
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
