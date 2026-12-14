"use client";

import React, { Suspense, useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, PerspectiveCamera } from "@react-three/drei";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import { SceneView, useScenePreferences } from "./SceneCanvas";

type MaterialVariant = "cobalt" | "ceramic" | "obsidian" | "steel";

interface CrossNodeSpec {
  id: number;
  variant: MaterialVariant;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

// Deterministic layout matching Wafi's palette (no SSR/client hydration mismatch)
const CROSS_SPECS: CrossNodeSpec[] = [
  { id: 0, variant: "cobalt", position: [0.0, 0.2, 0.4], rotation: [0.4, 0.5, 0.2], scale: 1.05 },
  { id: 1, variant: "ceramic", position: [-2.1, 1.1, -0.4], rotation: [1.1, 0.3, 0.7], scale: 0.96 },
  { id: 2, variant: "obsidian", position: [2.2, -0.8, -0.3], rotation: [0.2, 1.2, 0.5], scale: 1.0 },
  { id: 3, variant: "ceramic", position: [1.7, 1.4, -1.0], rotation: [0.8, 0.9, 0.1], scale: 0.88 },
  { id: 4, variant: "obsidian", position: [-1.8, -1.3, 0.3], rotation: [0.5, 0.2, 1.0], scale: 0.92 },
  { id: 5, variant: "cobalt", position: [-0.3, -1.8, -1.2], rotation: [1.3, 0.6, 0.4], scale: 0.86 },
  { id: 6, variant: "ceramic", position: [0.5, 1.9, -1.4], rotation: [0.3, 1.4, 0.8], scale: 0.82 },
  { id: 7, variant: "steel", position: [-2.8, -0.1, -1.1], rotation: [0.9, 0.4, 1.2], scale: 0.84 },
  { id: 8, variant: "cobalt", position: [2.9, 0.6, -0.8], rotation: [0.6, 1.1, 0.3], scale: 0.9 },
  { id: 9, variant: "obsidian", position: [0.9, -1.4, 0.9], rotation: [1.0, 0.8, 0.6], scale: 0.8 },
  { id: 10, variant: "ceramic", position: [-1.1, 1.6, 0.8], rotation: [0.2, 0.7, 1.1], scale: 0.84 },
  { id: 11, variant: "obsidian", position: [-0.2, 0.1, -1.9], rotation: [0.7, 0.3, 0.9], scale: 0.94 },
];

const BAR_AXES: [number, number, number][] = [
  [0, 0, 0],
  [0, 0, Math.PI / 2],
  [Math.PI / 2, 0, 0],
];

const CAP_OFFSETS: [number, number, number][] = [
  [0.95, 0, 0],
  [-0.95, 0, 0],
  [0, 0.95, 0],
  [0, -0.95, 0],
  [0, 0, 0.95],
  [0, 0, -0.95],
];

interface CrossBodyProps {
  spec: CrossNodeSpec;
  barGeometry: THREE.CylinderGeometry;
  capGeometry: THREE.SphereGeometry;
  material: THREE.MeshPhysicalMaterial;
  reducedMotion: boolean;
  registerBody: (id: number, body: RapierRigidBody | null) => void;
}

function CrossBody({
  spec,
  barGeometry,
  capGeometry,
  material,
  reducedMotion,
  registerBody,
}: CrossBodyProps) {
  const bodyRef = useRef<RapierRigidBody>(null);
  const impulse = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const api = bodyRef.current;
    if (!api || reducedMotion) return;

    const dt = Math.min(delta, 0.05);
    const t = api.translation();

    // Soft spring pull toward cluster center (x offset slightly right for hero balance)
    impulse
      .set(0.45 - t.x, -t.y, -t.z)
      .multiplyScalar(dt * 16 * spec.scale);

    api.applyImpulse(impulse, true);
  });

  const s = spec.scale;

  return (
    <RigidBody
      ref={(node) => {
        bodyRef.current = node;
        registerBody(spec.id, node);
      }}
      position={spec.position}
      rotation={spec.rotation}
      linearDamping={3.6}
      angularDamping={1.8}
      restitution={0.25}
      friction={0.4}
      colliders={false}
    >
      {/* Compound cross colliders keep physics accurate and fast */}
      <CuboidCollider args={[0.98 * s, 0.32 * s, 0.32 * s]} />
      <CuboidCollider args={[0.32 * s, 0.98 * s, 0.32 * s]} />
      <CuboidCollider args={[0.32 * s, 0.32 * s, 0.98 * s]} />

      <group scale={s}>
        {BAR_AXES.map((rot, idx) => (
          <mesh
            key={`bar-${idx}`}
            geometry={barGeometry}
            material={material}
            rotation={rot}
            castShadow
            receiveShadow
          />
        ))}
        {CAP_OFFSETS.map((pos, idx) => (
          <mesh
            key={`cap-${idx}`}
            geometry={capGeometry}
            material={material}
            position={pos}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </RigidBody>
  );
}

/**
 * Invisible kinematic sphere that tracks the user's pointer in 3D space
 * and pushes colliding sculptures smoothly out of the way.
 */
function PointerRepulsor({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<RapierRigidBody>(null);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ pointer, viewport }) => {
    if (!ref.current || reducedMotion) return;
    target.set(
      (pointer.x * viewport.width) / 2,
      (pointer.y * viewport.height) / 2,
      0.35
    );
    ref.current.setNextKinematicTranslation(target);
  });

  return (
    <RigidBody ref={ref} type="kinematicPosition" colliders={false}>
      <BallCollider args={[1.25]} />
    </RigidBody>
  );
}

