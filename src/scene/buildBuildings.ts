import * as THREE from 'three';
import type { SceneTextures } from './textures';

export interface BuildingAnimRefs {
  windowMaterials: THREE.MeshStandardMaterial[];
  warmBulbMaterials: THREE.MeshStandardMaterial[];
  buildingLights: THREE.PointLight[];
  interactiveTargets: { mesh: THREE.Object3D; locationId: string }[];
}

function makeHipRoofGeo(
  width: number,
  depth: number,
  height: number,
  ridgeInsetX: number,
  ridgeInsetZ: number
): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const rx = Math.max(0.1, hw - ridgeInsetX);
  const rz = Math.max(0.0, hd - ridgeInsetZ);

  // Create clean hip roof oriented along X (when rx > rz) or Z (when rz > rx)
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ) => {
    positions.push(...a, ...b, ...c);
    uvs.push(...ua, ...ub, ...uc);
  };

  if (rx >= rz) {
    // Ridge runs along X from (-rx, h, 0) to (+rx, h, 0)
    const rL: [number, number, number] = [-rx, height, 0];
    const rR: [number, number, number] = [rx, height, 0];
    const fl: [number, number, number] = [-hw, 0, hd];
    const fr: [number, number, number] = [hw, 0, hd];
    const br: [number, number, number] = [hw, 0, -hd];
    const bl: [number, number, number] = [-hw, 0, -hd];

    // Front slope (+Z)
    pushTri(fl, fr, rR, [0, 0], [1, 0], [0.85, 1]);
    pushTri(fl, rR, rL, [0, 0], [0.85, 1], [0.15, 1]);
    // Back slope (-Z)
    pushTri(br, bl, rL, [0, 0], [1, 0], [0.85, 1]);
    pushTri(br, rL, rR, [0, 0], [0.85, 1], [0.15, 1]);
    // Left hip (-X)
    pushTri(bl, fl, rL, [0, 0], [1, 0], [0.5, 1]);
    // Right hip (+X)
    pushTri(fr, br, rR, [0, 0], [1, 0], [0.5, 1]);
  } else {
    // Ridge runs along Z from (0, h, -rz) to (0, h, +rz)
    const rB: [number, number, number] = [0, height, -rz];
    const rF: [number, number, number] = [0, height, rz];
    const fl: [number, number, number] = [-hw, 0, hd];
    const fr: [number, number, number] = [hw, 0, hd];
    const br: [number, number, number] = [hw, 0, -hd];
    const bl: [number, number, number] = [-hw, 0, -hd];

    // Left slope (-X)
    pushTri(bl, fl, rF, [0, 0], [1, 0], [0.85, 1]);
    pushTri(bl, rF, rB, [0, 0], [0.85, 1], [0.15, 1]);
    // Right slope (+X)
    pushTri(fr, br, rB, [0, 0], [1, 0], [0.85, 1]);
    pushTri(fr, rB, rF, [0, 0], [0.85, 1], [0.15, 1]);
    // Front hip (+Z)
    pushTri(fl, fr, rF, [0, 0], [1, 0], [0.5, 1]);
    // Back hip (-Z)
    pushTri(br, bl, rB, [0, 0], [1, 0], [0.5, 1]);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

// Watertight, true L-shaped Thai hipped roof with world-scaled clay tile UVs (zero overlapping valleys or gaps!)
function makeLShapedHipRoofGeo(
  xW: number,
  xE: number,
  xRW: number,
  zN: number,
  zMS: number,
  zRS: number,
  height: number
): THREE.BufferGeometry {
  const zRidgeMain = (zN + zMS) / 2;
  const xRidgeRight = (xRW + xE) / 2;
  const rWestX = xW + (zMS - zN) * 0.48;
  const rSouthZ = zRS - (xE - xRW) * 0.46;

  const NW: [number, number, number] = [xW, 0, zN];
  const SW: [number, number, number] = [xW, 0, zMS];
  const V: [number, number, number] = [xRW, 0, zMS]; // Inner L valley corner
  const RSW: [number, number, number] = [xRW, 0, zRS];
  const RSE: [number, number, number] = [xE, 0, zRS];
  const NE: [number, number, number] = [xE, 0, zN];

  const RW: [number, number, number] = [rWestX, height, zRidgeMain];
  const RC: [number, number, number] = [xRidgeRight, height, zRidgeMain];
  const RS: [number, number, number] = [xRidgeRight, height, rSouthZ];

  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    axisU: 'x' | 'z'
  ) => {
    positions.push(...a, ...b, ...c);
    // Project clay tile UVs cleanly along ridge direction (u) & slope height (v)
    const uv = (p: [number, number, number]): [number, number] => [
      (axisU === 'x' ? p[0] : p[2]) * 0.08,
      p[1] / height,
    ];
    uvs.push(...uv(a), ...uv(b), ...uv(c));
  };

  // 1. West hip (left end of main wing)
  pushTri(NW, SW, RW, 'z');
  // 2. North back slope (continuous full back width)
  pushTri(NE, NW, RW, 'x');
  pushTri(NE, RW, RC, 'x');
  // 3. Main front slope (meets inner valley V -> RC cleanly!)
  pushTri(SW, V, RC, 'x');
  pushTri(SW, RC, RW, 'x');
  // 4. Right wing inner (-X) slope (shares V -> RC valley seamlessly!)
  pushTri(V, RSW, RS, 'z');
  pushTri(V, RS, RC, 'z');
  // 5. Right wing front (+Z) hip
  pushTri(RSW, RSE, RS, 'x');
  // 6. Right wing outer (+X) slope
  pushTri(RSE, NE, RC, 'z');
  pushTri(RSE, RC, RS, 'z');

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function makeGableRoofPrism(width: number, depth: number, height: number): THREE.BufferGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const positions: number[] = [];
  const uvs: number[] = [];

  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    ua: [number, number],
    ub: [number, number],
    uc: [number, number]
  ) => {
    positions.push(...a, ...b, ...c);
    uvs.push(...ua, ...ub, ...uc);
  };

  // Ridge runs along Z
  const rB: [number, number, number] = [0, height, -hd];
  const rF: [number, number, number] = [0, height, hd];
  const fl: [number, number, number] = [-hw, 0, hd];
  const fr: [number, number, number] = [hw, 0, hd];
  const br: [number, number, number] = [hw, 0, -hd];
  const bl: [number, number, number] = [-hw, 0, -hd];

  // Left slope
  pushTri(bl, fl, rF, [0, 0], [1, 0], [1, 1]);
  pushTri(bl, rF, rB, [0, 0], [1, 1], [0, 1]);
  // Right slope
  pushTri(fr, br, rB, [0, 0], [1, 0], [1, 1]);
  pushTri(fr, rB, rF, [0, 0], [1, 1], [0, 1]);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function buildAllBuildings(
  scene: THREE.Scene,
  textures: SceneTextures,
  isSoftwareGl: boolean
): BuildingAnimRefs {
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const warmBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const buildingLights: THREE.PointLight[] = [];
  const interactiveTargets: { mesh: THREE.Object3D; locationId: string }[] = [];

  // Shared materials with varied roughness/metalness for crisp miniature diorama feel
  const whiteWall = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    roughness: 0.78,
    metalness: 0.02,
  });
  const warmCreamWall = new THREE.MeshStandardMaterial({
    color: 0xf7eee3,
    roughness: 0.76,
    metalness: 0.02,
  });
  const peachMat = new THREE.MeshStandardMaterial({
    map: textures.peachPanel,
    roughness: 0.72,
    metalness: 0.02,
  });
  const maroonBand = new THREE.MeshStandardMaterial({
    color: 0x862932,
    roughness: 0.52,
    metalness: 0.05,
  });
  const orangePillar = new THREE.MeshStandardMaterial({
    color: 0xd96627,
    roughness: 0.58,
    metalness: 0.04,
  });
  const terracottaMat = new THREE.MeshStandardMaterial({
    map: textures.terracottaRoof,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const roofRidgeMat = new THREE.MeshStandardMaterial({
    color: 0xc2511e,
    roughness: 0.55,
    metalness: 0.05,
  });
  const soffitMat = new THREE.MeshStandardMaterial({
    color: 0xe6e1d7,
    roughness: 0.85,
    metalness: 0.0,
  });
  const darkSlateMat = new THREE.MeshStandardMaterial({
    color: 0x2f3b49,
    roughness: 0.42,
    metalness: 0.35,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x454e58,
    roughness: 0.38,
    metalness: 0.65,
  });
  const railSilverMat = new THREE.MeshStandardMaterial({
    color: 0xd6dde5,
    roughness: 0.25,
    metalness: 0.82,
  });
  const blackIronMat = new THREE.MeshStandardMaterial({
    color: 0x23262b,
    roughness: 0.45,
    metalness: 0.55,
  });
  const concretePlinthMat = new THREE.MeshStandardMaterial({
    color: 0xcfcfc9,
    roughness: 0.88,
    metalness: 0.0,
  });
  const windowMat = new THREE.MeshStandardMaterial({
    map: textures.windowDay,
    roughness: 0.18,
    metalness: 0.45,
    emissive: new THREE.Color(0xffca6b),
    emissiveMap: textures.windowNight,
    emissiveIntensity: 0.0,
  });
  windowMaterials.push(windowMat);

  const stairwellGlassMat = new THREE.MeshStandardMaterial({
    color: 0x628ea8,
    roughness: 0.15,
    metalness: 0.5,
    emissive: new THREE.Color(0xffd782),
    emissiveIntensity: 0.0,
  });
  windowMaterials.push(stairwellGlassMat);

  const castShadow = !isSoftwareGl;

  const box = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    parent: THREE.Object3D,
    shadow = true
  ) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = shadow && castShadow;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // =========================================================================
  // 1. MAIN L-SHAPED 3-STORY OFFICE BUILDING
  // =========================================================================
  const officeGroup = new THREE.Group();
  officeGroup.name = 'MainOfficeBuilding';
  scene.add(officeGroup);

  const plinthH = 0.35;
  const f1 = 3.5;
  const f2 = 3.35;
  const f3 = 3.35;
  const wallTopY = plinthH + f1 + f2 + f3; // 10.55

  // Main Horizontal Wing bounds: x [-22.4 .. +8.4], z [-13.4 .. -4.4]
  const mwX = -7.0;
  const mwZ = -8.9;
  const mwW = 30.8;
  const mwD = 9.0;

  // Right Forward Wing bounds: x [+8.0 .. +19.2], z [-13.4 .. +5.2]
  const rwX = 13.6;
  const rwZ = -4.1;
  const rwW = 11.2;
  const rwD = 18.6;

  // Foundation plinths
  box(mwW + 0.5, plinthH, mwD + 0.5, concretePlinthMat, mwX, plinthH / 2, mwZ, officeGroup);
  box(rwW + 0.5, plinthH, rwD + 0.5, concretePlinthMat, rwX, plinthH / 2, rwZ, officeGroup);

  // Main structural inner cores (recessed slightly on corridors; right wing front wall flush behind mural)
  const mainCore = box(mwW - 0.6, f1 + f2 + f3, mwD - 1.5, whiteWall, mwX, plinthH + (f1 + f2 + f3) / 2, mwZ - 0.55, officeGroup);
  const rightCore = box(rwW - 0.12, f1 + f2 + f3, rwD - 0.08, whiteWall, rwX, plinthH + (f1 + f2 + f3) / 2, rwZ, officeGroup);
  interactiveTargets.push({ mesh: mainCore, locationId: 'office' });
  interactiveTargets.push({ mesh: rightCore, locationId: 'office' });

  // Horizontal Floor Slabs & Maroon Fascia Bands on Main Wing (floors 2 & 3)
  const addBandAndColumnsMain = (floorBaseY: number, isGround: boolean) => {
    // Slab floor overhang
    box(mwW + 0.15, 0.28, mwD + 0.15, whiteWall, mwX, floorBaseY + 0.14, mwZ, officeGroup);
    if (!isGround) {
      // Deep maroon balcony fascia strip (exact match to Photo 1 & Map 2)
      box(mwW + 0.25, 0.88, 0.22, maroonBand, mwX, floorBaseY + 0.58, -4.38, officeGroup);
      // Back & left maroon trim
      box(mwW + 0.25, 0.55, 0.16, maroonBand, mwX, floorBaseY + 0.42, -13.42, officeGroup);
      box(0.18, 0.88, mwD + 0.2, maroonBand, -22.42, floorBaseY + 0.58, mwZ, officeGroup);
      // Inner balcony cream half-wall behind maroon trim
      box(mwW - 0.2, 1.0, 0.16, whiteWall, mwX, floorBaseY + 0.6, -4.55, officeGroup, false);
    }
  };

  addBandAndColumnsMain(plinthH, true);
  addBandAndColumnsMain(plinthH + f1, false);
  addBandAndColumnsMain(plinthH + f1 + f2, false);

  // Main wing top eave beam
  box(mwW + 0.3, 0.42, mwD + 0.3, whiteWall, mwX, wallTopY - 0.1, mwZ, officeGroup);

  // Vertical structural columns along front of Main Wing (creating 8 bays matching Photo 1)
  const mainColXs = [-22.1, -18.2, -14.3, -10.5, -6.7, -2.9, 0.9, 4.7, 8.1];
  for (let i = 0; i < mainColXs.length; i++) {
    const cx = mainColXs[i];
    box(0.46, f1 + f2 + f3, 0.46, whiteWall, cx, plinthH + (f1 + f2 + f3) / 2, -4.5, officeGroup);
    // Back columns for 360° polish
    box(0.42, f1 + f2 + f3, 0.42, whiteWall, cx, plinthH + (f1 + f2 + f3) / 2, -13.25, officeGroup);
  }

  // Iconic Peach Textured Vertical Core Bays on Main Wing (between cols 2-3 & near inner corner)
  box(2.3, f2 + f3 - 0.2, 0.32, peachMat, -12.4, plinthH + f1 + (f2 + f3) / 2, -4.42, officeGroup);
  // Thin vertical blue-framed window slits flanking the peach bay (seen in Photo 1!)
  box(0.55, f2 + f3 - 0.3, 0.38, whiteWall, -13.95, plinthH + f1 + (f2 + f3) / 2, -4.42, officeGroup);
  box(0.42, f2 - 0.9, 0.42, stairwellGlassMat, -13.95, plinthH + f1 + f2 * 0.52, -4.42, officeGroup, false);
  box(0.42, f3 - 0.9, 0.42, stairwellGlassMat, -13.95, plinthH + f1 + f2 + f3 * 0.52, -4.42, officeGroup, false);

  box(0.55, f2 + f3 - 0.3, 0.38, whiteWall, -10.85, plinthH + f1 + (f2 + f3) / 2, -4.42, officeGroup);
  box(0.42, f2 - 0.9, 0.42, stairwellGlassMat, -10.85, plinthH + f1 + f2 * 0.52, -4.42, officeGroup, false);
  box(0.42, f3 - 0.9, 0.42, stairwellGlassMat, -10.85, plinthH + f1 + f2 + f3 * 0.52, -4.42, officeGroup, false);

  // Secondary peach vertical accent near inner right junction
  box(2.6, f2 + f3 - 0.1, 0.3, peachMat, 6.4, plinthH + f1 + (f2 + f3) / 2, -4.42, officeGroup);

  // Window bands on Main Wing (front recessed corridor walls + rear facade)
  for (let i = 0; i < mainColXs.length - 1; i++) {
    const x1 = mainColXs[i];
    const x2 = mainColXs[i + 1];
    const bayCx = (x1 + x2) / 2;
    const bayW = x2 - x1 - 0.55;

    // Ground floor windows (dark glass)
    box(bayW, 2.0, 0.14, windowMat, bayCx, plinthH + 1.8, -5.0, officeGroup, false);
    // Floor 2 & 3 front windows
    box(bayW, 1.85, 0.14, windowMat, bayCx, plinthH + f1 + 1.95, -5.0, officeGroup, false);
    box(bayW, 1.85, 0.14, windowMat, bayCx, plinthH + f1 + f2 + 1.95, -5.0, officeGroup, false);

    // Rear facade windows (so rotating 360° behind the office looks super detailed!)
    box(bayW, 1.6, 0.14, windowMat, bayCx, plinthH + f1 + 1.95, -13.22, officeGroup, false);
    box(bayW, 1.6, 0.14, windowMat, bayCx, plinthH + f1 + f2 + 1.95, -13.22, officeGroup, false);
  }

  // Right Wing horizontal maroon bands & inner-facing (-X) corridor details
  const addBandRightWing = (floorBaseY: number, isGround: boolean) => {
    box(rwW + 0.16, 0.28, rwD + 0.16, whiteWall, rwX, floorBaseY + 0.14, rwZ, officeGroup);
    if (!isGround) {
      // Inner courtyard (-X) maroon fascia
      box(0.22, 0.88, rwD - 8.6, maroonBand, 7.98, floorBaseY + 0.58, 0.55, officeGroup);
      // Right outer (+X) maroon fascia strip
      box(0.22, 0.82, rwD + 0.18, maroonBand, 19.22, floorBaseY + 0.56, rwZ, officeGroup);
      // Back (-Z) maroon strip
      box(rwW + 0.16, 0.55, 0.18, maroonBand, rwX, floorBaseY + 0.42, -13.42, officeGroup);
      // Front face (+Z) of right wing maroon corner return strip (seen on Photo 1 & Map 2!)
      box(rwW + 0.22, 0.72, 0.18, maroonBand, rwX, floorBaseY + 0.5, 5.22, officeGroup);
    }
  };
  addBandRightWing(plinthH, true);
  addBandRightWing(plinthH + f1, false);
  addBandRightWing(plinthH + f1 + f2, false);
  box(rwW + 0.28, 0.42, rwD + 0.28, whiteWall, rwX, wallTopY - 0.1, rwZ, officeGroup);

  // Right Wing front face (+Z = 5.2) — ICONIC BLUE MOUNTAIN MURAL on Ground Floor + Peach Panel above!
  const muralMat = new THREE.MeshStandardMaterial({
    map: textures.mountainMural,
    roughness: 0.72,
    metalness: 0.02,
  });
  const muralMesh = new THREE.Mesh(new THREE.PlaneGeometry(rwW - 0.25, f1 - 0.1), muralMat);
  muralMesh.position.set(rwX, plinthH + f1 / 2 + 0.02, 5.26);
  muralMesh.receiveShadow = true;
  officeGroup.add(muralMesh);
  interactiveTargets.push({ mesh: muralMesh, locationId: 'garden' });

  // Upper floors 2–3 front face peach textured panel framed in white (matching Map 2 & Photo 1)
  box(rwW - 4.0, f2 + f3 - 0.4, 0.16, peachMat, rwX + 0.1, plinthH + f1 + (f2 + f3) / 2 + 0.1, 5.22, officeGroup);
  // Crisp white framing pilasters flanking peach panel
  box(1.9, f2 + f3 + 0.1, 0.26, whiteWall, rwX - 4.65, plinthH + f1 + (f2 + f3) / 2, 5.18, officeGroup);
  box(1.9, f2 + f3 + 0.1, 0.26, whiteWall, rwX + 4.75, plinthH + f1 + (f2 + f3) / 2, 5.18, officeGroup);

  // Right Wing outer east wall (+X = 19.2) window bands & columns
  const rwZs = [-11.5, -7.8, -4.1, -0.4, 3.2];
  for (let i = 0; i < rwZs.length - 1; i++) {
    const zc = (rwZs[i] + rwZs[i + 1]) / 2;
    box(0.14, 1.8, 2.9, windowMat, 19.24, plinthH + f1 + 1.95, zc, officeGroup, false);
    box(0.14, 1.8, 2.9, windowMat, 19.24, plinthH + f1 + f2 + 1.95, zc, officeGroup, false);
    box(0.14, 1.8, 2.9, windowMat, 19.24, plinthH + 1.8, zc, officeGroup, false);
  }
  // Right Wing inner courtyard wall (-X = 8.0) window bands
  const innerZs = [-3.0, 0.8, 4.4];
  for (let i = 0; i < innerZs.length - 1; i++) {
    const zc = (innerZs[i] + innerZs[i + 1]) / 2;
    box(0.14, 1.8, 3.0, windowMat, 7.94, plinthH + 1.8, zc, officeGroup, false);
    box(0.14, 1.8, 3.0, windowMat, 7.94, plinthH + f1 + 1.95, zc, officeGroup, false);
    box(0.14, 1.8, 3.0, windowMat, 7.94, plinthH + f1 + f2 + 1.95, zc, officeGroup, false);
  }
  // Inner wing columns
  for (const cz of [-4.2, -0.2, 3.8]) {
    box(0.45, f1 + f2 + f3, 0.45, whiteWall, 8.02, plinthH + (f1 + f2 + f3) / 2, cz, officeGroup);
  }

  // Inner L-corner glass stairwell tower (connects main wing & right wing beautifully)
  box(3.0, f1 + f2 + f3 - 0.1, 3.0, stairwellGlassMat, 7.6, plinthH + (f1 + f2 + f3) / 2, -4.4, officeGroup, false);
  // White grid mullions on corner glass tower
  for (const my of [plinthH + 1.8, plinthH + f1 + 0.15, plinthH + f1 + f2 + 0.15]) {
    box(3.15, 0.22, 3.15, whiteWall, 7.6, my, -4.4, officeGroup, false);
  }

  // --- SINGLE WATERTIGHT L-SHAPED TERRACOTTA HIPPED ROOF ---
  const roofEave = 1.25;
  const roofH = 4.25;

  const rxW = -22.4 - roofEave; // -23.65
  const rxE = 19.2 + roofEave;  // +20.45
  const rxRW = 8.0 - roofEave;  // +6.75 (inner L step)
  const rzN = -13.4 - roofEave; // -14.65
  const rzMS = -4.4 + roofEave; // -3.15
  const rzRS = 5.2 + roofEave;  // +6.45

  const lRoofGeo = makeLShapedHipRoofGeo(rxW, rxE, rxRW, rzN, rzMS, rzRS, roofH);
  const lRoof = new THREE.Mesh(lRoofGeo, terracottaMat);
  lRoof.position.y = wallTopY + 0.04;
  lRoof.castShadow = castShadow;
  lRoof.receiveShadow = true;
  officeGroup.add(lRoof);
  interactiveTargets.push({ mesh: lRoof, locationId: 'office' });

  // Matching exact L-shaped white/cream soffit slab under roof eaves (zero gaps or pokes!)
  const soffitShape = new THREE.Shape();
  // Note: shape (x, y) rotated -PI/2 around X maps y -> -z, so we pass -z!
  soffitShape.moveTo(rxW, -rzN);
  soffitShape.lineTo(rxE, -rzN);
  soffitShape.lineTo(rxE, -rzRS);
  soffitShape.lineTo(rxRW, -rzRS);
  soffitShape.lineTo(rxRW, -rzMS);
  soffitShape.lineTo(rxW, -rzMS);
  soffitShape.closePath();
  const soffitGeo = new THREE.ExtrudeGeometry(soffitShape, { depth: 0.24, bevelEnabled: false });
  soffitGeo.rotateX(-Math.PI / 2);
  const soffitMesh = new THREE.Mesh(soffitGeo, soffitMat);
  soffitMesh.position.y = wallTopY - 0.14;
  soffitMesh.receiveShadow = true;
  officeGroup.add(soffitMesh);

  // Exact ridge & hip caps matching true L-roof vertices (zero sticking-out poles!)
  const zRidgeMain = (rzN + rzMS) / 2;
  const xRidgeRight = (rxRW + rxE) / 2;
  const rWestX = rxW + (rzMS - rzN) * 0.48;
  const rSouthZ = rzRS - (rxE - rxRW) * 0.46;
  const rTopY = wallTopY + 0.04 + roofH;

  // Main horizontal ridge cap (rWestX .. xRidgeRight)
  const mainRidgeLen = xRidgeRight - rWestX + 0.22;
  box(mainRidgeLen, 0.26, 0.34, roofRidgeMat, (rWestX + xRidgeRight) / 2, rTopY + 0.06, zRidgeMain, officeGroup);
  // Right wing ridge cap (zRidgeMain .. rSouthZ)
  const rightRidgeLen = rSouthZ - zRidgeMain + 0.22;
  box(0.34, 0.26, rightRidgeLen, roofRidgeMat, xRidgeRight, rTopY + 0.06, (zRidgeMain + rSouthZ) / 2, officeGroup);

  // Subtle rounded terracotta hip ridge tiles along outer corners
  const addHipCap = (a: [number, number, number], b: [number, number, number]) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, len), roofRidgeMat);
    cap.position.copy(va).add(vb).multiplyScalar(0.5);
    cap.lookAt(vb);
    officeGroup.add(cap);
  };
  addHipCap([rxW, wallTopY + 0.05, rzN], [rWestX, rTopY + 0.04, zRidgeMain]);
  addHipCap([rxW, wallTopY + 0.05, rzMS], [rWestX, rTopY + 0.04, zRidgeMain]);
  addHipCap([rxE, wallTopY + 0.05, rzN], [xRidgeRight, rTopY + 0.04, zRidgeMain]);
  addHipCap([rxRW, wallTopY + 0.05, rzRS], [xRidgeRight, rTopY + 0.04, rSouthZ]);
  addHipCap([rxE, wallTopY + 0.05, rzRS], [xRidgeRight, rTopY + 0.04, rSouthZ]);

  // --- FRONT ENTRANCE PORTICO (Left-center of Main Wing) ---
  const entranceGroup = new THREE.Group();
  entranceGroup.name = 'MainEntrance';
  officeGroup.add(entranceGroup);

  const entX = -10.8;
  const entZ = -2.3;
  // Raised landing & 3 white concrete steps
  box(5.6, 0.42, 3.8, concretePlinthMat, entX, 0.21, entZ, entranceGroup);
  box(4.8, 0.28, 0.55, whiteWall, entX, 0.14, entZ + 2.05, entranceGroup);
  box(4.8, 0.14, 0.5, whiteWall, entX, 0.07, entZ + 2.55, entranceGroup);

  // Two orange brick square columns (iconic from Photo 1!)
  const pillarGeo = new THREE.BoxGeometry(0.76, 3.25, 0.76);
  const pLeft = new THREE.Mesh(pillarGeo, orangePillar);
  pLeft.position.set(entX - 1.9, 1.98, entZ + 1.25);
  pLeft.castShadow = castShadow;
  pLeft.receiveShadow = true;
  entranceGroup.add(pLeft);

  const pRight = new THREE.Mesh(pillarGeo, orangePillar);
  pRight.position.set(entX + 1.9, 1.98, entZ + 1.25);
  pRight.castShadow = castShadow;
  pRight.receiveShadow = true;
  entranceGroup.add(pRight);

  // White bases for orange pillars
  box(0.92, 0.22, 0.92, whiteWall, entX - 1.9, 0.48, entZ + 1.25, entranceGroup);
  box(0.92, 0.22, 0.92, whiteWall, entX + 1.9, 0.48, entZ + 1.25, entranceGroup);

  // Circular emblem plaques on front of the two orange pillars
  const crestMat = new THREE.MeshStandardMaterial({
    map: textures.emblemCrest,
    transparent: true,
    roughness: 0.35,
  });
  for (const px of [entX - 1.9, entX + 1.9]) {
    const crest = new THREE.Mesh(new THREE.CircleGeometry(0.32, 24), crestMat);
    crest.position.set(px, 2.55, entZ + 1.65);
    entranceGroup.add(crest);
  }

  // Portico beam + gable roof
  box(5.0, 0.48, 3.8, whiteWall, entX, 3.72, entZ + 0.05, entranceGroup);
  const porticoRoofGeo = makeGableRoofPrism(5.6, 4.35, 1.75);
  const porticoRoof = new THREE.Mesh(porticoRoofGeo, terracottaMat);
  porticoRoof.position.set(entX, 3.92, entZ + 0.15);
  porticoRoof.castShadow = castShadow;
  porticoRoof.receiveShadow = true;
  entranceGroup.add(porticoRoof);

  // Front white triangular gable pediment face
  const pedimentShape = new THREE.Shape();
  pedimentShape.moveTo(-2.55, 0);
  pedimentShape.lineTo(2.55, 0);
  pedimentShape.lineTo(0, 1.58);
  pedimentShape.closePath();
  const pedMat = warmCreamWall.clone();
  pedMat.side = THREE.DoubleSide;
  const pedMesh = new THREE.Mesh(new THREE.ShapeGeometry(pedimentShape), pedMat);
  pedMesh.position.set(entX, 3.92, entZ + 2.18);
  entranceGroup.add(pedMesh);
  // Portico ridge cap matching exact portico roof length
  box(0.24, 0.18, 4.4, roofRidgeMat, entX, 3.92 + 1.75 + 0.04, entZ + 0.15, entranceGroup);

  // Dark charcoal front awning beam stretching across the entrance zone
  box(15.2, 0.52, 2.4, darkSlateMat, -2.0, 3.48, -3.15, entranceGroup);
  // Thin awning support columns
  for (const ax of [-6.0, -2.2, 1.6, 5.2]) {
    box(0.24, 3.15, 0.24, darkSlateMat, ax, 1.85, -2.25, entranceGroup);
  }

  // Golden Thai Office Signboard mounted proudly along the dark awning front!
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.officeSign,
    roughness: 0.32,
    metalness: 0.25,
    emissive: new THREE.Color(0xf6c95e),
    emissiveIntensity: 0.0,
  });
  const signMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.4, 1.15), signMat);
  signMesh.position.set(-1.6, 3.55, -1.91);
  entranceGroup.add(signMesh);
  warmBulbMaterials.push(signMat);

  // Portico warm ceiling spotlight glow
  const entBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff5d6,
    emissive: new THREE.Color(0xffcf70),
    emissiveIntensity: 0.15,
    roughness: 0.2,
  });
  const entBulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), entBulbMat);
  entBulb.position.set(entX, 3.44, entZ + 0.3);
  entranceGroup.add(entBulb);
  warmBulbMaterials.push(entBulbMat);

  const entLight = new THREE.PointLight(0xffcf80, 0, 14, 1.6);
  entLight.position.set(entX, 3.2, entZ + 1.0);
  entranceGroup.add(entLight);
  buildingLights.push(entLight);

  // Secondary smaller orange gable canopy (near inner right corner, visible in Photo 1)
  const subRoofGeo = makeGableRoofPrism(3.8, 2.8, 1.25);
  const subRoof = new THREE.Mesh(subRoofGeo, terracottaMat);
  subRoof.position.set(3.2, 3.75, -3.15);
  subRoof.castShadow = castShadow;
  entranceGroup.add(subRoof);

  // Accessibility Ramp with stainless steel handrails (right-center of entrance plaza)
  const rampGroup = new THREE.Group();
  officeGroup.add(rampGroup);
  const rampSlopeGeo = new THREE.BoxGeometry(6.8, 0.22, 1.55);
  const rampSlope = new THREE.Mesh(rampSlopeGeo, concretePlinthMat);
  rampSlope.position.set(1.6, 0.22, -1.4);
  rampSlope.rotation.z = -0.055;
  rampSlope.receiveShadow = true;
  rampGroup.add(rampSlope);

  // Handrails along front & back edges of ramp
  for (const rz of [-0.72, -2.08]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 6.8, 8), railSilverMat);
    rail.rotation.z = Math.PI / 2 - 0.055;
    rail.position.set(1.6, 1.05, rz);
    rampGroup.add(rail);
    for (let px = -1.6; px <= 4.8; px += 1.6) {
      const postY = 0.22 - (px - 1.6) * 0.055;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), railSilverMat);
      post.position.set(px, postY + 0.42, rz);
      rampGroup.add(post);
    }
  }

  // Clickable proxy for Entrance
  const entProxy = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 5.2, 4.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  entProxy.position.set(entX, 2.5, entZ);
  officeGroup.add(entProxy);
  interactiveTargets.push({ mesh: entProxy, locationId: 'entrance' });

  // =========================================================================
  // 2. REAR CARPORT / GARAGE (โรงจอดรถ) — ACROSS THE REAR ROAD FROM OFFICE
  // =========================================================================
  const carportGroup = new THREE.Group();
  carportGroup.name = 'RearCarport';
  scene.add(carportGroup);

  const cpX = -5.6;
  const cpZ = -22.2;
  const cpW = 36.2;
  const cpD = 5.4;

  // Paved concrete floor pad under carport meeting the north edge of the rear road
  box(cpW + 0.6, 0.14, cpD + 0.6, concretePlinthMat, cpX, 0.07, cpZ, carportGroup);

  // Sloped corrugated gray-white metal sheet roof (HIGH on front +Z facing road, sloping DOWN to back -Z!)
  const cpRoofD = cpD + 0.8;
  const cpSlope = -0.095; // Negative rotation.x lifts +Z edge up & lowers -Z edge!
  const cpCenterY = 3.55;
  const roofAtZ = (zOffset: number) => cpCenterY - Math.sin(cpSlope) * zOffset;

  const carportRoofMat = new THREE.MeshStandardMaterial({
    map: textures.corrugatedMetal,
    roughness: 0.42,
    metalness: 0.48,
  });
  const cpRoof = new THREE.Mesh(new THREE.BoxGeometry(cpW, 0.16, cpRoofD), carportRoofMat);
  cpRoof.position.set(cpX, cpCenterY, cpZ);
  cpRoof.rotation.x = cpSlope;
  cpRoof.castShadow = castShadow;
  cpRoof.receiveShadow = true;
  carportGroup.add(cpRoof);
  interactiveTargets.push({ mesh: cpRoof, locationId: 'carport' });

  // Exact aligned fascia trim flush with roof front & rear edges (zero gaps/floating beams!)
  const halfRoofD = cpRoofD / 2;
  box(cpW + 0.1, 0.22, 0.16, steelMat, cpX, roofAtZ(-halfRoofD) - 0.04, cpZ - halfRoofD, carportGroup);
  box(cpW + 0.1, 0.22, 0.16, steelMat, cpX, roofAtZ(halfRoofD) - 0.04, cpZ + halfRoofD, carportGroup);

  // Longitudinal steel purlin beam under front & rear column lines
  const rearColZOff = -(cpD / 2 - 0.3);
  const frontColZOff = cpD / 2 - 0.3;
  const rearTopY = roofAtZ(rearColZOff) - 0.12;
  const frontTopY = roofAtZ(frontColZOff) - 0.12;
  box(cpW - 0.6, 0.16, 0.16, steelMat, cpX, rearTopY - 0.06, cpZ + rearColZOff, carportGroup);
  box(cpW - 0.6, 0.16, 0.16, steelMat, cpX, frontTopY - 0.06, cpZ + frontColZOff, carportGroup);

  // Steel support columns seated flush on concrete base pads & terminating cleanly under roof beam!
  const cpColXs = [-23.0, -17.2, -11.4, -5.6, 0.2, 6.0, 11.8];
  for (const cx of cpColXs) {
    // Rear shorter column
    const rColH = rearTopY - 0.14;
    box(0.22, rColH, 0.22, steelMat, cx, 0.14 + rColH / 2, cpZ + rearColZOff, carportGroup);
    box(0.46, 0.16, 0.46, concretePlinthMat, cx, 0.14, cpZ + rearColZOff, carportGroup);
    // Front taller column (facing rear road)
    const fColH = frontTopY - 0.14;
    box(0.22, fColH, 0.22, steelMat, cx, 0.14 + fColH / 2, cpZ + frontColZOff, carportGroup);
    box(0.46, 0.16, 0.46, concretePlinthMat, cx, 0.14, cpZ + frontColZOff, carportGroup);
    // Angled cross rafter beam sitting flush underneath roof sheet
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, cpD - 0.3), steelMat);
    beam.position.set(cx, cpCenterY - 0.15, cpZ);
    beam.rotation.x = cpSlope;
    carportGroup.add(beam);
  }

  // =========================================================================
  // 3. REAR ONE-STORY WHITE GABLE BUILDING (อาคารด้านหลัง)
  // =========================================================================
  const rearGroup = new THREE.Group();
  rearGroup.name = 'RearBuilding';
  rearGroup.position.set(-11.4, 1.35, -31.8);
  scene.add(rearGroup);

  const rbW = 10.6;
  const rbD = 7.2;
  const rbH = 4.2;

  // Grounded gentle terrace mound beneath raised rear building so it sits flush on terrain
  const rearTerrace = new THREE.Mesh(
    new THREE.BoxGeometry(16.0, 1.45, 11.2),
    new THREE.MeshStandardMaterial({ color: 0x72be46, roughness: 0.92 })
  );
  rearTerrace.position.set(0, -0.7, 0);
  rearTerrace.receiveShadow = true;
  rearGroup.add(rearTerrace);

  // Concrete base
  box(rbW + 0.8, 0.32, rbD + 0.8, concretePlinthMat, 0, 0.16, 0, rearGroup);
  // Front entry step
  box(rbW - 1.2, 0.18, 1.2, whiteWall, 0, 0.09, rbD / 2 + 0.8, rearGroup);

  // Main white walls
  const rbBody = box(rbW, rbH, rbD, whiteWall, 0, 0.32 + rbH / 2, 0, rearGroup);
  interactiveTargets.push({ mesh: rbBody, locationId: 'rearBuilding' });

  // 3 tall dark-glass sliding door/window bays on front (+Z) face (matching Map 2!)
  const darkFrameMat = new THREE.MeshStandardMaterial({
    color: 0x26323d,
    roughness: 0.45,
    metalness: 0.4,
  });
  for (const bx of [-3.1, 0, 3.1]) {
    box(2.55, 3.05, 0.18, darkFrameMat, bx, 1.88, rbD / 2 + 0.04, rearGroup, false);
    box(2.25, 2.75, 0.22, windowMat, bx, 1.88, rbD / 2 + 0.05, rearGroup, false);
    // Center mullion divider
    box(0.1, 2.85, 0.24, darkFrameMat, bx, 1.88, rbD / 2 + 0.06, rearGroup, false);
  }

  // White corrugated gable roof (ridge along Z facing camera!)
  const rbRoofMat = new THREE.MeshStandardMaterial({
    map: textures.whiteMetalRoof,
    color: 0xf4f7fa,
    roughness: 0.48,
    metalness: 0.25,
    side: THREE.DoubleSide,
  });
  const rbRoofGeo = makeGableRoofPrism(rbW + 1.5, rbD + 1.4, 2.15);
  const rbRoof = new THREE.Mesh(rbRoofGeo, rbRoofMat);
  rbRoof.position.set(0, 0.32 + rbH - 0.05, 0);
  rbRoof.castShadow = castShadow;
  rbRoof.receiveShadow = true;
  rearGroup.add(rbRoof);

  // White triangular front & back gable walls (DoubleSide so never invisible from any orbit angle)
  const gableMat = whiteWall.clone();
  gableMat.side = THREE.DoubleSide;
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-rbW / 2, 0);
  gableShape.lineTo(rbW / 2, 0);
  gableShape.lineTo(0, 2.02);
  gableShape.closePath();
  const frontGable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), gableMat);
  frontGable.position.set(0, 0.32 + rbH, rbD / 2);
  rearGroup.add(frontGable);
  const backGable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), gableMat);
  backGable.rotation.y = Math.PI;
  backGable.position.set(0, 0.32 + rbH, -rbD / 2);
  rearGroup.add(backGable);
  // Clean white metal ridge cap along rear building roof
  box(0.28, 0.18, rbD + 1.45, whiteWall, 0, 0.32 + rbH - 0.05 + 2.15 + 0.04, 0, rearGroup);

  // Small side windows for 360° polish
  for (const sx of [-rbW / 2 - 0.04, rbW / 2 + 0.04]) {
    box(0.14, 1.4, 1.8, windowMat, sx, 2.5, -1.2, rearGroup, false);
    box(0.14, 1.4, 1.8, windowMat, sx, 2.5, 1.6, rearGroup, false);
  }

  // =========================================================================
  // 4. RELAXATION PAVILION (ศาลาพักผ่อน) — CONNECTED TO RIGHT END OF SKYWALK
  // =========================================================================
  const pavGroup = new THREE.Group();
  pavGroup.name = 'RelaxationPavilion';
  pavGroup.position.set(20.6, 0, 16.4);
  scene.add(pavGroup);

  const pavW = 7.4;
  const pavD = 6.2;
  const deckY = 2.15; // Exact match to Skywalk deck height!

  // Raised concrete foundation pedestal / piers
  box(pavW, deckY, pavD, warmCreamWall, 0, deckY / 2, 0, pavGroup);
  // Subtle recessed cream apron panel under deck
  box(pavW + 0.4, 0.34, pavD + 0.4, concretePlinthMat, 0, deckY - 0.14, 0, pavGroup);
  // Peach horizontal accent stripe on foundation base
  box(pavW + 0.1, 0.45, pavD + 0.1, peachMat, 0, 0.85, 0, pavGroup);

  // 4 sturdy cream-and-peach corner columns
  const colOffX = pavW / 2 - 0.45;
  const colOffZ = pavD / 2 - 0.45;
  const colH = 3.15;
  for (const cx of [-colOffX, colOffX]) {
    for (const cz of [-colOffZ, colOffZ]) {
      box(0.46, colH, 0.46, warmCreamWall, cx, deckY + colH / 2, cz, pavGroup);
      // Peach inner accent panel on column
      box(0.5, 1.8, 0.24, peachMat, cx, deckY + colH / 2, cz, pavGroup);
    }
  }

  // Back & right low dado walls + BLACK WROUGHT-IRON RAILING (matching Map 2!)
  const addPavilionRailing = (w: number, d: number, x: number, z: number, alongX: boolean) => {
    // Bottom & top iron rails
    box(w, 0.08, d, blackIronMat, x, deckY + 0.98, z, pavGroup, false);
    box(w, 0.08, d, blackIronMat, x, deckY + 0.45, z, pavGroup, false);
    box(w, 0.08, d, blackIronMat, x, deckY + 0.72, z, pavGroup, false);
    const count = alongX ? Math.floor(w / 0.55) : Math.floor(d / 0.55);
    for (let i = 1; i < count; i++) {
      const t = i / count - 0.5;
      box(
        0.055,
        0.95,
        0.055,
        blackIronMat,
        alongX ? x + t * w : x,
        deckY + 0.5,
        alongX ? z : z + t * d,
        pavGroup,
        false
      );
    }
  };
  // Back railing (-Z)
  addPavilionRailing(pavW - 0.9, 0.08, 0, -colOffZ, true);
  // Right railing (+X)
  addPavilionRailing(0.08, pavD - 0.9, colOffX, 0, false);
  // Front-right partial railing (leaving left/front opening seamless into Skywalk!)
  addPavilionRailing(pavW * 0.45, 0.08, 1.4, colOffZ, true);

  // Cream cornice beam
  box(pavW + 0.2, 0.36, pavD + 0.2, warmCreamWall, 0, deckY + colH + 0.14, 0, pavGroup);

  // Hipped reddish-orange terracotta pavilion roof
  const pavRoofMat = new THREE.MeshStandardMaterial({
    map: textures.pavilionRoof,
    roughness: 0.6,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  // Force ridge cleanly along X (insetZ = half depth so rz = 0, insetX = 3.1 -> ridge len = 3.05)
  const pavRoofW = pavW + 1.85;
  const pavRoofD = pavD + 1.85;
  const pavInsetX = 3.1;
  const pavRoofGeo = makeHipRoofGeo(pavRoofW, pavRoofD, 2.35, pavInsetX, pavRoofD / 2);
  const pavRoof = new THREE.Mesh(pavRoofGeo, pavRoofMat);
  pavRoof.position.set(0, deckY + colH + 0.25, 0);
  pavRoof.castShadow = castShadow;
  pavRoof.receiveShadow = true;
  pavGroup.add(pavRoof);
  interactiveTargets.push({ mesh: pavRoof, locationId: 'pavilion' });

  // Ridge cap matching exact pavilion ridge length along X
  const pavRidgeLen = pavRoofW - pavInsetX * 2 + 0.16;
  box(pavRidgeLen, 0.2, 0.26, roofRidgeMat, 0, deckY + colH + 2.6, 0, pavGroup);

  // --- PINK MARBLE TABLE & BENCHES INSIDE PAVILION ---
  const pinkMarbleMat = new THREE.MeshStandardMaterial({
    color: 0xf4c7cf,
    roughness: 0.28,
    metalness: 0.05,
  });
  const pinkMarbleEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xe3a8b3,
    roughness: 0.32,
    metalness: 0.05,
  });

  // Table top & central pedestal leg
  box(2.1, 0.16, 1.25, pinkMarbleMat, 0, deckY + 0.86, 0.1, pavGroup);
  box(1.5, 0.78, 0.45, pinkMarbleEdgeMat, 0, deckY + 0.42, 0.1, pavGroup);
  // Two matching pink marble side benches
  for (const bz of [-0.95, 1.15]) {
    box(2.0, 0.12, 0.48, pinkMarbleMat, 0, deckY + 0.48, bz, pavGroup);
    box(0.24, 0.44, 0.38, pinkMarbleEdgeMat, -0.7, deckY + 0.22, bz, pavGroup);
    box(0.24, 0.44, 0.38, pinkMarbleEdgeMat, 0.7, deckY + 0.22, bz, pavGroup);
  }

  // Hanging warm lantern light inside Pavilion (glows beautifully at night!)
  const pavBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3cc,
    emissive: new THREE.Color(0xffc766),
    emissiveIntensity: 0.12,
    roughness: 0.15,
  });
  const pavBulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), pavBulbMat);
  pavBulb.position.set(0, deckY + colH - 0.3, 0);
  pavGroup.add(pavBulb);
  warmBulbMaterials.push(pavBulbMat);

  const pavLight = new THREE.PointLight(0xffbe68, 0, 14, 1.6);
  pavLight.position.set(0, deckY + colH - 0.5, 0);
  pavGroup.add(pavLight);
  buildingLights.push(pavLight);

  // Small concrete garden steps connecting right-back edge of pavilion down toward lawn
  for (let s = 0; s < 5; s++) {
    box(1.8, 0.38, 0.42, concretePlinthMat, -pavW / 2 - 0.3 - s * 0.35, deckY - 0.2 - s * 0.38, -2.1, pavGroup);
  }

  // =========================================================================
  // 5. THAI BUDDHA SHRINE PAVILION (ซุ้มพระพุทธรูป) — FAR LEFT OF OFFICE
  // =========================================================================
  const shrineGroup = new THREE.Group();
  shrineGroup.name = 'BuddhaShrine';
  shrineGroup.position.set(-25.4, 0, -3.4);
  scene.add(shrineGroup);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf0bd3e,
    roughness: 0.24,
    metalness: 0.85,
  });
  const shrineYellowMat = new THREE.MeshStandardMaterial({
    color: 0xf5d67f,
    roughness: 0.55,
    metalness: 0.12,
  });
  const shrineRedMat = new THREE.MeshStandardMaterial({
    color: 0xb8332a,
    roughness: 0.52,
    metalness: 0.08,
  });

  // Two-step cream & concrete shrine platform
  box(3.8, 0.24, 3.6, concretePlinthMat, 0, 0.12, 0, shrineGroup);
  box(3.2, 0.24, 3.0, warmCreamWall, 0, 0.36, 0, shrineGroup);
  // Subtle golden trim border around upper terrace
  box(3.28, 0.08, 3.08, goldMat, 0, 0.48, 0, shrineGroup);
  // Front entry step
  box(1.8, 0.18, 0.55, whiteWall, 0, 0.09, 1.98, shrineGroup);

  // Low yellow-gold dado rail walls on back & sides
  box(2.75, 0.58, 0.2, shrineYellowMat, 0, 0.78, -1.25, shrineGroup);
  box(0.2, 0.58, 2.55, shrineYellowMat, -1.28, 0.78, 0, shrineGroup);
  box(0.2, 0.58, 2.55, shrineYellowMat, 1.28, 0.78, 0, shrineGroup);

  // 4 slender gold-trimmed shrine columns
  const shColH = 2.65;
  for (const sx of [-1.18, 1.18]) {
    for (const sz of [-1.15, 1.15]) {
      box(0.22, shColH, 0.22, goldMat, sx, 0.5 + shColH / 2, sz, shrineGroup);
      box(0.32, 0.18, 0.32, whiteWall, sx, 0.58, sz, shrineGroup);
      box(0.3, 0.14, 0.3, whiteWall, sx, 0.5 + shColH - 0.05, sz, shrineGroup);
    }
  }
  // Ornate eave beam ring
  box(2.9, 0.28, 2.8, shrineRedMat, 0, 3.22, 0, shrineGroup);
  box(2.98, 0.08, 2.88, goldMat, 0, 3.36, 0, shrineGroup);

  // Two-tier Thai terracotta-red hipped shrine roof with gold spire finial
  const lowerShRoof = new THREE.Mesh(makeHipRoofGeo(3.9, 3.7, 1.15, 1.15, 1.85), terracottaMat);
  lowerShRoof.position.set(0, 3.36, 0);
  lowerShRoof.castShadow = castShadow;
  lowerShRoof.receiveShadow = true;
  shrineGroup.add(lowerShRoof);
  interactiveTargets.push({ mesh: lowerShRoof, locationId: 'shrine' });

  const upperShRoof = new THREE.Mesh(makeHipRoofGeo(2.45, 2.25, 0.95, 0.75, 1.125), terracottaMat);
  upperShRoof.position.set(0, 4.12, 0);
  upperShRoof.castShadow = castShadow;
  shrineGroup.add(upperShRoof);

  // Golden roof ridge & central Thai spire finial
  box(1.0, 0.12, 0.16, goldMat, 0, 5.1, 0, shrineGroup);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 8), goldMat);
  spire.position.set(0, 5.46, 0);
  shrineGroup.add(spire);
  const spireBall = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), goldMat);
  spireBall.position.set(0, 5.18, 0);
  shrineGroup.add(spireBall);

  // Golden-maroon altar pedestal inside
  box(1.45, 0.72, 0.95, shrineRedMat, 0, 0.86, -0.35, shrineGroup);
  box(1.55, 0.1, 1.05, goldMat, 0, 1.24, -0.35, shrineGroup);

  // Serene seated Golden Buddha statue (พระพุทธรูปปางสมาธิสีทอง)
  const buddhaGroup = new THREE.Group();
  buddhaGroup.position.set(0, 1.3, -0.35);
  shrineGroup.add(buddhaGroup);

  // Lotus base
  const lotus = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.18, 12), goldMat);
  lotus.position.y = 0.09;
  buddhaGroup.add(lotus);
  // Crossed legs base
  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.24, 12), goldMat);
  legs.scale.set(1.18, 1, 0.78);
  legs.position.y = 0.28;
  buddhaGroup.add(legs);
  // Torso / robe
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.58, 12), goldMat);
  torso.scale.set(1.15, 1, 0.78);
  torso.position.y = 0.66;
  buddhaGroup.add(torso);
  // Shoulders rounded
  const shoulders = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), goldMat);
  shoulders.scale.set(1.25, 0.58, 0.72);
  shoulders.position.y = 0.9;
  buddhaGroup.add(shoulders);
  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), goldMat);
  head.position.y = 1.18;
  buddhaGroup.add(head);
  // Ushnisha flame finial
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.26, 8), goldMat);
  flame.position.y = 1.46;
  buddhaGroup.add(flame);

  // Two offering flower vases with yellow marigolds
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0xffd426, roughness: 0.65 });
  for (const vx of [-0.52, 0.52]) {
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 8), goldMat);
    vase.position.set(vx, 1.38, -0.05);
    shrineGroup.add(vase);
    const blossom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), flowerMat);
    blossom.position.set(vx, 1.54, -0.05);
    shrineGroup.add(blossom);
  }

  // Clickable proxy box for Buddha Shrine
  const shrineProxy = new THREE.Mesh(
    new THREE.BoxGeometry(3.8, 5.4, 3.6),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  shrineProxy.position.set(0, 2.5, 0);
  shrineGroup.add(shrineProxy);
  interactiveTargets.push({ mesh: shrineProxy, locationId: 'shrine' });

  // Soft warm night glow light inside the Buddha Shrine
  const shrineBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c4,
    emissive: new THREE.Color(0xffc95e),
    emissiveIntensity: 0.25,
    roughness: 0.2,
  });
  const shrineBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), shrineBulbMat);
  shrineBulb.position.set(0, 3.0, 0.4);
  shrineGroup.add(shrineBulb);
  warmBulbMaterials.push(shrineBulbMat);

  const shrineLight = new THREE.PointLight(0xffcb6e, 0, 12, 1.6);
  shrineLight.position.set(0, 2.8, 0.4);
  shrineGroup.add(shrineLight);
  buildingLights.push(shrineLight);

  return {
    windowMaterials,
    warmBulbMaterials,
    buildingLights,
    interactiveTargets,
  };
}
