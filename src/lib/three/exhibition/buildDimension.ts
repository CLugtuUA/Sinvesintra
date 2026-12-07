import * as THREE from "three";
import {
  type ExhibitionPalette,
  glass,
  node,
  textSprite,
} from "@/lib/three/exhibition/geometry3d";
import {
  TRIAD_SYSTEMS,
  type TriadDefinition,
  type TriadSystemId,
} from "@/lib/three/exhibition/triads";

export const R = 1.72;
export const H = 2.86;
export const RE = 2.5;
const EXTEND = 0.5;

const v = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

const RING: Array<{ n: number; p: [number, number] }> = [
  { n: 1, p: [0, H] },
  { n: 7, p: [R / 2, H / 2] },
  { n: 4, p: [R, 0] },
  { n: 6, p: [R / 2, -H / 2] },
  { n: 8, p: [0, -H] },
  { n: 2, p: [-R / 2, -H / 2] },
  { n: 5, p: [-R, 0] },
  { n: 3, p: [-R / 2, H / 2] },
];

const RIM = [1, 4, 8, 5];
const AXES: Array<[number, number]> = [
  [1, 8],
  [5, 4],
  [3, 7],
  [6, 2],
];

const circlePos = (n: number) => {
  const a = ((n % 9) * 40 * Math.PI) / 180;
  return v(RE * Math.sin(a), RE * Math.cos(a));
};

const ENNEA_EDGES: Array<[number, number]> = [
  [3, 6],
  [6, 9],
  [9, 3],
  [1, 4],
  [4, 2],
  [2, 8],
  [8, 5],
  [5, 7],
  [7, 1],
];

