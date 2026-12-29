import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class NpcsSystem {
  constructor(scene) {
    this.scene = scene;
    this.talks = 0;
    this.npcs = [
      {
        id: 'advisor',
        name: 'Conseiller REDMAS',
        x: 6,
        z: -4,
        lines: [
          'Bienvenue sur REDMAS GAME 3D (RDM2026003).',
          'Récupère les 5 pièces du dossier puis valide ton équipement.'
        ],
        mesh: this._createNpcMesh(0x102b50, 6, -4)
      },
      {
        id: 'ambassador',
        name: 'Ambassadeur Ifangni',
        x: -10,
        z: 14,
        lines: [
          'Les zones de boue ralentissent la marche et la conduite.',
          'Surveille ton carburant lors des tournées de quartier.'
        ],
        mesh: this._createNpcMesh(0x0f766e, -10, 14)
      }
    ];
  }

  _createNpcMesh(color, x, z) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.3, 0.9, 6, 8),
      new THREE.MeshStandardMaterial({ color })
    );
    body.position.y = 1.1;
    g.add(body);
    g.position.set(x, 0, z);
    this.scene.add(g);
    return g;
  }

  getNearbyNpc(pos) {
    return this.npcs.find((n) => Math.hypot(pos.x - n.x, pos.z - n.z) < 3.0) || null;
  }

  interact(npc, state) {
    this.talks += 1;
    const done = Object.values(state.docs).filter(Boolean).length;
    if (done < 5) {
      const keys = Object.keys(state.docs);
      const nextKey = keys.find((k) => !state.docs[k]);
      if (nextKey) {
        state.docs[nextKey] = true;
        state.xp += 20;
        return `${npc.name} : Pièce "${nextKey}" validée (+20 XP).`;
      }
    }
    return `${npc.name} : ${npc.lines[this.talks % npc.lines.length]}`;
  }
}
