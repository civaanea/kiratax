export const LAST_UPDATED = "31 July 2026";

const TRANSLATION_NOTE_MS =
  "\n\nNota terjemahan: Versi Bahasa Malaysia ini disediakan untuk kemudahan sahaja dan belum disemak oleh peguam. Sekiranya terdapat percanggahan antara versi ini dan versi Bahasa Inggeris, versi Bahasa Inggeris terpakai sehingga kedua-dua versi disemak secara bebas oleh peguam.";

export const DISCLAIMER_TEXT_EN = `
KiraTax is a draft calculation tool, not a tax agent, accountant, or law firm, and nothing it produces is tax advice.

KiraTax applies a fixed set of Malaysian corporate income tax rules to the figures you enter and shows you the result as a working paper. It does not know your full facts, cannot see your general ledger or asset register, and does not check whether the rules it knows are the only rules that apply to your company.

Every output is a draft. It has not been reviewed by a licensed tax agent. Nothing shown in this app should be filed, relied upon, or acted on until a tax agent licensed under section 153 of the Income Tax Act 1967 has reviewed it.

KiraTax's rule set is still being tested against real company accounts, and known gaps exist (see the review flags on every computation, and the limitations shared alongside this tool). Results have shown meaningful differences from actual filed tax positions in testing to date. Past accuracy on any one company or year is not a guarantee of accuracy on another.

Using this tool does not create an accountant-client, tax agent-client, or advisory relationship of any kind between you and KiraTax or anyone behind it.

If you use the optional document upload feature, KiraTax uses AI (Claude, by Anthropic) only to locate a small set of figures in the text of your uploaded document — never to calculate your tax. Every figure it finds is shown to you to review and accept before it is used; the tax computation itself is always performed by the fixed rules engine described above, not by AI.
`.trim();

export const TERMS_TEXT_EN = `
Last updated: ${LAST_UPDATED}

1. What this is
KiraTax is a self-service calculation tool for Malaysian corporate income tax. It is provided as a draft, work-in-progress product for evaluation purposes. It is not a substitute for advice from a licensed tax agent, accountant, or lawyer.

2. No advice, no warranty
KiraTax does not provide tax, legal, or financial advice. All computations are provided "as is" and "as available," without warranty of any kind, express or implied, including without limitation any warranty of accuracy, completeness, or fitness for a particular purpose. You are solely responsible for verifying every figure before relying on it for any purpose, including filing.

3. Your responsibilities
You agree to have any computation reviewed by a tax agent licensed under section 153 of the Income Tax Act 1967 (or equivalent professional in your jurisdiction) before filing, submitting, or otherwise relying on it. You are responsible for the accuracy of the information you enter, and for judging whether KiraTax's current rule set covers your company's circumstances.

4. Limitation of liability
To the fullest extent permitted by law, KiraTax and anyone involved in creating or operating it shall not be liable for any direct, indirect, incidental, special, or consequential damages — including penalties, interest, or additional tax assessed — arising out of or in connection with your use of, or reliance on, this tool.

5. Document upload and data handling
If you type figures in manually, they exist only in your browser for the current session and are never sent anywhere. If you use the optional document upload feature, the text content of the document you upload is sent to Anthropic (the maker of the Claude AI model) solely to identify a small set of figures (such as net profit before tax and paid-up capital) from your financial statement. The uploaded file itself is processed in your browser and is not uploaded to any server; only the extracted text is sent for this purpose. KiraTax does not independently store this text on a server. Anthropic's own data handling terms apply to that processing. Do not upload documents containing information you are not authorised to share with a third-party AI processor. Every figure identified this way is shown to you for review and is not applied to the computation until you choose to accept it.

6. Changes
KiraTax's rules, rates, and this tool itself may change or be withdrawn at any time without notice, including because a Budget or legislative change has occurred that has not yet been reflected.

7. Governing law
These terms are governed by the laws of Malaysia, without regard to conflict of law principles. This is a placeholder clause; it has not been reviewed by a lawyer.

8. Contact
Questions about these terms can be directed to the person who shared this tool with you.

This document is a draft template, not legal advice, and has not been reviewed by a lawyer. It should be reviewed by qualified legal counsel before this tool is used by anyone outside of internal testing.
`.trim();

export const DISCLAIMER_TEXT_MS = (`
KiraTax ialah alat pengiraan draf, bukan ejen cukai, akauntan, atau firma guaman, dan tiada apa yang dihasilkannya adalah nasihat cukai.

KiraTax menggunakan satu set peraturan tetap cukai pendapatan syarikat Malaysia terhadap angka yang anda masukkan dan menunjukkan hasilnya sebagai kertas kerja. Ia tidak mengetahui fakta penuh syarikat anda, tidak dapat melihat lejar am atau daftar aset anda, dan tidak menyemak sama ada peraturan yang diketahuinya adalah satu-satunya peraturan yang terpakai kepada syarikat anda.

Setiap output adalah draf. Ia belum disemak oleh ejen cukai berlesen. Tiada apa yang ditunjukkan dalam aplikasi ini patut difailkan, dipercayai, atau digunakan sebagai asas tindakan sehingga ejen cukai yang berlesen di bawah seksyen 153 Akta Cukai Pendapatan 1967 telah menyemaknya.

Set peraturan KiraTax masih diuji berbanding akaun syarikat sebenar, dan jurang yang diketahui wujud (lihat penanda semakan pada setiap pengiraan, dan had yang dikongsi bersama alat ini). Keputusan telah menunjukkan perbezaan ketara daripada kedudukan cukai difailkan sebenar dalam ujian setakat ini. Ketepatan masa lalu bagi mana-mana satu syarikat atau tahun bukan jaminan ketepatan bagi yang lain.

Menggunakan alat ini tidak mewujudkan hubungan akauntan-pelanggan, ejen cukai-pelanggan, atau hubungan penasihatan dalam apa jua bentuk antara anda dengan KiraTax atau sesiapa di sebaliknya.

Jika anda menggunakan ciri muat naik dokumen pilihan, KiraTax menggunakan AI (Claude, oleh Anthropic) hanya untuk mencari sebilangan kecil angka dalam teks dokumen yang anda muat naik — tidak sekali-kali untuk mengira cukai anda. Setiap angka yang dijumpai ditunjukkan kepada anda untuk disemak dan diterima sebelum digunakan; pengiraan cukai itu sendiri sentiasa dilakukan oleh enjin peraturan tetap yang diterangkan di atas, bukan oleh AI.
` + TRANSLATION_NOTE_MS).trim();

