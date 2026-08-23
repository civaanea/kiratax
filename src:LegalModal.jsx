const C = {
  ink: "#372B5E", inkSoft: "#6B5F8A", line: "#DDD6EC",
  green: "#B92B7C", white: "#FFFFFF", overlay: "rgba(55,43,94,0.55)",
};

export default function LegalModal({ title, text, onClose, closeLabel = "Close" }) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: C.overlay,
        zIndex: 1000, display: "flex", alignItems: "center",
        justifyContent: "center", padding: 18,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: C.white, borderRadius: 10, maxWidth: 640, width: "100%",
          maxHeight: "85vh", display: "flex", flexDirection: "column",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        <div style={{
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "16px 20px", borderBottom: `1px solid ${C.line}`,
        }}>
          <div style={{ fontFamily: "Georgia, serif", fontSize: 18, fontWeight: 700, color: C.ink }}>
            {title}
          </div>
          <button
            onClick={onClose}
            aria-label={closeLabel}
            style={{
              border: "none", background: "transparent", fontSize: 22,
              color: C.inkSoft, cursor: "pointer", lineHeight: 1, padding: 4,
            }}
          >
            ×
          </button>
        </div>
        <div style={{
          padding: "18px 20px", overflowY: "auto", fontSize: 13.5,
          lineHeight: 1.65, color: C.ink, whiteSpace: "pre-line",
        }}>
          {text}
        </div>
        <div style={{ padding: "14px 20px", borderTop: `1px solid ${C.line}` }}>
          <button
            onClick={onClose}
            style={{
              width: "100%", padding: "10px", background: C.green, color: C.white,
              border: "none", borderRadius: 6, fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            {closeLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
