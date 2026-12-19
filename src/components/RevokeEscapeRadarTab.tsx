import { useEffect, useMemo, useState } from 'react';
import {
  Radar,
  ShieldAlert,
  ShieldCheck,
  Search,
  CheckCircle2,
  ArrowRightLeft,
  Save,
  Trash2,
  ExternalLink,
  AlertTriangle,
  HelpCircle,
} from 'lucide-react';
import {
  BNB_CHAINS,
  BnbChainId,
  BnbBalanceResult,
  classifyWalletInput,
  fetchBnbBalance,
  isValidEvmAddress,
} from '../utils/balanceChecker';
import type { GuideTopic } from './AppDetailsDrawer';

interface RevokeEscapeRadarTabProps {
  onOpenGuide: (topic: GuideTopic) => void;
}

type RiskLevel = 'critical' | 'high' | 'medium' | 'low';

interface TokenApproval {
  id: string;
  tokenSymbol: string;
  tokenName: string;
  spenderName: string;
  spenderAddress: string;
  allowance: string;
  risk: RiskLevel;
  exposureUsd: number;
  lastUpdated: string;
  revoked: boolean;
  revokeTxHash?: string;
}

const SAFE_SWEEP_STORAGE_KEY = 'wb_safe_sweep_address_v1';
const SAMPLE_PUBLIC_ADDRESS = '0x8894E0a0c962CB723c1976a4421c95949bE2D4E3';

function buildSimulatedApprovals(address: string, chain: BnbChainId): TokenApproval[] {
  const prefix = address.slice(2, 6).toLowerCase();
  const isOp = chain === 'opbnb';
  return [
    {
      id: `${chain}-usdt-router`,
      tokenSymbol: 'USDT',
      tokenName: 'Tether USD (BEP-20)',
      spenderName: isOp ? 'Legacy Bridge Proxy' : 'Unverified Yield Router v1',
      spenderAddress: '0x4B8f...a91C',
      allowance: 'Unlimited',
      risk: 'critical',
      exposureUsd: 1850,
      lastUpdated: '142d ago',
      revoked: false,
    },
    {
      id: `${chain}-cake-swap`,
      tokenSymbol: 'CAKE',
      tokenName: 'PancakeSwap Token',
      spenderName: 'Old Zap Aggregator',
      spenderAddress: `0x92${prefix.slice(0, 2)}...E72b`,
      allowance: 'Unlimited',
      risk: 'high',
      exposureUsd: 640,
      lastUpdated: '94d ago',
      revoked: false,
    },
    {
      id: `${chain}-wbnb-dex`,
      tokenSymbol: 'WBNB',
      tokenName: 'Wrapped BNB',
      spenderName: 'DEX Limit Order Contract',
      spenderAddress: '0x10ED...024E',
      allowance: '15.00 WBNB',
      risk: 'medium',
      exposureUsd: 420,
      lastUpdated: '31d ago',
      revoked: false,
    },
    {
      id: `${chain}-usdc-vault`,
      tokenSymbol: 'USDC',
      tokenName: 'USD Coin (BEP-20)',
      spenderName: 'Verified Lending Pool',
      spenderAddress: '0xfD36...63A4',
      allowance: '500.00 USDC',
      risk: 'low',
      exposureUsd: 500,
      lastUpdated: '9d ago',
      revoked: false,
    },
  ];
}

function makeFakeRevokeTx(id: string): string {
  let hash = 0x811c9dc5;
  const seed = `${id}-${Date.now()}`;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `0x${part(hash)}${part(hash * 3)}${part(hash ^ 0x55aa55aa)}${part(hash + 1337)}`;
}

