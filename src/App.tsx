import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  DoorOpen,
  Eye,
  EyeOff,
  Flag,
  Flower2,
  Home,
  Landmark,
  Maximize2,
  Minimize2,
  Moon,
  Pause,
  Play,
  RotateCcw,
  Route,
  Sun,
  Sunrise,
  Sunset,
  Trees,
  Trophy,
  Warehouse,
  X,
  ArrowDownToLine,
  Scan,
  RefreshCw,
  MapPin,
  Menu,
} from 'lucide-react';
import {
  FRONT_CAMERA,
  INITIAL_CAMERA,
  LOCATIONS,
  TIME_PRESETS,
  TOP_CAMERA,
  TOUR_ORDER,
  type LocationId,
  type LocationInfo,
  type TimeOfDay,
} from './data/locations';
import {
  OfficeMapCanvas,
  type OfficeMapCanvasHandle,
} from './components/OfficeMapCanvas';

function LocationIcon({ iconKey, className }: { iconKey: string; className?: string }) {
  const cls = className ?? 'w-4 h-4 shrink-0';
  switch (iconKey) {
    case 'compass':
      return <Compass className={cls} />;
    case 'building':
      return <Building2 className={cls} />;
    case 'door':
      return <DoorOpen className={cls} />;
    case 'flag':
      return <Flag className={cls} />;
    case 'car':
      return <Car className={cls} />;
    case 'warehouse':
      return <Warehouse className={cls} />;
    case 'home':
      return <Home className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'trees':
      return <Trees className={cls} />;
    case 'route':
      return <Route className={cls} />;
    case 'viewpoint':
      return <Eye className={cls} />;
    case 'pavilion':
      return <Landmark className={cls} />;
    case 'shrine':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cls}
          aria-hidden="true"
        >
          <path d="M12 2v3" />
          <path d="M7 9l5-4 5 4" />
          <path d="M5 12h14" />
          <path d="M7 12v7" />
          <path d="M17 12v7" />
          <path d="M12 14.5a2 2 0 0 1 2 2V19h-4v-2.5a2 2 0 0 1 2-2Z" />
          <path d="M4 19h16" />
        </svg>
      );
    case 'flower':
      return <Flower2 className={cls} />;
    default:
      return <MapPin className={cls} />;
  }
}

