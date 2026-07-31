import { useState, useMemo } from "react";
import TermsGate, { hasAcceptedTerms } from "./TermsGate";
import LegalModal from "./LegalModal";
import { DISCLAIMER_TEXT, TERMS_TEXT } from "./legal";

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
  plant_machinery_general: { label: "Plant & machinery (general)", ia: 0.20, aa: 0.14 },
  heavy_machinery_motor_vehicle: { label: "Heavy machinery / motor vehicle", ia: 0.20, aa: 0.20 },
  office_equipment_furniture: { label: "Office equipment & furniture", ia: 0.20, aa: 0.10 },
  ict_equipment_computer: { label: "ICT equipment / computers", ia: 0.20, aa: 0.20 },
  accelerated_heavy_machinery_ict_2026: { label: "Accelerated CA (Budget 2026 window)", ia: 0.20, aa: 0.40 },
  small_value: { label: "Small value asset (≤ RM2,000/item)", ia: 0, aa: 1.0 },
  unknown: { label: "Other / not sure — flag for review", ia: null, aa: null },
};

const EXPENSE_CATS = {
  depreciation: { label: "Depreciation / amortisation", pct: 1.0 },
  entertainment: { label: "Entertainment (50% add-back)", pct: 0.5 },
  non_approved_donation: { label: "Non-approved donation", pct: 1.0 },
  fines_penalties: { label: "Fines & penalties", pct: 1.0 },
  other_non_allowable: { label: "Other non-allowable", pct: 1.0 },
};

