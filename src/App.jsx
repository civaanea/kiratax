import { useState, useMemo } from "react";
import TermsGate, { hasAcceptedTerms } from "./TermsGate";
import LegalModal from "./LegalModal";
import { getLegalText } from "./legal";
import { t, CA_LABELS, EXP_LABELS } from "./i18n";
import UploadFinancials from "./UploadFinancials";

// ============================================================
// ENGINE — deterministic, mirrors tax_engine.py exactly.
// Rates current as of YA2026. Update constants each Budget.
// ============================================================
const SME_CAPITAL_LIMIT = 2500000;
const SME_INCOME_LIMIT = 50000000;
const SME_FOREIGN_PCT = 20;
const DONATION_CAP_PCT = 0.10;
const SVA_THRESHOLD = 2000;
const LEASE_CAP_STD = 50000;
const LEASE_CAP_NEW = 100000;
const LEASE_NEW_COST_LIMIT = 150000;

const CA_RATES = {
  plant_machinery_general: { ia: 0.20, aa: 0.14 },
  heavy_machinery_motor_vehicle: { ia: 0.20, aa: 0.20 },
  office_equipment_furniture: { ia: 0.20, aa: 0.10 },
  ict_equipment_computer: { ia: 0.20, aa: 0.20 },
  accelerated_heavy_machinery_ict_2026: { ia: 0.20, aa: 0.40 },
  small_value: { ia: 0, aa: 1.0 },
  unknown: { ia: null, aa: null },
};

const EXPENSE_PCT = {
  depreciation: 1.0,
  entertainment: 0.5,
  non_approved_donation: 1.0,
  fines_penalties: 1.0,
  other_non_allowable: 1.0,
};