export function HeroPhysicsScene() {
  const { reducedMotion } = useScenePreferences();
  const bodiesMap = useRef<Map<number, RapierRigidBody>>(new Map());

  const registerBody = useCallback((id: number, body: RapierRigidBody | null) => {
    if (body) bodiesMap.current.set(id, body);
    else bodiesMap.current.delete(id);
  }, []);

  // Shared geometries & materials (allocated once, disposed cleanly)
  const { barGeometry, capGeometry, materials } = useMemo(() => {
    const barGeo = new THREE.CylinderGeometry(0.32, 0.32, 1.9, 28);
    const capGeo = new THREE.SphereGeometry(0.32, 24, 24);

    const mats: Record<MaterialVariant, THREE.MeshPhysicalMaterial> = {
      cobalt: new THREE.MeshPhysicalMaterial({
        color: "#1a2ffb",
        roughness: 0.2,
        metalness: 0.12,
        clearcoat: 0.85,
        clearcoatRoughness: 0.15,
      }),
      ceramic: new THREE.MeshPhysicalMaterial({
        color: "#f4f7fb",
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.55,
        clearcoatRoughness: 0.22,
      }),
      obsidian: new THREE.MeshPhysicalMaterial({
        color: "#10131a",
        roughness: 0.16,
        metalness: 0.38,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      }),
      steel: new THREE.MeshPhysicalMaterial({
        color: "#8d9cb5",
        roughness: 0.26,
        metalness: 0.65,
        clearcoat: 0.4,
      }),
    };

    return { barGeometry: barGeo, capGeometry: capGeo, materials: mats };
  }, []);

  // Click anywhere in the hero stage to apply a radial scatter impulse
  const triggerScatter = useCallback(() => {
    if (reducedMotion) return;
    bodiesMap.current.forEach((body) => {
      const p = body.translation();
      const dir = new THREE.Vector3(p.x - 0.45, p.y, p.z).normalize();
      body.applyImpulse(dir.multiplyScalar(14), true);
      body.applyTorqueImpulse(
        {
          x: (Math.random() - 0.5) * 6,
          y: (Math.random() - 0.5) * 6,
          z: (Math.random() - 0.5) * 6,
        },
        true
      );
    });
  }, [reducedMotion]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 11]} fov={36} />
      <ambientLight intensity={0.45} />
      <directionalLight position={[6, 8, 9]} intensity={1.1} color="#ffffff" />
      <directionalLight position={[-7, -4, 5]} intensity={0.75} color="#1a2ffb" />

      {/* Studio softbox reflections for Lusion-style glossy ceramic & obsidian */}
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 4, 0, 0]}>
          <Lightformer
            form="rect"
            intensity={2.6}
            position={[0, 6, 4]}
            scale={[10, 4, 1]}
            color="#ffffff"
          />
          <Lightformer
            form="circle"
            intensity={2.2}
            position={[-6, -3, 5]}
            scale={5}
            color="#1a2ffb"
          />
          <Lightformer
            form="rect"
            intensity={1.5}
            position={[7, 2, -4]}
            scale={[8, 6, 1]}
            color="#e4eaf3"
          />
          <Lightformer
            form="ring"
            intensity={1.2}
            position={[0, -6, 2]}
            scale={8}
            color="#9db4ff"
          />
        </group>
      </Environment>

      {/* Invisible click plane to trigger scatter */}
      <mesh
        position={[0, 0, -3]}
        onClick={triggerScatter}
        visible={false}
      >
        <planeGeometry args={[30, 20]} />
        <meshBasicMaterial />
      </mesh>

      <Suspense fallback={null}>
        <Physics gravity={[0, 0, 0]} timeStep="vary">
          <PointerRepulsor reducedMotion={reducedMotion} />
          {CROSS_SPECS.map((spec) => (
            <CrossBody
              key={spec.id}
              spec={spec}
              barGeometry={barGeometry}
              capGeometry={capGeometry}
              material={materials[spec.variant]}
              reducedMotion={reducedMotion}
              registerBody={registerBody}
            />
          ))}
        </Physics>
      </Suspense>
    </>
  );
}

interface HeroPhysicsProps {
  className?: string;
}

/**
 * Drop inside your HeroFrame container.
 * Renders via the shared SceneCanvas <View> with an automatic SVG fallback.
 */
export function HeroPhysics({ className = "h-full w-full" }: HeroPhysicsProps) {
  return (
    <SceneView
      interactive
      className={className}
      fallback={
        <div className="grid h-full w-full place-items-center">
          <svg viewBox="0 0 600 420" className="h-full w-full max-w-[460px]" fill="none" aria-hidden="true">
            <rect x="240" y="90" width="120" height="240" rx="20" fill="#10131a" />
            <rect x="180" y="150" width="240" height="120" rx="20" fill="#1a2ffb" />
            <rect x="260" y="170" width="80" height="80" rx="14" fill="#f4f7fb" />
          </svg>
        </div>
      }
    >
      <HeroPhysicsScene />
    </SceneView>
  );
}