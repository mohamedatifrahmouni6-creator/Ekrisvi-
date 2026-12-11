import {
  Bell,
  Bluetooth,
  ChevronRight,
  Link2,
  Moon,
  Plane,
  Radio,
  ShieldCheck,
  Volume2,
  Wifi,
} from 'lucide-react';
import {useState} from 'react';
import {EkrisviLogo} from './EkrisviLogo';

export type PreviewStage = 'downloaded' | 'install' | 'homescreen';

interface IosSettingsPreviewProps {
  stage?: PreviewStage;
  onStageChange?: (stage: PreviewStage) => void;
}

export function IosSettingsPreview({
  stage: controlledStage,
  onStageChange,
}: IosSettingsPreviewProps) {
  const [internalStage, setInternalStage] = useState<PreviewStage>('downloaded');
  const stage = controlledStage ?? internalStage;
  const setStage = (next: PreviewStage) => {
    setInternalStage(next);
    onStageChange?.(next);
  };

  return (
    <div className="w-full max-w-[332px] mx-auto select-none">
      {/* Exact dark-mode iOS Settings frame with crisp white border matching the reference */}
      <div className="bg-[#000000] text-white border-[2px] border-white shadow-[0_14px_34px_-10px_rgba(11,18,32,0.3)] overflow-hidden">
        {stage === 'downloaded' && (
          <div className="px-3.5 pt-4 pb-2.5 space-y-4">
            {/* Highlighted Profile Downloaded row */}
            <button
              type="button"
              onClick={() => setStage('install')}
              aria-label="Preview Profile Downloaded step in iOS Settings"
              className="w-full text-left bg-[#1C1C1E] hover:bg-[#252528] transition-colors px-3.5 py-2.5 flex items-center justify-between border border-[#B9385E]/70 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#0A84FF]"
            >
              <span className="text-[14px] font-normal text-white">Profile Downloaded</span>
              <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
            </button>

            {/* Primary Connectivity Settings Group */}
            <div className="bg-[#1C1C1E] rounded-xl divide-y divide-[#2C2C2E] overflow-hidden">
              {/* Airplane Mode */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#FF9F0A] flex items-center justify-center shrink-0">
                    <Plane className="w-4 h-4 text-white fill-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Airplane Mode</span>
                </div>
                <div
                  aria-hidden="true"
                  className="w-[46px] h-[27px] rounded-full bg-[#39393D] p-[2px] flex items-center justify-between pr-1.5"
                >
                  <span className="w-[23px] h-[23px] rounded-full bg-white shadow-xs" />
                  <span className="w-1.5 h-1.5 rounded-full border border-[#8E8E93]/70" />
                </div>
              </div>

              {/* Wi-Fi */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#0A84FF] flex items-center justify-center shrink-0">
                    <Wifi className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Wi-Fi</span>
                </div>
                <div className="flex items-center gap-1 text-[13px] text-[#8E8E93]">
                  <span>Unknown</span>
                  <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
                </div>
              </div>

              {/* Bluetooth */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#0A84FF] flex items-center justify-center shrink-0">
                    <Bluetooth className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Bluetooth</span>
                </div>
                <div className="flex items-center gap-1 text-[13px] text-[#8E8E93]">
                  <span>Off</span>
                  <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
                </div>
              </div>

              {/* Mobile Data */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#30D158] flex items-center justify-center shrink-0">
                    <Radio className="w-4 h-4 text-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Mobile Data</span>
                </div>
                <div className="flex items-center gap-1 text-[13px] text-[#8E8E93]">
                  <span>Off</span>
                  <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
                </div>
              </div>

              {/* Personal Hotspot */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#215C33] flex items-center justify-center shrink-0">
                    <Link2 className="w-4 h-4 text-[#439A5D]" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-[#8E8E93]">Personal Hotspot</span>
                </div>
                <div className="flex items-center gap-1 text-[13px] text-[#8E8E93]">
                  <span>Off</span>
                  <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
                </div>
              </div>

              {/* VPN */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#0A84FF] flex items-center justify-center shrink-0">
                    <span className="text-[8px] font-bold tracking-tight text-white border border-white/80 rounded-[3px] px-0.5 leading-tight">
                      VPN
                    </span>
                  </span>
                  <span className="text-[14px] text-white">VPN</span>
                </div>
                <div className="flex items-center gap-1 text-[13px] text-[#8E8E93]">
                  <span>Not Connected</span>
                  <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
                </div>
              </div>
            </div>

            {/* Secondary Notifications & Focus Group */}
            <div className="bg-[#1C1C1E] rounded-xl divide-y divide-[#2C2C2E] overflow-hidden">
              {/* Notifications */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#FF3B30] flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 text-white fill-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Notifications</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
              </div>

              {/* Sounds & Haptics */}
              <div className="px-3.5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#FF2D55] flex items-center justify-center shrink-0">
                    <Volume2 className="w-4 h-4 text-white fill-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Sounds &amp; Haptics</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
              </div>

              {/* Focus */}
              <div className="px-3.5 pt-2.5 pb-1.5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="w-7 h-7 rounded-[7px] bg-[#5E5CE6] flex items-center justify-center shrink-0">
                    <Moon className="w-4 h-4 text-white fill-white" aria-hidden="true" />
                  </span>
                  <span className="text-[14px] text-white">Focus</span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#636366]" aria-hidden="true" />
              </div>
            </div>

            {/* Bottom iOS Home Indicator */}
            <div className="pt-0.5 pb-1 flex justify-center">
              <span className="w-28 h-[4px] rounded-full bg-white/90" aria-hidden="true" />
            </div>
          </div>
        )}

        {stage === 'install' && (
          <div className="p-4 space-y-4 min-h-[420px] flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between text-[13px]">
                <button
                  type="button"
                  onClick={() => setStage('downloaded')}
                  className="text-[#0A84FF] font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <span className="font-semibold text-white">Install Profile</span>
                <button
                  type="button"
                  onClick={() => setStage('homescreen')}
                  className="text-[#0A84FF] font-semibold cursor-pointer"
                >
                  Install
                </button>
              </div>

              <div className="bg-[#1C1C1E] rounded-xl p-3.5 flex items-center gap-3.5">
                <EkrisviLogo size="md" className="w-12 h-12" />
                <div className="min-w-0">
                  <p className="text-[15px] font-semibold text-white truncate">Ekrisvi</p>
                  <p className="text-[11px] text-[#8E8E93] truncate">
                    ekrisvi.vercel.app/ios-appfile/jailbreak/html.json
                  </p>
                  <p className="text-[11px] text-[#30D158] flex items-center gap-1 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Signed by Ekrisvi · Not Verified</span>
                  </p>
                </div>
              </div>

              <div className="bg-[#1C1C1E] rounded-xl px-3.5 py-3 text-[12px] text-[#AEAEB2] leading-relaxed">
                Tap <span className="text-white font-semibold">Install</span> in the top-right
                corner of Settings to add Ekrisvi directly to your Home Screen.
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <span className="w-28 h-[4px] rounded-full bg-white/90" aria-hidden="true" />
            </div>
          </div>
        )}

        {stage === 'homescreen' && (
          <div className="p-5 min-h-[420px] flex flex-col justify-between bg-gradient-to-b from-[#161D2B] to-[#0B0F18] text-center">
            <div className="flex-1 flex flex-col items-center justify-center space-y-4">
              <div className="flex flex-col items-center gap-1.5">
                <EkrisviLogo size="md" />
                <span className="text-[12px] font-medium text-white">Ekrisvi</span>
              </div>
              <p className="text-[12px] text-[#AEAEB2] leading-relaxed max-w-[240px] break-words">
                Ekrisvi is installed on your Home Screen and opens{' '}
                <span className="text-white">ekrisvi.vercel.app/ios-appfile/jailbreak/html.json</span>.
              </p>
              <button
                type="button"
                onClick={() => setStage('downloaded')}
                className="text-xs font-medium text-[#0A84FF] hover:underline cursor-pointer"
              >
                Back to Settings View
              </button>
            </div>

            <div className="pt-2 flex justify-center">
              <span className="w-28 h-[4px] rounded-full bg-white/90" aria-hidden="true" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
