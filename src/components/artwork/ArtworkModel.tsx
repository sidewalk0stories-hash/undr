'use client';
import { useMemo } from 'react';
import * as THREE from 'three';
import { useGLTF } from '@react-three/drei';

/** Modello 3D (.glb) ridimensionato per stare nella teca e appoggiato sul piano. */
export default function ArtworkModel({ url, size }: { url: string; size: number }) {
  const { scene } = useGLTF(url);
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const dims = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = size / Math.max(dims.x, dims.y, dims.z, 0.0001);
    const offset: [number, number, number] = [-center.x * scale, -box.min.y * scale, -center.z * scale];
    return { object, scale, offset };
  }, [scene, size]);

  return <primitive object={object} scale={scale} position={offset} />;
}
