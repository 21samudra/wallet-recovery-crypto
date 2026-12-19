import { useMemo, useState } from 'react';
import {
  Users,
  Clock,
  ShieldCheck,
  Fingerprint,
  Wallet,
  CheckCircle2,
  XCircle,
  FastForward,
  Play,
  RotateCcw,
  Sparkles,
  Lock,
  HelpCircle,
} from 'lucide-react';
import { isValidEvmAddress } from '../utils/balanceChecker';
import type { GuideTopic } from './AppDetailsDrawer';

interface SmartGuardianVaultTabProps {
  onOpenGuide: (topic: GuideTopic) => void;
}

type GuardianKind = 'address' | 'passkey';
type VaultNetwork = 'bsc' | 'opbnb' | 'bsc-testnet';

interface GuardianSlot {
  id: number;
  label: string;
  kind: GuardianKind;
  value: string;
}

type RecoveryPhase = 'configuring' | 'active' | 'vetoed' | 'executed';

const INITIAL_GUARDIANS: GuardianSlot[] = [
  {
    id: 1,
    label: 'Guardian 1 (Primary)',
    kind: 'address',
    value: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
  },
  {
    id: 2,
    label: 'Guardian 2 (Passkey)',
    kind: 'passkey',
    value: 'iPhone-15-Pro-Secure-Enclave',
  },
  {
    id: 3,
    label: 'Guardian 3 (Cold Vault)',
    kind: 'address',
    value: '0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC',
  },
];

const NETWORK_OPTIONS: { id: VaultNetwork; label: string; chainId: number; standard: string }[] = [
  { id: 'bsc', label: 'BSC Mainnet', chainId: 56, standard: 'EIP-7702 / ERC-4337' },
  { id: 'opbnb', label: 'opBNB', chainId: 204, standard: 'ERC-4337 AA' },
  { id: 'bsc-testnet', label: 'BSC Testnet', chainId: 97, standard: 'Paymaster Sim' },
];

function makePseudoHash(seed: string): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    const ch = seed.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `0x${part(h1)}${part(h2)}${part(h1 ^ h2)}${part(h1 + h2)}${part(h2 - h1)}${part(h1 * 3)}${part(h2 * 7)}${part(h1 ^ 0xabcdef)}`;
}

