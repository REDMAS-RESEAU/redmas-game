export function createFloorPattern(ctx, type = "tiles") {
  const tile = document.createElement("canvas");
  tile.width = 48;
  tile.height = 48;
  const tctx = tile.getContext("2d");

  if (type === "tiles") {
    tctx.fillStyle = "#eef3f8";
    tctx.fillRect(0, 0, 48, 48);
    tctx.strokeStyle = "rgba(15, 41, 74, 0.08)";
    tctx.lineWidth = 1;
    tctx.strokeRect(0.5, 0.5, 47, 47);
  } else {
    tctx.fillStyle = "#e8dfd3";
    tctx.fillRect(0, 0, 48, 48);
    tctx.fillStyle = "rgba(92, 64, 38, 0.09)";
    tctx.fillRect(0, 15, 48, 2);
    tctx.fillRect(0, 31, 48, 2);
  }

  return ctx.createPattern(tile, "repeat");
}

export function drawDetailedCharacter(ctx, p) {
  const {
    x,
    y,
    facing = 1,
    walkPhase = 0,
    idlePhase = 0,
    isMoving = false,
    hasDocs = false,
    primaryColor = "#0f294a",
    accentColor = "#ff6b1a"
  } = p;

  const bob = isMoving ? Math.abs(Math.sin(walkPhase)) * -4 : Math.sin(idlePhase) * 1.5;
  const stride = isMoving ? Math.sin(walkPhase) * 7 : 0;

  ctx.save();
  ctx.translate(x, y);

  // 1. Ombre portée au sol
  ctx.fillStyle = "rgba(15, 41, 74, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 18, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  // 2. Jambes
  ctx.strokeStyle = "#1e293b";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-5, 6);
  ctx.lineTo(-5 - stride * 0.6, 17);
  ctx.moveTo(5, 6);
  ctx.lineTo(5 + stride * 0.6, 17);
  ctx.stroke();

  // 3. Buste / veste
  ctx.fillStyle = primaryColor;
  ctx.strokeStyle = "#0b192c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-12, -12, 24, 21, 6);
  ctx.fill();
  ctx.stroke();

  // Bande / badge REDMAS
  ctx.fillStyle = accentColor;
  ctx.fillRect(-10, -3, 20, 4);

  // 4. Bras + sacoche si documents en main
  const armSwing = isMoving ? -stride * 0.5 : 0;
  ctx.strokeStyle = primaryColor;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-12 * facing, -8);
  ctx.lineTo(-15 * facing, 4 + armSwing);
  ctx.moveTo(12 * facing, -8);
  ctx.lineTo(14 * facing, 5 - armSwing);
  ctx.stroke();

  if (hasDocs) {
    ctx.fillStyle = "#fffbeb";
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 1.2;
    ctx.fillRect(10 * facing - 4, 2 - armSwing, 9, 11);
    ctx.strokeRect(10 * facing - 4, 2 - armSwing, 9, 11);
  }

  // 5. Tête + cheveux
  ctx.fillStyle = "#f1c29b";
  ctx.strokeStyle = "#0b192c";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, -21, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(0, -24, 9.5, Math.PI, Math.PI * 2);
  ctx.fill();

  // Yeux orientés selon la direction
  ctx.fillStyle = "#0f172a";
  ctx.beginPath();
  ctx.arc(3.5 * facing, -20.5, 1.4, 0, Math.PI * 2);
  ctx.arc(7.5 * facing, -20.5, 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
