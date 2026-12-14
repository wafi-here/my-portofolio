"use client";

import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  SceneView,
  SharedStudioLights,
  useScenePreferences,
} from "./SceneCanvas";

gsap.registerPlugin(ScrollTrigger);

const RING_COUNT = 44;
const SHARD_COUNT = 48;
const PARTICLE_COUNT = 240;

const STAGE_LABELS = ["01 / ENTRY", "02 / CORRIDOR", "03 / COLLABORATE"] as const;

const DOMAIN_BADGES_TOP = [
  { label: "ZK", detail: "Zero-Knowledge", offsetClass: "md:translate-y-4" },
  { label: "RUST", detail: "Systems & Tauri", offsetClass: "md:-translate-y-3" },
  { label: "BASE L2", detail: "ERC-4337 & EVM", offsetClass: "md:translate-y-4" },
] as const;

const DOMAIN_BADGES_BOTTOM = [
  { label: "LINUX", detail: "Infra & Netplan", offsetClass: "md:-translate-y-3" },
  { label: "EDGE AI", detail: "On-Device TFLite", offsetClass: "md:translate-y-3" },
  { label: "NEXT.JS", detail: "Full-Stack Craft", offsetClass: "md:-translate-y-3" },
] as const;

interface FrameSpec {
  pos: THREE.Vector3;
  lookAt: THREE.Vector3;
  roll: number;
  baseScale: number;
}

interface ShardSpec {
  basePos: THREE.Vector3;
  burstDir: THREE.Vector3;
  baseRot: THREE.Euler;
  tumbleRate: THREE.Vector3;
  scale: number;
}

interface SpatialTunnelSceneProps {
  progressRef: React.RefObject<number>;
}

const TUNNEL_MODEL_PATH = "/linux-char.glb";
const TUNNEL_MODEL_SIZE = 1.75;

function TunnelLinuxTraveler({
  curve,
  progressRef,
  reducedMotion,
}: {
  curve: THREE.CatmullRomCurve3;
  progressRef: React.RefObject<number>;
  reducedMotion: boolean;
}) {
  const { scene } = useGLTF(TUNNEL_MODEL_PATH);
  const travelerRef = useRef<THREE.Group>(null);
  const travelScratch = useRef<{
    pos: THREE.Vector3;
    camPos: THREE.Vector3;
    nextPoint: THREE.Vector3;
  } | null>(null);

  const normalizedModel = useMemo(() => {
    const root = new THREE.Group();
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = TUNNEL_MODEL_SIZE / maxDim;

    clone.scale.multiplyScalar(scale);
    clone.position.set(
      -center.x * scale,
      -center.y * scale,
      -center.z * scale
    );

    root.add(clone);
    return root;
  }, [scene]);

  useEffect(() => {
    const group = travelerRef.current;
    if (!group) return;
    const initialT = reducedMotion ? 0.94 : 0.125;
    const pos = curve.getPointAt(initialT);
    const lookBack = curve.getPointAt(reducedMotion ? 0.84 : 0.03);
    group.position.copy(pos);
    group.lookAt(lookBack);
  }, [curve, reducedMotion]);

  useFrame(({ clock }, delta) => {
    const group = travelerRef.current;
    if (!group) return;

    const s = (travelScratch.current ??= {
      pos: new THREE.Vector3(),
      camPos: new THREE.Vector3(),
      nextPoint: new THREE.Vector3(),
    });

    const rawProgress = reducedMotion ? 0.92 : progressRef.current;
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    const splineT = THREE.MathUtils.clamp(0.03 + p * 0.84, 0.02, 0.87);
    const leadOffset = THREE.MathUtils.lerp(0.095, 0.072, THREE.MathUtils.smoothstep(p, 0.62, 0.95));
    const charT = THREE.MathUtils.clamp(splineT + leadOffset, 0.05, 0.965);

    curve.getPointAt(charT, s.pos);
    curve.getPointAt(splineT, s.camPos);

    const elapsed = clock.getElapsedTime();
    if (!reducedMotion) {
      s.pos.x += Math.sin(elapsed * 0.8) * 0.14;
      s.pos.y += Math.cos(elapsed * 1.05) * 0.12;
    }

    const damp = reducedMotion ? 1 : Math.min(1, delta * 6);
    group.position.lerp(s.pos, damp);
    group.lookAt(s.camPos);

    if (!reducedMotion) {
      group.rotateY(Math.sin(elapsed * 0.55) * 0.35 + p * Math.PI * 1.4);
      group.rotateZ(Math.cos(elapsed * 0.45) * 0.14);
      group.rotateX(Math.sin(elapsed * 0.4) * 0.1);
    }
  });

  return (
    <group ref={travelerRef}>
      <primitive object={normalizedModel} />
    </group>
  );
}

