import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export class PlayerController {
  constructor(scene, initialState) {
    this.root = new THREE.Group();
    this.root.position.set(initialState.x, initialState.y, initialState.z);
    this.root.rotation.y = initialState.yaw || 0;
    scene.add(this.root);

    this.yaw = initialState.yaw || 0;
    this.walkPhase = 0;
    this.idlePhase = 0;

    this.torso = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.55, 6, 10),
      new THREE.MeshStandardMaterial({ color: 0xf28c00 })
    );
    this.torso.position.y = 1.35;
    this.torso.castShadow = true;

    this.head = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x6b442a })
    );
    this.head.position.y = 2.08;

    this.leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.65, 0.16),
      new THREE.MeshStandardMaterial({ color: 0x172c48 })
    );
    this.leftLeg.position.set(-0.16, 0.35, 0);

    this.rightLeg = this.leftLeg.clone();
    this.rightLeg.position.x = 0.16;

    this.root.add(this.torso, this.head, this.leftLeg, this.rightLeg);
  }

  update(dt, input, world, isDriving, vehiclePos) {
    if (isDriving) {
      this.root.visible = false;
      this.root.position.copy(vehiclePos);
      return;
    }
    this.root.visible = true;

    const forward = (input.keys.w || input.keys.arrowup ? 1 : 0) - (input.keys.s || input.keys.arrowdown ? 1 : 0) + (input.joy.y || 0);
    const strafe = (input.keys.d || input.keys.arrowright ? 1 : 0) - (input.keys.a || input.keys.arrowleft ? 1 : 0) + (input.joy.x || 0);
    const mag = Math.hypot(forward, strafe);

    let speed = input.running || input.keys.shift ? 8.2 : 4.5;
    if (world.isInMud(this.root.position.x, this.root.position.z)) speed *= 0.48;

    if (mag > 0.08) {
      const dir = new THREE.Vector3(
        Math.sin(this.yaw) * forward + Math.cos(this.yaw) * strafe,
        0,
        Math.cos(this.yaw) * forward - Math.sin(this.yaw) * strafe
      ).normalize();

      this.root.position.addScaledVector(dir, speed * dt);
      this.root.rotation.y = Math.atan2(dir.x, dir.z);
      this.walkPhase += dt * (speed > 6 ? 13 : 8.5);
      this.leftLeg.rotation.x = Math.sin(this.walkPhase) * 0.55;
      this.rightLeg.rotation.x = -Math.sin(this.walkPhase) * 0.55;
      this.torso.position.y = 1.35 + Math.abs(Math.sin(this.walkPhase)) * 0.04;
    } else {
      this.idlePhase += dt * 3;
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
      this.torso.position.y = 1.35 + Math.sin(this.idlePhase) * 0.025;
    }

    this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, -95, 95);
    this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, -95, 95);
  }
}
