# WB Wallet Recovery Pro — BNB Chain Security Suite

A modular, mobile-first Web3 security and air-gapped BIP39 recovery suite built with **React 19, Vite 6, TypeScript, Tailwind CSS v4**, and **Firebase** (for Google Play closed testing sign-ups only).

## Core Modules

1. **Tab 1 — Air-Gapped BIP39 Rescue**
   - **Public Web Safety Lock:** Automatically detects connectivity with `navigator.onLine`. While online, no raw seed-phrase input box is rendered — users are shown the **Download Air-Gapped Android App / Offline HTML** banner and Airplane Mode lock prompt.
   - **Offline Verification:** Switching to Airplane Mode flips the live status badge from amber `Online (Turn on Airplane Mode)` to emerald `Air-Gapped / Offline Verified` and unlocks the local Pos 1–24 & Fix Order console.
   - **100% Free & Open-Source (v1.0):** All missing-word positions (**Pos 1–24**) and the **Fix Order** unscrambler are unlocked freely offline with zero paywalls.
   - **Standalone Offline HTML Export:** Exports a zero-network single-file HTML utility embedding the full 2048-word BIP39 English list and a pure-JS SHA-256 checksum engine so it works safely on `file://` URLs.

2. **Tab 2 — Smart Guardian Vault**
   - Interactive UI for **EIP-7702 / ERC-4337 Social Recovery** on **BNB Smart Chain (BSC)** and **opBNB**.
   - Configure a **2-of-3 Guardian Recovery Setup** (wallet addresses or passkey labels) and an adjustable **48-hour recovery timelock** slider (12h–168h).
   - Simulate initiating, approving, vetoing, fast-forwarding, and executing a gasless recovery UserOperation on **BSC Testnet (Chain ID 97)**.

3. **Tab 3 — Revoke & Escape Radar**
   - Strictly accepts **only a public `0x` EVM wallet address** (actively blocks seed phrases and 64-hex private keys).
   - Queries live native BNB/tBNB balance via `/api/balance` with automatic fallback to public BNB Chain JSON-RPC nodes (`BSC Mainnet`, `BSC Testnet`, `opBNB`).
   - Displays simulated BEP-20 token approvals with one-click **Revoke Risky Approval** actions and a locally persisted **Emergency Safe-Sweep Address**.

## Security Rules

- No raw seed-phrase input is ever shown on the live online web view.
- Seed phrases are never sent to Firebase, Express, Netlify Functions, or third-party servers.
- Self-service software only (no manual technical assistance or key-handling services).

## Development & Deployment

```bash
npm install
npm run dev      # Starts Express + Vite middleware on port 3000
npm run build    # Produces static dist/ ready for Netlify or Capacitor Android wrapping
npm run lint     # Runs TypeScript type-checking (tsc --noEmit)
```

### Netlify / GitHub / Android Export
- `netlify.toml` and `public/_redirects` support SPA routing and `/api/balance` serverless lookups.
- `public/manifest.webmanifest` and `public/sw.js` enable offline-ready PWA installation.
- The modular `src/` build output (`dist/`) can be exported to GitHub and wrapped for Android with Capacitor or TWA.
