import { useState, useEffect, useCallback, type FormEvent } from 'react';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  orderBy,
  limit,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import {
  Smartphone,
  X,
  CheckCircle2,
  Mail,
  ArrowUpRight,
  Copy,
  Check,
  RefreshCw,
  LogOut,
  Users,
  Link2,
} from 'lucide-react';
import { db, OperationType, handleFirestoreError } from '../firebase';
import { useFirebaseAuth } from './FirebaseProvider';
import { copyToClipboard } from '../utils/clipboard';

interface TesterDoc {
  uid: string;
  email: string;
  displayName: string;
  device: string;
  status: 'pending' | 'invited';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

interface TestingConfigDoc {
  playStoreUrl: string;
  testingNote: string;
  updatedBy: string;
  updatedAt?: Timestamp;
}

interface AndroidTestingModalProps {
  open: boolean;
  onClose: () => void;
}

const PLAY_STORE_URL_REGEX = /^(|https:\/\/play\.google\.com\/.*)$/;

function GoogleMark() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.56-5.17 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.95-2.91l-3.88-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.26v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.37-2.28v-3.1H1.26A12 12 0 0 0 0 12c0 1.94.46 3.77 1.26 5.38l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.35.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.62l4.01 3.1C6.22 6.87 8.87 4.76 12 4.76z"
      />
    </svg>
  );
}

