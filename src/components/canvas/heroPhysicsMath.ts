export const TARGET_MODEL_SIZE = 2.95;
export const REST_OFFSET_FALLBACK_X = 3.45;
export const MAX_YAW_RAD = 0.55;
export const MAX_BODY_YAW_RAD = 0.78;
export const MAX_BODY_TILT_RAD = 0.65;

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function getRestingHomeX(viewportWidth: number): number {
  // On wide viewports rest cleanly to the right of "Wafi Annafis";
  // on narrow viewports stay near center-right inside the bounds.
  if (viewportWidth < 6) {
    return clamp(viewportWidth * 0.2, 0.75, 1.65);
  }
  return clamp(viewportWidth * 0.28, 2.2, 4.1);
}

export function getRestingHomeY(viewportWidth: number): number {
  return viewportWidth < 6 ? -0.45 : 0;
}

export function getHeroWallBounds(
  viewportWidth: number,
  viewportHeight: number
): { halfW: number; halfH: number } {
  return {
    halfW: Math.max(2.5, viewportWidth / 2) + 0.65,
    halfH: Math.max(2, viewportHeight / 2) + 0.65,
  };
}

export function clampDragYaw(currentYaw: number, dx: number): number {
  return clamp(currentYaw + dx * 0.18, -MAX_YAW_RAD, MAX_YAW_RAD);
}

function dampOutwardAxisVel(
  angle: number,
  vel: number,
  limit: number
): number {
  if ((angle > limit && vel > 0) || (angle < -limit && vel < 0)) {
    return 0;
  }
  return vel;
}

export function clampEulerAndAngvel(
  euler: Vec3Like,
  angvel: Vec3Like
): {
  clamped: boolean;
  euler: Vec3Like;
  angvel: Vec3Like;
} {
  const exceedsX = Math.abs(euler.x) > MAX_BODY_TILT_RAD;
  const exceedsY = Math.abs(euler.y) > MAX_BODY_YAW_RAD;
  const exceedsZ = Math.abs(euler.z) > MAX_BODY_TILT_RAD;

  if (!exceedsX && !exceedsY && !exceedsZ) {
    return { clamped: false, euler, angvel };
  }

  return {
    clamped: true,
    euler: {
      x: clamp(euler.x, -MAX_BODY_TILT_RAD, MAX_BODY_TILT_RAD),
      y: clamp(euler.y, -MAX_BODY_YAW_RAD, MAX_BODY_YAW_RAD),
      z: clamp(euler.z, -MAX_BODY_TILT_RAD, MAX_BODY_TILT_RAD),
    },
    angvel: {
      x: dampOutwardAxisVel(euler.x, angvel.x, MAX_BODY_TILT_RAD),
      y: dampOutwardAxisVel(euler.y, angvel.y, MAX_BODY_YAW_RAD),
      z: dampOutwardAxisVel(euler.z, angvel.z, MAX_BODY_TILT_RAD),
    },
  };
}