/**
 * Scissor-isolated 3-stage 3D finale using a CatmullRomCurve3 spline,
 * dual InstancedMesh corridor + additive halo rings, shattering shards,
 * and dynamic atmosphere progression — zero postprocessing passes.
 */
export function SpatialTunnelScene({
  progressRef,
}: SpatialTunnelSceneProps): React.JSX.Element {
  const { reducedMotion } = useScenePreferences();
  const { camera, invalidate } = useThree();

  const framesRef = useRef<THREE.InstancedMesh>(null);
  const halosRef = useRef<THREE.InstancedMesh>(null);
  const shardsRef = useRef<THREE.InstancedMesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const bgColorRef = useRef<THREE.Color>(null);
  const fogRef = useRef<THREE.Fog>(null);

  const scratchRef = useRef<{
    dummy: THREE.Object3D;
    camPos: THREE.Vector3;
    lookTarget: THREE.Vector3;
    bgDark: THREE.Color;
    bgMid: THREE.Color;
    bgVibrant: THREE.Color;
    bgTarget: THREE.Color;
  } | null>(null);

  // Winding architectural spline curving smoothly into depth
  const curve = useMemo(() => {
    const points = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1.8, 0.9, -15),
      new THREE.Vector3(-1.9, -0.7, -30),
      new THREE.Vector3(1.3, -1.0, -45),
      new THREE.Vector3(-0.7, 0.8, -60),
      new THREE.Vector3(0, 0, -76),
    ];
    return new THREE.CatmullRomCurve3(points);
  }, []);

  const frameSpecs = useMemo<FrameSpec[]>(() => {
    const specs: FrameSpec[] = [];
    for (let i = 0; i < RING_COUNT; i++) {
      const t = i / (RING_COUNT - 1);
      const pos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t);
      const lookAt = pos.clone().add(tangent);
      specs.push({
        pos,
        lookAt,
        roll: t * Math.PI * 0.48,
        baseScale: 1 + Math.sin(t * Math.PI * 3) * 0.08,
      });
    }
    return specs;
  }, [curve]);

  const shardSpecs = useMemo<ShardSpec[]>(() => {
    const specs: ShardSpec[] = [];
    const anchor = new THREE.Vector3();
    for (let i = 0; i < SHARD_COUNT; i++) {
      const t = 0.78 + ((i % 8) / 8) * 0.19;
      curve.getPointAt(t, anchor);
      const angle = (i / SHARD_COUNT) * Math.PI * 2 + (i % 3) * 0.35;
      const innerRadius = 1.65 + (i % 5) * 0.32;
      const basePos = new THREE.Vector3(
        anchor.x + Math.cos(angle) * innerRadius,
        anchor.y + Math.sin(angle) * innerRadius,
        anchor.z + ((i % 4) - 1.5) * 0.65
      );
      const burstDir = new THREE.Vector3(
        Math.cos(angle) * (4.4 + (i % 4) * 1.15),
        Math.sin(angle) * (3.6 + (i % 3) * 1.1),
        (i % 2 === 0 ? 1 : -1) * (1.5 + (i % 5) * 0.45)
      );
      specs.push({
        basePos,
        burstDir,
        baseRot: new THREE.Euler(i * 0.4, i * 0.7, i * 0.25),
        tumbleRate: new THREE.Vector3(
          ((i % 5) - 2) * 0.35,
          ((i % 7) - 3) * 0.28,
          ((i % 3) - 1) * 0.42
        ),
        scale: 0.65 + (i % 5) * 0.18,
      });
    }
    return specs;
  }, [curve]);

  const {
    frameGeometry,
    haloGeometry,
    shardGeometry,
    particleGeometry,
    frameMaterial,
    haloMaterial,
    shardMaterial,
    particleMaterial,
  } = useMemo(() => {
    const frameGeo = new THREE.TorusGeometry(3.6, 0.036, 8, 4);
    frameGeo.rotateZ(Math.PI / 4);

    const haloGeo = new THREE.TorusGeometry(2.92, 0.024, 8, 40);
    const shardGeo = new THREE.OctahedronGeometry(0.36, 0);

    const particlePositions = new Float32Array(PARTICLE_COUNT * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const t = (i / PARTICLE_COUNT) * 0.98;
      curve.getPointAt(t, p);
      const angle = (i * 137.5 * Math.PI) / 180;
      const radius = 1.45 + (i % 7) * 0.36;
      particlePositions[i * 3] = p.x + Math.cos(angle) * radius;
      particlePositions[i * 3 + 1] = p.y + Math.sin(angle) * radius;
      particlePositions[i * 3 + 2] = p.z + ((i % 5) - 2) * 0.45;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute(
      "position",
      new THREE.BufferAttribute(particlePositions, 3)
    );

    const frameMat = new THREE.MeshBasicMaterial({ toneMapped: false });

    const haloMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const shardMat = new THREE.MeshStandardMaterial({
      roughness: 0.2,
      metalness: 0.5,
      flatShading: true,
    });

    const particleMat = new THREE.PointsMaterial({
      size: 0.082,
      color: "#9db0ff",
      transparent: true,
      opacity: 0.78,
      sizeAttenuation: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    return {
      frameGeometry: frameGeo,
      haloGeometry: haloGeo,
      shardGeometry: shardGeo,
      particleGeometry: particleGeo,
      frameMaterial: frameMat,
      haloMaterial: haloMat,
      shardMaterial: shardMat,
      particleMaterial: particleMat,
    };
  }, [curve]);

  // Dispose manually allocated geometries & materials cleanly on unmount
  useEffect(() => {
    return () => {
      frameGeometry.dispose();
      haloGeometry.dispose();
      shardGeometry.dispose();
      particleGeometry.dispose();
      frameMaterial.dispose();
      haloMaterial.dispose();
      shardMaterial.dispose();
      particleMaterial.dispose();
    };
  }, [
    frameGeometry,
    haloGeometry,
    shardGeometry,
    particleGeometry,
    frameMaterial,
    haloMaterial,
    shardMaterial,
    particleMaterial,
  ]);

  // Initialize instanced meshes (and settle to Stage C immediately under reducedMotion)
  useEffect(() => {
    const framesMesh = framesRef.current;
    const halosMesh = halosRef.current;
    const shardsMesh = shardsRef.current;
    if (!framesMesh || !halosMesh || !shardsMesh) return;

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const initialShatter = reducedMotion ? 0.9 : 0;

    for (let i = 0; i < RING_COUNT; i++) {
      const spec = frameSpecs[i];
      const t = i / (RING_COUNT - 1);
      const stageBoost = initialShatter * Math.pow(t, 1.5) * 1.45;

      dummy.position.copy(spec.pos);
      dummy.lookAt(spec.lookAt);
      dummy.rotateZ(spec.roll);
      dummy.scale.setScalar(spec.baseScale * (1 + stageBoost));
      dummy.updateMatrix();
      framesMesh.setMatrixAt(i, dummy.matrix);

      if (i % 4 === 0) {
        color.set("#3653ff");
      } else if (i % 7 === 0) {
        color.set("#a7b9ff");
      } else {
        color.set("#283044");
      }
      framesMesh.setColorAt(i, color);

      dummy.scale.setScalar(spec.baseScale * (1 + stageBoost * 1.15));
      dummy.updateMatrix();
      halosMesh.setMatrixAt(i, dummy.matrix);
      color.set(i % 2 === 0 ? "#1a2ffb" : "#7896ff");
      halosMesh.setColorAt(i, color);
    }

    framesMesh.instanceMatrix.needsUpdate = true;
    if (framesMesh.instanceColor) framesMesh.instanceColor.needsUpdate = true;
    halosMesh.instanceMatrix.needsUpdate = true;
    if (halosMesh.instanceColor) halosMesh.instanceColor.needsUpdate = true;

    for (let i = 0; i < SHARD_COUNT; i++) {
      const shard = shardSpecs[i];
      dummy.position
        .copy(shard.basePos)
        .addScaledVector(shard.burstDir, initialShatter);
      dummy.rotation.copy(shard.baseRot);
      dummy.scale.setScalar(shard.scale * (0.75 + initialShatter * 0.45));
      dummy.updateMatrix();
      shardsMesh.setMatrixAt(i, dummy.matrix);

      if (i % 3 === 0) {
        color.set("#1a2ffb");
      } else if (i % 3 === 1) {
        color.set("#f4f7fb");
      } else {
        color.set("#8fa4ff");
      }
      shardsMesh.setColorAt(i, color);
    }

    shardsMesh.instanceMatrix.needsUpdate = true;
    if (shardsMesh.instanceColor) shardsMesh.instanceColor.needsUpdate = true;

    if (reducedMotion) {
      const settledCam = curve.getPointAt(0.84);
      const settledTarget = curve.getPointAt(0.95);
      camera.position.copy(settledCam);
      camera.lookAt(settledTarget);
      if (bgColorRef.current) {
        bgColorRef.current.set("#182bd6");
      }
      if (fogRef.current) {
        fogRef.current.color.set("#182bd6");
        fogRef.current.near = 10;
        fogRef.current.far = 54;
      }
      const activeHaloMat = halosMesh.material;
      if (activeHaloMat instanceof THREE.MeshBasicMaterial) {
        activeHaloMat.opacity = 0.58;
      }
    }

    invalidate();
  }, [curve, frameSpecs, shardSpecs, reducedMotion, camera, invalidate]);

  useFrame(({ pointer, clock }, delta) => {
    const scratch = (scratchRef.current ??= {
      dummy: new THREE.Object3D(),
      camPos: new THREE.Vector3(),
      lookTarget: new THREE.Vector3(),
      bgDark: new THREE.Color("#0c0e14"),
      bgMid: new THREE.Color("#10173e"),
      bgVibrant: new THREE.Color("#182bd6"),
      bgTarget: new THREE.Color("#0c0e14"),
    });

    const rawProgress = reducedMotion ? 0.92 : progressRef.current;
    const p = THREE.MathUtils.clamp(rawProgress, 0, 1);
    const elapsed = clock.getElapsedTime();

    // Camera travels smoothly along the spline across Stages A -> B -> C
    const splineT = THREE.MathUtils.clamp(0.03 + p * 0.84, 0.02, 0.87);
    curve.getPointAt(splineT, scratch.camPos);
    curve.getPointAt(Math.min(0.99, splineT + 0.08), scratch.lookTarget);

    const parallaxX = reducedMotion ? 0 : pointer.x * 0.6;
    const parallaxY = reducedMotion ? 0 : pointer.y * 0.4;
    scratch.camPos.x += parallaxX;
    scratch.camPos.y += parallaxY;

    const damp = reducedMotion ? 1 : Math.min(1, delta * 5.5);
    camera.position.lerp(scratch.camPos, damp);
    camera.lookAt(scratch.lookTarget);

    // Stage progress weights
    const tunnelPhase = THREE.MathUtils.smoothstep(p, 0.25, 0.65);
    const shatterPhase = THREE.MathUtils.smoothstep(p, 0.62, 0.92);

    // Atmosphere progression: #0c0e14 (Entry) -> #10173e (Tunnel) -> #182bd6 (Vibrant Shatter)
    if (p < 0.62) {
      scratch.bgTarget.lerpColors(scratch.bgDark, scratch.bgMid, tunnelPhase);
    } else {
      scratch.bgTarget.lerpColors(scratch.bgMid, scratch.bgVibrant, shatterPhase);
    }

    if (bgColorRef.current) {
      bgColorRef.current.lerp(scratch.bgTarget, damp);
    }
    if (fogRef.current && bgColorRef.current) {
      fogRef.current.color.copy(bgColorRef.current);
      fogRef.current.near = THREE.MathUtils.lerp(6, 10, shatterPhase);
      fogRef.current.far = THREE.MathUtils.lerp(36, 56, shatterPhase);
    }

    // Expand deeper rings & burst geometric shards in Stage C
    const framesMesh = framesRef.current;
    const halosMesh = halosRef.current;
    if (halosMesh) {
      const activeHaloMat = halosMesh.material;
      if (activeHaloMat instanceof THREE.MeshBasicMaterial) {
        activeHaloMat.opacity = 0.26 + tunnelPhase * 0.16 + shatterPhase * 0.2;
      }
    }
    if (framesMesh && halosMesh) {
      for (let i = 0; i < RING_COUNT; i++) {
        const spec = frameSpecs[i];
        const t = i / (RING_COUNT - 1);
        const expand = shatterPhase * Math.pow(t, 1.35) * 1.65;
        const twist = reducedMotion ? 0 : Math.sin(elapsed * 0.4 + t * 4) * 0.04;

        scratch.dummy.position.copy(spec.pos);
        scratch.dummy.lookAt(spec.lookAt);
        scratch.dummy.rotateZ(spec.roll + shatterPhase * 0.35 + twist);
        scratch.dummy.scale.setScalar(spec.baseScale * (1 + expand));
        scratch.dummy.updateMatrix();
        framesMesh.setMatrixAt(i, scratch.dummy.matrix);

        scratch.dummy.scale.setScalar(spec.baseScale * (1 + expand * 1.16));
        scratch.dummy.updateMatrix();
        halosMesh.setMatrixAt(i, scratch.dummy.matrix);
      }
      framesMesh.instanceMatrix.needsUpdate = true;
      halosMesh.instanceMatrix.needsUpdate = true;
    }

    const shardsMesh = shardsRef.current;
    if (shardsMesh) {
      for (let i = 0; i < SHARD_COUNT; i++) {
        const shard = shardSpecs[i];
        scratch.dummy.position
          .copy(shard.basePos)
          .addScaledVector(shard.burstDir, shatterPhase);
        if (!reducedMotion) {
          scratch.dummy.position.y += Math.sin(elapsed * 0.9 + i) * 0.12 * shatterPhase;
        }
        scratch.dummy.rotation.set(
          shard.baseRot.x + (reducedMotion ? 0 : elapsed * shard.tumbleRate.x * (0.2 + shatterPhase)),
          shard.baseRot.y + (reducedMotion ? 0 : elapsed * shard.tumbleRate.y * (0.2 + shatterPhase)),
          shard.baseRot.z + (reducedMotion ? 0 : elapsed * shard.tumbleRate.z * (0.2 + shatterPhase))
        );
        scratch.dummy.scale.setScalar(shard.scale * (0.65 + shatterPhase * 0.65));
        scratch.dummy.updateMatrix();
        shardsMesh.setMatrixAt(i, scratch.dummy.matrix);
      }
      shardsMesh.instanceMatrix.needsUpdate = true;
    }

    if (particlesRef.current && !reducedMotion) {
      particlesRef.current.rotation.z = elapsed * 0.025 + shatterPhase * 0.2;
    }
  });

  return (
    <>
      <color ref={bgColorRef} attach="background" args={["#0c0e14"]} />
      <fog ref={fogRef} attach="fog" args={["#0c0e14", 6, 38]} />

      <PerspectiveCamera makeDefault fov={52} near={0.1} far={90} />
      <SharedStudioLights accentIntensity={1.25} />
      <directionalLight position={[0, 4, 8]} intensity={1.15} color="#ffffff" />

      <Suspense fallback={null}>
        <TunnelLinuxTraveler
          curve={curve}
          progressRef={progressRef}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      <instancedMesh
        ref={framesRef}
        args={[frameGeometry, frameMaterial, RING_COUNT]}
      />

      <instancedMesh
        ref={halosRef}
        args={[haloGeometry, haloMaterial, RING_COUNT]}
      />

      <instancedMesh
        ref={shardsRef}
        args={[shardGeometry, shardMaterial, SHARD_COUNT]}
      />

      <points
        ref={particlesRef}
        geometry={particleGeometry}
        material={particleMaterial}
      />
    </>
  );
}

function SpatialTunnelFallback() {
  return (
    <div
      aria-hidden="true"
      className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#0c0e14] via-[#10184a] to-[#1a2ffb]/80"
    >
      <svg
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
        className="h-full w-full opacity-55"
        fill="none"
      >
        {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
          const inset = idx * 64;
          return (
            <rect
              key={idx}
              x={inset + 120}
              y={inset * 0.6 + 60}
              width={Math.max(80, 960 - inset * 2)}
              height={Math.max(80, 680 - inset * 1.2)}
              rx={16}
              stroke={idx % 2 === 0 ? "#1a2ffb" : "#8fa4ff"}
              strokeOpacity={0.25 + idx * 0.08}
              strokeWidth={1.5}
            />
          );
        })}
      </svg>
    </div>
  );
}

