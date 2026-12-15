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
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { PerspectiveCamera, useGLTF } from "@react-three/drei";
import {
  BallCollider,
  CapsuleCollider,
  CuboidCollider,
  Physics,
  RigidBody,
  useAfterPhysicsStep,
  type RapierRigidBody,
} from "@react-three/rapier";
import {
  SceneView,
  SharedStudioLights,
  useScenePreferences,
} from "./SceneCanvas";
import {
  MAX_BODY_TILT_RAD,
  MAX_BODY_YAW_RAD,
  MAX_YAW_RAD,
  REST_OFFSET_FALLBACK_X,
  TARGET_MODEL_SIZE,
  clampDragYaw,
  clampEulerAndAngvel,
  getHeroWallBounds,
  getRestingHomeX,
  getRestingHomeY,
} from "./heroPhysicsMath";

const MODEL_PATH = "/linux-char.glb";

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
  const { viewport } = useThree();
  const [initialPos] = useState<[number, number, number]>(() => [
    getRestingHomeX(viewport.width),
    getRestingHomeY(viewport.width),
    0,
  ]);

  return (
    <group position={initialPos}>
      <mesh>
        <capsuleGeometry args={[0.74, 1.07, 16, 24]} />
        <meshStandardMaterial color="#10131a" roughness={0.35} metalness={0.2} />
      </mesh>
    </group>
  );
}

interface InteractiveThrowState {
  dragging: boolean;
  moved: boolean;
  worldX: number;
  worldY: number;
  velX: number;
  velY: number;
  lastTimestamp: number;
  yaw: number;
  pitch: number;
}

