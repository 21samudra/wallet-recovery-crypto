import { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Users,
  Radar,
  Smartphone,
  Download,
  Code2,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
} from 'lucide-react';
import { downloadOfflineBip39Html } from '../utils/offlineHtmlExporter';

export type DrawerSection = 'guide' | 'opensource';
export type GuideTopic = 'rescue' | 'vault' | 'radar';

interface AppDetailsDrawerProps {
  open: boolean;
  activeSection: DrawerSection;
  activeGuideTopic: GuideTopic;
  onChangeSection: (section: DrawerSection) => void;
  onClose: () => void;
  onOpenAndroidModal: () => void;
}

const CREATOR_LINK = 'https://linktr.ee/samudramatak';

const GUIDE_SECTIONS: {
  id: GuideTopic;
  title: string;
  shortTag: string;
  accent: string;
  icon: typeof ShieldCheck;
  summary: string;
  bullets: string[];
}[] = [
  {
    id: 'rescue',
    title: 'Air-Gapped BIP39 Rescue',
    shortTag: 'Tab 1',
    accent: 'text-[#34D399]',
    icon: ShieldCheck,
    summary:
      'If you lose 1 word (Pos 1–24) or scramble your 12/24 words, the app tests all 2,048 BIP39 words locally on your phone (with Airplane Mode on) to find valid matches without ever touching the internet.',
    bullets: [
      'Pos 1–24 matches the exact slot number of your missing word.',
      'Web browsers detect active internet (Wi-Fi/data), not the Airplane Mode switch — turn off Wi-Fi too before entering real words.',
      'Use the built-in Dummy Test while online, or download the offline HTML / Android app for real recovery.',
    ],
  },
  {
    id: 'vault',
    title: 'Smart Guardian Vault',
    shortTag: 'Tab 2',
    accent: 'text-[#F3BA2F]',
    icon: Users,
    summary:
      'Instead of relying only on paper seed words, you pick 3 trusted backups ("Guardians" like a second device or trusted contact) where any 2-of-3 can approve moving your wallet to a new phone, protected by a 48-hour cancel window if a hacker tries anything.',
    bullets: [
      'Choose a wallet address or passkey label for each of your 3 Guardians.',
      'Any 2-of-3 Guardians must approve before ownership can move.',
      'The 48-hour timelock lets you veto suspicious recovery requests.',
    ],
  },
  {
    id: 'radar',
    title: 'Revoke & Escape Radar',
    shortTag: 'Tab 3',
    accent: 'text-[#34D399]',
    icon: Radar,
    summary:
      'Pasting only your public 0x address checks which websites have spending permission on your tokens so you can cancel risky approvals, and lets you pre-save a Safe Wallet address for emergency transfers.',
    bullets: [
      'Accepts public 0x addresses only — seed phrases and private keys are blocked.',
      'Spot unlimited or risky token permissions and simulate revoking them.',
      'Save a separate Safe Wallet address locally for fast emergency transfers.',
    ],
  },
];