export interface SpatialTunnelProps {
  id?: string;
  className?: string;
}

/**
 * Standalone Act 5 Finale (#contact) rendering the 3-stage scissor-isolated 3D sequence:
 * Stage A (Entry) -> Stage B (Wireframe + Additive Cobalt Tunnel) -> Stage C (Vibrant Corridor Shatter Reveal).
 */
export function SpatialTunnel({
  id = "contact",
  className = "",
}: SpatialTunnelProps): React.JSX.Element {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0.04);
  const { reducedMotion } = useScenePreferences();
  const [stage, setStage] = useState<0 | 1 | 2>(0);

  const effectiveStage: 0 | 1 | 2 = reducedMotion ? 2 : stage;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || reducedMotion) return;

    let trigger: ScrollTrigger | null = null;
    const ctx = gsap.context(() => {
      trigger = ScrollTrigger.create({
        trigger: el,
        start: "top top",
        end: "bottom bottom",
        scrub: 1.0,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          const nextStage: 0 | 1 | 2 =
            self.progress < 0.3 ? 0 : self.progress < 0.64 ? 1 : 2;
          setStage((prev) => (prev === nextStage ? prev : nextStage));
        },
      });

      gsap.to(".tunnel-orbit-badge", {
        y: -7,
        duration: 2.4,
        stagger: { each: 0.25, from: "start" },
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      });
    }, el);

    let rafId: number | null = null;
    let lastHeight = document.body.offsetHeight;
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver((entries) => {
            const observed =
              entries[0]?.borderBoxSize?.[0]?.blockSize ??
              entries[0]?.contentRect.height ??
              document.body.offsetHeight;
            const nextHeight = Math.round(observed);
            if (nextHeight === lastHeight) return;
            lastHeight = nextHeight;
            if (rafId !== null) {
              window.cancelAnimationFrame(rafId);
            }
            rafId = window.requestAnimationFrame(() => {
              rafId = null;
              ScrollTrigger.refresh();
            });
          })
        : null;

    resizeObserver?.observe(document.body);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      resizeObserver?.disconnect();
      trigger?.kill();
      ctx.revert();
    };
  }, [reducedMotion]);

  const scrollToStage = useCallback((targetRatio: number) => {
    const el = sectionRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const sectionTop = window.scrollY + rect.top;
    const travel = Math.max(0, el.offsetHeight - window.innerHeight);
    const targetY = sectionTop + travel * targetRatio;
    window.scrollTo({
      top: targetY,
      behavior: reducedMotion ? "auto" : "smooth",
    });
  }, [reducedMotion]);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby="tunnel-finale-heading"
      className={`relative w-full bg-[#0c0e14] text-[#f2f5fa] ${
        reducedMotion ? "min-h-[82svh] py-16 md:py-24" : "h-[280vh]"
      } ${className}`}
    >
      <div
        className={
          reducedMotion
            ? "relative z-30 mx-auto flex min-h-[70svh] w-full flex-col justify-between overflow-hidden px-5 py-8 md:px-12"
            : "sticky top-0 z-30 flex h-[100svh] w-full flex-col justify-between overflow-hidden px-5 pt-20 pb-6 md:px-12 md:pt-24 md:pb-8"
        }
      >
        {/* Background 3D corridor rendered inside the shared SceneCanvas */}
        <SceneView
          className="pointer-events-none absolute inset-0 z-0"
          fallback={<SpatialTunnelFallback />}
        >
          <SpatialTunnelScene progressRef={progressRef} />
        </SceneView>

        {/* Subtle radial readability scrim sitting between shared <Canvas> (z-20) and UI (z-30) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[25] bg-[radial-gradient(circle_at_center,rgba(12,14,20,0.22)_0%,rgba(12,14,20,0.62)_100%)]"
        />

        {/* Foreground Finale HUD & 3-Stage Content (z-30 above SceneCanvas z-20) */}
        <div className="relative z-30 mx-auto flex h-full w-full max-w-[1280px] flex-col justify-between">
          {/* Top Stage Telemetry Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] tracking-[0.16em] text-[#a1abc0] uppercase">
            <span className="inline-flex items-center gap-2 text-[#f2f5fa]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#1a2ffb]" />
              <span>05 / Finale · {STAGE_LABELS[effectiveStage]}</span>
            </span>
            <span className="hidden sm:inline">
              Zero-Knowledge · Web3 · Edge AI · Linux
            </span>
          </div>

          {/* Center Stage: 3-Stage Progressive Reveal */}
          <div className="relative my-auto flex min-h-[52svh] items-center justify-center py-4">
            {/* Stage A: Dark Cosmic Entry */}
            {!reducedMotion && (
              <div
                aria-hidden={effectiveStage !== 0}
                className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  effectiveStage === 0
                    ? "scale-100 opacity-100"
                    : "pointer-events-none scale-105 opacity-0"
                }`}
              >
                <span className="mb-4 rounded-full border border-white/15 bg-white/5 px-3.5 py-1 font-mono text-[11px] tracking-[0.18em] text-[#8fa4ff] uppercase backdrop-blur-sm">
                  Stage 01 · Enter the Corridor
                </span>
                <p
                  className="max-w-[16ch] font-bold leading-[0.98] tracking-[-0.04em] text-[#f2f5fa]"
                  style={{ fontSize: "clamp(2.25rem, 6vw, 5.25rem)" }}
                >
                  Where Systems Engineering Meets Immersive Craft
                </p>
                <p className="mt-5 max-w-[46ch] text-sm leading-relaxed text-[#a1abc0] md:text-base">
                  Scroll deeper to glide through the architectural corridor and
                  break into direct collaboration.
                </p>
              </div>
            )}

            {/* Stage B: Emissive Wireframe + Cobalt Halo Corridor */}
            {!reducedMotion && (
              <div
                aria-hidden={effectiveStage !== 1}
                className={`absolute inset-0 flex flex-col items-center justify-center text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  effectiveStage === 1
                    ? "scale-100 opacity-100"
                    : "pointer-events-none scale-95 opacity-0"
                }`}
              >
                <span className="mb-4 rounded-full border border-[#8fa4ff]/30 bg-[#1a2ffb]/20 px-3.5 py-1 font-mono text-[11px] tracking-[0.18em] text-[#dce5ff] uppercase backdrop-blur-sm">
                  Stage 02 · Corridor Velocity
                </span>
                <p
                  className="max-w-[18ch] font-semibold leading-[1.04] tracking-[-0.03em] text-[#f2f5fa]"
                  style={{ fontSize: "clamp(1.9rem, 4.6vw, 4rem)" }}
                >
                  Durable primitives from bare metal to browser canvas.
                </p>
                <p className="mt-4 max-w-[44ch] font-mono text-xs tracking-wider text-[#8fa4ff] uppercase">
                  Shamir SSS · ERC-4337 Paymasters · On-Device TFLite · Netplan
                </p>
              </div>
            )}

            {/* Stage C: Vibrant Corridor Shatter Reveal + Orbiting Domain Badges + Direct Contact */}
            <div
              aria-hidden={effectiveStage !== 2}
              className={`relative flex w-full max-w-[960px] flex-col items-center justify-center gap-6 text-center transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:gap-8 ${
                effectiveStage === 2
                  ? "scale-100 opacity-100"
                  : "pointer-events-none scale-95 opacity-0"
              }`}
            >
              {/* Upper Orbiting Domain Badges Arc */}
              <ul
                aria-label="Core engineering domains"
                className="flex flex-wrap items-center justify-center gap-2.5 md:gap-8"
              >
                {DOMAIN_BADGES_TOP.map((badge) => (
                  <li
                    key={badge.label}
                    className={`tunnel-orbit-badge inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0c0e14]/70 px-3.5 py-1.5 backdrop-blur-md ${badge.offsetClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-1.5 w-1.5 rounded-full bg-[#1a2ffb]"
                    />
                    <span className="font-mono text-xs font-medium tracking-widest text-[#f2f5fa]">
                      {badge.label}
                    </span>
                    <span className="hidden font-mono text-[10px] tracking-wider text-[#a1abc0] uppercase sm:inline">
                      · {badge.detail}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Centerpiece Invitation */}
              <div className="space-y-4">
                {reducedMotion && (
                  <p className="font-mono text-xs tracking-[0.16em] text-[#8fa4ff] uppercase">
                    Where Systems Engineering Meets Immersive Craft
                  </p>
                )}

                <h2
                  id="tunnel-finale-heading"
                  className="font-bold leading-[0.95] tracking-[-0.04em] text-white drop-shadow-[0_10px_30px_rgba(12,14,20,0.45)]"
                  style={{ fontSize: "clamp(2.5rem, 6.8vw, 5.75rem)" }}
                >
                  Let&apos;s work together!
                </h2>

                <p className="mx-auto max-w-[46ch] text-sm leading-relaxed text-[#dce5ff] md:text-lg">
                  Open to engineering collaborations, systems work, Web3
                  protocols, and technical inquiries.
                </p>

                <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
                  <a
                    href="mailto:wafiannafis767@gmail.com"
                    tabIndex={effectiveStage === 2 ? 0 : -1}
                    data-cursor="plus"
                    className="inline-flex min-h-[46px] items-center gap-2.5 rounded-full border border-white/25 bg-[#f4f7fb] px-6 py-3 font-mono text-xs font-medium tracking-wider text-[#0e1015] uppercase shadow-lg transition-all hover:-translate-y-0.5 hover:border-[#8fa4ff] hover:bg-[#0c0e14] hover:text-white"
                  >
                    <span>wafiannafis767@gmail.com</span>
                    <span aria-hidden="true">→</span>
                  </a>

                  <a
                    href="https://github.com/wafi-here"
                    target="_blank"
                    rel="noreferrer"
                    tabIndex={effectiveStage === 2 ? 0 : -1}
                    data-cursor="view"
                    data-cursor-label="GITHUB"
                    className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-white/30 bg-[#0c0e14]/75 px-6 py-3 font-mono text-xs font-medium tracking-wider text-[#f2f5fa] uppercase backdrop-blur-md transition-all hover:-translate-y-0.5 hover:border-white hover:bg-white hover:text-[#0c0e14]"
                  >
                    <span>GitHub (@wafi-here)</span>
                    <span aria-hidden="true">↗</span>
                  </a>
                </div>
              </div>

              {/* Lower Orbiting Domain Badges Arc */}
              <ul
                aria-label="Additional engineering domains"
                className="flex flex-wrap items-center justify-center gap-2.5 md:gap-8"
              >
                {DOMAIN_BADGES_BOTTOM.map((badge) => (
                  <li
                    key={badge.label}
                    className={`tunnel-orbit-badge inline-flex items-center gap-2 rounded-full border border-white/25 bg-[#0c0e14]/70 px-3.5 py-1.5 backdrop-blur-md ${badge.offsetClass}`}
                  >
                    <span
                      aria-hidden="true"
                      className="inline-block h-1.5 w-1.5 rounded-full bg-[#8fa4ff]"
                    />
                    <span className="font-mono text-xs font-medium tracking-widest text-[#f2f5fa]">
                      {badge.label}
                    </span>
                    <span className="hidden font-mono text-[10px] tracking-wider text-[#a1abc0] uppercase sm:inline">
                      · {badge.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bottom Interactive Stage Controls + Direct Contact Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/15 pt-4 font-mono text-[11px] tracking-[0.14em] text-[#a1abc0] uppercase">
            {!reducedMotion ? (
              <div className="flex items-center gap-2">
                {[
                  { label: "01 Entry", stageIdx: 0 as const, ratio: 0.08 },
                  { label: "02 Tunnel", stageIdx: 1 as const, ratio: 0.48 },
                  { label: "03 Contact", stageIdx: 2 as const, ratio: 0.88 },
                ].map((btn) => {
                  const active = effectiveStage === btn.stageIdx;
                  return (
                    <button
                      key={btn.label}
                      type="button"
                      onClick={() => scrollToStage(btn.ratio)}
                      aria-pressed={active}
                      className={`inline-flex min-h-[44px] items-center rounded-full border px-3 py-2 transition-colors ${
                        active
                          ? "border-[#8fa4ff] bg-[#1a2ffb] text-white"
                          : "border-white/15 bg-white/5 text-[#a1abc0] hover:border-white/35 hover:text-white"
                      }`}
                    >
                      {btn.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span>Direct Collaboration</span>
            )}

            <div className="flex flex-wrap items-center gap-4">
              <a
                href="mailto:wafiannafis767@gmail.com"
                className="text-[#dce5ff] underline decoration-white/30 underline-offset-4 transition-colors hover:text-white"
              >
                wafiannafis767@gmail.com
              </a>
              <a
                href="https://github.com/wafi-here"
                target="_blank"
                rel="noreferrer"
                className="text-[#a1abc0] transition-colors hover:text-white"
              >
                GitHub ↗
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
