"use client";

import React, { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface SinvesintraApparatusProps {
  accentColor: string;
  ornamentColor: string;
  inkColor: string;
  isPlaying: boolean;
  speed: number;
  expansion: number;
  wireframeMode: boolean;
}

/**
 * Bespoke procedural 3D sculptural apparatus:
 * Nested calibrated armillary gimbals surrounding a dual Platonic core.
 */
export function SinvesintraApparatus({
  accentColor,
  ornamentColor,
  inkColor,
  isPlaying,
  speed,
  expansion,
  wireframeMode,
}: SinvesintraApparatusProps) {
  const outerRingRef = useRef<THREE.Group>(null);
  const middleRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const cageRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);
  const satellitesRef = useRef<THREE.Group>(null);

  // Sharp geometric edge lines for the Platonic octahedron cage
  const octaEdges = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(1.12, 0);
    return new THREE.EdgesGeometry(geo);
  }, []);

  const icosaEdges = useMemo(() => {
    const geo = new THREE.IcosahedronGeometry(0.62, 0);
    return new THREE.EdgesGeometry(geo);
  }, []);

  // 36 radial degree tick transforms along the base calibration ring
  const horizonTicks = useMemo(() => {
    const items: Array<{ position: [number, number, number]; rotationY: number; major: boolean }> =
      [];
    const count = 36;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const radius = 2.35;
      items.push({
        position: [Math.cos(angle) * radius, -1.55, Math.sin(angle) * radius],
        rotationY: -angle,
        major: i % 3 === 0,
      });
    }
    return items;
  }, []);

  // 24 equatorial degree nodes on outer armillary ring
  const equatorialNodes = useMemo(() => {
    const items: Array<[number, number, number]> = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      items.push([Math.cos(angle) * 2.05, Math.sin(angle) * 2.05, 0]);
    }
    return items;
  }, []);

  useFrame((_, delta) => {
    if (!isPlaying) return;
    const step = delta * speed;

    if (outerRingRef.current) {
      outerRingRef.current.rotation.y += step * 0.24;
      outerRingRef.current.rotation.x += step * 0.08;
    }
    if (middleRingRef.current) {
      middleRingRef.current.rotation.z -= step * 0.34;
      middleRingRef.current.rotation.x += step * 0.14;
    }
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= step * 0.45;
      innerRingRef.current.rotation.z += step * 0.2;
    }
    if (cageRef.current) {
      cageRef.current.rotation.y += step * 0.3;
      cageRef.current.rotation.z -= step * 0.12;
    }
    if (coreRef.current) {
      coreRef.current.rotation.x += step * 0.42;
      coreRef.current.rotation.y += step * 0.55;
    }
    if (satellitesRef.current) {
      satellitesRef.current.rotation.y += step * 0.36;
    }
  });

  const ringScale = 0.88 + (expansion - 0.7) * 0.45;

  return (
    <group position={[0, 0.22, 0]}>
      {/* Horizon Calibration Plinth */}
      <group position={[0, 0, 0]}>
        <mesh position={[0, -1.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.35, 0.016, 12, 96]} />
          <meshStandardMaterial
            color={ornamentColor}
            metalness={0.7}
            roughness={0.35}
            wireframe={wireframeMode}
          />
        </mesh>
        <mesh position={[0, -1.58, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.95, 0.009, 10, 80]} />
          <meshStandardMaterial
            color={inkColor}
            metalness={0.4}
            roughness={0.5}
            opacity={0.45}
            transparent
          />
        </mesh>

        {horizonTicks.map((tick, idx) => (
          <mesh
            key={idx}
            position={tick.position}
            rotation={[0, tick.rotationY, 0]}
          >
            <boxGeometry args={[tick.major ? 0.12 : 0.06, 0.015, 0.015]} />
            <meshStandardMaterial color={tick.major ? accentColor : ornamentColor} />
          </mesh>
        ))}
      </group>

      {/* Outer Meridian Gimbal Ring */}
      <group ref={outerRingRef} scale={ringScale} rotation={[0.38, 0.25, 0.12]}>
        <mesh>
          <torusGeometry args={[2.05, 0.032, 20, 120]} />
          <meshStandardMaterial
            color={ornamentColor}
            metalness={0.78}
            roughness={0.28}
            wireframe={wireframeMode}
          />
        </mesh>
        {equatorialNodes.map((pos, idx) => (
          <mesh key={idx} position={pos}>
            <sphereGeometry args={[idx % 6 === 0 ? 0.055 : 0.024, 10, 10]} />
            <meshStandardMaterial
              color={idx % 6 === 0 ? accentColor : ornamentColor}
              metalness={0.65}
              roughness={0.3}
            />
          </mesh>
        ))}
      </group>

      {/* Middle Ecliptic Gimbal Ring */}
      <group ref={middleRingRef} scale={ringScale * 0.84} rotation={[1.1, -0.4, 0.5]}>
        <mesh>
          <torusGeometry args={[1.82, 0.026, 18, 108]} />
          <meshStandardMaterial
            color={accentColor}
            metalness={0.75}
            roughness={0.26}
            wireframe={wireframeMode}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.82, 0.01, 10, 88]} />
          <meshStandardMaterial color={inkColor} metalness={0.45} roughness={0.45} />
        </mesh>
      </group>

      {/* Inner Solstice Gimbal Ring */}
      <group ref={innerRingRef} scale={ringScale * 0.72} rotation={[-0.6, 0.9, 0.25]}>
        <mesh>
          <torusGeometry args={[1.55, 0.022, 16, 96]} />
          <meshStandardMaterial
            color={ornamentColor}
            metalness={0.82}
            roughness={0.22}
            wireframe={wireframeMode}
          />
        </mesh>
      </group>

      {/* Platonic Octahedron Wireframe Cage */}
      <group ref={cageRef} scale={expansion}>
        <lineSegments geometry={octaEdges}>
          <lineBasicMaterial color={ornamentColor} />
        </lineSegments>
        {/* Vertex nodes on octahedron */}
        {[
          [1.12, 0, 0],
          [-1.12, 0, 0],
          [0, 1.12, 0],
          [0, -1.12, 0],
          [0, 0, 1.12],
          [0, 0, -1.12],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color={accentColor} metalness={0.7} roughness={0.25} />
          </mesh>
        ))}
      </group>

      {/* Central Icosahedral Core */}
      <group>
        <mesh ref={coreRef} scale={wireframeMode ? 1.05 : 1}>
          <icosahedronGeometry args={[0.6, 0]} />
          <meshPhysicalMaterial
            color={accentColor}
            metalness={0.58}
            roughness={0.22}
            clearcoat={0.7}
            clearcoatRoughness={0.2}
            wireframe={wireframeMode}
          />
        </mesh>
        <lineSegments geometry={icosaEdges} scale={1.06}>
          <lineBasicMaterial color={inkColor} transparent opacity={0.45} />
        </lineSegments>
      </group>

      {/* Orbital Apse Satellites */}
      <group ref={satellitesRef}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, idx) => {
          const r = 1.65 * expansion;
          return (
            <mesh
              key={idx}
              position={[Math.cos(angle) * r, Math.sin(angle * 2) * 0.35, Math.sin(angle) * r]}
            >
              <tetrahedronGeometry args={[0.09, 0]} />
              <meshStandardMaterial
                color={idx === 0 ? accentColor : ornamentColor}
                metalness={0.75}
                roughness={0.25}
                wireframe={wireframeMode}
              />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}