function StaticLinuxHero({
  reducedMotion,
  throwStateRef,
}: {
  reducedMotion: boolean;
  throwStateRef: React.MutableRefObject<InteractiveThrowState>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const [initialPos] = useState<[number, number, number]>(() => [
    getRestingHomeX(viewport.width),
    getRestingHomeY(viewport.width),
    0,
  ]);

  useFrame((state, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const dt = Math.min(delta, 0.05);
    const damp = reducedMotion ? 1 : 1 - Math.exp(-dt * 7);
    const t = state.clock.getElapsedTime();

    if (!throwStateRef.current.dragging && !reducedMotion) {
      const returnLerp = 1 - Math.exp(-dt * 4);
      throwStateRef.current.yaw = THREE.MathUtils.lerp(
        throwStateRef.current.yaw,
        0,
        returnLerp
      );
      throwStateRef.current.pitch = THREE.MathUtils.lerp(
        throwStateRef.current.pitch,
        0,
        returnLerp
      );
    }

    const homeX = getRestingHomeX(state.viewport.width);
    const homeY = getRestingHomeY(state.viewport.width);

    const idleYaw = reducedMotion ? -0.15 : Math.sin(t * 0.45) * 0.16 - 0.12;
    const idlePitch = reducedMotion ? 0 : Math.sin(t * 0.6) * 0.05;
    const pointerYaw = reducedMotion ? 0 : state.pointer.x * 0.28;
    const pointerPitch = reducedMotion ? 0 : -state.pointer.y * 0.16;

    group.position.x = THREE.MathUtils.lerp(group.position.x, homeX, damp);
    group.position.y = THREE.MathUtils.lerp(
      group.position.y,
      homeY + (reducedMotion ? 0 : Math.sin(t * 0.85) * 0.08),
      damp
    );
    group.rotation.y = THREE.MathUtils.lerp(
      group.rotation.y,
      THREE.MathUtils.clamp(
        throwStateRef.current.yaw + idleYaw + pointerYaw,
        -MAX_BODY_YAW_RAD,
        MAX_BODY_YAW_RAD
      ),
      damp
    );
    group.rotation.x = THREE.MathUtils.lerp(
      group.rotation.x,
      THREE.MathUtils.clamp(
        throwStateRef.current.pitch + idlePitch + pointerPitch,
        -MAX_BODY_TILT_RAD,
        MAX_BODY_TILT_RAD
      ),
      damp
    );
  });

  return (
    <group ref={groupRef} position={initialPos}>
      <NormalizedLinuxModel />
    </group>
  );
}

/**
 * Dynamic kinematic walls matched to the hero viewport bounds so Tux bounces
 * inside the full hero area when thrown, instead of disappearing off-screen.
 */
function HeroViewportWalls() {
  const { viewport } = useThree();
  const [initialBounds] = useState(() =>
    getHeroWallBounds(viewport.width, viewport.height)
  );
  const leftWall = useRef<RapierRigidBody>(null);
  const rightWall = useRef<RapierRigidBody>(null);
  const topWall = useRef<RapierRigidBody>(null);
  const bottomWall = useRef<RapierRigidBody>(null);

  useFrame(({ viewport: currentViewport }) => {
    const { halfW, halfH } = getHeroWallBounds(
      currentViewport.width,
      currentViewport.height
    );

    leftWall.current?.setNextKinematicTranslation({ x: -halfW, y: 0, z: 0 });
    rightWall.current?.setNextKinematicTranslation({ x: halfW, y: 0, z: 0 });
    topWall.current?.setNextKinematicTranslation({ x: 0, y: halfH, z: 0 });
    bottomWall.current?.setNextKinematicTranslation({ x: 0, y: -halfH, z: 0 });
  });

  return (
    <>
      <RigidBody
        ref={leftWall}
        position={[-initialBounds.halfW, 0, 0]}
        type="kinematicPosition"
        colliders={false}
        restitution={0.75}
      >
        <CuboidCollider args={[0.5, 16, 4]} />
      </RigidBody>
      <RigidBody
        ref={rightWall}
        position={[initialBounds.halfW, 0, 0]}
        type="kinematicPosition"
        colliders={false}
        restitution={0.75}
      >
        <CuboidCollider args={[0.5, 16, 4]} />
      </RigidBody>
      <RigidBody
        ref={topWall}
        position={[0, initialBounds.halfH, 0]}
        type="kinematicPosition"
        colliders={false}
        restitution={0.75}
      >
        <CuboidCollider args={[24, 0.5, 4]} />
      </RigidBody>
      <RigidBody
        ref={bottomWall}
        position={[0, -initialBounds.halfH, 0]}
        type="kinematicPosition"
        colliders={false}
        restitution={0.75}
      >
        <CuboidCollider args={[24, 0.5, 4]} />
      </RigidBody>
      {/* Keep Tux inside visible depth */}
      <RigidBody type="fixed" position={[0, 0, -3]} colliders={false} restitution={0.6}>
        <CuboidCollider args={[24, 16, 0.5]} />
      </RigidBody>
      <RigidBody type="fixed" position={[0, 0, 3]} colliders={false} restitution={0.6}>
        <CuboidCollider args={[24, 16, 0.5]} />
      </RigidBody>
    </>
  );
}

function PhysicsLinuxHero({
  reducedMotion,
  bodyRef,
  throwStateRef,
}: {
  reducedMotion: boolean;
  bodyRef: React.RefObject<RapierRigidBody | null>;
  throwStateRef: React.MutableRefObject<InteractiveThrowState>;
}) {
  const { viewport } = useThree();
  const [initialPos] = useState<[number, number, number]>(() => [
    getRestingHomeX(viewport.width),
    getRestingHomeY(viewport.width),
    0,
  ]);
  const visualRef = useRef<THREE.Group>(null);
  const impulse = useMemo(() => new THREE.Vector3(), []);
  const scratchRef = useRef({
    quat: new THREE.Quaternion(),
    euler: new THREE.Euler(0, 0, 0, "YXZ"),
    targetEuler: new THREE.Euler(0, 0, 0, "YXZ"),
    targetQuat: new THREE.Quaternion(),
    deltaQuat: new THREE.Quaternion(),
  });

  // Clamp rotation immediately after each physics step and before Rapier syncs meshes
  useAfterPhysicsStep(() => {
    const api = bodyRef.current;
    if (!api || reducedMotion) return;

    const { quat: scratchQuat, euler: scratchEuler } = scratchRef.current;
    const rot = api.rotation();
    scratchQuat.set(rot.x, rot.y, rot.z, rot.w);
    scratchEuler.setFromQuaternion(scratchQuat, "YXZ");

    const av = api.angvel();
    const clampedResult = clampEulerAndAngvel(scratchEuler, av);
    if (!clampedResult.clamped) return;

    scratchEuler.set(
      clampedResult.euler.x,
      clampedResult.euler.y,
      clampedResult.euler.z,
      "YXZ"
    );
    scratchQuat.setFromEuler(scratchEuler);
    api.setRotation(
      {
        x: scratchQuat.x,
        y: scratchQuat.y,
        z: scratchQuat.z,
        w: scratchQuat.w,
      },
      true
    );
    api.setAngvel(clampedResult.angvel, true);
  });

  useFrame((state, delta) => {
    const api = bodyRef.current;
    const dt = Math.min(delta, 0.05);
    const throwState = throwStateRef.current;
    const {
      quat: scratchQuat,
      targetEuler,
      targetQuat,
      deltaQuat,
    } = scratchRef.current;

    if (api && !reducedMotion) {
      const t = api.translation();
      const homeX = getRestingHomeX(state.viewport.width);
      const homeY = getRestingHomeY(state.viewport.width);

      if (throwState.dragging) {
        // Carry Tux smoothly toward cursor while dragging
        const pullX = (throwState.worldX - t.x) * 14;
        const pullY = (throwState.worldY - t.y) * 14;
        api.setLinvel({ x: pullX, y: pullY, z: -t.z * 8 }, true);
      } else {
        const returnLerp = 1 - Math.exp(-dt * 4);
        throwState.yaw = THREE.MathUtils.lerp(throwState.yaw, 0, returnLerp);
        throwState.pitch = THREE.MathUtils.lerp(
          throwState.pitch,
          0,
          returnLerp
        );
        // Gentle return spring so throws glide all the way across the hero before drifting home
        impulse
          .set(homeX - t.x, homeY - t.y, -t.z)
          .multiplyScalar(dt * 4.2);
        api.applyImpulse(impulse, true);
      }

      // Soft uprighting torque toward user look/idle pose facing +Z
      const rot = api.rotation();
      scratchQuat.set(rot.x, rot.y, rot.z, rot.w);
      targetEuler.set(
        THREE.MathUtils.clamp(
          throwState.pitch - state.pointer.y * 0.16,
          -MAX_BODY_TILT_RAD,
          MAX_BODY_TILT_RAD
        ),
        THREE.MathUtils.clamp(
          throwState.yaw +
            state.pointer.x * 0.28 +
            Math.sin(state.clock.getElapsedTime() * 0.45) * 0.1 -
            0.1,
          -MAX_YAW_RAD - 0.2,
          MAX_YAW_RAD + 0.2
        ),
        0,
        "YXZ"
      );
      targetQuat.setFromEuler(targetEuler);
      deltaQuat.copy(targetQuat).multiply(scratchQuat.invert());
      if (deltaQuat.w < 0) {
        deltaQuat.set(-deltaQuat.x, -deltaQuat.y, -deltaQuat.z, -deltaQuat.w);
      }
      api.applyTorqueImpulse(
        {
          x: deltaQuat.x * dt * 10,
          y: deltaQuat.y * dt * 10,
          z: deltaQuat.z * dt * 10,
        },
        true
      );
    }

    if (visualRef.current && !reducedMotion) {
      visualRef.current.position.y =
        Math.sin(state.clock.getElapsedTime() * 1.1) * 0.05;
    }
  });

  return (
    <RigidBody
      ref={bodyRef}
      position={initialPos}
      linearDamping={1.25}
      angularDamping={1.65}
      restitution={0.78}
      friction={0.3}
      colliders={false}
    >
      <CapsuleCollider args={[0.74, 0.83]} />
      <group ref={visualRef}>
        <NormalizedLinuxModel />
      </group>
    </RigidBody>
  );
}

/**
 * Invisible kinematic sphere that tracks the user's pointer in 3D space
 * and nudges Tux smoothly when the cursor sweeps across the hero stage.
 */
function PointerRepulsor({
  reducedMotion,
  throwStateRef,
}: {
  reducedMotion: boolean;
  throwStateRef: React.MutableRefObject<InteractiveThrowState>;
}) {
  const ref = useRef<RapierRigidBody>(null);
  const target = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ pointer, viewport }) => {
    if (!ref.current || reducedMotion) return;
    if (throwStateRef.current.dragging) {
      // Park repulsor out of the way while dragging Tux directly
      ref.current.setNextKinematicTranslation({ x: 0, y: 0, z: 20 });
      return;
    }
    target.set(
      (pointer.x * viewport.width) / 2,
      (pointer.y * viewport.height) / 2,
      0.2
    );
    ref.current.setNextKinematicTranslation(target);
  });

  return (
    <RigidBody ref={ref} type="kinematicPosition" colliders={false}>
      <BallCollider args={[0.75]} />
    </RigidBody>
  );
}

