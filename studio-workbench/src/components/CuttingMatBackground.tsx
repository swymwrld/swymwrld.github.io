import { useEffect, useRef, useState } from 'react';

export type MatMode = 'PROTRACTOR' | 'CLEAN GRID';

interface CuttingMatBackgroundProps {
  mode: MatMode;
}

const STEP_PX = 100; // Major grid = 100px (labeled 0, 5, 10...)
const SUB_PX = 20;   // Minor grid = 20px (5 subdivisions per major cell)

export function CuttingMatBackground({ mode }: CuttingMatBackgroundProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const hGuideRef = useRef<HTMLDivElement>(null);
  const vGuideRef = useRef<HTMLDivElement>(null);
  const [matSize, setMatSize] = useState({ width: 1200, height: 4800 });
  const [coords, setCoords] = useState({ x: 0, y: 0, docY: 0 });

  // Track exact parent container dimensions so the mat always ends precisely at page edges
  useEffect(() => {
    const parent = hostRef.current?.parentElement;
    if (!parent) return;

    const measure = () => {
      setMatSize({
        width: parent.clientWidth,
        height: parent.scrollHeight,
      });
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    const onOrient = () => window.setTimeout(measure, 120);
    window.addEventListener('resize', measure);
    window.addEventListener('orientationchange', onOrient);
    window.visualViewport?.addEventListener('resize', measure);

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('orientationchange', onOrient);
      window.visualViewport?.removeEventListener('resize', measure);
    };
  }, []);

  // Track mouse crosshairs & real document-space coordinates on the mat
  useEffect(() => {
    let lastClientX = 0;
    let lastClientY = 0;

    const updateHud = () => {
      setCoords({
        x: Math.max(0, Math.round(lastClientX)),
        y: Math.max(0, Math.round(lastClientY)),
        docY: Math.max(0, Math.round(lastClientY + window.scrollY)),
      });
    };

    const onMove = (e: MouseEvent) => {
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      if (hGuideRef.current) {
        hGuideRef.current.style.transform = `translate3d(0, ${e.clientY}px, 0)`;
      }
      if (vGuideRef.current) {
        vGuideRef.current.style.transform = `translate3d(${e.clientX}px, 0, 0)`;
      }
      updateHud();
    };

    const onScroll = () => updateHud();

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Inner grid dimensions snapped inside outer mat frame (adapts seamlessly to mobile, tablet, laptop & TV)
  const outerInset = matSize.width >= 640 ? 16 : 6;
  const rulerPad = matSize.width >= 640 ? 28 : 20;
  const boardW = Math.max(200, matSize.width - outerInset * 2);
  const boardH = Math.max(400, matSize.height - outerInset * 2);

  // Snap inner ruled grid cleanly to exact multiples of SUB_PX (20px) so edges terminate flush!
  const rawInnerW = Math.max(100, boardW - rulerPad * 2);
  const rawInnerH = Math.max(200, boardH - rulerPad * 2);
  const gridW = Math.floor(rawInnerW / SUB_PX) * SUB_PX;
  const gridH = Math.floor(rawInnerH / SUB_PX) * SUB_PX;

  // Offset to center the snapped grid inside the board symmetrically
  const padX = Math.floor((boardW - gridW) / 2);
  const padY = rulerPad;

  const majorCols = Math.floor(gridW / STEP_PX);
  const majorRows = Math.floor(gridH / STEP_PX);

  const horizontalMarks = Array.from({ length: majorCols + 1 }, (_, i) => i);
  const verticalMarks = Array.from({ length: majorRows + 1 }, (_, i) => i);

  // True 45° diagonal length anchored cleanly in the upper section of the mat
  const diagLen = Math.min(gridW, 1200);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden select-none"
      style={{
        // Darker surrounding desk border outside the physical mat edge
        backgroundColor: 'rgba(0, 0, 0, 0.28)',
      }}
    >
      {/* Physical Self-Healing Cutting Mat Board bounded cleanly on ALL 4 sides */}
      <div
        className="relative mx-auto overflow-hidden rounded-xl border-2 shadow-2xl transition-colors duration-300"
        style={{
          marginTop: outerInset,
          marginBottom: outerInset,
          width: boardW,
          height: boardH,
          backgroundColor: 'var(--bg)',
          borderColor: 'var(--mat-ruler)',
        }}
      >
        {/* Snapped Inner Printed Grid Box (starts & ends flush inside perimeter rulers) */}
        <div
          className="relative border"
          style={{
            marginLeft: padX,
            marginTop: padY,
            width: gridW,
            height: gridH,
            borderColor: 'var(--mat-major)',
            backgroundImage: `
              linear-gradient(to right, var(--mat-major) 1px, transparent 1px),
              linear-gradient(to bottom, var(--mat-major) 1px, transparent 1px),
              linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
              linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
            `,
            backgroundSize: `${STEP_PX}px ${STEP_PX}px, ${STEP_PX}px ${STEP_PX}px, ${SUB_PX}px ${SUB_PX}px, ${SUB_PX}px ${SUB_PX}px`,
            backgroundPosition: '0 0',
          }}
        >
          {/* True 45° Protractor & Drafting Guides inside the grid */}
          {mode === 'PROTRACTOR' && (
            <svg
              width={gridW}
              height={gridH}
              className="absolute inset-0 pointer-events-none opacity-45"
            >
              {/* True 45° mitre lines from top-left and top-right corners */}
              <line
                x1={0}
                y1={0}
                x2={diagLen}
                y2={diagLen}
                stroke="var(--mat-major)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
              <line
                x1={gridW}
                y1={0}
                x2={gridW - diagLen}
                y2={diagLen}
                stroke="var(--mat-major)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
              {/* True circular protractor centered around the hero */}
              <circle
                cx={gridW / 2}
                cy={Math.min(440, gridH / 2)}
                r={240}
                fill="none"
                stroke="var(--mat-major)"
                strokeWidth="1"
                strokeDasharray="4 8"
              />
              <circle
                cx={gridW / 2}
                cy={Math.min(440, gridH / 2)}
                r={380}
                fill="none"
                stroke="var(--mat-minor)"
                strokeWidth="1"
              />
              {/* Bottom corner 45° registration lines closing at bottom end of mat */}
              <line
                x1={0}
                y1={gridH}
                x2={diagLen * 0.65}
                y2={Math.max(0, gridH - diagLen * 0.65)}
                stroke="var(--mat-major)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
              <line
                x1={gridW}
                y1={gridH}
                x2={Math.max(0, gridW - diagLen * 0.65)}
                y2={Math.max(0, gridH - diagLen * 0.65)}
                stroke="var(--mat-major)"
                strokeWidth="1"
                strokeDasharray="6 6"
              />
            </svg>
          )}

          {/* TOP Printed Ruler (0, 5, 10... ending cleanly at right grid boundary) */}
          {horizontalMarks.map((i) => (
            <div
              key={`top-${i}`}
              className="absolute top-0 flex flex-col items-center font-mono text-[9px]"
              style={{
                left: i * STEP_PX,
                transform: 'translate(-50%, -100%)',
                color: 'var(--mat-ruler)',
              }}
            >
              <span className="pb-1 leading-none">{i * 5}</span>
              <span className="h-2 w-px" style={{ backgroundColor: 'var(--mat-ruler)' }} />
            </div>
          ))}

          {/* BOTTOM Printed Ruler (mirrors top marks, cleanly closing bottom of mat!) */}
          {horizontalMarks.map((i) => (
            <div
              key={`bot-${i}`}
              className="absolute bottom-0 flex flex-col items-center font-mono text-[9px]"
              style={{
                left: i * STEP_PX,
                transform: 'translate(-50%, 100%)',
                color: 'var(--mat-ruler)',
              }}
            >
              <span className="h-2 w-px" style={{ backgroundColor: 'var(--mat-ruler)' }} />
              <span className="pt-1 leading-none">{i * 5}</span>
            </div>
          ))}

          {/* LEFT Printed Ruler (0 at top -> scrolls all the way down to bottom end of page!) */}
          {verticalMarks.map((i) => (
            <div
              key={`left-${i}`}
              className="absolute left-0 flex items-center font-mono text-[9px]"
              style={{
                top: i * STEP_PX,
                transform: 'translate(-100%, -50%)',
                color: 'var(--mat-ruler)',
              }}
            >
              <span className="pr-1.5 leading-none tabular-nums">{i * 5}</span>
              <span className="h-px w-2" style={{ backgroundColor: 'var(--mat-ruler)' }} />
            </div>
          ))}

          {/* RIGHT Printed Ruler (mirrors left ticks & ends cleanly on right edge of website!) */}
          {verticalMarks.map((i) => (
            <div
              key={`right-${i}`}
              className="absolute right-0 flex items-center font-mono text-[9px]"
              style={{
                top: i * STEP_PX,
                transform: 'translate(100%, -50%)',
                color: 'var(--mat-ruler)',
              }}
            >
              <span className="h-px w-2" style={{ backgroundColor: 'var(--mat-ruler)' }} />
              <span className="pl-1.5 leading-none tabular-nums opacity-70">{i * 5}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Fixed Interactive Cursor Alignment Crosshairs & Mat Coordinate Readout */}
      <div className="mat-laser-guides">
        <div
          ref={hGuideRef}
          className="fixed left-0 right-0 top-0 h-px opacity-25"
          style={{ borderTop: '1px dashed var(--accent)' }}
        />
        <div
          ref={vGuideRef}
          className="fixed bottom-0 left-0 top-0 w-px opacity-25"
          style={{ borderLeft: '1px dashed var(--accent)' }}
        />
      </div>

      <div
        className="fixed bottom-5 right-6 hidden sm:flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-[10px] backdrop-blur-sm shadow-sm"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--surface)',
          color: 'var(--ink)',
          opacity: 0.9,
        }}
      >
        <span style={{ color: 'var(--accent)' }}>
          {coords.x} × {coords.docY}
        </span>
      </div>
    </div>
  );
}
