import * as THREE from "three";

export interface ExhibitionPalette {
  ink: number;
  inkCss: string;
  dust: number;
  dustCss: string;
  gold: number;
  goldCss: string;
  glassWarm: number;
  glassCool: number;
  centerDiscBg: string;
  centerDiscText: string;
  triadColors: [number, number, number];
}

export function hexToNumber(hex: string, fallback: number): number {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return Number.parseInt(clean, 16);
}

export const DEFAULT_EXHIBITION_PALETTE: ExhibitionPalette = {
  ink: 0x141414,
  inkCss: "#141414",
  dust: 0x8c92ac,
  dustCss: "#8c92ac",
  gold: 0xc9a45c,
  goldCss: "#c9a45c",
  glassWarm: 0xe5d3b3,
  glassCool: 0xb8c6db,
  centerDiscBg: "#808080",
  centerDiscText: "#ffffff",
  triadColors: [0x7a2e22, 0x9a6b16, 0x2f557f],
};

export function lines(
  points: THREE.Vector3[],
  {
    color = DEFAULT_EXHIBITION_PALETTE.dust,
    opacity = 0.9,
    dashed = false,
    loop = false,
  }: {
    color?: number;
    opacity?: number;
    dashed?: boolean;
    loop?: boolean;
  } = {}
) {
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color,
        transparent: true,
        opacity,
        dashSize: 0.09,
        gapSize: 0.06,
      })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const obj = loop ? new THREE.LineLoop(geo, mat) : new THREE.Line(geo, mat);
  if (dashed) obj.computeLineDistances();
  return obj;
}

export function segments(
  pairs: Array<[THREE.Vector3, THREE.Vector3]>,
  opts: { color?: number; opacity?: number; dashed?: boolean } = {}
) {
  const g = new THREE.Group();
  pairs.forEach(([a, b]) => g.add(lines([a, b], opts)));
  return g;
}

export function node(
  pos: THREE.Vector3,
  color: number = DEFAULT_EXHIBITION_PALETTE.ink,
  size = 0.055,
  haloColor: number = DEFAULT_EXHIBITION_PALETTE.gold
) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(size, 20, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 })
  );
  m.position.copy(pos);
  m.userData.node = true;
  m.userData.baseColor = color;
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(size * 2.6, 20, 20),
    new THREE.MeshBasicMaterial({
      color: haloColor,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  m.add(halo);
  m.userData.halo = halo;
  return m;
}

export function textSprite(
  text: string,
  {
    color = "#141414",
    px = 110,
    height = 0.34,
    weight = 600,
  }: { color?: string; px?: number; height?: number; weight?: number } = {}
) {
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d");
  const font = `${weight} ${px}px Georgia, serif`;
  if (ctx) {
    ctx.font = font;
    c.width = Math.max(2, Math.ceil(ctx.measureText(text).width + px * 0.4));
    c.height = Math.max(2, Math.ceil(px * 1.15));
  }
  const g = c.getContext("2d");
  if (g) {
    g.font = font;
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, c.width / 2, c.height / 2);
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
  s.scale.set((height * c.width) / c.height, height, 1);
  s.renderOrder = 20;
  return s;
}

export function glass(
  geo: THREE.BufferGeometry,
  color = 0xb8c6db,
  opacity = 0.16
) {
  return new THREE.Mesh(
    geo,
    new THREE.MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity,
      roughness: 0.08,
      metalness: 0,
      transmission: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      clearcoat: 1,
    })
  );
}

export function octahedron(
  r: number,
  h: number,
  palette: ExhibitionPalette,
  {
    color = palette.glassCool,
    edge = palette.ink,
    glassOpacity = 0.16,
  }: { color?: number; edge?: number; glassOpacity?: number } = {}
) {
  const g = new THREE.Group();
  const geo = new THREE.OctahedronGeometry(1);
  geo.scale(r, h, r);
  g.add(glass(geo, color, glassOpacity));
  g.add(
    new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({ color: edge, transparent: true, opacity: 0.85 })
    )
  );
  const V = [
    [r, 0, 0],
    [-r, 0, 0],
    [0, 0, r],
    [0, 0, -r],
    [0, h, 0],
    [0, -h, 0],
  ].map((p) => new THREE.Vector3(p[0], p[1], p[2]));
  const dashed = { color: palette.dust, opacity: 0.9, dashed: true };
  g.add(
    lines([V[0], V[1]], dashed),
    lines([V[2], V[3]], dashed),
    lines([V[4], V[5]], dashed)
  );
  V.forEach((v) => g.add(node(v, palette.ink, 0.055, palette.gold)));
  return g;
}

export function ennea(
  radius: number,
  palette: ExhibitionPalette,
  {
    color = palette.ink,
    opacity = 0.9,
    withNodes = true,
  }: { color?: number; opacity?: number; withNodes?: boolean } = {}
) {
  const g = new THREE.Group();
  const P = (n: number) => {
    const a = (n * 40 * Math.PI) / 180;
    return new THREE.Vector3(
      radius * Math.sin(a),
      0,
      -radius * Math.cos(a)
    );
  };
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    ring.push(
      new THREE.Vector3(radius * Math.sin(a), 0, -radius * Math.cos(a))
    );
  }
  g.add(lines(ring, { color: palette.dust, opacity, loop: true }));
  g.add(lines([P(9), P(3), P(6)], { color, opacity, loop: true }));
  g.add(lines([1, 4, 2, 8, 5, 7].map(P), { color, opacity, loop: true }));
  if (withNodes) {
    for (let n = 1; n <= 9; n++) {
      g.add(
        node(
          P(n),
          n % 3 === 0 ? palette.gold : palette.ink,
          radius * 0.035 + 0.02,
          palette.gold
        )
      );
    }
  }
  return g;
}
