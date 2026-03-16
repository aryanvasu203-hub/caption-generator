import { useRef } from "react";

function VideoUploader({ onUpload, isUploading, uploadProgress, fileMeta, errorMessage }) {
  const inputRef = useRef(null);

  const openFilePicker = () => {
    inputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    onUpload(file);
    event.target.value = "";
  };

  return (
    <section className="glass-card p-5">
      <h2 className="section-title">1. Upload Video</h2>
      <p className="mt-1 text-sm text-slate-600">
        Supported formats: <span className="font-semibold">mp4, mov, mkv</span>. 4K input supported.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={openFilePicker}
          disabled={isUploading}
          className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          {isUploading ? "Uploading..." : "Upload Video"}
        </button>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".mp4,.mov,.mkv,video/mp4,video/quicktime,video/x-matroska"
          onChange={handleFileChange}
        />
        <span className="text-sm font-medium text-slate-700">{Math.round(uploadProgress)}% uploaded</span>
      </div>

      {fileMeta ? (
        <div className="mt-4 rounded-xl bg-slate-100/90 p-3 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{fileMeta.originalName}</p>
          <p>
            Resolution: {fileMeta.resolution?.width || "-"} x {fileMeta.resolution?.height || "-"}
          </p>
          <p>Duration: {Math.round(fileMeta.duration || 0)}s</p>
        </div>
      ) : null}

      {errorMessage ? <p className="mt-3 text-sm font-medium text-red-600">{errorMessage}</p> : null}
    </section>
  );
}

export default VideoUploader;

