const express = require("express");

const { getRecord, updateRecord } = require("../services/fileStore");
const { transcribeVideo } = require("../services/transcriptionService");

const router = express.Router();

function isCachedTranscriptPartial(segments = [], expectedDuration = 0) {
  if (!Array.isArray(segments) || segments.length === 0) {
    return true;
  }

  const covered = segments.reduce((sum, segment) => {
    const start = Number(segment.start || 0);
    const end = Number(segment.end || 0);
    return sum + Math.max(0, end - start);
  }, 0);

  const duration = Math.max(0, Number(expectedDuration || 0));
  if (duration > 0) {
    const coverageRatio = covered / duration;
    return coverageRatio < 0.4 || (segments.length < 2 && duration > 8);
  }

  return segments.length < 2;
}

router.post("/", async (req, res, next) => {
  try {
    const { fileId, force = false } = req.body || {};
    if (!fileId) {
      return res.status(400).json({ error: "fileId is required." });
    }

    const record = getRecord(fileId);
    if (!record) {
      return res.status(404).json({ error: "Uploaded video not found." });
    }

    const hasCachedTranscript =
      record.transcript && Array.isArray(record.transcriptSegments) && record.transcriptSegments.length > 0;
    const cachedIsPartial = isCachedTranscriptPartial(record.transcriptSegments, Number(record.duration || 0));

    if (hasCachedTranscript && !force && !cachedIsPartial) {
      return res.json({
        fileId,
        transcript: record.transcript,
        segments: record.transcriptSegments
      });
    }

    const result = await transcribeVideo(record.inputPath, fileId, {
      expectedDuration: Number(record.duration || 0)
    });
    updateRecord(fileId, {
      transcript: result.transcript,
      transcriptSegments: result.segments,
      whisperJsonPath: result.jsonPath
    });

    return res.json({
      fileId,
      transcript: result.transcript,
      segments: result.segments
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
