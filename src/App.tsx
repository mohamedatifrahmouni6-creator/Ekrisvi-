import {Check, Copy, Download} from 'lucide-react';
import {useEffect, useState} from 'react';
import {EkrisviAppView} from './components/EkrisviAppView';
import {EkrisviLogo} from './components/EkrisviLogo';
import {IosSettingsPreview, type PreviewStage} from './components/IosSettingsPreview';
import {downloadEkrisviProfile} from './utils/mobileconfig';

const IOS_PUBLIC_URL = 'https://ekrisvi.vercel.app/ios';
const TARGET_APP_URL = 'https://ekrisvi.vercel.app/?app=1';

function checkIsAppMode(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('app') === '1';
}

export default function App() {
  const [pathname, setPathname] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/ios',
  );
  const [isAppMode, setIsAppMode] = useState<boolean>(checkIsAppMode);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadStatus, setDownloadStatus] = useState<{
    done: boolean;
    signed: boolean;
    verified: boolean;
  }>({
    done: false,
    signed: false,
    verified: false,
  });
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [previewStage, setPreviewStage] = useState<PreviewStage>('downloaded');

  useEffect(() => {
    const handlePopState = () => {
      setPathname(window.location.pathname);
      setIsAppMode(checkIsAppMode());
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    document.title = isAppMode ? 'Ekrisvi' : 'Ekrisvi — iOS Settings Download';
  }, [isAppMode]);

  if (isAppMode) {
    return <EkrisviAppView />;
  }

  const handleDownloadProfile = async () => {
    setIsDownloading(true);
    setDownloadError(null);
    try {
      const result = await downloadEkrisviProfile({
        appName: 'Ekrisvi',
        targetUrl: TARGET_APP_URL,
        iosPortalUrl: IOS_PUBLIC_URL,
      });
      setDownloadStatus({done: true, signed: result.signed, verified: result.verified});
      setPreviewStage('downloaded');
    } catch {
      setDownloadError('Unable to prepare the profile package. Please try again in Safari.');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(IOS_PUBLIC_URL);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setCopiedUrl(false);
    }
  };

  const handleRouteIos = () => {
    if (window.location.pathname !== '/ios') {
      window.history.pushState({}, '', '/ios');
      setPathname('/ios');
    }
  };

  const isIosRoute = pathname === '/ios' || pathname === '/ios/';

  return (
    <div className="min-h-screen bg-[#1184E8] p-3.5 sm:p-6 lg:p-8 flex items-center justify-center">
      <main className="w-full max-w-md lg:max-w-5xl bg-[#DCEEFF] text-[#0B1220] px-6 py-8 sm:px-10 sm:py-10 lg:px-14 lg:py-12 shadow-[0_20px_50px_-14px_rgba(7,44,86,0.38)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Primary Ekrisvi Download Column */}
          <div className="lg:col-span-6 flex flex-col items-center text-center">
            <div className="mb-4">
              <EkrisviLogo size="lg" />
            </div>

            <h1 className="font-display text-[2.35rem] sm:text-[2.85rem] font-extrabold tracking-tight text-[#000000] leading-none mb-4">
              Ekrisvi
            </h1>

            <p className="text-[19px] sm:text-[21px] font-bold text-[#1D2D3E] leading-[1.32] max-w-[300px] sm:max-w-[340px] mb-7">
              You can download Ekrisvi directly to your Settings.
            </p>

            <button
              type="button"
              onClick={handleDownloadProfile}
              disabled={isDownloading}
              className="min-h-[48px] px-7 py-3 rounded-full bg-[#0076D6] hover:bg-[#0064B8] active:scale-[0.98] disabled:opacity-70 text-white text-[18px] sm:text-[19px] font-semibold inline-flex items-center justify-center gap-2.5 shadow-[0_8px_20px_-6px_rgba(0,118,214,0.45)] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#0B1220] mb-7"
            >
              <span>{isDownloading ? 'Downloading…' : 'Download Ekrisvi'}</span>
              <Download className="w-5 h-5 shrink-0" aria-hidden="true" />
            </button>

            {downloadStatus.done && (
              <p
                role="status"
                className="text-sm font-medium flex items-center justify-center gap-1.5 mb-5 max-w-[340px] text-[#0B5E34]"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {downloadStatus.verified
                    ? 'Signed & verified profile ready — open Settings to install Ekrisvi.'
                    : downloadStatus.signed
                      ? 'Signed by Ekrisvi (Not Verified) — open Settings to install.'
                      : 'Profile downloaded — open Settings to install Ekrisvi.'}
                </span>
              </p>
            )}

            {downloadError && (
              <p role="alert" className="text-sm font-medium text-[#B91C1C] mb-5">
                {downloadError}
              </p>
            )}

            <div className="max-w-[320px] sm:max-w-[360px] text-[16px] sm:text-[17px] font-medium text-[#1D2D3E] leading-[1.45]">
              <p>
                When you tap the above button Ekrisvi will download to your &ldquo;Settings.&rdquo;
              </p>
              <p className="mt-1">Open the Settings to continue your installation process.</p>
            </div>

            {/* Quiet /ios URL bar for sharing or confirming route */}
            <div className="mt-7 pt-5 border-t border-[#BFDDFB] flex items-center justify-center gap-3 text-xs text-[#2B4666]">
              <button
                type="button"
                onClick={handleRouteIos}
                className="font-mono hover:text-[#0B1220] transition-colors cursor-pointer"
                title={isIosRoute ? 'Current route: /ios' : 'Switch URL to /ios'}
              >
                ekrisvi.vercel.app/ios
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 font-medium text-[#005EB3] hover:text-[#004485] transition-colors cursor-pointer"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Complete Dark-Mode iOS Settings Screenshot Preview Column */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <IosSettingsPreview stage={previewStage} onStageChange={setPreviewStage} />
          </div>
        </div>
      </main>
    </div>
  );
}
