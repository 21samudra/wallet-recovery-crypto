import { useState } from 'react';
import {
  ShieldCheck,
  Users,
  Radar,
  Smartphone,
  BookOpen,
  ExternalLink,
} from 'lucide-react';
import { AirGappedRescueTab } from './components/AirGappedRescueTab';
import { SmartGuardianVaultTab } from './components/SmartGuardianVaultTab';
import { RevokeEscapeRadarTab } from './components/RevokeEscapeRadarTab';
import {
  AppDetailsDrawer,
  type DrawerSection,
  type GuideTopic,
} from './components/AppDetailsDrawer';
import { AndroidTestingModal } from './components/AndroidTestingModal';
import { PWAInstallButton } from './components/PWAInstallButton';

type ActiveTab = 'rescue' | 'vault' | 'radar';

const CREATOR_LINK = 'https://linktr.ee/samudramatak';

const TABS: {
  id: ActiveTab;
  label: string;
  shortLabel: string;
  icon: typeof ShieldCheck;
}[] = [
  {
    id: 'rescue',
    label: 'Air-Gapped BIP39 Rescue',
    shortLabel: 'BIP39 Rescue',
    icon: ShieldCheck,
  },
  {
    id: 'vault',
    label: 'Smart Guardian Vault',
    shortLabel: 'Guardian Vault',
    icon: Users,
  },
  {
    id: 'radar',
    label: 'Revoke & Escape Radar',
    shortLabel: 'Revoke Radar',
    icon: Radar,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('rescue');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerSection, setDrawerSection] = useState<DrawerSection>('guide');
  const [guideTopic, setGuideTopic] = useState<GuideTopic>('rescue');
  const [androidModalOpen, setAndroidModalOpen] = useState(false);

  const openGuide = (topic: GuideTopic = activeTab) => {
    setGuideTopic(topic);
    setDrawerSection('guide');
    setDrawerOpen(true);
  };

  const openDrawerSection = (section: DrawerSection) => {
    setDrawerSection(section);
    setDrawerOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#0B0E11] text-[#F4F5F7] flex flex-col">
      {/* Compact Single-Row Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0B0E11]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}icon.jpeg`}
              alt="WB Wallet Recovery Pro logo"
              className="h-9 w-9 shrink-0 rounded-xl border border-[#F3BA2F]/30 object-cover"
            />
            <div className="min-w-0">
              <h1 className="truncate font-display text-sm font-extrabold tracking-tight text-[#F4F5F7] sm:text-base">
                WB Wallet Recovery Pro
              </h1>
              <p className="truncate text-[11px] font-medium text-[#9CA3AF]">
                100% Free &amp; Open-Source Security Utility · v1.0
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => openGuide(activeTab)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/[0.12] bg-[#181D25] px-2.5 py-1.5 text-xs font-medium text-[#D1D5DB] transition hover:border-[#F3BA2F]/40 hover:text-white cursor-pointer sm:px-3"
            >
              <BookOpen className="h-3.5 w-3.5 text-[#F3BA2F]" />
              <span>Guide</span>
            </button>
            <button
              type="button"
              onClick={() => setAndroidModalOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg bg-[#10B981] px-2.5 py-1.5 text-xs font-bold text-[#0B0E11] transition hover:bg-[#34D399] cursor-pointer sm:px-3"
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Android App</span>
              <span className="sm:hidden">App</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Shell */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6 sm:py-5">
        <nav
          aria-label="Security Suite Modules"
          className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl border border-white/[0.08] bg-[#12161C] p-1.5"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center justify-center gap-2 rounded-xl px-2 py-2.5 text-xs font-bold transition cursor-pointer sm:px-4 sm:text-sm ${
                  active
                    ? 'bg-[#F3BA2F] text-[#0B0E11] shadow-sm'
                    : 'text-[#9CA3AF] hover:bg-white/[0.04] hover:text-[#F4F5F7]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline truncate">{tab.label}</span>
                <span className="md:hidden truncate">{tab.shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {activeTab === 'rescue' && (
          <AirGappedRescueTab
            onOpenAndroidModal={() => setAndroidModalOpen(true)}
            onOpenGuide={openGuide}
          />
        )}

        {activeTab === 'vault' && <SmartGuardianVaultTab onOpenGuide={openGuide} />}

        {activeTab === 'radar' && <RevokeEscapeRadarTab onOpenGuide={openGuide} />}
      </main>

      {/* Minimal Privacy-First Footer with Safe Creator Linktree */}
      <footer className="border-t border-white/[0.06] bg-[#0B0E11]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2.5 px-4 py-4 text-center text-[11px] text-[#6B7280] sm:flex-row sm:px-6 sm:text-left">
          <div className="space-y-0.5">
            <a
              href={CREATOR_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#F3BA2F] hover:underline"
            >
              <span>Official Creator &amp; Updates (@samudramatak)</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <p className="text-[11px] text-[#9CA3AF]">
              For app feedback &amp; community updates only — we never ask for or recover seed
              phrases manually.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-4">
            <button
              type="button"
              onClick={() => openDrawerSection('opensource')}
              className="hover:text-[#34D399] cursor-pointer"
            >
              Open-Source (v1.0)
            </button>
            <button
              type="button"
              onClick={() => openGuide(activeTab)}
              className="hover:text-[#F3BA2F] cursor-pointer"
            >
              Guide
            </button>
          </div>
        </div>
      </footer>

      <AppDetailsDrawer
        open={drawerOpen}
        activeSection={drawerSection}
        activeGuideTopic={guideTopic}
        onChangeSection={setDrawerSection}
        onClose={() => setDrawerOpen(false)}
        onOpenAndroidModal={() => setAndroidModalOpen(true)}
      />

      <AndroidTestingModal
        open={androidModalOpen}
        onClose={() => setAndroidModalOpen(false)}
      />
    </div>
  );
}
