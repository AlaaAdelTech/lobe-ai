/**
 * @file src/features/library/hooks/useResizablePane.ts
 * @description Smooth pointer-driven drag-to-resize hook with snap-to-collapse and RTL/LTR awareness.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { computeResizablePaneState } from '../libraryLogic';

interface UseResizablePaneOptions {
  width: number;
  collapsed: boolean;
  onWidthChange: (width: number) => void;
  onCollapsedChange: (collapsed: boolean) => void;
  side: 'inline-start' | 'inline-end';
  isRtl: boolean;
  minWidth: number;
  maxWidth: number;
  defaultWidth: number;
  collapseThreshold?: number;
}

export function useResizablePane({
  width,
  collapsed,
  onWidthChange,
  onCollapsedChange,
  side,
  isRtl,
  minWidth,
  maxWidth,
  defaultWidth,
  collapseThreshold = 128,
}: UseResizablePaneOptions) {
  const [isDragging, setIsDragging] = useState(false);
  const startXRef = useRef(0);
  const startWidthRef = useRef(width);
  const rafRef = useRef<number | null>(null);
  const latestStateRef = useRef({ width, collapsed });

  latestStateRef.current = { width, collapsed };

  useEffect(() => {
    if (!isDragging) return;

    const prevCursor = document.body.style.cursor;
    const prevUserSelect = document.body.style.userSelect;
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const handlePointerMove = (event: PointerEvent) => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        const deltaX = event.clientX - startXRef.current;
        const next = computeResizablePaneState({
          startWidth: startWidthRef.current,
          deltaX,
          side,
          isRtl,
          minWidth,
          maxWidth,
          collapseThreshold,
        });

        if (next.shouldCollapse) {
          if (!latestStateRef.current.collapsed) {
            onCollapsedChange(true);
          }
        } else {
          if (latestStateRef.current.collapsed) {
            onCollapsedChange(false);
          }
          if (next.width !== latestStateRef.current.width) {
            onWidthChange(next.width);
          }
        }
      });
    };

    const stopDragging = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', stopDragging);
    window.addEventListener('pointercancel', stopDragging);

    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopDragging);
      window.removeEventListener('pointercancel', stopDragging);
    };
  }, [
    isDragging,
    side,
    isRtl,
    minWidth,
    maxWidth,
    collapseThreshold,
    onWidthChange,
    onCollapsedChange,
  ]);

  const startResize = useCallback(
    (event: React.PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore browsers/synthetic events that disallow capture
      }
      startXRef.current = event.clientX;
      startWidthRef.current = collapsed ? 40 : width;
      setIsDragging(true);
    },
    [collapsed, width]
  );

  const resetWidth = useCallback(() => {
    onCollapsedChange(false);
    onWidthChange(defaultWidth);
  }, [defaultWidth, onCollapsedChange, onWidthChange]);

  const toggleCollapse = useCallback(() => {
    onCollapsedChange(!collapsed);
  }, [collapsed, onCollapsedChange]);

  return {
    isDragging,
    startResize,
    resetWidth,
    toggleCollapse,
  };
}
