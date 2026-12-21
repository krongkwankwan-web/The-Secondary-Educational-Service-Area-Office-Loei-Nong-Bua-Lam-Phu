import * as THREE from 'three';

function finishColorTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

export interface SceneTextures {
  terracottaRoof: THREE.CanvasTexture;
  pavilionRoof: THREE.CanvasTexture;
  peachPanel: THREE.CanvasTexture;
  corrugatedMetal: THREE.CanvasTexture;
  whiteMetalRoof: THREE.CanvasTexture;
  mountainMural: THREE.CanvasTexture;
  thaiFlag: THREE.CanvasTexture;
  officeSign: THREE.CanvasTexture;
  emblemCrest: THREE.CanvasTexture;
  sportsCourt: THREE.CanvasTexture;
  disabledStall: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  windowDay: THREE.CanvasTexture;
  windowNight: THREE.CanvasTexture;
  sesaoLetters: THREE.CanvasTexture;
  dispose: () => void;
}

export function createSceneTextures(anisotropy: number): SceneTextures {
  const textures: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };

  // 1. Terracotta orange clay roof tiles
  const createRoofTex = (baseHex: string, lightHex: string, darkHex: string, rx: number, ry: number) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 512, 512);

    const cols = 16;
    const rows = 12;
    const cw = 512 / cols;
    const rh = 512 / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const x = col * cw;
        const y = r * rh;
        const jitter = ((r * 37 + col * 17) % 11) - 5;
        ctx.fillStyle = jitter > 1 ? lightHex : jitter < -1 ? darkHex : baseHex;
        ctx.fillRect(x + 1, y + 1, cw - 2, rh - 2);

        // Curved tile highlight rib
        const g = ctx.createLinearGradient(x, y, x + cw, y);
        g.addColorStop(0, 'rgba(60,18,0,0.22)');
        g.addColorStop(0.35, 'rgba(255,220,175,0.24)');
        g.addColorStop(0.7, 'rgba(255,190,130,0.08)');
        g.addColorStop(1, 'rgba(55,14,0,0.28)');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, cw, rh);

        // Horizontal overlap shadow
        ctx.fillStyle = 'rgba(70,22,4,0.28)';
        ctx.fillRect(x, y + rh - 4, cw, 4);
      }
    }
    return track(finishColorTexture(c, anisotropy, rx, ry));
  };

  const terracottaRoof = createRoofTex('#df6b2d', '#eb7e3d', '#c75621', 4, 2);
  const pavilionRoof = createRoofTex('#d45836', '#e26a45', '#b84326', 2, 1.5);

  // 2. Peach textured brick panel (vertical core strips + right wing facade)
  const peachCanvas = document.createElement('canvas');
  peachCanvas.width = 256;
  peachCanvas.height = 256;
  {
    const ctx = peachCanvas.getContext('2d')!;
    ctx.fillStyle = '#efb39b';
    ctx.fillRect(0, 0, 256, 256);
    const rows = 20;
    const rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = r % 2 === 0 ? 'rgba(255,240,230,0.18)' : 'rgba(180,98,74,0.11)';
      ctx.fillRect(0, r * rh, 256, rh - 1.5);
      ctx.fillStyle = 'rgba(170,95,72,0.18)';
      ctx.fillRect(0, (r + 1) * rh - 1.5, 256, 1.5);
      // Subtle vertical mortar joints
      const offset = r % 2 === 0 ? 0 : 16;
      for (let x = offset; x < 256; x += 32) {
        ctx.fillRect(x, r * rh, 1.2, rh);
      }
    }
  }
  const peachPanel = track(finishColorTexture(peachCanvas, anisotropy, 2, 2));

  // 3. Corrugated metal sheet (rear carport)
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 256;
  metalCanvas.height = 256;
  {
    const ctx = metalCanvas.getContext('2d')!;
    ctx.fillStyle = '#cfd8e0';
    ctx.fillRect(0, 0, 256, 256);
    const ribs = 16;
    const rw = 256 / ribs;
    for (let i = 0; i < ribs; i++) {
      const g = ctx.createLinearGradient(i * rw, 0, (i + 1) * rw, 0);
      g.addColorStop(0, '#9aa8b6');
      g.addColorStop(0.25, '#eef3f7');
      g.addColorStop(0.55, '#d5dde5');
      g.addColorStop(1, '#98a6b4');
      ctx.fillStyle = g;
      ctx.fillRect(i * rw, 0, rw, 256);
    }
  }
  const corrugatedMetal = track(finishColorTexture(metalCanvas, anisotropy, 8, 2));
  const whiteMetalRoof = track(finishColorTexture(metalCanvas, anisotropy, 4, 2));

  // 4. Right wing ground-floor blue mountain mural (matching Photo 1 & Map 2)
  const muralCanvas = document.createElement('canvas');
  muralCanvas.width = 1024;
  muralCanvas.height = 384;
  {
    const ctx = muralCanvas.getContext('2d')!;
    // Bright sky gradient
    const sky = ctx.createLinearGradient(0, 0, 0, 260);
    sky.addColorStop(0, '#1668d4');
    sky.addColorStop(0.42, '#4ba8f5');
    sky.addColorStop(0.78, '#a7e1ff');
    sky.addColorStop(1, '#e8f7ff');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 384);

    // Soft distant clouds
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    const drawCloud = (cx: number, cy: number, rx: number, ry: number) => {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCloud(210, 88, 95, 22);
    drawCloud(270, 78, 65, 24);
    drawCloud(520, 102, 120, 20);
    drawCloud(480, 88, 70, 24);
    drawCloud(810, 82, 85, 18);

    // Layer 1 distant misty blue mountains
    ctx.fillStyle = '#5da4e8';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 235);
    ctx.quadraticCurveTo(90, 165, 185, 210);
    ctx.quadraticCurveTo(285, 145, 395, 205);
    ctx.quadraticCurveTo(510, 160, 620, 220);
    ctx.quadraticCurveTo(735, 150, 860, 205);
    ctx.quadraticCurveTo(950, 170, 1024, 210);
    ctx.lineTo(1024, 384);
    ctx.closePath();
    ctx.fill();

    // Mist veil
    const mist = ctx.createLinearGradient(0, 200, 0, 310);
    mist.addColorStop(0, 'rgba(225,245,255,0.0)');
    mist.addColorStop(0.65, 'rgba(215,242,255,0.48)');
    mist.addColorStop(1, 'rgba(180,224,250,0.0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, 200, 1024, 110);

    // Layer 2 mid blue mountains
    ctx.fillStyle = '#2d76c8';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 270);
    ctx.quadraticCurveTo(130, 195, 250, 260);
    ctx.quadraticCurveTo(360, 215, 480, 285);
    ctx.quadraticCurveTo(605, 190, 725, 265);
    ctx.quadraticCurveTo(855, 215, 1024, 255);
    ctx.lineTo(1024, 384);
    ctx.closePath();
    ctx.fill();

    // Layer 3 foreground deep indigo-blue ridges
    ctx.fillStyle = '#154b8f';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 305);
    ctx.quadraticCurveTo(110, 240, 225, 310);
    ctx.quadraticCurveTo(340, 270, 445, 325);
    ctx.quadraticCurveTo(560, 280, 680, 315);
    ctx.quadraticCurveTo(830, 250, 1024, 290);
    ctx.lineTo(1024, 384);
    ctx.closePath();
    ctx.fill();

    // Dark teal-navy foreground silhouettes
    ctx.fillStyle = '#0e3263';
    ctx.beginPath();
    ctx.moveTo(0, 384);
    ctx.lineTo(0, 345);
    ctx.quadraticCurveTo(180, 310, 360, 355);
    ctx.quadraticCurveTo(620, 305, 850, 340);
    ctx.lineTo(1024, 325);
    ctx.lineTo(1024, 384);
    ctx.closePath();
    ctx.fill();

    // Iconic dark pine / tree silhouettes on the right side (matching Photo 1 & Map 2)
    const drawTreeSil = (tx: number, baseY: number, h: number, w: number) => {
      ctx.fillStyle = '#0b223d';
      ctx.fillRect(tx - w * 0.08, baseY - h, w * 0.16, h);
      ctx.beginPath();
      ctx.ellipse(tx, baseY - h * 0.92, w * 0.55, h * 0.18, -0.08, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(tx - w * 0.3, baseY - h * 0.72, w * 0.48, h * 0.16, 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(tx + w * 0.32, baseY - h * 0.68, w * 0.44, h * 0.15, -0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(tx + w * 0.1, baseY - h * 0.52, w * 0.42, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
    };
    drawTreeSil(760, 384, 240, 120);
    drawTreeSil(870, 384, 195, 100);
    drawTreeSil(955, 384, 260, 110);

    // Subtle light blue framing strip at top
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(0, 0, 1024, 6);
  }
  const mountainMural = track(finishColorTexture(muralCanvas, anisotropy));

  // 5. Thai National Flag (official 1:1:2:1:1 ratio)
  const flagCanvas = document.createElement('canvas');
  flagCanvas.width = 512;
  flagCanvas.height = 340;
  {
    const ctx = flagCanvas.getContext('2d')!;
    const unit = 340 / 6;
    ctx.fillStyle = '#a51931'; // Red
    ctx.fillRect(0, 0, 512, unit);
    ctx.fillRect(0, unit * 5, 512, unit);
    ctx.fillStyle = '#f4f5f8'; // White
    ctx.fillRect(0, unit, 512, unit);
    ctx.fillRect(0, unit * 4, 512, unit);
    ctx.fillStyle = '#2d2a4a'; // Deep navy
    ctx.fillRect(0, unit * 2, 512, unit * 2);
  }
  const thaiFlag = track(finishColorTexture(flagCanvas, anisotropy));

  // 6. Office signboard (dark slate beam with gold Thai lettering)
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 1024;
  signCanvas.height = 128;
  {
    const ctx = signCanvas.getContext('2d')!;
    ctx.fillStyle = '#24303f';
    ctx.fillRect(0, 0, 1024, 128);
    // Subtle gold top & bottom trim
    ctx.fillStyle = '#d4a644';
    ctx.fillRect(0, 0, 1024, 6);
    ctx.fillRect(0, 122, 1024, 6);
    ctx.font = 'bold 42px Kanit, Prompt, sans-serif';
    ctx.fillStyle = '#f2c95c';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 4;
    ctx.fillText('สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาเลย หนองบัวลำภู', 512, 66);
  }
  const officeSign = track(finishColorTexture(signCanvas, anisotropy));

  // 7. Entrance pillar circular emblem crest
  const emblemCanvas = document.createElement('canvas');
  emblemCanvas.width = 256;
  emblemCanvas.height = 256;
  {
    const ctx = emblemCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#1b3e7c';
    ctx.stroke();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#e0a938';
    ctx.beginPath();
    ctx.arc(128, 128, 98, 0, Math.PI * 2);
    ctx.stroke();
    // Stylized book / star emblem inside
    ctx.fillStyle = '#c83e2b';
    ctx.beginPath();
    ctx.arc(128, 128, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8d262';
    ctx.beginPath();
    ctx.moveTo(128, 82);
    ctx.lineTo(142, 116);
    ctx.lineTo(176, 116);
    ctx.lineTo(148, 136);
    ctx.lineTo(158, 170);
    ctx.lineTo(128, 148);
    ctx.lineTo(98, 170);
    ctx.lineTo(108, 136);
    ctx.lineTo(80, 116);
    ctx.lineTo(114, 116);
    ctx.closePath();
    ctx.fill();
  }
  const emblemCrest = track(finishColorTexture(emblemCanvas, anisotropy));

  // 8. Outdoor Sports Court (green inner court, blue outer apron, crisp white lines)
  const courtCanvas = document.createElement('canvas');
  courtCanvas.width = 1024;
  courtCanvas.height = 512;
  {
    const ctx = courtCanvas.getContext('2d')!;
    // Blue outer border
    ctx.fillStyle = '#2472d4';
    ctx.fillRect(0, 0, 1024, 512);
    // Subtle outer border sheen
    ctx.strokeStyle = '#5399ef';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, 1004, 492);
    // Green inner court
    ctx.fillStyle = '#2f9d57';
    ctx.fillRect(88, 68, 848, 376);
    // White boundary & court lines
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 10;
    ctx.strokeRect(88, 68, 848, 376);
    // Doubles side lines
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(88, 112);
    ctx.lineTo(936, 112);
    ctx.moveTo(88, 400);
    ctx.lineTo(936, 400);
    // Center net line
    ctx.moveTo(512, 68);
    ctx.lineTo(512, 444);
    // Short service lines
    ctx.moveTo(395, 68);
    ctx.lineTo(395, 444);
    ctx.moveTo(629, 68);
    ctx.lineTo(629, 444);
    // Center service lines
    ctx.moveTo(88, 256);
    ctx.lineTo(395, 256);
    ctx.moveTo(629, 256);
    ctx.lineTo(936, 256);
    ctx.stroke();
  }
  const sportsCourt = track(finishColorTexture(courtCanvas, anisotropy));

  // 9. Accessible / Handicapped Parking Stall
  const disabledCanvas = document.createElement('canvas');
  disabledCanvas.width = 256;
  disabledCanvas.height = 512;
  {
    const ctx = disabledCanvas.getContext('2d')!;
    ctx.fillStyle = '#1b6dc9';
    ctx.fillRect(0, 0, 256, 512);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    ctx.strokeRect(12, 12, 232, 488);

    // Wheelchair pictogram
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Head
    ctx.beginPath();
    ctx.arc(118, 152, 24, 0, Math.PI * 2);
    ctx.fill();

    // Spine + seat + leg
    ctx.beginPath();
    ctx.moveTo(118, 192);
    ctx.lineTo(118, 286);
    ctx.lineTo(176, 286);
    ctx.lineTo(198, 350);
    ctx.stroke();

    // Arm
    ctx.beginPath();
    ctx.moveTo(118, 224);
    ctx.lineTo(164, 224);
    ctx.stroke();

    // Wheel arc
    ctx.beginPath();
    ctx.arc(112, 314, 58, 0.35 * Math.PI, 1.48 * Math.PI, false);
    ctx.stroke();
  }
  const disabledStall = track(finishColorTexture(disabledCanvas, anisotropy));

  // 10. Vibrant diorama grass texture
  const grassCanvas = document.createElement('canvas');
  grassCanvas.width = 512;
  grassCanvas.height = 512;
  {
    const ctx = grassCanvas.getContext('2d')!;
    ctx.fillStyle = '#7ec84b';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 480; i++) {
      const x = (i * 97) % 512;
      const y = (i * 151) % 512;
      const r = 10 + (i % 18);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(155,222,82,0.22)' : i % 3 === 1 ? 'rgba(84,166,48,0.16)' : 'rgba(182,232,96,0.15)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Gentle mowing stripes
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fillRect(0, y, 512, 32);
    }
  }
  const grass = track(finishColorTexture(grassCanvas, anisotropy, 6, 6));

  // 11. Concrete plaza slab texture
  const concreteCanvas = document.createElement('canvas');
  concreteCanvas.width = 512;
  concreteCanvas.height = 512;
  {
    const ctx = concreteCanvas.getContext('2d')!;
    ctx.fillStyle = '#e4dfd7';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 1200; i++) {
      const x = (i * 73) % 512;
      const y = (i * 139) % 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,252,245,0.28)' : 'rgba(165,156,144,0.18)';
      ctx.fillRect(x, y, 4, 4);
    }
    ctx.strokeStyle = 'rgba(145,138,128,0.24)';
    ctx.lineWidth = 2;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }
  const concrete = track(finishColorTexture(concreteCanvas, anisotropy, 5, 3));

  // 12. Asphalt road texture
  const asphaltCanvas = document.createElement('canvas');
  asphaltCanvas.width = 256;
  asphaltCanvas.height = 256;
  {
    const ctx = asphaltCanvas.getContext('2d')!;
    ctx.fillStyle = '#737982';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1400; i++) {
      const x = (i * 53) % 256;
      const y = (i * 97) % 256;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const asphalt = track(finishColorTexture(asphaltCanvas, anisotropy, 12, 2));

  // 13. Multi-pane office window band (Day & Night glow)
  const buildWinTex = (night: boolean) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    // Outer frame
    ctx.fillStyle = '#e8ecf0';
    ctx.fillRect(0, 0, 512, 128);

    const panes = 4;
    const pad = 8;
    const pw = (512 - pad * (panes + 1)) / panes;
    for (let i = 0; i < panes; i++) {
      const x = pad + i * (pw + pad);
      if (night) {
        const g = ctx.createLinearGradient(x, 10, x, 118);
        g.addColorStop(0, i % 3 === 1 ? '#ffe399' : '#ffd26b');
        g.addColorStop(1, i % 3 === 1 ? '#f5b048' : '#e69738');
        ctx.fillStyle = g;
      } else {
        const g = ctx.createLinearGradient(x, 10, x, 118);
        g.addColorStop(0, '#36546a');
        g.addColorStop(0.55, '#4c708a');
        g.addColorStop(1, '#263d4f');
        ctx.fillStyle = g;
      }
      ctx.fillRect(x, 8, pw, 112);

      // Horizontal transom mullion
      ctx.fillStyle = '#eef2f5';
      ctx.fillRect(x, 42, pw, 6);

      if (!night) {
        // Subtle sky reflection diagonal
        ctx.fillStyle = 'rgba(205,235,255,0.22)';
        ctx.beginPath();
        ctx.moveTo(x + 8, 8);
        ctx.lineTo(x + 36, 8);
        ctx.lineTo(x + 14, 120);
        ctx.lineTo(x, 120);
        ctx.closePath();
        ctx.fill();
      }
    }
    return track(finishColorTexture(c, anisotropy));
  };
  const windowDay = buildWinTex(false);
  const windowNight = buildWinTex(true);

  // 14. "@SESAO LOEI-NONGBUALAMPHU" crisp white raised lawn sign texture
  const sesaoCanvas = document.createElement('canvas');
  sesaoCanvas.width = 1024;
  sesaoCanvas.height = 128;
  {
    const ctx = sesaoCanvas.getContext('2d')!;
    ctx.clearRect(0, 0, 1024, 128);
    ctx.font = 'bold 64px Kanit, Prompt, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Dark outline shadow for legibility
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(24, 72, 28, 0.45)';
    ctx.strokeText('@SESAO LOEI-NONGBUALAMPHU', 512, 66);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('@SESAO LOEI-NONGBUALAMPHU', 512, 66);
  }
  const sesaoLetters = track(finishColorTexture(sesaoCanvas, anisotropy));

  return {
    terracottaRoof,
    pavilionRoof,
    peachPanel,
    corrugatedMetal,
    whiteMetalRoof,
    mountainMural,
    thaiFlag,
    officeSign,
    emblemCrest,
    sportsCourt,
    disabledStall,
    grass,
    concrete,
    asphalt,
    windowDay,
    windowNight,
    sesaoLetters,
    dispose: () => textures.forEach((t) => t.dispose()),
  };
}
