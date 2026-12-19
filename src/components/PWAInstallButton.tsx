import { useState } from 'react';
import { Download, CheckCircle2, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export function PWAInstallButton({ compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (!isInstallable && !isIOS) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await promptInstall();
    } else if (isIOS) {
      setShowIosGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-white/[0.12] bg-[#181D25] text-[#F4F5F7] transition hover:border-[#F3BA2F]/40 hover:bg-[#1E242E] cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs font-medium' : 'px-3 py-1.5 text-xs font-semibold'
        }`}
        title="Install WB Wallet Recovery Pro as an offline-ready app"
      >
        <Download className="h-3.5 w-3.5 text-[#F3BA2F]" />
        <span>Install App</span>
      </button>

      {showIosGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Install on iOS"
          onClick={() => setShowIosGuide(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#12161C] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#F4F5F7]">
                Install on iPhone / iPad
              </h3>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="rounded-lg p-1 text-[#9CA3AF] hover:bg-white/[0.06] hover:text-white cursor-pointer"
                aria-label="Close install instructions"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs leading-relaxed text-[#9CA3AF]">
              Save WB Wallet Recovery Pro to your Home Screen so it opens offline in Airplane Mode.
            </p>
            <ol className="space-y-2.5 text-xs text-[#D1D5DB]">
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F3BA2F]/15 font-mono text-[11px] font-bold text-[#F3BA2F]">
                  1
                </span>
                <span>Tap the Safari Share button at the bottom of your screen.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#F3BA2F]/15 font-mono text-[11px] font-bold text-[#F3BA2F]">
                  2
                </span>
                <span>Scroll and tap Add to Home Screen.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                <span>Turn on Airplane Mode before launching for air-gapped recovery.</span>
              </li>
            </ol>
          </div>
        </div>
      )}
    </>
  );
}
