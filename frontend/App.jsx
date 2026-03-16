import { useEffect, useState } from "react";
import api from "./httpClient";
import VideoUploader from "./components/VideoUploader";
import VideoPreview from "./components/VideoPreview";
import CaptionEditor from "./components/CaptionEditor";
import ExportPanel from "./components/ExportPanel";
import ProgressBar from "./components/ProgressBar";

const defaultStyleOptions = {
  fontSize: 46,
  fontColor: "#FFFFFF",
  backgroundColor: "#000000",
  backgroundHighlight: true,
  centerAlign: true,
  bold: false
};

const defaultCaptionOptions = {
  maxWordsPerLine: 4,
  maxLinesPerCaption: 2,
  autoEmojiCaptions: false,
  highlightKeywords: false,
  autoHookCaptions: false,
  hookTemplate: "high-energy",
  captionTemplate: "none"
};

function App() {
  const [videoInfo, setVideoInfo] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [processingState, setProcessingState] = useState({
    active: false,
    progress: 0,
    label: "Waiting for video upload"
  });
  const [transcript, setTranscript] = useState("");
  const [captions, setCaptions] = useState([]);
  const [stylePreset, setStylePreset] = useState("classic");
  const [styleOptions, setStyleOptions] = useState(defaultStyleOptions);
  const [captionOptions, setCaptionOptions] = useState(defaultCaptionOptions);
  const [exportResolution, setExportResolution] = useState("original");
  const [renderJob, setRenderJob] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isRegenerating, setIsRegenerating] = useState(false);

  const uploadVideo = async (file) => {
    try {
      setErrorMessage("");
      setIsUploading(true);
      setUploadProgress(0);
      setRenderJob(null);
      setVideoInfo(null);
      setTranscript("");
      setCaptions([]);

      const formData = new FormData();
      formData.append("video", file);

      const uploadResponse = await api.post("/api/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        },
        onUploadProgress: (event) => {
          if (!event.total) {
            return;
          }
          const value = (event.loaded / event.total) * 100;
          setUploadProgress(value);
        }
      });

      setVideoInfo(uploadResponse.data);
      await runTranscriptionAndCaptioning(uploadResponse.data.fileId, captionOptions);
    } catch (error) {
      setErrorMessage(error?.response?.data?.error || error.message || "Upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  const runTranscriptionAndCaptioning = async (fileId, options) => {
    setProcessingState({
      active: true,
      progress: 18,
      label: "Extracting audio and running Whisper transcription..."
    });

    const transcribeResponse = await api.post("/api/transcribe", { fileId });

    setProcessingState({
      active: true,
      progress: 56,
      label: "Converting Hindi transcript to Hinglish + generating SRT..."
    });

    const captionResponse = await api.post("/api/generate-captions", {
      fileId,
      options
    });

    setTranscript(captionResponse.data.transcript || transcribeResponse.data.transcript || "");
    setCaptions(captionResponse.data.captions || []);

    setProcessingState({
      active: false,
      progress: 100,
      label: "Captions ready"
    });
  };

  const regenerateCaptions = async () => {
    if (!videoInfo?.fileId) {
      return;
    }

    try {
      setErrorMessage("");
      setIsRegenerating(true);
      setProcessingState({
        active: true,
        progress: 64,
        label: "Refreshing caption segmentation and template options..."
      });

      const response = await api.post("/api/generate-captions", {
        fileId: videoInfo.fileId,
        options: captionOptions
      });

      setTranscript(response.data.transcript || "");
      setCaptions(response.data.captions || []);
      setProcessingState({
        active: false,
        progress: 100,
        label: "Captions regenerated"
      });
    } catch (error) {
      setErrorMessage(error?.response?.data?.error || error.message || "Caption regeneration failed");
      setProcessingState({
        active: false,
        progress: 0,
        label: "Failed"
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  const startRender = async () => {
    if (!videoInfo?.fileId || captions.length === 0) {
      return;
    }

    try {
      setErrorMessage("");
      const response = await api.post("/api/render-video", {
        fileId: videoInfo.fileId,
        resolution: exportResolution,
        stylePreset,
        styleOptions,
        captions
      });

      setRenderJob({
        jobId: response.data.jobId,
        status: response.data.status,
        progress: response.data.progress || 0,
        message: "Render queued"
      });
    } catch (error) {
      setRenderJob({
        status: "failed",
        progress: 0,
        message: "Render failed",
        error: error?.response?.data?.error || error.message
      });
    }
  };

  useEffect(() => {
    if (!renderJob?.jobId) {
      return;
    }

    const interval = setInterval(async () => {
      try {
        const response = await api.get(`/api/render-video/${renderJob.jobId}`);
        setRenderJob(response.data);

        if (response.data.status === "completed" || response.data.status === "failed") {
          clearInterval(interval);
        }
      } catch (error) {
        setRenderJob((previous) => ({
          ...previous,
          status: "failed",
          error: error?.response?.data?.error || error.message
        }));
        clearInterval(interval);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [renderJob?.jobId]);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 md:py-10">
      <header className="glass-card mb-6 overflow-hidden p-6">
        <div className="relative">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">Internal Content Tool</p>
          <h1 className="heading-font mt-2 text-3xl font-bold leading-tight text-slate-900 md:text-4xl">
            Hinglish Caption Engine
          </h1>
          <p className="mt-3 max-w-3xl text-sm text-slate-600 md:text-base">
            Upload, transcribe with Whisper, convert to Hinglish, preview captions, and export burned-in video up to
            4K resolution.
          </p>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="space-y-6">
          <VideoUploader
            onUpload={uploadVideo}
            isUploading={isUploading}
            uploadProgress={uploadProgress}
            fileMeta={videoInfo}
            errorMessage={errorMessage}
          />

          {(isUploading || processingState.active) && (
            <ProgressBar
              progress={isUploading ? uploadProgress : processingState.progress}
              label={isUploading ? "Uploading video..." : processingState.label}
            />
          )}

          <VideoPreview videoUrl={videoInfo?.videoUrl} captions={captions} styleOptions={styleOptions} />
        </div>

        <div className="space-y-6">
          <CaptionEditor
            transcript={transcript}
            captions={captions}
            onCaptionsChange={setCaptions}
            stylePreset={stylePreset}
            onStylePresetChange={setStylePreset}
            styleOptions={styleOptions}
            onStyleOptionsChange={setStyleOptions}
            captionOptions={captionOptions}
            onCaptionOptionsChange={setCaptionOptions}
            onRegenerate={regenerateCaptions}
            isRegenerating={isRegenerating}
          />

          <ExportPanel
            resolution={exportResolution}
            onResolutionChange={setExportResolution}
            onRender={startRender}
            renderJob={renderJob}
            canRender={Boolean(videoInfo?.fileId && captions.length > 0)}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
