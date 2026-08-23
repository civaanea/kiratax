import { useState, useRef } from "react";
import { t } from "./i18n";

const MAX_BYTES = 20 * 1024 * 1024; // 20MB — covers a scanned audited FS comfortably
const ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const C = {
  paper: "#F5F2FA", ink: "#372B5E", inkSoft: "#6B5F8A",
  line: "#DDD6EC", green: "#B92B7C", greenPale: "#F9E9F3",
  amber: "#B07816", amberPale: "#FBF3E0", red: "#8E2F2F", white: "#FFFFFF",
};

async function extractPdfText(file) {
  const pdfjsLib = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const workerUrl = (await import("pdfjs-dist/legacy/build/pdf.worker.mjs?url")).default;
  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

  const buf = await file.arrayBuffer();
  const doc = await pdfjsLib.getDocument({ data: buf }).promise;
  let text = "";
  const maxPages = Math.min(doc.numPages, 40); // face-of-accounts figures are always early; caps cost
  for (let i = 1; i <= maxPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    text += content.items.map((it) => it.str).join(" ") + "\n";
  }
  return text;
}

async function extractDocxText(file) {
  const mammoth = (await import("mammoth/mammoth.browser")).default;
  const buf = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer: buf });
  return result.value || "";
}

const FIELD_LABELS = {
  en: {
    companyName: "Company name",
    netProfitBeforeTax: "Net profit before tax",
    grossIncome: "Gross business income",
    paidUpCapital: "Paid-up share capital",
    depreciation: "Depreciation",
  },
  ms: {
    companyName: "Nama syarikat",
    netProfitBeforeTax: "Keuntungan bersih sebelum cukai",
    grossIncome: "Pendapatan perniagaan kasar",
    paidUpCapital: "Modal saham berbayar",
    depreciation: "Susut nilai",
  },
};

