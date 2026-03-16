function CaptionEditor({
  transcript,
  captions,
  onCaptionsChange,
  stylePreset,
  onStylePresetChange,
  styleOptions,
  onStyleOptionsChange,
  captionOptions,
  onCaptionOptionsChange,
  onRegenerate,
  isRegenerating
}) {
  const updateStyleOption = (key, value) => {
    onStyleOptionsChange({
      ...styleOptions,
      [key]: value
    });
  };

  const updateCaptionOption = (key, value) => {
    onCaptionOptionsChange({
      ...captionOptions,
      [key]: value
    });
  };

  const updateCaptionText = (index, text) => {
    const nextCaptions = captions.map((caption, currentIndex) =>
      currentIndex === index
        ? {
            ...caption,
            text
          }
        : caption
    );
    onCaptionsChange(nextCaptions);
  };

  return (
    <section className="glass-card p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="section-title">3. Caption Editor</h2>
          <p className="mt-1 text-sm text-slate-600">
            Hinglish conversion, segmentation, style controls, and bonus caption tools.
          </p>
        </div>
        <button
          type="button"
          onClick={onRegenerate}
          disabled={isRegenerating}
          className="rounded-xl border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRegenerating ? "Regenerating..." : "Regenerate"}
        </button>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <p className="field-label">Transcript Preview</p>
          <textarea
            className="mt-2 h-24 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-700"
            value={transcript}
            readOnly
          />
        </div>
        <div>
          <p className="field-label">Caption Style</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <select
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              value={stylePreset}
              onChange={(event) => onStylePresetChange(event.target.value)}
            >
              <option value="classic">Classic</option>
              <option value="bold-reels">Bold reels</option>
              <option value="podcast">Podcast</option>
            </select>
            <input
              type="number"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              value={styleOptions.fontSize}
              min={24}
              max={72}
              onChange={(event) => updateStyleOption("fontSize", Number(event.target.value))}
              placeholder="Font size"
            />
            <input
              type="color"
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white"
              value={styleOptions.fontColor}
              onChange={(event) => updateStyleOption("fontColor", event.target.value)}
            />
            <input
              type="color"
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white"
              value={styleOptions.backgroundColor}
              onChange={(event) => updateStyleOption("backgroundColor", event.target.value)}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-3 text-sm text-slate-700">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={styleOptions.backgroundHighlight}
                onChange={(event) => updateStyleOption("backgroundHighlight", event.target.checked)}
              />
              Background highlight
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={styleOptions.centerAlign}
                onChange={(event) => updateStyleOption("centerAlign", event.target.checked)}
              />
              Center alignment
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={styleOptions.bold}
                onChange={(event) => updateStyleOption("bold", event.target.checked)}
              />
              Bold text
            </label>
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
        <p className="field-label">Bonus Features</p>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={captionOptions.autoEmojiCaptions}
              onChange={(event) => updateCaptionOption("autoEmojiCaptions", event.target.checked)}
            />
            Auto emoji captions
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={captionOptions.highlightKeywords}
              onChange={(event) => updateCaptionOption("highlightKeywords", event.target.checked)}
            />
            Highlight keywords
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={captionOptions.autoHookCaptions}
              onChange={(event) => updateCaptionOption("autoHookCaptions", event.target.checked)}
            />
            Auto hook caption
          </label>
          <select
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            value={captionOptions.hookTemplate}
            onChange={(event) => updateCaptionOption("hookTemplate", event.target.value)}
          >
            <option value="high-energy">Hook: High energy</option>
            <option value="educator">Hook: Educator</option>
            <option value="podcast">Hook: Podcast</option>
            <option value="none">Hook: None</option>
          </select>
          <select
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
            value={captionOptions.captionTemplate}
            onChange={(event) => updateCaptionOption("captionTemplate", event.target.value)}
          >
            <option value="none">Template: None</option>
            <option value="listicle">Template: Listicle</option>
            <option value="podcast-lower-third">Template: Podcast lower third</option>
          </select>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min={2}
              max={6}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              value={captionOptions.maxWordsPerLine}
              onChange={(event) => updateCaptionOption("maxWordsPerLine", Number(event.target.value))}
              title="Max words per line"
            />
            <input
              type="number"
              min={1}
              max={2}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
              value={captionOptions.maxLinesPerCaption}
              onChange={(event) => updateCaptionOption("maxLinesPerCaption", Number(event.target.value))}
              title="Max lines per caption"
            />
          </div>
        </div>
      </div>

      <div className="mt-5">
        <p className="field-label">Caption Preview</p>
        {captions.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-3 text-sm text-slate-500">
            Captions will appear here after processing.
          </p>
        ) : (
          <div className="mt-2 max-h-72 space-y-2 overflow-y-auto pr-1">
            {captions.map((caption, index) => (
              <div key={`${caption.start}-${caption.end}-${index}`} className="rounded-xl border border-slate-200 bg-white p-3">
                <p className="mb-1 text-xs font-semibold text-slate-500">
                  {caption.start.toFixed(2)}s - {caption.end.toFixed(2)}s
                </p>
                <textarea
                  className="h-16 w-full rounded-lg border border-slate-300 px-2 py-1 text-sm text-slate-700"
                  value={caption.text}
                  onChange={(event) => updateCaptionText(index, event.target.value)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default CaptionEditor;