export function SmartGuardianVaultTab({ onOpenGuide }: SmartGuardianVaultTabProps) {
  const [network, setNetwork] = useState<VaultNetwork>('bsc-testnet');
  const [smartAccount, setSmartAccount] = useState('0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266');
  const [newOwner, setNewOwner] = useState('0x90F79bf6EB2c4f870365E785982E1f101E93b906');
  const [guardians, setGuardians] = useState<GuardianSlot[]>(INITIAL_GUARDIANS);
  const [timelockHours, setTimelockHours] = useState(48);

  const [phase, setPhase] = useState<RecoveryPhase>('configuring');
  const [approvals, setApprovals] = useState<Record<number, boolean>>({ 1: false, 2: false, 3: false });
  const [hoursRemaining, setHoursRemaining] = useState(48);
  const [userOpHash, setUserOpHash] = useState('');
  const [execTxHash, setExecTxHash] = useState('');
  const [simError, setSimError] = useState<string | null>(null);

  const guardianValidation = useMemo(() => {
    return guardians.map((g) => {
      const trimmed = g.value.trim();
      if (!trimmed) return { valid: false, reason: 'Required' };
      if (g.kind === 'address' && !isValidEvmAddress(trimmed)) {
        return { valid: false, reason: 'Invalid 0x address' };
      }
      if (g.kind === 'passkey' && trimmed.length < 3) {
        return { valid: false, reason: 'Min 3 characters' };
      }
      return { valid: true, reason: '' };
    });
  }, [guardians]);

  const allGuardiansValid = guardianValidation.every((v) => v.valid);
  const approvalCount = Object.values(approvals).filter(Boolean).length;
  const canExecute = phase === 'active' && approvalCount >= 2 && hoursRemaining <= 0;

  const updateGuardian = (id: number, patch: Partial<GuardianSlot>) => {
    setGuardians((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleInitiateRecovery = () => {
    setSimError(null);
    if (!isValidEvmAddress(smartAccount)) {
      setSimError('Enter a valid Smart Account 0x address.');
      return;
    }
    if (!isValidEvmAddress(newOwner)) {
      setSimError('Enter a valid new owner 0x address.');
      return;
    }
    if (smartAccount.toLowerCase() === newOwner.toLowerCase()) {
      setSimError('New owner must differ from the Smart Account.');
      return;
    }
    if (!allGuardiansValid) {
      setSimError('Fix invalid guardian entries first.');
      return;
    }

    const opHash = makePseudoHash(`${smartAccount}-${newOwner}-${timelockHours}-${Date.now()}`);
    setUserOpHash(opHash);
    setExecTxHash('');
    setApprovals({ 1: false, 2: false, 3: false });
    setHoursRemaining(timelockHours);
    setPhase('active');
  };

  const toggleGuardianApproval = (id: number) => {
    if (phase !== 'active') return;
    setApprovals((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleFastForward = (delta: number) => {
    if (phase !== 'active') return;
    setHoursRemaining((prev) => Math.max(0, prev - delta));
  };

  const handleExecute = () => {
    if (!canExecute) return;
    setExecTxHash(makePseudoHash(`exec-${userOpHash}-${approvalCount}`));
    setPhase('executed');
  };

  const handleVeto = () => {
    if (phase !== 'active') return;
    setPhase('vetoed');
  };

  const handleReset = () => {
    setPhase('configuring');
    setApprovals({ 1: false, 2: false, 3: false });
    setHoursRemaining(timelockHours);
    setUserOpHash('');
    setExecTxHash('');
    setSimError(null);
  };

  const activeNetwork = NETWORK_OPTIONS.find((n) => n.id === network) || NETWORK_OPTIONS[2];

  return (
    <div className="space-y-4">
      {/* Compact Header Bar */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#12161C] p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#F3BA2F]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>EIP-7702 / ERC-4337</span>
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="font-display text-base font-bold text-[#F4F5F7] sm:text-lg">
                Smart Guardian Vault
              </h2>
              <button
                type="button"
                onClick={() => onOpenGuide('vault')}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#9CA3AF] hover:text-[#F3BA2F] cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>How this works</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-white/[0.08] bg-[#181D25] p-1">
            {NETWORK_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setNetwork(opt.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                  network === opt.id
                    ? 'bg-[#F3BA2F] text-[#0B0E11]'
                    : 'text-[#9CA3AF] hover:text-[#F4F5F7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: 2-of-3 Guardian Configuration & Timelock Slider */}
        <section className="space-y-4 rounded-2xl border border-white/[0.08] bg-[#12161C] p-4 sm:p-5 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#F3BA2F]" />
              <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                2-of-3 Guardians
              </h3>
            </div>
            <span className="font-mono text-[11px] font-semibold text-[#34D399]">
              Quorum 2/3
            </span>
          </div>

          <div className="space-y-2.5">
            {guardians.map((guardian, idx) => {
              const status = guardianValidation[idx];
              const isLocked = phase === 'active';
              return (
                <div
                  key={guardian.id}
                  className="rounded-xl border border-white/[0.08] bg-[#181D25] p-3"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F4F5F7]">{guardian.label}</span>
                    <div className="flex rounded-lg border border-white/[0.08] bg-[#12161C] p-0.5">
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => updateGuardian(guardian.id, { kind: 'address' })}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                          guardian.kind === 'address'
                            ? 'bg-[#F3BA2F]/15 text-[#F3BA2F]'
                            : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        <Wallet className="h-3 w-3" />
                        <span>0x</span>
                      </button>
                      <button
                        type="button"
                        disabled={isLocked}
                        onClick={() => updateGuardian(guardian.id, { kind: 'passkey' })}
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                          guardian.kind === 'passkey'
                            ? 'bg-[#10B981]/15 text-[#34D399]'
                            : 'text-[#9CA3AF] hover:text-white'
                        }`}
                      >
                        <Fingerprint className="h-3 w-3" />
                        <span>Passkey</span>
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    disabled={isLocked}
                    value={guardian.value}
                    onChange={(e) => updateGuardian(guardian.id, { value: e.target.value })}
                    placeholder={
                      guardian.kind === 'address'
                        ? '0x... guardian wallet'
                        : 'e.g., Hardware-Passkey'
                    }
                    className={`w-full rounded-lg border bg-[#12161C] px-3 py-2 font-mono text-xs text-[#F4F5F7] placeholder:text-[#6B7280] focus:outline-none disabled:opacity-60 ${
                      status.valid
                        ? 'border-white/[0.1] focus:border-[#F3BA2F]'
                        : 'border-[#EF4444]/50 focus:border-[#EF4444]'
                    }`}
                  />
                  {!status.valid && (
                    <p className="mt-1 text-[11px] text-[#FCA5A5]">{status.reason}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* 48-Hour Timelock Slider */}
          <div className="rounded-xl border border-white/[0.08] bg-[#181D25] p-3.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#10B981]" />
                <label
                  htmlFor="timelock-slider"
                  className="text-xs font-semibold text-[#F4F5F7]"
                >
                  Recovery Timelock
                </label>
              </div>
              <span className="font-mono text-sm font-bold tabular-nums text-[#F3BA2F]">
                {timelockHours}h{timelockHours === 48 ? ' (Default)' : ''}
              </span>
            </div>

            <input
              id="timelock-slider"
              type="range"
              min={12}
              max={168}
              step={12}
              disabled={phase === 'active'}
              value={timelockHours}
              onChange={(e) => {
                const next = Number(e.target.value);
                setTimelockHours(next);
                setHoursRemaining(next);
              }}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#0B0E11] accent-[#F3BA2F] disabled:opacity-50"
            />
            <div className="mt-1 flex justify-between font-mono text-[10px] text-[#6B7280]">
              <span>12h</span>
              <span>48h</span>
              <span>96h</span>
              <span>168h</span>
            </div>
          </div>
        </section>

        {/* Right: BSC Testnet Gasless Recovery Simulator */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#10B981]/25 bg-[#12161C] p-4 sm:p-5 lg:col-span-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#10B981]" />
                <h3 className="font-display text-sm font-bold text-[#F4F5F7] sm:text-base">
                  BSC Testnet Simulator
                </h3>
              </div>
              <span className="font-mono text-[10px] font-semibold text-[#9CA3AF]">
                ID {activeNetwork.chainId}
              </span>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#9CA3AF]">
                  Smart Account (0x)
                </label>
                <input
                  type="text"
                  disabled={phase === 'active'}
                  value={smartAccount}
                  onChange={(e) => setSmartAccount(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#181D25] px-3 py-2 font-mono text-xs text-[#F4F5F7] focus:border-[#10B981] focus:outline-none disabled:opacity-60"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#9CA3AF]">
                  New Owner (0x)
                </label>
                <input
                  type="text"
                  disabled={phase === 'active'}
                  value={newOwner}
                  onChange={(e) => setNewOwner(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#181D25] px-3 py-2 font-mono text-xs text-[#F4F5F7] focus:border-[#10B981] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 rounded-xl border border-white/[0.06] bg-[#181D25] p-3 text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#6B7280]">
                  Paymaster Gas
                </span>
                <span className="font-mono font-bold tabular-nums text-[#34D399]">
                  0.0000 tBNB
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#6B7280]">
                  Standard
                </span>
                <span className="font-mono font-semibold text-[#F4F5F7]">
                  {activeNetwork.standard}
                </span>
              </div>
            </div>

            {simError && (
              <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-2.5 text-xs text-[#FCA5A5]">
                {simError}
              </div>
            )}

            {phase === 'configuring' && (
              <button
                type="button"
                onClick={handleInitiateRecovery}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F3BA2F] px-4 py-3 text-xs font-bold text-[#0B0E11] transition hover:bg-[#F5C54A] cursor-pointer sm:text-sm"
              >
                <Play className="h-4 w-4" />
                <span>Simulate Gasless Recovery</span>
              </button>
            )}

            {phase === 'active' && (
              <div className="space-y-3 rounded-xl border border-[#F3BA2F]/30 bg-[#181D25] p-3.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F3BA2F]">Simulated UserOp</span>
                  <span className="font-mono text-[11px] tabular-nums text-[#D1D5DB]">
                    {hoursRemaining}h left
                  </span>
                </div>
                <div className="truncate font-mono text-[10px] text-[#6B7280]">
                  {userOpHash}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] text-[#9CA3AF]">
                    <span>Approvals</span>
                    <span className="font-mono font-bold tabular-nums text-[#F4F5F7]">
                      {approvalCount}/3 (need 2)
                    </span>
                  </div>
                  {guardians.map((g) => {
                    const approved = Boolean(approvals[g.id]);
                    return (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => toggleGuardianApproval(g.id)}
                        className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-xs font-medium transition cursor-pointer ${
                          approved
                            ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#34D399]'
                            : 'border-white/[0.08] bg-[#12161C] text-[#D1D5DB] hover:border-[#F3BA2F]/40'
                        }`}
                      >
                        <span className="truncate pr-2">{g.label}</span>
                        <span className="shrink-0 font-semibold">
                          {approved ? 'Approved' : 'Approve'}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={hoursRemaining <= 0}
                    onClick={() => handleFastForward(24)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-[#12161C] px-2.5 py-2 text-xs font-semibold text-[#D1D5DB] hover:border-[#F3BA2F]/40 disabled:opacity-40 cursor-pointer"
                  >
                    <FastForward className="h-3.5 w-3.5 text-[#F3BA2F]" />
                    <span>+24h</span>
                  </button>
                  <button
                    type="button"
                    disabled={hoursRemaining <= 0}
                    onClick={() => handleFastForward(hoursRemaining)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-[#12161C] px-2.5 py-2 text-xs font-semibold text-[#D1D5DB] hover:border-[#10B981]/40 disabled:opacity-40 cursor-pointer"
                  >
                    <Clock className="h-3.5 w-3.5 text-[#10B981]" />
                    <span>End Timer</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!canExecute}
                    onClick={handleExecute}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#10B981] px-3 py-2.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#34D399] disabled:opacity-40 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Execute</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleVeto}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#EF4444]/15 cursor-pointer"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Veto</span>
                  </button>
                </div>
              </div>
            )}

            {phase === 'vetoed' && (
              <div className="space-y-2.5 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#FCA5A5]">
                  <Lock className="h-4 w-4" />
                  <span>Recovery Vetoed</span>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#12161C] px-3 py-2 text-xs font-semibold text-[#F4F5F7] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            )}

            {phase === 'executed' && (
              <div className="space-y-2.5 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 p-3.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#34D399]">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Recovery Simulated ({approvalCount}/3)</span>
                </div>
                <div className="truncate font-mono text-[10px] text-[#34D399]/80">
                  {execTxHash}
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#10B981]/40 bg-[#12161C] px-3 py-2 text-xs font-semibold text-[#34D399] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Run Again</span>
                </button>
              </div>
            )}
          </div>

          <p className="mt-3 text-[11px] text-[#6B7280]">
            BSC Testnet simulation only — no on-chain tx sent.
          </p>
        </section>
      </div>
    </div>
  );
}
