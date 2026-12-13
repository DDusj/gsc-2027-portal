import React, { useEffect, useState } from 'react';
import { CheckCircle2, Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    nav.standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export const PwaInstallButton: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState<boolean>(() => isRunningStandalone());
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
      setGuideOpen(false);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  const handleClick = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } else {
      setGuideOpen(true);
    }
  };

  const ios = isIosDevice();

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="Install GSC 2027 App on your phone or computer"
        className="px-2.5 py-1.5 rounded-xl bg-gold-50 hover:bg-gold-100 text-navy-950 border border-gold-300 text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors shrink-0"
      >
        <Download className="w-3.5 h-3.5 text-gold-700 shrink-0" />
        <span className="hidden lg:inline">Install App</span>
        <span className="lg:hidden">App</span>
      </button>

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-navy-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setGuideOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden text-navy-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-navy-950 text-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                  <img
                    src="/icons/icon-192.png"
                    alt="GSC 2027 App Icon"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold leading-tight">Install GSC 2027 App</h3>
                  <p className="text-[11px] text-navy-200">
                    Add to your Home Screen for 1-tap access
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700">
              {ios ? (
                <div className="space-y-3">
                  <p className="font-bold text-navy-950 text-sm">
                    On iPhone / iPad (Safari):
                  </p>
                  <ol className="space-y-2.5">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        1
                      </span>
                      <span className="leading-relaxed">
                        Tap the <strong className="text-navy-950 inline-flex items-center gap-0.5"><Share className="w-3.5 h-3.5 inline text-sky-600" /> Share</strong> button at the bottom of Safari.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        2
                      </span>
                      <span className="leading-relaxed">
                        Scroll down and tap <strong className="text-navy-950 inline-flex items-center gap-0.5"><PlusSquare className="w-3.5 h-3.5 inline text-navy-800" /> Add to Home Screen</strong>.
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-gold-500 text-navy-950 text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        3
                      </span>
                      <span className="leading-relaxed">
                        Tap <strong className="text-navy-950">Add</strong> in the top-right corner — the <strong className="text-navy-950">GSC 2027</strong> icon will appear on your Home Screen!
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                    <p className="font-extrabold text-navy-950 flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-gold-600" />
                      On iPhone / iPad (Safari)
                    </p>
                    <p className="leading-relaxed">
                      Tap <strong>Share ↑</strong> → <strong>Add to Home Screen</strong> → <strong>Add</strong>.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                    <p className="font-extrabold text-navy-950 flex items-center gap-1.5">
                      <Download className="w-4 h-4 text-emerald-600" />
                      On Android / Chrome / Edge Desktop
                    </p>
                    <p className="leading-relaxed">
                      Click the <strong>Install App</strong> icon in the address bar (or menu <strong>⋮ → Install GSC 2027</strong>).
                    </p>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center gap-2 text-[11.5px] text-emerald-900 font-semibold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                Opens full-screen like a native app with instant access to schedule, audiobook, and uploads.
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
