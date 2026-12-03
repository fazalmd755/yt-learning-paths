"use client";

import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface WatchlifyScrollState {
  progress: number;
  explode: number;
}

interface WatchlifyPrismModelProps {
  scrollStateRef: React.MutableRefObject<WatchlifyScrollState>;
  reducedMotion: boolean;
  isLightMode: boolean;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function createShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.06,
      size / 2,
      size / 2,
      size * 0.48
    );
    grad.addColorStop(0, "rgba(0, 0, 0, 0.52)");
    grad.addColorStop(0.5, "rgba(0, 0, 0, 0.2)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

const YT_RED = new THREE.Color("#FF0000");
const YT_WHITE = new THREE.Color("#FFFFFF");
const WL_EMERALD = new THREE.Color("#10B981");
const WL_CYAN = new THREE.Color("#22D3EE");

// Exact normalized coordinates from Watchlify's BrandLogo.tsx SVG (viewBox 512x512)
const W_POINTS: [number, number][] = [
  [-0.56, 0.28],
  [-0.28, -0.42],
  [0.0, 0.04],
  [0.28, -0.42],
  [0.56, 0.28],
];

export default function WatchlifyPrismModel({
  scrollStateRef,
  reducedMotion,
  isLightMode,
}: WatchlifyPrismModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const floatRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);
  const shadowMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const ytBadgeRef = useRef<THREE.Mesh>(null);
  const playTriangleRef = useRef<THREE.Mesh>(null);
  const watchlifyWRef = useRef<THREE.Group>(null);

  const { size, viewport } = useThree();
  const isCompact = typeof window !== "undefined" ? window.innerWidth < 1024 : size.width < 1024;
  const initialSideX = isCompact ? 0 : viewport.width * 0.27;
  const initialScale = isCompact
    ? Math.min(0.95, (viewport.width * 0.56) / 1.9, (viewport.height * 0.68) / 1.3)
    : Math.min(0.96, (viewport.width * 0.3) / 1.9, (viewport.height * 0.48) / 1.3);

  const animRef = useRef({
    posX: initialSideX,
    posY: isCompact ? 0.05 : 0.04,
    posZ: 0,
    rotX: 0.12,
    rotY: -0.42,
    rotZ: -0.03,
    explode: 0,
    morph: 0,
    spin: 0,
    scale: initialScale,
  });

  // Precompute 4 cylinder segments for Watchlify's transparent "W" open-book spine
  const wSegments = useMemo(() => {
    const segs: Array<{ mid: [number, number, number]; length: number; angle: number }> = [];
    for (let i = 0; i < W_POINTS.length - 1; i++) {
      const [x1, y1] = W_POINTS[i];
      const [x2, y2] = W_POINTS[i + 1];
      const dx = x2 - x1;
      const dy = y2 - y1;
      const length = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx) - Math.PI / 2;
      segs.push({
        mid: [(x1 + x2) / 2, (y1 + y2) / 2, 0],
        length,
        angle,
      });
    }
    return segs;
  }, []);

  const materials = useMemo(() => {
    const ytBody = new THREE.MeshStandardMaterial({
      color: YT_RED.clone(),
      roughness: 0.34,
      metalness: 0.15,
      transparent: true,
      opacity: 1,
    });

    const playTriangle = new THREE.MeshStandardMaterial({
      color: YT_WHITE.clone(),
      roughness: 0.25,
      metalness: 0.15,
    });

    const wEmerald = new THREE.MeshStandardMaterial({
      color: WL_EMERALD.clone(),
      roughness: 0.26,
      metalness: 0.68,
    });

    const wCyan = new THREE.MeshStandardMaterial({
      color: WL_CYAN.clone(),
      roughness: 0.26,
      metalness: 0.68,
    });

    return {
      ytBody,
      playTriangle,
      wEmerald,
      wCyan,
    };
  }, []);

  const geometries = useMemo(() => {
    // Original YouTube Red rounded pill-rectangle
    const ytSlab = new THREE.ExtrudeGeometry(
      createRoundedRectShape(1.86, 1.24, 0.32),
      { depth: 0.09, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 5 }
    );
    ytSlab.center();

    // Play Triangle (White on YouTube -> Emerald/Cyan rising from Watchlify's W spine)
    const playShape = new THREE.Shape();
    playShape.moveTo(-0.18, -0.22);
    playShape.lineTo(0.26, 0);
    playShape.lineTo(-0.18, 0.22);
    playShape.closePath();
    const playPrism = new THREE.ExtrudeGeometry(playShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.014,
      bevelSegments: 4,
    });
    playPrism.center();

    return {
      ytSlab,
      playPrism,
    };
  }, []);

  const shadowTexture = useMemo(() => createShadowTexture(), []);

  useFrame((state, delta) => {
    if (!rootRef.current || !floatRef.current) return;
    const dt = Math.min(delta, 0.05);
    const { progress, explode } = scrollStateRef.current;

    const t = state.clock.getElapsedTime();
    if (!reducedMotion) {
      animRef.current.spin += dt * 0.14;
      floatRef.current.position.y = Math.sin(t * 1.15) * 0.045;
      if (shadowRef.current) {
        const s = 1 - Math.sin(t * 1.15) * 0.035;
        shadowRef.current.scale.set(s * 2.4, s * 1.3, 1);
      }
    }

    // Morph progress: 0 = Pure YouTube Red logo, 1 = Transparent Watchlify W + Play logo
    const targetMorph = smoothstep(0.06, 0.34, progress);

    // Dynamic viewport-aware bounds (matches CSS lg: 1024px breakpoint via window.innerWidth)
    const compact = typeof window !== "undefined" ? window.innerWidth < 1024 : state.size.width < 1024;
    const vw = state.viewport.width;
    const vh = state.viewport.height;
    const sideX = compact ? 0 : vw * 0.27;
    const fitScale = compact
      ? Math.min(0.95, (vw * 0.56) / 1.9, (vh * 0.68) / 1.3)
      : Math.min(0.96, (vw * 0.3) / 1.9, (vh * 0.48) / 1.3);

    // Choreography across page scroll (0 -> 1)
    let targetX = compact ? 0 : sideX;
    let targetY = compact ? 0.05 : 0.04;
    let targetZ = 0;
    let targetRotX = 0.12;
    let targetRotY = -0.42;
    let targetRotZ = -0.03;
    let targetScale = fitScale;

    if (progress < 0.22) {
      const k = smoothstep(0.0, 0.22, progress);
      targetX = lerp(compact ? 0 : sideX, compact ? 0 : -sideX, k);
      targetRotX = lerp(0.12, 0.06, k);
      targetRotY = lerp(-0.42, Math.PI * 0.32, k);
    } else if (progress < 0.44) {
      const k = smoothstep(0.24, 0.42, progress);
      targetX = lerp(compact ? 0 : -sideX, compact ? 0 : sideX, k);
      targetRotX = lerp(0.06, 0.2, k);
      targetRotY = lerp(Math.PI * 0.32, -0.52, k);
    } else if (progress < 0.72) {
      const k = smoothstep(0.45, 0.58, progress);
      targetX = lerp(compact ? 0 : sideX, compact ? 0 : -sideX, k);
      targetRotX = lerp(0.2, 0.12, k);
      targetRotY = lerp(-0.52, 0.45, k);
    } else {
      const k = smoothstep(0.75, 0.92, progress);
      targetX = lerp(compact ? 0 : -sideX, 0, k);
      targetY = compact ? 0.05 : lerp(0.04, vh * 0.26, k);
      targetScale = compact ? fitScale : lerp(fitScale, fitScale * 0.72, k);
      targetRotX = lerp(0.12, 0.08, k);
      targetRotY = lerp(0.45, -0.22, k);
    }

    const mouseFactor = reducedMotion || compact ? 0 : 1;
    const pointerX = state.pointer.x * 0.18 * mouseFactor;
    const pointerY = state.pointer.y * 0.12 * mouseFactor;
    const idleYaw = reducedMotion ? 0 : Math.sin(animRef.current.spin) * 0.14;

    const smooth = reducedMotion ? 0.25 : 1 - Math.exp(-dt * 6.0);
    animRef.current.posX = lerp(animRef.current.posX, targetX, smooth);
    animRef.current.posY = lerp(animRef.current.posY, targetY, smooth);
    animRef.current.posZ = lerp(animRef.current.posZ, targetZ, smooth);
    animRef.current.rotX = lerp(animRef.current.rotX, targetRotX - pointerY, smooth);
    animRef.current.rotY = lerp(animRef.current.rotY, targetRotY + pointerX + idleYaw, smooth);
    animRef.current.rotZ = lerp(animRef.current.rotZ, targetRotZ, smooth);
    animRef.current.explode = lerp(animRef.current.explode, explode, smooth);
    animRef.current.morph = lerp(animRef.current.morph, targetMorph, smooth);
    animRef.current.scale = lerp(animRef.current.scale, targetScale, smooth);

    rootRef.current.position.set(animRef.current.posX, animRef.current.posY, animRef.current.posZ);
    rootRef.current.rotation.set(animRef.current.rotX, animRef.current.rotY, animRef.current.rotZ);
    rootRef.current.scale.setScalar(animRef.current.scale);

    const m = animRef.current.morph;
    const ex = animRef.current.explode;

    // Fade out & shrink YouTube Red backing completely so Watchlify W is 100% transparent
    const ytOpacity = clamp01(1 - m * 1.35);
    materials.ytBody.opacity = ytOpacity;
    if (ytBadgeRef.current) {
      ytBadgeRef.current.visible = ytOpacity > 0.01;
      ytBadgeRef.current.scale.setScalar(lerp(1.0, 0.55, m));
      ytBadgeRef.current.position.z = lerp(0, -0.25, m);
    }

    // Play Triangle transitions from White -> Watchlify Emerald/Cyan and rises above the W spine
    materials.playTriangle.color.lerpColors(YT_WHITE, WL_CYAN, m);
    materials.playTriangle.metalness = lerp(0.1, 0.68, m);

    if (playTriangleRef.current) {
      playTriangleRef.current.position.set(
        lerp(0.02, 0.02, m),
        lerp(0, 0.36 + ex * 0.26, m),
        lerp(0.08, 0.02 + ex * 0.32, m)
      );
      playTriangleRef.current.scale.setScalar(lerp(1.0, 0.68, m));
    }

    // Transparent Watchlify "W" open-book spine scales cleanly into view (no backing box!)
    if (watchlifyWRef.current) {
      const wScale = Math.max(0.001, m);
      watchlifyWRef.current.scale.setScalar(wScale);
      watchlifyWRef.current.visible = m > 0.03;
      watchlifyWRef.current.position.z = -ex * 0.22;
    }

    if (shadowMatRef.current) {
      shadowMatRef.current.opacity = isLightMode ? 0.25 : 0.6;
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={floatRef}>
        {/* YouTube Red Rounded Rectangle (only at 0% Hero, fades away cleanly on scroll) */}
        <mesh
          ref={ytBadgeRef}
          geometry={geometries.ytSlab}
          material={materials.ytBody}
        />

        {/* Play Triangle (White on YouTube -> Emerald/Cyan rising from Watchlify's W spine) */}
        <mesh
          ref={playTriangleRef}
          position={[0.02, 0, 0.08]}
          geometry={geometries.playPrism}
          material={materials.playTriangle}
        />

        {/* Transparent Watchlify Original "W" Open-Book Spine (NO black/gray background box) */}
        <group ref={watchlifyWRef} visible={false}>
          {wSegments.map((seg, idx) => (
            <mesh
              key={`w-seg-${idx}`}
              position={seg.mid}
              rotation={[0, 0, seg.angle]}
              material={idx < 2 ? materials.wEmerald : materials.wCyan}
            >
              <cylinderGeometry args={[0.072, 0.072, seg.length, 22]} />
            </mesh>
          ))}
          {W_POINTS.map(([px, py], idx) => (
            <mesh
              key={`w-joint-${idx}`}
              position={[px, py, 0]}
              material={idx < 2 ? materials.wEmerald : materials.wCyan}
            >
              <sphereGeometry args={[0.072, 20, 20]} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Soft Studio Contact Shadow */}
      <mesh
        ref={shadowRef}
        position={[0, -0.92, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[2.4, 1.3, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          ref={shadowMatRef}
          map={shadowTexture}
          transparent
          opacity={0.6}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
