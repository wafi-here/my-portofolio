"use client";

import React, { useEffect, useMemo, useRef, type ReactNode } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SceneView, useScenePreferences } from "./SceneCanvas";

gsap.registerPlugin(ScrollTrigger);

const RING_COUNT = 44;
const PARTICLE_COUNT = 220;

interface SpatialTunnelSceneProps {
  progressRef: React.MutableRefObject<number>;
}

/**
 * Lusion-inspired dark 3D architectural tunnel using a CatmullRomCurve3 spline,
 * InstancedMesh wireframe frames, glowing cobalt highlights, and subtle Bloom.
 */
export function SpatialTunnelScene({ progressRef }: SpatialTunnelSceneProps) {
  const { reducedMotion } = useScenePreferences();
  const { camera } = useThree();

  const framesRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);

  const lookTarget = useMemo(() => new THREE.Vector3(), []);
  const camPos = useMemo(() => new THREE.Vector3(), []);

  // Winding architectural spline curving smoothly into depth
  const curve = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1.6, 0.8, -14),
      new THREE.Vector3(-1.8, -0.6, -28),
      new THREE.Vector3(1.2, -1.1, -42),
      new THREE.Vector3(-0.8, 0.9, -56),
      new THREE.Vector3(0, 0, -70),
    ];
    return new THREE.CatmullRomCurve3(points);
  }, []);

  // Build square architectural frame geometry (4-sided torus looks like a crisp bevelled square)
  const frameGeometry = useMemo(() => {
    const geo = new THREE.TorusGeometry(3.6, 0.032, 8, 4);
    geo.rotateZ(Math.PI / 4);
    return geo;
  }, []);

  // Place all 44 corridor frames along the spline once on mount
  useEffect(() => {
    const mesh = framesRef.current;
    if (!mesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const pos = new THREE.Vector3();
    const tangent = new THREE.Vector3();
    const lookAtPoint = new THREE.Vector3();

    for (let i = 0; i < RING_COUNT; i++) {
      const t = i / (RING_COUNT - 1);
      curve.getPointAt(t, pos);
      curve.getTangentAt(t, tangent);
      lookAtPoint.copy(pos).add(tangent);

      dummy.position.copy(pos);
      dummy.lookAt(lookAtPoint);
      dummy.rotateZ(t * Math.PI * 0.45);
      const scale = 1 + Math.sin(t * Math.PI * 3) * 0.08;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      // Every 5th frame glows electric cobalt (#1a2ffb > 1.0 HDR intensity triggers Bloom)
      if (i % 5 === 0) {
        color.setRGB(0.25, 0.52, 2.4);
      } else {
        color.setRGB(0.24, 0.28, 0.38);
      }
      mesh.setColorAt(i, color);
    }

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [curve]);

  // Ambient spatial dust particles along the tunnel
  const particlePositions = useMemo(() => {
    const arr = new Float32Array(PARTICLE_COUNT * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = (i / PARTICLE_COUNT) * 0.96;
      curve.getPointAt(t, p);
      const angle = (i * 137.5 * Math.PI) / 180;
      const radius = 1.4 + (i % 7) * 0.35;
      arr[i * 3] = p.x + Math.cos(angle) * radius;
      arr[i * 3 + 1] = p.y + Math.sin(angle) * radius;
      arr[i * 3 + 2] = p.z + ((i % 5) - 2) * 0.4;
    }
    return arr;
  }, [curve]);

  useFrame(({ pointer, clock }, delta) => {
    const p = THREE.MathUtils.clamp(progressRef.current, 0.02, 0.86);
    curve.getPointAt(p, camPos);
    curve.getPointAt(Math.min(0.99, p + 0.06), lookTarget);

    // Subtle pointer parallax inside the corridor
    const parallaxX = reducedMotion ? 0 : pointer.x * 0.55;
    const parallaxY = reducedMotion ? 0 : pointer.y * 0.35;
    camPos.x += parallaxX;
    camPos.y += parallaxY;

    const damp = reducedMotion ? 1 : Math.min(1, delta * 5.5);
    camera.position.lerp(camPos, damp);
    camera.lookAt(lookTarget);

    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.z = clock.getElapsedTime() * 0.02;
    }
  });

  return (
    <>
      <color attach="background" args={["#0c0e14"]} />
      <fog attach="fog" args={["#0c0e14", 6, 36]} />

      <PerspectiveCamera makeDefault fov={52} near={0.1} far={80} />

      <instancedMesh
        ref={framesRef}
        args={[frameGeometry, undefined, RING_COUNT]}
      >
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.075}
          color="#8fa4ff"
          transparent
          opacity={0.75}
          sizeAttenuation
          depthWrite={false}
        />
      </points>

      {!reducedMotion && (
        <EffectComposer multisampling={0}>
          <Bloom
            mipmapBlur
            luminanceThreshold={1.0}
            intensity={0.75}
          />
        </EffectComposer>
      )}
    </>
  );
}

interface SpatialTunnelProps {
  children: ReactNode;
  id?: string;
  className?: string;
}

/**
 * Full-bleed dark spatial band wrapper.
 * Place your Technical Scope accordion or finale CTA inside `children`.
 */
export function SpatialTunnel({
  children,
  id = "capabilities",
  className = "",
}: SpatialTunnelProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0.08);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top bottom",
      end: "bottom top",
      scrub: 1.2,
      onUpdate: (self) => {
        progressRef.current = self.progress;
      },
    });

    return () => trigger.kill();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      className={`relative overflow-hidden bg-[#0c0e14] py-24 text-[#f2f5fa] md:py-36 ${className}`}
    >
      {/* Background 3D corridor rendered inside the shared SceneCanvas */}
      <SceneView className="pointer-events-none absolute inset-0 z-0 opacity-75">
        <SpatialTunnelScene progressRef={progressRef} />
      </SceneView>

      {/* Foreground HTML content (accordion, headings, CTA) */}
      <div className="relative z-10 mx-auto max-w-[1280px] px-5 md:px-12">
        {children}
      </div>
    </section>
  );
}