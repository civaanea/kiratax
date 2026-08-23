# KiraTax — deployable web app

**New: document upload with AI-assisted extraction.** You can now upload a
PDF or Word (.docx) financial statement, and KiraTax will try to pull out a
small number of face-of-accounts figures (company name, net profit before
tax, gross income, paid-up capital, depreciation) for you to review and
apply. Everything else — assets, leases, brought-forward balances, donations
— still needs manual entry; those genuinely aren't in a financial statement.

**This requires one-time setup before it will work — see "Required setup"
below. Without it, the upload box will show a configuration error, but the
rest of the app works exactly as before.**

**Palette update:** this build has been recolored from the original
green/navy palette to the violet/magenta/lavender palette used in the
KiraTax presentation deck, so the app and the deck now match. All other
logic, legal text, and structure (TermsGate, LegalModal, legal.js) are
unchanged from the version you uploaded.

This is the KiraTax computation working paper, packaged as a real Vite + React
project so it can be pushed live as a web app instead of only living in a
Claude artifact.

**Status:** draft engine, not yet validated by a licensed tax agent. Every
output must be reviewed before any client use.

## Required setup: document upload

The upload feature calls a small serverless function (`netlify/functions/extract-financials.js`)
that in turn calls Anthropic's Claude API. This needs an API key that must
NEVER be put in the frontend code or committed to Git — it lives only as a
Netlify environment variable, server-side.

1. Get an API key at **https://console.anthropic.com** (Anthropic's developer
   console — this is separate from a normal claude.ai account). You'll need
   to add billing details there; this is a paid API, though a single document
   extraction costs a small fraction of a cent to a few cents depending on
   document length.
2. In Netlify: **Site configuration → Environment variables → Add a variable**
   - Key: `ANTHROPIC_API_KEY`
   - Value: the key from step 1
3. Redeploy the site (Netlify → Deploys → Trigger deploy) so the function
   picks up the new environment variable.
4. Test it: upload a real (or sample) financial statement PDF and confirm
   figures come back. If you see "Extraction isn't configured on this
   deployment yet," the environment variable isn't set or the site hasn't
   redeployed since you added it.

If you never do this setup, the rest of KiraTax (manual entry, computation,
bilingual UI, disclaimer/terms) works completely normally — the upload box
just won't be able to extract anything.

## What's new in this version: Disclaimer + Terms & Conditions

- **Acceptance gate** (`src/TermsGate.jsx`): the first time anyone opens the
  app, they see a full-screen notice and must tick a checkbox agreeing to the
  Disclaimer and Terms & Conditions before the calculator becomes usable.

  Their acceptance is remembered in their browser (`localStorage`) so they
  aren't asked again on that device.
- **Persistent banner**: a thin, non-dismissible orange bar stays at the top
  of the app at all times restating that this is a draft, not tax advice.
- **Footer links**: "Disclaimer" and "Terms & Conditions" links sit in the
  footer at all times, opening the full text in a modal.
- **All legal text lives in one file**: `src/legal.js`. Edit the wording
  there — you don't need to touch any other file to update it.

### Important — this text is a starting point, not a finished legal document

The Terms & Conditions and Disclaimer in `src/legal.js` are a reasonable
first draft covering the obvious points (no advice, no warranty, user
responsibility, limitation of liability, no data storage, changes, governing
law). They have **not been reviewed by a lawyer**. Given the open s.153
question already flagged for this project, have a lawyer review and adapt
this text — especially the limitation of liability and governing law
clauses — before this app is shown to anyone outside internal testing.

## Fastest path to live (no coding required): GitHub + Netlify

1. Create a free GitHub account if you don't have one: https://github.com
2. Create a new **empty** repository (e.g. `kiratax`), don't initialise it
   with a README.
3. Upload this whole `kiratax-app` folder's contents to that repo. Easiest
   way with no git experience: on the repo page, click **"Add file" →
   "Upload files"**, then drag in every file and folder here (keeping the
   `src` folder structure). If you're using GitHub Desktop instead, just
   add this folder as a local repository and publish it.
4. Go to https://app.netlify.com and sign up free (you can sign in with
   GitHub directly).
5. Click **"Add new site" → "Import an existing project"**, choose GitHub,
   and select your `kiratax` repo.
6. Netlify will auto-detect the build settings from `netlify.toml`
   (build command `npm run build`, publish folder `dist`) — just click
   **Deploy**.
7. In a minute or two you'll get a live URL like
   `https://random-name-123.netlify.app`. You can rename this in
   **Site settings → Change site name**.

No local Node.js, no command line, no database — Netlify builds it on their
servers every time you push a change to GitHub.

## Restrict access before sharing it

Given the s.153 licensing question hasn't been settled yet, do **not** leave
this publicly discoverable and open. In Netlify:

- **Site settings → Access control → Visitor access** → turn on
  **password protection** (available on Netlify's free tier), or
- Keep the URL unlisted (don't link it anywhere public) as a lighter-weight
  interim step, understanding this is not a real access control.

## Local development (only if you have Node.js installed)

```bash
npm install
npm run dev       # local dev server with hot reload
npm run build     # produces the dist/ folder Netlify would deploy
npm run preview   # preview the production build locally
```

## Project structure

```
kiratax-app/
├── index.html          # HTML entry point
├── package.json         # dependencies + build scripts
├── vite.config.js       # build tool config
├── netlify.toml          # tells Netlify how to build/deploy
└── src/
    ├── main.jsx          # mounts the app
    ├── App.jsx           # the KiraTax engine + working-paper UI
    ├── TermsGate.jsx      # first-visit acceptance screen
    ├── LegalModal.jsx     # reusable popup for showing legal text
    └── legal.js           # all Disclaimer + Terms & Conditions wording
```

To update the tax rules or UI later, edit `src/App.jsx`. To update the legal
text, edit `src/legal.js`. Push either change to GitHub and Netlify
redeploys automatically.
