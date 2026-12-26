"use client";

import qrcode from "qrcode-generator";
import { useMemo } from "react";

/** An address as a square for the camera of a phone. */
export function Qr({ text, label, className }: { text: string; label: string; className?: string }) {
  const { n, path } = useMemo(() => {
    const code = qrcode(0, "M");
    code.addData(text);
    code.make();
    const n = code.getModuleCount();
    let path = "";
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
    return { n, path };
  }, [text]);
  return (
    <svg className={className} viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={label} shapeRendering="crispEdges">
      <rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff6f0" />
      <path d={path} fill="#3a0a1e" />
    </svg>
  );
}
