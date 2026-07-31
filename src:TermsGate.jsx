import { useState } from "react";
import { DISCLAIMER_TEXT, TERMS_TEXT } from "./legal";
import LegalModal from "./LegalModal";

const C = {
  ink: "#182A3A", inkSoft: "#4A5D6E", line: "#D7DEE2",
  green: "#17614A", greenPale: "#EAF3EF", amber: "#9A5B10",
  amberPale: "#FBF3E4", white: "#FFFFFF", paper: "#FAFBF8",
};

const STORAGE_KEY = "kiratax_terms_accepted_v1";

export function hasAcceptedTerms() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "yes";
  } catch {
    return false;
  }
}

export default function TermsGate({ onAccept }) {
  const [checked, setChecked] = useState(false);
  const [openModal, setOpenModal] = useState(null); // "terms" | "disclaimer" | null

  const accept = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "yes");
    } catch {
      /* ignore storage errors, still let them proceed for this session */
    }
    onAccept();
  };

  return (
    <div style={{
      minHeight: "100vh", background: C.ink, display: "flex",
      alignItems: "center", justifyContent: "center", padding: 18,
    }}>
      <div style={{
        background: C.white, borderRadius: 12, maxWidth: 520, width: "100%",
        padding: "28px 26px", boxShadow: "0 20px 60px rgba(0,0,0,0.35)",
      }}>
        <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: C.green, fontWeight: 700, marginBottom: 8 }}>
          Before you use KiraTax
        </div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 22, fontWeight: 700, color: C.ink, marginBottom: 12 }}>
          This is a draft tool, not tax advice.
        </div>

        <div style={{
          background: C.amberPale, borderLeft: `3px solid ${C.amber}`,
          borderRadius: "0 6px 6px 0", padding: "12px 14px", fontSize: 13.5,
          color: C.ink, lineHeight: 1.55, marginBottom: 16,
        }}>
          KiraTax has not been reviewed by a licensed tax agent. Its results have shown
          meaningful differences from real filed tax positions in testing. Nothing it
          produces should be filed or relied on without review by a tax agent licensed
          under section 153 of the Income Tax Act 1967.
        </div>

        <div style={{ fontSize: 13.5, color: C.inkSoft, lineHeight: 1.6, marginBottom: 18 }}>
          Please read the{" "}
          <button
            onClick={() => setOpenModal("disclaimer")}
            style={{ border: "none", background: "none", color: C.green, fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline", font: "inherit" }}
          >
            Disclaimer
          </button>{" "}
          and{" "}
          <button
            onClick={() => setOpenModal("terms")}
            style={{ border: "none", background: "none", color: C.green, fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline", font: "inherit" }}
          >
            Terms &amp; Conditions
          </button>{" "}
          before continuing.
        </div>

        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", marginBottom: 18 }}>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
          />
          <span style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.5 }}>
            I understand KiraTax produces draft, unreviewed computations only, I have
            read the Disclaimer and Terms &amp; Conditions, and I agree to them.
          </span>
        </label>

        <button
          onClick={accept}
          disabled={!checked}
          style={{
            width: "100%", padding: "13px", borderRadius: 8, border: "none",
            fontSize: 15, fontWeight: 700, cursor: checked ? "pointer" : "not-allowed",
            background: checked ? C.green : C.line,
            color: checked ? C.white : C.inkSoft,
          }}
        >
          I Agree &amp; Continue
        </button>
      </div>

      {openModal === "terms" && (
        <LegalModal title="Terms & Conditions" text={TERMS_TEXT} onClose={() => setOpenModal(null)} />
      )}
      {openModal === "disclaimer" && (
        <LegalModal title="Disclaimer" text={DISCLAIMER_TEXT} onClose={() => setOpenModal(null)} />
      )}
    </div>
  );
}
