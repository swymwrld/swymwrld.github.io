import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Layers,
  Maximize2,
  X,
} from 'lucide-react';
import type { CadBlockSpan, ModelItem, SiteCopy } from '../types/portfolio';
import { sanitizeUrl } from '../lib/security';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';
import { SpotlightCard } from './reactbits/SpotlightCard';

function ObjThreeViewer({ url }: { url: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !url) return;

    const width = container.clientWidth || 400;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.01, 2000);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    container.replaceChildren();
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const dir1 = new THREE.DirectionalLight(0xffffff, 1.2);
    dir1.position.set(5, 10, 7);
    const dir2 = new THREE.DirectionalLight(0x38bdf8, 0.55);
    dir2.position.set(-6, -4, -6);
    scene.add(ambient, dir1, dir2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.6;

    const loader = new OBJLoader();
    let mounted = true;
    loader.load(
      url,
      (obj) => {
        if (!mounted) return;
        obj.traverse((child: any) => {
          if (child.isMesh) {
            child.material = new THREE.MeshStandardMaterial({
              color: 0xd1d5db,
              metalness: 0.45,
              roughness: 0.35,
            });
          }
        });

        const box = new THREE.Box3().setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        obj.position.sub(center);

        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const fov = camera.fov * (Math.PI / 180);
        const dist = ((maxDim / 2) / Math.tan(fov / 2)) * 1.65;
        camera.position.set(dist * 0.6, dist * 0.45, dist);
        camera.lookAt(0, 0, 0);
        controls.update();

        scene.add(obj);
        setStatus('ready');
      },
      undefined,
      () => {
        if (mounted) setStatus('error');
      }
    );

    let rafId = 0;
    const animate = () => {
      controls.update();
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    return () => {
      mounted = false;
      ro.disconnect();
      cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    };
  }, [url]);

  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="h-full w-full" />
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs opacity-60">
          Loading OBJ geometry...
        </div>
      )}
      {status === 'error' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-xs text-red-400">
          Unable to load OBJ mesh
        </div>
      )}
    </div>
  );
}

type FormatFilter = 'all' | 'GLB' | 'GLTF' | 'OBJ';

export function normalizeFormat(m: ModelItem): 'GLB' | 'GLTF' | 'OBJ' {
  const url = (m.fileUrl || m.url || '').toLowerCase();
  if (url.includes('.gltf')) return 'GLTF';
  if (url.includes('.glb')) return 'GLB';
  if (url.includes('.obj')) return 'OBJ';
  const f = (m.format || '').toUpperCase();
  if (f === 'GLTF') return 'GLTF';
  if (f === 'OBJ') return 'OBJ';
  return 'GLB';
}

export function computeCadBoardLayout(
  filtered: ModelItem[],
  layoutMode: 'auto' | 'manual' = 'auto',
  manualSpans: Record<string, CadBlockSpan> = {}
): { orderedModels: ModelItem[]; spanMap: Map<string, CadBlockSpan> } {
  const spanMap = new Map<string, CadBlockSpan>();
  const total = filtered.length;

  filtered.forEach((m, idx) => {
    if (layoutMode === 'manual') {
      spanMap.set(m.id, manualSpans[m.id] || 'compact');
      return;
    }
    let wide = false;
    if (total <= 2) wide = true;
    else if (total > 4 && (total - 4) % 4 === 2 && idx >= total - 2) wide = true;
    else if (total > 4 && (total - 4) % 4 === 3 && idx === total - 1) wide = true;
    spanMap.set(m.id, wide ? 'wide' : 'compact');
  });

  return { orderedModels: filtered, spanMap };
}

interface CadLabSectionProps {
  models: ModelItem[];
  copy?: SiteCopy['lab'];
  layoutMode?: 'auto' | 'manual';
  manualSpans?: Record<string, CadBlockSpan>;
}

