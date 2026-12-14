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
import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import {
  BallCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import {
  SceneView,
  SharedStudioLights,
  useScenePreferences,
} from "./SceneCanvas";

type MaterialVariant = "cobalt" | "ceramic" | "obsidian" | "steel";

interface CrossNodeSpec {
  id: number;
  variant: MaterialVariant;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
}

const CLUSTER_OFFSET_X = 0.2;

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

const FLUID_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FLUID_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uVelocity;
  uniform float uAspect;

  varying vec2 vUv;

  void main() {
    vec2 aspect = vec2(uAspect, 1.0);
    vec2 diff = (vUv - uPointer) * aspect;
    float dist = length(diff);

    float speed = clamp(length(uVelocity), 0.0, 2.2);
    vec2 flowUv = vUv + uVelocity * 0.035 * exp(-dist * 2.8);

    float ambientWave =
      sin(flowUv.x * 6.0 + uTime * 0.45) *
      cos(flowUv.y * 5.0 - uTime * 0.35);

    float ripple = sin(dist * 24.0 - uTime * 3.2) * exp(-dist * 4.4);
    float cursorGlow = exp(-dist * 3.1) * (0.28 + speed * 0.52);

    vec3 iceBase = vec3(0.957, 0.969, 0.984);
    vec3 cobalt = vec3(0.102, 0.184, 0.984);
    vec3 periwinkle = vec3(0.616, 0.706, 1.0);
    vec3 cyanIridescent = vec3(0.42, 0.86, 0.98);

    float iridescence = 0.5 + 0.5 * sin(dist * 10.0 - uTime * 1.4 + ambientWave * 1.8);
    vec3 tint = mix(periwinkle, cobalt, clamp(cursorGlow * 1.15, 0.0, 1.0));
    tint = mix(tint, cyanIridescent, iridescence * 0.35 * clamp(speed + 0.2, 0.0, 1.0));

    float field = clamp(
      cursorGlow * 0.34 +
        abs(ripple) * (0.04 + speed * 0.11) +
        max(0.0, ambientWave) * 0.045,
      0.0,
      0.42
    );

    vec3 color = mix(iceBase, tint, clamp(cursorGlow * 0.85 + 0.25, 0.0, 1.0));
    gl_FragColor = vec4(color, field);
  }
`;

interface CrossMeshGroupProps {
  scale: number;
  barGeometry: THREE.CylinderGeometry;
  capGeometry: THREE.SphereGeometry;
  material: THREE.MeshPhysicalMaterial;
}

function CrossMeshGroup({
  scale,
  barGeometry,
  capGeometry,
  material,
}: CrossMeshGroupProps) {
  return (
    <group scale={scale}>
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
  );
}

function FluidBackdropPlane({ reducedMotion }: { reducedMotion: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const smoothPointer = useRef(new THREE.Vector2(0.55, 0.5));
  const smoothVelocity = useRef(new THREE.Vector2(0, 0));
  const lastTarget = useRef(new THREE.Vector2(0.55, 0.5));

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.55, 0.5) },
      uVelocity: { value: new THREE.Vector2(0, 0) },
      uAspect: { value: 1.55 },
    }),
    []
  );

  useFrame(({ camera, pointer, size, viewport }, delta) => {
    const mesh = meshRef.current;
    const mat = materialRef.current;
    if (!mat) return;

    const vp = viewport.getCurrentViewport(camera, [0, 0, -4.5]);
    const aspect =
      camera instanceof THREE.PerspectiveCamera && camera.aspect > 0
        ? camera.aspect
        : size.height > 0
          ? size.width / size.height
          : 1.55;
    if (mesh) {
      mesh.scale.set(vp.height * aspect, vp.height, 1);
    }
    mat.uniforms.uAspect.value = aspect;

    if (reducedMotion) {
      mat.uniforms.uVelocity.value.set(0, 0);
      return;
    }

    const dt = Math.min(delta, 0.05);
    const targetX = THREE.MathUtils.clamp(pointer.x * 0.5 + 0.5, 0, 1);
    const targetY = THREE.MathUtils.clamp(pointer.y * 0.5 + 0.5, 0, 1);

    const vx = dt > 0 ? (targetX - lastTarget.current.x) / dt : 0;
    const vy = dt > 0 ? (targetY - lastTarget.current.y) / dt : 0;
    lastTarget.current.set(targetX, targetY);

    const lerpFactor = 1 - Math.exp(-dt * 8);
    smoothPointer.current.x = THREE.MathUtils.lerp(
      smoothPointer.current.x,
      targetX,
      lerpFactor
    );
    smoothPointer.current.y = THREE.MathUtils.lerp(
      smoothPointer.current.y,
      targetY,
      lerpFactor
    );

    const velLerp = 1 - Math.exp(-dt * 6);
    smoothVelocity.current.x = THREE.MathUtils.lerp(
      smoothVelocity.current.x,
      THREE.MathUtils.clamp(vx * 0.35, -2, 2),
      velLerp
    );
    smoothVelocity.current.y = THREE.MathUtils.lerp(
      smoothVelocity.current.y,
      THREE.MathUtils.clamp(vy * 0.35, -2, 2),
      velLerp
    );

    mat.uniforms.uTime.value += dt;
    mat.uniforms.uPointer.value.copy(smoothPointer.current);
    mat.uniforms.uVelocity.value.copy(smoothVelocity.current);
  });

  return (
    <mesh
      ref={meshRef}
      position={[0, 0, -4.5]}
      scale={[16, 10, 1]}
      renderOrder={-1}
    >
      <planeGeometry args={[1, 1, 1, 1]} />
      <shaderMaterial
        ref={materialRef}
        transparent
        depthWrite={false}
        uniforms={uniforms}
        vertexShader={FLUID_VERTEX_SHADER}
        fragmentShader={FLUID_FRAGMENT_SHADER}
      />
    </mesh>
  );
}

interface StaticCrossClusterProps {
  barGeometry: THREE.CylinderGeometry;
  capGeometry: THREE.SphereGeometry;
  materials: Record<MaterialVariant, THREE.MeshPhysicalMaterial>;
  reducedMotion: boolean;
}

/**
 * Lightweight immediate render shown before Rapier WASM finishes initializing
 * (or permanently under prefers-reduced-motion) so startup never blocks.
 */
function StaticCrossCluster({
  barGeometry,
  capGeometry,
  materials,
  reducedMotion,
}: StaticCrossClusterProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!groupRef.current || reducedMotion) return;
    const t = state.clock.getElapsedTime();
    groupRef.current.rotation.y = Math.sin(t * 0.25) * 0.08;
    groupRef.current.position.y = Math.sin(t * 0.4) * 0.06;
  });

  return (
    <group ref={groupRef} position={[CLUSTER_OFFSET_X, 0, 0]}>
      {CROSS_SPECS.map((spec) => (
        <group
          key={spec.id}
          position={spec.position}
          rotation={spec.rotation}
        >
          <CrossMeshGroup
            scale={spec.scale}
            barGeometry={barGeometry}
            capGeometry={capGeometry}
            material={materials[spec.variant]}
          />
        </group>
      ))}
    </group>
  );
}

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
  const initialPosition = useMemo<[number, number, number]>(
    () => [
      spec.position[0] + CLUSTER_OFFSET_X,
      spec.position[1],
      spec.position[2],
    ],
    [spec.position]
  );

  useFrame((_, delta) => {
    const api = bodyRef.current;
    if (!api || reducedMotion) return;

    const dt = Math.min(delta, 0.05);
    const t = api.translation();

    // Soft spring pull toward cluster center (aligned with StaticCrossCluster X offset)
    impulse
      .set(CLUSTER_OFFSET_X - t.x, -t.y, -t.z)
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
      position={initialPosition}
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

      <CrossMeshGroup
        scale={s}
        barGeometry={barGeometry}
        capGeometry={capGeometry}
        material={material}
      />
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
  const [physicsReady, setPhysicsReady] = useState(false);
  const bodiesMap = useRef<Map<number, RapierRigidBody>>(new Map());

  useEffect(() => {
    if (reducedMotion) return;

    let idleId: number | null = null;
    let timerId: number | null = null;

    const rafId = window.requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === "function") {
        idleId = window.requestIdleCallback(
          () => setPhysicsReady(true),
          { timeout: 180 }
        );
      } else {
        timerId = window.setTimeout(() => setPhysicsReady(true), 60);
      }
    });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (idleId !== null && typeof window.cancelIdleCallback === "function") {
        window.cancelIdleCallback(idleId);
      }
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [reducedMotion]);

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

  useEffect(() => {
    return () => {
      barGeometry.dispose();
      capGeometry.dispose();
      Object.values(materials).forEach((mat) => mat.dispose());
    };
  }, [barGeometry, capGeometry, materials]);

  // Click anywhere in the hero stage to apply a radial scatter impulse
  const triggerScatter = useCallback(() => {
    if (reducedMotion || !physicsReady) return;
    bodiesMap.current.forEach((body) => {
      const p = body.translation();
      const dir = new THREE.Vector3(p.x - CLUSTER_OFFSET_X, p.y, p.z).normalize();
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
  }, [reducedMotion, physicsReady]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 11]} fov={36} />
      <SharedStudioLights accentIntensity={0.85} />
      <FluidBackdropPlane reducedMotion={reducedMotion} />

      {/* Invisible click plane to trigger scatter */}
      <mesh
        position={[0, 0, -3]}
        onClick={triggerScatter}
        visible={false}
      >
        <planeGeometry args={[30, 20]} />
        <meshBasicMaterial />
      </mesh>

      {physicsReady && !reducedMotion ? (
        <Suspense
          fallback={
            <StaticCrossCluster
              barGeometry={barGeometry}
              capGeometry={capGeometry}
              materials={materials}
              reducedMotion={reducedMotion}
            />
          }
        >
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
      ) : (
        <StaticCrossCluster
          barGeometry={barGeometry}
          capGeometry={capGeometry}
          materials={materials}
          reducedMotion={reducedMotion}
        />
      )}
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
export function HeroPhysics({ className = "h-full w-full" }: HeroPhysicsProps): React.JSX.Element {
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
