"use client";

import { useEffect } from "react";
import { PrintIcon } from "@/components/ui/icons";

export function PrintButton() {
  useEffect(() => {
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, []);
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-full bg-black px-5 py-2.5 font-sans text-sm font-bold text-white">
      <PrintIcon size={16} /> Print
    </button>
  );
}
