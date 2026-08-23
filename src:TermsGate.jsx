import { useState } from "react";
import { getLegalText } from "./legal";
import LegalModal from "./LegalModal";

const C = {
  ink: "#372B5E", inkSoft: "#6B5F8A", line: "#DDD6EC",
  green: "#B92B7C", greenPale: "#F9E9F3", amber: "#B07816",
  amberPale: "#FBF3E0", white: "#FFFFFF", paper: "#F5F2FA",
};

const STORAGE_KEY = "kiratax_terms_accepted_v1";

export function hasAcceptedTerms() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "yes";
  } catch {
    return false;
  }
}

const COPY = {
  en: {
    before: "Before you use KiraTax",
    title: "This is a draft tool, not tax advice.",
    warning: "KiraTax has not been reviewed by a licensed tax agent. Its results have shown meaningful differences from real filed tax positions in testing. Nothing it produces should be filed or relied on without review by a tax agent licensed under section 153 of the Income Tax Act 1967.",
    readPrefix: "Please read the",
    disclaimer: "Disclaimer",
    and: "and",
    terms: "Terms & Conditions",
    readSuffix: "before continuing.",
    checkbox: "I understand KiraTax produces draft, unreviewed computations only, I have read the Disclaimer and Terms & Conditions, and I agree to them.",
    agree: "I Agree & Continue",
  },
  ms: {
    before: "Sebelum anda menggunakan KiraTax",
    title: "Ini adalah alat draf, bukan nasihat cukai.",
    warning: "KiraTax belum disemak oleh ejen cukai berlesen. Keputusannya telah menunjukkan perbezaan ketara daripada kedudukan cukai difailkan sebenar dalam ujian. Tiada apa yang dihasilkannya patut difailkan atau dipercayai tanpa semakan oleh ejen cukai yang berlesen di bawah seksyen 153 Akta Cukai Pendapatan 1967.",
    readPrefix: "Sila baca",
    disclaimer: "Penafian",
    and: "dan",
    terms: "Terma & Syarat",
    readSuffix: "sebelum meneruskan.",
    checkbox: "Saya faham KiraTax menghasilkan pengiraan draf yang belum disemak sahaja, saya telah membaca Penafian dan Terma & Syarat, dan saya bersetuju dengannya.",
    agree: "Saya Bersetuju & Teruskan",
  },
};

function LangToggleSmall({ lang, onChange }) {
  return (
    <button
      onClick={() => onChange(lang === "en" ? "ms" : "en")}
      aria-label="Switch language / Tukar bahasa"
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        border: `1px solid ${C.line}`, background: C.paper,
        color: C.ink, borderRadius: 20, padding: "4px 10px", fontSize: 12,
        fontWeight: 700, cursor: "pointer",
      }}
    >
      <span aria-hidden="true">🌐</span>
      <span style={{ opacity: lang === "en" ? 1 : 0.5 }}>EN</span>
      <span style={{ opacity: 0.4 }}>/</span>
      <span style={{ opacity: lang === "ms" ? 1 : 0.5 }}>BM</span>
    </button>
  );
}

export default function TermsGate({ onAccept, lang = "en", onChangeLang }) {
  const [checked, setChecked] = useState(false);
  const [openModal, setOpenModal] = useState(null); // "terms" | "disclaimer" | null
  const c = COPY[lang] || COPY.en;
  const legal = getLegalText(lang);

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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
          <div style={{ fontSize: 11, letterSpacing: "0.12em", textTransform: "uppercase", color: C.green, fontWeight: 700 }}>
            {c.before}
          </div>
          {onChangeLang && <LangToggleSmall lang={lang} onChange={onChangeLang} />}
        </div>
        <div style={{ fontFamily: "Georgia, serif", fontSize: 22, fontWeight: 700, color: C.ink, marginBottom: 12 }}>
          {c.title}
        </div>

        <div style={{
          background: C.amberPale, borderLeft: `3px solid ${C.amber}`,
          borderRadius: "0 6px 6px 0", padding: "12px 14px", fontSize: 13.5,
          color: C.ink, lineHeight: 1.55, marginBottom: 16,
        }}>
          {c.warning}
        </div>

        <div style={{ fontSize: 13.5, color: C.inkSoft, lineHeight: 1.6, marginBottom: 18 }}>
          {c.readPrefix}{" "}
          <button
            onClick={() => setOpenModal("disclaimer")}
            style={{ border: "none", background: "none", color: C.green, fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline", font: "inherit" }}
          >
            {c.disclaimer}
          </button>{" "}
          {c.and}{" "}
          <button
            onClick={() => setOpenModal("terms")}
            style={{ border: "none", background: "none", color: C.green, fontWeight: 700, cursor: "pointer", padding: 0, textDecoration: "underline", font: "inherit" }}
          >
            {c.terms}
          </button>{" "}
          {c.readSuffix}
        </div>

        <label style={{ display: "flex", gap: 10, alignItems: "flex-start", cursor: "pointer", marginBottom: 18 }}>
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => setChecked(e.target.checked)}
            style={{ marginTop: 3, width: 16, height: 16, flexShrink: 0 }}
          />
          <span style={{ fontSize: 13.5, color: C.ink, lineHeight: 1.5 }}>
            {c.checkbox}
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
          {c.agree}
        </button>
      </div>

      {openModal === "terms" && (
        <LegalModal title={c.terms} text={legal.terms} onClose={() => setOpenModal(null)} closeLabel={lang === "ms" ? "Tutup" : "Close"} />
      )}
      {openModal === "disclaimer" && (
        <LegalModal title={c.disclaimer} text={legal.disclaimer} onClose={() => setOpenModal(null)} closeLabel={lang === "ms" ? "Tutup" : "Close"} />
      )}
    </div>
  );
}
