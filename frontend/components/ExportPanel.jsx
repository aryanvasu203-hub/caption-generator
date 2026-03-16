import ProgressBar from "./ProgressBar";

function ExportPanel({ resolution, onResolutionChange, onRender, renderJob, canRender }) {
  const isRendering = renderJob && (renderJob.status === "queued" || renderJob.status === "processing");

  return (
    <section className="glass-card p-5">
      <h2 className="section-title">4. Export Video</h2>
      <p className="mt-1 text-sm text-slate-600">Burn captions and download final `captioned_video.mp4`.</p>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <select
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700"
          value={resolution}
          onChange={(event) => onResolutionChange(event.target.value)}
        >
          <option value="original">Original resolution</option>
          <option value="1080p">1080p</option>
          <option value="4k">4K</option>
        </select>
        <button
          type="button"
          onClick={onRender}
          disabled={!canRender || isRendering}
          className="rounded-xl bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-orange-300"
        >
          {isRendering ? "Rendering..." : "Export"}
        </button>
      </div>

      {renderJob ? (
        <div className="mt-4 space-y-3">
          {(renderJob.status === "processing" || renderJob.status === "queued") && (
            <ProgressBar progress={renderJob.progress} label={renderJob.message || "Rendering captioned video"} />
          )}

          {renderJob.status === "completed" ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
              <p className="font-semibold">Render complete.</p>
              <a
                className="mt-2 inline-flex rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                href={renderJob.downloadUrl}
                download="captioned_video.mp4"
              >
                Download Captioned Video
              </a>
            </div>
          ) : null}

          {renderJob.status === "failed" ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
              <p className="font-semibold">Render failed.</p>
              <p>{renderJob.error || "Please check FFmpeg configuration and try again."}</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

export default ExportPanel;
