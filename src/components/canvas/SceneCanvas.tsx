"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Preload, View } from "@react-three/drei";

interface SceneContextValue {
  reducedMotion: boolean;
  webglSupported: boolean;
  ready: boolean;
}

const SceneContext = createContext<SceneContextValue>({
  reducedMotion: false,
  webglSupported: true,
  ready: false,
});

const emptySubscribe = () => () => {};

let cachedWebglSupported: boolean | null = null;

function getWebglSupportedSnapshot() {
  if (cachedWebglSupported !== null) return cachedWebglSupported;
  try {
    const testCanvas = document.createElement("canvas");
    const gl =
      testCanvas.getContext("webgl2") ||
      testCanvas.getContext("webgl") ||
      testCanvas.getContext("experimental-webgl");
    cachedWebglSupported = Boolean(gl);
  } catch {
    cachedWebglSupported = false;
  }
  return cachedWebglSupported;
}

function getWebglSupportedServerSnapshot() {
  return true;
}

function subscribeReducedMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function getReducedMotionServerSnapshot() {
  return false;
}

export function useScenePreferences() {
  return useContext(SceneContext);
}

interface SceneCanvasProps {
  children: ReactNode;
  className?: string;
}

/**
 * Mounts ONE persistent WebGL <Canvas> at the root of your Next.js app (layout.tsx)
 * and renders every section's 3D scene through Drei's <View.Port />.
 *
 * Usage in app/layout.tsx:
 *   <SceneCanvas>
 *     {children}
 *   </SceneCanvas>
 */
export function SceneCanvas({ children, className = "" }: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot
  );
  const webglSupported = useSyncExternalStore(
    emptySubscribe,
    getWebglSupportedSnapshot,
    getWebglSupportedServerSnapshot
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setReady(true);
    });

    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <SceneContext.Provider value={{ reducedMotion, webglSupported, ready }}>
      <div
        ref={containerRef}
        className={`relative min-h-screen w-full overflow-x-clip ${className}`}
      >
        {/* Regular scrollable DOM content */}
        {children}

        {/* Single shared fixed WebGL layer */}
        {ready && webglSupported && (
          <div
            className="pointer-events-none fixed inset-0 z-20"
            aria-hidden="true"
          >
            <Canvas
              shadows
              dpr={[1, 1.5]}
              frameloop={reducedMotion ? "demand" : "always"}
              eventSource={containerRef as React.RefObject<HTMLElement>}
              eventPrefix="client"
              gl={{
                antialias: true,
                alpha: true,
                powerPreference: "high-performance",
                toneMapping: THREE.ACESFilmicToneMapping,
                toneMappingExposure: 1.05,
              }}
              style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100vh",
                pointerEvents: "none",
              }}
            >
              <View.Port />
              <Preload all />
            </Canvas>
          </div>
        )}
      </div>
    </SceneContext.Provider>
  );
}

interface SceneViewProps {
  children: ReactNode;
  className?: string;
  fallback?: ReactNode;
  interactive?: boolean;
}

/**
 * Drop-in viewport wrapper for any section that needs a 3D scene.
 * Automatically tracks its DOM bounding box inside the single shared <Canvas>.
 */
export function SceneView({
  children,
  className = "",
  fallback = null,
  interactive = false,
}: SceneViewProps) {
  const { webglSupported } = useScenePreferences();

  if (!webglSupported) {
    return <div className={className}>{fallback}</div>;
  }

  return (
    <View
      className={`${interactive ? "pointer-events-auto" : "pointer-events-none"} ${className}`}
    >
      {children}
    </View>
  );
}

/**
 * Lightweight studio lighting rig replacing multi-pass PMREM Environment baking.
 * Provides cool ambient fill, a neutral key directional light, and a cobalt rim light.
 */
export function SharedStudioLights({
  accentIntensity = 0.85,
}: {
  accentIntensity?: number;
}) {
  return (
    <>
      <ambientLight intensity={0.75} color="#dce6fa" />
      <directionalLight position={[5, 7, 6]} intensity={1.4} color="#ffffff" />
      <directionalLight
        position={[-6, -2, -5]}
        intensity={accentIntensity}
        color="#1a2ffb"
      />
    </>
  );
}