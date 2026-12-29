import { useSyncExternalStore } from "react";
import messages from "./fil";
const key = "creative-inspector-language";
let fil = false;
try {
  fil = localStorage.getItem(key) === "fil";
} catch {}
const listeners = new Set<() => void>();
if (typeof document !== "undefined")
  document.documentElement.lang = fil ? "fil" : "en";
export function setLanguage(value: boolean) {
  fil = value;
  document.documentElement.lang = fil ? "fil" : "en";
  try {
    localStorage.setItem(key, fil ? "fil" : "en");
  } catch {}
  listeners.forEach((fn) => fn());
}
export function useLanguage() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    () => fil,
  );
}
export function t(label: string): string {
  return fil && Object.hasOwn(messages, label) ? messages[label] : label;
}
