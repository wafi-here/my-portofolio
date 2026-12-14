"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Float, Lightformer, PerspectiveCamera, RoundedBox } from "@react-three/drei";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SceneView, useScenePreferences } from "./SceneCanvas";

gsap.registerPlugin(ScrollTrigger);

export interface ShowcaseAct {
  id: string;
  keyword: string;
  tag: string;
  title: string;
  description: string;
  href: string;
}

const SHOWCASE_ACTS: ShowcaseAct[] = [
  {
    id: "aeterna",
    keyword: "CRYPTOGRAPHIC",
    tag: "Web3 / Zero-Knowledge / Temporal",
    title: "Aeterna Vault",
    description:
      "Zero-knowledge digital inheritance with client-side Argon2id + AES-256-GCM encryption, Shamir Secret Sharing (k=3/5), and Go + Temporal durable workflows.",
    href: "/work/aeterna-vault",
  },
  {
    id: "nexus",
    keyword: "GASLESS L2",
    tag: "ERC-4337 / Go Relayer / Base",
    title: "NexusLoyalty",
    description:
      "Enterprise Web 2.5 loyalty platform powered by ERC-4337 Verifying Paymasters, Go relayer workers, and Envio real-time event indexing on Base L2.",
    href: "/work/nexus-loyalty",
  },
  {
    id: "dermascan",
    keyword: "OFFLINE AI",
    tag: "Edge AI / TFLite / Kotlin",
    title: "DermaScan",
    description:
      "100% offline Android screening app running on-device TensorFlow Lite and CameraX quality validation for healthcare workers in remote 3T regions.",
    href: "/work/dermascan",
  },
];

/**
 * Act 1 procedural sculpture: Aeterna Vault (octahedral core + 5 orbiting Shamir key shards).
 * Replace this group with a gltfjsx component (<VaultModel />) once you export a custom .glb.
 */
