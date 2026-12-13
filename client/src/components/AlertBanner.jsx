import { AlertCircle, CheckCircle2, X } from "lucide-react";

export default function AlertBanner({ error, success, onClear }) {
  if (!error && !success) return null;

  const isError = Boolean(error);
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: "10px 14px",
        borderRadius: 10,
        marginBottom: 16,
        fontSize: "var(--fs-sm)",
        fontWeight: 500,
        background: isError ? "var(--danger-soft)" : "var(--success-soft)",
        color: isError ? "var(--danger)" : "var(--success)",
        border: `1px solid ${isError ? "#fecaca" : "#a7f3d0"}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {isError ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
        <span>{error || success}</span>
      </div>
      {onClear && (
        <button
          type="button"
          className="btn-icon"
          onClick={onClear}
          style={{ width: 24, height: 24 }}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
