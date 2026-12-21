import { useMemo, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Download,
  Smartphone,
  WifiOff,
  Copy,
  Check,
  Trash2,
  Shuffle,
  FlaskConical,
  KeyRound,
  HelpCircle,
  Code2,
} from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { downloadOfflineBip39Html } from '../utils/offlineHtmlExporter';
import {
  findMissingWordsAtPosition,
  isValidMnemonic,
  shuffleWords,
} from '../utils/bip39Helper';
import type { GuideTopic } from './AppDetailsDrawer';

interface AirGappedRescueTabProps {
  onOpenAndroidModal: () => void;
  onOpenGuide: (topic: GuideTopic) => void;
}

const VALID_MISSING_LENGTHS = new Set([11, 14, 17, 20, 23]);
const VALID_FULL_LENGTHS = new Set([12, 15, 18, 21, 24]);

// Public BIP39 test vectors for safe dummy practice (no real wallet seeds)
const DUMMY_11_WORDS =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const DUMMY_12_SCRAMBLED =
  'about abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon';

export function AirGappedRescueTab({
  onOpenAndroidModal,
  onOpenGuide,
}: AirGappedRescueTabProps) {
  const isOnline = useOnlineStatus();
  const [phraseInput, setPhraseInput] = useState('');
  const [activePosition, setActivePosition] = useState<number | null>(null);
  const [resultsTitle, setResultsTitle] = useState('');
  const [results, setResults] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [downloadedHtml, setDownloadedHtml] = useState(false);

  // Dummy practice mode is always visible when online so users can test immediately
  const [demoMode, setDemoMode] = useState<'missing' | 'scrambled'>('missing');

  const activeWords = useMemo(() => {
    const source = isOnline
      ? demoMode === 'missing'
        ? DUMMY_11_WORDS
        : DUMMY_12_SCRAMBLED
      : phraseInput;
    return source
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
  }, [isOnline, demoMode, phraseInput]);

  const handleDownloadOfflineHtml = () => {
    downloadOfflineBip39Html();
    setDownloadedHtml(true);
    window.setTimeout(() => setDownloadedHtml(false), 3500);
  };

  const handlePositionClick = (pos: number) => {
    const wordsToUse = isOnline ? DUMMY_11_WORDS.split(' ') : activeWords;
    if (isOnline && demoMode !== 'missing') {
      setDemoMode('missing');
    }

    setErrorMessage(null);
    setActivePosition(pos);

    if (!VALID_MISSING_LENGTHS.has(wordsToUse.length)) {
      setResults([]);
      setResultsTitle('');
      setErrorMessage(
        `Enter 11, 14, 17, 20, or 23 words first (currently ${wordsToUse.length}).`
      );
      return;
    }

    if (pos > wordsToUse.length + 1) {
      setResults([]);
      setResultsTitle('');
      setErrorMessage(
        isOnline
          ? 'The 11-word dummy test uses slots Pos 1–12. Disconnect Wi-Fi & data for real 24-word recovery.'
          : `Pick a slot between Pos 1 and Pos ${wordsToUse.length + 1}.`
      );
      return;
    }

    setIsWorking(true);
    window.setTimeout(() => {
      const found = findMissingWordsAtPosition(wordsToUse, pos);
      setResults(found);
      setResultsTitle(
        isOnline ? `Dummy Test Matches — Missing Pos ${pos}` : `Matches — Missing Pos ${pos}`
      );
      setIsWorking(false);
    }, 15);
  };

  const handleFixOrder = () => {
    const wordsToUse = isOnline ? DUMMY_12_SCRAMBLED.split(' ') : activeWords;
    if (isOnline) {
      setDemoMode('scrambled');
    }

    setErrorMessage(null);
    setActivePosition(null);

    if (!VALID_FULL_LENGTHS.has(wordsToUse.length)) {
      setResults([]);
      setResultsTitle('');
      setErrorMessage(
        `Enter 12, 15, 18, 21, or 24 words to test order (currently ${wordsToUse.length}).`
      );
      return;
    }

    setIsWorking(true);
    window.setTimeout(() => {
      const seen = new Set<string>();
      const matches: string[] = [];
      if (isValidMnemonic(wordsToUse.join(' '))) {
        matches.push(wordsToUse.join(' '));
        seen.add(wordsToUse.join(' '));
      }
      for (let attempt = 0; attempt < 20000 && matches.length < 25; attempt++) {
        const candidate = shuffleWords(wordsToUse).join(' ');
        if (seen.has(candidate)) continue;
        seen.add(candidate);
        if (isValidMnemonic(candidate)) {
          matches.push(candidate);
        }
      }
      setResults(matches);
      setResultsTitle(isOnline ? 'Dummy Test — Valid Order Matches' : 'Valid Order Matches');
      setIsWorking(false);
    }, 20);
  };

  const handleCopy = async (phrase: string, index: number) => {
    try {
      await navigator.clipboard.writeText(phrase);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1500);
    } catch {
      // Clipboard may be blocked on some environments
    }
  };

  const handleClear = () => {
    setPhraseInput('');
    setResults([]);
    setResultsTitle('');
    setErrorMessage(null);
    setActivePosition(null);
  };

  const handleLoadDummy = () => {
    setPhraseInput(DUMMY_11_WORDS);
    setErrorMessage(null);
    setResults([]);
    setResultsTitle('');
    setActivePosition(null);
  };

  return (
    <div className="space-y-4">
      {/* Live Network Connectivity Status Bar */}
      <div
        className={`rounded-2xl border p-4 transition-colors ${
          isOnline
            ? 'border-[#F59E0B]/30 bg-[#12161C]'
            : 'border-[#10B981]/35 bg-[#12161C]'
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                isOnline
                  ? 'border-[#F59E0B]/30 bg-[#F59E0B]/10 text-[#F59E0B]'
                  : 'border-[#10B981]/30 bg-[#10B981]/10 text-[#10B981]'
              }`}
            >
              {isOnline ? <WifiOff className="h-4 w-4" /> : <ShieldCheck className="h-4 w-4" />}
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                {isOnline
                  ? 'Turn on Airplane Mode + turn off Wi-Fi before using a real phrase'
                  : 'No internet detected — Real word paste box unlocked'}
              </h2>
              <button
                type="button"
                onClick={() => onOpenGuide('rescue')}
                className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#9CA3AF] hover:text-[#F3BA2F] cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>How this works</span>
              </button>
            </div>
          </div>

          <div
            className={`inline-flex shrink-0 items-center gap-2 self-start rounded-full border px-3 py-1.5 text-xs font-semibold whitespace-nowrap sm:self-center ${
              isOnline
                ? 'border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#FBBF24]'
                : 'border-[#10B981]/40 bg-[#10B981]/10 text-[#34D399]'
            }`}
            role="status"
            aria-live="polite"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
              }`}
            />
            <span>
              {isOnline ? 'Online (Turn off Wi-Fi & Data)' : 'Air-Gapped / Offline Verified'}
            </span>
          </div>
        </div>
      </div>

      {/* ONLINE MODE: Always-visible Dummy Test + Download Offline HTML / Android App */}
      {isOnline ? (
        <>
          <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#F3BA2F]">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Download Air-Gapped Android App / Offline HTML</span>
                </div>
                <h3 className="font-display text-lg font-extrabold tracking-tight text-[#F4F5F7] sm:text-xl">
                  Real word input unlocks once Wi-Fi &amp; data are off
                </h3>
                <p className="text-xs text-[#9CA3AF]">
                  Browsers detect active internet, not the Airplane Mode switch — turn off Wi-Fi too
                  for real wallets.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={handleDownloadOfflineHtml}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#F3BA2F] px-4 py-2.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#F5C54A] cursor-pointer sm:text-sm"
                >
                  {downloadedHtml ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4" />
                      <span>Download Offline HTML</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={onOpenAndroidModal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs font-semibold text-[#34D399] transition hover:bg-[#10B981]/15 cursor-pointer sm:text-sm"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Android App</span>
                </button>
              </div>
            </div>
          </section>

          {/* Always-visible Dummy Test Phrase Card (no Airplane Mode required) */}
          <section className="rounded-2xl border border-[#F3BA2F]/30 bg-[#12161C] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#F3BA2F]">
                <FlaskConical className="h-3.5 w-3.5" />
                <span>Dummy Test (Safe Online Practice)</span>
              </span>
              <div className="flex gap-1.5 rounded-lg border border-white/[0.08] bg-[#181D25] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setDemoMode('missing');
                    setResults([]);
                    setResultsTitle('');
                    setActivePosition(null);
                    setErrorMessage(null);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    demoMode === 'missing'
                      ? 'bg-[#10B981] text-[#0B0E11]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  11-Word Missing
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDemoMode('scrambled');
                    setResults([]);
                    setResultsTitle('');
                    setActivePosition(null);
                    setErrorMessage(null);
                  }}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    demoMode === 'scrambled'
                      ? 'bg-[#F3BA2F] text-[#0B0E11]'
                      : 'text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  12-Word Scrambled
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#181D25] px-3.5 py-3 font-mono text-xs leading-relaxed text-[#E5E7EB] break-words sm:text-sm">
              {demoMode === 'missing' ? DUMMY_11_WORDS : DUMMY_12_SCRAMBLED}
            </div>
            <p className="text-[11px] text-[#9CA3AF]">
              Public BIP39 test words only — tap any Pos button or Fix Order below to try it. For a
              real wallet, turn off Wi-Fi &amp; mobile data first.
            </p>
          </section>

          {/* Interactive Pos 1–24 Grid & Open-Source Badge */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5 lg:col-span-8">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                  Pos 1–24 (Test Dummy Phrase)
                </h3>
                <button
                  type="button"
                  onClick={handleFixOrder}
                  disabled={isWorking}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3BA2F] px-3 py-1.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#F5C54A] disabled:opacity-50 cursor-pointer"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  <span>Fix Order</span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                {Array.from({ length: 24 }, (_, idx) => {
                  const pos = idx + 1;
                  const selected = activePosition === pos && demoMode === 'missing';
                  return (
                    <button
                      key={pos}
                      type="button"
                      disabled={isWorking}
                      onClick={() => handlePositionClick(pos)}
                      className={`flex items-center justify-center rounded-xl border py-2 font-mono text-xs font-bold tabular-nums transition cursor-pointer ${
                        selected
                          ? 'border-[#10B981] bg-[#10B981]/20 text-[#F4F5F7]'
                          : 'border-[#10B981]/25 bg-[#10B981]/[0.06] text-[#F4F5F7] hover:border-[#10B981]/60 hover:bg-[#10B981]/12'
                      }`}
                    >
                      Pos {pos}
                    </button>
                  );
                })}
              </div>

              {errorMessage && (
                <div className="mt-3 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-2.5 text-xs text-[#FCD34D]">
                  {errorMessage}
                </div>
              )}
            </div>

            <aside className="flex flex-col justify-between rounded-2xl border border-[#10B981]/35 bg-[#12161C] p-4 sm:p-5 lg:col-span-4">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                  <Code2 className="h-3.5 w-3.5" />
                  <span>v1.0</span>
                </div>
                <h3 className="mt-2.5 font-display text-base font-extrabold leading-snug text-[#F4F5F7]">
                  100% Free &amp; Open-Source Security Utility
                </h3>
                <ul className="mt-3 space-y-2 text-xs">
                  <li className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                    <span className="text-[#D1D5DB]">Pos 1–24</span>
                    <span className="font-semibold text-[#34D399]">FREE</span>
                  </li>
                  <li className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
                    <span className="text-[#D1D5DB]">Fix Order</span>
                    <span className="font-semibold text-[#34D399]">FREE</span>
                  </li>
                  <li className="flex items-center justify-between">
                    <span className="text-[#D1D5DB]">Offline HTML</span>
                    <span className="font-semibold text-[#34D399]">FREE</span>
                  </li>
                </ul>
              </div>
              <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#181D25] px-3 py-2 text-center text-[11px] text-[#9CA3AF]">
                No accounts · Zero cloud uploads
              </div>
            </aside>
          </section>
        </>
      ) : (
        /* OFFLINE / AIR-GAPPED VERIFIED WORKSPACE — FULL BIP39 INPUT UNLOCKED */
        <div className="space-y-4">
          <section className="rounded-2xl border border-[#10B981]/30 bg-[#12161C] p-4 sm:p-5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="offline-bip39-input"
                className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#34D399]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Known Words (Local Only)</span>
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F4F5F7]">
                {activeWords.length} words
              </span>
            </div>

            <textarea
              id="offline-bip39-input"
              value={phraseInput}
              onChange={(e) => {
                setPhraseInput(e.target.value);
                setErrorMessage(null);
              }}
              spellCheck={false}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              rows={3}
              placeholder="Enter 11 words (for 12-word phrase) or 23 words (for 24-word phrase)..."
              className="w-full resize-y rounded-xl border border-white/[0.12] bg-[#181D25] p-3 font-mono text-sm leading-relaxed text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#10B981] focus:outline-none"
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadDummy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#181D25] px-3 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:border-[#10B981]/40 cursor-pointer"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>Dummy Test</span>
                </button>
                <button
                  type="button"
                  onClick={handleClear}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#181D25] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] transition hover:border-[#EF4444]/40 hover:text-[#F87171] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
                <Code2 className="h-3.5 w-3.5" />
                <span>Free &amp; Open-Source</span>
              </span>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                Missing Slot (Pos 1–24)
              </h3>
              <button
                type="button"
                onClick={handleFixOrder}
                disabled={isWorking}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F3BA2F] px-3.5 py-2 text-xs font-bold text-[#0B0E11] transition hover:bg-[#F5C54A] disabled:opacity-50 cursor-pointer"
              >
                <Shuffle className="h-3.5 w-3.5" />
                <span>Fix Order</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
              {Array.from({ length: 24 }, (_, idx) => {
                const pos = idx + 1;
                const selected = activePosition === pos;
                return (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => handlePositionClick(pos)}
                    disabled={isWorking}
                    className={`rounded-xl border px-2 py-2.5 font-mono text-xs font-bold tabular-nums transition cursor-pointer ${
                      selected
                        ? 'border-[#10B981] bg-[#10B981]/20 text-[#F4F5F7]'
                        : 'border-[#10B981]/30 bg-[#10B981]/[0.07] text-[#E5E7EB] hover:border-[#10B981] hover:bg-[#10B981]/15'
                    }`}
                  >
                    Pos {pos}
                  </button>
                );
              })}
            </div>

            {errorMessage && (
              <div className="mt-3 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#FCA5A5]">
                {errorMessage}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Shared Match Results (Dummy Test online or Real Recovery offline) */}
      {(isWorking || resultsTitle) && (
        <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="font-display text-sm font-bold text-[#F4F5F7]">
              {isWorking ? 'Checking BIP39 checksums…' : resultsTitle}
            </h3>
            {!isWorking && (
              <span className="font-mono text-xs font-semibold tabular-nums text-[#10B981]">
                {results.length} found
              </span>
            )}
          </div>

          {!isWorking && results.length === 0 ? (
            <p className="text-xs text-[#9CA3AF]">No valid matches found.</p>
          ) : (
            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {results.slice(0, 80).map((phrase, idx) => (
                <div
                  key={`${idx}-${phrase.slice(0, 12)}`}
                  className="flex flex-col gap-2 rounded-xl border border-white/[0.07] bg-[#181D25] p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5 font-mono text-[11px] font-bold tabular-nums text-[#6B7280]">
                      #{idx + 1}
                    </span>
                    <span className="break-words font-mono text-xs leading-relaxed text-[#F4F5F7]">
                      {phrase}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(phrase, idx)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-white/[0.1] bg-[#12161C] px-2.5 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:border-[#10B981]/50 cursor-pointer"
                  >
                    {copiedIndex === idx ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#10B981]" />
                        <span className="text-[#34D399]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
