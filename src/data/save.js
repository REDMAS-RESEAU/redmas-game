const STORAGE_KEY = 'redmas_game_RDM2026003_save';

export function createDefaultSave() {
  return {
    version: 'RDM2026003',
    matricule: 'RDM2026003',
    xp: 0,
    level: 1,
    cash: 1500,
    docs: {
      cni: false,
      registre: false,
      bail: false,
      equipement: false,
      garantie: false
    },
    dossierSubmitted: false,
    completedMissions: [],
    activeMissionId: 'collect_docs',
    player: { x: 0, y: 0, z: 5, yaw: 0, locationMode: 'town' },
    vehicle: { x: 8, y: 0, z: 12, yaw: 0, fuel: 100 },
    updatedAt: Date.now()
  };
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw);
    return { ...createDefaultSave(), ...parsed, version: 'RDM2026003', matricule: 'RDM2026003' };
  } catch {
    return createDefaultSave();
  }
}

export function writeSave(state) {
  const payload = {
    version: 'RDM2026003',
    matricule: 'RDM2026003',
    xp: state.xp,
    level: state.level,
    cash: state.cash,
    docs: state.docs,
    dossierSubmitted: state.dossierSubmitted,
    completedMissions: state.completedMissions,
    activeMissionId: state.activeMissionId,
    player: state.player,
    vehicle: state.vehicle,
    updatedAt: Date.now()
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
}

export function resetSave() {
  const fresh = createDefaultSave();
  writeSave(fresh);
  return fresh;
}