export default function UploadFinancials({ lang, onApply }) {
  const [status, setStatus] = useState("idle"); // idle | reading | extracting | done | error
  const [error, setError] = useState("");
  const [fileName, setFileName] = useState("");
  const [result, setResult] = useState(null); // { companyName, netProfitBeforeTax, grossIncome, paidUpCapital, depreciation, notFound }
  const [checked, setChecked] = useState({});
  const inputRef = useRef(null);

  const L = {
    en: {
      title: "Upload financial statement (optional)",
      sub: "PDF or Word (.docx) · one document at a time · max 20MB",
      button: "Choose file",
      dragText: "or drag a file here",
      reading: "Reading document…",
      extracting: "Looking for figures…",
      errorSize: "That file is larger than 20MB. Please upload a smaller file.",
      errorType: "Only PDF and Word (.docx) files are supported right now.",
      errorNoText: "Couldn't read text from this file — if it's a scanned PDF, please enter the figures manually below.",
      errorGeneric: "Something went wrong extracting figures. Please enter the figures manually below.",
      errorNoKey: "Extraction isn't configured on this deployment yet (missing API key). Please enter the figures manually below.",
      foundTitle: "Found in your document — review before applying",
      notFoundTitle: "Not found — please enter these manually",
      notFoundNote: "This is expected: asset registers, lease details, prior-year balances, and donation records aren't in a financial statement and always need manual entry.",
      apply: "Apply checked fields to the form",
      removeFile: "Remove file",
      aiNote: "This document's text is sent to Claude (Anthropic) to identify these figures. No other data leaves your browser. You must verify every figure against the source document before relying on it.",
    },
    ms: {
      title: "Muat naik penyata kewangan (pilihan)",
      sub: "PDF atau Word (.docx) · satu dokumen setiap kali · maksimum 20MB",
      button: "Pilih fail",
      dragText: "atau seret fail ke sini",
      reading: "Membaca dokumen…",
      extracting: "Mencari angka…",
      errorSize: "Fail itu melebihi 20MB. Sila muat naik fail yang lebih kecil.",
      errorType: "Hanya fail PDF dan Word (.docx) disokong buat masa ini.",
      errorNoText: "Tidak dapat membaca teks daripada fail ini — jika ia PDF hasil imbasan, sila masukkan angka secara manual di bawah.",
      errorGeneric: "Terdapat masalah semasa mengekstrak angka. Sila masukkan angka secara manual di bawah.",
      errorNoKey: "Pengekstrakan belum dikonfigurasi pada penyebaran ini (kunci API tiada). Sila masukkan angka secara manual di bawah.",
      foundTitle: "Ditemui dalam dokumen anda — semak sebelum digunakan",
      notFoundTitle: "Tidak ditemui — sila masukkan ini secara manual",
      notFoundNote: "Ini dijangka: daftar aset, butiran pajakan, baki tahun sebelumnya, dan rekod derma tiada dalam penyata kewangan dan sentiasa memerlukan kemasukan manual.",
      apply: "Guna medan yang ditanda pada borang",
      removeFile: "Buang fail",
      aiNote: "Teks dokumen ini dihantar kepada Claude (Anthropic) untuk mengenal pasti angka ini. Tiada data lain meninggalkan pelayar anda. Anda mesti sahkan setiap angka berbanding dokumen sumber sebelum bergantung kepadanya.",
    },
  };
  const c = L[lang] || L.en;
  const fieldLabels = FIELD_LABELS[lang] || FIELD_LABELS.en;

  const reset = () => {
    setStatus("idle"); setError(""); setFileName(""); setResult(null); setChecked({});
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleFile = async (file) => {
    setError("");
    if (!file) return;

    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    const isDocx = file.name.toLowerCase().endsWith(".docx") ||
      file.type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    if (!isPdf && !isDocx) {
      setError(c.errorType);
      setStatus("error");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError(c.errorSize);
      setStatus("error");
      return;
    }

    setFileName(file.name);
    setStatus("reading");
    try {
      const text = isPdf ? await extractPdfText(file) : await extractDocxText(file);

      if (!text || text.trim().length < 50) {
        setError(c.errorNoText);
        setStatus("error");
        return;
      }

      setStatus("extracting");
      const res = await fetch("/.netlify/functions/extract-financials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, lang }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error && data.error.includes("ANTHROPIC_API_KEY") ? c.errorNoKey : c.errorGeneric);
        setStatus("error");
        return;
      }

      setResult(data);
      const initialChecked = {};
      Object.keys(fieldLabels).forEach((k) => { if (data[k] !== null && data[k] !== undefined) initialChecked[k] = true; });
      setChecked(initialChecked);
      setStatus("done");
    } catch (e) {
      setError(c.errorGeneric);
      setStatus("error");
    }
  };

  const applyFields = () => {
    if (!result) return;
    const toApply = {};
    Object.keys(fieldLabels).forEach((k) => {
      if (checked[k] && result[k] !== null && result[k] !== undefined) toApply[k] = result[k];
    });
    onApply(toApply);
  };

  const foundKeys = result ? Object.keys(fieldLabels).filter((k) => result[k] !== null && result[k] !== undefined) : [];
  const notFoundKeys = result ? Object.keys(fieldLabels).filter((k) => result[k] === null || result[k] === undefined) : [];

  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 8, marginBottom: 10, background: C.white, padding: "15px 15px 16px" }}>
      <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 16, color: C.ink, fontWeight: 600, marginBottom: 2 }}>
        {c.title}
      </div>
      <div style={{ fontSize: 12, color: C.inkSoft, marginBottom: 12 }}>{c.sub}</div>

      {status === "idle" && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => { e.preventDefault(); handleFile(e.dataTransfer.files[0]); }}
          style={{
            border: `1.5px dashed ${C.line}`, borderRadius: 8, padding: "22px 16px",
            textAlign: "center", background: C.paper,
          }}
        >
          <input
            ref={inputRef} type="file" accept={ACCEPT} style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />
          <button
            onClick={() => inputRef.current && inputRef.current.click()}
            style={{
              background: C.green, color: C.white, border: "none", borderRadius: 6,
              padding: "9px 18px", fontSize: 14, fontWeight: 700, cursor: "pointer",
            }}
          >
            {c.button}
          </button>
          <div style={{ fontSize: 12.5, color: C.inkSoft, marginTop: 8 }}>{c.dragText}</div>
        </div>
      )}

      {(status === "reading" || status === "extracting") && (
        <div style={{ padding: "16px 0", textAlign: "center", fontSize: 13.5, color: C.inkSoft }}>
          <div style={{ marginBottom: 6, fontWeight: 600, color: C.ink }}>{fileName}</div>
          {status === "reading" ? c.reading : c.extracting}
        </div>
      )}

      {status === "error" && (
        <div>
          <div style={{
            background: C.amberPale, borderLeft: `3px solid ${C.amber}`, borderRadius: "0 6px 6px 0",
            padding: "10px 13px", fontSize: 13, color: C.ink, marginBottom: 10, lineHeight: 1.5,
          }}>
            {error}
          </div>
          <button onClick={reset} style={{
            border: `1px solid ${C.green}`, background: C.greenPale, color: C.green,
            borderRadius: 6, padding: "7px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer",
          }}>{c.removeFile}</button>
        </div>
      )}

      {status === "done" && result && (
        <div>
          <div style={{ fontSize: 13, fontWeight: 600, color: C.ink, marginBottom: 8 }}>{fileName}</div>

          {foundKeys.length > 0 && (
            <>
              <div style={{ fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: C.green, fontWeight: 700, marginBottom: 8 }}>
                {c.foundTitle}
              </div>
              {foundKeys.map((k) => (
                <label key={k} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={!!checked[k]}
                    onChange={(e) => setChecked((p) => ({ ...p, [k]: e.target.checked }))}
                  />
                  <span style={{ fontSize: 13.5, color: C.ink }}>
                    <strong>{fieldLabels[k]}:</strong>{" "}
                    {k === "companyName" ? result[k] : `RM ${Number(result[k]).toLocaleString("en-MY", { minimumFractionDigits: 2 })}`}
                  </span>
                </label>
              ))}
            </>
          )}

          {notFoundKeys.length > 0 && (
            <div style={{ marginTop: 10, marginBottom: 4 }}>
              <div style={{ fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: C.inkSoft, fontWeight: 700, marginBottom: 4 }}>
                {c.notFoundTitle}
              </div>
              <div style={{ fontSize: 12.5, color: C.inkSoft, marginBottom: 6 }}>
                {notFoundKeys.map((k) => fieldLabels[k]).join(", ")}
              </div>
              <div style={{ fontSize: 11.5, color: C.inkSoft, fontStyle: "italic" }}>{c.notFoundNote}</div>
            </div>
          )}

          <div style={{ fontSize: 11, color: C.inkSoft, marginTop: 12, marginBottom: 12, lineHeight: 1.5 }}>
            {c.aiNote}
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            {foundKeys.length > 0 && (
              <button onClick={applyFields} style={{
                background: C.green, color: C.white, border: "none", borderRadius: 6,
                padding: "9px 16px", fontSize: 13.5, fontWeight: 700, cursor: "pointer",
              }}>{c.apply}</button>
            )}
            <button onClick={reset} style={{
              border: `1px solid ${C.line}`, background: C.white, color: C.inkSoft,
              borderRadius: 6, padding: "9px 16px", fontSize: 13.5, cursor: "pointer",
            }}>{c.removeFile}</button>
          </div>
        </div>
      )}
    </div>
  );
}
