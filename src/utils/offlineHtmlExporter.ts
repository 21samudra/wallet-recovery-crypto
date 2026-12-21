import { WORDLIST } from './bip39Helper';

/**
 * Generates a 100% self-contained, single-file offline HTML utility that embeds
 * the 2048-word BIP39 English wordlist and a pure-JS SHA-256 checksum engine.
 * Works on `file://` URLs with zero external network requests.
 */
export function buildOfflineBip39Html(): string {
  const serializedWordlist = JSON.stringify(WORDLIST);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>WB Wallet Recovery Pro — Offline Air-Gapped BIP39 Rescue (v1.0 Free &amp; Open-Source)</title>
<style>
  :root {
    --bg: #0B0E11;
    --surface: #12161C;
    --raised: #181D25;
    --border: rgba(255,255,255,0.09);
    --text: #F4F5F7;
    --muted: #9CA3AF;
    --gold: #F3BA2F;
    --emerald: #10B981;
    --amber: #F59E0B;
    --danger: #EF4444;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    background: var(--bg);
    color: var(--text);
    line-height: 1.5;
  }
  .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
  .container { max-width: 960px; margin: 0 auto; padding: 24px 16px 64px; }
  header {
    display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between;
    gap: 12px; padding-bottom: 18px; border-bottom: 1px solid var(--border); margin-bottom: 20px;
  }
  h1 { margin: 0; font-size: 20px; letter-spacing: -0.02em; }
  .subtitle { font-size: 12px; color: var(--muted); margin-top: 2px; }
  .badge {
    display: inline-flex; align-items: center; gap: 8px;
    padding: 6px 12px; border-radius: 999px; font-size: 12px; font-weight: 600;
    border: 1px solid var(--border);
  }
  .badge-online { background: rgba(245,158,11,0.12); border-color: rgba(245,158,11,0.35); color: #FBBF24; }
  .badge-offline { background: rgba(16,185,129,0.12); border-color: rgba(16,185,129,0.35); color: #34D399; }
  .dot { width: 8px; height: 8px; border-radius: 50%; background: currentColor; }
  .card {
    background: var(--surface); border: 1px solid var(--border); border-radius: 16px;
    padding: 20px; margin-bottom: 16px;
  }
  .lock-box {
    background: rgba(245,158,11,0.08); border: 1px solid rgba(245,158,11,0.28);
    border-radius: 14px; padding: 20px;
  }
  .lock-box h2 { margin: 0 0 8px; font-size: 16px; color: #FCD34D; }
  .lock-box p { margin: 0 0 12px; font-size: 13px; color: #E5E7EB; }
  label { display: block; font-size: 12px; color: var(--muted); margin-bottom: 6px; font-weight: 600; }
  textarea {
    width: 100%; min-height: 110px; background: var(--raised); color: var(--text);
    border: 1px solid var(--border); border-radius: 12px; padding: 12px;
    font-size: 14px; resize: vertical; outline: none;
  }
  textarea:focus { border-color: var(--gold); }
  .row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-top: 10px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; margin-top: 14px; }
  button {
    font: inherit; cursor: pointer; border-radius: 10px; border: 1px solid var(--border);
    background: var(--raised); color: var(--text); padding: 9px 10px; font-size: 12px; font-weight: 600;
    transition: border-color .15s, background .15s;
  }
  button:hover { border-color: rgba(243,186,47,0.5); }
  button.primary { background: var(--gold); color: #0B0E11; border-color: var(--gold); }
  button.emerald { background: rgba(16,185,129,0.14); border-color: rgba(16,185,129,0.4); color: #34D399; }
  .result {
    background: var(--raised); border: 1px solid var(--border); border-radius: 10px;
    padding: 10px 12px; margin-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 10px;
  }
  .result-text { font-size: 13px; word-break: break-word; }
  .muted { color: var(--muted); font-size: 12px; }
  .hidden { display: none; }
</style>
</head>
<body>
<div class="container">
  <header>
    <div>
      <h1>WB Wallet Recovery Pro <span class="muted">v1.0 Offline</span></h1>
      <div class="subtitle">100% Free &amp; Open-Source Security Utility · Zero network requests · Pure-JS SHA-256</div>
    </div>
    <div id="statusBadge" class="badge badge-online"><span class="dot"></span><span id="statusText">Online (Turn off Wi-Fi &amp; Data)</span></div>
  </header>

  <section id="onlineGate" class="card">
    <div class="lock-box">
      <h2>Turn on Airplane Mode + turn off Wi-Fi before entering your real words</h2>
      <p>Web browsers detect active internet rather than the hardware Airplane Mode switch (Wi-Fi can stay on in Airplane Mode). Disconnect Wi-Fi and mobile data now, and the BIP39 input console will unlock automatically.</p>
      <p class="muted">Tip: For best protection, save this file to an air-gapped phone or USB drive and open it while completely disconnected.</p>
    </div>
  </section>

  <section id="offlineWorkspace" class="hidden">
    <div class="card">
      <div class="row" style="margin-top:0; margin-bottom:10px;">
        <label for="phraseInput" style="margin:0;">Known BIP39 Words (space-separated)</label>
        <div class="muted"><span id="wordCount" class="mono">0</span> words · <span style="color:#34D399; font-weight:600;">100% Free &amp; Open-Source (Pos 1–24 &amp; Fix Order)</span></div>
      </div>
      <textarea id="phraseInput" class="mono" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" placeholder="Enter 11 known words (for a 12-word phrase) or 23 words (for a 24-word phrase)..."></textarea>
      <div class="row">
        <div class="muted">All missing-word positions (Pos 1–24) and Fix Order run locally with zero paywalls.</div>
        <button id="clearBtn" type="button">Clear</button>
      </div>
    </div>

    <div class="card">
      <div class="row" style="margin-top:0;">
        <strong>Find Missing Word by Position (Pos 1–24)</strong>
        <button id="fixOrderBtn" type="button" class="primary">Fix Order</button>
      </div>
      <div id="posGrid" class="grid"></div>
    </div>

    <div id="resultsCard" class="card hidden">
      <div class="row" style="margin-top:0;">
        <strong id="resultsTitle">Matches</strong>
        <span id="resultsCount" class="muted mono"></span>
      </div>
      <div id="resultsList"></div>
    </div>
  </section>
</div>

<script>
(function() {
  const WORDLIST = ${serializedWordlist};
  const WORD_INDEX = new Map(WORDLIST.map((w, i) => [w, i]));

  // Pure-JS SHA-256 so BIP39 checksum works reliably on file:// origins
  function sha256(bytes) {
    const K = new Uint32Array([
      0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
      0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
      0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
      0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
      0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
      0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
      0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
      0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
    ]);
    const H = new Uint32Array([
      0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
    ]);
    const len = bytes.length;
    const bitLen = len * 8;
    const paddedLen = Math.ceil((len + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[len] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setUint32(paddedLen - 4, bitLen >>> 0, false);
    const w = new Uint32Array(64);
    for (let i = 0; i < paddedLen; i += 64) {
      for (let t = 0; t < 16; t++) w[t] = dv.getUint32(i + t * 4, false);
      for (let t = 16; t < 64; t++) {
        const s0 = ((w[t-15]>>>7)|(w[t-15]<<25)) ^ ((w[t-15]>>>18)|(w[t-15]<<14)) ^ (w[t-15]>>>3);
        const s1 = ((w[t-2]>>>17)|(w[t-2]<<15)) ^ ((w[t-2]>>>19)|(w[t-2]<<13)) ^ (w[t-2]>>>10);
        w[t] = (w[t-16] + s0 + w[t-7] + s1) >>> 0;
      }
      let a=H[0],b=H[1],c=H[2],d=H[3],e=H[4],f=H[5],g=H[6],h=H[7];
      for (let t = 0; t < 64; t++) {
        const S1 = ((e>>>6)|(e<<26)) ^ ((e>>>11)|(e<<21)) ^ ((e>>>25)|(e<<7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = ((a>>>2)|(a<<30)) ^ ((a>>>13)|(a<<19)) ^ ((a>>>22)|(a<<10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h=g; g=f; f=e; e=(d+temp1)>>>0; d=c; c=b; b=a; a=(temp1+temp2)>>>0;
      }
      H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
      H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
    }
    const out = new Uint8Array(32);
    const outDv = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outDv.setUint32(i * 4, H[i], false);
    return out;
  }

  function isValidMnemonic(words) {
    const n = words.length;
    if (![12, 15, 18, 21, 24].includes(n)) return false;
    let bits = '';
    for (let i = 0; i < n; i++) {
      const idx = WORD_INDEX.get(words[i]);
      if (idx === undefined) return false;
      bits += idx.toString(2).padStart(11, '0');
    }
    const csLen = n / 3;
    const entLen = bits.length - csLen;
    const entBits = bits.slice(0, entLen);
    const csBits = bits.slice(entLen);
    const entBytes = new Uint8Array(entLen / 8);
    for (let i = 0; i < entBytes.length; i++) {
      entBytes[i] = parseInt(entBits.slice(i * 8, i * 8 + 8), 2);
    }
    const hash = sha256(entBytes);
    const expectedCs = (hash[0] >>> (8 - csLen)).toString(2).padStart(csLen, '0');
    return csBits === expectedCs;
  }

  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const onlineGate = document.getElementById('onlineGate');
  const offlineWorkspace = document.getElementById('offlineWorkspace');
  const phraseInput = document.getElementById('phraseInput');
  const wordCountEl = document.getElementById('wordCount');
  const posGrid = document.getElementById('posGrid');
  const resultsCard = document.getElementById('resultsCard');
  const resultsTitle = document.getElementById('resultsTitle');
  const resultsCount = document.getElementById('resultsCount');
  const resultsList = document.getElementById('resultsList');
  const fixOrderBtn = document.getElementById('fixOrderBtn');

  function updateNetworkState() {
    const online = navigator.onLine;
    if (online) {
      statusBadge.className = 'badge badge-online';
      statusText.textContent = 'Online (Turn off Wi-Fi & Data)';
      onlineGate.classList.remove('hidden');
      offlineWorkspace.classList.add('hidden');
    } else {
      statusBadge.className = 'badge badge-offline';
      statusText.textContent = 'Air-Gapped / Offline Verified';
      onlineGate.classList.add('hidden');
      offlineWorkspace.classList.remove('hidden');
    }
  }

  function getWords() {
    return phraseInput.value.trim().toLowerCase().split(/\\s+/).filter(Boolean);
  }

  function renderResults(title, list) {
    resultsCard.classList.remove('hidden');
    resultsTitle.textContent = title;
    resultsCount.textContent = list.length + ' found';
    resultsList.innerHTML = '';
    if (!list.length) {
      const empty = document.createElement('p');
      empty.className = 'muted';
      empty.textContent = 'No valid BIP39 checksum matches found for the provided words.';
      resultsList.appendChild(empty);
      return;
    }
    list.slice(0, 60).forEach((phrase, idx) => {
      const row = document.createElement('div');
      row.className = 'result';
      const span = document.createElement('span');
      span.className = 'result-text mono';
      span.textContent = (idx + 1) + '. ' + phrase;
      const copy = document.createElement('button');
      copy.type = 'button';
      copy.textContent = 'Copy';
      copy.onclick = () => {
        if (navigator.clipboard) navigator.clipboard.writeText(phrase);
        copy.textContent = 'Copied';
        setTimeout(() => copy.textContent = 'Copy', 1200);
      };
      row.appendChild(span);
      row.appendChild(copy);
      resultsList.appendChild(row);
    });
  }

  function renderGrid() {
    posGrid.innerHTML = '';
    for (let pos = 1; pos <= 24; pos++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'Pos ' + pos;
      btn.className = 'emerald';
      btn.onclick = () => {
        const words = getWords();
        if (![11, 14, 17, 20, 23].includes(words.length)) {
          renderResults('Invalid Length', []);
          resultsList.firstChild.textContent = 'Enter 11, 14, 17, 20, or 23 words before checking a missing position.';
          return;
        }
        if (pos > words.length + 1) {
          renderResults('Position Out of Range', []);
          resultsList.firstChild.textContent = 'For ' + words.length + ' known words, pick a position between 1 and ' + (words.length + 1) + '.';
          return;
        }
        const matches = [];
        const idx = pos - 1;
        for (let i = 0; i < WORDLIST.length; i++) {
          const candidate = words.slice();
          candidate.splice(idx, 0, WORDLIST[i]);
          if (isValidMnemonic(candidate)) matches.push(candidate.join(' '));
        }
        renderResults('Valid Phrases (Missing Pos ' + pos + ')', matches);
      };
      posGrid.appendChild(btn);
    }
  }

  phraseInput.addEventListener('input', () => {
    wordCountEl.textContent = String(getWords().length);
  });

  document.getElementById('clearBtn').addEventListener('click', () => {
    phraseInput.value = '';
    wordCountEl.textContent = '0';
    resultsCard.classList.add('hidden');
  });

  fixOrderBtn.addEventListener('click', () => {
    const words = getWords();
    if (![12, 15, 18, 21, 24].includes(words.length)) {
      renderResults('Invalid Length', []);
      resultsList.firstChild.textContent = 'Enter a full 12, 15, 18, 21, or 24-word phrase to test word permutations.';
      return;
    }
    const seen = new Set();
    const matches = [];
    for (let attempt = 0; attempt < 20000 && matches.length < 25; attempt++) {
      const arr = words.slice();
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
      }
      const key = arr.join(' ');
      if (seen.has(key)) continue;
      seen.add(key);
      if (isValidMnemonic(arr)) matches.push(key);
    }
    renderResults('Valid Scrambled Order Matches', matches);
  });

  window.addEventListener('online', updateNetworkState);
  window.addEventListener('offline', updateNetworkState);
  updateNetworkState();
  renderGrid();
})();
</script>
</body>
</html>`;
}

export function downloadOfflineBip39Html(): void {
  const html = buildOfflineBip39Html();
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'wb-wallet-recovery-pro-offline.html';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
