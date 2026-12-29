import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class WorldSystem {
  constructor(scene) {
    this.scene = scene;
    this.timeOfDay = 0.28; // 0..1 (matin/jour/soir/nuit)
    this.colliders = [];
    this.mudZones = [
      { x: -12, z: -2.5, r: 3.4 },
      { x: 11, z: 4.5, r: 3.2 }
    ];

    this.hemiLight = new THREE.HemisphereLight(0xe8f6ff, 0x526044, 1.9);
    this.sunLight = new THREE.DirectionalLight(0xffedcf, 2.1);
    this.sunLight.position.set(-35, 65, 25);
    this.sunLight.castShadow = true;

    scene.add(this.hemiLight, this.sunLight);
    this._buildGroundAndRoads();
    this._buildDistrictMarkers();
  }

  _buildGroundAndRoads() {
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(500, 500),
      new THREE.MeshStandardMaterial({ color: 0x637b58, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const roadMat = new THREE.MeshStandardMaterial({ color: 0x343b42, roughness: 0.85 });
    const nsRoad = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 220), roadMat);
    nsRoad.position.set(0, 0.04, 0);
    nsRoad.receiveShadow = true;

    const ewRoad = new THREE.Mesh(new THREE.BoxGeometry(220, 0.08, 16), roadMat);
    ewRoad.position.set(0, 0.04, 0);
    ewRoad.receiveShadow = true;

    this.scene.add(nsRoad, ewRoad);
  }

  _buildDistrictMarkers() {
    const zones = [
      { name: 'Centre REDMAS', x: 0, z: 0, color: 0xf28c00 },
      { name: 'Zone Marché', x: 45, z: -30, color: 0x38bdf8 },
      { name: 'Zone Résidentielle', x: -45, z: 30, color: 0x4ef5a3 }
    ];
    this.districts = zones;
  }

  getDistrictAt(x, z) {
    if (Math.hypot(x - 45, z + 30) < 35) return 'Zone Marché';
    if (Math.hypot(x + 45, z - 30) < 35) return 'Zone Résidentielle';
    return 'Centre REDMAS';
  }

  isInMud(x, z) {
    return this.mudZones.some((m) => Math.hypot(x - m.x, z - m.z) < m.r);
  }

  update(dt) {
    this.timeOfDay = (this.timeOfDay + dt * 0.008) % 1;
    const angle = this.timeOfDay * Math.PI * 2;
    const elevation = Math.sin(angle);
    const isDay = elevation > -0.15;

    this.sunLight.position.set(Math.cos(angle) * 70, Math.max(8, elevation * 75), Math.sin(angle) * 70);
    this.sunLight.intensity = isDay ? 0.6 + Math.max(0, elevation) * 1.6 : 0.25;
    this.hemiLight.intensity = isDay ? 1.8 : 0.55;

    const skyHex = isDay ? 0x9fc8df : 0x101928;
    this.scene.background = new THREE.Color(skyHex);
    this.scene.fog = new THREE.Fog(skyHex, 75, 220);
  }
}
