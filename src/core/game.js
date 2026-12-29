import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { loadSave, writeSave, resetSave } from '../data/save.js';
import { MissionManager } from '../missions/missions.js';
import { WorldSystem } from '../world/world.js';
import { BuildingsSystem } from '../world/buildings.js';
import { PlayerController } from '../player/player.js';
import { VehiclesSystem } from '../vehicles/vehicles.js';
import { NpcsSystem } from '../npcs/npcs.js';
import { InterfaceUI } from '../ui/interface.js';

class RedmasGame {
  constructor() {
    this.state = loadSave();
    this.state.distanceDriven = 0;
    this.state.npcTalks = 0;
    this.locationMode = this.state.player.locationMode || 'town';

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(65, innerWidth / innerHeight, 0.1, 500);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    const mount = document.querySelector('#game') || document.body;
    mount.appendChild(this.renderer.domElement);

    this.world = new WorldSystem(this.scene);
    this.buildings = new BuildingsSystem(this.scene);
    this.player = new PlayerController(this.scene, this.state.player);
    this.vehicles = new VehiclesSystem(this.scene, this.state.vehicle);
    this.npcs = new NpcsSystem(this.scene);

    this.ui = new InterfaceUI(
      () => this.handleAction(),
      () => this.saveNow(),
      () => {
        this.state = resetSave();
        this.ui.showMessage('Sauvegarde RDM2026003 réinitialisée.');
      }
    );

    this.missions = new MissionManager(this.state, (m) => {
      this.ui.showMessage(`Mission validée : ${m.title} (+${m.rewardXp} XP, +${m.rewardCash} FCFA)`);
      this.saveNow();
    });

    this.input = { keys: {}, joy: { x: 0, y: 0 }, running: false };
    this._bindInputs();

    this.clock = new THREE.Clock();
    this._autosaveTimer = 0;
    this._hideLoading();
    this.loop();
  }

  _hideLoading() {
    const loader = document.querySelector('#loading');
    if (loader) loader.style.display = 'none';
  }

  _bindInputs() {
    addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      this.input.keys[k] = true;
      if (k === 'e') this.handleAction();
    });
    addEventListener('keyup', (e) => {
      this.input.keys[e.key.toLowerCase()] = false;
    });
    addEventListener('resize', () => {
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(innerWidth, innerHeight);
    });
  }

  getContextAction() {
    if (this.vehicles.driven) return { type: 'vehicle', label: 'DESCENDRE VÉHICULE' };
    if (this.vehicles.canBoard(this.player.root.position)) return { type: 'vehicle', label: 'MONTER VÉHICULE' };
    const npc = this.npcs.getNearbyNpc(this.player.root.position);
    if (npc) return { type: 'npc', label: `PARLER · ${npc.name}`, npc };
    const portal = this.buildings.getNearbyPortal(this.player.root.position, this.locationMode);
    if (portal) return { type: 'portal', label: portal.label, portal };
    return null;
  }

  handleAction() {
    const act = this.getContextAction();
    if (!act) return;

    if (act.type === 'vehicle') {
      const res = this.vehicles.toggleDrive(this.player.root.position);
      this.ui.showMessage(res === 'entered' ? 'Véhicule démarré (RDM2026003).' : 'Tu es descendu du véhicule.');
      return;
    }
    if (act.type === 'npc') {
      this.state.npcTalks = this.npcs.talks + 1;
      const reply = this.npcs.interact(act.npc, this.state);
      this.ui.showMessage(reply);
      this.missions.evaluate();
      return;
    }
    if (act.type === 'portal') {
      this.locationMode = act.portal.targetMode;
      this.buildings.interiorGroup.visible = this.locationMode !== 'town';
      this.player.root.position.set(...act.portal.spawn);
      this.ui.showMessage(act.portal.label);
    }
  }

  saveNow() {
    this.state.player = {
      x: this.player.root.position.x,
      y: this.player.root.position.y,
      z: this.player.root.position.z,
      yaw: this.player.root.rotation.y,
      locationMode: this.locationMode
    };
    this.state.vehicle = {
      x: this.vehicles.playerVehicle.position.x,
      y: this.vehicles.playerVehicle.position.y,
      z: this.vehicles.playerVehicle.position.z,
      yaw: this.vehicles.playerVehicle.rotation.y,
      fuel: this.vehicles.fuel
    };
    writeSave(this.state);
  }

  loop() {
    requestAnimationFrame(() => this.loop());
    const dt = Math.min(this.clock.getDelta(), 0.04);

    this.world.update(dt);
    this.vehicles.update(dt, this.input, this.world);
    this.player.update(dt, this.input, this.world, this.vehicles.driven, this.vehicles.playerVehicle.position);

    this.state.distanceDriven = this.vehicles.distanceDriven;
    this.missions.evaluate();

    const focus = this.vehicles.driven ? this.vehicles.playerVehicle.position : this.player.root.position;
    const camOffset = new THREE.Vector3(0, 7, 13);
    this.camera.position.lerp(focus.clone().add(camOffset), 1 - Math.pow(0.001, dt));
    this.camera.lookAt(focus.x, 1.5, focus.z);

    const ctxAct = this.getContextAction();
    this.ui.setActionPrompt(ctxAct ? ctxAct.label : null);

    const district = this.world.getDistrictAt(focus.x, focus.z);
    this.ui.syncHud(this.state, district, this.vehicles.driven, this.vehicles.fuel);
    this.ui.drawMinimap(this.player.root.position, this.vehicles.playerVehicle.position, this.npcs.npcs);

    this._autosaveTimer += dt;
    if (this._autosaveTimer > 15) {
      this._autosaveTimer = 0;
      this.saveNow();
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new RedmasGame();
