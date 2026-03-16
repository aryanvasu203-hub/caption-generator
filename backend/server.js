const path = require("path");
require("dotenv").config();
const express = require("express");
const cors = require("cors");

const uploadRoute = require("./routes/upload");
const transcribeRoute = require("./routes/transcribe");
const generateCaptionsRoute = require("./routes/generateCaptions");
const renderVideoRoute = require("./routes/renderVideo");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

app.use("/media/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/media/outputs", express.static(path.join(__dirname, "outputs")));

app.get("/", (_req, res) => {
  res.json({
    ok: true,
    service: "Hinglish Caption Engine API",
    health: "/api/health",
    frontend: "http://localhost:5173"
  });
});

// Chrome DevTools sometimes probes this endpoint on localhost.
app.get("/.well-known/appspecific/com.chrome.devtools.json", (_req, res) => {
  res.status(204).end();
});

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "Hinglish Caption Engine API" });
});

app.use("/api/upload", uploadRoute);
app.use("/api/transcribe", transcribeRoute);
app.use("/api/generate-captions", generateCaptionsRoute);
app.use("/api/render-video", renderVideoRoute);

app.use((error, _req, res, _next) => {
  if (error && error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({
      error: "File too large. Please upload a smaller video."
    });
  }

  const status = error.status || 500;
  return res.status(status).json({
    error: error.message || "Unexpected server error"
  });
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`Hinglish Caption Engine backend running on http://localhost:${PORT}`);
});
