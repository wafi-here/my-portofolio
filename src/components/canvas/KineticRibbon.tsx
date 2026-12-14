"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SceneView,
  SharedStudioLights,
  useScenePreferences,
} from "./SceneCanvas";

gsap.registerPlugin(ScrollTrigger);

const RIBBON_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalDir = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const RIBBON_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uProgress;

  varying vec2 vUv;
  varying vec3 vNormalDir;
  varying vec3 vViewDir;

  void main() {
    float fresnel = pow(1.0 - abs(dot(normalize(vNormalDir), normalize(vViewDir))), 2.35);
    float crest = 0.5 + 0.5 * sin(vUv.x * 14.0 - uTime * 1.4 - uProgress * 6.28318);

    vec3 cobalt = vec3(0.102, 0.184, 0.984);
    vec3 periwinkle = vec3(0.561, 0.643, 1.0);
    vec3 cyan = vec3(0.38, 0.85, 1.0);

    vec3 glow = mix(cobalt, periwinkle, fresnel);
    glow = mix(glow, cyan, crest * fresnel * 0.65);

    float alpha = clamp(fresnel * 0.72 + crest * 0.16, 0.08, 0.82);
    gl_FragColor = vec4(glow, alpha);
  }
`;

interface KineticRibbonSceneProps {
  progressRef: React.MutableRefObject<number>;
}

function KineticRibbonScene({ progressRef }: KineticRibbonSceneProps) {
  const { reducedMotion } = useScenePreferences();
  const groupRef = useRef<THREE.Group>(null);
  const accentRingRef = useRef<THREE.Mesh>(null);
  const glowMaterialRef = useRef<THREE.ShaderMaterial>(null);

  const glowUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uProgress: { value: 0 },
    }),
    []
  );

  const {
    mainGeometry,
    glowGeometry,
    accentGeometry,
    mainMaterial,
    accentMaterial,
  } = useMemo(() => {
    const primaryCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-4.2, -1.35, -0.8),
        new THREE.Vector3(-2.1, 1.15, 0.65),
        new THREE.Vector3(-0.2, -0.55, 1.2),
        new THREE.Vector3(1.85, 1.25, -0.25),
        new THREE.Vector3(4.15, -0.95, 0.55),
      ],
      false,
      "catmullrom",
      0.5
    );

    const secondaryCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-3.8, 0.95, 0.45),
        new THREE.Vector3(-1.4, -1.25, -0.6),
        new THREE.Vector3(0.65, 0.85, 0.9),
        new THREE.Vector3(2.8, -0.75, -0.55),
        new THREE.Vector3(4.4, 0.65, 0.2),
      ],
      false,
      "catmullrom",
      0.5
    );

    const mainGeo = new THREE.TubeGeometry(primaryCurve, 160, 0.22, 24, false);
    const glowGeo = new THREE.TubeGeometry(primaryCurve, 160, 0.275, 24, false);
    const accentGeo = new THREE.TubeGeometry(secondaryCurve, 120, 0.055, 16, false);

    const mainMat = new THREE.MeshPhysicalMaterial({
      color: "#1a2ffb",
      roughness: 0.16,
      metalness: 0.22,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    });

    const accentMat = new THREE.MeshPhysicalMaterial({
      color: "#0e1015",
      roughness: 0.22,
      metalness: 0.48,
      clearcoat: 0.75,
    });

    return {
      mainGeometry: mainGeo,
      glowGeometry: glowGeo,
      accentGeometry: accentGeo,
      mainMaterial: mainMat,
      accentMaterial: accentMat,
    };
  }, []);

  useEffect(() => {
    const glowMat = glowMaterialRef.current;
    return () => {
      mainGeometry.dispose();
      glowGeometry.dispose();
      accentGeometry.dispose();
      mainMaterial.dispose();
      accentMaterial.dispose();
      glowMat?.dispose();
    };
  }, [
    mainGeometry,
    glowGeometry,
    accentGeometry,
    mainMaterial,
    accentMaterial,
  ]);

  useFrame((state, delta) => {
    const progress = progressRef.current;
    const elapsed = state.clock.getElapsedTime();
    const damp = reducedMotion ? 1 : Math.min(1, delta * 5.5);

    const glowMat = glowMaterialRef.current;
    if (glowMat) {
      glowMat.uniforms.uProgress.value = THREE.MathUtils.lerp(
        glowMat.uniforms.uProgress.value,
        progress,
        damp
      );

      if (!reducedMotion) {
        glowMat.uniforms.uTime.value = elapsed;
      }
    }

    if (groupRef.current) {
      const targetRotY = (progress - 0.5) * 0.65 + (reducedMotion ? 0 : Math.sin(elapsed * 0.35) * 0.08);
      const targetRotX = (progress - 0.5) * -0.25 + (reducedMotion ? 0 : Math.cos(elapsed * 0.4) * 0.06);
      const targetPosY = (0.5 - progress) * 0.35;

      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        targetRotY,
        damp
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        targetRotX,
        damp
      );
      groupRef.current.position.y = THREE.MathUtils.lerp(
        groupRef.current.position.y,
        targetPosY,
        damp
      );
    }

    if (accentRingRef.current && !reducedMotion) {
      accentRingRef.current.rotation.z = elapsed * 0.14 + progress * 0.4;
    }
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 7.6]} fov={38} />
      <SharedStudioLights accentIntensity={0.95} />
      <group ref={groupRef} scale={0.92}>
        <mesh geometry={mainGeometry} material={mainMaterial} />
        <mesh geometry={glowGeometry}>
          <shaderMaterial
            ref={glowMaterialRef}
            uniforms={glowUniforms}
            vertexShader={RIBBON_VERTEX_SHADER}
            fragmentShader={RIBBON_FRAGMENT_SHADER}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
        <mesh ref={accentRingRef} geometry={accentGeometry} material={accentMaterial} />
      </group>
    </>
  );
}

export interface KineticRibbonProps {
  className?: string;
  scrollTargetRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Scissor-safe 3D cobalt spline ribbon with Fresnel iridescence synced to scroll.
 */
export function KineticRibbon({
  className = "h-full w-full",
  scrollTargetRef,
}: KineticRibbonProps): React.JSX.Element {
  const localRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef(0.35);

  useEffect(() => {
    const triggerEl = scrollTargetRef?.current ?? localRef.current;
    if (!triggerEl) return;

    const trigger = ScrollTrigger.create({
      trigger: triggerEl,
      start: "top bottom",
      end: "bottom top",
      scrub: 0.75,
      onUpdate: (self) => {
        progressRef.current = self.progress;
      },
    });

    return () => {
      trigger.kill();
    };
  }, [scrollTargetRef]);

  return (
    <div ref={localRef} className={className} aria-hidden="true">
      <SceneView
        className="h-full w-full"
        fallback={
          <svg
            viewBox="0 0 800 320"
            className="h-full w-full"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M32 238C154 64 282 262 414 148C536 42 648 228 768 94"
              stroke="#1a2ffb"
              strokeWidth="22"
              strokeLinecap="round"
            />
            <path
              d="M44 102C186 244 316 54 468 182C584 280 688 122 772 178"
              stroke="#0e1015"
              strokeWidth="5"
              strokeLinecap="round"
              strokeOpacity="0.6"
            />
          </svg>
        }
      >
        <KineticRibbonScene progressRef={progressRef} />
      </SceneView>
    </div>
  );
}