export function HeroPhysicsScene() {
  const { reducedMotion } = useScenePreferences();
  const [physicsReady, setPhysicsReady] = useState(false);
  const bodyRef = useRef<RapierRigidBody | null>(null);
  const throwStateRef = useRef<InteractiveThrowState>({
    dragging: false,
    moved: false,
    worldX: REST_OFFSET_FALLBACK_X,
    worldY: 0,
    velX: 0,
    velY: 0,
    lastTimestamp: 0,
    yaw: -0.12,
    pitch: 0.04,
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
    (e: ThreeEvent<PointerEvent>) => {
      if (reducedMotion) return;
      const state = throwStateRef.current;
      state.dragging = true;
      state.moved = false;
      state.worldX = e.point.x;
      state.worldY = e.point.y;
      state.velX = 0;
      state.velY = 0;
      state.lastTimestamp = performance.now();
    },
    [reducedMotion]
  );

  const handlePointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const state = throwStateRef.current;
      if (!state.dragging || reducedMotion) return;

      const now = performance.now();
      const dtSec = Math.max(0.008, (now - state.lastTimestamp) / 1000);
      const dx = e.point.x - state.worldX;
      const dy = e.point.y - state.worldY;

      if (Math.hypot(dx, dy) > 0.06) {
        state.moved = true;
      }

      const instantVx = dx / dtSec;
      const instantVy = dy / dtSec;
      state.velX = THREE.MathUtils.lerp(state.velX, instantVx, 0.55);
      state.velY = THREE.MathUtils.lerp(state.velY, instantVy, 0.55);
      state.worldX = e.point.x;
      state.worldY = e.point.y;
      state.lastTimestamp = now;
      state.yaw = clampDragYaw(state.yaw, dx);
    },
    [reducedMotion]
  );

  const releaseThrow = useCallback(() => {
    const state = throwStateRef.current;
    if (!state.dragging) return;
    const wasClick = !state.moved;
    state.dragging = false;

    if (reducedMotion) return;

    const api = bodyRef.current;
    if (!api) return;

    if (wasClick) {
      // Playful hop + gentle wobble on click while staying front-facing
      api.applyImpulse({ x: -1.8, y: 6.2, z: 0.3 }, true);
      api.applyTorqueImpulse({ x: 0.4, y: 1.4, z: -0.6 }, true);
    } else {
      // Launch Tux across the full hero stage along the throw vector
      const throwVx = THREE.MathUtils.clamp(state.velX, -24, 24);
      const throwVy = THREE.MathUtils.clamp(state.velY, -20, 20);
      api.setLinvel({ x: throwVx, y: throwVy, z: 0 }, true);
      api.applyTorqueImpulse(
        {
          x: -throwVy * 0.25,
          y: throwVx * 0.35,
          z: -throwVx * 0.18,
        },
        true
      );
    }
  }, [reducedMotion]);

  useEffect(() => {
    window.addEventListener("pointerup", releaseThrow);
    return () => window.removeEventListener("pointerup", releaseThrow);
  }, [releaseThrow]);

  return (
    <>
      <PerspectiveCamera makeDefault position={[0, 0, 9.6]} fov={36} />
      <SharedStudioLights accentIntensity={0.95} />
      <directionalLight position={[-4, 5, 6]} intensity={0.9} color="#ffffff" />
      <FluidBackdropPlane reducedMotion={reducedMotion} />

      {/* Full-hero invisible plane capturing pointer drag & throw coordinates */}
      <mesh
        position={[0, 0, 0]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={releaseThrow}
        onPointerLeave={releaseThrow}
        visible={false}
      >
        <planeGeometry args={[40, 24]} />
        <meshBasicMaterial />
      </mesh>

      <Suspense fallback={<StaticPlaceholderSculpture />}>
        {physicsReady && !reducedMotion ? (
          <Physics gravity={[0, 0, 0]} timeStep="vary">
            <HeroViewportWalls />
            <PointerRepulsor
              reducedMotion={reducedMotion}
              throwStateRef={throwStateRef}
            />
            <PhysicsLinuxHero
              reducedMotion={reducedMotion}
              bodyRef={bodyRef}
              throwStateRef={throwStateRef}
            />
          </Physics>
        ) : (
          <StaticLinuxHero
            reducedMotion={reducedMotion}
            throwStateRef={throwStateRef}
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
            className="h-full w-full max-w-[220px]"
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
