import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class BuildingsSystem {
  constructor(scene) {
    this.scene = scene;
    this.portals = [
      { id: 'shop', label: 'Entrer Boutique REDMAS', x: 18, z: -8, targetMode: 'shop', spawn: [180, 0, 3] },
      { id: 'docs', label: 'Entrer Bureau des Pièces', x: -18, z: -8, targetMode: 'docs', spawn: [-180, 0, 6.2] }
    ];

    this.interiorGroup = new THREE.Group();
    this.interiorGroup.visible = false;
    scene.add(this.interiorGroup);

    this._buildExterior();
    this._buildInterior();
  }

  _buildExterior() {
    const specs = [
      { x: 18, z: -16, w: 12, h: 8, d: 10, color: 0xd7c1a0 },
      { x: -18, z: -16, w: 14, h: 9, d: 10, color: 0xc8d0d2 },
      { x: 34, z: 18, w: 12, h: 12, d: 12, color: 0xe0b78b }
    ];
    for (const s of specs) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(s.w, s.h, s.d),
        new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.85 })
      );
      mesh.position.set(s.x, s.h / 2, s.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
  }

  _buildInterior() {
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.2, 20),
      new THREE.MeshStandardMaterial({ color: 0xe7edf3 })
    );
    floor.position.set(180, -0.1, 0);
    this.interiorGroup.add(floor);
  }

  getNearbyPortal(pos, locationMode) {
    if (locationMode !== 'town') {
      return { id: 'exit', label: 'Sortir vers la ville', targetMode: 'town', spawn: [0, 0, 5] };
    }
    return this.portals.find((p) => Math.hypot(pos.x - p.x, pos.z - p.z) < 3.2) || null;
  }
}
