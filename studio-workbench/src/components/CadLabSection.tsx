import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, ChevronLeft, ChevronRight, Maximize2, X } from 'lucide-react';
import type { ModelItem, SiteCopy } from '../types/portfolio';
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

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    return () => {
      mounted = false;
      window.removeEventListener('resize', onResize);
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

interface CadLabSectionProps {
  models: ModelItem[];
  copy?: SiteCopy['lab'];
}

export function CadLabSection({ models, copy = DEFAULT_SITE_COPY.lab }: CadLabSectionProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [expanded]);

  if (!models || !models.length) return null;
  const active = models[activeIdx] || models[0];
  const srcUrl = sanitizeUrl(active.fileUrl || active.url || '');
  const lowerUrl = srcUrl.toLowerCase();
  const isGlbOrGltf = lowerUrl.includes('.glb') || lowerUrl.includes('.gltf');
  const isObj =
    !isGlbOrGltf &&
    (lowerUrl.includes('.obj') || (active.format || '').toLowerCase() === 'obj');

  const prev = () => setActiveIdx((i) => (i - 1 + models.length) % models.length);
  const next = () => setActiveIdx((i) => (i + 1) % models.length);

  return (
    <section
      id="lab"
      className="adaptive-section relative"
    >
      {/* Technical Divider Header */}
      <div
        className="mb-14 flex flex-wrap items-center justify-between gap-4 border-y py-3 font-mono text-[11px] uppercase tracking-widest opacity-70"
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
        </div>
        <div className="font-mono text-xs opacity-70">
          {copy.hint} · {models.length} Models
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <SpotlightCard className="lg:col-span-8 p-5 sm:p-7 flex flex-col justify-between" cursorLabel="ORBIT">
          <div className="flex items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest" style={{ color: 'var(--accent)' }}>
                {(active.format || 'GLB').toUpperCase()} FILE // {String(activeIdx + 1).padStart(2, '0')}
              </span>
              <h3 className="mt-0.5 font-display text-2xl font-bold">{active.title}</h3>
            </div>
            <button
              onClick={() => setExpanded(true)}
              className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Expand</span>
            </button>
          </div>

          <div
            className="relative my-4 h-[260px] sm:h-[360px] lg:h-[420px] w-full rounded-xl border overflow-hidden"
            style={{ borderColor: 'var(--border)', backgroundColor: 'transparent' }}
          >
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

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-sm max-w-xl" style={{ color: 'var(--ink-muted)' }}>
              {active.description || 'Interactive browser inspection.'}
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={prev}
                aria-label="Previous model"
                className="flex h-10 w-10 items-center justify-center rounded-full border opacity-80 hover:opacity-100"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={next}
                aria-label="Next model"
                className="flex h-10 w-10 items-center justify-center rounded-full border opacity-80 hover:opacity-100"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-alt)' }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </SpotlightCard>

        <div
          data-lenis-prevent
          className="lg:col-span-4 flex flex-col gap-2.5 max-h-[580px] overflow-y-auto pr-1"
        >
          {models.map((m, idx) => {
            const isSel = idx === activeIdx;
            return (
              <button
                key={m.id}
                onClick={() => setActiveIdx(idx)}
                className="flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all"
                style={{
                  backgroundColor: isSel ? 'var(--surface-alt)' : 'var(--surface)',
                  borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: 'var(--border)',
                      color: isSel ? 'var(--accent)' : 'var(--ink-muted)',
                    }}
                  >
                    <Box className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-display text-sm font-bold">{m.title}</div>
                    <div className="truncate font-mono text-[11px] opacity-60">
                      {m.description || '3D Model'}
                    </div>
                  </div>
                </div>
                <span
                  className="shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase"
                  style={{
                    borderColor: isSel ? 'var(--accent)' : 'var(--border)',
                    color: isSel ? 'var(--accent)' : 'var(--ink-muted)',
                  }}
                >
                  {(m.format || 'GLB').toUpperCase()}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {expanded &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4"
            onClick={() => setExpanded(false)}
          >
            <div
              className="relative h-[82vh] w-full max-w-5xl rounded-2xl border p-6 flex flex-col"
              style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b" style={{ borderColor: 'var(--border)' }}>
                <h3 className="font-display text-xl font-bold">{active.title}</h3>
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
                {isObj ? (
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
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