const RISK_STYLES: Record<RiskLevel, { label: string; text: string; bg: string; border: string }> = {
  critical: {
    label: 'Critical',
    text: 'text-[#FCA5A5]',
    bg: 'bg-[#EF4444]/15',
    border: 'border-[#EF4444]/35',
  },
  high: {
    label: 'High',
    text: 'text-[#FCD34D]',
    bg: 'bg-[#F59E0B]/15',
    border: 'border-[#F59E0B]/35',
  },
  medium: {
    label: 'Medium',
    text: 'text-[#F3BA2F]',
    bg: 'bg-[#F3BA2F]/12',
    border: 'border-[#F3BA2F]/30',
  },
  low: {
    label: 'Low',
    text: 'text-[#34D399]',
    bg: 'bg-[#10B981]/12',
    border: 'border-[#10B981]/30',
  },
};

export function RevokeEscapeRadarTab({ onOpenGuide }: RevokeEscapeRadarTabProps) {
  const [chain, setChain] = useState<BnbChainId>('bsc');
  const [addressInput, setAddressInput] = useState('');
  const [scannedAddress, setScannedAddress] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [balanceResult, setBalanceResult] = useState<BnbBalanceResult | null>(null);
  const [approvals, setApprovals] = useState<TokenApproval[]>([]);

  const [safeSweepInput, setSafeSweepInput] = useState('');
  const [savedSafeSweep, setSavedSafeSweep] = useState('');
  const [safeSweepMsg, setSafeSweepMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [sweepPreviewActive, setSweepPreviewActive] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(SAFE_SWEEP_STORAGE_KEY);
      if (stored && isValidEvmAddress(stored)) {
        setSavedSafeSweep(stored);
        setSafeSweepInput(stored);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const inputCheck = useMemo(() => classifyWalletInput(addressInput), [addressInput]);
  const isBlockedSecret =
    inputCheck.kind === 'seed_phrase_blocked' || inputCheck.kind === 'private_key_blocked';

  const activeRiskyCount = approvals.filter(
    (a) => !a.revoked && (a.risk === 'critical' || a.risk === 'high')
  ).length;
  const activeCount = approvals.filter((a) => !a.revoked).length;
  const activeExposureUsd = approvals
    .filter((a) => !a.revoked)
    .reduce((sum, a) => sum + a.exposureUsd, 0);

  const securityScore = useMemo(() => {
    if (!approvals.length) return 100;
    const penalty = approvals.reduce((acc, a) => {
      if (a.revoked) return acc;
      if (a.risk === 'critical') return acc + 35;
      if (a.risk === 'high') return acc + 20;
      if (a.risk === 'medium') return acc + 10;
      return acc + 3;
    }, 0);
    return Math.max(12, 100 - penalty);
  }, [approvals]);

  const handleScan = async (overrideAddr?: string, overrideChain?: BnbChainId) => {
    const raw = overrideAddr !== undefined ? overrideAddr : addressInput;
    const targetChain = overrideChain || chain;
    const check = classifyWalletInput(raw);
    if (check.kind !== 'valid_address') {
      return;
    }

    setIsScanning(true);
    setScannedAddress(check.sanitized);
    setSweepPreviewActive(false);

    const [bal] = await Promise.all([fetchBnbBalance(targetChain, check.sanitized)]);
    setBalanceResult(bal);
    setApprovals(buildSimulatedApprovals(check.sanitized, targetChain));
    setIsScanning(false);
  };

  const handleChainSwitch = (nextChain: BnbChainId) => {
    setChain(nextChain);
    if (scannedAddress) {
      void handleScan(scannedAddress, nextChain);
    }
  };

  const handleRevokeOne = (id: string) => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              revoked: true,
              revokeTxHash: makeFakeRevokeTx(a.id),
            }
          : a
      )
    );
  };

  const handleRevokeAllRisky = () => {
    setApprovals((prev) =>
      prev.map((a) =>
        !a.revoked && (a.risk === 'critical' || a.risk === 'high')
          ? {
              ...a,
              revoked: true,
              revokeTxHash: makeFakeRevokeTx(a.id),
            }
          : a
      )
    );
  };

  const handleSaveSafeSweep = () => {
    const check = classifyWalletInput(safeSweepInput);
    if (check.kind !== 'valid_address') {
      setSafeSweepMsg({
        kind: 'err',
        text: check.message || 'Enter a valid public 0x address.',
      });
      return;
    }
    if (scannedAddress && check.sanitized.toLowerCase() === scannedAddress.toLowerCase()) {
      setSafeSweepMsg({
        kind: 'err',
        text: 'Must differ from the monitored wallet.',
      });
      return;
    }
    try {
      window.localStorage.setItem(SAFE_SWEEP_STORAGE_KEY, check.sanitized);
    } catch {
      // Ignore storage errors
    }
    setSavedSafeSweep(check.sanitized);
    setSafeSweepMsg({ kind: 'ok', text: 'Saved locally.' });
    window.setTimeout(() => setSafeSweepMsg(null), 3000);
  };

  const handleClearSafeSweep = () => {
    try {
      window.localStorage.removeItem(SAFE_SWEEP_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setSavedSafeSweep('');
    setSafeSweepInput('');
    setSweepPreviewActive(false);
    setSafeSweepMsg(null);
  };

  const chainConfig = BNB_CHAINS[chain];

  return (
    <div className="space-y-4">
      {/* Compact Public Address Scanner */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#10B981]">
              <Radar className="h-3.5 w-3.5" />
              <span>Public 0x Address Only</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="font-display text-base font-bold text-[#F4F5F7] sm:text-lg">
                Revoke &amp; Escape Radar
              </h2>
              <button
                type="button"
                onClick={() => onOpenGuide('radar')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9CA3AF] hover:text-[#F3BA2F] cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>How this works</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-white/[0.08] bg-[#181D25] p-1">
            {(['bsc', 'bsc-testnet', 'opbnb'] as BnbChainId[]).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => handleChainSwitch(id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  chain === id
                    ? 'bg-[#F3BA2F] text-[#0B0E11]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {BNB_CHAINS[id].shortName}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && inputCheck.kind === 'valid_address') {
                void handleScan();
              }
            }}
            spellCheck={false}
            autoComplete="off"
            placeholder="Paste public 0x address..."
            className={`flex-1 rounded-xl border bg-[#181D25] px-3.5 py-2.5 font-mono text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none sm:text-sm ${
              isBlockedSecret
                ? 'border-[#EF4444] focus:border-[#EF4444]'
                : 'border-white/[0.12] focus:border-[#F3BA2F]'
            }`}
          />

          <button
            type="button"
            disabled={inputCheck.kind !== 'valid_address' || isScanning}
            onClick={() => void handleScan()}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#F3BA2F] px-5 py-2.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#F5C54A] disabled:opacity-45 cursor-pointer sm:text-sm"
          >
            <Search className="h-4 w-4" />
            <span>{isScanning ? 'Scanning…' : 'Scan'}</span>
          </button>
        </div>

        {isBlockedSecret && (
          <div
            role="alert"
            className="mt-3 flex flex-col gap-2 rounded-xl border border-[#EF4444]/45 bg-[#EF4444]/12 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="flex items-start gap-2 text-xs text-[#FCA5A5]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
              <span>{inputCheck.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setAddressInput('')}
              className="shrink-0 rounded-lg border border-[#EF4444]/40 bg-[#12161C] px-2.5 py-1 text-xs font-semibold text-[#FCA5A5] cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}

        {!isBlockedSecret && inputCheck.kind === 'invalid_format' && (
          <p className="mt-2 text-xs text-[#FCD34D]">{inputCheck.message}</p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#9CA3AF]">
          <span>Sample:</span>
          <button
            type="button"
            onClick={() => {
              setAddressInput(SAMPLE_PUBLIC_ADDRESS);
              void handleScan(SAMPLE_PUBLIC_ADDRESS);
            }}
            className="rounded-md border border-white/[0.1] bg-[#181D25] px-2 py-0.5 font-mono text-[11px] text-[#F3BA2F] hover:border-[#F3BA2F]/40 cursor-pointer"
          >
            {SAMPLE_PUBLIC_ADDRESS.slice(0, 10)}…{SAMPLE_PUBLIC_ADDRESS.slice(-6)}
          </button>
        </div>
      </section>

      {/* Dashboard Results */}
      {scannedAddress && (
        <>
          <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-3.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Balance
              </div>
              <div className="mt-1 font-mono text-base font-extrabold tabular-nums text-[#F4F5F7] sm:text-lg">
                {balanceResult ? balanceResult.formatted : '—'}
              </div>
              <div className="mt-0.5 text-[10px] text-[#6B7280]">{chainConfig.shortName}</div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-3.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Health
              </div>
              <div
                className={`mt-1 font-mono text-base font-extrabold tabular-nums sm:text-lg ${
                  securityScore >= 80
                    ? 'text-[#34D399]'
                    : securityScore >= 50
                      ? 'text-[#F3BA2F]'
                      : 'text-[#F87171]'
                }`}
              >
                {securityScore}/100
              </div>
              <div className="mt-0.5 text-[10px] text-[#6B7280]">{activeCount} active</div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-3.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Risky
              </div>
              <div
                className={`mt-1 font-mono text-base font-extrabold tabular-nums sm:text-lg ${
                  activeRiskyCount > 0 ? 'text-[#F87171]' : 'text-[#34D399]'
                }`}
              >
                {activeRiskyCount}
              </div>
              <div className="mt-0.5 text-[10px] text-[#6B7280]">Critical / High</div>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-3.5">
              <div className="text-[10px] font-medium uppercase tracking-wider text-[#9CA3AF]">
                Exposure
              </div>
              <div className="mt-1 font-mono text-base font-extrabold tabular-nums text-[#F4F5F7] sm:text-lg">
                ${activeExposureUsd.toLocaleString()}
              </div>
              <div className="mt-0.5 text-[10px] text-[#6B7280]">Simulated</div>
            </div>
          </section>

          <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                  Approvals
                </h3>
                <a
                  href={`${chainConfig.explorerUrl}/address/${scannedAddress}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#F3BA2F] hover:underline"
                >
                  <span>
                    {scannedAddress.slice(0, 6)}…{scannedAddress.slice(-4)}
                  </span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {activeRiskyCount > 0 && (
                <button
                  type="button"
                  onClick={handleRevokeAllRisky}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-3 py-1.5 text-xs font-bold text-[#FCA5A5] transition hover:bg-[#EF4444]/20 cursor-pointer"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  <span>Revoke Risky ({activeRiskyCount})</span>
                </button>
              )}
            </div>

            <div className="space-y-2">
              {approvals.map((item) => {
                const risk = RISK_STYLES[item.risk];
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col gap-2.5 rounded-xl border p-3 sm:flex-row sm:items-center sm:justify-between ${
                      item.revoked
                        ? 'border-[#10B981]/25 bg-[#10B981]/[0.05]'
                        : 'border-white/[0.08] bg-[#181D25]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-display text-sm font-bold text-[#F4F5F7]">
                          {item.tokenSymbol}
                        </span>
                        <span className="text-xs text-[#9CA3AF]">{item.spenderName}</span>
                        <span
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase ${
                            item.revoked
                              ? 'border-[#10B981]/35 bg-[#10B981]/15 text-[#34D399]'
                              : `${risk.border} ${risk.bg} ${risk.text}`
                          }`}
                        >
                          {item.revoked ? 'Revoked' : risk.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 font-mono text-[11px] text-[#9CA3AF]">
                        <span>{item.spenderAddress}</span>
                        <span>{item.revoked ? '0' : item.allowance}</span>
                        <span>{item.lastUpdated}</span>
                      </div>
                      {item.revoked && item.revokeTxHash && (
                        <div className="truncate font-mono text-[10px] text-[#34D399]/80">
                          sim tx: {item.revokeTxHash}
                        </div>
                      )}
                    </div>

                    <div className="shrink-0">
                      {item.revoked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#34D399]">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Revoked</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleRevokeOne(item.id)}
                          className={`inline-flex w-full items-center justify-center rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer sm:w-auto ${
                            item.risk === 'critical' || item.risk === 'high'
                              ? 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#FCA5A5] hover:bg-[#EF4444]/20'
                              : 'border-white/[0.12] bg-[#12161C] text-[#D1D5DB] hover:border-[#F3BA2F]/40'
                          }`}
                        >
                          {item.risk === 'critical' || item.risk === 'high'
                            ? 'Revoke Risky Approval'
                            : 'Revoke'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}

      {/* Compact Emergency Safe-Sweep Address */}
      <section className="rounded-2xl border border-[#F3BA2F]/25 bg-[#12161C] p-4 sm:p-5">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-4 w-4 text-[#F3BA2F]" />
            <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
              Emergency Safe-Sweep Address
            </h3>
          </div>
          {savedSafeSweep && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#34D399]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Saved</span>
            </span>
          )}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={safeSweepInput}
            onChange={(e) => setSafeSweepInput(e.target.value)}
            spellCheck={false}
            placeholder="0x... cold Safe Wallet address"
            className="flex-1 rounded-xl border border-white/[0.12] bg-[#181D25] px-3.5 py-2.5 font-mono text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:border-[#F3BA2F] focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSaveSafeSweep}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-4 py-2.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#34D399] cursor-pointer sm:flex-initial"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save</span>
            </button>
            {savedSafeSweep && (
              <button
                type="button"
                onClick={handleClearSafeSweep}
                className="inline-flex items-center justify-center rounded-xl border border-white/[0.1] bg-[#181D25] px-3 py-2.5 text-xs text-[#9CA3AF] hover:border-[#EF4444]/40 hover:text-[#FCA5A5] cursor-pointer"
                aria-label="Clear saved safe-sweep address"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {safeSweepMsg && (
          <p
            className={`mt-2 text-xs ${
              safeSweepMsg.kind === 'ok' ? 'text-[#34D399]' : 'text-[#FCA5A5]'
            }`}
          >
            {safeSweepMsg.text}
          </p>
        )}

        {savedSafeSweep && (
          <div className="mt-3 flex flex-col gap-2 rounded-xl border border-white/[0.07] bg-[#181D25] p-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="truncate font-mono text-xs font-semibold text-[#F4F5F7]">
              {savedSafeSweep}
            </span>
            <button
              type="button"
              onClick={() => setSweepPreviewActive((prev) => !prev)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[#F3BA2F]/40 bg-[#F3BA2F]/12 px-3 py-1.5 text-xs font-semibold text-[#F3BA2F] hover:bg-[#F3BA2F]/20 cursor-pointer"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{sweepPreviewActive ? 'Hide Plan' : 'Dry-Run Plan'}</span>
            </button>
          </div>
        )}

        {sweepPreviewActive && savedSafeSweep && (
          <ol className="mt-2.5 list-decimal space-y-1 rounded-xl border border-[#F3BA2F]/30 bg-[#F3BA2F]/[0.06] py-2.5 pl-7 pr-3 text-xs text-[#D1D5DB]">
            <li>Revoke {activeRiskyCount} risky approval(s).</li>
            <li>
              Transfer tokens to{' '}
              <span className="font-mono text-[#F4F5F7]">
                {savedSafeSweep.slice(0, 8)}…{savedSafeSweep.slice(-4)}
              </span>
              .
            </li>
            <li>Sweep remaining {chainConfig.symbol}.</li>
          </ol>
        )}
      </section>
    </div>
  );
}
