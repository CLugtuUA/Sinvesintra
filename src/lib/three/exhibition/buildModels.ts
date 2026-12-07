import * as THREE from "three";
import {
  type ExhibitionPalette,
  ennea,
  glass,
  lines,
  node,
  octahedron,
  segments,
} from "@/lib/three/exhibition/geometry3d";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function buildSymbol(palette: ExhibitionPalette) {
  const g = new THREE.Group();
  const e = ennea(2.05, palette);
  e.rotation.x = -Math.PI / 2;
  g.add(e);
  return g;
}

export function buildBecomingWhole(palette: ExhibitionPalette) {
  const g = new THREE.Group();
  const h = 1.0;
  const R = 2.7;
  const top = 4 * h;

  const eq = [V(R, 0, 0), V(0, 0, R), V(-R, 0, 0), V(0, 0, -R)];
  const pairs: Array<[THREE.Vector3, THREE.Vector3]> = [];
  eq.forEach((p) => {
    pairs.push([V(0, top, 0), p], [V(0, -top, 0), p]);
  });
  g.add(segments(pairs, { color: palette.ink, opacity: 0.35 }));
  g.add(lines(eq, { color: palette.dust, opacity: 0.5, loop: true }));

  g.add(
    lines([V(0, top, 0), V(R, 0, 0), V(0, -top, 0), V(-R, 0, 0)], {
      color: palette.ink,
      opacity: 1,
      loop: true,
    })
  );
  g.add(lines([V(-R, 0, 0), V(R, 0, 0)], { color: palette.ink, opacity: 1 }));

  const outer = new THREE.BufferGeometry();
  outer.setFromPoints([
    V(0, top, 0), V(R, 0, 0), V(0, 0, R),
    V(0, top, 0), V(0, 0, R), V(-R, 0, 0),
    V(0, top, 0), V(-R, 0, 0), V(0, 0, -R),
    V(0, top, 0), V(0, 0, -R), V(R, 0, 0),
    V(0, -top, 0), V(0, 0, R), V(R, 0, 0),
    V(0, -top, 0), V(-R, 0, 0), V(0, 0, R),
    V(0, -top, 0), V(0, 0, -R), V(-R, 0, 0),
    V(0, -top, 0), V(R, 0, 0), V(0, 0, -R),
  ]);
  outer.computeVertexNormals();
  g.add(glass(outer, palette.glassWarm, 0.06));

  [eq[0], eq[2], V(0, top, 0), V(0, -top, 0)].forEach((p) =>
    g.add(node(p, palette.ink, 0.07, palette.gold))
  );

  const colors = [
    palette.glassWarm,
    palette.glassCool,
    palette.glassCool,
    palette.glassWarm,
  ];
  [3, 1, -1, -3].forEach((c, i) => {
    const o = octahedron(0.85, h, palette, { color: colors[i] });
    o.position.y = c * h;
    o.rotation.y = i % 2 ? Math.PI / 4 : 0;
    g.add(o);
  });

  g.add(node(V(0, 0, 0), palette.gold, 0.11, palette.gold));
  g.add(
    node(V(-1.35, -1.9, 0), palette.dust, 0.05, palette.gold),
    node(V(1.35, -1.9, 0), palette.dust, 0.05, palette.gold)
  );
  g.add(
    lines([V(-1.35, -1.9, 0), V(0, -2, 0), V(1.35, -1.9, 0)], {
      color: palette.dust,
      opacity: 0.6,
      dashed: true,
    })
  );
  return g;
}

export function buildQuaternios(palette: ExhibitionPalette) {
  const g = new THREE.Group();
  const up = octahedron(1.2, 1.7, palette, { color: palette.glassWarm });
  up.position.y = 1.9;
  const down = octahedron(1.2, 1.7, palette, {
    color: palette.glassCool,
    edge: palette.ink,
  });
  down.position.y = -1.9;
  up.rotation.y = 0.5;
  down.rotation.y = 0.5;
  g.add(up, down);
  g.add(
    lines([V(0, -3.9, 0), V(0, 3.9, 0)], {
      color: palette.gold,
      opacity: 0.7,
      dashed: true,
    })
  );
  g.add(node(V(0, 0, 0), palette.gold, 0.09, palette.gold));
  return g;
}
