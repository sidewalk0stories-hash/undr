'use client';
import { useCallback, useRef, useState } from 'react';

const LIMIT = 100;
const TYPING_PAUSE = 800;

/**
 * Cronologia per annulla e ripristina.
 * - 'commit': un passo nella cronologia (per esempio quando lasci un'opera trascinata).
 * - 'live': aggiorna lo schermo senza creare un passo (durante il trascinamento).
 * - 'typing': come live, ma dopo una pausa di scrittura diventa un passo unico.
 */
export function useHistory<T>(initial: T) {
  const [state, setState] = useState<{ past: T[]; present: T; future: T[] }>({ past: [], present: initial, future: [] });
  const base = useRef<T | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const commitPending = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setState((s) => {
      if (base.current === null) return s;
      const before = base.current;
      base.current = null;
      if (before === s.present) return s;
      return { past: [...s.past, before].slice(-LIMIT), present: s.present, future: [] };
    });
  }, []);

  const change = useCallback(
    (next: T, mode: 'commit' | 'live' | 'typing' = 'commit') => {
      setState((s) => {
        if (base.current === null) base.current = s.present;
        return { ...s, present: next };
      });
      if (mode === 'commit') commitPending();
      else if (mode === 'typing') {
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(commitPending, TYPING_PAUSE);
      }
    },
    [commitPending],
  );

  /** Sostituisce tutto senza cronologia (per esempio dopo aver caricato dal database). */
  const reset = useCallback((value: T) => {
    if (timer.current) clearTimeout(timer.current);
    base.current = null;
    setState({ past: [], present: value, future: [] });
  }, []);

  const undo = useCallback(() => {
    commitPending();
    setState((s) => (s.past.length ? { past: s.past.slice(0, -1), present: s.past[s.past.length - 1], future: [s.present, ...s.future] } : s));
  }, [commitPending]);

  const redo = useCallback(() => {
    setState((s) => (s.future.length ? { past: [...s.past, s.present], present: s.future[0], future: s.future.slice(1) } : s));
  }, []);

  return { value: state.present, change, reset, undo, redo, canUndo: state.past.length > 0 || base.current !== null, canRedo: state.future.length > 0 };
}
