import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Maximize2, X } from 'lucide-react';
import type { CadBlockSpan, ModelItem, SiteCopy } from '../types/portfolio';
import { sanitizeUrl } from '../lib/security';
import { DEFAULT_SITE_COPY } from '../data/defaultCopy';
import { DecryptedText } from './reactbits/DecryptedText';
import { SplitText } from './reactbits/SplitText';
import { SpotlightCard } from './reactbits/SpotlightCard';

function ObjThreeViewer({
  url,
  autoSpin = false,
}: {
  url: string;
  autoSpin?: boolean;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [inView, setInView] = useState(false);

  // Only spin/render frames continuously when scrolled inside the viewport
  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setInView(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !url) return;

    const width = container.clientWidth || 320;
    const height = container.clientHeight || 220;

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
    controls.autoRotate = autoSpin;
    controls.autoRotateSpeed = 1.4;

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
        camera.position.set(dist * 0.65, dist * 0.48, dist);
        camera.lookAt(0, 0, 0);
        controls.update();

        scene.add(obj);
        renderer.render(scene, camera);
        setStatus('ready');
      },
      undefined,
      () => {
        if (mounted) setStatus('error');
      }
    );

    let rafId = 0;
    let needsRender = true;
    const onControlChange = () => {
      needsRender = true;
    };
    controls.addEventListener('change', onControlChange);

    const animate = () => {
      if (inView && (autoSpin || needsRender)) {
        controls.update();
        renderer.render(scene, camera);
        needsRender = autoSpin;
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      needsRender = true;
    });
    ro.observe(container);

    return () => {
      mounted = false;
      controls.removeEventListener('change', onControlChange);
      ro.disconnect();
      cancelAnimationFrame(rafId);
      controls.dispose();
      renderer.dispose();
    };
  }, [url, autoSpin, inView]);

  return (
    <div className="relative h-full w-full">
      <div ref={mountRef} className="h-full w-full" />
      {status === 'loading' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[10px] opacity-55">
          Loading OBJ...
        </div>
      )}
      {status === 'error' && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[10px] text-red-400">
          Unable to load OBJ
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
      const custom = manualSpans[m.id];
      spanMap.set(m.id, custom || (idx === 0 ? 'hero' : 'compact'));
      return;
    }

    // Auto 12-col packing:
    // - 1 item: hero (6x2 or full)
    // - 2 items: hero (6x2) + wide (6x2 -> or 2x hero)
    // - 10 items: #1 hero (6x2), #2..#5 compact (3x1) x4, #6 & #7 wide (6x1) x2, #8 & #9 compact (3x1) x2, #10 wide (6x1)
    if (total === 1) {
      spanMap.set(m.id, 'hero');
    } else if (total === 2) {
      spanMap.set(m.id, 'hero');
    } else if (idx === 0) {
      spanMap.set(m.id, 'hero');
    } else if (total === 8 && idx >= 5) {
      spanMap.set(m.id, idx === 7 ? 'wide' : 'compact');
    } else if (total === 10) {
      if (idx <= 4) spanMap.set(m.id, 'compact');
      else if (idx === 5 || idx === 6) spanMap.set(m.id, 'wide');
      else if (idx === 7 || idx === 8) spanMap.set(m.id, 'compact');
      else spanMap.set(m.id, 'wide');
    } else if (idx <= 4) {
      spanMap.set(m.id, 'compact');
    } else if ((total - 5) % 4 === 2 && idx >= total - 2) {
      spanMap.set(m.id, 'wide');
    } else if ((total - 5) % 4 === 3 && idx === total - 1) {
      spanMap.set(m.id, 'wide');
    } else if ((total - 5) % 4 === 1 && idx === total - 1) {
      spanMap.set(m.id, 'wide');
    } else {
      spanMap.set(m.id, 'compact');
    }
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
  const [modalModel, setModalModel] = useState<ModelItem | null>(null);

  useEffect(() => {
    if (!modalModel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalModel(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalModel]);

  if (!models || !models.length) return null;

  const filtered =
    filter === 'all' ? models : models.filter((m) => normalizeFormat(m) === filter);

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
            {copy.hint} directly inside any model block, or expand any part into fullscreen inspection.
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
            CUTTING MAT // LIVE 3D CAD MODELS
          </span>
          <span>
            DISPLAYING {filtered.length} {filtered.length === 1 ? 'MODEL' : 'MODELS'} · GLB / GLTF / OBJ
          </span>
        </div>

        {/* Dense Multi-Ratio 3D Grid (Every single model renders visibly inside its block) */}
        <div className="grid grid-cols-2 auto-rows-[190px] gap-2.5 grid-flow-dense sm:grid-cols-4 sm:auto-rows-[205px] sm:gap-3 lg:grid-cols-12 lg:auto-rows-[225px] 2xl:auto-rows-[245px]">
          {orderedModels.map((m, idx) => {
            const role = spanMap.get(m.id) || 'compact';
            const fmt = normalizeFormat(m);
            const srcUrl = sanitizeUrl(m.fileUrl || m.url || '');
            const isObj = fmt === 'OBJ';
            const cadCode = `CAD-${String(idx + 1).padStart(2, '0')}`;

            const spanClass =
              role === 'tall'
                ? 'col-span-1 row-span-2 sm:col-span-2 sm:row-span-2 lg:col-span-3 lg:row-span-2'
                : role === 'hero'
                ? 'col-span-2 row-span-2 sm:col-span-4 sm:row-span-2 lg:col-span-6 lg:row-span-2'
                : role === 'wide'
                ? 'col-span-2 row-span-1 sm:col-span-4 sm:row-span-1 lg:col-span-6 lg:row-span-1'
                : 'col-span-1 row-span-1 sm:col-span-2 sm:row-span-1 lg:col-span-3 lg:row-span-1';

            // Wide horizontal split block (3D viewport left + specs right)
            if (role === 'wide') {
              return (
                <SpotlightCard
                  key={m.id}
                  cursorLabel="ORBIT"
                  className={`group p-2 transition-all duration-300 hover:border-[var(--accent)] ${spanClass}`}
                >
                  <div
                    className="grid h-full grid-cols-[125px_1fr] sm:grid-cols-[210px_1fr] gap-2.5 sm:gap-3 rounded-lg border p-2 transition-colors overflow-hidden"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'rgba(0, 0, 0, 0.2)',
                    }}
                  >
                    <div
                      className="relative h-full overflow-hidden rounded-md border"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'rgba(0, 0, 0, 0.25)',
                      }}
                    >
                      {srcUrl ? (
                        isObj ? (
                          <ObjThreeViewer key={srcUrl} url={srcUrl} autoSpin={false} />
                        ) : (
                          // @ts-ignore web component
                          <model-viewer
                            key={srcUrl}
                            src={srcUrl}
                            alt={m.title}
                            loading="lazy"
                            interaction-prompt="none"
                            camera-controls
                            environment-image="neutral"
                            shadow-intensity="0.8"
                            exposure="1.1"
                            style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
                          />
                        )
                      ) : (
                        <div className="flex h-full items-center justify-center font-mono text-[10px] opacity-50">
                          No 3D URL
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col justify-between min-w-0 py-0.5">
                      <div className="min-w-0">
                        <div className="flex items-center justify-between gap-2 font-mono text-[9px] sm:text-[10px] uppercase tracking-widest">
                          <span style={{ color: 'var(--accent)' }}>{cadCode}</span>
                          <span className="opacity-65">{fmt}</span>
                        </div>
                        <h4 className="mt-1 sm:mt-1.5 font-display text-sm sm:text-lg font-bold leading-snug line-clamp-2">
                          {m.title}
                        </h4>
                        <p
                          className="hidden sm:block mt-1 line-clamp-2 text-xs leading-relaxed"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {m.description || `${fmt} 3D CAD assembly ready for interactive orbit.`}
                        </p>
                      </div>

                      <div
                        className="mt-1 sm:mt-2 flex items-center justify-between gap-2 border-t pt-1 sm:pt-1.5 font-mono text-[9px] sm:text-[10px] uppercase tracking-wider"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <span className="opacity-60">Drag to Orbit</span>
                        <button
                          type="button"
                          onClick={() => setModalModel(m)}
                          className="inline-flex items-center gap-1 hover:underline"
                          style={{ color: 'var(--accent)' }}
                        >
                          <span>Expand</span>
                          <Maximize2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </SpotlightCard>
              );
            }

            // Full card with direct embedded 3D model (Hero 6×2, Tall 3×2, Compact 3×1)
            return (
              <SpotlightCard
                key={m.id}
                cursorLabel="ORBIT"
                className={`group relative p-1.5 transition-all duration-300 hover:border-[var(--accent)] ${spanClass}`}
              >
                <div
                  className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-lg border p-2.5 sm:p-3"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'rgba(0, 0, 0, 0.2)',
                  }}
                >
                  {/* Top Strip */}
                  <div className="relative z-10 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className="rounded-md bg-black/75 px-1.5 sm:px-2 py-0.5 font-mono text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--accent)' }}
                      >
                        {cadCode}
                      </span>
                      <span className="rounded-full bg-black/70 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-white/80">
                        {fmt}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setModalModel(m)}
                      aria-label={`Expand ${m.title}`}
                      className="inline-flex h-6 items-center gap-1 rounded-full border bg-black/60 px-2 font-mono text-[9px] uppercase opacity-75 hover:opacity-100 hover:text-[var(--accent)]"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <Maximize2 className="h-2.5 w-2.5" />
                      {role === 'hero' && <span className="hidden sm:inline">Expand</span>}
                    </button>
                  </div>

                  {/* Direct 3D Model Viewport */}
                  <div className="relative my-1 flex-1 min-h-0 w-full overflow-hidden">
                    {srcUrl ? (
                      isObj ? (
                        <ObjThreeViewer key={srcUrl} url={srcUrl} autoSpin={role === 'hero'} />
                      ) : (
                        // @ts-ignore web component
                        <model-viewer
                          key={srcUrl}
                          src={srcUrl}
                          alt={m.title}
                          loading="lazy"
                          interaction-prompt="none"
                          auto-rotate={role === 'hero' ? true : undefined}
                          camera-controls
                          environment-image="neutral"
                          shadow-intensity="0.8"
                          exposure="1.1"
                          style={{ width: '100%', height: '100%', backgroundColor: 'transparent' }}
                        />
                      )
                    ) : (
                      <div className="flex h-full items-center justify-center font-mono text-[10px] opacity-50">
                        No 3D URL
                      </div>
                    )}
                  </div>

                  {/* Bottom Title */}
                  <div className="relative z-10 flex items-end justify-between gap-2 pt-0.5">
                    <div className="min-w-0">
                      <h3
                        className={`font-display font-bold leading-tight truncate ${
                          role === 'hero' ? 'text-base sm:text-xl' : 'text-xs sm:text-sm'
                        }`}
                      >
                        {m.title}
                      </h3>
                      {role === 'hero' && m.description && (
                        <p className="mt-0.5 line-clamp-1 text-xs opacity-70">
                          {m.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </div>

      {/* Expanded Fullscreen Modal Viewer */}
      {modalModel &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setModalModel(null)}
          >
            {(() => {
              const fmt = normalizeFormat(modalModel);
              const url = sanitizeUrl(modalModel.fileUrl || modalModel.url || '');
              const idx = Math.max(0, orderedModels.findIndex((x) => x.id === modalModel.id));
              return (
                <div
                  className="relative h-[82vh] w-full max-w-5xl rounded-2xl border p-6 flex flex-col"
                  style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--accent)' }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                        {fmt} ASSEMBLY // CAD-{String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-display text-xl font-bold">{modalModel.title}</h3>
                    </div>
                    <button
                      onClick={() => setModalModel(null)}
                      aria-label="Close expanded viewer"
                      className="rounded-full border p-2"
                      style={{ borderColor: 'var(--border)' }}
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex-1 mt-3 rounded-xl overflow-hidden">
                    {url ? (
                      fmt === 'OBJ' ? (
                        <ObjThreeViewer key={`modal-${url}`} url={url} autoSpin />
                      ) : (
                        // @ts-ignore web component
                        <model-viewer
                          key={`modal-${url}`}
                          src={url}
                          alt={modalModel.title}
                          auto-rotate
                          camera-controls
                          environment-image="neutral"
                          exposure="1.1"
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
              );
            })()}
          </div>,
          document.body
        )}
    </section>
  );
}