export function CadLabSection({
  models,
  copy = DEFAULT_SITE_COPY.lab,
  layoutMode = 'auto',
  manualSpans = {},
}: CadLabSectionProps) {
  const [filter, setFilter] = useState<FormatFilter>('all');
  const [activeId, setActiveId] = useState<string>(() => models[0]?.id || '');
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (models[0]?.id) {
      setActiveId((cur) => (models.some((m) => m.id === cur) ? cur : models[0].id));
    }
  }, [models]);

  useEffect(() => {
    if (layoutMode === 'manual' && models[0]?.id) {
      setActiveId(models[0].id);
    }
  }, [layoutMode, models[0]?.id]);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  if (!models || !models.length) return null;

  const filtered =
    filter === 'all' ? models : models.filter((m) => normalizeFormat(m) === filter);

  const activeIndex = Math.max(
    0,
    filtered.findIndex((m) => m.id === activeId)
  );
  const active = filtered[activeIndex] || filtered[0] || models[0];
  const srcUrl = sanitizeUrl(active.fileUrl || active.url || '');
  const activeFmt = normalizeFormat(active);
  const isObj = activeFmt === 'OBJ';

  const prev = () => {
    const nextIdx = (activeIndex - 1 + filtered.length) % filtered.length;
    setActiveId(filtered[nextIdx].id);
  };
  const next = () => {
    const nextIdx = (activeIndex + 1) % filtered.length;
    setActiveId(filtered[nextIdx].id);
  };

  const { orderedModels, spanMap } = computeCadBoardLayout(
    filtered,
    layoutMode,
    manualSpans
  );

  return (
    <section
      id="lab"
      className="adaptive-section relative"
    >
      {/* Technical Divider Header */}
      <div
        className="mb-12 flex flex-wrap items-center justify-between gap-4 border-y py-3 font-mono text-[11px] uppercase tracking-widest opacity-70"
        style={{ borderColor: 'var(--border)' }}
      >
        <span>{copy.dividerLeft}</span>
        <span>{copy.dividerRight}</span>
      </div>

      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
            <DecryptedText text={copy.eyebrow} />
          </span>
          <SplitText
            as="h2"
            text={copy.heading}
            className="mt-2 font-display text-3xl sm:text-5xl font-bold"
          />
          <p className="mt-2 text-sm opacity-75 max-w-xl">
            {copy.hint} · Click any specimen tile on the mat to load it live into the 3D stage.
          </p>
        </div>

        {/* Format Filter Pills (Matching Selected Cuts) */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-full border p-1.5"
          style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
        >
          {(
            [
              { id: 'all', label: `All (${models.length})` },
              { id: 'GLB', label: 'GLB' },
              { id: 'GLTF', label: 'GLTF' },
              { id: 'OBJ', label: 'OBJ' },
            ] as { id: FormatFilter; label: string }[]
          ).map((tab) => {
            const isActive = filter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className="rounded-full px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-all"
                style={{
                  backgroundColor: isActive ? 'var(--accent)' : 'transparent',
                  color: isActive ? 'var(--accent-text)' : 'var(--ink-muted)',
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Cutting-Mat Specimen Board (Matching Selected Cuts) */}
      <div
        className="relative rounded-2xl border p-3 sm:p-4"
        style={{
          borderColor: 'var(--mat-ruler)',
          backgroundColor: 'rgba(0, 0, 0, 0.16)',
          backgroundImage: `
            linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
            linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
          `,
          backgroundSize: '24px 24px',
        }}
      >
        {/* Corner Cutting-Mat Registration Crosshairs */}
        <span className="pointer-events-none absolute -top-2 -left-2 font-mono text-xs leading-none" style={{ color: 'var(--mat-ruler)' }}>+</span>
        <span className="pointer-events-none absolute -top-2 -right-2 font-mono text-xs leading-none" style={{ color: 'var(--mat-ruler)' }}>+</span>
        <span className="pointer-events-none absolute -bottom-2 -left-2 font-mono text-xs leading-none" style={{ color: 'var(--mat-ruler)' }}>+</span>
        <span className="pointer-events-none absolute -bottom-2 -right-2 font-mono text-xs leading-none" style={{ color: 'var(--mat-ruler)' }}>+</span>

        {/* Tray Header Strip */}
        <div
          className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b px-1 pb-2.5 font-mono text-[10px] uppercase tracking-widest"
          style={{ borderColor: 'var(--border)', color: 'var(--ink-muted)' }}
        >
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
            CUTTING MAT // 3D CAD SPECIMENS
          </span>
          <span>
            DISPLAYING {filtered.length} {filtered.length === 1 ? 'MODEL' : 'MODELS'} · GLB / GLTF / OBJ
          </span>
        </div>

        {/* Dense Multi-Ratio Cutting-Mat Grid (Mobile 2-col -> Tablet 4-col -> Desktop/TV 12-col) */}
        <div className="grid grid-cols-2 auto-rows-[160px] gap-2.5 grid-flow-dense sm:grid-cols-4 sm:auto-rows-[185px] sm:gap-3 lg:grid-cols-12 lg:auto-rows-[215px] 2xl:auto-rows-[235px]">
          {/* Lead 6×2 Interactive 3D Viewport Block */}
          <SpotlightCard
            cursorLabel="ORBIT"
            className="col-span-2 row-span-2 sm:col-span-4 sm:row-span-2 lg:col-span-6 lg:row-span-2 p-2.5 sm:p-3"
          >
            <div
              className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border p-3 sm:p-4"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'rgba(0, 0, 0, 0.22)',
              }}
            >
              {/* Top Spec Strip */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="rounded-md bg-black/75 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--accent)' }}
                  >
                    CAD-{String(activeIndex + 1).padStart(2, '0')}
                  </span>
                  <span className="rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/85">
                    {activeFmt}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={prev}
                    aria-label="Previous model"
                    className="flex h-7 w-7 items-center justify-center rounded-full border bg-black/60 opacity-80 hover:opacity-100"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={next}
                    aria-label="Next model"
                    className="flex h-7 w-7 items-center justify-center rounded-full border bg-black/60 opacity-80 hover:opacity-100"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setExpanded(true)}
                    aria-label="Expand 3D viewer"
                    className="inline-flex h-7 items-center gap-1 rounded-full border bg-black/60 px-2.5 font-mono text-[10px] uppercase opacity-85 hover:opacity-100"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span className="hidden sm:inline">Expand</span>
                  </button>
                </div>
              </div>

              {/* Live 3D Stage */}
              <div className="relative my-1 flex-1 min-h-0 w-full overflow-hidden">
                {srcUrl ? (
                  isObj ? (
                    <ObjThreeViewer key={srcUrl} url={srcUrl} />
                  ) : (
                    // @ts-ignore web component
                    <model-viewer
                      key={srcUrl}
                      src={srcUrl}
                      alt={active.title}
                      auto-rotate
                      camera-controls
                      shadow-intensity="1"
                      exposure="1.05"
                      style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
                    />
                  )
                ) : (
                  <div className="flex h-full items-center justify-center font-mono text-xs opacity-50">
                    No 3D file URL attached
                  </div>
                )}
              </div>

              {/* Bottom Title Overlay */}
              <div className="relative z-10 flex items-end justify-between gap-3 pt-1">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-widest opacity-65">
                    LIVE 3D STAGE · DRAG TO ORBIT
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold truncate">
                    {active.title}
                  </h3>
                  {active.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs opacity-70">
                      {active.description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </SpotlightCard>

          {/* CAD Specimen Cards Grid */}
          {orderedModels.map((m, idx) => {
            const isSel = m.id === active.id;
            const fmt = normalizeFormat(m);
            const wide = spanMap.get(m.id) === 'wide';
            const cadCode = `CAD-${String(idx + 1).padStart(2, '0')}`;

            const spanClass = wide
              ? 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-6 lg:row-span-1'
              : 'col-span-1 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-3 lg:row-span-1';

            if (wide) {
              return (
                <SpotlightCard
                  key={m.id}
                  onClick={() => setActiveId(m.id)}
                  cursorLabel="INSPECT"
                  className={`group cursor-pointer p-2.5 transition-all duration-300 hover:-translate-y-0.5 ${spanClass}`}
                >
                  <div
                    className="relative grid h-full grid-cols-[74px_1fr] sm:grid-cols-[165px_1fr] gap-2.5 sm:gap-3 rounded-lg border p-2 sm:p-2.5 transition-colors overflow-hidden"
                    style={{
                      borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                      backgroundColor: isSel ? 'var(--surface-alt)' : 'rgba(0, 0, 0, 0.14)',
                    }}
                  >
                    {/* Blueprint Specimen Preview Box */}
                    <div
                      className="relative flex h-full items-center justify-center overflow-hidden rounded-md border"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'rgba(0, 0, 0, 0.25)',
                        backgroundImage: `
                          linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
                          linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
                        `,
                        backgroundSize: '14px 14px',
                      }}
                    >
                      {fmt === 'OBJ' ? (
                        <Cpu
                          className="h-6 w-6 sm:h-8 sm:w-8 transition-transform duration-300 group-hover:scale-110"
                          style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                        />
                      ) : fmt === 'GLTF' ? (
                        <Layers
                          className="h-6 w-6 sm:h-8 sm:w-8 transition-transform duration-300 group-hover:scale-110"
                          style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                        />
                      ) : (
                        <Box
                          className="h-6 w-6 sm:h-8 sm:w-8 transition-transform duration-300 group-hover:scale-110"
                          style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                        />
                      )}
                      <span
                        className="absolute bottom-1.5 left-1.5 font-mono text-[8px] sm:text-[9px] uppercase tracking-wider opacity-75"
                        style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                      >
                        {fmt}
                      </span>
                    </div>

                    {/* Metadata Column */}
                    <div className="flex flex-col justify-between min-w-0 py-0.5">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-widest">
                          <span style={{ color: 'var(--accent)' }}>{cadCode}</span>
                          <span className="opacity-65 whitespace-nowrap">{isSel ? '● ACTIVE' : fmt}</span>
                        </div>
                        <h4 className="mt-1 sm:mt-1.5 font-display text-sm sm:text-lg font-bold leading-snug line-clamp-2">
                          {m.title}
                        </h4>
                        <p
                          className="hidden sm:block mt-1 line-clamp-2 text-xs leading-relaxed"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {m.description || '3D CAD assembly ready for interactive orbit.'}
                        </p>
                      </div>

                      <div
                        className="mt-1 sm:mt-2 flex items-center justify-between gap-2 border-t pt-1 sm:pt-1.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider opacity-80 whitespace-nowrap"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span className="hidden sm:inline">{isSel ? 'Viewing on Stage' : 'Load to Stage'}</span>
                        <span className="sm:hidden">{isSel ? 'Active Stage' : 'Load Model'}</span>
                        <span style={{ color: 'var(--accent)' }}>Inspect ↗</span>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              );
            }

            // Compact 3×1 Cutting-Mat Specimen Card
            return (
              <SpotlightCard
                key={m.id}
                onClick={() => setActiveId(m.id)}
                cursorLabel="INSPECT"
                className={`group relative cursor-pointer p-1.5 transition-all duration-300 hover:-translate-y-0.5 ${spanClass}`}
              >
                <div
                  className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border p-3 transition-colors"
                  style={{
                    borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                    backgroundColor: isSel ? 'var(--surface-alt)' : 'rgba(0, 0, 0, 0.16)',
                    backgroundImage: `
                      linear-gradient(to right, var(--mat-minor) 1px, transparent 1px),
                      linear-gradient(to bottom, var(--mat-minor) 1px, transparent 1px)
                    `,
                    backgroundSize: '18px 18px',
                  }}
                >
                  {/* Cutting-Mat Corner Ticks */}
                  <div className="pointer-events-none absolute inset-2">
                    <span
                      className="absolute left-0 top-0 h-2 w-2 border-l border-t opacity-45"
                      style={{ borderColor: 'var(--accent)' }}
                    />
                    <span
                      className="absolute right-0 top-0 h-2 w-2 border-r border-t opacity-45"
                      style={{ borderColor: 'var(--accent)' }}
                    />
                  </div>

                  {/* Top Strip: Specimen Index + Format Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-md bg-black/70 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--accent)' }}
                    >
                      {cadCode}
                    </span>
                    <span
                      className="rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider"
                      style={{
                        borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                        color: isSel ? 'var(--accent)' : 'var(--ink-muted)',
                      }}
                    >
                      {isSel ? '● LIVE' : fmt}
                    </span>
                  </div>

                  {/* Centered Blueprint Icon */}
                  <div className="flex items-center justify-center py-2">
                    {fmt === 'OBJ' ? (
                      <Cpu
                        className="h-7 w-7 transition-transform duration-300 group-hover:scale-110"
                        style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                      />
                    ) : fmt === 'GLTF' ? (
                      <Layers
                        className="h-7 w-7 transition-transform duration-300 group-hover:scale-110"
                        style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                      />
                    ) : (
                      <Box
                        className="h-7 w-7 transition-transform duration-300 group-hover:scale-110"
                        style={{ color: isSel ? 'var(--accent)' : 'var(--ink-muted)' }}
                      />
                    )}
                  </div>

                  {/* Bottom Metadata */}
                  <div>
                    <h4 className="font-display text-sm sm:text-base font-bold leading-tight line-clamp-1">
                      {m.title}
                    </h4>
                    <p
                      className="mt-0.5 font-mono text-[10px] truncate opacity-65"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {m.description || `${fmt} Assembly`}
                    </p>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>

      {/* Expanded Fullscreen Modal Viewer */}
      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setExpanded(false)}
          >
            <div
              className="relative h-[82vh] w-full max-w-5xl rounded-2xl border p-6 flex flex-col"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                    {activeFmt} ASSEMBLY // CAD-{String(activeIndex + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-display text-xl font-bold">{active.title}</h3>
                </div>
                <button
                  onClick={() => setExpanded(false)}
                  aria-label="Close expanded viewer"
                  className="rounded-full border p-2"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 mt-3 rounded-xl overflow-hidden">
                {srcUrl ? (
                  isObj ? (
                    <ObjThreeViewer key={`modal-${srcUrl}`} url={srcUrl} />
                  ) : (
                    // @ts-ignore web component
                    <model-viewer
                      key={`modal-${srcUrl}`}
                      src={srcUrl}
                      alt={active.title}
                      auto-rotate
                      camera-controls
                      style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
                    />
                  )
                ) : (
                  <div className="flex h-full items-center justify-center font-mono text-xs opacity-60">
                    No 3D source configured
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