export function AppDetailsDrawer({
  open,
  activeSection,
  activeGuideTopic,
  onChangeSection,
  onClose,
  onOpenAndroidModal,
}: AppDetailsDrawerProps) {
  const [expanded, setExpanded] = useState<GuideTopic | null>(activeGuideTopic);

  useEffect(() => {
    if (open) {
      setExpanded(activeGuideTopic);
    }
  }, [open, activeGuideTopic]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const toggleTopic = (topic: GuideTopic) => {
    setExpanded((prev) => (prev === topic ? null : topic));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Guide and open-source details"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/[0.1] bg-[#0F1318] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="flex items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}icon.jpeg`}
              alt="WB Wallet Recovery Pro"
              className="h-9 w-9 rounded-lg border border-white/[0.12] object-cover"
            />
            <div>
              <h2 className="font-display text-sm font-bold text-[#F4F5F7]">
                WB Wallet Recovery Pro
              </h2>
              <p className="text-[11px] text-[#34D399]">
                Plain-English Guide · v1.0 Free
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide drawer"
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Tabs */}
        <div className="grid grid-cols-2 gap-1.5 border-b border-white/[0.08] px-5 py-2.5">
          {(
            [
              { id: 'guide', label: 'How It Works' },
              { id: 'opensource', label: 'Open Source' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSection(tab.id)}
              className={`rounded-lg py-1.5 text-xs font-semibold transition cursor-pointer ${
                activeSection === tab.id
                  ? 'bg-[#F3BA2F] text-[#0B0E11]'
                  : 'text-[#9CA3AF] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {activeSection === 'guide' && (
            <>
              <div className="space-y-2.5">
                {GUIDE_SECTIONS.map((section) => {
                  const Icon = section.icon;
                  const isOpen = expanded === section.id;
                  return (
                    <div
                      key={section.id}
                      className={`overflow-hidden rounded-xl border transition-colors ${
                        isOpen
                          ? 'border-[#F3BA2F]/35 bg-[#141920]'
                          : 'border-white/[0.08] bg-[#141920]/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleTopic(section.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className={`h-4 w-4 shrink-0 ${section.accent}`} />
                          <div className="min-w-0">
                            <span className="block truncate font-display text-xs font-bold text-[#F4F5F7] sm:text-sm">
                              {section.title}
                            </span>
                            <span className="text-[10px] font-medium uppercase tracking-wider text-[#6B7280]">
                              {section.shortTag}
                            </span>
                          </div>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-[#9CA3AF] transition-transform ${
                            isOpen ? 'rotate-180 text-[#F3BA2F]' : ''
                          }`}
                        />
                      </button>

                      {isOpen && (
                        <div className="border-t border-white/[0.06] px-4 pb-4 pt-3 space-y-2.5">
                          <p className="text-xs leading-relaxed text-[#E5E7EB]">
                            {section.summary}
                          </p>
                          <ul className="space-y-1.5 text-xs text-[#9CA3AF]">
                            {section.bullets.map((line) => (
                              <li key={line} className="flex items-start gap-2">
                                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#F3BA2F]" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2 pt-2">
                <button
                  type="button"
                  onClick={downloadOfflineBip39Html}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F3BA2F] px-4 py-2.5 text-xs font-bold text-[#0B0E11] hover:bg-[#F5C54A] cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Offline HTML File</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAndroidModal();
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-2.5 text-xs font-semibold text-[#34D399] hover:bg-[#10B981]/15 cursor-pointer"
                >
                  <Smartphone className="h-4 w-4" />
                  <span>Request Air-Gapped Android App</span>
                </button>
              </div>
            </>
          )}

          {activeSection === 'opensource' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#10B981]/35 bg-[#141920] p-5">
                <div className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#34D399]">
                  <Code2 className="h-3.5 w-3.5" />
                  <span>Version 1.0</span>
                </div>
                <h3 className="mt-3 font-display text-base font-extrabold text-[#F4F5F7]">
                  100% Free &amp; Open-Source Security Utility
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9CA3AF]">
                  Zero paywalls, zero subscriptions, and zero server-side key handling.
                </p>

                <ul className="mt-4 space-y-2 text-xs text-[#D1D5DB]">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Pos 1–24 missing-word finder (all slots free)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Fix Order scrambled phrase unscrambler (free)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Offline HTML export with pure-JS SHA-256</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Smart Guardian Vault BSC Testnet simulator</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>Revoke &amp; Escape Radar public 0x scanner</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>

        {/* Safe Creator & Community Link Footer */}
        <div className="border-t border-white/[0.08] bg-[#0B0E11] px-5 py-4 space-y-1.5">
          <a
            href={CREATOR_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F3BA2F] hover:underline"
          >
            <span>Official Creator &amp; Updates (@samudramatak)</span>
            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
          </a>
          <p className="text-[11px] leading-snug text-[#9CA3AF]">
            For app feedback &amp; community updates only — we never ask for or recover seed
            phrases manually.
          </p>
        </div>
      </aside>
    </div>
  );
}
