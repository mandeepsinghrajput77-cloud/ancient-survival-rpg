(function() {
  function showGameMsg(msg) {
    const t = document.getElementById("inGameToast");
    if (!t) return;
    t.innerText = msg;
    t.style.display = "block";
    clearTimeout(window._toastTimer);
    window._toastTimer = setTimeout(() => { t.style.display = "none"; }, 2800);
  }

  const rawNames = { axe:"Axe.png", bow:"Bowarrow.png", spike:"Spike.png", tank:"Tank.png", cheetah:"Cheetah.png", megalania:"Megalonia.png", rhino:"Rhino.png", hut:"Hut.png", tent:"Tent.png", braket:"Braket.png", tree:"Tree.png", grass:"Grass.png" };
  const mArt = {};
  Object.keys(rawNames).forEach(k => {
    const img = new Image();
    img.onload = () => { try { mArt[k] = (typeof makeTransparent === "function") ? makeTransparent(img) : img; } catch(e) { mArt[k] = img; } };
    img.src = rawNames[k];
  });

  const mProps = [];
  for (let wx = 200; wx < 23800; wx += 260) {
    const z = (typeof zoneNameFor === "function") ? String(zoneNameFor(wx)).toLowerCase() : "plain";
    if (z.includes("ice") || (wx >= 18000 && wx < 20000)) {
      if (Math.random() < 0.25) mProps.push({ type:"tree", wx, filter:"hue-rotate(155deg) brightness(1.45) saturate(0.4)" });
      if (Math.random() < 0.35) mProps.push({ type:"grass", wx:wx+40, filter:"hue-rotate(155deg) brightness(1.4) saturate(0.4)" });
    } else if (z.includes("volcano") || wx >= 20000) {
      if (Math.random() < 0.35) mProps.push({ type:"tree", wx, filter:"grayscale(100%) brightness(0.28) sepia(100%) hue-rotate(-50deg) saturate(5)" });
      if (Math.random() < 0.3) mProps.push({ type:"grass", wx:wx+50, filter:"grayscale(100%) brightness(0.25) sepia(100%) hue-rotate(-50deg) saturate(4)" });
    } else if (z.includes("mountain") || (wx >= 16000 && wx < 18000)) {
      mProps.push({ type:"grass", wx, filter:"saturate(0.75) brightness(0.9)" });
    } else {
      if (Math.random() < 0.65) mProps.push({ type:"tree", wx, filter:"none" });
      mProps.push({ type:"grass", wx:wx+65, filter:"none" });
    }
  }
  let mStructures = [];
try {
  const s = JSON.parse(localStorage.getItem("ancientRPG_megaStructures"));
  if (Array.isArray(s)) mStructures = s;
} catch(e) {}
  window.tryBuildStructure = function(type) {
    const el = document.getElementById("popVal");
    const pop = (el && !isNaN(parseInt(el.innerText))) ? parseInt(el.innerText) : 5;
    if (mStructures.length >= Math.floor(pop / 40)) {
      showGameMsg("🏕️ Har 40 Tribe badhne par 1 Hut/Tent/Braket banega! (Abhi: " + pop + "/40)");
      return;
    }
    let bestIdx = -1, bestDist = 99999;
    mProps.forEach((p, idx) => { if (p.type === "tree" && Math.abs(p.wx - player.x) < bestDist) { bestDist = Math.abs(p.wx - player.x); bestIdx = idx; } });
    if (bestIdx === -1) { showGameMsg("🌲 Aas-paas koi Tree nahi bacha!"); return; }
    mProps.splice(bestIdx, 1);
    mStructures.push({ type, wx: player.x + (player.facingRight ? 60 : -60) });
try { localStorage.setItem("ancientRPG_megaStructures", JSON.stringify(mStructures)); } catch(e) {}
    showGameMsg("✅ " + type.toUpperCase() + " ban gaya! (1 Tree kam hua)");
  };

  const wSpecs = { tank:{label:"🛡️ War Tank",sec:20,dmg:140}, bow:{label:"🏹 Bow & Arrow",sec:30,dmg:65}, spike:{label:"🏏 Spike Club",sec:40,dmg:50}, axe:{label:"🪓 Stone Axe",sec:50,dmg:40} };
  let activeW = null, wSecLeft = 0, oldWpnText = "Wood Spear";
  window.deployedTank = null;

  window.triggerAdWeapon = function(wKey) {
    if (!wSpecs[wKey]) return;
    const panel = document.getElementById("craftPanel");
    if (panel) panel.style.display = "none";
    const modal = document.getElementById("megaAdModal"), countEl = document.getElementById("megaAdCount");
    modal.style.display = "flex";
    let sec = 3; countEl.innerText = sec;
    const t = setInterval(() => {
      sec--; countEl.innerText = sec;
      if (sec <= 0) {
        clearInterval(t);
        modal.style.display = "none";
        const wEl = document.getElementById("wpnName");
        if (wEl && !activeW) oldWpnText = wEl.innerText;
        activeW = wKey;
        wSecLeft = wSpecs[wKey].sec;
        window.deployedTank = null;
        if (wEl) wEl.innerText = wSpecs[wKey].label + " (" + wSecLeft + "s)";
        showGameMsg(wKey === "tank" ? "👆 Zameen par kahin bhi tap karo Tank rakhne ke liye!" : ("⚔️ " + wSpecs[wKey].label + " unlocked for " + wSecLeft + "s!"));
      }
    }, 1000);
  };

  setInterval(() => {
    const wEl = document.getElementById("wpnName");
    if (activeW && wSecLeft > 0) {
      wSecLeft--;
      if (wEl) wEl.innerText = wSpecs[activeW].label + " (" + wSecLeft + "s)";
      if (wSecLeft <= 0) {
        activeW = null; window.deployedTank = null;
        if (wEl) wEl.innerText = oldWpnText;
        showGameMsg("⏳ Time over! Purana weapon wapas aa gaya.");
      }
    }
  }, 1000);

  const gCanvas = document.getElementById("gameCanvas");
  if (gCanvas) {
    gCanvas.addEventListener("pointerdown", function(e) {
      if (activeW === "tank" && wSecLeft > 0) {
        const r = gCanvas.getBoundingClientRect();
        const clickX = (e.clientX - r.left) * (gCanvas.width / r.width);
        const camX = player.x - gCanvas.width * 0.35;
        window.deployedTank = { wx: camX + clickX, dir: player.facingRight ? 1 : -1 };
        showGameMsg("🛡️ War Tank zameen par tainat ho gaya!");
      }
    });
  }

  const mBeasts = [
    { type:"rhino", wx:10800, hp:2200, maxHp:2200, speed:1.7, dir:-1 },
    { type:"megalania", wx:7400, hp:1300, maxHp:1300, speed:2.0, dir:-1 }
  ];
  [6200, 14200, 9200].forEach(bx => {
    const cnt = Math.random() < 0.25 ? 1 : (3 + Math.floor(Math.random() * 2));
    for (let i = 0; i < cnt; i++) mBeasts.push({ type:"cheetah", wx:bx+i*45, hp:260, maxHp:260, speed:3.5, dir:-1 });
  });

  window.tryCatchFish = function() {
    const inWater = (typeof isWaterWorldX === "function") ? isWaterWorldX(player.x) : (player.x < 2200 || (player.x > 12050 && player.x < 15950));
    if (!inWater) { showGameMsg("🌊 Machli pakadne ke liye River ya Coast me jao!"); return; }
    if (Math.random() < 0.75) {
      if (typeof res !== "undefined") res.meat = (res.meat || 0) + 5;
      if (typeof updateHud === "function") updateHud();
      showGameMsg("🐟 Machli pakad kar kha li! (+5 Meat)");
    } else showGameMsg("🐟 Machli phisal gayi, phir try karo!");
  };
  let skyTick = 0, animTick = 0;
  const mClouds = [{x:80,y:45,s:0.25},{x:320,y:70,s:0.18},{x:580,y:38,s:0.3}];
  const mStars = Array.from({length:30}, () => ({x:Math.random()*900,y:Math.random()*140,r:Math.random()*1.5+0.8}));

  window.drawMegaFeatures = function() {
    if (!gCanvas || typeof player === "undefined") return;
    const ctx = gCanvas.getContext("2d"), W = gCanvas.width, H = gCanvas.height;
    const camX = player.x - W * 0.35, gy = player.y || 310;
    animTick++; skyTick = (skyTick + 0.35) % 2400;
    const fi = Math.floor(animTick / 8) % 8, col = fi % 4, row = Math.floor(fi / 4);

    ctx.save();
    if (skyTick < 900) {
      ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(120 + skyTick * 0.45, 55, 20, 0, Math.PI * 2); ctx.fill();
    } else if (skyTick < 1300) {
      ctx.fillStyle = "rgba(234,88,12,0.22)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#f97316"; ctx.beginPath(); ctx.arc(520 + (skyTick - 900) * 0.25, 55 + (skyTick - 900) * 0.28, 22, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(8,12,30,0.48)"; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ffffff"; mStars.forEach(st => { if (st.x < W) ctx.fillRect(st.x, st.y, st.r, st.r); });
      ctx.fillStyle = "#f8fafc"; ctx.beginPath(); ctx.arc(160 + (skyTick - 1300) * 0.35, 52, 17, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = skyTick >= 1300 ? "rgba(200,210,230,0.18)" : "rgba(255,255,255,0.65)";
    mClouds.forEach(c => {
      c.x += c.s; if (c.x > W + 50) c.x = -50;
      ctx.beginPath(); ctx.arc(c.x, c.y, 15, 0, Math.PI*2); ctx.arc(c.x+14, c.y-4, 18, 0, Math.PI*2); ctx.arc(c.x+30, c.y, 14, 0, Math.PI*2); ctx.fill();
    });
    ctx.restore();

    let hidden = false;
    mProps.forEach(p => {
      if (Math.abs(player.x - p.wx) < 42) hidden = true;
      const sx = p.wx - camX; if (sx < -120 || sx > W + 120) return;
      const im = mArt[p.type];
      if (im && im.width > 0) {
        ctx.save(); if (p.filter !== "none") ctx.filter = p.filter;
        const fw = im.width / 4, fh = im.height / 2, dw = p.type === "tree" ? 85 : 50, dh = p.type === "tree" ? 110 : 36;
        ctx.drawImage(im, col * fw, row * fh, fw, fh, sx - dw / 2, gy - dh + 18, dw, dh);
        ctx.restore();
      }
    });
    if (hidden) {
      if (typeof raiders !== "undefined" && Array.isArray(raiders)) raiders.forEach(r => { if (Math.abs(r.x - player.x) > 90) r.wait = 30; });
      ctx.fillStyle = "#34d399"; ctx.font = "bold 11px sans-serif"; ctx.fillText("🌿 HIDDEN", (player.x - camX) - 25, gy - 62);
    }

    mStructures.forEach(s => {
      const sx = s.wx - camX; if (sx < -150 || sx > W + 150) return;
      const im = mArt[s.type];
      if (im && im.width > 0) { const dw = s.type === "braket" ? 90 : 100, dh = s.type === "braket" ? 60 : 90; ctx.drawImage(im, sx - dw / 2, gy - dh + 20, dw, dh); }
    });

    if (activeW === "tank" && wSecLeft > 0) {
      if (!window.deployedTank) {
        ctx.fillStyle = "#fde047"; ctx.font = "bold 12px sans-serif";
        ctx.fillText("👆 Zameen par kahin bhi tap karo Tank rakhne ke liye!", (player.x - camX) - 110, gy - 75);
      } else if (mArt.tank && mArt.tank.width > 0) {
        const im = mArt.tank, fw = im.width / 4, fh = im.height / 2, tsx = window.deployedTank.wx - camX;
        ctx.save(); ctx.translate(tsx, gy); if (window.deployedTank.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(im, col * fw, row * fh, fw, fh, -65, -72, 130, 88); ctx.restore();
        if (animTick % 18 === 0) {
          mBeasts.forEach(b => { if (b.hp > 0 && Math.abs(b.wx - window.deployedTank.wx) < 350) b.hp -= (b.type === "rhino" ? 220 : 140); });
        }
      }
    } else if (activeW && mArt[activeW] && mArt[activeW].width > 0) {
      const im = mArt[activeW], fw = im.width / 4, fh = im.height / 2, dir = player.facingRight ? 1 : -1;
      ctx.save(); ctx.translate((player.x - camX) + dir * 24, gy - 34); if (dir < 0) ctx.scale(-1, 1);
      ctx.drawImage(im, col * fw, row * fh, fw, fh, -36, -31, 72, 62); ctx.restore();
    }

    mBeasts.forEach(b => {
      if (b.hp <= 0) return;
      const dist = player.x - b.wx;
      if (Math.abs(dist) < 550) {
        b.dir = dist > 0 ? 1 : -1;
        if (Math.abs(dist) > 48) b.wx += b.dir * b.speed;
        if (player.state === "fight" && Math.abs(dist) < 105 && animTick % 12 === 0) {
          let deal = activeW ? wSpecs[activeW].dmg : 15;
          if (b.type === "rhino") deal = (activeW === "tank" || activeW === "bow") ? deal * 1.6 : 4;
          b.hp -= deal;
          if (b.hp <= 0 && typeof res !== "undefined") { res.meat = (res.meat || 0) + (b.type === "rhino" ? 40 : 20); if (typeof updateHud === "function") updateHud(); showGameMsg("🍖 Beast defeated!"); }
        }
      }
      const sx = b.wx - camX; if (sx < -160 || sx > W + 160) return;
      const im = mArt[b.type];
      if (im && im.width > 0) {
        const fw = im.width / 4, fh = im.height / 2, dw = b.type === "rhino" ? 120 : (b.type === "megalania" ? 110 : 80), dh = b.type === "rhino" ? 85 : (b.type === "megalania" ? 65 : 58);
        ctx.save(); ctx.translate(sx, gy); if (b.dir < 0) ctx.scale(-1, 1);
        ctx.drawImage(im, col * fw, row * fh, fw, fh, -dw / 2, -dh + 18, dw, dh); ctx.restore();
        ctx.fillStyle = "#000"; ctx.fillRect(sx - 30, gy - dh, 60, 6);
        ctx.fillStyle = b.type === "rhino" ? "#ef4444" : "#f59e0b"; ctx.fillRect(sx - 30, gy - dh, 60 * Math.max(0, b.hp / b.maxHp), 6);
      }
    });
  };
})();

