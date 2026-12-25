"use client";

import qrcode from "qrcode-generator";
import { useSyncExternalStore } from "react";
import styles from "./Practice.module.css";

const never = () => () => undefined;

/** The address of this page as a square for the camera of a phone. Nothing on an address that only this computer knows. */
export function Square() {
  const address = useSyncExternalStore(
    never,
    () => (location.protocol === "https:" ? location.origin + location.pathname : ""),
    () => "",
  );
  if (!address) return null;
  const code = qrcode(0, "M");
  code.addData(address);
  code.make();
  const n = code.getModuleCount();
  let path = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) path += `M${x} ${y}h1v1h-1z`;
  return (
    <svg className={styles.square} viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={address} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={path} fill="#3a0a1e" />
    </svg>
  );
}
