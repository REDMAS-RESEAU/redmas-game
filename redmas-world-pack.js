const STORAGE_KEY = 'redmas_game_world_pack_v1';

const MISSIONS = [
  {
    id: 'orientation',
    title: 'Orientation REDMAS',
    hint: 'Parle au Conseiller REDMAS dans la boutique ou au Commerçant sur la place.'
  },
  {
    id: 'dossier',
    title: 'Réunir les 5 pièces',
    hint: 'Va au Bureau des Pièces (bleu) pour collecter les 5 documents.'
  },
  {
    id: 'mobilite',
    title: 'Conduire & livrer',
    hint: 'Monte dans le véhicule REDMAS (orange/bleu), ramasse un objet et parle au Voisin.'
  },
  {
    id: 'validation',
    title: 'Validation & Matricule',
    hint: 'Dépose ton dossier complet au comptoir REDMAS pour obtenir RDM2026001.'
  }
];

const DISTRICTS = [
  { name: 'Quartier Marché · REDMAS', x: -29, z: 3, radius: 22 },
  { name: 'Quartier Administratif', x: 29, z: 3, radius: 22 },
  { name: 'Avenue Centrale & Voies', x: 0, z: 0, radius: 18 }
];

export function createRedmasWorldPack({
  THREE,
  scene,
  player,
  camera,
  sun = null,
  docsState = null,
  getXp = () => 0,
  setXp = () => {},
  getSubmitted = () => false,
  showMessage = () => {},
  updateDossierUI = () => {}
}) {
  const defaultState = {
    cash: 1500,
    level: 1,
    missionIndex: 0,
    inventory: [],
    talkedTo: [],
    timeOfDay: 0.22 // 0..1 (0.22 = matin clair, 0.72 = soirée)
  };

  let state = { ...defaultState };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (saved && typeof saved === 'object') {
      state = {
        ...defaultState,
        ...saved,
        inventory: Array.isArray(saved.inventory) ? saved.inventory : [],
        talkedTo: Array.isArray(saved.talkedTo) ? saved.talkedTo : []
      };
    }
  } catch (_) {}

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function syncLevelFromXp() {
    const xp = Number(getXp()) || 0;
    const nextLevel = Math.max(1, Math.floor(xp / 100) + 1);
    if (nextLevel > state.level) {
      state.level = nextLevel;
      state.cash += 500;
      saveState();
      showMessage(`⬆️ Niveau ${state.level} atteint ! Bonus : +500 FCFA virtuels.`);
    }
  }

  function reward(xpGain, cashGain, label = '') {
    if (xpGain) setXp((Number(getXp()) || 0) + xpGain);
    if (cashGain) state.cash += cashGain;
    syncLevelFromXp();
    saveState();
    updateDossierUI();
    if (label) {
      showMessage(`${label} (+${xpGain} XP · +${cashGain} FCFA)`);
    }
  }

  // --- HUD compact intégré ---
  const hudEl = document.createElement('div');
  hudEl.id = 'redmasWorldHud';
  hudEl.style.cssText = [
    'position:fixed;left:12px;bottom:172px;z-index:4;pointer-events:none;',
    'background:#071522de;color:#eef6ff;border:1px solid #38bdf888;border-left:4px solid #38bdf8;',
    'border-radius:8px;padding:7px 10px;font-size:10.5px;line-height:1.45;max-width:225px;'
  ].join('');
  document.body.appendChild(hudEl);

  function renderHud(districtName) {
    const m = MISSIONS[Math.min(state.missionIndex, MISSIONS.length - 1)];
    const invText = state.inventory.length ? state.inventory.join(', ') : 'Vide';
    const hour = Math.floor(state.timeOfDay * 24) % 24;
    hudEl.innerHTML = [
      `<div><b>${districtName}</b> · ${String(hour).padStart(2, '0')}h</div>`,
      `<div>💰 <b>${state.cash}</b> FCFA · ⭐ Niv. <b>${state.level}</b> · 🎒 ${invText}</div>`,
      `<div style="color:#ffd08a;margin-top:2px;">🎯 ${m.title}</div>`
    ].join('');
  }

  // --- Véhicule conduisible ---
  const carGroup = new THREE.Group();
  const carMat = new THREE.MeshStandardMaterial({ color: 0xf28c00, roughness: 0.45 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x102b50, roughness: 0.35 });
  const carBody = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 4.3), carMat);
  carBody.position.y = 0.85;
  carBody.castShadow = true;
  carGroup.add(carBody);
  const carCabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.85, 1.8), cabinMat);
  carCabin.position.set(0, 1.72, -0.2);
  carCabin.castShadow = true;
  carGroup.add(carCabin);
  carGroup.position.set(-16.5, 0, -14);
  scene.add(carGroup);

  const carState = {
    driving: false,
    speed: 0,
    heading: 0
  };

  // --- Habitants (PNJ extérieurs) ---
  const npcs = [
    {
      id: 'commercant',
      name: 'Commerçant du Marché',
      x: -16,
      z: 9,
      color: 0x1e6091,
      line: 'Ici, les équipements bien entretenus durent plus longtemps. Passe voir REDMAS !'
    },
    {
      id: 'voisin',
      name: 'Agent de Quartier',
      x: 16,
      z: -12,
      color: 0x2b9348,
      line: 'Ton dossier est presque prêt. N’oublie pas de vérifier tes 5 pièces au Bureau.'
    }
  ];

  npcs.forEach(n => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.32, 0.9, 5, 8),
      new THREE.MeshStandardMaterial({ color: n.color, roughness: 0.8 })
    );
    body.position.y = 1.15;
    body.castShadow = true;
    g.add(body);
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0x8b573c, roughness: 0.85 })
    );
    head.position.y = 1.98;
    head.castShadow = true;
    g.add(head);
    g.position.set(n.x, 0, n.z);
    scene.add(g);
    n.mesh = g;
  });

  // --- Objets ramassables ---
  const pickups = [
    { id: 'badge', label: 'Badge REDMAS', x: -19, z: -4, color: 0xffad32, taken: false },
    { id: 'recu', label: 'Reçu de dépôt', x: 18, z: 8, color: 0x38bdf8, taken: false },
    { id: 'cle', label: 'Clé USB Dossier', x: 6, z: -18, color: 0x4ef5a3, taken: false }
  ];

  pickups.forEach(p => {
    if (state.inventory.includes(p.label)) {
      p.taken = true;
      return;
    }
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({
        color: p.color,
        emissive: p.color,
        emissiveIntensity: 0.35
      })
    );
    mesh.position.set(p.x, 1.0, p.z);
    mesh.castShadow = true;
    scene.add(mesh);
    p.mesh = mesh;
  });

  // --- Circulation élargie (2 voies supplémentaires) ---
  const extraTraffic = [
    { laneX: -8.5, z: -70, dir: 1, speed: 15.5, color: 0xf59f00 },
    { laneX: 8.5, z: 75, dir: -1, speed: 14.0, color: 0x2f9e44 }
  ];

  extraTraffic.forEach(v => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 1.25, 3.8),
      new THREE.MeshStandardMaterial({ color: v.color, roughness: 0.6 })
    );
    m.position.set(v.laneX, 0.85, v.z);
    m.castShadow = true;
    scene.add(m);
    v.mesh = m;
  });

  let trafficCooldown = 0;

  function detectDistrict(pos, locationMode) {
    if (locationMode === 'shop') return 'Boutique REDMAS';
    if (locationMode === 'docs') return 'Bureau des Pièces';
    for (const d of DISTRICTS) {
      if (Math.hypot(pos.x - d.x, pos.z - d.z) <= d.radius) return d.name;
    }
    return 'Quartier Résidentiel';
  }

  function advanceMissionsIfReady() {
    const doneDocs = docsState ? Object.values(docsState).filter(Boolean).length : 0;
    if (state.missionIndex === 0 && state.talkedTo.length >= 1) {
      state.missionIndex = 1;
      reward(40, 600, 'Mission 1 terminée : Orientation REDMAS !');
    }
    if (state.missionIndex === 1 && doneDocs >= 5) {
      state.missionIndex = 2;
      reward(80, 1200, 'Mission 2 terminée : 5 pièces réunies !');
    }
    if (state.missionIndex === 2 && state.inventory.length >= 1 && state.talkedTo.includes('voisin')) {
      state.missionIndex = 3;
      reward(100, 1500, 'Mission 3 terminée : Livraison & mobilité !');
    }
    if (state.missionIndex === 3 && getSubmitted()) {
      reward(150, 2500, 'Mission 4 terminée : Matricule RDM2026001 validé !');
      state.missionIndex = 4;
    }
    saveState();
  }

  function updateLighting(dt) {
    state.timeOfDay = (state.timeOfDay + dt * 0.0045) % 1;
    const angle = state.timeOfDay * Math.PI * 2;
    const daylight = Math.max(0.28, Math.sin(angle) * 0.65 + 0.45);

    if (sun) {
      sun.intensity = 0.7 + daylight * 1.65;
      sun.position.set(Math.cos(angle) * 65, Math.max(12, Math.sin(angle) * 75), 25);
    }

    const dayCol = new THREE.Color(0x9fc8df);
    const duskCol = new THREE.Color(0x283854);
    const sky = duskCol.clone().lerp(dayCol, THREE.MathUtils.clamp((daylight - 0.28) / 0.8, 0, 1));
    scene.background = sky;
    if (scene.fog) scene.fog.color.copy(sky);
  }

  function update(dt, { locationMode = 'town', keys = {}, joy = { x: 0, y: 0 }, yaw = 0 } = {}) {
    updateLighting(dt);

    // Rotation douce des objets
    pickups.forEach(p => {
      if (!p.taken && p.mesh) {
        p.mesh.rotation.y += dt * 2.1;
        p.mesh.position.y = 1.0 + Math.sin(performance.now() * 0.004 + p.x) * 0.14;
      }
    });

    // Circulation supplémentaire
    if (trafficCooldown > 0) trafficCooldown -= dt;
    extraTraffic.forEach(v => {
      v.z += v.dir * v.speed * dt;
      if (v.z > 98) v.z = -98;
      if (v.z < -98) v.z = 98;
      v.mesh.position.z = v.z;

      if (locationMode === 'town' && trafficCooldown <= 0) {
        const target = carState.driving ? carGroup.position : player.position;
        if (Math.abs(target.x - v.laneX) < 1.55 && Math.abs(target.z - v.z) < 2.4) {
          trafficCooldown = 1.6;
          state.cash = Math.max(0, state.cash - 150);
          saveState();
          showMessage('⚠️ Trafic dense ! -150 FCFA virtuels');
        }
      }
    });

    // Conduite du véhicule
    if (carState.driving && locationMode === 'town') {
      const throttle = (keys.w || keys.arrowup ? 1 : 0) + (keys.s || keys.arrowdown ? -1 : 0) - joy.y;
      const steer = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x;

      if (Math.abs(throttle) > 0.08) {
        carState.speed = THREE.MathUtils.lerp(carState.speed, throttle * 16.5, dt * 3.2);
      } else {
        carState.speed *= Math.pow(0.18, dt);
      }

      if (Math.abs(carState.speed) > 0.35) {
        carState.heading -= steer * dt * 1.9 * Math.sign(carState.speed || 1);
      }

      carGroup.rotation.y = carState.heading;
      carGroup.position.x += Math.sin(carState.heading) * carState.speed * dt;
      carGroup.position.z += Math.cos(carState.heading) * carState.speed * dt;
      carGroup.position.x = THREE.MathUtils.clamp(carGroup.position.x, -95, 95);
      carGroup.position.z = THREE.MathUtils.clamp(carGroup.position.z, -95, 95);

      player.position.copy(carGroup.position);
      player.rotation.y = carState.heading;

      const camDesired = new THREE.Vector3(
        carGroup.position.x - Math.sin(carState.heading + yaw * 0.35) * 11,
        6.4,
        carGroup.position.z - Math.cos(carState.heading + yaw * 0.35) * 11
      );
      camera.position.lerp(camDesired, 1 - Math.pow(0.0015, dt));
      camera.lookAt(carGroup.position.x, 1.8, carGroup.position.z);
    }

    advanceMissionsIfReady();
    renderHud(detectDistrict(player.position, locationMode));
  }

  function getContextAction(pos, locationMode) {
    if (locationMode !== 'town') return null;

    if (carState.driving) {
      return { type: 'exitCar', label: 'DESCENDRE DU VÉHICULE' };
    }

    if (Math.hypot(pos.x - carGroup.position.x, pos.z - carGroup.position.z) < 4.2) {
      return { type: 'enterCar', label: 'CONDUIRE LE VÉHICULE REDMAS' };
    }

    for (const p of pickups) {
      if (!p.taken && Math.hypot(pos.x - p.x, pos.z - p.z) < 2.6) {
        return { type: 'pickup', label: `RAMASSER : ${p.label}`, pickup: p };
      }
    }

    for (const n of npcs) {
      if (Math.hypot(pos.x - n.x, pos.z - n.z) < 3.0) {
        return { type: 'talk', label: `PARLER À ${n.name.toUpperCase()}`, npc: n };
      }
    }

    return null;
  }

  function tryAction(pos, locationMode) {
    const act = getContextAction(pos, locationMode);
    if (!act) return false;

    if (act.type === 'enterCar') {
      carState.driving = true;
      carState.heading = carGroup.rotation.y;
      showMessage('🚗 Tu es au volant ! Utilise le joystick ou WASD pour conduire.');
      return true;
    }

    if (act.type === 'exitCar') {
      carState.driving = false;
      carState.speed = 0;
      player.position.set(carGroup.position.x + 2.5, 0, carGroup.position.z);
      showMessage('Tu es descendu du véhicule.');
      return true;
    }

    if (act.type === 'pickup' && act.pickup) {
      act.pickup.taken = true;
      if (act.pickup.mesh) scene.remove(act.pickup.mesh);
      if (!state.inventory.includes(act.pickup.label)) {
        state.inventory.push(act.pickup.label);
      }
      reward(35, 750, `Objet récupéré : ${act.pickup.label} !`);
      return true;
    }

    if (act.type === 'talk' && act.npc) {
      if (!state.talkedTo.includes(act.npc.id)) {
        state.talkedTo.push(act.npc.id);
        reward(25, 400, `${act.npc.name} : « ${act.npc.line} »`);
      } else {
        showMessage(`${act.npc.name} : « ${act.npc.line} »`);
      }
      return true;
    }

    return false;
  }

  return {
    update,
    getContextAction,
    tryAction,
    getState: () => ({ ...state, driving: carState.driving })
  };
}
