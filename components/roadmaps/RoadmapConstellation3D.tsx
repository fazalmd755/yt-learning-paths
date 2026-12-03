"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const NODES: Array<[number, number, number]> = [
  [-1.6, 0.35, 0.1],
  [-0.75, -0.3, 0.35],
  [0.0, 0.42, -0.15],
  [0.82, -0.22, 0.25],
  [1.62, 0.28, -0.1],
  [-0.35, -0.58, -0.3],
  [0.52, 0.55, 0.3],
];

const EDGES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [1, 5],
  [2, 6],
  [6, 3],
];

function ConstellationMesh({
  reducedMotion,
  isLightMode,
}: {
  reducedMotion: boolean;
  isLightMode: boolean;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const rotRef = useRef({ x: 0.1, y: 0 });

  const edges = useMemo(() => {
    return EDGES.map(([aIdx, bIdx]) => {
      const a = new THREE.Vector3(...NODES[aIdx]);
      const b = new THREE.Vector3(...NODES[bIdx]);
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const dir = b.clone().sub(a);
      const length = dir.length();
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.normalize()
      );
      return { mid, length, quat };
    });
  }, []);

  const materials = useMemo(() => {
    const primaryNode = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#10b981"),
      roughness: 0.28,
      metalness: 0.72,
    });
    const accentNode = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f2a65a"),
      roughness: 0.26,
      metalness: 0.82,
    });
    const edgeMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(isLightMode ? "#94a3b8" : "#3f3f46"),
      roughness: 0.45,
      metalness: 0.5,
    });
    return { primaryNode, accentNode, edgeMat };
  }, [isLightMode]);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    const targetX = state.pointer.y * -0.18 + 0.08;
    const targetY =
      state.pointer.x * 0.28 + (reducedMotion ? 0 : Math.sin(t * 0.45) * 0.24);

    const smooth = reducedMotion ? 0.25 : 1 - Math.exp(-dt * 5.5);
    rotRef.current.x += (targetX - rotRef.current.x) * smooth;
    rotRef.current.y += (targetY - rotRef.current.y) * smooth;

    groupRef.current.rotation.set(rotRef.current.x, rotRef.current.y, 0);
  });

  return (
    <group ref={groupRef} scale={0.95}>
      {edges.map((edge, idx) => (
        <mesh
          key={`edge-${idx}`}
          position={edge.mid}
          quaternion={edge.quat}
          material={materials.edgeMat}
        >
          <cylinderGeometry args={[0.015, 0.015, edge.length, 10]} />
        </mesh>
      ))}
      {NODES.map((pos, idx) => (
        <mesh
          key={`node-${idx}`}
          position={pos}
          material={idx % 3 === 0 ? materials.accentNode : materials.primaryNode}
        >
          <sphereGeometry args={[idx === 2 ? 0.11 : 0.08, 20, 20]} />
        </mesh>
      ))}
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

export default function RoadmapConstellation3D() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isLightMode, setIsLightMode] = useState(false);

  useEffect(() => {
    setWebgl(detectWebGL());
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMq);

    const syncTheme = () =>
      setIsLightMode(document.documentElement.classList.contains("light"));
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

    return () => {
      mq.removeEventListener("change", onMq);
      obs.disconnect();
    };
  }, []);

  if (!webgl) return null;

  return (
    <div className="w-full h-[170px] md:h-[200px] mb-2 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.4]}
        camera={{ position: [0, 0, 3.6], fov: 36 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
        style={{ background: "transparent" }}
      >
        <ambientLight intensity={0.75} color="#ffffff" />
        <directionalLight position={[3, 4, 4]} intensity={1.6} color="#ffffff" />
        <directionalLight position={[-3, -2, 2]} intensity={0.9} color="#10b981" />
        <ConstellationMesh reducedMotion={reducedMotion} isLightMode={isLightMode} />
      </Canvas>
    </div>
  );
}