export function AndroidTestingModal({ open, onClose }: AndroidTestingModalProps) {
  const { user, authReady, isAdmin, authBusy, authError, signInWithGoogle, signOutUser, clearAuthError } =
    useFirebaseAuth();

  const [modalTab, setModalTab] = useState<'tester' | 'admin'>('tester');
  const [device, setDevice] = useState('');
  const [myRegistration, setMyRegistration] = useState<TesterDoc | null>(null);
  const [testingConfig, setTestingConfig] = useState<TestingConfigDoc | null>(null);
  const [loadingUserDoc, setLoadingUserDoc] = useState(false);
  const [savingTester, setSavingTester] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  // Admin state
  const [testersList, setTestersList] = useState<TesterDoc[]>([]);
  const [loadingAdmin, setLoadingAdmin] = useState(false);
  const [playStoreUrlInput, setPlayStoreUrlInput] = useState('');
  const [testingNoteInput, setTestingNoteInput] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [configError, setConfigError] = useState('');
  const [configSaved, setConfigSaved] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const loadUserData = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingUserDoc(true);
    try {
      const testerPath = `testers/${user.uid}`;
      try {
        const snap = await getDoc(doc(db, 'testers', user.uid));
        if (snap.exists()) {
          const data = snap.data() as TesterDoc;
          setMyRegistration(data);
          setDevice(data.device || '');
        } else {
          setMyRegistration(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, testerPath);
      }

      const configPath = 'appConfig/androidTesting';
      try {
        const cfgSnap = await getDoc(doc(db, 'appConfig', 'androidTesting'));
        if (cfgSnap.exists()) {
          const cfg = cfgSnap.data() as TestingConfigDoc;
          setTestingConfig(cfg);
          setPlayStoreUrlInput(cfg.playStoreUrl || '');
          setTestingNoteInput(cfg.testingNote || '');
        } else {
          setTestingConfig(null);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, configPath);
      }
    } finally {
      setLoadingUserDoc(false);
    }
  }, [authReady, user]);

  const loadAdminTesters = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    setLoadingAdmin(true);
    const listPath = 'testers';
    try {
      const q = query(
        collection(db, listPath),
        orderBy('createdAt', 'desc'),
        limit(100)
      );
      const snap = await getDocs(q);
      setTestersList(snap.docs.map((d) => d.data() as TesterDoc));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, listPath);
    } finally {
      setLoadingAdmin(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (!open) return;
    clearAuthError();
    setStatusMessage('');
    if (authReady && user) {
      void loadUserData();
      if (isAdmin) {
        void loadAdminTesters();
      }
    } else {
      setMyRegistration(null);
      setTestingConfig(null);
      setTestersList([]);
      setModalTab('tester');
    }
  }, [open, authReady, user, isAdmin, clearAuthError, loadUserData, loadAdminTesters]);

  if (!open) return null;

  const handleRegisterTester = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;

    setSavingTester(true);
    setStatusMessage('');

    const sanitizedDevice = device.trim().slice(0, 120);
    const sanitizedName = (user.displayName || '').trim().slice(0, 120);
    const testerRef = doc(db, 'testers', user.uid);
    const testerPath = `testers/${user.uid}`;

    try {
      if (!myRegistration) {
        await setDoc(testerRef, {
          uid: user.uid,
          email: user.email,
          displayName: sanitizedName,
          device: sanitizedDevice,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('Registered your Google Play Store email.');
      } else if (myRegistration.status !== 'invited') {
        await updateDoc(testerRef, {
          device: sanitizedDevice,
          displayName: sanitizedName,
          updatedAt: serverTimestamp(),
        });
        setStatusMessage('Updated your Android device details.');
      }
      await loadUserData();
      if (isAdmin) {
        await loadAdminTesters();
      }
    } catch (err) {
      handleFirestoreError(err, myRegistration ? OperationType.UPDATE : OperationType.CREATE, testerPath);
    } finally {
      setSavingTester(false);
    }
  };

  const handleToggleTesterStatus = async (tester: TesterDoc) => {
    if (!isAdmin) return;
    const nextStatus = tester.status === 'invited' ? 'pending' : 'invited';
    const testerPath = `testers/${tester.uid}`;
    try {
      await updateDoc(doc(db, 'testers', tester.uid), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      setTestersList((prev) =>
        prev.map((item) => (item.uid === tester.uid ? { ...item, status: nextStatus } : item))
      );
      if (user && tester.uid === user.uid) {
        setMyRegistration((prev) => (prev ? { ...prev, status: nextStatus } : prev));
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, testerPath);
    }
  };

  const handleSaveTestingConfig = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;

    const cleanUrl = playStoreUrlInput.trim().slice(0, 500);
    const cleanNote = testingNoteInput.trim().slice(0, 300);

    if (!PLAY_STORE_URL_REGEX.test(cleanUrl)) {
      setConfigError('URL must start with https://play.google.com/ (or leave blank).');
      return;
    }

    setConfigError('');
    setConfigSaved(false);
    setSavingConfig(true);

    const configPath = 'appConfig/androidTesting';
    const configRef = doc(db, 'appConfig', 'androidTesting');
    const payload = {
      playStoreUrl: cleanUrl,
      testingNote: cleanNote,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    try {
      if (testingConfig) {
        await updateDoc(configRef, payload);
      } else {
        await setDoc(configRef, payload);
      }
      setTestingConfig({
        playStoreUrl: cleanUrl,
        testingNote: cleanNote,
        updatedBy: user.uid,
      });
      setConfigSaved(true);
    } catch (err) {
      handleFirestoreError(
        err,
        testingConfig ? OperationType.UPDATE : OperationType.CREATE,
        configPath
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const handleCopy = async (text: string, key: string) => {
    await copyToClipboard(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId((curr) => (curr === key ? null : curr)), 1500);
  };

  const pendingEmails = testersList
    .filter((t) => t.status === 'pending')
    .map((t) => t.email);

  const buildInviteMailto = (testerEmail: string) => {
    const subject = 'WB Wallet Recovery Pro — Your Google Play Testing Link';
    const linkLine = testingConfig?.playStoreUrl
      ? `Download / Opt-In Link: ${testingConfig.playStoreUrl}`
      : 'You have been added to our Google Play closed testing list.';
    const body = [
      'Hi,',
      '',
      'Your Google Play Store email has been added to WB Wallet Recovery Pro Android closed testing.',
      '',
      linkLine,
      '',
      'Make sure you open the link using the same Gmail account signed into Google Play on your Android phone.',
      '',
      '— SAMBOI',
    ].join('\n');
    return `mailto:${testerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-testing-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-white/[0.1] bg-[#12161C] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] bg-[#181D25] px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3BA2F]/15 text-[#F3BA2F]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="android-testing-title"
                className="font-display text-base font-bold text-white"
              >
                Android App Testing — Google Play
              </h2>
              <p className="mt-0.5 text-xs text-neutral-400">
                Join WB Wallet Recovery Pro early closed testing on Android
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Android testing modal"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-neutral-400 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Admin / Tester Switcher (Only visible to developer admin 21samudra@gmail.com) */}
        {user && isAdmin && (
          <div className="border-b border-white/[0.07] bg-[#14181F] px-6 py-2.5">
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0B0E11] p-1">
              <button
                type="button"
                onClick={() => setModalTab('tester')}
                className={`cursor-pointer whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition-colors ${
                  modalTab === 'tester'
                    ? 'bg-[#2B3139] text-[#F3BA2F]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                Tester Sign-Up View
              </button>
              <button
                type="button"
                onClick={() => {
                  setModalTab('admin');
                  void loadAdminTesters();
                }}
                className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg py-2 text-xs font-semibold transition-colors ${
                  modalTab === 'admin'
                    ? 'bg-[#2B3139] text-[#F3BA2F]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Admin Tester List ({testersList.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {!authReady ? (
            <p className="py-6 text-center text-xs text-neutral-400">Connecting to Firebase…</p>
          ) : !user ? (
            /* STEP 1 — SIGN IN WITH GMAIL (Matching user's reference screenshot) */
            <div className="space-y-4">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0E11] p-4">
                <p className="text-xs font-bold tracking-wide text-[#F3BA2F]">
                  STEP 1 — SIGN IN WITH GMAIL
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                  Sign in with your Google account first so we can verify your email and register
                  your Google Play Store address for early Android access.
                </p>
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-[#FF3B30]/40 bg-[#FF3B30]/10 p-3 text-xs leading-relaxed text-[#FF8A80]"
                >
                  {authError}
                </p>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="flex w-full cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-white px-4 py-3 text-sm font-semibold text-[#111827] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                <GoogleMark />
                <span>{authBusy ? 'Signing in…' : 'Sign in with Google'}</span>
              </button>
            </div>
          ) : modalTab === 'tester' ? (
            /* STEP 2 — VERIFIED TESTER REGISTRATION & PLAY STORE LINK */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B0E11] px-4 py-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-neutral-400">Verified Play Store Gmail</p>
                  <p className="truncate font-mono text-xs font-semibold text-white">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-white/[0.1] bg-[#181D25] px-2.5 py-1.5 text-[11px] font-medium text-neutral-300 hover:text-white"
                >
                  <LogOut className="h-3 w-3" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>

              {loadingUserDoc ? (
                <p className="py-4 text-center text-xs text-neutral-400">
                  Loading your tester status…
                </p>
              ) : (
                <>
                  {myRegistration && (
                    <div
                      className={`rounded-xl border p-4 ${
                        myRegistration.status === 'invited'
                          ? 'border-[#2E7D32]/60 bg-[#2E7D32]/15'
                          : 'border-[#F3BA2F]/35 bg-[#F3BA2F]/10'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <CheckCircle2
                          className={`h-4 w-4 shrink-0 ${
                            myRegistration.status === 'invited'
                              ? 'text-[#66BB6A]'
                              : 'text-[#F3BA2F]'
                          }`}
                          aria-hidden="true"
                        />
                        <p className="text-xs font-bold text-white">
                          {myRegistration.status === 'invited'
                            ? 'Invited — Added to Google Play Testers'
                            : 'Registered — Pending Developer Approval'}
                        </p>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-neutral-300">
                        {myRegistration.status === 'invited'
                          ? 'SAMBOI has added your Play Store Gmail to closed testing. Open the Play Store link below with this Gmail account.'
                          : 'Your Play Store Gmail is saved in Firebase. Once SAMBOI adds you in Google Play Console, your status will update and you can install the app.'}
                      </p>
                    </div>
                  )}

                  {testingConfig?.playStoreUrl && (
                    <div className="rounded-xl border border-white/[0.08] bg-[#151A22] p-4">
                      <p className="text-xs font-semibold text-[#F3BA2F]">
                        Google Play Closed Testing Link
                      </p>
                      {testingConfig.testingNote && (
                        <p className="mt-1 text-xs leading-relaxed text-neutral-300">
                          {testingConfig.testingNote}
                        </p>
                      )}
                      <a
                        href={testingConfig.playStoreUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-[#2E7D32] px-4 py-2.5 text-xs font-bold text-white transition-opacity hover:opacity-90"
                      >
                        <span>Open Google Play Testing Link</span>
                        <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                      </a>
                    </div>
                  )}

                  {(!myRegistration || myRegistration.status !== 'invited') && (
                    <form onSubmit={handleRegisterTester} className="space-y-3">
                      <div>
                        <label
                          htmlFor="android-device-input"
                          className="mb-1.5 block text-xs font-medium text-neutral-300"
                        >
                          Android Device Model <span className="text-neutral-500">(optional)</span>
                        </label>
                        <input
                          id="android-device-input"
                          type="text"
                          maxLength={120}
                          value={device}
                          onChange={(e) => setDevice(e.target.value)}
                          placeholder="e.g. Redmi Note 8 Pro, Pixel 8, Galaxy S24"
                          className="w-full rounded-xl border border-white/[0.1] bg-[#0B0E11] px-3.5 py-2.5 text-sm text-white placeholder-neutral-500 outline-none focus:border-[#F3BA2F]"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={savingTester}
                        className="w-full cursor-pointer whitespace-nowrap rounded-xl bg-[#F3BA2F] px-4 py-3 text-xs font-bold text-[#0B0E11] transition-opacity hover:opacity-90 disabled:opacity-60"
                      >
                        {savingTester
                          ? 'Saving…'
                          : myRegistration
                          ? 'Update Device Details'
                          : 'Register My Play Store Email'}
                      </button>

                      {statusMessage && (
                        <p className="text-center text-xs text-[#66BB6A]">{statusMessage}</p>
                      )}
                    </form>
                  )}
                </>
              )}
            </div>
          ) : (
            /* ADMIN DASHBOARD (Visible only to 21samudra@gmail.com) */
            <div className="space-y-5">
              {/* Play Store Opt-In URL Config */}
              <form
                onSubmit={handleSaveTestingConfig}
                className="space-y-3 rounded-xl border border-white/[0.08] bg-[#0B0E11] p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-[#F3BA2F]">
                  <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Google Play Closed Testing Link</span>
                </div>
                <input
                  type="url"
                  maxLength={500}
                  value={playStoreUrlInput}
                  onChange={(e) => {
                    setPlayStoreUrlInput(e.target.value);
                    setConfigError('');
                    setConfigSaved(false);
                  }}
                  placeholder="https://play.google.com/apps/testing/..."
                  className="w-full rounded-lg border border-white/[0.1] bg-[#14181F] px-3 py-2 font-mono text-xs text-white placeholder-neutral-500 outline-none focus:border-[#F3BA2F]"
                />
                <input
                  type="text"
                  maxLength={300}
                  value={testingNoteInput}
                  onChange={(e) => {
                    setTestingNoteInput(e.target.value);
                    setConfigSaved(false);
                  }}
                  placeholder="Optional note for testers (e.g. Tap Become a Tester)"
                  className="w-full rounded-lg border border-white/[0.1] bg-[#14181F] px-3 py-2 text-xs text-white placeholder-neutral-500 outline-none focus:border-[#F3BA2F]"
                />
                {configError && <p className="text-xs text-[#FF8A80]">{configError}</p>}
                {configSaved && (
                  <p className="text-xs text-[#66BB6A]">
                    Saved! Signed-in testers can now see this Play Store link.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={savingConfig}
                  className="w-full cursor-pointer whitespace-nowrap rounded-lg bg-[#F3BA2F] py-2 text-xs font-bold text-[#0B0E11] hover:opacity-90 disabled:opacity-60"
                >
                  {savingConfig ? 'Saving Link…' : 'Save Play Store Testing Link'}
                </button>
              </form>

              {/* Tester Signups List */}
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-white">
                      Registered Play Store Emails
                    </h3>
                    <p className="text-[11px] text-neutral-400 tabular-nums">
                      {pendingEmails.length} pending · {testersList.length - pendingEmails.length}{' '}
                      invited
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {pendingEmails.length > 0 && (
                      <button
                        type="button"
                        onClick={() => void handleCopy(pendingEmails.join(', '), 'all-pending')}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#2B3139] px-2.5 py-1.5 text-[11px] font-semibold text-[#F3BA2F] hover:opacity-90"
                      >
                        {copiedId === 'all-pending' ? (
                          <>
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>Copy Pending</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void loadAdminTesters()}
                      aria-label="Refresh testers list"
                      className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-white/[0.1] bg-[#181D25] text-neutral-300 hover:text-white"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${loadingAdmin ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </div>

                {loadingAdmin ? (
                  <p className="py-6 text-center text-xs text-neutral-400">Loading testers…</p>
                ) : testersList.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-white/[0.08] py-8 text-center text-xs text-neutral-400">
                    No Play Store emails registered yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {testersList.map((tester) => (
                      <div
                        key={tester.uid}
                        className="rounded-xl border border-white/[0.08] bg-[#0B0E11] p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-semibold text-white">
                              {tester.email}
                            </p>
                            <p className="mt-0.5 text-[11px] text-neutral-400">
                              {tester.device || 'Device not specified'} ·{' '}
                              <span
                                className={
                                  tester.status === 'invited'
                                    ? 'text-[#66BB6A]'
                                    : 'text-[#F3BA2F]'
                                }
                              >
                                {tester.status === 'invited' ? 'Invited' : 'Pending'}
                              </span>
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleCopy(tester.email, tester.uid)}
                              aria-label={`Copy ${tester.email}`}
                              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md bg-[#1E2329] text-neutral-300 hover:text-white"
                            >
                              {copiedId === tester.uid ? (
                                <Check className="h-3.5 w-3.5 text-[#66BB6A]" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <a
                              href={buildInviteMailto(tester.email)}
                              aria-label={`Email testing link to ${tester.email}`}
                              className="flex h-7 w-7 items-center justify-center rounded-md bg-[#1E2329] text-neutral-300 hover:text-[#F3BA2F]"
                            >
                              <Mail className="h-3.5 w-3.5" />
                            </a>
                            <button
                              type="button"
                              onClick={() => void handleToggleTesterStatus(tester)}
                              className={`cursor-pointer whitespace-nowrap rounded-md px-2.5 py-1 text-[10px] font-bold ${
                                tester.status === 'invited'
                                  ? 'bg-[#2E7D32] text-white'
                                  : 'bg-[#F3BA2F] text-[#0B0E11]'
                              }`}
                            >
                              {tester.status === 'invited' ? 'Invited' : 'Mark Invited'}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Footer Privacy Note */}
          <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-neutral-400">
            <span>Only your Google Play email is stored for test invitations.</span>
            <span className="font-mono text-[10px] text-[#34D399]">Zero Seed Data</span>
          </div>
        </div>
      </div>
    </div>
  );
}
