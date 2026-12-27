import * as THREE from 'three';

/**
 * Helper to create a real 3D rounded "BB" monogram using ExtrudeGeometry
 * so it catches warm left lamp light & cool right window rim authentically.
 */
function makeLetterBShape(offsetX: number, scale: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = (v: number) => offsetX + v * scale;
  const y = (v: number) => v * scale;

  // Outer silhouette of bold rounded "B"
  s.moveTo(x(-0.5), y(-0.68));
  s.lineTo(x(0.08), y(-0.68));
  s.bezierCurveTo(x(0.56), y(-0.68), x(0.58), y(-0.08), x(0.24), y(0.02));
  s.bezierCurveTo(x(0.52), y(0.1), x(0.5), y(0.68), x(0.04), y(0.68));
  s.lineTo(x(-0.5), y(0.68));
  s.closePath();

  // Top bowl hole
  const topHole = new THREE.Path();
  topHole.moveTo(x(-0.22), y(0.15));
  topHole.lineTo(x(0.0), y(0.15));
  topHole.bezierCurveTo(x(0.22), y(0.15), x(0.22), y(0.46), x(0.0), y(0.46));
  topHole.lineTo(x(-0.22), y(0.46));
  topHole.closePath();
  s.holes.push(topHole);

  // Bottom bowl hole
  const botHole = new THREE.Path();
  botHole.moveTo(x(-0.22), y(-0.46));
  botHole.lineTo(x(0.04), y(-0.46));
  botHole.bezierCurveTo(x(0.26), y(-0.46), x(0.26), y(-0.11), x(0.04), y(-0.11));
  botHole.lineTo(x(-0.22), y(-0.11));
  botHole.closePath();
  s.holes.push(botHole);

  return s;
}

export function createBBEmbossedGroup(targetWidth: number, material: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  // Two B's span roughly [-0.52, +0.52] * scale*2 -> total width ~2.08 * scale
  const scale = targetWidth / 2.08;
  const shapes = [makeLetterBShape(-0.54 * scale, scale), makeLetterBShape(0.54 * scale, scale)];

  const geo = new THREE.ExtrudeGeometry(shapes, {
    depth: Math.max(0.014, targetWidth * 0.042),
    bevelEnabled: true,
    bevelThickness: Math.max(0.004, targetWidth * 0.014),
    bevelSize: Math.max(0.004, targetWidth * 0.012),
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.center();

  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  group.add(mesh);
  return group;
}