const n = (v) => {
  const x = parseFloat(String(v).replace(/,/g, ""));
  return isNaN(x) ? 0 : x;
};
const fmt = (v) =>
  v.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function computeTax(state, lang) {
  const T = (key, vars) => t(lang, key, vars);
  const flags = [T("flag_not_validated")];

  const disqual = [];
  if (!state.isResident) disqual.push(T("disqual_not_resident"));
  if (n(state.paidUpCapital) > SME_CAPITAL_LIMIT) disqual.push(T("disqual_paid_up"));
  if (n(state.grossIncome) > SME_INCOME_LIMIT) disqual.push(T("disqual_gross_income"));
  if (n(state.foreignPct) > SME_FOREIGN_PCT) disqual.push(T("disqual_foreign"));
  if (state.controlledByLarge) disqual.push(T("disqual_controlled"));
  const isSme = disqual.length === 0;
  if (!isSme) flags.push(T("flag_non_sme", { reasons: disqual.join("; ") }));

  let addBacks = 0;
  const addBackRows = [];
  state.expenses.forEach((e) => {
    const amt = n(e.amount);
    if (amt <= 0) return;
    const pct = EXPENSE_PCT[e.category] ?? 1.0;
    const ab = amt * pct;
    addBacks += ab;
    addBackRows.push({ desc: e.desc || EXP_LABELS[lang][e.category], ab });
    if (e.category === "entertainment") flags.push(T("flag_entertainment"));
  });

  state.leases.forEach((l) => {
    const cost = n(l.carCost), prior = n(l.prior), curr = n(l.current);
    if (curr <= 0) return;
    const cap = l.isNew && cost <= LEASE_NEW_COST_LIMIT ? LEASE_CAP_NEW : LEASE_CAP_STD;
    const headroom = Math.max(cap - prior, 0);
    const ab = curr - Math.min(curr, headroom);
    if (ab > 0) {
      addBacks += ab;
      const desc = l.desc || T("lease_default_desc");
      addBackRows.push({ desc: T("row_lease_restriction", { desc }), ab });
      flags.push(T("flag_lease", { desc, cap: cap.toLocaleString(), amount: fmt(ab) }));
    }
  });

  const adjustedIncome = n(state.netProfit) + addBacks;

  let caCY = 0;
  const caRows = [];
  state.assets.forEach((a) => {
    const cost = n(a.cost);
    if (cost <= 0) return;
    if (a.category === "small_value" || (a.perItemUnder2k && cost <= SVA_THRESHOLD)) {
      caCY += cost;
      caRows.push({ desc: a.desc || T("small_value_default_desc"), claim: cost, note: T("note_small_value") });
      if (!isSme) flags.push(T("flag_small_value_non_sme"));
      return;
    }
    const r = CA_RATES[a.category];
    if (!r || r.ia === null) {
      caRows.push({ desc: a.desc || T("unclassified_asset_default_desc"), claim: 0, note: T("note_unrecognised") });
      flags.push(T("flag_unrecognised_asset", { desc: a.desc || T("unclassified_fallback"), cost: fmt(cost) }));
      return;
    }
    const claim = cost * (r.ia + r.aa);
    caCY += claim;
    caRows.push({ desc: a.desc || CA_LABELS[lang][a.category], claim, note: T("note_ia_aa", { ia: r.ia * 100, aa: r.aa * 100 }) });
  });

  const caBF = n(state.caBroughtForward);
  const caAvailable = caCY + caBF;
  const caUtilised = Math.min(caAvailable, Math.max(adjustedIncome, 0));
  const caCF = caAvailable - caUtilised;
  if (caCF > 0) flags.push(T("flag_ca_carried_forward", { amount: fmt(caCF) }));

  const statBeforeLoss = Math.max(adjustedIncome - caUtilised, 0);
  const lossBF = n(state.lossBroughtForward);
  const lossUsed = Math.min(lossBF, statBeforeLoss);
  const lossCF = lossBF - lossUsed;
  if (lossCF > 0) flags.push(T("flag_loss_carried_forward", { amount: fmt(lossCF) }));

  const statutoryIncome = statBeforeLoss - lossUsed;
  const aggregateIncome = statutoryIncome;

  const donations = n(state.donations);
  const donationCap = aggregateIncome * DONATION_CAP_PCT;
  const donationRelief = Math.min(donations, donationCap);
  if (donations > donationCap)
    flags.push(T("flag_donation_exceeds_cap", { donations: fmt(donations), cap: fmt(donationCap), excess: fmt(donations - donationRelief) }));

  const chargeable = Math.max(aggregateIncome - donationRelief, 0);

  const tiers = [];
  let tax = 0;
  if (!isSme) {
    tax = chargeable * 0.24;
    if (chargeable > 0) tiers.push({ band: T("tier_flat_non_sme"), amt: chargeable, rate: 0.24, tax });
  } else {
    let rem = chargeable, lower = 0;
    [[150000, 0.15], [600000, 0.17], [null, 0.24]].forEach(([upper, rate]) => {
      if (rem <= 0) return;
      const bandAmt = upper === null ? rem : Math.min(rem, upper - lower);
      if (bandAmt > 0) {
        const tx = bandAmt * rate;
        tax += tx;
        tiers.push({
          band: upper === null
            ? T("tier_above", { lower: lower.toLocaleString() })
            : T("tier_range", { lower: lower.toLocaleString(), upper: upper.toLocaleString() }),
          amt: bandAmt, rate, tax: tx,
        });
        rem -= bandAmt;
      }
      if (upper !== null) lower = upper;
    });
  }

  return {
    isSme, disqual, addBacks, addBackRows, adjustedIncome,
    caCY, caRows, caBF, caUtilised, caCF,
    lossUsed, lossCF, statutoryIncome, aggregateIncome,
    donationRelief, donationCap, chargeable, tiers, tax,
    effRate: chargeable > 0 ? (tax / chargeable) * 100 : 0,
    flags,
  };
}

const C = {
  paper: "#F5F2FA", ink: "#372B5E", inkSoft: "#6B5F8A",
  line: "#DDD6EC", green: "#B92B7C", greenPale: "#F9E9F3",
  amber: "#B07816", amberPale: "#FBF3E0", red: "#8E2F2F",
  white: "#FFFFFF",
};

