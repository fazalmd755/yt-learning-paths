"use client";

import React, { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

export interface HaldenScrollState {
  progress: number; // 0 to 1 across entire scroll
  explode: number;  // 0 to 1 peak around section 3 (50%)
}

interface HeadphonesModelProps {
  scrollStateRef: React.MutableRefObject<HaldenScrollState>;
  reducedMotion: boolean;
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

/**
 * Procedural soft radial shadow texture (zero external assets).
 */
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
    grad.addColorStop(0, "rgba(0, 0, 0, 0.62)");
    grad.addColorStop(0.45, "rgba(0, 0, 0, 0.28)");
    grad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function HeadphonesModel({
  scrollStateRef,
  reducedMotion,
}: HeadphonesModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const floatGroupRef = useRef<THREE.Group>(null);
  const shadowRef = useRef<THREE.Mesh>(null);

  // Explodable component refs (Left = L, Right = R)
  const leftShellRef = useRef<THREE.Group>(null);
  const rightShellRef = useRef<THREE.Group>(null);
  const leftBatteryRef = useRef<THREE.Group>(null);
  const rightBatteryRef = useRef<THREE.Group>(null);
  const leftDriverRef = useRef<THREE.Group>(null);
  const rightDriverRef = useRef<THREE.Group>(null);
  const leftCushionRef = useRef<THREE.Group>(null);
  const rightCushionRef = useRef<THREE.Group>(null);

  const { size } = useThree();
  const isMobile = size.width < 768;

  // Smoothed animation state (mutated in useFrame, zero React re-renders)
  const animRef = useRef({
    posX: isMobile ? 0 : 0.85,
    posY: isMobile ? 0.55 : 0.05,
    posZ: 0,
    rotX: 0.14,
    rotY: -0.58,
    rotZ: -0.06,
    explode: 0,
    spin: 0,
  });

  // Shared materials
  const materials = useMemo(() => {
    const matteGraphite = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1d1f26"),
      roughness: 0.56,
      metalness: 0.24,
    });

    const deepGraphite = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#14161b"),
      roughness: 0.68,
      metalness: 0.16,
    });

    const leatherette = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#121318"),
      roughness: 0.82,
      metalness: 0.06,
    });

    const warmAccentMetal = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f2a65a"),
      roughness: 0.26,
      metalness: 0.88,
    });

    const brushedTitanium = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#454a56"),
      roughness: 0.32,
      metalness: 0.85,
    });

    const acousticMesh = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#0e1014"),
      roughness: 0.92,
      metalness: 0.08,
    });

    const batteryBody = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#232732"),
      roughness: 0.42,
      metalness: 0.45,
    });

    return {
      matteGraphite,
      deepGraphite,
      leatherette,
      warmAccentMetal,
      brushedTitanium,
      acousticMesh,
      batteryBody,
    };
  }, []);

  // Procedural Geometries
  const geometries = useMemo(() => {
    // 1. Headband outer arch
    const bandCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.84, 0.02, 0),
      new THREE.Vector3(-0.82, 0.52, 0),
      new THREE.Vector3(-0.56, 0.98, 0),
      new THREE.Vector3(0, 1.18, 0),
      new THREE.Vector3(0.56, 0.98, 0),
      new THREE.Vector3(0.82, 0.52, 0),
      new THREE.Vector3(0.84, 0.02, 0),
    ]);
    const outerBand = new THREE.TubeGeometry(bandCurve, 72, 0.055, 20, false);

    // 2. Headband inner cushion pad (upper arch)
    const padCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, 0.84, 0),
      new THREE.Vector3(-0.34, 1.07, 0),
      new THREE.Vector3(0, 1.135, 0),
      new THREE.Vector3(0.34, 1.07, 0),
      new THREE.Vector3(0.62, 0.84, 0),
    ]);
    const innerBandPad = new THREE.TubeGeometry(padCurve, 48, 0.048, 18, false);

    // 3. Sculpted Outer Earcup Shell via LatheGeometry
    const shellProfile = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.18, 0.235),
      new THREE.Vector2(0.33, 0.2),
      new THREE.Vector2(0.42, 0.12),
      new THREE.Vector2(0.45, 0.02),
      new THREE.Vector2(0.45, -0.05),
      new THREE.Vector2(0.41, -0.05),
      new THREE.Vector2(0.38, 0.06),
      new THREE.Vector2(0.0, 0.14),
    ];
    const outerShell = new THREE.LatheGeometry(shellProfile, 48);

    // 4. Ear cushion torus (scaled into oval in JSX)
    const cushionTorus = new THREE.TorusGeometry(0.36, 0.115, 24, 56);

    // 5. Yoke arm curve (connects slider to earcup pivot)
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0),
      new THREE.Vector3(0.08, 0.22, 0.18),
      new THREE.Vector3(0.11, 0.0, 0.26),
    ]);
    const yokeArmFront = new THREE.TubeGeometry(yokeCurve, 24, 0.022, 12, false);

    const yokeCurveBack = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.34, 0),
      new THREE.Vector3(0.08, 0.22, -0.18),
      new THREE.Vector3(0.11, 0.0, -0.26),
    ]);
    const yokeArmBack = new THREE.TubeGeometry(yokeCurveBack, 24, 0.022, 12, false);

    return {
      outerBand,
      innerBandPad,
      outerShell,
      cushionTorus,
      yokeArmFront,
      yokeArmBack,
    };
  }, []);

  const shadowTexture = useMemo(() => createShadowTexture(), []);

  useFrame((state, delta) => {
    if (!rootRef.current || !floatGroupRef.current) return;

    const dt = Math.min(delta, 0.05);
    const { progress, explode } = scrollStateRef.current;

    // Continuous subtle spin + floating bob (disabled under prefers-reduced-motion)
    const t = state.clock.getElapsedTime();
    if (!reducedMotion) {
      animRef.current.spin += dt * 0.12;
      floatGroupRef.current.position.y = Math.sin(t * 1.15) * 0.045;
      if (shadowRef.current) {
        const bobScale = 1 - Math.sin(t * 1.15) * 0.04;
        shadowRef.current.scale.set(bobScale * 2.5, bobScale * 1.45, 1);
      }
    }

    // Target choreography based on scroll progress (0 -> 1)
    // 0.00 = Hero (3/4 view)
    // 0.25 = Sound (Sideways profile)
    // 0.50 = Exploded View (Angled 3/4 to clearly see separated layers)
    // 0.75 = Comfort (Back view, reassembled)
    // 1.00 = Closing (Centered upright hero)
    let targetX = isMobile ? 0 : 0.85;
    let targetY = isMobile ? 0.62 : 0.02;
    let targetZ = isMobile ? -0.45 : 0;
    let targetRotX = 0.14;
    let targetRotY = -0.58;
    let targetRotZ = -0.05;

    if (progress < 0.25) {
      const k = smoothstep(0.0, 0.25, progress);
      targetX = lerp(isMobile ? 0 : 0.85, isMobile ? 0 : -0.82, k);
      targetY = lerp(isMobile ? 0.62 : 0.02, isMobile ? 0.58 : 0.0, k);
      targetRotX = lerp(0.14, 0.06, k);
      targetRotY = lerp(-0.58, Math.PI * 0.48, k);
      targetRotZ = lerp(-0.05, 0.02, k);
    } else if (progress < 0.5) {
      const k = smoothstep(0.25, 0.5, progress);
      targetX = lerp(isMobile ? 0 : -0.82, isMobile ? 0 : 0.38, k);
      targetY = lerp(isMobile ? 0.58 : 0.0, isMobile ? 0.52 : 0.05, k);
      targetRotX = lerp(0.06, 0.24, k);
      targetRotY = lerp(Math.PI * 0.48, Math.PI * 0.24, k);
      targetRotZ = lerp(0.02, -0.06, k);
    } else if (progress < 0.75) {
      const k = smoothstep(0.5, 0.75, progress);
      targetX = lerp(isMobile ? 0 : 0.38, isMobile ? 0 : -0.78, k);
      targetY = lerp(isMobile ? 0.52 : 0.05, isMobile ? 0.58 : 0.02, k);
      targetRotX = lerp(0.24, 0.18, k);
      targetRotY = lerp(Math.PI * 0.24, Math.PI + 0.42, k);
      targetRotZ = lerp(-0.06, 0.04, k);
    } else {
      const k = smoothstep(0.75, 1.0, progress);
      targetX = lerp(isMobile ? 0 : -0.78, 0, k);
      targetY = lerp(isMobile ? 0.58 : 0.02, isMobile ? 0.55 : 0.1, k);
      targetRotX = lerp(0.18, 0.1, k);
      targetRotY = lerp(Math.PI + 0.42, Math.PI * 2 - 0.32, k);
      targetRotZ = lerp(0.04, 0, k);
    }

    // Mouse-responsive movement
    const mouseFactor = reducedMotion || isMobile ? 0 : 1;
    const pointerX = state.pointer.x * 0.18 * mouseFactor;
    const pointerY = state.pointer.y * 0.12 * mouseFactor;

    // Continuous slow rotation only gentle enough not to fight scroll angles
    const idleYaw = reducedMotion ? 0 : Math.sin(animRef.current.spin) * 0.14;

    const smooth = reducedMotion ? 0.25 : 1 - Math.exp(-dt * 6.5);
    animRef.current.posX = lerp(animRef.current.posX, targetX, smooth);
    animRef.current.posY = lerp(animRef.current.posY, targetY, smooth);
    animRef.current.posZ = lerp(animRef.current.posZ, targetZ, smooth);
    animRef.current.rotX = lerp(animRef.current.rotX, targetRotX - pointerY, smooth);
    animRef.current.rotY = lerp(animRef.current.rotY, targetRotY + pointerX + idleYaw, smooth);
    animRef.current.rotZ = lerp(animRef.current.rotZ, targetRotZ, smooth);
    animRef.current.explode = lerp(animRef.current.explode, explode, smooth);

    rootRef.current.position.set(
      animRef.current.posX,
      animRef.current.posY,
      animRef.current.posZ
    );
    rootRef.current.rotation.set(
      animRef.current.rotX,
      animRef.current.rotY,
      animRef.current.rotZ
    );

    const scale = isMobile ? 0.72 : 1.02;
    rootRef.current.scale.setScalar(scale);

    // Apply Exploded View offsets symmetrically along X
    const ex = animRef.current.explode;
    if (leftShellRef.current && rightShellRef.current) {
      leftShellRef.current.position.x = -0.82 - ex * 0.68;
      rightShellRef.current.position.x = 0.82 + ex * 0.68;
    }
    if (leftBatteryRef.current && rightBatteryRef.current) {
      leftBatteryRef.current.position.x = -0.78 - ex * 0.42;
      rightBatteryRef.current.position.x = 0.78 + ex * 0.42;
    }
    if (leftDriverRef.current && rightDriverRef.current) {
      leftDriverRef.current.position.x = -0.74 - ex * 0.15;
      rightDriverRef.current.position.x = 0.74 + ex * 0.15;
    }
    if (leftCushionRef.current && rightCushionRef.current) {
      leftCushionRef.current.position.x = -0.64 + ex * 0.24;
      rightCushionRef.current.position.x = 0.64 - ex * 0.24;
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={floatGroupRef}>
        {/* Headband Outer Arch */}
        <mesh
          geometry={geometries.outerBand}
          material={materials.matteGraphite}
          scale={[1, 1, 2.2]}
        />

        {/* Headband Inner Leatherette Cushion */}
        <mesh
          geometry={geometries.innerBandPad}
          material={materials.leatherette}
          scale={[1, 1, 1.9]}
        />

        {/* Metallic Headband Accent Trim (Left & Right Slider Collars) */}
        {[-1, 1].map((side) => (
          <group key={`collar-${side}`} position={[side * 0.84, 0.08, 0]}>
            <mesh
              material={materials.warmAccentMetal}
              scale={[1, 1, 1.55]}
            >
              <cylinderGeometry args={[0.068, 0.068, 0.09, 28]} />
            </mesh>
            {/* Brushed Titanium Extension Stem */}
            <mesh
              position={[0, -0.14, 0]}
              material={materials.brushedTitanium}
              scale={[1, 1, 1.3]}
            >
              <cylinderGeometry args={[0.042, 0.042, 0.22, 24]} />
            </mesh>
            {/* Y-Yoke Arms */}
            <group
              position={[side * -0.08, -0.34, 0]}
              scale={[side, 1, 1]}
            >
              <mesh
                geometry={geometries.yokeArmFront}
                material={materials.brushedTitanium}
              />
              <mesh
                geometry={geometries.yokeArmBack}
                material={materials.brushedTitanium}
              />
              {/* Pivot Pins */}
              <mesh
                position={[0.11, 0, 0.26]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.warmAccentMetal}
              >
                <cylinderGeometry args={[0.032, 0.032, 0.05, 18]} />
              </mesh>
              <mesh
                position={[0.11, 0, -0.26]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.warmAccentMetal}
              >
                <cylinderGeometry args={[0.032, 0.032, 0.05, 18]} />
              </mesh>
            </group>
          </group>
        ))}

        {/* LEFT EARCUP ASSEMBLY */}
        <group position={[0, -0.34, 0]}>
          {/* Left Outer Shell */}
          <group ref={leftShellRef} position={[-0.82, 0, 0]}>
            <mesh
              geometry={geometries.outerShell}
              material={materials.matteGraphite}
              rotation={[0, 0, Math.PI / 2]}
              scale={[1.15, 1, 0.94]}
            />
            {/* Metallic Accent Ring */}
            <mesh
              position={[-0.14, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
              material={materials.warmAccentMetal}
              scale={[0.94, 1.15, 1]}
            >
              <torusGeometry args={[0.31, 0.012, 16, 48]} />
            </mesh>
            {/* Subtle Center Emblem / Mic Grille */}
            <mesh
              position={[-0.24, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.deepGraphite}
              scale={[0.94, 1, 1.15]}
            >
              <cylinderGeometry args={[0.14, 0.14, 0.015, 32]} />
            </mesh>
          </group>

          {/* Left Long-Life Battery Module */}
          <group ref={leftBatteryRef} position={[-0.78, 0, 0]}>
            <mesh
              material={materials.batteryBody}
              rotation={[0, 0, Math.PI / 2]}
              scale={[1.1, 1, 0.88]}
            >
              <cylinderGeometry args={[0.25, 0.25, 0.055, 32]} />
            </mesh>
            <mesh
              position={[-0.03, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.warmAccentMetal}
            >
              <boxGeometry args={[0.01, 0.12, 0.18]} />
            </mesh>
          </group>

          {/* Left Precision Driver */}
          <group ref={leftDriverRef} position={[-0.74, 0, 0]}>
            <mesh
              rotation={[0, 0, Math.PI / 2]}
              material={materials.brushedTitanium}
              scale={[1.08, 1, 0.9]}
            >
              <cylinderGeometry args={[0.31, 0.31, 0.04, 36]} />
            </mesh>
            {/* Copper Voice Coil */}
            <mesh
              position={[0.025, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
              material={materials.warmAccentMetal}
            >
              <torusGeometry args={[0.15, 0.02, 16, 36]} />
            </mesh>
            {/* Acoustic Dome */}
            <mesh
              position={[0.03, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.deepGraphite}
            >
              <sphereGeometry args={[0.12, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>

          {/* Left Memory Foam Cushion */}
          <group ref={leftCushionRef} position={[-0.64, 0, 0]}>
            <mesh
              geometry={geometries.cushionTorus}
              material={materials.leatherette}
              rotation={[0, Math.PI / 2, 0]}
              scale={[0.94, 1.16, 1.08]}
            />
            {/* Inner Acoustic Scrim */}
            <mesh
              position={[-0.03, 0, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={materials.acousticMesh}
              scale={[0.94, 1, 1.16]}
            >
              <cylinderGeometry args={[0.29, 0.29, 0.02, 32]} />
            </mesh>
          </group>

          {/* RIGHT EARCUP ASSEMBLY */}
          {/* Right Outer Shell */}
          <group ref={rightShellRef} position={[0.82, 0, 0]}>
            <mesh
              geometry={geometries.outerShell}
              material={materials.matteGraphite}
              rotation={[0, 0, -Math.PI / 2]}
              scale={[1.15, 1, 0.94]}
            />
            {/* Metallic Accent Ring */}
            <mesh
              position={[0.14, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
              material={materials.warmAccentMetal}
              scale={[0.94, 1.15, 1]}
            >
              <torusGeometry args={[0.31, 0.012, 16, 48]} />
            </mesh>
            {/* Subtle Center Emblem / Mic Grille */}
            <mesh
              position={[0.24, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              material={materials.deepGraphite}
              scale={[0.94, 1, 1.15]}
            >
              <cylinderGeometry args={[0.14, 0.14, 0.015, 32]} />
            </mesh>
          </group>

          {/* Right Long-Life Battery Module */}
          <group ref={rightBatteryRef} position={[0.78, 0, 0]}>
            <mesh
              material={materials.batteryBody}
              rotation={[0, 0, -Math.PI / 2]}
              scale={[1.1, 1, 0.88]}
            >
              <cylinderGeometry args={[0.25, 0.25, 0.055, 32]} />
            </mesh>
            <mesh
              position={[0.03, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              material={materials.warmAccentMetal}
            >
              <boxGeometry args={[0.01, 0.12, 0.18]} />
            </mesh>
          </group>

          {/* Right Precision Driver */}
          <group ref={rightDriverRef} position={[0.74, 0, 0]}>
            <mesh
              rotation={[0, 0, -Math.PI / 2]}
              material={materials.brushedTitanium}
              scale={[1.08, 1, 0.9]}
            >
              <cylinderGeometry args={[0.31, 0.31, 0.04, 36]} />
            </mesh>
            {/* Copper Voice Coil */}
            <mesh
              position={[-0.025, 0, 0]}
              rotation={[0, Math.PI / 2, 0]}
              material={materials.warmAccentMetal}
            >
              <torusGeometry args={[0.15, 0.02, 16, 36]} />
            </mesh>
            {/* Acoustic Dome */}
            <mesh
              position={[-0.03, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              material={materials.deepGraphite}
            >
              <sphereGeometry args={[0.12, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
          </group>

          {/* Right Memory Foam Cushion */}
          <group ref={rightCushionRef} position={[0.64, 0, 0]}>
            <mesh
              geometry={geometries.cushionTorus}
              material={materials.leatherette}
              rotation={[0, Math.PI / 2, 0]}
              scale={[0.94, 1.16, 1.08]}
            />
            {/* Inner Acoustic Scrim */}
            <mesh
              position={[0.03, 0, 0]}
              rotation={[0, 0, -Math.PI / 2]}
              material={materials.acousticMesh}
              scale={[0.94, 1, 1.16]}
            >
              <cylinderGeometry args={[0.29, 0.29, 0.02, 32]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Subtle studio shadow below the headphones */}
      <mesh
        ref={shadowRef}
        position={[0, -1.18, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[2.5, 1.45, 1]}
      >
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          map={shadowTexture}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
