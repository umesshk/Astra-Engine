export default function FileUpload({ onFiles, disabled }) {
  return (
    <label
      className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-600 bg-slate-900/50 px-6 py-10 transition hover:border-cyan-500/50 hover:bg-slate-900 ${disabled ? 'pointer-events-none opacity-50' : ''}`}
    >
      <input
        type="file"
        multiple
        accept=".js,.jsx,.mjs,.cjs,.ts,.tsx"
        className="hidden"
        disabled={disabled}
        onChange={(e) => onFiles(e.target.files)}
      />
      <span className="text-sm font-semibold text-slate-200">Drop files or click to upload</span>
      <span className="mt-1 text-xs text-slate-500">JavaScript / TypeScript (parsed as JS for AST)</span>
    </label>
  );
}
