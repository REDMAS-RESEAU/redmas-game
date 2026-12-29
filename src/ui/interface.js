export class InterfaceUI {
  constructor(onAction, onSave, onReset) {
    this.onAction = onAction;
    this.onSave = onSave;
    this.onReset = onReset;

    this.statusEl = document.querySelector('#status');
    this.msgEl = document.querySelector('#message');
    this.docCountEl = document.querySelector('#docCount');
    this.xpValEl = document.querySelector('#xpVal');
    this.interactBtn = document.querySelector('#interact');
    this.minimapCanvas = document.querySelector('#minimap');
    this.minimapCtx = this.minimapCanvas?.getContext('2d');

    this.interactBtn?.addEventListener('click', () => this.onAction());
    this._msgTimer = null;
  }

  showMessage(text) {
    if (!this.msgEl) return;
    this.msgEl.textContent = text;
    this.msgEl.style.display = 'block';
    clearTimeout(this._msgTimer);
    this._msgTimer = setTimeout(() => {
      this.msgEl.style.display = 'none';
    }, 3500);
  }

  setActionPrompt(label) {
    if (!this.interactBtn) return;
    if (label) {
      this.interactBtn.textContent = label;
      this.interactBtn.style.display = 'block';
    } else {
      this.interactBtn.style.display = 'none';
    }
  }

  syncHud(state, districtName, isDriving, fuel) {
    const done = Object.values(state.docs).filter(Boolean).length;
    if (this.docCountEl) this.docCountEl.textContent = String(done);
    if (this.xpValEl) this.xpValEl.textContent = String(state.xp);
    if (this.statusEl) {
      const modeTxt = isDriving ? `Véhicule (${Math.round(fuel)}% carburant)` : districtName;
      this.statusEl.textContent = `${state.matricule} · Niv.${state.level} · ${state.cash} FCFA · ${modeTxt}`;
    }
  }

  drawMinimap(playerPos, vehiclePos, npcs) {
    const ctx = this.minimapCtx;
    if (!ctx) return;
    const size = this.minimapCanvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#071522cc';
    ctx.fillRect(0, 0, size, size);

    const toMap = (v) => (v / 210) * (size * 0.45) + size / 2;

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(toMap(vehiclePos.x) - 3, toMap(vehiclePos.z) - 3, 6, 6);

    ctx.fillStyle = '#4ef5a3';
    for (const n of npcs) {
      ctx.beginPath();
      ctx.arc(toMap(n.x), toMap(n.z), 3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#f28c00';
    ctx.beginPath();
    ctx.arc(toMap(playerPos.x), toMap(playerPos.z), 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