const inputStyle = {
  width: "100%", padding: "9px 11px", fontSize: 15,
  border: `1px solid ${C.line}`, borderRadius: 6,
  background: C.white, color: C.ink, boxSizing: "border-box",
  fontVariantNumeric: "tabular-nums", outline: "none",
};

function InfoIcon({ text }) {
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <span style={{ position: "relative", display: "inline-block", marginLeft: 7, verticalAlign: "middle" }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); e.preventDefault(); setOpen((o) => !o); }}
        aria-label="What is this field for"
        aria-expanded={open}
        style={{
          width: 16, height: 16, borderRadius: "50%", border: `1px solid ${C.green}`,
          background: open ? C.green : C.greenPale, color: open ? C.white : C.green,
          fontSize: 11, fontStyle: "italic", fontFamily: "Georgia, 'Times New Roman', serif",
          fontWeight: 700, lineHeight: "14px", cursor: "pointer", padding: 0,
          display: "inline-flex", alignItems: "center", justifyContent: "center",
        }}
      >i</button>
      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute", zIndex: 60, top: "130%", left: 0, width: 230,
            background: C.ink, color: C.white, fontSize: 12, fontWeight: 400,
            textTransform: "none", letterSpacing: "normal", lineHeight: 1.5,
            padding: "9px 11px", borderRadius: 7, boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
          }}
        >
          {text}
        </div>
      )}
    </span>
  );
}

function Field({ label, info, children }) {
  return (
    <div style={{ display: "block", marginBottom: 12 }}>
      <div style={{
        fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: C.inkSoft,
        marginBottom: 5, fontWeight: 600, display: "flex", alignItems: "center",
      }}>
        {label}
        <InfoIcon text={info} />
      </div>
      {children}
    </div>
  );
}

function Num({ value, onChange, placeholder }) {
  return (
    <input inputMode="decimal" style={inputStyle} value={value}
      placeholder={placeholder || "0.00"} onChange={(e) => onChange(e.target.value)} />
  );
}

function Toggle({ checked, onChange, label, info }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12, userSelect: "none" }}>
      <div onClick={() => onChange(!checked)} style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
        <div style={{
          width: 38, height: 22, borderRadius: 11, position: "relative", transition: "background 0.15s",
          background: checked ? C.green : C.line, flexShrink: 0,
        }}>
          <div style={{
            position: "absolute", top: 2, left: checked ? 18 : 2, width: 18, height: 18,
            borderRadius: "50%", background: C.white, transition: "left 0.15s",
            boxShadow: "0 1px 2px rgba(0,0,0,0.25)",
          }} />
        </div>
        <span style={{ fontSize: 14, color: C.ink }}>{label}</span>
      </div>
      <InfoIcon text={info} />
    </div>
  );
}

function Section({ title, sub, open, onToggle, children }) {
  return (
    <div style={{ border: `1px solid ${C.line}`, borderRadius: 8, marginBottom: 10, background: C.white, overflow: "hidden" }}>
      <button onClick={onToggle} style={{
        width: "100%", textAlign: "left", padding: "13px 15px", background: "transparent",
        border: "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center",
      }}>
        <div>
          <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 16, color: C.ink, fontWeight: 600 }}>{title}</div>
          {sub && <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 2 }}>{sub}</div>}
        </div>
        <span style={{ color: C.inkSoft, fontSize: 18, transform: open ? "rotate(90deg)" : "none", transition: "transform 0.15s" }}>›</span>
      </button>
      {open && <div style={{ padding: "4px 15px 15px" }}>{children}</div>}
    </div>
  );
}

function RemoveBtn({ onClick, children }) {
  return (
    <button onClick={onClick} style={{
      border: "none", background: "transparent", color: C.red, fontSize: 13,
      cursor: "pointer", padding: "4px 0", textDecoration: "underline",
    }}>{children}</button>
  );
}

