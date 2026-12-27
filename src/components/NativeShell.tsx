"use client";

import { useEffect } from "react";

export function NativeShell() {
  useEffect(() => {
    try {
      localStorage.removeItem("sue:apple");
    } catch {
      /* Storage disabled. */
    }
    void boot();
  }, []);
  return null;
}

async function boot() {
  try {
    const core = await import("@capacitor/core");
    if (!core.Capacitor.isNativePlatform()) return;
    const { StatusBar, Style } = await import("@capacitor/status-bar");
    await StatusBar.setStyle({ style: Style.Light });
    await StatusBar.setBackgroundColor({ color: "#f5f0e8" });
  } catch {
    /* web or plugin missing */
  }
}
