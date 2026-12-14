"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { Canvas } from "@react-three/fiber";
import { Preload, View } from "@react-three/drei";

interface SceneContextValue {
  reducedMotion: boolean;
  webglSupported: boolean;
}

const SceneContext = createContext<SceneContextValue>({
  reducedMotion: false,
  webglSupported: true,
});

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
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglSupported, setWebglSupported] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    // Check prefers-reduced-motion
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);

    // Feature-detect WebGL2 / WebGL1
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2") ||
        testCanvas.getContext("webgl") ||
        testCanvas.getContext("experimental-webgl");
      if (!gl) setWebglSupported(false);
    } catch {
      setWebglSupported(false);
    }

    return () => mq.removeEventListener("change", onChange);
  }, []);

  return (
    <SceneContext.Provider value={{ reducedMotion, webglSupported }}>
      <div
        ref={containerRef}
        className={`relative min-h-screen w-full overflow-x-clip ${className}`}
      >
        {/* Regular scrollable DOM content */}
        {children}

        {/* Single shared fixed WebGL layer */}
        {mounted && webglSupported && (
          <div
            className="pointer-events-none fixed inset-0 z-20"
            aria-hidden="true"
          >
            <Canvas
              shadows
              dpr={[1, 2]}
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