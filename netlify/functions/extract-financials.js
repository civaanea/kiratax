// Netlify serverless function — the ONLY place the Anthropic API key is used.
// It never reaches the browser. Requires ANTHROPIC_API_KEY to be set as an
// environment variable in Netlify (Site configuration → Environment variables).
//
// Input:  { text: "<extracted plain text from the uploaded PDF/DOCX>", lang: "en" | "ms" }
// Output: { companyName, netProfitBeforeTax, grossIncome, paidUpCapital,
//           depreciation, notFound: [ "field_key", ... ] }
//
// IMPORTANT — scope is deliberately narrow: only fields that are reliably
// disclosed on the FACE of a standard audited financial statement are
// extracted. Everything else (asset registers, lease schedules, brought-
// forward tax balances, donation receipts) genuinely cannot be derived from
// a financial statement alone and is left for manual entry. The model is
// instructed to return null rather than guess for anything not clearly
// stated — do not change this instruction to make it "try harder."

const MAX_INPUT_CHARS = 20000; // cost/token control — a full FS's face figures are near the front

const FIELD_KEYS = ["companyName", "netProfitBeforeTax", "grossIncome", "paidUpCapital", "depreciation"];

exports.handler = async (event) => {
  const cors = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers: cors, body: "" };
  }
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers: cors, body: JSON.stringify({ error: "Method not allowed" }) };
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({
        error: "ANTHROPIC_API_KEY is not configured on this deployment. Add it in Netlify: Site configuration → Environment variables.",
      }),
    };
  }

  let payload;
  try {
    payload = JSON.parse(event.body || "{}");
  } catch {
    return { statusCode: 400, headers: cors, body: JSON.stringify({ error: "Invalid JSON body" }) };
  }

  const text = (payload.text || "").toString().slice(0, MAX_INPUT_CHARS);
  if (text.trim().length < 50) {
    return {
      statusCode: 400,
      headers: cors,
      body: JSON.stringify({ error: "Not enough readable text was found in the document to extract from." }),
    };
  }

  const systemPrompt = `You extract specific numeric and text fields from Malaysian company financial statement text.

Extract ONLY these fields, if and only if clearly and explicitly stated in the text:
- companyName: the company's registered name (usually ending in "Sdn Bhd" or "Berhad")
- netProfitBeforeTax: net profit (or loss, as a negative number) before taxation, from the statement of comprehensive income / profit or loss, for the CURRENT financial year only (not prior year comparatives)
- grossIncome: total revenue / turnover for the current financial year
- paidUpCapital: paid-up / issued ordinary share capital (not total equity, not reserves)
- depreciation: total depreciation and amortisation expense for the current financial year, if separately disclosed

RULES — follow these exactly:
1. If a field is not clearly and unambiguously stated, return null for it. Do NOT estimate, infer, or calculate a value that isn't explicitly written.
2. If you see both current year and prior year (comparative) figures, use ONLY the current year column. If you cannot tell which column is current year, return null for that field rather than guess.
3. Numbers may be in thousands (a note like "RM'000" or "(in thousands)") — if so, multiply by 1,000 and return the actual full amount.
4. Return numbers as plain numbers (no currency symbols, no commas, no text).
5. Respond with ONLY a JSON object, no other text, no markdown code fences. Exact shape:
{"companyName": string|null, "netProfitBeforeTax": number|null, "grossIncome": number|null, "paidUpCapital": number|null, "depreciation": number|null}`;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 500,
        system: systemPrompt,
        messages: [{ role: "user", content: `Financial statement text:\n\n${text}` }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return {
        statusCode: 502,
        headers: cors,
        body: JSON.stringify({ error: "Extraction service error", detail: errText.slice(0, 500) }),
      };
    }

    const data = await response.json();
    const raw = (data.content || []).map((c) => c.text || "").join("").trim();

    let extracted;
    try {
      const cleaned = raw.replace(/^```json\s*|^```\s*|```$/g, "").trim();
      extracted = JSON.parse(cleaned);
    } catch {
      return {
        statusCode: 502,
        headers: cors,
        body: JSON.stringify({ error: "Could not parse extraction result", raw: raw.slice(0, 300) }),
      };
    }

    const result = {};
    const notFound = [];
    FIELD_KEYS.forEach((k) => {
      const v = extracted[k];
      if (v === null || v === undefined || v === "") {
        result[k] = null;
        notFound.push(k);
      } else {
        result[k] = v;
      }
    });

    return { statusCode: 200, headers: cors, body: JSON.stringify({ ...result, notFound }) };
  } catch (err) {
    return {
      statusCode: 500,
      headers: cors,
      body: JSON.stringify({ error: "Unexpected error calling extraction service", detail: String(err) }),
    };
  }
};
