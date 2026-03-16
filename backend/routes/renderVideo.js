const fs = require("fs/promises");
const path = require("path");
const express = require("express");

const { getRecord, updateRecord } = require("../services/fileStore");
const { generateSrt } = require("../../utils/srtGenerator");
const queue = require("../services/jobQueue");
const { burnSubtitlesIntoVideo } = require("../services/videoService");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const { fileId, resolution = "original", stylePreset = "classic", styleOptions = {}, captions } = req.body || {};
    if (!fileId) {
      return res.status(400).json({ error: "fileId is required." });
    }

    const record = getRecord(fileId);
    if (!record) {
      return res.status(404).json({ error: "Uploaded video not found." });
    }

    let subtitlePath = record.srtPath;
    if (Array.isArray(captions) && captions.length > 0) {
      const srtPath = path.join(__dirname, "..", "temp", `captions-custom-${fileId}.srt`);
      const srtContent = generateSrt(captions);
      await fs.writeFile(srtPath, srtContent, "utf8");
      subtitlePath = srtPath;

      updateRecord(fileId, {
        captions,
        srtPath
      });
    }

    if (!subtitlePath) {
      return res.status(400).json({ error: "No subtitle file found. Generate captions first." });
    }

    const outputFileName = `captioned_video_${fileId}_${resolution}.mp4`;
    const outputPath = path.join(__dirname, "..", "outputs", outputFileName);

    const job = queue.addJob(
      "render-video",
      {
        fileId,
        inputPath: record.inputPath,
        subtitlePath,
        outputPath,
        outputFileName,
        resolution,
        stylePreset,
        styleOptions,
        duration: Number(record.duration || 0)
      },
      async ({ job: currentJob, updateProgress }) => {
        updateProgress(3, "Preparing FFmpeg render");

        await burnSubtitlesIntoVideo({
          inputPath: currentJob.payload.inputPath,
          subtitlePath: currentJob.payload.subtitlePath,
          outputPath: currentJob.payload.outputPath,
          resolution: currentJob.payload.resolution,
          durationSeconds: currentJob.payload.duration,
          stylePreset: currentJob.payload.stylePreset,
          styleOptions: currentJob.payload.styleOptions,
          onProgress: updateProgress
        });

        updateRecord(currentJob.payload.fileId, {
          outputPath: currentJob.payload.outputPath,
          outputFileName: currentJob.payload.outputFileName,
          outputResolution: currentJob.payload.resolution
        });

        return {
          fileId: currentJob.payload.fileId,
          outputFileName: currentJob.payload.outputFileName
        };
      }
    );

    return res.status(202).json({
      jobId: job.id,
      status: job.status,
      progress: job.progress
    });
  } catch (error) {
    return next(error);
  }
});

router.get("/:jobId", (req, res) => {
  const { jobId } = req.params;
  const job = queue.getJob(jobId);
  if (!job) {
    return res.status(404).json({ error: "Job not found." });
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;
  const response = {
    jobId: job.id,
    type: job.type,
    status: job.status,
    progress: job.progress,
    message: job.message,
    error: job.error || null
  };

  if (job.status === "completed" && job.result?.outputFileName) {
    response.downloadUrl = `${baseUrl}/media/outputs/${job.result.outputFileName}`;
    response.outputFileName = job.result.outputFileName;
  }

  return res.json(response);
});

module.exports = router;

