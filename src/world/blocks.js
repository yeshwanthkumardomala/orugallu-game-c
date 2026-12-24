// Cuts a large building into squares, so that the part behind the camera is not drawn. The pieces share one set of points.
import * as THREE from 'three';
export function blocks(mesh, size) {
  const kept = mesh.geometry.userData['b' + size]; if (kept) return kept; mesh.updateWorldMatrix(true, false);
  const g = mesh.geometry, p = g.attributes.position, I = g.index.array, m = mesh.matrixWorld, cells = new Map(), v = new THREE.Vector3();
  for (let i = 0; i < I.length; i += 3) { v.fromBufferAttribute(p, I[i]).applyMatrix4(m); const k = Math.floor(v.x / size) + ',' + Math.floor(v.z / size); let c = cells.get(k); if (!c) cells.set(k, c = []); c.push(I[i], I[i + 1], I[i + 2]); }
  return mesh.geometry.userData['b' + size] = [...cells.values()].map(ix => { const o = new THREE.BufferGeometry(); for (const n in g.attributes) o.setAttribute(n, g.attributes[n]); o.setIndex(ix); const b = new THREE.Box3(); for (const i of ix) b.expandByPoint(v.fromBufferAttribute(p, i)); o.boundingBox = b; o.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); return o; });
}

