function ProgressBar({ progress = 0, label = "Processing..." }) {
  const normalized = Math.max(0, Math.min(100, Number(progress) || 0));

  return (
    <div className="glass-card p-4">
      <div className="mb-2 flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-700">{label}</p>
        <span className="text-sm font-bold text-slate-900">{Math.round(normalized)}%</span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-orange-500 to-teal-500 transition-all duration-500"
          style={{ width: `${normalized}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;