function AddBtn({ onClick, label }) {
  return (
    <button onClick={onClick} style={{
      border: `1px dashed ${C.green}`, background: C.greenPale, color: C.green,
      borderRadius: 6, padding: "8px 14px", fontSize: 14, cursor: "pointer", fontWeight: 600,
    }}>+ {label}</button>
  );
}

function Row({ label, amount, indent, bold, rule, doubleRule, negative, muted }) {
  return (
    <div style={{
      display: "flex", justifyContent: "space-between", alignItems: "baseline",
      padding: "5px 0", paddingLeft: indent ? 16 : 0,
      borderTop: rule ? `1px solid ${C.ink}` : "none",
      fontWeight: bold ? 700 : 400,
      color: muted ? C.inkSoft : C.ink, fontSize: bold ? 15 : 14,
    }}>
      <span style={{ paddingRight: 12 }}>{label}</span>
      <span style={{
        fontFamily: "ui-monospace, 'SF Mono', Menlo, monospace",
        fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap",
        color: negative ? C.red : "inherit",
        borderBottom: doubleRule ? `3px double ${C.ink}` : "none",
        paddingBottom: doubleRule ? 2 : 0,
      }}>
        {negative && amount !== 0 ? `(${fmt(Math.abs(amount))})` : fmt(amount)}
      </span>
    </div>
  );
}

function TopBanner({ lang }) {
  return (
    <div style={{
      background: C.amber, color: C.white, textAlign: "center",
      fontSize: 12.5, fontWeight: 600, padding: "7px 14px", lineHeight: 1.4,
    }}>
      {t(lang, "top_banner")}
    </div>
  );
}

function LangToggle({ lang, onChange }) {
  return (
    <button
      onClick={() => onChange(lang === "en" ? "ms" : "en")}
      aria-label="Switch language / Tukar bahasa"
      style={{
        display: "inline-flex", alignItems: "center", gap: 6,
        border: "1px solid rgba(255,255,255,0.35)", background: "rgba(255,255,255,0.08)",
        color: C.white, borderRadius: 20, padding: "5px 11px", fontSize: 12.5,
        fontWeight: 700, cursor: "pointer", letterSpacing: "0.02em", flexShrink: 0,
      }}
    >
      <span aria-hidden="true" style={{ fontSize: 14 }}>🌐</span>
      <span style={{ opacity: lang === "en" ? 1 : 0.5 }}>EN</span>
      <span style={{ opacity: 0.4 }}>/</span>
      <span style={{ opacity: lang === "ms" ? 1 : 0.5 }}>BM</span>
    </button>
  );
}

function LegalFooter({ onOpen, lang }) {
  const disc = lang === "ms" ? "Penafian" : "Disclaimer";
  const terms = lang === "ms" ? "Terma & Syarat" : "Terms & Conditions";
  return (
    <div style={{
      maxWidth: 980, margin: "24px auto 0", padding: "16px 14px 40px",
      display: "flex", gap: 18, flexWrap: "wrap", fontSize: 12.5, color: C.inkSoft,
      borderTop: `1px solid ${C.line}`,
    }}>
      <span>© {new Date().getFullYear()} KiraTax</span>
      <button onClick={() => onOpen("disclaimer")} style={linkBtnStyle}>{disc}</button>
      <button onClick={() => onOpen("terms")} style={linkBtnStyle}>{terms}</button>
    </div>
  );
}
const linkBtnStyle = {
  border: "none", background: "none", color: "#B92B7C", cursor: "pointer",
  padding: 0, textDecoration: "underline", font: "inherit",
};

const LANG_STORAGE_KEY = "kiratax_lang_v1";

