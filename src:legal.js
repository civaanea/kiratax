export const LAST_UPDATED = "31 July 2026";

export const DISCLAIMER_TEXT = `
KiraTax is a draft calculation tool, not a tax agent, accountant, or law firm, and nothing it produces is tax advice.

KiraTax applies a fixed set of Malaysian corporate income tax rules to the figures you enter and shows you the result as a working paper. It does not know your full facts, cannot see your general ledger or asset register, and does not check whether the rules it knows are the only rules that apply to your company.

Every output is a draft. It has not been reviewed by a licensed tax agent. Nothing shown in this app should be filed, relied upon, or acted on until a tax agent licensed under section 153 of the Income Tax Act 1967 has reviewed it.

KiraTax's rule set is still being tested against real company accounts, and known gaps exist (see the review flags on every computation, and the limitations shared alongside this tool). Results have shown meaningful differences from actual filed tax positions in testing to date. Past accuracy on any one company or year is not a guarantee of accuracy on another.

Using this tool does not create an accountant-client, tax agent-client, or advisory relationship of any kind between you and KiraTax or anyone behind it.
`.trim();

export const TERMS_TEXT = `
Last updated: ${LAST_UPDATED}

1. What this is
KiraTax is a self-service calculation tool for Malaysian corporate income tax. It is provided as a draft, work-in-progress product for evaluation purposes. It is not a substitute for advice from a licensed tax agent, accountant, or lawyer.

2. No advice, no warranty
KiraTax does not provide tax, legal, or financial advice. All computations are provided "as is" and "as available," without warranty of any kind, express or implied, including without limitation any warranty of accuracy, completeness, or fitness for a particular purpose. You are solely responsible for verifying every figure before relying on it for any purpose, including filing.

3. Your responsibilities
You agree to have any computation reviewed by a tax agent licensed under section 153 of the Income Tax Act 1967 (or equivalent professional in your jurisdiction) before filing, submitting, or otherwise relying on it. You are responsible for the accuracy of the information you enter, and for judging whether KiraTax's current rule set covers your company's circumstances.

4. Limitation of liability
To the fullest extent permitted by law, KiraTax and anyone involved in creating or operating it shall not be liable for any direct, indirect, incidental, special, or consequential damages — including penalties, interest, or additional tax assessed — arising out of or in connection with your use of, or reliance on, this tool.

5. No data storage
This version of KiraTax does not save your entries to a server. Figures you type in exist only in your browser for the current session, unless a future version states otherwise.

6. Changes
KiraTax's rules, rates, and this tool itself may change or be withdrawn at any time without notice, including because a Budget or legislative change has occurred that has not yet been reflected.

7. Governing law
These terms are governed by the laws of Malaysia, without regard to conflict of law principles. This is a placeholder clause; it has not been reviewed by a lawyer.

8. Contact
Questions about these terms can be directed to the person who shared this tool with you.

This document is a draft template, not legal advice, and has not been reviewed by a lawyer. It should be reviewed by qualified legal counsel before this tool is used by anyone outside of internal testing.
`.trim();