export const TERMS_TEXT_MS = (`
Kemas kini terakhir: ${LAST_UPDATED}

1. Apakah ini
KiraTax ialah alat pengiraan layan diri untuk cukai pendapatan syarikat Malaysia. Ia disediakan sebagai produk draf, dalam pembangunan, untuk tujuan penilaian. Ia bukan pengganti nasihat daripada ejen cukai, akauntan, atau peguam berlesen.

2. Tiada nasihat, tiada waranti
KiraTax tidak menyediakan nasihat cukai, undang-undang, atau kewangan. Semua pengiraan disediakan "seadanya" dan "sebagaimana tersedia," tanpa sebarang waranti, nyata atau tersirat, termasuk tanpa had sebarang waranti ketepatan, kesempurnaan, atau kesesuaian untuk tujuan tertentu. Anda bertanggungjawab sepenuhnya untuk mengesahkan setiap angka sebelum bergantung kepadanya untuk sebarang tujuan, termasuk pemfailan.

3. Tanggungjawab anda
Anda bersetuju untuk mendapatkan semakan sebarang pengiraan oleh ejen cukai yang berlesen di bawah seksyen 153 Akta Cukai Pendapatan 1967 (atau profesional setara di bidang kuasa anda) sebelum memfailkan, menyerahkan, atau bergantung kepadanya. Anda bertanggungjawab terhadap ketepatan maklumat yang anda masukkan, dan untuk menilai sama ada set peraturan semasa KiraTax merangkumi keadaan syarikat anda.

4. Had liabiliti
Setakat yang dibenarkan oleh undang-undang, KiraTax dan sesiapa yang terlibat dalam mencipta atau mengendalikannya tidak akan bertanggungjawab terhadap sebarang ganti rugi langsung, tidak langsung, sampingan, khas, atau berbangkit — termasuk penalti, faedah, atau cukai tambahan yang dikenakan — yang timbul daripada atau berkaitan dengan penggunaan, atau pergantungan anda, terhadap alat ini.

5. Muat naik dokumen dan pengendalian data
Jika anda menaip angka secara manual, ia wujud hanya dalam pelayar anda untuk sesi semasa dan tidak dihantar ke mana-mana. Jika anda menggunakan ciri muat naik dokumen pilihan, kandungan teks dokumen yang anda muat naik dihantar kepada Anthropic (pembuat model AI Claude) semata-mata untuk mengenal pasti sebilangan kecil angka (seperti keuntungan bersih sebelum cukai dan modal saham berbayar) daripada penyata kewangan anda. Fail yang dimuat naik itu sendiri diproses dalam pelayar anda dan tidak dimuat naik ke mana-mana pelayan; hanya teks yang diekstrak dihantar untuk tujuan ini. KiraTax tidak menyimpan teks ini secara berasingan di pelayan. Terma pengendalian data Anthropic sendiri terpakai kepada pemprosesan tersebut. Jangan muat naik dokumen yang mengandungi maklumat yang anda tidak dibenarkan berkongsi dengan pemproses AI pihak ketiga. Setiap angka yang dikenal pasti dengan cara ini ditunjukkan kepada anda untuk semakan dan tidak digunakan dalam pengiraan sehingga anda memilih untuk menerimanya.

6. Perubahan
Peraturan, kadar, dan alat KiraTax itu sendiri boleh berubah atau ditarik balik pada bila-bila masa tanpa notis, termasuk kerana perubahan Bajet atau perundangan yang belum dicerminkan.

7. Undang-undang yang terpakai
Terma ini ditadbir oleh undang-undang Malaysia, tanpa mengambil kira prinsip percanggahan undang-undang. Ini adalah fasal ruang letak; ia belum disemak oleh peguam.

8. Hubungi
Soalan mengenai terma ini boleh dirujuk kepada orang yang berkongsi alat ini dengan anda.

Dokumen ini adalah templat draf, bukan nasihat undang-undang, dan belum disemak oleh peguam. Ia perlu disemak oleh peguam yang layak sebelum alat ini digunakan oleh sesiapa di luar ujian dalaman.
` + TRANSLATION_NOTE_MS).trim();

// Backward-compatible English-only exports
export const DISCLAIMER_TEXT = DISCLAIMER_TEXT_EN;
export const TERMS_TEXT = TERMS_TEXT_EN;

export function getLegalText(lang) {
  if (lang === "ms") {
    return { disclaimer: DISCLAIMER_TEXT_MS, terms: TERMS_TEXT_MS };
  }
  return { disclaimer: DISCLAIMER_TEXT_EN, terms: TERMS_TEXT_EN };
}
