"use client";

import { useEffectEvent, useLayoutEffect, useRef, useState, type PointerEvent } from "react";

export type ArchiveDialogPhase = "open" | "closing";

export function useArchiveDialog<Value, Panel extends HTMLElement>(
  value: Value | null | undefined,
  onClosed: (shown: Value, requested: boolean) => void,
) {
  const panelRef = useRef<Panel>(null);
  const input = value ?? null;
  const [state, setState] = useState({ input, shown: input, closing: false, requested: false, swapped: false });

  if (input !== state.input) {
    if (input !== null) {
      setState({ input, shown: input, closing: false, requested: false, swapped: state.shown !== null && !state.closing });
    } else {
      setState({ ...state, input, closing: state.shown !== null, requested: false });
    }
  }

  function requestClose() {
    setState((current) => current.shown === null || current.closing
      ? current
      : { ...current, closing: true, requested: true });
  }

  const finish = useEffectEvent(() => {
    if (!state.closing || state.shown === null) return;
    const panel = panelRef.current;
    if (panel instanceof HTMLDialogElement && panel.open) panel.close();
    setState({ input: state.input, shown: null, closing: false, requested: false, swapped: false });
    onClosed(state.shown, state.requested);
  });

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!state.closing) return;
    let cancelled = false;
    // Resolve styles so the opacity transition is registered even in the same frame as the close request.
    if (panel) void window.getComputedStyle(panel).opacity;
    const fades = panel?.getAnimations().filter((animation) =>
      "transitionProperty" in animation && animation.transitionProperty === "opacity") ?? [];
    void Promise.allSettled(fades.map((animation) => animation.finished)).then(() => {
      if (!cancelled) finish();
    });
    return () => { cancelled = true; };
  }, [state.closing]);

  const phase: ArchiveDialogPhase = state.closing ? "closing" : "open";
  return { panelRef, phase, rendered: state.shown, swapped: state.swapped, requestClose };
}

function isBackdrop(event: PointerEvent<HTMLDialogElement>) {
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom;
}

export function useArchiveBackdropDismiss(requestClose: () => void) {
  const pressedOutside = useRef(false);
  return {
    onPointerDown(event: PointerEvent<HTMLDialogElement>) {
      pressedOutside.current = !("closedBy" in event.currentTarget) && isBackdrop(event);
    },
    onPointerUp(event: PointerEvent<HTMLDialogElement>) {
      if (pressedOutside.current && isBackdrop(event)) requestClose();
      pressedOutside.current = false;
    },
  };
}
