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
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import {
  BallCollider,
  CapsuleCollider,
  Physics,
  RigidBody,
  type RapierRigidBody,
} from "@react-three/rapier";
import {
  SceneView,
  SharedStudioLights,
  useScenePreferences,
} from "./SceneCanvas";

const MODEL_PATH = "/linux-char.glb";
const TARGET_MODEL_SIZE = 3.85;
const CLUSTER_OFFSET_X = 0.05;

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

    // Feather smoothly toward edges so no rectangular shader seam shows over #f4f7fb
    float edgeFade = smoothstep(0.56, 0.22, length(vUv - 0.5));
    float field = clamp(
      (cursorGlow * 0.34 +
        abs(ripple) * (0.04 + speed * 0.11) +
        max(0.0, ambientWave) * 0.045) *
        edgeFade,
      0.0,
      0.4
    );

    vec3 color = mix(iceBase, tint, clamp(cursorGlow * 0.85 + 0.25, 0.0, 1.0));
    gl_FragColor = vec4(color, field);
  }
`;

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

/**
 * Loads and normalizes /public/linux-char.glb so its bounding box is centered
 * at [0, 0, 0] and scaled uniformly to TARGET_MODEL_SIZE.
 */
function NormalizedLinuxModel() {
  const { scene } = useGLTF(MODEL_PATH);

  const centeredGroup = useMemo(() => {
    const root = new THREE.Group();
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = TARGET_MODEL_SIZE / maxDim;

    clone.scale.multiplyScalar(scale);
    clone.position.set(
      -center.x * scale,
      -center.y * scale,
      -center.z * scale
    );

    clone.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    root.add(clone);
    return root;
  }, [scene]);

  return <primitive object={centeredGroup} />;
}

function StaticPlaceholderSculpture() {
  return (
    <group position={[CLUSTER_OFFSET_X, 0, 0]}>
      <mesh>
        <capsuleGeometry args={[0.9, 1.35, 16, 28]} />
        <meshStandardMaterial color="#10131a" roughness={0.35} metalness={0.2} />
      </mesh>
    </group>
  );
}

interface InteractiveSpinState {
  dragging: boolean;
  lastX: number;
  lastY: number;
  yaw: number;
  pitch: number;
  moved: boolean;
}

function StaticLinuxHero({
  reducedMotion,
  spinStateRef,
}: {
  reducedMotion: boolean;
  spinStateRef: React.MutableRefObject<InteractiveSpinState>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 7);
    const t = state.clock.getElapsedTime();

    const idleYaw = reducedMotion ? -0.25 : Math.sin(t * 0.45) * 0.22 - 0.15;
    const idlePitch = reducedMotion ? 0 : Math.sin(t * 0.6) * 0.05;
    const pointerYaw = reducedMotion ? 0 : state.pointer.x * 0.35;
    const pointerPitch = reducedMotion ? 0 : -state.pointer.y * 0.2;

    const targetYaw = spinStateRef.current.yaw + idleYaw + pointerYaw;
    const targetPitch = THREE.MathUtils.clamp(
      spinStateRef.current.pitch + idlePitch + pointerPitch,
      -0.65,
      0.65
    );

    group.rotation.y = THREE.MathUtils.lerp(group.rotation.y, targetYaw, damp);
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetPitch, damp);
    group.position.y = reducedMotion ? 0 : Math.sin(t * 0.85) * 0.1;
  });

  return (
    <group ref={groupRef} position={[CLUSTER_OFFSET_X, 0, 0]}>
      <NormalizedLinuxModel />
    </group>
  );
}

function PhysicsLinuxHero({
  reducedMotion,
  bodyRef,
  spinStateRef,
}: {
  reducedMotion: boolean;
  bodyRef: React.RefObject<RapierRigidBody | null>;
  spinStateRef: React.MutableRefObject<InteractiveSpinState>;
}) {
  const visualRef = useRef<THREE.Group>(null);
  const impulse = useMemo(() => new THREE.Vector3(), []);
  const home = useMemo(() => new THREE.Vector3(CLUSTER_OFFSET_X, 0, 0), []);

  useFrame((state, delta) => {
    const api = bodyRef.current;
    const dt = Math.min(delta, 0.05);

    if (api && !reducedMotion) {
      const t = api.translation();
      impulse
        .set(home.x - t.x, home.y - t.y, home.z - t.z)
        .multiplyScalar(dt * 36);
      api.applyImpulse(impulse, true);

      // Gentle uprighting torque toward user drag target + pointer look
      const rot = api.rotation();
      const currentQuat = new THREE.Quaternion(rot.x, rot.y, rot.z, rot.w);
      const targetEuler = new THREE.Euler(
        THREE.MathUtils.clamp(
          spinStateRef.current.pitch - state.pointer.y * 0.18,
          -0.65,
          0.65
        ),
        spinStateRef.current.yaw +
          state.pointer.x * 0.32 +
          Math.sin(state.clock.getElapsedTime() * 0.45) * 0.14 -
          0.12,
        0
      );
      const targetQuat = new THREE.Quaternion().setFromEuler(targetEuler);
      const deltaQuat = targetQuat.multiply(currentQuat.invert());
      if (deltaQuat.w < 0) {
        deltaQuat.set(-deltaQuat.x, -deltaQuat.y, -deltaQuat.z, -deltaQuat.w);
      }
      api.applyTorqueImpulse(
        {
          x: deltaQuat.x * dt * 26,
          y: deltaQuat.y * dt * 26,
          z: deltaQuat.z * dt * 26,
        },
        true
      );
    }

    if (visualRef.current && !reducedMotion) {
      visualRef.current.position.y =
        Math.sin(state.clock.getElapsedTime() * 1.1) * 0.06;
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      position={[CLUSTER_OFFSET_X, 0, 0]}
      linearDamping={4.2}
      angularDamping={3.4}
      restitution={0.35}
      friction={0.4}
      colliders={false}
    >
      <CapsuleCollider args={[0.95, 1.05]} />
      <group ref={visualRef}>
        <NormalizedLinuxModel />
      </group>
    </RigidBody>
  );
}

/**
 * Invisible kinematic sphere that tracks the user's pointer in 3D space
 * and nudges the character smoothly when moving the cursor across the stage.
 */
function PointerRepulsor({ reducedMotion }: { reducedMotion: boolean }) {
  const ref = useRef<RapierRigidBody>(null);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ pointer, viewport }) => {
    if (!ref.current || reducedMotion) return;
    target.set(
      (pointer.x * viewport.width) / 2,
      (pointer.y * viewport.height) / 2,
      0.55
    );
    ref.current.setNextKinematicTranslation(target);
  });

  return (
    <RigidBody ref={ref} type="kinematicPosition" colliders={false}>
      <BallCollider args={[1.05]} />
    </RigidBody>
  );
}

export function HeroPhysicsScene() {
  const { reducedMotion } = useScenePreferences();
  const [physicsReady, setPhysicsReady] = useState(false);
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const spinStateRef = useRef<InteractiveSpinState>({
    dragging: false,
    lastX: 0,
    lastY: 0,
    yaw: -0.15,
    pitch: 0.04,
    moved: false,
  });

  useEffect(() => {
    useGLTF.preload(MODEL_PATH);
  }, []);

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

  const handlePointerDown = useCallback(
    (e: { clientX: number; clientY: number }) => {
      spinStateRef.current.dragging = true;
      spinStateRef.current.lastX = e.clientX;
      spinStateRef.current.lastY = e.clientY;
      spinStateRef.current.moved = false;
    },
    []
  );

  const handlePointerMove = useCallback(
    (e: { clientX: number; clientY: number }) => {
      const state = spinStateRef.current;
      if (!state.dragging || reducedMotion) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        state.moved = true;
      }
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.yaw += dx * 0.012;
      state.pitch = THREE.MathUtils.clamp(state.pitch + dy * 0.008, -0.65, 0.65);
    },
    [reducedMotion]
  );

  const handlePointerUp = useCallback(() => {
    const state = spinStateRef.current;
    const wasClick = state.dragging && !state.moved;
    state.dragging = false;

    if (wasClick && !reducedMotion) {
      state.yaw += Math.PI * 0.45;
      const api = bodyRef.current;
      if (api) {
        api.applyImpulse({ x: 0, y: 4.5, z: -1.5 }, true);
        api.applyTorqueImpulse({ x: 0.4, y: 5.5, z: 0 }, true);
      }
    }
  }, [reducedMotion]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 9.6]} fov={36} />
      <SharedStudioLights accentIntensity={0.95} />
      <directionalLight position={[-4, 5, 6]} intensity={0.9} color="#ffffff" />
      <FluidBackdropPlane reducedMotion={reducedMotion} />

      {/* Invisible interactive plane for drag-rotate and click-impulse */}
      <mesh
        position={[0, 0, 1.5]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          spinStateRef.current.dragging = false;
        }}
        visible={false}
      >
        <planeGeometry args={[28, 18]} />
        <meshBasicMaterial />
      </mesh>

      <Suspense fallback={<StaticPlaceholderSculpture />}>
        {physicsReady && !reducedMotion ? (
          <Physics gravity={[0, 0, 0]} timeStep="vary">
            <PointerRepulsor reducedMotion={reducedMotion} />
            <PhysicsLinuxHero
              reducedMotion={reducedMotion}
              bodyRef={bodyRef}
              spinStateRef={spinStateRef}
            />
          </Physics>
        ) : (
          <StaticLinuxHero
            reducedMotion={reducedMotion}
            spinStateRef={spinStateRef}
          />
        )}
      </Suspense>
    </>
  );
}

interface HeroPhysicsProps {
  className?: string;
}

/**
 * Drop inside HeroFrame container.
 * Renders /public/linux-char.glb via the shared SceneCanvas <View> with SVG fallback.
 */
export function HeroPhysics({
  className = "h-full w-full",
}: HeroPhysicsProps): React.JSX.Element {
  return (
    <SceneView
      interactive
      className={className}
      fallback={
        <div className="grid h-full w-full place-items-center">
          <svg
            viewBox="0 0 320 320"
            className="h-full w-full max-w-[300px]"
            fill="none"
            aria-hidden="true"
          >
            <ellipse cx="160" cy="180" rx="76" ry="96" fill="#10131a" />
            <ellipse cx="160" cy="195" rx="48" ry="66" fill="#f4f7fb" />
            <circle cx="142" cy="108" r="14" fill="#f4f7fb" />
            <circle cx="178" cy="108" r="14" fill="#f4f7fb" />
            <circle cx="144" cy="110" r="6" fill="#0e1015" />
            <circle cx="176" cy="110" r="6" fill="#0e1015" />
            <path d="M142 128L160 144L178 128Z" fill="#f59e0b" />
            <ellipse cx="122" cy="264" rx="28" ry="14" fill="#f59e0b" />
            <ellipse cx="198" cy="264" rx="28" ry="14" fill="#f59e0b" />
          </svg>
        </div>
      }
    >
      <HeroPhysicsScene />
    </SceneView>
  );
}