const n = (v) => {
  const x = parseFloat(String(v).replace(/,/g, ""));
  return isNaN(x) ? 0 : x;
};
const fmt = (v) =>
  v.toLocaleString("en-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function computeTax(state) {
  const flags = [
    "v1 engine — not yet validated against real financial statements. Every output requires review by a licensed tax agent before client use.",
  ];

  // SME determination
  const disqual = [];
  if (!state.isResident) disqual.push("Not tax resident");
  if (n(state.paidUpCapital) > SME_CAPITAL_LIMIT) disqual.push("Paid-up capital exceeds RM2.5m");
  if (n(state.grossIncome) > SME_INCOME_LIMIT) disqual.push("Gross income exceeds RM50m");
  if (n(state.foreignPct) > SME_FOREIGN_PCT) disqual.push("Foreign ownership exceeds 20%");
  if (state.controlledByLarge) disqual.push("Controlled by related company with capital > RM2.5m");
  const isSme = disqual.length === 0;
  if (!isSme) flags.push("Assessed as NON-SME: " + disqual.join("; ") + ".");

  // Add-backs
  let addBacks = 0;
  const addBackRows = [];
  state.expenses.forEach((e) => {
    const amt = n(e.amount);
    if (amt <= 0) return;
    const pct = EXPENSE_CATS[e.category]?.pct ?? 1.0;
    const ab = amt * pct;
    addBacks += ab;
    addBackRows.push({ desc: e.desc || EXPENSE_CATS[e.category].label, ab });
    if (e.category === "entertainment") {
      flags.push(
        "Entertainment: flat 50% add-back applied. Statutory full-deduction exceptions (staff events, sales-related) are NOT modelled — tax agent must review these lines."
      );
    }
  });

  // Lease restrictions
  state.leases.forEach((l) => {
    const cost = n(l.carCost), prior = n(l.prior), curr = n(l.current);
    if (curr <= 0) return;
    const cap = l.isNew && cost <= LEASE_NEW_COST_LIMIT ? LEASE_CAP_NEW : LEASE_CAP_STD;
    const headroom = Math.max(cap - prior, 0);
    const ab = curr - Math.min(curr, headroom);
    if (ab > 0) {
      addBacks += ab;
      addBackRows.push({ desc: `Lease restriction: ${l.desc || "passenger car"}`, ab });
      flags.push(
        `Lease rental for "${l.desc || "passenger car"}" exceeds its cumulative RM${cap.toLocaleString()} cap — RM${fmt(ab)} added back. Verify prior-year cumulative figure and car cost/new status.`
      );
    }
  });

  const adjustedIncome = n(state.netProfit) + addBacks;

  // Capital allowances
  let caCY = 0;
  const caRows = [];
  state.assets.forEach((a) => {
    const cost = n(a.cost);
    if (cost <= 0) return;
    if (a.category === "small_value" || (a.perItemUnder2k && cost <= SVA_THRESHOLD)) {
      caCY += cost;
      caRows.push({ desc: a.desc || "Small value assets", claim: cost, note: "100% write-off" });
      if (!isSme) flags.push("Small value assets claimed by NON-SME: aggregate claim capped at RM20,000/yr — cap NOT auto-enforced, check manually.");
      return;
    }
    const r = CA_RATES[a.category];
    if (!r || r.ia === null) {
      caRows.push({ desc: a.desc || "Unclassified asset", claim: 0, note: "UNRECOGNISED — no allowance computed" });
      flags.push(`Asset "${a.desc || "unclassified"}" (RM${fmt(cost)}) has no recognised category — engine refused to compute an allowance. Manual classification required (e.g. renovation vs plant vs IBA).`);
      return;
    }
    const claim = cost * (r.ia + r.aa);
    caCY += claim;
    caRows.push({ desc: a.desc || r.label, claim, note: `${r.ia * 100}% IA + ${r.aa * 100}% AA` });
  });

  const caBF = n(state.caBroughtForward);
  const caAvailable = caCY + caBF;
  const caUtilised = Math.min(caAvailable, Math.max(adjustedIncome, 0));
  const caCF = caAvailable - caUtilised;
  if (caCF > 0)
    flags.push(`RM${fmt(caCF)} of capital allowances unutilised and carried forward — confirm no shareholder-continuity restriction applies.`);

  const statBeforeLoss = Math.max(adjustedIncome - caUtilised, 0);
  const lossBF = n(state.lossBroughtForward);
  const lossUsed = Math.min(lossBF, statBeforeLoss);
  const lossCF = lossBF - lossUsed;
  if (lossCF > 0)
    flags.push(`RM${fmt(lossCF)} of unabsorbed losses carried forward — confirm within statutory carry-forward period and no continuity breach.`);

  const statutoryIncome = statBeforeLoss - lossUsed;
  const aggregateIncome = statutoryIncome; // v1: business income only

  const donations = n(state.donations);
  const donationCap = aggregateIncome * DONATION_CAP_PCT;
  const donationRelief = Math.min(donations, donationCap);
  if (donations > donationCap)
    flags.push(`Approved donations RM${fmt(donations)} exceed the 10% cap (RM${fmt(donationCap)}) — excess RM${fmt(donations - donationRelief)} is lost (no carry-forward).`);

  const chargeable = Math.max(aggregateIncome - donationRelief, 0);

  // Tax tiers
  const tiers = [];
  let tax = 0;
  if (!isSme) {
    tax = chargeable * 0.24;
    if (chargeable > 0) tiers.push({ band: "Flat 24% (non-SME)", amt: chargeable, rate: 0.24, tax });
  } else {
    let rem = chargeable, lower = 0;
    [[150000, 0.15], [600000, 0.17], [null, 0.24]].forEach(([upper, rate]) => {
      if (rem <= 0) return;
      const bandAmt = upper === null ? rem : Math.min(rem, upper - lower);
      if (bandAmt > 0) {
        const t = bandAmt * rate;
        tax += t;
        tiers.push({
          band: upper === null ? `Above RM${lower.toLocaleString()}` : `RM${lower.toLocaleString()} – ${upper.toLocaleString()}`,
          amt: bandAmt, rate, tax: t,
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

// ============================================================
// UI
// ============================================================
const C = {
  paper: "#FAFBF8", ink: "#182A3A", inkSoft: "#4A5D6E",
  line: "#D7DEE2", green: "#17614A", greenPale: "#EAF3EF",
  amber: "#9A5B10", amberPale: "#FBF3E4", red: "#8E2F2F",
  white: "#FFFFFF",
};

const inputStyle = {
  width: "100%", padding: "9px 11px", fontSize: 15,
  border: `1px solid ${C.line}`, borderRadius: 6,
  background: C.white, color: C.ink, boxSizing: "border-box",
  fontVariantNumeric: "tabular-nums", outline: "none",
};

function Field({ label, children }) {
  return (
    <label style={{ display: "block", marginBottom: 12 }}>
      <div style={{ fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: C.inkSoft, marginBottom: 5, fontWeight: 600 }}>{label}</div>
      {children}
    </label>
  );
}

function Num({ value, onChange, placeholder }) {
  return (
    <input inputMode="decimal" style={inputStyle} value={value}
      placeholder={placeholder || "0.00"} onChange={(e) => onChange(e.target.value)} />
  );
}

function Toggle({ checked, onChange, label }) {
  return (
    <div onClick={() => onChange(!checked)}
      style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer", marginBottom: 12, userSelect: "none" }}>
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

function RemoveBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{
      border: "none", background: "transparent", color: C.red, fontSize: 13,
      cursor: "pointer", padding: "4px 0", textDecoration: "underline",
    }}>Remove</button>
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

// Working-paper row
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

// Persistent top banner — always visible, not dismissible
function TopBanner() {
  return (
    <div style={{
      background: C.amber, color: C.white, textAlign: "center",
      fontSize: 12.5, fontWeight: 600, padding: "7px 14px", lineHeight: 1.4,
    }}>
      Draft tool — not tax advice. Not yet reviewed by a licensed tax agent. See Disclaimer below.
    </div>
  );
}

// Footer with legal links
function LegalFooter({ onOpen }) {
  return (
    <div style={{
      maxWidth: 980, margin: "24px auto 0", padding: "16px 14px 40px",
      display: "flex", gap: 18, flexWrap: "wrap", fontSize: 12.5, color: C.inkSoft,
      borderTop: `1px solid ${C.line}`,
    }}>
      <span>© {new Date().getFullYear()} KiraTax</span>
      <button onClick={() => onOpen("disclaimer")} style={linkBtnStyle}>Disclaimer</button>
      <button onClick={() => onOpen("terms")} style={linkBtnStyle}>Terms &amp; Conditions</button>
    </div>
  );
}
const linkBtnStyle = {
  border: "none", background: "none", color: "#17614A", cursor: "pointer",
  padding: 0, textDecoration: "underline", font: "inherit",
};

export default function App() {
  const [accepted, setAccepted] = useState(() => hasAcceptedTerms());
  const [openModal, setOpenModal] = useState(null); // "terms" | "disclaimer" | null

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

  const r = useMemo(() => computeTax(s), [s]);

  if (!accepted) {
    return <TermsGate onAccept={() => setAccepted(true)} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: C.paper, padding: "0 0 20px" }}>
      <style>{`input:focus { border-color: ${C.green} !important; box-shadow: 0 0 0 2px ${C.greenPale}; } button:focus-visible { outline: 2px solid ${C.green}; outline-offset: 2px; } @media (prefers-reduced-motion: reduce) { * { transition: none !important; } } @media print { .no-print { display: none !important; } body { background: #fff; } .report-card { border: none !important; } }`}</style>

      <TopBanner />

      {/* Header */}
      <div style={{ background: C.ink, padding: "22px 18px 20px", color: C.white }}>
        <div style={{ maxWidth: 980, margin: "0 auto" }}>
          <div style={{ fontSize: 11, letterSpacing: "0.14em", textTransform: "uppercase", opacity: 0.65, marginBottom: 6 }}>
            KiraTax · Malaysia · Corporate Income Tax · YA 2026 rules
          </div>
          <div style={{ fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 24, fontWeight: 700 }}>
            <span style={{ color: "#7FC8A9" }}>Kira</span>Tax — Computation Working Paper
          </div>
          <div style={{ fontSize: 13, opacity: 0.75, marginTop: 5, maxWidth: 560, lineHeight: 1.45 }}>
            Deterministic first-pass computation for a resident Sdn Bhd. Every output must be reviewed by a licensed tax agent before client use.
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 980, margin: "0 auto", padding: "18px 14px", display: "grid", gridTemplateColumns: "1fr", gap: 18 }}>

        {/* ============ INPUTS ============ */}
        <div className="no-print">
          <Section title="A · Company profile" sub="Determines SME status and rate tiers"
            open={open.co} onToggle={() => setOpen((p) => ({ ...p, co: !p.co }))}>
            <Field label="Company name">
              <input style={inputStyle} value={s.companyName} placeholder="Contoh Sdn Bhd"
                onChange={(e) => set("companyName", e.target.value)} />
            </Field>
            <Toggle checked={s.isResident} onChange={(v) => set("isResident", v)} label="Tax resident in Malaysia" />
            <Field label="Paid-up ordinary share capital (RM)">
              <Num value={s.paidUpCapital} onChange={(v) => set("paidUpCapital", v)} />
            </Field>
            <Field label="Gross business income (RM)">
              <Num value={s.grossIncome} onChange={(v) => set("grossIncome", v)} />
            </Field>
            <Field label="Foreign ownership (%)">
              <Num value={s.foreignPct} onChange={(v) => set("foreignPct", v)} placeholder="0" />
            </Field>
            <Toggle checked={s.controlledByLarge} onChange={(v) => set("controlledByLarge", v)}
              label="Controlled by a related company with paid-up capital > RM2.5m" />
            <div style={{
              padding: "8px 12px", borderRadius: 6, fontSize: 13, fontWeight: 600,
              background: r.isSme ? C.greenPale : C.amberPale, color: r.isSme ? C.green : C.amber,
            }}>
              {r.isSme ? "Qualifies as SME — tiered rates 15% / 17% / 24%" : "Non-SME — flat 24%. " + r.disqual.join("; ")}
            </div>
          </Section>

          <Section title="B · Profit per accounts" sub="From audited FS or management accounts"
            open={open.pl} onToggle={() => setOpen((p) => ({ ...p, pl: !p.pl }))}>
            <Field label="Net profit before tax (RM)">
              <Num value={s.netProfit} onChange={(v) => set("netProfit", v)} />
            </Field>
          </Section>

          <Section title="C · Non-allowable expenses" sub="Items in the P&L that must be added back"
            open={open.ab} onToggle={() => setOpen((p) => ({ ...p, ab: !p.ab }))}>
            {s.expenses.map((e, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label="Description">
                  <input style={inputStyle} value={e.desc} placeholder="e.g. Depreciation per accounts"
                    onChange={(ev) => setArr("expenses", i, "desc", ev.target.value)} />
                </Field>
                <Field label="Category">
                  <select style={inputStyle} value={e.category}
                    onChange={(ev) => setArr("expenses", i, "category", ev.target.value)}>
                    {Object.entries(EXPENSE_CATS).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Amount per accounts (RM)">
                  <Num value={e.amount} onChange={(v) => setArr("expenses", i, "amount", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("expenses", i)} />
              </div>
            ))}
            <AddBtn label="Add expense line" onClick={() => addTo("expenses", { desc: "", category: "other_non_allowable", amount: "" })} />
          </Section>

          <Section title="D · Capital assets acquired this year" sub="For capital allowance claims"
            open={open.ca} onToggle={() => setOpen((p) => ({ ...p, ca: !p.ca }))}>
            {s.assets.map((a, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label="Description">
                  <input style={inputStyle} value={a.desc} placeholder="e.g. Delivery van"
                    onChange={(ev) => setArr("assets", i, "desc", ev.target.value)} />
                </Field>
                <Field label="Asset category">
                  <select style={inputStyle} value={a.category}
                    onChange={(ev) => setArr("assets", i, "category", ev.target.value)}>
                    {Object.entries(CA_RATES).map(([k, v]) => (
                      <option key={k} value={k}>{v.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Cost (RM)">
                  <Num value={a.cost} onChange={(v) => setArr("assets", i, "cost", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("assets", i)} />
              </div>
            ))}
            <AddBtn label="Add asset" onClick={() => addTo("assets", { desc: "", category: "plant_machinery_general", cost: "" })} />
          </Section>

          <Section title="E · Leased passenger cars" sub="Cumulative deduction caps: RM50k / RM100k per car"
            open={open.lease} onToggle={() => setOpen((p) => ({ ...p, lease: !p.lease }))}>
            {s.leases.map((l, i) => (
              <div key={i} style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 10, marginBottom: 12 }}>
                <Field label="Description">
                  <input style={inputStyle} value={l.desc} placeholder="e.g. Director's sedan"
                    onChange={(ev) => setArr("leases", i, "desc", ev.target.value)} />
                </Field>
                <Field label="Car cost when new (RM)">
                  <Num value={l.carCost} onChange={(v) => setArr("leases", i, "carCost", v)} />
                </Field>
                <Toggle checked={!!l.isNew} onChange={(v) => setArr("leases", i, "isNew", v)}
                  label="Car was new (unused) at lease start" />
                <Field label="Cumulative lease paid in prior years (RM)">
                  <Num value={l.prior} onChange={(v) => setArr("leases", i, "prior", v)} />
                </Field>
                <Field label="Lease paid this year (RM)">
                  <Num value={l.current} onChange={(v) => setArr("leases", i, "current", v)} />
                </Field>
                <RemoveBtn onClick={() => rmFrom("leases", i)} />
              </div>
            ))}
            <AddBtn label="Add leased car" onClick={() => addTo("leases", { desc: "", carCost: "", isNew: false, prior: "", current: "" })} />
          </Section>

          <Section title="F · Brought forward & donations" sub="Prior-year balances and approved donations"
            open={open.bf} onToggle={() => setOpen((p) => ({ ...p, bf: !p.bf }))}>
            <Field label="Unabsorbed capital allowances b/f (RM)">
              <Num value={s.caBroughtForward} onChange={(v) => set("caBroughtForward", v)} />
            </Field>
            <Field label="Unabsorbed business losses b/f (RM)">
              <Num value={s.lossBroughtForward} onChange={(v) => set("lossBroughtForward", v)} />
            </Field>
            <Field label="Approved donations paid (RM)">
              <Num value={s.donations} onChange={(v) => set("donations", v)} />
            </Field>
          </Section>

          <button onClick={() => setShowResult(true)} style={{
            width: "100%", padding: "14px", background: C.green, color: C.white,
            border: "none", borderRadius: 8, fontSize: 16, fontWeight: 700, cursor: "pointer", marginTop: 4,
          }}>
            Compute tax
          </button>
        </div>

        {/* ============ WORKING PAPER ============ */}
        {showResult && (
          <div className="report-card" style={{
            background: C.white, border: `1px solid ${C.line}`, borderRadius: 8,
            padding: "20px 18px",
          }}>
            <button className="no-print" onClick={() => window.print()} style={{
              float: "right", border: `1px solid ${C.green}`, background: C.greenPale,
              color: C.green, borderRadius: 6, padding: "7px 14px", fontSize: 13,
              fontWeight: 700, cursor: "pointer",
            }}>Print / Save as PDF</button>
            <div style={{ borderBottom: `2px solid ${C.ink}`, paddingBottom: 10, marginBottom: 12 }}>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 18, fontWeight: 700, color: C.ink }}>
                {s.companyName || "Company"} — Tax Computation
              </div>
              <div style={{ fontSize: 12, color: C.inkSoft, marginTop: 3 }}>
                {r.isSme ? "SME · tiered rates" : "Non-SME · flat 24%"} · All figures RM · Prepared with KiraTax (draft — pending tax agent review)
              </div>
            </div>

            <Row label="Net profit before tax" amount={n(s.netProfit)} />
            {r.addBackRows.map((a, i) => (
              <Row key={i} label={`Add: ${a.desc}`} amount={a.ab} indent muted />
            ))}
            <Row label="Adjusted income" amount={r.adjustedIncome} bold rule />

            {r.caRows.map((c, i) => (
              <Row key={i} label={`Less CA: ${c.desc} (${c.note})`} amount={c.claim} indent muted negative />
            ))}
            {r.caBF > 0 && <Row label="Less: unabsorbed CA b/f" amount={Math.min(r.caBF, Math.max(r.caUtilised - r.caCY, 0))} indent muted negative />}
            <Row label="Statutory income (before losses)" amount={Math.max(r.adjustedIncome - r.caUtilised, 0)} bold rule />

            {r.lossUsed > 0 && <Row label="Less: unabsorbed losses b/f utilised" amount={r.lossUsed} indent muted negative />}
            <Row label="Aggregate income" amount={r.aggregateIncome} bold rule />

            <Row label={`Less: approved donations (cap ${fmt(r.donationCap)})`} amount={r.donationRelief} indent muted negative />
            <Row label="Chargeable income" amount={r.chargeable} bold rule />

            <div style={{ margin: "14px 0 6px", fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: C.inkSoft, fontWeight: 700 }}>
              Tax thereon
            </div>
            {r.tiers.length === 0 && <Row label="No chargeable income" amount={0} muted />}
            {r.tiers.map((t, i) => (
              <Row key={i} label={`${t.band} @ ${(t.rate * 100).toFixed(0)}%`} amount={t.tax} indent />
            ))}
            <div style={{ marginTop: 6 }}>
              <Row label="TAX PAYABLE" amount={r.tax} bold rule doubleRule />
            </div>
            <div style={{ fontSize: 13, color: C.inkSoft, marginTop: 8, textAlign: "right" }}>
              Effective rate: {r.effRate.toFixed(2)}%
            </div>

            {(r.caCF > 0 || r.lossCF > 0) && (
              <div style={{ marginTop: 14, padding: "10px 12px", background: C.paper, borderRadius: 6, fontSize: 13, color: C.ink }}>
                <strong>Carried forward:</strong>
                {r.caCF > 0 && <div>Unabsorbed capital allowances: RM {fmt(r.caCF)}</div>}
                {r.lossCF > 0 && <div>Unabsorbed business losses: RM {fmt(r.lossCF)}</div>}
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <div style={{ fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: C.amber, fontWeight: 700, marginBottom: 8 }}>
                Review flags ({r.flags.length}) — a licensed tax agent must clear these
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
              Generated by KiraTax on {new Date().toLocaleDateString("en-MY", { day: "numeric", month: "long", year: "numeric" })}.
              This is a draft computation for working-paper purposes only. It does not constitute
              tax advice and must be reviewed and approved by a licensed tax agent (s.153 ITA 1967)
              before any reliance or submission.
            </div>
          </div>
        )}
      </div>

      <LegalFooter onOpen={setOpenModal} />

      {openModal === "terms" && (
        <LegalModal title="Terms & Conditions" text={TERMS_TEXT} onClose={() => setOpenModal(null)} />
      )}
      {openModal === "disclaimer" && (
        <LegalModal title="Disclaimer" text={DISCLAIMER_TEXT} onClose={() => setOpenModal(null)} />
      )}
    </div>
  );
}
