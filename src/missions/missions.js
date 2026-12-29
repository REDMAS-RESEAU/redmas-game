export const MISSIONS = [
  {
    id: 'collect_docs',
    title: 'Dossier REDMAS complet',
    rewardXp: 100,
    rewardCash: 2500,
    check: (state) => Object.values(state.docs).every(Boolean)
  },
  {
    id: 'first_drive',
    title: 'Patrouille en véhicule',
    rewardXp: 60,
    rewardCash: 1200,
    check: (state) => state.distanceDriven >= 120
  },
  {
    id: 'ambassador_talk',
    title: 'Briefing quartier REDMAS',
    rewardXp: 80,
    rewardCash: 1800,
    check: (state) => state.npcTalks >= 2
  }
];

export function computeLevel(xp) {
  return Math.max(1, Math.floor(xp / 100) + 1);
}

export class MissionManager {
  constructor(state, onReward) {
    this.state = state;
    this.onReward = onReward;
  }

  evaluate() {
    for (const m of MISSIONS) {
      if (this.state.completedMissions.includes(m.id)) continue;
      if (m.check(this.state)) {
        this.state.completedMissions.push(m.id);
        this.state.xp += m.rewardXp;
        this.state.cash += m.rewardCash;
        this.state.level = computeLevel(this.state.xp);
        this.onReward?.(m);
      }
    }
  }
}
