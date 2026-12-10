import { useEffect, useRef, useState } from 'react';

interface DragSession {
  id: string;
  label: string;
  button: number;
  startX: number;
  startY: number;
  active: boolean;
}

export interface DragReorderState {
  draggingId: string | null;
  overId: string | null;
  ghost: { x: number; y: number; label: string } | null;
  startDrag: (e: React.MouseEvent, id: string, label: string) => void;
  consumeDragClick: () => boolean;
}

export function useDragReorder(
  scope: string,
  onReorder: (fromId: string, toId: string) => void
): DragReorderState {
  const sessionRef = useRef<DragSession | null>(null);
  const suppressContextRef = useRef(false);
  const suppressClickRef = useRef(false);
  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const overIdRef = useRef<string | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number; label: string } | null>(null);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const s = sessionRef.current;
      if (!s) return;

      if (!s.active) {
        if (Math.hypot(e.clientX - s.startX, e.clientY - s.startY) < 6) return;
        s.active = true;
        suppressClickRef.current = true;
        if (s.button === 2) suppressContextRef.current = true;
        setDraggingId(s.id);
      }

      setGhost({ x: e.clientX, y: e.clientY, label: s.label });

      const hits = document.elementsFromPoint(e.clientX, e.clientY);
      let foundId: string | null = null;
      for (const el of hits) {
        const dropEl = (el as HTMLElement).closest?.(
          `[data-drag-scope="${scope}"][data-drag-id]`
        ) as HTMLElement | null;
        if (dropEl) {
          foundId = dropEl.getAttribute('data-drag-id');
          break;
        }
      }
      overIdRef.current = foundId;
      setOverId(foundId);
    };

    const onUp = () => {
      const s = sessionRef.current;
      if (!s) return;
      const targetId = overIdRef.current;
      const wasActive = s.active;
      const srcId = s.id;
      const btn = s.button;

      sessionRef.current = null;
      overIdRef.current = null;
      setDraggingId(null);
      setOverId(null);
      setGhost(null);

      if (wasActive && targetId && targetId !== srcId) {
        onReorderRef.current(srcId, targetId);
      }

      if (wasActive && btn === 2) {
        window.setTimeout(() => {
          suppressContextRef.current = false;
        }, 80);
      }
      if (wasActive) {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 60);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (
        suppressContextRef.current ||
        (sessionRef.current && sessionRef.current.button === 2)
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('mouseup', onUp);
    window.addEventListener('contextmenu', onContextMenu, true);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('contextmenu', onContextMenu, true);
    };
  }, [scope]);

  const startDrag = (e: React.MouseEvent, id: string, label: string) => {
    if (e.button !== 0 && e.button !== 2) return;
    // Do not intercept clicks inside form controls or action buttons
    const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'option') return;

    sessionRef.current = {
      id,
      label,
      button: e.button,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
    };
  };

  const consumeDragClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return true;
    }
    return false;
  };

  return { draggingId, overId, ghost, startDrag, consumeDragClick };
}