export default function App() {
  const [accepted, setAccepted] = useState(() => hasAcceptedTerms());
  const [openModal, setOpenModal] = useState(null);
  const [lang, setLang] = useState(() => {
    try {
      return localStorage.getItem(LANG_STORAGE_KEY) || "en";
    } catch {
      return "en";
    }
  });

  const changeLang = (next) => {
    setLang(next);
    try { localStorage.setItem(LANG_STORAGE_KEY, next); } catch { /* ignore */ }
  };

  const [open, setOpen] = useState({ co: true, pl: true, ab: false, ca: false, lease: false, bf: false });
  const [s, setS] = useState({
    companyName: "", isResident: true, paidUpCapital: "", grossIncome: "",
    foreignPct: "", controlledByLarge: false,
    netProfit: "",
    expenses: [{ desc: "", category: "depreciation", amount: "" }],
    assets: [],
    leases: [],
    caBroughtForward: "", lossBroughtForward: "", donations: "",
  });
  const [showResult, setShowResult] = useState(false);

  const set = (k, v) => setS((p) => ({ ...p, [k]: v }));
  const setArr = (k, i, field, v) =>
    setS((p) => ({ ...p, [k]: p[k].map((item, j) => (j === i ? { ...item, [field]: v } : item)) }));
  const addTo = (k, item) => setS((p) => ({ ...p, [k]: [...p[k], item] }));
  const rmFrom = (k, i) => setS((p) => ({ ...p, [k]: p[k].filter((_, j) => j !== i) }));

  const applyExtracted = (fields) => {
    setS((p) => {
      const next = { ...p };
      if (fields.companyName) next.companyName = fields.companyName;
      if (fields.netProfitBeforeTax !== undefined) next.netProfit = String(fields.netProfitBeforeTax);
      if (fields.grossIncome !== undefined) next.grossIncome = String(fields.grossIncome);
      if (fields.paidUpCapital !== undefined) next.paidUpCapital = String(fields.paidUpCapital);
      if (fields.depreciation !== undefined) {
        const existingIdx = p.expenses.findIndex((e) => e.category === "depreciation");
        const depRow = {
          desc: EXP_LABELS[lang]?.depreciation || "Depreciation",
          category: "depreciation",
          amount: String(fields.depreciation),
        };
        if (existingIdx >= 0) {
          next.expenses = p.expenses.map((e, i) => (i === existingIdx ? { ...e, amount: depRow.amount } : e));
        } else {
          next.expenses = [...p.expenses, depRow];
        }
      }
      return next;
    });
    setOpen((p) => ({ ...p, co: true, pl: true, ab: true }));
  };

  const r = useMemo(() => computeTax(s, lang), [s, lang]);
  const T = (key, vars) => t(lang, key, vars);

  if (!accepted) {
    return <TermsGate onAccept={() => setAccepted(true)} lang={lang} onChangeLang={changeLang} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: C.paper, padding: "0 0 20px" }}>
      <style>{`input:focus { border-color: ${C.green} !important; box-shadow: 0 0 0 2px ${C.greenPale}; } button:focus-visible { outline: 2px solid ${C.green}; outline-offset: 2px; } @media (prefers-reduced-motion: reduce) { * { transition: none !important; } } @media print { .no-print { display: none !important; } body { background: #fff; } .report-card { border: none !important; } }`}</style>

      <TopBanner lang={lang} />

      <div style={{ background: C.ink, padding: "22px 18px 20px", color: C.white }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.65, marginBottom: 6 }}>
              {T("header_eyebrow")}
            </div>
            <LangToggle lang={lang} onChange={changeLang} />
          </div>
          <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 24, fontWeight: 700 }}>
            <span style={{ color: "#E88BC4" }}>Kira</span>{T("header_title")}
          </div>
          <div style={{ fontSize: 13, opacity: 0.75, marginTop: 5, maxWidth: 560, lineHeight: 1.45 }}>
            {T("header_sub")}
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 980, margin: "0 auto", padding: "18px 14px", display: "grid", gridTemplateColumns: "1fr", gap: 18 }}>

        <div className="no-print">
          <UploadFinancials lang={lang} onApply={applyExtracted} />

          <Section title={T("section_a_title")} sub={T("section_a_sub")}
            open={open.co} onToggle={() => setOpen((p) => ({ ...p, co: !p.co }))}>
            <Field label={T("field_company_name")} info={T("info_company_name")}>
              <input style={inputStyle} value={s.companyName} placeholder={T("placeholder_company_name")}
                onChange={(e) => set("companyName", e.target.value)} />
            </Field>
            <Toggle checked={s.isResident} onChange={(v) => set("isResident", v)} label={T("toggle_resident")}
              info={T("info_resident")} />
            <Field label={T("field_paid_up")} info={T("info_paid_up")}>
              <Num value={s.paidUpCapital} onChange={(v) => set("paidUpCapital", v)} />
            </Field>
            <Field label={T("field_gross_income")} info={T("info_gross_income")}>
              <Num value={s.grossIncome} onChange={(v) => set("grossIncome", v)} />
            </Field>
            <Field label={T("field_foreign_pct")} info={T("info_foreign_pct")}>
              <Num value={s.foreignPct} onChange={(v) => set("foreignPct", v)} placeholder="0" />
            </Field>
            <Toggle checked={s.controlledByLarge} onChange={(v) => set("controlledByLarge", v)}
              label={T("toggle_controlled")} info={T("info_controlled")} />
            <div style={{
              padding: "8px 12px", borderRadius: 6, fontSize: 13, fontWeight: 600,
              background: r.isSme ? C.greenPale : C.amberPale, color: r.isSme ? C.green : C.amber,
            }}>
              {r.isSme ? T("sme_yes") : T("sme_no") + r.disqual.join("; ")}
            </div>
          </Section>

          <Section title={T("section_b_title")} sub={T("section_b_sub")}
            open={open.pl} onToggle={() => setOpen((p) => ({ ...p, pl: !p.pl }))}>
            <Field label={T("field_net_profit")} info={T("info_net_profit")}>
              <Num value={s.netProfit} onChange={(v) => set("netProfit", v)} />
            </Field>
          </Section>

          <Section title={T("section_c_title")} sub={T("section_c_sub")}
            open={open.ab} onToggle={() => setOpen((p) => ({ ...p, ab: !p.ab }))}>
            {s.expenses.map((e, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label={T("field_desc")} info={T("info_expense_desc")}>
                  <input style={inputStyle} value={e.desc} placeholder={T("placeholder_expense_desc")}
                    onChange={(ev) => setArr("expenses", i, "desc", ev.target.value)} />
                </Field>
                <Field label={T("field_category")} info={T("info_expense_category")}>
                  <select style={inputStyle} value={e.category}
                    onChange={(ev) => setArr("expenses", i, "category", ev.target.value)}>
                    {Object.keys(EXP_LABELS.en).map((k) => (
                      <option key={k} value={k}>{EXP_LABELS[lang][k]}</option>
                    ))}
                  </select>
                </Field>
                <Field label={T("field_expense_amount")} info={T("info_expense_amount")}>
                  <Num value={e.amount} onChange={(v) => setArr("expenses", i, "amount", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("expenses", i)}>{T("btn_remove")}</RemoveBtn>
              </div>
            ))}
            <AddBtn label={T("btn_add_expense")} onClick={() => addTo("expenses", { desc: "", category: "other_non_allowable", amount: "" })} />
          </Section>

          <Section title={T("section_d_title")} sub={T("section_d_sub")}
            open={open.ca} onToggle={() => setOpen((p) => ({ ...p, ca: !p.ca }))}>
            {s.assets.map((a, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label={T("field_desc")} info={T("info_asset_desc")}>
                  <input style={inputStyle} value={a.desc} placeholder={T("placeholder_asset_desc")}
                    onChange={(ev) => setArr("assets", i, "desc", ev.target.value)} />
                </Field>
                <Field label={T("field_asset_category")} info={T("info_asset_category")}>
                  <select style={inputStyle} value={a.category}
                    onChange={(ev) => setArr("assets", i, "category", ev.target.value)}>
                    {Object.keys(CA_LABELS.en).map((k) => (
                      <option key={k} value={k}>{CA_LABELS[lang][k]}</option>
                    ))}
                  </select>
                </Field>
                <Field label={T("field_cost")} info={T("info_asset_cost")}>
                  <Num value={a.cost} onChange={(v) => setArr("assets", i, "cost", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("assets", i)}>{T("btn_remove")}</RemoveBtn>
              </div>
            ))}
            <AddBtn label={T("btn_add_asset")} onClick={() => addTo("assets", { desc: "", category: "plant_machinery_general", cost: "" })} />
          </Section>

          <Section title={T("section_e_title")} sub={T("section_e_sub")}
            open={open.lease} onToggle={() => setOpen((p) => ({ ...p, lease: !p.lease }))}>
            {s.leases.map((l, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label={T("field_desc")} info={T("info_lease_desc")}>
                  <input style={inputStyle} value={l.desc} placeholder={T("placeholder_lease_desc")}
                    onChange={(ev) => setArr("leases", i, "desc", ev.target.value)} />
                </Field>
                <Field label={T("field_car_cost")} info={T("info_car_cost")}>
                  <Num value={l.carCost} onChange={(v) => setArr("leases", i, "carCost", v)} />
                </Field>
                <Toggle checked={!!l.isNew} onChange={(v) => setArr("leases", i, "isNew", v)}
                  label={T("toggle_car_new")} info={T("info_car_new")} />
                <Field label={T("field_lease_prior")} info={T("info_lease_prior")}>
                  <Num value={l.prior} onChange={(v) => setArr("leases", i, "prior", v)} />
                </Field>
                <Field label={T("field_lease_current")} info={T("info_lease_current")}>
                  <Num value={l.current} onChange={(v) => setArr("leases", i, "current", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("leases", i)}>{T("btn_remove")}</RemoveBtn>
              </div>
            ))}
            <AddBtn label={T("btn_add_lease")} onClick={() => addTo("leases", { desc: "", carCost: "", isNew: false, prior: "", current: "" })} />
          </Section>

          <Section title={T("section_f_title")} sub={T("section_f_sub")}
            open={open.bf} onToggle={() => setOpen((p) => ({ ...p, bf: !p.bf }))}>
            <Field label={T("field_ca_bf")} info={T("info_ca_bf")}>
              <Num value={s.caBroughtForward} onChange={(v) => set("caBroughtForward", v)} />
            </Field>
            <Field label={T("field_loss_bf")} info={T("info_loss_bf")}>
              <Num value={s.lossBroughtForward} onChange={(v) => set("lossBroughtForward", v)} />
            </Field>
            <Field label={T("field_donations")} info={T("info_donations")}>
              <Num value={s.donations} onChange={(v) => set("donations", v)} />
            </Field>
          </Section>

          <button onClick={() => setShowResult(true)} style={{
            width: "100%", padding: "14px", background: C.green, color: C.white,
            border: "none", borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: "pointer", marginTop: 4,
          }}>
            {T("btn_compute")}
          </button>
        </div>

        {showResult && (
          <div className="report-card" style={{
            background: C.white, border: `1px solid ${C.line}`, borderRadius: 8,
            padding: "20px 18px",
          }}>
            <button className="no-print" onClick={() => window.print()} style={{
              float: "right", border: `1px solid ${C.green}`, background: C.greenPale,
              color: C.green, borderRadius: 6, padding: "7px 14px", fontSize: 13,
              fontWeight: 700, cursor: "pointer",
            }}>{T("btn_print")}</button>
            <div style={{ borderBottom: `2px solid ${C.ink}`, paddingBottom: 10, marginBottom: 12 }}>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 18, fontWeight: 700, color: C.ink }}>
                {s.companyName || T("report_company_fallback")} {T("report_title_suffix")}
              </div>
              <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 3 }}>
                {r.isSme ? T("report_sme_tiered") : T("report_sme_flat")} · {T("report_meta")}
              </div>
            </div>

            <Row label={T("row_net_profit")} amount={n(s.netProfit)} />
            {r.addBackRows.map((a, i) => (
              <Row key={i} label={T("row_add", { desc: a.desc })} amount={a.ab} indent muted />
            ))}
            <Row label={T("row_adjusted_income")} amount={r.adjustedIncome} bold rule />

            {r.caRows.map((c, i) => (
              <Row key={i} label={T("row_less_ca", { desc: c.desc, note: c.note })} amount={c.claim} indent muted negative />
            ))}
            {r.caBF > 0 && <Row label={T("row_less_ca_bf")} amount={Math.min(r.caBF, Math.max(r.caUtilised - r.caCY, 0))} indent muted negative />}
            <Row label={T("row_statutory_income")} amount={Math.max(r.adjustedIncome - r.caUtilised, 0)} bold rule />

            {r.lossUsed > 0 && <Row label={T("row_less_loss_used")} amount={r.lossUsed} indent muted negative />}
            <Row label={T("row_aggregate_income")} amount={r.aggregateIncome} bold rule />

            <Row label={T("row_less_donations", { cap: fmt(r.donationCap) })} amount={r.donationRelief} indent muted negative />
            <Row label={T("row_chargeable_income")} amount={r.chargeable} bold rule />

            <div style={{ margin: "14px 0 6px", fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: C.inkSoft, fontWeight: 700 }}>
              {T("tax_thereon")}
            </div>
            {r.tiers.length === 0 && <Row label={T("row_no_chargeable")} amount={0} muted />}
            {r.tiers.map((tr, i) => (
              <Row key={i} label={`${tr.band} @ ${(tr.rate * 100).toFixed(0)}%`} amount={tr.tax} indent />
            ))}
            <div style={{ marginTop: 6 }}>
              <Row label={T("row_tax_payable")} amount={r.tax} bold rule doubleRule />
            </div>
            <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 8, textAlign: "right" }}>
              {T("effective_rate", { rate: r.effRate.toFixed(2) })}
            </div>

            {(r.caCF > 0 || r.lossCF > 0) && (
              <div style={{ marginTop: 14, padding: "10px 12px", background: C.paper, borderRadius: 6, fontSize: 13, color: C.ink }}>
                <strong>{T("carried_forward_title")}</strong>
                {r.caCF > 0 && <div>{T("carried_forward_ca", { amount: fmt(r.caCF) })}</div>}
                {r.lossCF > 0 && <div>{T("carried_forward_loss", { amount: fmt(r.lossCF) })}</div>}
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: C.amber, fontWeight: 700, marginBottom: 8 }}>
                {T("review_flags_title", { count: r.flags.length })}
              </div>
              {r.flags.map((f, i) => (
                <div key={i} style={{
                  background: C.amberPale, borderLeft: `3px solid ${C.amber}`,
                  padding: "9px 12px", borderRadius: "0 6px 6px 0", fontSize: 13,
                  color: C.ink, marginBottom: 6, lineHeight: 1.5,
                }}>{f}</div>
              ))}
            </div>

            <div style={{
              marginTop: 18, paddingTop: 10, borderTop: `1px solid ${C.line}`,
              fontSize: 11, color: C.inkSoft, lineHeight: 1.6,
            }}>
              {T("report_footer", {
                date: new Date().toLocaleDateString(lang === "ms" ? "ms-MY" : "en-MY", { day: "numeric", month: "long", year: "numeric" }),
              })}
            </div>
          </div>
        )}
      </div>

      <LegalFooter onOpen={setOpenModal} lang={lang} />

      {openModal === "terms" && (
        <LegalModal title={lang === "ms" ? "Terma & Syarat" : "Terms & Conditions"} text={getLegalText(lang).terms}
          onClose={() => setOpenModal(null)} closeLabel={T("close")} />
      )}
      {openModal === "disclaimer" && (
        <LegalModal title={lang === "ms" ? "Penafian" : "Disclaimer"} text={getLegalText(lang).disclaimer}
          onClose={() => setOpenModal(null)} closeLabel={T("close")} />
      )}
    </div>
  );
}
