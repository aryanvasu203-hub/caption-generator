const path = require("path");
const express = require("express");
const multer = require("multer");
const { v4: uuidv4 } = require("uuid");

const { createRecord } = require("../services/fileStore");
const { probeVideo } = require("../services/videoService");

const router = express.Router();

const allowedExtensions = new Set([".mp4", ".mov", ".mkv"]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, "..", "uploads"));
  },
  filename: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${uuidv4()}${extension}`);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 2 * 1024 * 1024 * 1024
  },
  fileFilter: (_req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!allowedExtensions.has(extension)) {
      cb(new Error("Unsupported file type. Allowed: mp4, mov, mkv"));
      return;
    }
    cb(null, true);
  }
});

router.post("/", upload.single("video"), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Video file is required." });
    }

    const metadata = await probeVideo(req.file.path);
    const fileId = uuidv4();

    createRecord({
      id: fileId,
      originalName: req.file.originalname,
      storedFileName: req.file.filename,
      inputPath: req.file.path,
      format: path.extname(req.file.originalname).replace(".", "").toLowerCase(),
      mimeType: req.file.mimetype,
      width: metadata.width,
      height: metadata.height,
      duration: metadata.duration,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    return res.status(201).json({
      fileId,
      originalName: req.file.originalname,
      videoUrl: `${baseUrl}/media/uploads/${req.file.filename}`,
      resolution: {
        width: metadata.width,
        height: metadata.height
      },
      duration: metadata.duration
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

