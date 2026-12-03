"use client";

import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import HexagonalCertBadge, { type BadgeTheme } from "@/components/HexagonalCertBadge";

interface CertificateMedal3DProps {
  isCompleted: boolean;
  percent?: number;
  theme?: BadgeTheme;
  size?: number;
  className?: string;
}

function createHexShape(radius: number, cornerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points: THREE.Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI) / 3 - Math.PI / 2;
    points.push(new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
  }

  for (let i = 0; i < 6; i++) {
    const prev = points[(i + 5) % 6];
    const curr = points[i];
    const next = points[(i + 1) % 6];

    const v1 = prev.clone().sub(curr).normalize().multiplyScalar(cornerRadius);
    const v2 = next.clone().sub(curr).normalize().multiplyScalar(cornerRadius);

    const p1 = curr.clone().add(v1);
    const p2 = curr.clone().add(v2);

    if (i === 0) shape.moveTo(p1.x, p1.y);
    else shape.lineTo(p1.x, p1.y);
    shape.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y);
  }
  shape.closePath();
  return shape;
}

function createStarShape(outerR: number, innerR: number, pointsCount = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < pointsCount * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / pointsCount - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function MedalMesh({
  isCompleted,
  reducedMotion,
}: {
  isCompleted: boolean;
  reducedMotion: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rotRef = useRef({ x: 0.1, y: 0 });

  const materials = useMemo(() => {
    const rim = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isCompleted ? "#f2a65a" : "#3f3f46"),
      roughness: isCompleted ? 0.24 : 0.55,
      metalness: isCompleted ? 0.88 : 0.45,
    });

    const core = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#09090b"),
      roughness: 0.48,
      metalness: 0.28,
    });

    const emblem = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isCompleted ? "#f4f4f5" : "#71717a"),
      roughness: 0.22,
      metalness: 0.82,
    });

    return { rim, core, emblem };
  }, [isCompleted]);

  const geometries = useMemo(() => {
    const outerHex = new THREE.ExtrudeGeometry(createHexShape(1.0, 0.12), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 4,
    });
    outerHex.center();

    const innerHex = new THREE.ExtrudeGeometry(createHexShape(0.78, 0.09), {
      depth: 0.16,
      bevelEnabled: false,
    });
    innerHex.center();

    const star = new THREE.ExtrudeGeometry(createStarShape(0.36, 0.16, 5), {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    star.center();

    return { outerHex, innerHex, star };
  }, []);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    const targetRotX = state.pointer.y * -0.35 + (reducedMotion ? 0 : Math.sin(t * 0.9) * 0.06);
    const targetRotY =
      state.pointer.x * 0.48 + (reducedMotion ? 0 : Math.sin(t * 0.65) * 0.22);

    const smooth = reducedMotion ? 0.25 : 1 - Math.exp(-dt * 7);
    rotRef.current.x += (targetRotX - rotRef.current.x) * smooth;
    rotRef.current.y += (targetRotY - rotRef.current.y) * smooth;

    groupRef.current.rotation.set(rotRef.current.x, rotRef.current.y, 0);
  });

  return (
    <group ref={groupRef} scale={0.95}>
      {/* Metallic Hexagonal Rim */}
      <mesh geometry={geometries.outerHex} material={materials.rim} />
      {/* Recessed Obsidian Core */}
      <mesh position={[0, 0, 0.01]} geometry={geometries.innerHex} material={materials.core} />
      {/* Accent Ring */}
      <mesh position={[0, 0, 0.095]} material={materials.rim}>
        <torusGeometry args={[0.54, 0.016, 14, 42]} />
      </mesh>
      {/* Central Emblem Star */}
      <mesh position={[0, 0, 0.1]} geometry={geometries.star} material={materials.emblem} />
    </group>
  );
}

function detectWebGL(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") ||
          canvas.getContext("webgl") ||
          canvas.getContext("experimental-webgl"))
    );
  } catch {
    return false;
  }
}

export default function CertificateMedal3D({
  isCompleted,
  percent = 100,
  theme = "gold",
  size = 86,
  className = "",
}: CertificateMedal3DProps) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebgl(detectWebGL());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  if (webgl === false) {
    return (
      <HexagonalCertBadge
        status={isCompleted ? "completed" : percent > 0 ? "in-progress" : "locked"}
        percent={percent}
        theme={theme}
        size="lg"
        className={className}
      />
    );
  }

  if (webgl === null) {
    return <div style={{ width: size, height: size }} className={className} />;
  }

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative select-none ${className}`}
      title={isCompleted ? "Verified 3D Credential" : "Complete 100% to unlock 3D Credential"}
    >
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 3.1], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.75} color="#ffffff" />
        <directionalLight position={[3, 4, 4]} intensity={1.9} color="#fff7ed" />
        <directionalLight position={[-3, -2, 2]} intensity={0.9} color="#f2a65a" />
        <MedalMesh isCompleted={isCompleted} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
}
