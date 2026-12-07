"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";

interface UploadedGlbModelProps {
  url: string;
  isPlaying: boolean;
  speed: number;
  wireframeMode: boolean;
}

/**
 * Loads a user-uploaded .glb / .gltf model from Supabase Storage or URL,
 * normalizes its bounding box to fit gracefully inside the study chamber,
 * and applies optional turntable rotation and wireframe inspection mode.
 */
export function UploadedGlbModel({
  url,
  isPlaying,
  speed,
  wireframeMode,
}: UploadedGlbModelProps) {
  const { scene } = useGLTF(url);
  const groupRef = useRef<THREE.Group>(null);

  const normalizedScene = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scale = 3.2 / maxDim;

    cloned.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
    cloned.scale.setScalar(scale);
    return cloned;
  }, [scene]);

  useEffect(() => {
    normalizedScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((mat) => {
          if (mat && "wireframe" in mat) {
            (mat as THREE.MeshStandardMaterial).wireframe = wireframeMode;
          }
        });
      }
    });
  }, [normalizedScene, wireframeMode]);

  useFrame((_, delta) => {
    if (isPlaying && groupRef.current) {
      groupRef.current.rotation.y += delta * speed * 0.35;
    }
  });

  return (
    <group ref={groupRef}>
      <primitive object={normalizedScene} />
    </group>
  );
}
