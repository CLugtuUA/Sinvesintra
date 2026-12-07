"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useAppearance } from "@/components/appearance/AppearanceProvider";
import { buildDimension } from "@/lib/three/exhibition/buildDimension";
import { buildGroups } from "@/lib/three/exhibition/buildGroups";
import {
  buildBecomingWhole,
  buildQuaternios,
} from "@/lib/three/exhibition/buildModels";
import {
  type ExhibitionPalette,
  hexToNumber,
} from "@/lib/three/exhibition/geometry3d";
import {
  getTriadSlotColors,
  type TriadSystemId,
} from "@/lib/three/exhibition/triads";

export type ExhibitionFigureKind =
  | "whole"
  | "dimension"
  | "quaternio"
  | "groups";

interface ViewConfig {
  rx: number;
  ry: number;
  dir: [number, number, number];
  zoom?: number;
}

const VIEWS: Record<ExhibitionFigureKind, ViewConfig> = {
  whole: { rx: 3.3, ry: 4.7, dir: [0, 0.12, 1] },
  dimension: { rx: 2.95, ry: 3.2, dir: [0.13, 0.06, 1], zoom: 1.45 },
  quaternio: { rx: 1.7, ry: 4.3, dir: [0, 0.1, 1] },
  groups: { rx: 5.3, ry: 4.2, dir: [0, 0, 1] },
};

interface ExhibitionModelCanvasProps {
  kind: ExhibitionFigureKind;
  spin: boolean;
  warp?: number;
  triadSystem?: TriadSystemId;
  highlightedTriadId?: string;
  resetSignal?: number;
}

export function ExhibitionModelCanvas({
  kind,
  spin,
  warp = 0,
  triadSystem = "none",
  highlightedTriadId = "all",
  resetSignal = 0,
}: ExhibitionModelCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const warpRef = useRef(warp);
  const triadRef = useRef({ systemId: triadSystem, triadId: highlightedTriadId });
  const { state, resolvedTokens } = useAppearance();

  useEffect(() => {
    warpRef.current = warp;
  }, [warp]);

  useEffect(() => {
    triadRef.current = { systemId: triadSystem, triadId: highlightedTriadId };
  }, [triadSystem, highlightedTriadId]);

  const palette = useMemo<ExhibitionPalette>(() => {
    const isEsoteric = state.environment === "esoteric";
    const inkCss = resolvedTokens.textPrimary;
    const goldCss = isEsoteric ? resolvedTokens.accent : resolvedTokens.ornament;
    const dustCss = isEsoteric ? "#939ab5" : "#6c738f";
    const slotCss = getTriadSlotColors(state.environment);

    return {
      ink: hexToNumber(inkCss, isEsoteric ? 0xeae2d3 : 0x141414),
      inkCss,
      dust: hexToNumber(dustCss, 0x8c92ac),
      dustCss,
      gold: hexToNumber(goldCss, 0xc9a45c),
      goldCss,
      glassWarm: isEsoteric ? 0xc5a059 : 0xe5d3b3,
      glassCool: isEsoteric ? 0x8ca0c2 : 0xb8c6db,
      centerDiscBg: isEsoteric ? "#4f493e" : "#808080",
      centerDiscText: "#ffffff",
      triadColors: [
        hexToNumber(slotCss[0], 0x7a2e22),
        hexToNumber(slotCss[1], 0x9a6b16),
        hexToNumber(slotCss[2], 0x2f557f),
      ],
    };
  }, [state.environment, resolvedTokens.textPrimary, resolvedTokens.accent, resolvedTokens.ornament]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const view = VIEWS[kind] || VIEWS.whole;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    el.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 1.6));
    const key = new THREE.DirectionalLight(0xffffff, 2);
    key.position.set(4, 6, 5);
    scene.add(key);

    const model =
      kind === "dimension"
        ? buildDimension(palette)
        : kind === "groups"
          ? buildGroups(palette)
          : kind === "quaternio"
            ? buildQuaternios(palette)
            : buildBecomingWhole(palette);

    scene.add(model);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 3;
    controls.maxDistance = 40;
    controls.autoRotate = spin;
    controls.autoRotateSpeed = 0.9;

    const dir = new THREE.Vector3(...view.dir).normalize();
    const fit = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const t = Math.tan((camera.fov * Math.PI) / 360);
      const dist =
        Math.max(view.ry / t, view.rx / (t * camera.aspect)) * (view.zoom ?? 1.12);
      camera.position.copy(dir).multiplyScalar(dist);
      controls.target.set(0, 0, 0);
      controls.update();
    };
    fit();

    const ro = new ResizeObserver(() => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    });
    ro.observe(el);

    const nodes: THREE.Mesh[] = [];
    model.traverse((o) => {
      if (o.userData.node && o instanceof THREE.Mesh) {
        nodes.push(o);
      }
    });

    const ray = new THREE.Raycaster();
    const mouse = new THREE.Vector2(9, 9);
    let hovered: THREE.Object3D | null = null;

    const onMove = (e: PointerEvent) => {
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1
      );
    };
    renderer.domElement.addEventListener("pointermove", onMove);

    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 6 || typeof model.userData.setActive !== "function") return;
      const r = renderer.domElement.getBoundingClientRect();
      mouse.set(
        ((e.clientX - r.left) / r.width) * 2 - 1,
        -((e.clientY - r.top) / r.height) * 2 + 1
      );
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(nodes, false)[0];
      if (hit && hit.object.userData.pointIndex != null) {
        model.userData.setActive(hit.object.userData.pointIndex);
      }
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    let raf = 0;
    let prev = performance.now();
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (t - prev) / 1000);
      prev = t;
      model.userData.setWarp?.(warpRef.current);
      model.userData.setTriadHighlight?.(
        triadRef.current.systemId,
        triadRef.current.triadId
      );
      model.userData.update?.(dt);
      controls.update();
      ray.setFromCamera(mouse, camera);
      const hit = ray.intersectObjects(nodes, false)[0];
      hovered = hit ? hit.object : null;
      el.style.cursor = hovered ? "pointer" : "grab";
      nodes.forEach((n) => {
        const on = n === hovered;
        const halo = n.userData.halo as THREE.Mesh | undefined;
        const baseScale = (n.userData.highlightScale as number | undefined) ?? 1;
        const baseHalo = (n.userData.highlightHalo as number | undefined) ?? 0;
        const targetScale = on ? Math.max(1.5, baseScale * 1.18) : baseScale;
        const targetHalo = on ? 0.45 + 0.2 * Math.sin(t / 220) : baseHalo;
        if (halo && halo.material instanceof THREE.MeshBasicMaterial) {
          halo.material.opacity += (targetHalo - halo.material.opacity) * 0.15;
        }
        n.scale.setScalar(n.scale.x + (targetScale - n.scale.x) * 0.15);
      });
      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onMove);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      scene.traverse((o) => {
        if (
          o instanceof THREE.Mesh ||
          o instanceof THREE.Line ||
          o instanceof THREE.LineSegments
        ) {
          o.geometry?.dispose();
          if (Array.isArray(o.material)) {
            o.material.forEach((m) => m.dispose());
          } else {
            o.material?.dispose();
          }
        } else if (o instanceof THREE.Sprite) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
    };
  }, [kind, spin, palette, resetSignal]);

  return (
    <div
      ref={containerRef}
      className="absolute inset-0 touch-none"
      style={{ backgroundColor: resolvedTokens.bgPrimary }}
      aria-label="Interactive 3D exhibition figure"
      role="img"
    />
  );
}