function discSprite(text: string, palette: ExhibitionPalette) {
  const px = 160;
  const c = document.createElement("canvas");
  c.width = px;
  c.height = px;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = palette.centerDiscBg;
    g.beginPath();
    g.arc(px / 2, px / 2, px * 0.45, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = palette.centerDiscText;
    g.font = `700 ${px * 0.52}px Georgia, serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, px / 2, px * 0.54);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
  );
  s.scale.set(0.46, 0.46, 1);
  s.renderOrder = 20;
  return s;
}

function ringPoints(radius: number, count = 150) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    pts.push(v(radius * Math.sin(a), radius * Math.cos(a)));
  }
  return pts;
}

const bufAttr = (count: number) =>
  new THREE.BufferAttribute(new Float32Array(count * 3), 3);

export function buildDimension(palette: ExhibitionPalette) {
  const group = new THREE.Group();
  const diamondMats: Array<{ mat: THREE.Material; base: number }> = [];
  const enneaMats: Array<{ mat: THREE.Material; base: number }> = [];
  const fade = <T extends THREE.Material>(
    list: Array<{ mat: THREE.Material; base: number }>,
    mat: T,
    base: number
  ): T => {
    list.push({ mat, base });
    return mat;
  };

  interface PointEntry {
    n: number;
    home: THREE.Vector3;
    alt: THREE.Vector3;
    node: THREE.Mesh;
    label: THREE.Sprite;
    axis: THREE.Vector3;
    offset: number;
  }

  const points: PointEntry[] = [];
  const byNumber = new Map<number, PointEntry>();

  const addPoint = (
    n: number,
    home: THREE.Vector3,
    size: number,
    isCentre: boolean
  ) => {
    const nd = node(
      home.clone(),
      isCentre ? hexToCentreColor(palette) : palette.ink,
      size,
      palette.gold
    );
    nd.userData.pointIndex = points.length;
    nd.userData.ext = 0;
    nd.userData.target = 0;
    const label = isCentre
      ? discSprite(String(n), palette)
      : textSprite(String(n), { color: palette.inkCss, height: 0.3, px: 120 });
    group.add(nd, label);
    const entry: PointEntry = {
      n,
      home,
      alt: circlePos(n),
      node: nd,
      label,
      axis: home.lengthSq() ? home.clone().normalize() : v(0, 1),
      offset: isCentre ? 0 : 0.32,
    };
    points.push(entry);
    byNumber.set(n, entry);
    return entry;
  };

  function hexToCentreColor(p: ExhibitionPalette) {
    return p.dust;
  }

  RING.forEach(({ n, p }) =>
    addPoint(n, v(p[0], p[1]), n % 2 ? 0.062 : 0.082, false)
  );
  addPoint(9, v(0, 0), 0.13, true);

  const solidGeo = new THREE.BufferGeometry();
  solidGeo.setAttribute("position", bufAttr(6));
  solidGeo.setIndex([
    0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4,
    1, 0, 5, 2, 1, 5, 3, 2, 5, 0, 3, 5,
  ]);
  const glassMesh = glass(solidGeo, palette.glassWarm, 0.17);
  fade(diamondMats, glassMesh.material, 0.17);
  group.add(glassMesh);

  const EDGE_PAIRS: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [0, 4], [1, 4], [2, 4], [3, 4],
    [0, 5], [1, 5], [2, 5], [3, 5],
  ];
  const edgeGeo = new THREE.BufferGeometry();
  edgeGeo.setAttribute("position", bufAttr(EDGE_PAIRS.length * 2));
  const edgeMat = fade(
    diamondMats,
    new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.85 }),
    0.85
  );
  group.add(new THREE.LineSegments(edgeGeo, edgeMat));

  const axisGeo = new THREE.BufferGeometry();
  axisGeo.setAttribute("position", bufAttr(AXES.length * 2));
  const axisMat = fade(
    diamondMats,
    new THREE.LineDashedMaterial({
      color: palette.dust,
      transparent: true,
      opacity: 0.75,
      dashSize: 0.1,
      gapSize: 0.08,
    }),
    0.75
  );
  const axisLines = new THREE.LineSegments(axisGeo, axisMat);
  group.add(axisLines);

  const perGeo = new THREE.BufferGeometry();
  perGeo.setAttribute("position", bufAttr(8));
  const perMat = fade(
    diamondMats,
    new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.95 }),
    0.95
  );
  group.add(new THREE.LineLoop(perGeo, perMat));

  const spkGeo = new THREE.BufferGeometry();
  spkGeo.setAttribute("position", bufAttr(16));
  const spkMat = fade(
    diamondMats,
    new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.4 }),
    0.4
  );
  group.add(new THREE.LineSegments(spkGeo, spkMat));

  const circMat = fade(
    enneaMats,
    new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.9 }),
    0.9
  );
  group.add(
    new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(ringPoints(RE)),
      circMat
    )
  );

  const chGeo = new THREE.BufferGeometry();
  chGeo.setAttribute("position", bufAttr(ENNEA_EDGES.length * 2));
  const chMat = fade(
    enneaMats,
    new THREE.LineBasicMaterial({ color: palette.ink, transparent: true, opacity: 0.9 }),
    0.9
  );
  group.add(new THREE.LineSegments(chGeo, chMat));

  // ── integrated triad overlay loops (3 slots) ──
  const triadSlots = ([0, 1, 2] as const).map((slotIdx) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", bufAttr(3));
    const mat = new THREE.LineBasicMaterial({
      color: palette.triadColors[slotIdx],
      transparent: true,
      opacity: 0.95,
      depthTest: false,
    });
    const loop = new THREE.LineLoop(geo, mat);
    loop.visible = false;
    loop.renderOrder = 15;
    group.add(loop);
    return { geo, mat, loop };
  });

  let w = 0;
  let target = 0;
  let active = -1;
  let activeSystem: TriadSystemId = "none";
  let activeTriadId = "all";

  group.userData.setWarp = (t: number) => {
    target = THREE.MathUtils.clamp(Number(t) || 0, 0, 1);
  };
  group.userData.setActive = (i: number) => {
    active = active === i ? -1 : i;
    points.forEach((p, j) => {
      p.node.userData.target = j === active ? 1 : 0;
    });
  };
  group.userData.setTriadHighlight = (
    systemId: TriadSystemId,
    triadId: string
  ) => {
    activeSystem = systemId;
    activeTriadId = triadId || "all";
  };

  const tmp = new THREE.Vector3();
  group.userData.update = (dt: number) => {
    w += (target - w) * Math.min(1, dt * 9);
    const e = w * w * (3 - 2 * w);

    const per = perGeo.attributes.position as THREE.BufferAttribute;
    const spk = spkGeo.attributes.position as THREE.BufferAttribute;
    const ch = chGeo.attributes.position as THREE.BufferAttribute;
    const centre = byNumber.get(9)!.node.position;

    points.forEach((p, i) => {
      const u = p.node.userData;
      u.ext += (u.target - u.ext) * Math.min(1, dt * 7);
      tmp
        .copy(p.home)
        .lerp(p.alt, e)
        .addScaledVector(p.axis, u.ext * EXTEND * (1 - e));
      p.node.position.copy(tmp);
      const out = tmp.lengthSq() > 1e-6 ? tmp.clone().normalize() : p.axis;
      p.label.position.copy(tmp).addScaledVector(out, p.offset);
      if (i < 8) {
        per.setXYZ(i, tmp.x, tmp.y, tmp.z);
        spk.setXYZ(i * 2, centre.x, centre.y, centre.z);
        spk.setXYZ(i * 2 + 1, tmp.x, tmp.y, tmp.z);
      }
    });

    const sp = solidGeo.attributes.position as THREE.BufferAttribute;
    RIM.forEach((n, i) => {
      const p = byNumber.get(n)!.node.position;
      sp.setXYZ(i, p.x, p.y, 0);
    });
    const depth = R * (1 - e);
    sp.setXYZ(4, 0, 0, depth);
    sp.setXYZ(5, 0, 0, -depth);
    sp.needsUpdate = true;
    solidGeo.computeVertexNormals();
    solidGeo.computeBoundingSphere();

    const ep = edgeGeo.attributes.position as THREE.BufferAttribute;
    EDGE_PAIRS.forEach(([a, b], i) => {
      ep.setXYZ(i * 2, sp.getX(a), sp.getY(a), sp.getZ(a));
      ep.setXYZ(i * 2 + 1, sp.getX(b), sp.getY(b), sp.getZ(b));
    });
    ep.needsUpdate = true;
    edgeGeo.computeBoundingSphere();

    const ap = axisGeo.attributes.position as THREE.BufferAttribute;
    AXES.forEach(([a, b], i) => {
      const pa = byNumber.get(a)!.node.position;
      const pb = byNumber.get(b)!.node.position;
      ap.setXYZ(i * 2, pa.x, pa.y, pa.z);
      ap.setXYZ(i * 2 + 1, pb.x, pb.y, pb.z);
    });
    ap.needsUpdate = true;
    axisLines.computeLineDistances();
    axisGeo.computeBoundingSphere();

    ENNEA_EDGES.forEach(([a, b], i) => {
      const pa = byNumber.get(a)!.node.position;
      const pb = byNumber.get(b)!.node.position;
      ch.setXYZ(i * 2, pa.x, pa.y, pa.z);
      ch.setXYZ(i * 2 + 1, pb.x, pb.y, pb.z);
    });

    per.needsUpdate = true;
    spk.needsUpdate = true;
    ch.needsUpdate = true;
    perGeo.computeBoundingSphere();
    spkGeo.computeBoundingSphere();
    chGeo.computeBoundingSphere();

    // Triad overlay geometry & vertex highlight state
    const systemObj =
      activeSystem === "none"
        ? null
        : TRIAD_SYSTEMS.find((s) => s.id === activeSystem) ?? null;
    const isolatingOne = Boolean(systemObj && activeTriadId !== "all");
    const dimFactor = isolatingOne ? 0.35 : systemObj ? 0.65 : 1;

    diamondMats.forEach(({ mat, base }) => {
      mat.opacity = base * (1 - e) * dimFactor;
    });
    enneaMats.forEach(({ mat, base }) => {
      mat.opacity = base * e * dimFactor;
    });
    glassMesh.visible = e < 0.985;

    const numberToTriad = new Map<number, TriadDefinition>();
    if (systemObj) {
      systemObj.triads.forEach((triad, idx) => {
        const slot = triadSlots[idx];
        const isTriadVisible =
          activeTriadId === "all" || activeTriadId === triad.id;
        slot.loop.visible = isTriadVisible;

        if (isTriadVisible) {
          const posAttr = slot.geo.attributes.position as THREE.BufferAttribute;
          triad.numbers.forEach((num, vertexIdx) => {
            const pt = byNumber.get(num)!.node.position;
            posAttr.setXYZ(vertexIdx, pt.x, pt.y, pt.z);
            numberToTriad.set(num, triad);
          });
          posAttr.needsUpdate = true;
          slot.geo.computeBoundingSphere();
          slot.mat.opacity = isolatingOne ? 1 : 0.88;
        }
      });
    } else {
      triadSlots.forEach((slot) => {
        slot.loop.visible = false;
      });
    }

    points.forEach((entry) => {
      const mat = entry.node.material;
      const halo = entry.node.userData.halo as THREE.Mesh | undefined;
      const matchedTriad = numberToTriad.get(entry.n);

      if (mat instanceof THREE.MeshBasicMaterial) {
        if (matchedTriad) {
          const colorNum = palette.triadColors[matchedTriad.slot];
          mat.color.setHex(colorNum);
          mat.opacity = 1;
          entry.node.userData.highlightScale = isolatingOne ? 1.7 : 1.35;
          entry.node.userData.highlightHalo = isolatingOne ? 0.38 : 0.16;
          if (halo && halo.material instanceof THREE.MeshBasicMaterial) {
            halo.material.color.setHex(colorNum);
          }
          entry.label.material.opacity = 1;
        } else if (systemObj) {
          const baseColor =
            (entry.node.userData.baseColor as number | undefined) ?? palette.ink;
          mat.color.setHex(baseColor);
          mat.opacity = 0.25;
          entry.node.userData.highlightScale = 0.85;
          entry.node.userData.highlightHalo = 0;
          entry.label.material.opacity = 0.3;
        } else {
          const baseColor =
            (entry.node.userData.baseColor as number | undefined) ?? palette.ink;
          mat.color.setHex(baseColor);
          mat.opacity = 1;
          entry.node.userData.highlightScale = 1;
          entry.node.userData.highlightHalo = 0;
          if (halo && halo.material instanceof THREE.MeshBasicMaterial) {
            halo.material.color.setHex(palette.gold);
          }
          entry.label.material.opacity = 1;
        }
      }
    });
  };

  group.userData.update(0.016);
  return group;
}
