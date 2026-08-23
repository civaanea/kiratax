// KiraTax i18n — English / Bahasa Malaysia
// Simple flat-key dictionary with {var} interpolation. No external i18n
// library — the string set is small and stable enough that a dependency
// isn't worth it.

export const LANGS = ["en", "ms"];

export function t(lang, key, vars) {
  const dict = STRINGS[lang] || STRINGS.en;
  let str = dict[key] ?? STRINGS.en[key] ?? key;
  if (vars) {
    Object.entries(vars).forEach(([k, v]) => {
      str = str.split(`{${k}}`).join(v);
    });
  }
  return str;
}

// Capital allowance category labels (used in the asset dropdown and as the
// fallback description when the user hasn't typed one).
export const CA_LABELS = {
  en: {
    plant_machinery_general: "Plant & machinery (general)",
    heavy_machinery_motor_vehicle: "Heavy machinery / motor vehicle",
    office_equipment_furniture: "Office equipment & furniture",
    ict_equipment_computer: "ICT equipment / computers",
    accelerated_heavy_machinery_ict_2026: "Accelerated CA (Budget 2026 window)",
    small_value: "Small value asset (≤ RM2,000/item)",
    unknown: "Other / not sure — flag for review",
  },
  ms: {
    plant_machinery_general: "Loji & jentera (am)",
    heavy_machinery_motor_vehicle: "Jentera berat / kenderaan bermotor",
    office_equipment_furniture: "Peralatan & perabot pejabat",
    ict_equipment_computer: "Peralatan ICT / komputer",
    accelerated_heavy_machinery_ict_2026: "EM dipercepat (tetingkap Bajet 2026)",
    small_value: "Aset nilai kecil (≤ RM2,000/item)",
    unknown: "Lain-lain / tidak pasti — tandakan untuk semakan",
  },
};

// Non-allowable expense category labels
export const EXP_LABELS = {
  en: {
    depreciation: "Depreciation / amortisation",
    entertainment: "Entertainment (50% add-back)",
    non_approved_donation: "Non-approved donation",
    fines_penalties: "Fines & penalties",
    other_non_allowable: "Other non-allowable",
  },
  ms: {
    depreciation: "Susut nilai / pelunasan",
    entertainment: "Keraian (tambah balik 50%)",
    non_approved_donation: "Derma tidak diluluskan",
    fines_penalties: "Denda & penalti",
    other_non_allowable: "Lain-lain tidak dibenarkan",
  },
};

