"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { dealLineKey, MAX_LINE_QUANTITY, productLineKey, quoteSelection } from "@/lib/pricing";
import type { Fulfillment, Quote, SelectionLine } from "@/lib/types";
import { useSiteData } from "./site-data";

const STORAGE_KEY = "jb_selection_v1";
const MAX_AGE_MS = 1000 * 60 * 60 * 24;

export type NeedTarget = { kind: "product" | "deal"; id: string; optionId?: string | null; name: string };

type State = {
  lines: SelectionLine[];
  skipped: string[];
  branchId: string | null;
  fulfillment: Fulfillment | null;
  hydrated: boolean;
};

type Action =
  | { type: "hydrate"; state: Partial<State> }
  | { type: "need"; line: SelectionLine }
  | { type: "remove"; key: string }
  | { type: "quantity"; key: string; quantity: number }
  | { type: "skip"; key: string }
  | { type: "clear" }
  | { type: "branch"; branchId: string | null }
  | { type: "fulfillment"; fulfillment: Fulfillment | null };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "hydrate":
      return { ...state, ...action.state, hydrated: true };
    case "need": {
      const exists = state.lines.some((l) => l.key === action.line.key);
      return {
        ...state,
        skipped: state.skipped.filter((k) => k !== action.line.key),
        lines: exists ? state.lines : [...state.lines, action.line],
      };
    }
    case "remove":
      return { ...state, lines: state.lines.filter((l) => l.key !== action.key) };
    case "quantity": {
      if (action.quantity < 1) return { ...state, lines: state.lines.filter((l) => l.key !== action.key) };
      const q = Math.min(MAX_LINE_QUANTITY, Math.trunc(action.quantity));
      return { ...state, lines: state.lines.map((l) => (l.key === action.key ? { ...l, quantity: q } : l)) };
    }
    case "skip": {
      const skipped = state.skipped.includes(action.key)
        ? state.skipped.filter((k) => k !== action.key)
        : [...state.skipped, action.key];
      return { ...state, skipped };
    }
    case "clear":
      return { ...state, lines: [], skipped: [] };
    case "branch":
      return { ...state, branchId: action.branchId };
    case "fulfillment":
      return { ...state, fulfillment: action.fulfillment };
  }
}

export type Toast = { id: number; message: string; tone: "added" | "removed" | "info" };

type SelectionContextValue = {
  lines: SelectionLine[];
  hydrated: boolean;
  quote: Quote;
  count: number;
  branchId: string | null;
  fulfillment: Fulfillment | null;
  panelOpen: boolean;
  toast: Toast | null;
  pulse: number;
  keyFor: (target: Pick<NeedTarget, "kind" | "id" | "optionId">) => string;
  quantityOf: (key: string) => number;
  isSkipped: (key: string) => boolean;
  need: (target: NeedTarget) => void;
  dontNeed: (target: NeedTarget) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
  setBranch: (branchId: string | null) => void;
  setFulfillment: (fulfillment: Fulfillment | null) => void;
  setPanelOpen: (open: boolean) => void;
};

const SelectionContext = createContext<SelectionContextValue | null>(null);

export function SelectionProvider({ children }: { children: React.ReactNode }) {
  const { menu, settings, productById, dealById } = useSiteData();
  const [state, dispatch] = useReducer(reducer, {
    lines: [],
    skipped: [],
    branchId: null,
    fulfillment: null,
    hydrated: false,
  });
  const [panelOpen, setPanelOpen] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [pulse, setPulse] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let restored: Partial<State> = {};
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { lines?: SelectionLine[]; branchId?: string; fulfillment?: Fulfillment; savedAt?: number };
        if (parsed.savedAt && Date.now() - parsed.savedAt < MAX_AGE_MS) {
          restored = {
            lines: (parsed.lines ?? []).filter((l) =>
              l.kind === "product" ? productById.has(l.id) : dealById.has(l.id),
            ),
            branchId: parsed.branchId ?? null,
            fulfillment: parsed.fulfillment ?? null,
          };
        }
      }
    } catch {
      // Corrupt storage is ignored; the visitor simply starts fresh.
    }
    dispatch({ type: "hydrate", state: restored });
  }, [productById, dealById]);

  useEffect(() => {
    if (!state.hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lines: state.lines, branchId: state.branchId, fulfillment: state.fulfillment, savedAt: Date.now() }),
      );
    } catch {
      // Private browsing / full storage: selection still works for this page view.
    }
  }, [state.lines, state.branchId, state.fulfillment, state.hydrated]);

  const showToast = useCallback((message: string, tone: Toast["tone"]) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), message, tone });
    toastTimer.current = setTimeout(() => setToast(null), 2600);
  }, []);

  const keyFor = useCallback(
    (t: Pick<NeedTarget, "kind" | "id" | "optionId">) =>
      t.kind === "deal" ? dealLineKey(t.id) : productLineKey(t.id, t.optionId),
    [],
  );

  const need = useCallback(
    (t: NeedTarget) => {
      const key = keyFor(t);
      const already = state.lines.some((l) => l.key === key);
      if (already) {
        showToast(`${t.name} is already in your selection`, "info");
        return;
      }
      dispatch({ type: "need", line: { key, kind: t.kind, id: t.id, optionId: t.optionId ?? null, quantity: 1 } });
      setPulse((p) => p + 1);
      showToast(`${t.name} added to your selection`, "added");
    },
    [keyFor, showToast, state.lines],
  );

  const dontNeed = useCallback(
    (t: NeedTarget) => {
      const key = keyFor(t);
      if (state.lines.some((l) => l.key === key)) {
        dispatch({ type: "remove", key });
        if (!state.skipped.includes(key)) dispatch({ type: "skip", key });
        showToast(`${t.name} removed from your selection`, "removed");
      } else {
        dispatch({ type: "skip", key });
      }
    },
    [keyFor, showToast, state.lines, state.skipped],
  );

  const quote = useMemo(
    () =>
      quoteSelection(state.lines, menu, {
        fulfillment: state.fulfillment,
        deliveryFee: settings.deliveryFee,
        freeDeliveryMinimum: settings.freeDeliveryMinimum,
        minimumOrderAmount: settings.minimumOrderAmount,
      }),
    [state.lines, state.fulfillment, menu, settings],
  );

  const value: SelectionContextValue = {
    lines: state.lines,
    hydrated: state.hydrated,
    quote,
    count: state.lines.reduce((s, l) => s + l.quantity, 0),
    branchId: state.branchId,
    fulfillment: state.fulfillment,
    panelOpen,
    toast,
    pulse,
    keyFor,
    quantityOf: (key) => state.lines.find((l) => l.key === key)?.quantity ?? 0,
    isSkipped: (key) => state.skipped.includes(key),
    need,
    dontNeed,
    setQuantity: (key, quantity) => dispatch({ type: "quantity", key, quantity }),
    remove: (key) => dispatch({ type: "remove", key }),
    clear: () => dispatch({ type: "clear" }),
    setBranch: (branchId) => dispatch({ type: "branch", branchId }),
    setFulfillment: (fulfillment) => dispatch({ type: "fulfillment", fulfillment }),
    setPanelOpen,
  };

  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

export function useSelection() {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection must be used inside SelectionProvider");
  return ctx;
}