function AeternaSculpture() {
  const shardAngles = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2);

  return (
    <group>
      <mesh castShadow>
        <octahedronGeometry args={[1.05, 0]} />
        <meshPhysicalMaterial
          color="#1a2ffb"
          roughness={0.14}
          metalness={0.25}
          clearcoat={1}
          clearcoatRoughness={0.1}
        />
      </mesh>
      <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
        <torusGeometry args={[1.65, 0.055, 20, 64]} />
        <meshStandardMaterial color="#10131a" roughness={0.2} metalness={0.85} />
      </mesh>
      {shardAngles.map((angle, i) => (
        <mesh
          key={i}
          position={[Math.cos(angle) * 2.05, Math.sin(angle) * 0.75, Math.sin(angle) * 1.4]}
          rotation={[angle, angle * 0.5, 0]}
        >
          <boxGeometry args={[0.36, 0.36, 0.36]} />
          <meshPhysicalMaterial
            color={i === 0 ? "#1a2ffb" : "#f4f7fb"}
            roughness={0.22}
            metalness={0.15}
            clearcoat={0.7}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Act 2 procedural sculpture: NexusLoyalty (Noomo-style stacked glossy L2 slabs).
 */
function NexusSlabsSculpture({ separationRef }: { separationRef: React.MutableRefObject<number> }) {
  const topSlab = useRef<THREE.Mesh>(null);
  const bottomSlab = useRef<THREE.Mesh>(null);

  useFrame(() => {
    const spread = 0.55 + separationRef.current * 0.5;
    if (topSlab.current) topSlab.current.position.y = spread;
    if (bottomSlab.current) bottomSlab.current.position.y = -spread;
  });

  return (
    <group rotation={[0.42, -0.55, 0.14]}>
      <RoundedBox ref={topSlab} args={[2.5, 0.24, 1.8]} radius={0.1} smoothness={4} position={[0, 0.7, 0]}>
        <meshPhysicalMaterial color="#1a2ffb" roughness={0.15} metalness={0.15} clearcoat={0.95} />
      </RoundedBox>
      <RoundedBox args={[2.5, 0.24, 1.8]} radius={0.1} smoothness={4} position={[0, 0, 0]}>
        <meshPhysicalMaterial color="#f4f7fb" roughness={0.2} metalness={0.08} clearcoat={0.8} />
      </RoundedBox>
      <RoundedBox ref={bottomSlab} args={[2.5, 0.24, 1.8]} radius={0.1} smoothness={4} position={[0, -0.7, 0]}>
        <meshPhysicalMaterial color="#10131a" roughness={0.18} metalness={0.45} clearcoat={0.9} />
      </RoundedBox>
    </group>
  );
}

/**
 * Act 3 procedural sculpture: DermaScan (precision optical inference reticle).
 */
function DermaReticleSculpture() {
  const outerRing = useRef<THREE.Mesh>(null);
  const innerRing = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (outerRing.current) outerRing.current.rotation.z += delta * 0.35;
    if (innerRing.current) innerRing.current.rotation.x -= delta * 0.45;
  });

  return (
    <group>
      <mesh>
        <sphereGeometry args={[0.72, 36, 36]} />
        <meshPhysicalMaterial
          color="#1a2ffb"
          roughness={0.1}
          metalness={0.1}
          transmission={0.55}
          thickness={1.2}
          ior={1.45}
        />
      </mesh>
      <mesh ref={outerRing}>
        <torusGeometry args={[1.55, 0.08, 20, 72]} />
        <meshStandardMaterial color="#f4f7fb" roughness={0.22} metalness={0.2} />
      </mesh>
      <mesh ref={innerRing} rotation={[Math.PI / 3, 0, 0]}>
        <torusGeometry args={[1.18, 0.05, 16, 64]} />
        <meshStandardMaterial color="#10131a" roughness={0.2} metalness={0.75} />
      </mesh>
    </group>
  );
}

/**
 * Floating Noomo-style frosted voxel accents framing the hero model.
 */
function VoxelAccents() {
  const cubes = useMemo(
    () => [
      { pos: [-3.4, 1.2, -1.2] as [number, number, number], scale: 0.48 },
      { pos: [3.3, -1.1, -0.8] as [number, number, number], scale: 0.56 },
      { pos: [2.8, 1.6, -1.8] as [number, number, number], scale: 0.38 },
      { pos: [-2.9, -1.4, -1.5] as [number, number, number], scale: 0.42 },
    ],
    []
  );

  return (
    <group>
      {cubes.map((c, i) => (
        <Float key={i} speed={1.4 + i * 0.2} rotationIntensity={0.4} floatIntensity={0.6}>
          <RoundedBox position={c.pos} args={[c.scale, c.scale, c.scale]} radius={0.04} smoothness={2}>
            <meshPhysicalMaterial
              color="#eef3fa"
              roughness={0.25}
              metalness={0.05}
              transmission={0.45}
              thickness={0.6}
            />
          </RoundedBox>
        </Float>
      ))}
    </group>
  );
}

interface ScrollShowcaseSceneProps {
  progressRef: React.MutableRefObject<number>;
}

function ScrollShowcaseScene({ progressRef }: ScrollShowcaseSceneProps) {
  const { reducedMotion } = useScenePreferences();
  const actRefs = [
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
    useRef<THREE.Group>(null),
  ];
  const slabSpreadRef = useRef(0);

  useFrame((state, delta) => {
    const p = progressRef.current; // 0 → 1 across all 3 acts
    const actCount = SHOWCASE_ACTS.length;
    const scaled = p * actCount; // 0 → 3
    const t = state.clock.getElapsedTime();
    const damp = reducedMotion ? 1 : Math.min(1, delta * 7);

    actRefs.forEach((ref, index) => {
      const group = ref.current;
      if (!group) return;

      // Local signed distance from this act's center (-1 before, 0 centered, +1 after)
      const center = index + 0.5;
      const dist = scaled - center;
      const absDist = Math.abs(dist);

      // Smooth bell curve visibility
      const targetScale = THREE.MathUtils.clamp(1 - absDist * 1.15, 0, 1);
      const targetY = dist * 4.2;
      const targetRotY = dist * Math.PI * 0.85 + (reducedMotion ? 0 : t * 0.35);
      const targetRotX = Math.sin(t * 0.6 + index) * (reducedMotion ? 0 : 0.12);

      group.scale.setScalar(THREE.MathUtils.lerp(group.scale.x, targetScale, damp));
      group.position.y = THREE.MathUtils.lerp(group.position.y, targetY, damp);
      group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetRotY, damp);
      group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetRotX, damp);
      group.visible = group.scale.x > 0.01;

      if (index === 1) {
        slabSpreadRef.current = THREE.MathUtils.clamp(1 - absDist, 0, 1);
      }
    });
  });

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 8.2]} fov={38} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[5, 7, 8]} intensity={1.2} color="#ffffff" />
      <directionalLight position={[-6, -4, 4]} intensity={0.7} color="#1a2ffb" />

      <Environment resolution={256}>
        <Lightformer intensity={2.4} position={[4, 6, 5]} scale={[10, 4, 1]} color="#ffffff" />
        <Lightformer intensity={1.8} position={[-6, -2, 4]} scale={[6, 6, 1]} color="#1a2ffb" />
        <Lightformer intensity={1.3} position={[0, 5, -6]} scale={[10, 5, 1]} color="#dce6f7" />
      </Environment>

      <VoxelAccents />

      <group ref={actRefs[0]}>
        <AeternaSculpture />
      </group>
      <group ref={actRefs[1]}>
        <NexusSlabsSculpture separationRef={slabSpreadRef} />
      </group>
      <group ref={actRefs[2]}>
        <DermaReticleSculpture />
      </group>
    </>
  );
}

