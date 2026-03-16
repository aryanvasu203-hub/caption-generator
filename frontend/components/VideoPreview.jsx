import { useMemo, useState } from "react";

function VideoPreview({ videoUrl, captions = [], styleOptions = {} }) {
  const [currentTime, setCurrentTime] = useState(0);

  const activeCaption = useMemo(() => {
    return captions.find((caption) => currentTime >= caption.start && currentTime <= caption.end);
  }, [captions, currentTime]);

  const previewCaptionStyle = {
    fontSize: `${Math.max(18, Math.round((Number(styleOptions.fontSize) || 46) * 0.52))}px`,
    color: styleOptions.fontColor || "#FFFFFF",
    backgroundColor: styleOptions.backgroundHighlight
      ? `${styleOptions.backgroundColor || "#000000"}CC`
      : "transparent",
    textAlign: styleOptions.centerAlign ? "center" : "left",
    fontWeight: styleOptions.bold ? 700 : 500
  };

  return (
    <section className="glass-card p-5">
      <h2 className="section-title">2. Video Preview</h2>
      <p className="mt-1 text-sm text-slate-600">Preview captions before export.</p>

      {videoUrl ? (
        <div className="relative mt-4 overflow-hidden rounded-2xl bg-black">
          <video
            src={videoUrl}
            controls
            className="aspect-video w-full"
            onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
          />
          {activeCaption ? (
            <div
              className={`pointer-events-none absolute bottom-5 left-1/2 w-[92%] -translate-x-1/2 ${
                styleOptions.centerAlign ? "text-center" : "text-left"
              }`}
            >
              <span
                className="inline-block rounded-lg px-3 py-1 leading-tight whitespace-pre-line"
                style={previewCaptionStyle}
              >
                {activeCaption.text}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-sm text-slate-500">
          Upload a video to enable preview.
        </div>
      )}
    </section>
  );
}

export default VideoPreview;