const STRINGS = {
  en: {
    // Top banner / header
    top_banner: "Draft tool — not tax advice. Not yet reviewed by a licensed tax agent. See Disclaimer below.",
    header_eyebrow: "KiraTax · Malaysia · Corporate Income Tax · YA 2026 rules",
    header_title: "Tax — Computation Working Paper",
    header_sub: "Deterministic first-pass computation for a resident Sdn Bhd. Every output must be reviewed by a licensed tax agent before client use.",
    lang_toggle_label: "Bahasa",

    // Sections
    section_a_title: "A · Company profile",
    section_a_sub: "Determines SME status and rate tiers",
    section_b_title: "B · Profit per accounts",
    section_b_sub: "From audited FS or management accounts",
    section_c_title: "C · Non-allowable expenses",
    section_c_sub: "Items in the P&L that must be added back",
    section_d_title: "D · Capital assets acquired this year",
    section_d_sub: "For capital allowance claims",
    section_e_title: "E · Leased passenger cars",
    section_e_sub: "Cumulative deduction caps: RM50k / RM100k per car",
    section_f_title: "F · Brought forward & donations",
    section_f_sub: "Prior-year balances and approved donations",

    // Section A fields
    field_company_name: "Company name",
    info_company_name: "For your reference on the report only — does not affect the computation.",
    placeholder_company_name: "Contoh Sdn Bhd",
    toggle_resident: "Tax resident in Malaysia",
    info_resident: "Residency depends on where the company is managed and controlled, not where it was incorporated. Only resident companies can get SME rates.",
    field_paid_up: "Paid-up ordinary share capital (RM)",
    info_paid_up: "Ordinary share capital only, not retained earnings or reserves. Used to test the RM2.5 million SME threshold.",
    field_gross_income: "Gross business income (RM)",
    info_gross_income: "Total gross business income for the year (turnover), not net profit. Used to test the RM50 million SME threshold.",
    field_foreign_pct: "Foreign ownership (%)",
    info_foreign_pct: "Percentage of shares held by non-Malaysian shareholders. Above 20% disqualifies the company from SME rates.",
    toggle_controlled: "Controlled by a related company with paid-up capital > RM2.5m",
    info_controlled: "If a related company with paid-up capital over RM2.5 million controls this one, SME rates don't apply — even if this company alone would otherwise qualify.",
    sme_yes: "Qualifies as SME — tiered rates 15% / 17% / 24%",
    sme_no: "Non-SME — flat 24%. ",

    // Section B
    field_net_profit: "Net profit before tax (RM)",
    info_net_profit: "Net profit before tax exactly as shown in the audited or management accounts, before any tax adjustments are made.",

    // Section C
    field_desc: "Description",
    info_expense_desc: "A short label so you can identify this line on the working paper — e.g. 'Depreciation per accounts'.",
    placeholder_expense_desc: "e.g. Depreciation per accounts",
    field_category: "Category",
    info_expense_category: "Choose the type that matches this expense. This decides how much of it gets added back to taxable income — entertainment is 50%, most others are 100%.",
    field_expense_amount: "Amount per accounts (RM)",
    info_expense_amount: "The amount as recorded in the profit and loss account, before any tax add-back is applied.",
    btn_remove: "Remove",
    btn_add_expense: "Add expense line",

    // Section D
    info_asset_desc: "A short label so you can identify this asset on the working paper — e.g. 'Delivery van'.",
    placeholder_asset_desc: "e.g. Delivery van",
    field_asset_category: "Asset category",
    info_asset_category: "Choose the closest matching category — this sets the initial and annual allowance rates. Categories it doesn't recognise (like renovation) are flagged for manual review instead of guessed.",
    field_cost: "Cost (RM)",
    info_asset_cost: "The cost of the asset when acquired this year, excluding anything already expensed elsewhere in the accounts.",
    btn_add_asset: "Add asset",

    // Section E
    info_lease_desc: "A short label to identify this leased vehicle — e.g. 'Director's sedan'.",
    placeholder_lease_desc: "e.g. Director's sedan",
    field_car_cost: "Car cost when new (RM)",
    info_car_cost: "The car's cost when new. Used to check whether the higher RM100,000 cap applies (new car, cost RM150,000 or less).",
    toggle_car_new: "Car was new (unused) at lease start",
    info_car_new: "A new, previously unused car costing RM150,000 or less gets a higher RM100,000 cumulative deduction cap instead of the standard RM50,000.",
    field_lease_prior: "Cumulative lease paid in prior years (RM)",
    info_lease_prior: "Total lease rental already claimed as a tax deduction for this car in earlier years — needed to work out how much cap is left.",
    field_lease_current: "Lease paid this year (RM)",
    info_lease_current: "Lease rental paid this year for this car. Only the portion within the remaining cap is deductible — the rest is added back.",
    btn_add_lease: "Add leased car",

    // Section F
    field_ca_bf: "Unabsorbed capital allowances b/f (RM)",
    info_ca_bf: "Capital allowances from previous years that haven't yet been used against income — taken from last year's tax computation.",
    field_loss_bf: "Unabsorbed business losses b/f (RM)",
    info_loss_bf: "Unabsorbed business losses carried forward from previous years, used to offset this year's income before tax is calculated.",
    field_donations: "Approved donations paid (RM)",
    info_donations: "Cash donations to institutions approved under the Income Tax Act. Relief is capped at 10% of aggregate income and can't be carried forward if it exceeds the cap.",

    btn_compute: "Compute tax",
    btn_print: "Print / Save as PDF",

    // Report
    report_company_fallback: "Company",
    report_title_suffix: "— Tax Computation",
    report_sme_tiered: "SME · tiered rates",
    report_sme_flat: "Non-SME · flat 24%",
    report_meta: "All figures RM · Prepared with KiraTax (draft — pending tax agent review)",
    row_net_profit: "Net profit before tax",
    row_add: "Add: {desc}",
    row_adjusted_income: "Adjusted income",
    row_less_ca: "Less CA: {desc} ({note})",
    row_less_ca_bf: "Less: unabsorbed CA b/f",
    row_statutory_income: "Statutory income (before losses)",
    row_less_loss_used: "Less: unabsorbed losses b/f utilised",
    row_aggregate_income: "Aggregate income",
    row_less_donations: "Less: approved donations (cap {cap})",
    row_chargeable_income: "Chargeable income",
    tax_thereon: "Tax thereon",
    row_no_chargeable: "No chargeable income",
    row_tax_payable: "TAX PAYABLE",
    effective_rate: "Effective rate: {rate}%",
    carried_forward_title: "Carried forward:",
    carried_forward_ca: "Unabsorbed capital allowances: RM {amount}",
    carried_forward_loss: "Unabsorbed business losses: RM {amount}",
    review_flags_title: "Review flags ({count}) — a licensed tax agent must clear these",
    report_footer: "Generated by KiraTax on {date}. This is a draft computation for working-paper purposes only. It does not constitute tax advice and must be reviewed and approved by a licensed tax agent (s.153 ITA 1967) before any reliance or submission.",
    tier_flat_non_sme: "Flat 24% (non-SME)",
    tier_above: "Above RM{lower}",
    tier_range: "RM{lower} – {upper}",

    // Engine flags
    flag_not_validated: "v1 engine — not yet validated against real financial statements. Every output requires review by a licensed tax agent before client use.",
    flag_non_sme: "Assessed as NON-SME: {reasons}.",
    disqual_not_resident: "Not tax resident",
    disqual_paid_up: "Paid-up capital exceeds RM2.5m",
    disqual_gross_income: "Gross income exceeds RM50m",
    disqual_foreign: "Foreign ownership exceeds 20%",
    disqual_controlled: "Controlled by related company with capital > RM2.5m",
    flag_entertainment: "Entertainment: flat 50% add-back applied. Statutory full-deduction exceptions (staff events, sales-related) are NOT modelled — tax agent must review these lines.",
    lease_default_desc: "passenger car",
    row_lease_restriction: "Lease restriction: {desc}",
    flag_lease: 'Lease rental for "{desc}" exceeds its cumulative RM{cap} cap — RM{amount} added back. Verify prior-year cumulative figure and car cost/new status.',
    small_value_default_desc: "Small value assets",
    note_small_value: "100% write-off",
    flag_small_value_non_sme: "Small value assets claimed by NON-SME: aggregate claim capped at RM20,000/yr — cap NOT auto-enforced, check manually.",
    unclassified_asset_default_desc: "Unclassified asset",
    note_unrecognised: "UNRECOGNISED — no allowance computed",
    unclassified_fallback: "unclassified",
    flag_unrecognised_asset: 'Asset "{desc}" (RM{cost}) has no recognised category — engine refused to compute an allowance. Manual classification required (e.g. renovation vs plant vs IBA).',
    note_ia_aa: "{ia}% IA + {aa}% AA",
    flag_ca_carried_forward: "RM{amount} of capital allowances unutilised and carried forward — confirm no shareholder-continuity restriction applies.",
    flag_loss_carried_forward: "RM{amount} of unabsorbed losses carried forward — confirm within statutory carry-forward period and no continuity breach.",
    flag_donation_exceeds_cap: "Approved donations RM{donations} exceed the 10% cap (RM{cap}) — excess RM{excess} is lost (no carry-forward).",

    // Gate / legal
    close: "Close",
  },

  ms: {
    top_banner: "Alat draf — bukan nasihat cukai. Belum disemak oleh ejen cukai berlesen. Lihat Penafian di bawah.",
    header_eyebrow: "KiraTax · Malaysia · Cukai Pendapatan Syarikat · Peraturan TT 2026",
    header_title: "Cukai — Kertas Kerja Pengiraan",
    header_sub: "Pengiraan draf pertama secara deterministik untuk Sdn Bhd bermastautin. Setiap output mesti disemak oleh ejen cukai berlesen sebelum digunakan oleh pelanggan.",
    lang_toggle_label: "Bahasa",

    section_a_title: "A · Profil syarikat",
    section_a_sub: "Menentukan status PKS dan tahap kadar",
    section_b_title: "B · Keuntungan mengikut akaun",
    section_b_sub: "Daripada penyata kewangan diaudit atau akaun pengurusan",
    section_c_title: "C · Perbelanjaan tidak dibenarkan",
    section_c_sub: "Item dalam P&L yang mesti ditambah balik",
    section_d_title: "D · Aset modal diperoleh tahun ini",
    section_d_sub: "Untuk tuntutan elaun modal",
    section_e_title: "E · Kereta penumpang pajakan",
    section_e_sub: "Had potongan terkumpul: RM50k / RM100k setiap kereta",
    section_f_title: "F · Bawa ke hadapan & derma",
    section_f_sub: "Baki tahun sebelumnya dan derma diluluskan",

    field_company_name: "Nama syarikat",
    info_company_name: "Untuk rujukan anda pada laporan sahaja — tidak menjejaskan pengiraan.",
    placeholder_company_name: "Contoh Sdn Bhd",
    toggle_resident: "Bermastautin cukai di Malaysia",
    info_resident: "Taraf mastautin bergantung pada tempat syarikat diurus dan dikawal, bukan tempat ia diperbadankan. Hanya syarikat bermastautin layak mendapat kadar PKS.",
    field_paid_up: "Modal saham biasa berbayar (RM)",
    info_paid_up: "Modal saham biasa sahaja, bukan keuntungan tertahan atau rizab. Digunakan untuk menguji had PKS RM2.5 juta.",
    field_gross_income: "Pendapatan perniagaan kasar (RM)",
    info_gross_income: "Jumlah pendapatan perniagaan kasar tahun ini (perolehan), bukan keuntungan bersih. Digunakan untuk menguji had PKS RM50 juta.",
    field_foreign_pct: "Pemilikan asing (%)",
    info_foreign_pct: "Peratusan saham dipegang oleh pemegang saham bukan warganegara Malaysia. Melebihi 20% menghilangkan kelayakan kadar PKS.",
    toggle_controlled: "Dikawal oleh syarikat berkaitan dengan modal berbayar > RM2.5j",
    info_controlled: "Jika syarikat berkaitan dengan modal berbayar melebihi RM2.5 juta mengawal syarikat ini, kadar PKS tidak terpakai — walaupun syarikat ini sahaja layak.",
    sme_yes: "Layak sebagai PKS — kadar berperingkat 15% / 17% / 24%",
    sme_no: "Bukan PKS — kadar rata 24%. ",

    field_net_profit: "Keuntungan bersih sebelum cukai (RM)",
    info_net_profit: "Keuntungan bersih sebelum cukai seperti yang ditunjukkan dalam akaun diaudit atau akaun pengurusan, sebelum sebarang pelarasan cukai.",

    field_desc: "Keterangan",
    info_expense_desc: "Label ringkas supaya anda boleh kenal pasti baris ini pada kertas kerja — cth. 'Susut nilai mengikut akaun'.",
    placeholder_expense_desc: "cth. Susut nilai mengikut akaun",
    field_category: "Kategori",
    info_expense_category: "Pilih jenis yang sepadan dengan perbelanjaan ini. Ini menentukan berapa banyak ditambah balik kepada pendapatan boleh cukai — keraian 50%, kebanyakan lain 100%.",
    field_expense_amount: "Jumlah mengikut akaun (RM)",
    info_expense_amount: "Jumlah seperti direkodkan dalam akaun untung rugi, sebelum sebarang tambah balik cukai.",
    btn_remove: "Buang",
    btn_add_expense: "Tambah baris perbelanjaan",

    info_asset_desc: "Label ringkas supaya anda boleh kenal pasti aset ini pada kertas kerja — cth. 'Van penghantaran'.",
    placeholder_asset_desc: "cth. Van penghantaran",
    field_asset_category: "Kategori aset",
    info_asset_category: "Pilih kategori yang paling sepadan — ini menetapkan kadar elaun awal dan tahunan. Kategori yang tidak dikenali (seperti pengubahsuaian) ditandakan untuk semakan manual dan tidak diteka.",
    field_cost: "Kos (RM)",
    info_asset_cost: "Kos aset semasa diperoleh tahun ini, tidak termasuk apa-apa yang telah dibelanjakan di tempat lain dalam akaun.",
    btn_add_asset: "Tambah aset",

    info_lease_desc: "Label ringkas untuk mengenal pasti kenderaan pajakan ini — cth. 'Sedan pengarah'.",
    placeholder_lease_desc: "cth. Sedan pengarah",
    field_car_cost: "Kos kereta semasa baharu (RM)",
    info_car_cost: "Kos kereta semasa baharu. Digunakan untuk menyemak sama ada had RM100,000 yang lebih tinggi terpakai (kereta baharu, kos RM150,000 atau kurang).",
    toggle_car_new: "Kereta baharu (belum digunakan) semasa pajakan bermula",
    info_car_new: "Kereta baharu yang belum digunakan berkos RM150,000 atau kurang mendapat had potongan terkumpul RM100,000 yang lebih tinggi berbanding RM50,000 biasa.",
    field_lease_prior: "Pajakan terkumpul dibayar tahun-tahun sebelumnya (RM)",
    info_lease_prior: "Jumlah sewa pajakan yang telah dituntut sebagai potongan cukai untuk kereta ini pada tahun-tahun sebelumnya — diperlukan untuk mengira baki had yang tinggal.",
    field_lease_current: "Pajakan dibayar tahun ini (RM)",
    info_lease_current: "Sewa pajakan dibayar tahun ini untuk kereta ini. Hanya bahagian dalam baki had boleh ditolak — selebihnya ditambah balik.",
    btn_add_lease: "Tambah kereta pajakan",

    field_ca_bf: "Elaun modal belum diserap b/h (RM)",
    info_ca_bf: "Elaun modal dari tahun-tahun sebelumnya yang belum digunakan terhadap pendapatan — diambil daripada pengiraan cukai tahun lepas.",
    field_loss_bf: "Kerugian perniagaan belum diserap b/h (RM)",
    info_loss_bf: "Kerugian perniagaan belum diserap dibawa ke hadapan dari tahun-tahun sebelumnya, digunakan untuk mengimbangi pendapatan tahun ini sebelum cukai dikira.",
    field_donations: "Derma diluluskan dibayar (RM)",
    info_donations: "Derma tunai kepada institusi yang diluluskan di bawah Akta Cukai Pendapatan. Pelepasan dihadkan kepada 10% daripada pendapatan agregat dan tidak boleh dibawa ke hadapan jika melebihi had.",

    btn_compute: "Kira cukai",
    btn_print: "Cetak / Simpan sebagai PDF",

    report_company_fallback: "Syarikat",
    report_title_suffix: "— Pengiraan Cukai",
    report_sme_tiered: "PKS · kadar berperingkat",
    report_sme_flat: "Bukan PKS · rata 24%",
    report_meta: "Semua angka RM · Disediakan dengan KiraTax (draf — menunggu semakan ejen cukai)",
    row_net_profit: "Keuntungan bersih sebelum cukai",
    row_add: "Tambah: {desc}",
    row_adjusted_income: "Pendapatan terlaras",
    row_less_ca: "Tolak EM: {desc} ({note})",
    row_less_ca_bf: "Tolak: EM belum diserap b/h",
    row_statutory_income: "Pendapatan berkanun (sebelum kerugian)",
    row_less_loss_used: "Tolak: kerugian belum diserap b/h digunakan",
    row_aggregate_income: "Pendapatan agregat",
    row_less_donations: "Tolak: derma diluluskan (had {cap})",
    row_chargeable_income: "Pendapatan boleh dicukai",
    tax_thereon: "Cukai ke atasnya",
    row_no_chargeable: "Tiada pendapatan boleh dicukai",
    row_tax_payable: "CUKAI KENA DIBAYAR",
    effective_rate: "Kadar efektif: {rate}%",
    carried_forward_title: "Dibawa ke hadapan:",
    carried_forward_ca: "Elaun modal belum diserap: RM {amount}",
    carried_forward_loss: "Kerugian perniagaan belum diserap: RM {amount}",
    review_flags_title: "Penanda semakan ({count}) — ejen cukai berlesen mesti selesaikan ini",
    report_footer: "Dijana oleh KiraTax pada {date}. Ini adalah pengiraan draf untuk tujuan kertas kerja sahaja. Ia bukan nasihat cukai dan mesti disemak serta diluluskan oleh ejen cukai berlesen (s.153 ACP 1967) sebelum sebarang pergantungan atau penyerahan.",
    tier_flat_non_sme: "Rata 24% (bukan PKS)",
    tier_above: "Melebihi RM{lower}",
    tier_range: "RM{lower} – {upper}",

    flag_not_validated: "Enjin v1 — belum disahkan berbanding penyata kewangan sebenar. Setiap output memerlukan semakan oleh ejen cukai berlesen sebelum digunakan oleh pelanggan.",
    flag_non_sme: "Dinilai sebagai BUKAN PKS: {reasons}.",
    disqual_not_resident: "Bukan bermastautin cukai",
    disqual_paid_up: "Modal berbayar melebihi RM2.5j",
    disqual_gross_income: "Pendapatan kasar melebihi RM50j",
    disqual_foreign: "Pemilikan asing melebihi 20%",
    disqual_controlled: "Dikawal oleh syarikat berkaitan dengan modal > RM2.5j",
    flag_entertainment: "Keraian: tambah balik rata 50% dikenakan. Pengecualian potongan penuh berkanun (acara kakitangan, berkaitan jualan) TIDAK dimodelkan — ejen cukai mesti menyemak baris ini.",
    lease_default_desc: "kereta penumpang",
    row_lease_restriction: "Sekatan pajakan: {desc}",
    flag_lease: 'Sewa pajakan untuk "{desc}" melebihi had terkumpul RM{cap} — RM{amount} ditambah balik. Sahkan angka terkumpul tahun sebelumnya dan kos/status baharu kereta.',
    small_value_default_desc: "Aset nilai kecil",
    note_small_value: "Hapus kira 100%",
    flag_small_value_non_sme: "Aset nilai kecil dituntut oleh BUKAN PKS: tuntutan agregat dihadkan RM20,000/tahun — had TIDAK dikuatkuasakan secara automatik, semak secara manual.",
    unclassified_asset_default_desc: "Aset tidak dikelaskan",
    note_unrecognised: "TIDAK DIKENALI — elaun tidak dikira",
    unclassified_fallback: "tidak dikelaskan",
    flag_unrecognised_asset: 'Aset "{desc}" (RM{cost}) tiada kategori dikenali — enjin enggan mengira elaun. Pengelasan manual diperlukan (cth. pengubahsuaian vs loji vs EBI).',
    note_ia_aa: "EA {ia}% + ET {aa}%",
    flag_ca_carried_forward: "RM{amount} elaun modal tidak digunakan dan dibawa ke hadapan — sahkan tiada sekatan kesinambungan pemegang saham terpakai.",
    flag_loss_carried_forward: "RM{amount} kerugian belum diserap dibawa ke hadapan — sahkan dalam tempoh bawa ke hadapan berkanun dan tiada pelanggaran kesinambungan.",
    flag_donation_exceeds_cap: "Derma diluluskan RM{donations} melebihi had 10% (RM{cap}) — lebihan RM{excess} hilang (tiada bawa ke hadapan).",

    close: "Tutup",
  },
};