/**
 * Full Noomo-style scroll-pinned 3D showcase section.
 * Massive uppercase typography sits behind the transparent 3D <SceneView /> stage.
 */
export function ScrollShowcase() {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      scrub: 1,
      onUpdate: (self) => {
        progressRef.current = self.progress;
        const nextIdx = Math.min(
          SHOWCASE_ACTS.length - 1,
          Math.floor(self.progress * SHOWCASE_ACTS.length)
        );
        setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
      },
    });

    return () => trigger.kill();
  }, []);

  const current = SHOWCASE_ACTS[activeIndex];

  return (
    <section
      ref={sectionRef}
      aria-label="Featured 3D project showcase"
      className="relative h-[320vh] w-full bg-[#e4eaf3] text-[#0e1015]"
    >
      <div className="sticky top-0 flex h-screen w-full flex-col justify-between overflow-hidden px-6 py-10 md:px-12">
        {/* Top bar */}
        <div className="relative z-30 flex items-center justify-between text-xs font-mono uppercase tracking-widest text-[#5a6475]">
          <span>0{activeIndex + 1} / 0{SHOWCASE_ACTS.length}</span>
          <span>{current.tag}</span>
        </div>

        {/* Center stage: Giant uppercase typography behind 3D model */}
        <div className="relative flex flex-1 items-center justify-center">
          <h2
            className="pointer-events-none select-none text-center font-bold uppercase leading-none tracking-[-0.04em] text-[#0e1015] transition-opacity duration-300"
            style={{ fontSize: "clamp(3.2rem, 11.5vw, 10.5rem)" }}
          >
            {current.keyword}
          </h2>

          {/* Transparent 3D stage floating directly over the typography */}
          <SceneView className="pointer-events-none absolute inset-0 z-20">
            <ScrollShowcaseScene progressRef={progressRef} />
          </SceneView>
        </div>

        {/* Bottom metadata + CTA */}
        <div className="relative z-30 grid grid-cols-1 items-end gap-6 border-t border-[#0e1015]/15 pt-6 md:grid-cols-3">
          <div>
            <p className="font-mono text-xs uppercase tracking-wider text-[#5a6475]">
              Selected System
            </p>
            <h3 className="mt-1 text-2xl font-semibold tracking-tight">
              {current.title}
            </h3>
          </div>

          <div className="flex justify-start md:justify-center">
            <a
              href={current.href}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#0e1015] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#1a2ffb]"
            >
              View project
              <span aria-hidden="true">→</span>
            </a>
          </div>

          <p className="max-w-[38ch] text-sm leading-relaxed text-[#39404d] md:justify-self-end md:text-right">
            {current.description}
          </p>
        </div>
      </div>
    </section>
  );
}