import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class VehiclesSystem {
  constructor(scene, initialVehicle) {
    this.scene = scene;
    this.playerVehicle = this._createCar(0xf28c00, initialVehicle.x, initialVehicle.z, initialVehicle.yaw);
    this.fuel = initialVehicle.fuel ?? 100;
    this.speed = 0;
    this.driven = false;
    this.distanceDriven = 0;

    this.traffic = [
      { mesh: this._createCar(0x38bdf8, -5.5, -40, 0), laneX: -5.5, dir: 1, speed: 12 },
      { mesh: this._createCar(0xef4444, 5.5, 40, Math.PI), laneX: 5.5, dir: -1, speed: 10 }
    ];
  }

  _createCar(color, x, z, yaw) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.9, 4.2),
      new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.4 })
    );
    body.position.y = 0.75;
    body.castShadow = true;

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.65, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2 })
    );
    cabin.position.set(0, 1.45, -0.2);

    group.add(body, cabin);
    group.position.set(x, 0, z);
    group.rotation.y = yaw;
    this.scene.add(group);
    return group;
  }

  canBoard(playerPos) {
    return Math.hypot(playerPos.x - this.playerVehicle.position.x, playerPos.z - this.playerVehicle.position.z) < 4.2;
  }

  toggleDrive(playerPos) {
    if (!this.driven && this.canBoard(playerPos)) {
      this.driven = true;
      return 'entered';
    }
    if (this.driven) {
      this.driven = false;
      this.speed = 0;
      return 'exited';
    }
    return null;
  }

  update(dt, input, world) {
    for (const v of this.traffic) {
      v.mesh.position.z += v.dir * v.speed * dt;
      if (v.mesh.position.z > 95) v.mesh.position.z = -95;
      if (v.mesh.position.z < -95) v.mesh.position.z = 95;
    }

    if (!this.driven) return;

    const throttle = (input.keys.w || input.keys.arrowup ? 1 : 0) - (input.keys.s || input.keys.arrowdown ? 1 : 0) + (input.joy.y || 0);
    const steer = (input.keys.a || input.keys.arrowleft ? 1 : 0) - (input.keys.d || input.keys.arrowright ? 1 : 0) - (input.joy.x || 0);

    if (this.fuel > 0) {
      this.speed += throttle * 22 * dt;
    } else {
      this.speed *= 0.96;
    }
    this.speed *= 0.97;
    this.speed = THREE.MathUtils.clamp(this.speed, -10, 28);

    if (Math.abs(this.speed) > 0.2) {
      this.playerVehicle.rotation.y += steer * 2.1 * dt * Math.sign(this.speed);
      const step = this.speed * dt;
      this.playerVehicle.position.x += Math.sin(this.playerVehicle.rotation.y) * step;
      this.playerVehicle.position.z += Math.cos(this.playerVehicle.rotation.y) * step;
      this.distanceDriven += Math.abs(step);
      this.fuel = Math.max(0, this.fuel - Math.abs(step) * 0.08);
    }

    if (world.isInMud(this.playerVehicle.position.x, this.playerVehicle.position.z)) {
      this.speed *= 0.9;
    }
  }
}
