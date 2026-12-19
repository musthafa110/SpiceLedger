# SpiceLedger — setup guide

SpiceLedger is a React + TypeScript MVP for a small Indian spices business. It includes a responsive app shell, products, invoice/purchase entry, expenses, borrowed money, repayments, contacts, reports, CSV export and business settings.

## Requirements
- Node.js 20 or newer
- npm

## Run locally
```bash
npm install
npm run dev
```
Open the local URL printed by Vite. With no Firebase variables, the app runs in **local-only preview mode** and stores data in this browser's `localStorage`. This is for evaluation only: data is not encrypted, not synced, and is not safe for shared/production use. Clearing browser data removes it.

## Configure authenticated cloud storage
1. Create a Firebase project at https://console.firebase.google.com/.
2. Enable **Authentication → Email/Password**.
3. Create a Cloud Firestore database.
4. Copy `.env.example` to `.env.local` and fill in the web app config values from Firebase project settings. These are Firebase client configuration values, not admin credentials. Never put service-account keys in this app.
5. Publish `firestore.rules` in the Firestore Rules console.
6. Restart the Vite dev server after changing environment variables.

The cloud data namespace is `businesses/{authenticated-user-uid}/appdata/main`. The included rules enforce that the authenticated user can only read/write under their own UID. Do not relax these rules. For a multi-user business, add a server-verified membership/role model before inviting staff.

## Production deployment
Build with `npm run build`; deploy the generated `dist/` directory to a static host such as Firebase Hosting. Configure the same `VITE_FIREBASE_*` environment variables in the hosting build settings. Use HTTPS and restrict Firebase Authentication sign-up as appropriate for your business. Set Firebase budget alerts and test rules with the Firebase Emulator before storing real financial records.

## Important MVP limitations — read before real use
This is a functional starting MVP, not a certified accounting/GST system. In particular:
- The app UI currently uses one persisted business data document per owner. For production scale, split entities into separate collections and use backend transactions/idempotency keys for invoice numbering, stock movements, payments, returns and balance updates.
- Invoice/purchase line items can be entered and totals are calculated from line items, but PDF download, full tax invoice print layout, configurable intra/inter-state CGST/SGST/IGST, credit notes/returns, and legally compliant e-invoice integration still need implementation and testing before issuing tax invoices.
- Cloud persistence writes the full owner data document. Firestore security rules isolate each owner, but robust audit trails, concurrent writes, append-only ledgers and atomic stock/payment workflows are not yet production-grade.
- The local preview is browser-local only. Authentication and cloud persistence work only after Firebase is configured correctly.
- Cash/bank is an indicative estimate based on recorded entries, not a reconciled bank ledger. It should not be treated as a bank statement.
- Financial deletion in this MVP is not a proper reversal workflow. Avoid deleting finalized transactions in real use.
- Attachments/uploads, automated backups, GST compliance verification, and role-based staff permissions are not implemented.

## Suggested end-to-end smoke test
1. Add a product with stock 10 and selling price ₹100.
2. Create a sales invoice for quantity 2 and mark it **Finalized**; verify stock becomes 8.
3. Create a purchase for quantity 5 and mark it **Received**; verify stock increases.
4. Record a paid cash expense and review the dashboard estimate.
5. Add a lender contact, record a ₹50,000 borrowing, and record a ₹10,000 principal repayment linked to that borrowing. Reports should show ₹40,000 remaining.
6. Verify borrowings are displayed separately from sales and principal repayments separately from operating expenses.
7. Reload the page and verify persistence. In local preview this applies only to the same browser; in cloud mode it requires working Firebase configuration and rules.

## Scripts
- `npm run dev` — development server
- `npm run build` — TypeScript check and production build
- `npm run preview` — preview production build

## Owner-isolation rules test (adapted to this codebase)
This app does **not** store products at `businesses/{uid}/products/...`. Its current implementation stores the entire `Data` object in one document:

`businesses/{authenticated-user-uid}/appdata/main`

The supplied `firestore.rules` and `tests/owner-access.test.mjs` target that exact path. They permit only the matching authenticated UID to read/create/update the document, deny deletion, and deny all other paths. The app also clears in-memory data when the authenticated account changes, then loads the new owner's document before enabling cloud saves. This avoids saving the previous account's in-memory state into the next account's namespace during account switching.

To run the rules test:
```bash
npm install
npm run test:rules
```
The script starts the Firestore emulator, runs the test file, and shuts the emulator down. It requires Java for the Firebase emulator. The test checks rules in an emulator; it does not prove your deployed Firebase project has those rules published. Publish the included `firestore.rules` to the actual Firebase project separately.

## Important persistence boundary
Cloud mode writes one whole application document. This is suitable only for a small single-owner MVP and is vulnerable to lost updates if multiple browser sessions edit simultaneously. Do not add staff access or use this as a multi-user ledger. Production financial workflows still need normalized collections, Firestore transactions or trusted backend functions, idempotency keys, immutable stock/payment movements and reversal workflows. The rules test is only an access-isolation test, not an accounting correctness certification.
