import * as THREE from "three";
import {
  type ExhibitionPalette,
  lines,
  textSprite,
} from "@/lib/three/exhibition/geometry3d";

const P = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);

function num(
  g: THREE.Group,
  x: number,
  y: number,
  n: number,
  palette: ExhibitionPalette
) {
  const core = n === 3 || n === 6 || n === 9;
  const r = 0.21;
  const ring: THREE.Vector3[] = [];
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * Math.PI * 2;
    ring.push(P(x + r * Math.cos(a), y + r * Math.sin(a), 0));
  }
  g.add(
    lines(ring, {
      color: core ? palette.gold : palette.dust,
      opacity: 0.9,
      loop: true,
    })
  );
  const s = textSprite(String(n), {
    color: core ? palette.goldCss : palette.inkCss,
    height: 0.28,
    px: 120,
  });
  s.position.set(x, y, 0.02);
  g.add(s);
}

function row(
  g: THREE.Group,
  y: number,
  nums: number[],
  palette: ExhibitionPalette,
  xs = [-1.15, 0, 1.15]
) {
  g.add(lines([P(xs[0], y), P(xs[2], y)], { color: palette.ink, opacity: 0.7 }));
  nums.forEach((n, i) => num(g, xs[i], y, n, palette));
}

function panel(x: number, y: number, title: string, palette: ExhibitionPalette) {
  const g = new THREE.Group();
  g.position.set(x, y, 0);
  const t = textSprite(title, {
    color: palette.dustCss,
    height: 0.3,
    px: 70,
    weight: 700,
  });
  t.position.set(0, 1.35, 0);
  g.add(t);
  return g;
}

export function buildGroups(palette: ExhibitionPalette) {
  const root = new THREE.Group();

  const harmonic = panel(-3.65, 2.5, "HARMONIC", palette);
  row(harmonic, 0.62, [2, 9, 7], palette);
  row(harmonic, 0, [8, 6, 4], palette);
  row(harmonic, -0.62, [5, 3, 1], palette);
  root.add(harmonic);

  const relations = panel(3.65, 2.5, "OBJECT RELATIONS", palette);
  row(relations, 0.62, [3, 9, 6], palette);
  row(relations, 0, [5, 2, 8], palette);
  row(relations, -0.62, [1, 7, 4], palette);
  root.add(relations);

  const hornevian = panel(-3.65, -2.55, "HORNEVIAN", palette);
  const vee = (cy: number, apex: number, left: number, right: number) => {
    hornevian.add(
      lines([P(-1.0, cy + 0.26), P(0.8, cy), P(-1.0, cy - 0.26)], {
        color: palette.ink,
        opacity: 0.7,
      })
    );
    num(hornevian, 0.8, cy, apex, palette);
    num(hornevian, -1.0, cy + 0.26, left, palette);
    num(hornevian, -1.0, cy - 0.26, right, palette);
  };
  vee(0.92, 8, 3, 7);
  vee(0, 6, 2, 1);
  vee(-0.92, 9, 5, 4);
  root.add(hornevian);

  const centers = panel(3.65, -2.55, "CENTERS OF INTELLIGENCE", palette);
  centers.add(
    lines([P(-1.75, 0.62), P(-0.85, 0.62), P(-0.85, 0.12)], {
      color: palette.ink,
      opacity: 0.7,
    })
  );
  num(centers, -1.75, 0.62, 1, palette);
  num(centers, -0.85, 0.62, 9, palette);
  num(centers, -0.85, 0.12, 8, palette);

  centers.add(
    lines([P(0.35, 0.62), P(1.25, 0.62), P(1.25, 0.12)], {
      color: palette.ink,
      opacity: 0.7,
    })
  );
  num(centers, 0.35, 0.62, 3, palette);
  num(centers, 1.25, 0.62, 4, palette);
  num(centers, 1.25, 0.12, 2, palette);

  centers.add(
    lines([P(0.35, -0.55), P(0.95, -0.55), P(1.55, -0.55)], {
      color: palette.ink,
      opacity: 0.7,
    })
  );
  num(centers, 0.35, -0.55, 5, palette);
  num(centers, 0.95, -0.55, 6, palette);
  num(centers, 1.55, -0.55, 7, palette);
  root.add(centers);

  return root;
}