export default function App() {
  const canvasRef = useRef<OfficeMapCanvasHandle | null>(null);
  const labelElementsRef = useRef<Record<string, HTMLButtonElement | null>>({});

  const [selectedId, setSelectedId] = useState<LocationId>('overview');
  const [detailOpen, setDetailOpen] = useState(false);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [autoRotate, setAutoRotate] = useState(false);
  const [showLabels, setShowLabels] = useState(true);
  const [menuOpen, setMenuOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [touring, setTouring] = useState(false);
  const [tourIndex, setTourIndex] = useState(0);
  const [webglError, setWebglError] = useState<string | null>(null);

  const isNight = timeOfDay === 'night';

  const selectedLocation = useMemo<LocationInfo>(
    () => LOCATIONS.find((l) => l.id === selectedId) ?? LOCATIONS[0],
    [selectedId]
  );

  const navigateToLocation = useCallback((id: LocationId, openCard = true) => {
    const loc = LOCATIONS.find((l) => l.id === id);
    if (!loc) return;
    setSelectedId(id);
    setAutoRotate(false);
    canvasRef.current?.flyTo(loc.cameraPos, loc.cameraTarget);
    setDetailOpen(openCard && id !== 'overview');
  }, []);

  const handleResetView = useCallback(() => {
    setTouring(false);
    setAutoRotate(false);
    setSelectedId('overview');
    setDetailOpen(false);
    canvasRef.current?.flyTo(INITIAL_CAMERA.pos, INITIAL_CAMERA.target);
  }, []);

  const handleTopView = useCallback(() => {
    setTouring(false);
    setAutoRotate(false);
    setDetailOpen(false);
    canvasRef.current?.flyTo(TOP_CAMERA.pos, TOP_CAMERA.target);
  }, []);

  const handleFrontView = useCallback(() => {
    setTouring(false);
    setAutoRotate(false);
    setDetailOpen(false);
    canvasRef.current?.flyTo(FRONT_CAMERA.pos, FRONT_CAMERA.target);
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Virtual Tour Automatic Camera Choreography
  useEffect(() => {
    if (!touring) return;
    const locId = TOUR_ORDER[tourIndex];
    const loc = LOCATIONS.find((l) => l.id === locId);
    if (!loc) return;

    setSelectedId(locId);
    setAutoRotate(false);
    setDetailOpen(true);
    canvasRef.current?.flyTo(loc.cameraPos, loc.cameraTarget);

    const timer = window.setTimeout(() => {
      if (tourIndex + 1 >= TOUR_ORDER.length) {
        setTouring(false);
        setTourIndex(0);
        setDetailOpen(false);
        setSelectedId('overview');
      } else {
        setTourIndex((prev) => prev + 1);
      }
    }, loc.tourDuration * 1000);

    return () => clearTimeout(timer);
  }, [touring, tourIndex]);

  const startTour = useCallback(() => {
    if (touring) {
      setTouring(false);
      return;
    }
    setTourIndex(0);
    setTouring(true);
  }, [touring]);

  const stepTour = useCallback((delta: number) => {
    setTourIndex((prev) => {
      const next = (prev + delta + TOUR_ORDER.length) % TOUR_ORDER.length;
      return next;
    });
  }, []);

  const handleUserOrbitStart = useCallback(() => {
    if (touring) setTouring(false);
  }, [touring]);

  const panelClass = isNight ? 'glass-panel-dark text-white' : 'glass-panel text-[#0f2b5b]';
  const mutedText = isNight ? 'text-sky-100/75' : 'text-[#315284]';

  const timeButtons: { id: TimeOfDay; label: string; icon: React.ReactNode }[] = [
    { id: 'morning', label: 'เช้า', icon: <Sunrise className="w-4 h-4" /> },
    { id: 'day', label: 'กลางวัน', icon: <Sun className="w-4 h-4" /> },
    { id: 'evening', label: 'เย็น', icon: <Sunset className="w-4 h-4" /> },
    { id: 'night', label: 'กลางคืน', icon: <Moon className="w-4 h-4" /> },
  ];

  return (
    <div className="relative w-full h-full overflow-hidden select-none">
      {/* FULL-VIEWPORT 3D SCENE */}
      <div className="absolute inset-0 z-0">
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-sky-400 to-sky-100 p-6 text-center">
            <div className="glass-panel rounded-2xl p-6 max-w-md text-[#0f2b5b]">
              <MapPin className="w-10 h-10 text-red-500 mx-auto mb-3" />
              <h2 className="font-display text-xl font-bold mb-2">แผนที่ สพม.เลย หนองบัวลำภู</h2>
              <p className="text-sm text-[#315284]">{webglError}</p>
            </div>
          </div>
        ) : (
          <OfficeMapCanvas
            ref={canvasRef}
            timeOfDay={timeOfDay}
            autoRotate={autoRotate}
            showLabels={showLabels}
            labelElementsRef={labelElementsRef}
            onSelectLocation={(id) => navigateToLocation(id, true)}
            onUserOrbitStart={handleUserOrbitStart}
            onWebglError={setWebglError}
          />
        )}
      </div>

      {/* PROJECTED 3D FLOATING THAI LABELS (matching Reference Map 2!) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {LOCATIONS.filter((l) => l.primaryLabel).map((loc) => {
          const isActive = selectedId === loc.id && detailOpen;
          return (
            <button
              key={loc.id}
              ref={(el) => {
                labelElementsRef.current[loc.id] = el;
              }}
              type="button"
              onClick={() => {
                setTouring(false);
                navigateToLocation(loc.id, true);
              }}
              style={{ opacity: 0, left: 0, top: 0 }}
              className={`absolute will-change-transform transition-opacity duration-200 cursor-pointer pointer-events-auto group focus:outline-none`}
              aria-label={`ไปยัง ${loc.name}`}
            >
              <div
                className={`relative flex items-center px-3.5 py-1 rounded-full border map-label-shadow transition-transform duration-150 group-hover:scale-105 whitespace-nowrap ${
                  isActive
                    ? 'bg-[#0f2f6a] text-white border-[#f2c95c] ring-2 ring-[#f2c95c]/60'
                    : isNight
                    ? 'bg-[#0d234a]/95 text-white border-sky-300/60'
                    : 'bg-white text-[#0e2d68] border-white'
                }`}
              >
                <span className="font-display font-semibold text-[13px] md:text-[14px] leading-snug tracking-tight">
                  {loc.labelText}
                </span>
                {/* Crisp downward pointer triangle */}
                <span
                  className={`absolute left-1/2 -bottom-[7px] -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[8px] border-l-transparent border-r-transparent ${
                    isActive ? 'border-t-[#f2c95c]' : 'border-t-[#2266dc]'
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* TOP CENTER HEADER TITLE (Red Map Pin + Dark Blue Title matching Reference Map 2!) */}
      <header className="pointer-events-none absolute top-3 md:top-4 left-0 right-0 z-20 flex flex-col items-center px-16">
        <div className="flex items-center gap-2 md:gap-2.5">
          <svg
            viewBox="0 0 24 30"
            className="w-7 h-8 md:w-9 md:h-10 drop-shadow-[0_3px_6px_rgba(12,30,68,0.3)] shrink-0"
            aria-hidden="true"
          >
            <path
              d="M12 1C5.92 1 1 5.92 1 12c0 7.65 11 17 11 17s11-9.35 11-17c0-6.08-4.92-11-11-11z"
              fill="#e62e2d"
              stroke="#ffffff"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="11.5" r="4.2" fill="#ffffff" />
          </svg>
          <h1
            className={`font-display font-bold text-lg sm:text-2xl md:text-[30px] leading-tight whitespace-nowrap tracking-tight ${
              isNight ? 'text-white title-text-shadow-night' : 'text-[#0c2d6e] title-text-shadow'
            }`}
          >
            แผนที่ สพม.เลย หนองบัวลำภู
          </h1>
        </div>
      </header>

      {/* LEFT SIDE: COLLAPSIBLE LOCATION MENU (All 12 Thai items) */}
      <div className="absolute top-3 left-3 z-30 flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`${panelClass} rounded-xl px-3 py-2 flex items-center gap-2 text-xs md:text-sm font-medium cursor-pointer transition-colors hover:brightness-105`}
          aria-expanded={menuOpen}
          aria-label="เปิดหรือปิดเมนูสถานที่"
        >
          <Menu className="w-4 h-4 text-[#d4a024]" />
          <span className="font-display font-semibold whitespace-nowrap">สถานที่</span>
        </button>

        {menuOpen && (
          <nav
            className={`${panelClass} rounded-2xl p-2 w-[212px] md:w-[228px] max-h-[calc(100vh-170px)] overflow-y-auto glass-scroll transition-all duration-200`}
            aria-label="เมนูสถานที่สำนักงาน"
          >
            <div className="flex flex-col gap-0.5">
              {LOCATIONS.map((loc) => {
                const active = selectedId === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => {
                      setTouring(false);
                      navigateToLocation(loc.id, loc.id !== 'overview');
                      if (window.innerWidth < 768) setMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-2 rounded-xl flex items-center gap-2.5 text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#0f357a] text-white font-medium shadow-sm'
                        : isNight
                        ? 'text-sky-100/90 hover:bg-white/10'
                        : 'text-[#16366c] hover:bg-sky-100/80'
                    }`}
                  >
                    <span
                      className={`shrink-0 ${
                        active ? 'text-[#f6cf66]' : isNight ? 'text-sky-300' : 'text-[#2166d6]'
                      }`}
                    >
                      <LocationIcon iconKey={loc.iconKey} className="w-4 h-4" />
                    </span>
                    <span className="truncate">{loc.name}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        )}
      </div>

      {/* RIGHT SIDE: TIME OF DAY SELECTOR (เช้า / กลางวัน / เย็น / กลางคืน) */}
      <aside
        className={`absolute top-16 md:top-20 right-3 z-30 ${panelClass} rounded-2xl p-1.5 flex flex-col gap-1`}
        aria-label="เลือกช่วงเวลา"
      >
        {timeButtons.map((tb) => {
          const active = timeOfDay === tb.id;
          return (
            <button
              key={tb.id}
              type="button"
              onClick={() => setTimeOfDay(tb.id)}
              className={`px-2.5 py-2 rounded-xl flex flex-col items-center justify-center gap-0.5 min-w-[56px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? tb.id === 'night'
                    ? 'bg-[#1a3c85] text-[#f8d772] shadow-sm'
                    : tb.id === 'evening'
                    ? 'bg-[#d96c38] text-white shadow-sm'
                    : 'bg-[#0f357a] text-white shadow-sm'
                  : isNight
                  ? 'text-sky-100/80 hover:bg-white/10'
                  : 'text-[#1a3d7a] hover:bg-sky-100/80'
              }`}
              title={`เปลี่ยนบรรยากาศเป็นช่วง${TIME_PRESETS[tb.id].label}`}
            >
              <span className={active && tb.id === 'day' ? 'text-[#f6cf66]' : ''}>{tb.icon}</span>
              <span>{tb.label}</span>
            </button>
          );
        })}
      </aside>

      {/* LANDMARK DETAIL / VIRTUAL TOUR CAPTION CARD */}
      {detailOpen && (
        <section
          className={`absolute bottom-[78px] md:bottom-[76px] left-1/2 -translate-x-1/2 z-30 w-[min(520px,92vw)] ${panelClass} rounded-2xl p-4 transition-all duration-200`}
          aria-live="polite"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  isNight ? 'bg-sky-500/20 text-[#f6cf66]' : 'bg-[#e7f1ff] text-[#0f357a]'
                }`}
              >
                <LocationIcon iconKey={selectedLocation.iconKey} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-base md:text-lg leading-tight truncate">
                  {selectedLocation.name}
                </h2>
                {touring && (
                  <p className={`text-xs ${mutedText}`}>
                    พาชมสำนักงาน · จุดที่ {tourIndex + 1} / {TOUR_ORDER.length}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDetailOpen(false);
                if (touring) setTouring(false);
              }}
              className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                isNight ? 'hover:bg-white/15 text-sky-100' : 'hover:bg-slate-200/70 text-[#26477e]'
              }`}
              aria-label="ปิดรายละเอียด"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className={`mt-2 text-xs md:text-[13px] leading-relaxed ${mutedText}`}>
            {selectedLocation.description}
          </p>

          <div
            className={`mt-2.5 pt-2.5 border-t ${
              isNight ? 'border-white/15' : 'border-[#0f2b5b]/10'
            } flex flex-wrap gap-x-3 gap-y-1 text-[11px] md:text-xs ${
              isNight ? 'text-sky-200/90' : 'text-[#1c4688]'
            }`}
          >
            {selectedLocation.details.map((d, idx) => (
              <span key={idx} className="flex items-center gap-1.5">
                <span className="text-[#d4a024]">•</span>
                <span>{d}</span>
              </span>
            ))}
          </div>

          {touring && (
            <div className="mt-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => stepTour(-1)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                  isNight ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-sky-100 hover:bg-sky-200 text-[#0f357a]'
                }`}
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                ก่อนหน้า
              </button>
              <button
                type="button"
                onClick={() => setTouring(false)}
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-700 text-white flex items-center gap-1 cursor-pointer"
              >
                <Pause className="w-3.5 h-3.5" />
                หยุดพาชม
              </button>
              <button
                type="button"
                onClick={() => stepTour(1)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer ${
                  isNight ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-sky-100 hover:bg-sky-200 text-[#0f357a]'
                }`}
              >
                ถัดไป
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* BOTTOM UTILITY TOOLBAR (Virtual Tour + Camera Views + Toggles) */}
      <footer className="absolute bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[96vw]">
        <div
          className={`${panelClass} rounded-2xl px-2 py-1.5 flex items-center gap-1 md:gap-1.5 overflow-x-auto`}
        >
          <button
            type="button"
            onClick={startTour}
            className={`px-3 py-2 rounded-xl flex items-center gap-1.5 text-xs md:text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              touring
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[#0f357a] text-white hover:bg-[#16469c]'
            }`}
          >
            {touring ? (
              <Pause className="w-4 h-4 text-white" />
            ) : (
              <Play className="w-4 h-4 text-[#f6cf66] fill-[#f6cf66]" />
            )}
            <span>{touring ? 'หยุดพาชม' : 'พาชมสำนักงาน'}</span>
          </button>

          <span
            aria-hidden="true"
            className={`w-px h-6 mx-0.5 shrink-0 ${isNight ? 'bg-white/20' : 'bg-[#0f2b5b]/15'}`}
          />

          <button
            type="button"
            onClick={handleResetView}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isNight ? 'hover:bg-white/12 text-sky-100' : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="กลับสู่มุมมองเริ่มต้น"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">เริ่มต้น</span>
          </button>

          <button
            type="button"
            onClick={handleTopView}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isNight ? 'hover:bg-white/12 text-sky-100' : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="มุมมองจากด้านบน"
          >
            <ArrowDownToLine className="w-4 h-4" />
            <span className="hidden sm:inline">ด้านบน</span>
          </button>

          <button
            type="button"
            onClick={handleFrontView}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isNight ? 'hover:bg-white/12 text-sky-100' : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="มุมมองด้านหน้า"
          >
            <Scan className="w-4 h-4" />
            <span className="hidden sm:inline">ด้านหน้า</span>
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              autoRotate
                ? 'bg-[#e3a826] text-[#0c244d] font-semibold'
                : isNight
                ? 'hover:bg-white/12 text-sky-100'
                : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="เปิดหรือปิดหมุนกล้องอัตโนมัติ"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden md:inline">หมุนอัตโนมัติ</span>
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              !showLabels
                ? isNight
                  ? 'bg-white/20 text-white'
                  : 'bg-slate-200 text-[#0f2b5b]'
                : isNight
                ? 'hover:bg-white/12 text-sky-100'
                : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="เปิดหรือปิดป้ายชื่อสถานที่"
          >
            {showLabels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span className="hidden md:inline">ป้ายชื่อ</span>
          </button>

          <button
            type="button"
            onClick={handleToggleFullscreen}
            className={`px-2.5 py-2 rounded-xl flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isNight ? 'hover:bg-white/12 text-sky-100' : 'hover:bg-sky-100 text-[#123670]'
            }`}
            title="เต็มหน้าจอ"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </footer>
    </div>
  );
}
