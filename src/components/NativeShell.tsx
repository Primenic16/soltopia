"use client";
import { useEffect } from "react";
import { initNative } from "@/lib/native";
import "./native.css";

/** Mounted once in the root layout. Does nothing on the website; sets up the store app's native touches. */
export function NativeShell() {
  useEffect(() => {
    void initNative();
  }, []);
  return null;
}
