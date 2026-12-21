import * as THREE from 'three';
import type { SceneTextures } from './textures';

export interface WalkingActor {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  mode: 'curve' | 'segment';
  curve?: THREE.CatmullRomCurve3;
  start?: THREE.Vector3;
  end?: THREE.Vector3;
  t: number;
  speed: number;
  dir: number;
  phase: number;
  baseY: number;
}

export interface SiteAnimRefs {
  flagMesh: THREE.Mesh;
  flagBasePos: Float32Array;
  swayTrees: { group: THREE.Group; phase: number; amp: number }[];
  clouds: { group: THREE.Group; speed: number; baseX: number; baseZ: number; mat: THREE.MeshStandardMaterial }[];
  actors: WalkingActor[];
  lampBulbMaterials: THREE.MeshStandardMaterial[];
  skywalkGlowMaterials: THREE.MeshStandardMaterial[];
  siteLights: THREE.PointLight[];
  carHeadlightMaterials: THREE.MeshStandardMaterial[];
  carTaillightMaterials: THREE.MeshStandardMaterial[];
  mountainMaterials: THREE.MeshStandardMaterial[];
  interactiveTargets: { mesh: THREE.Object3D; locationId: string }[];
  stars: THREE.Points;
  skywalkCurve: THREE.CatmullRomCurve3;
}

// Deterministic pseudo-random helper so layout always stays identical & faithful
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createVehicle(
  bodyColor: number,
  isSoftwareGl: boolean,
  headlightMat: THREE.MeshStandardMaterial,
  taillightMat: THREE.MeshStandardMaterial,
  type: 'sedan' | 'hatch' | 'suv' = 'sedan'
): THREE.Group {
  const g = new THREE.Group();
  const cast = !isSoftwareGl;

  const paintMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.32,
    metalness: 0.25,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x2a3f54,
    roughness: 0.14,
    metalness: 0.5,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x1d2024,
    roughness: 0.85,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd9e0e6,
    roughness: 0.25,
    metalness: 0.85,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x2c3035,
    roughness: 0.65,
    metalness: 0.2,
  });

  const bodyL = type === 'hatch' ? 3.55 : type === 'suv' ? 4.15 : 3.95;
  const bodyH = type === 'suv' ? 0.72 : 0.6;
  const bodyW = 1.72;

  // Lower body chassis
  const lower = new THREE.Mesh(new THREE.BoxGeometry(bodyW, bodyH, bodyL), paintMat);
  lower.position.y = 0.32 + bodyH / 2;
  lower.castShadow = cast;
  lower.receiveShadow = true;
  g.add(lower);

  // Dark bottom bumper trim
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.04, 0.18, bodyL + 0.08), trimMat);
  bumper.position.y = 0.35;
  g.add(bumper);

  // Upper cabin greenhouse
  const cabL = type === 'suv' ? 2.65 : type === 'hatch' ? 2.1 : 1.95;
  const cabH = type === 'suv' ? 0.68 : 0.58;
  const cabZ = type === 'suv' ? -0.25 : type === 'hatch' ? -0.28 : -0.15;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.18, cabH, cabL), paintMat);
  cabin.position.set(0, 0.32 + bodyH + cabH / 2 - 0.03, cabZ);
  cabin.castShadow = cast;
  g.add(cabin);

  // Tinted glass wrap band around cabin
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.13, cabH - 0.14, cabL - 0.14), glassMat);
  glassBand.position.set(0, 0.32 + bodyH + cabH / 2 - 0.05, cabZ);
  g.add(glassBand);

  // Windshield front & rear
  const windF = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.24, cabH - 0.12, 0.06), glassMat);
  windF.position.set(0, 0.32 + bodyH + cabH / 2 - 0.05, cabZ + cabL / 2 - 0.01);
  g.add(windF);
  const windR = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.24, cabH - 0.12, 0.06), glassMat);
  windR.position.set(0, 0.32 + bodyH + cabH / 2 - 0.05, cabZ - cabL / 2 + 0.01);
  g.add(windR);

  // 4 wheels with silver rims
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10);
  rimGeo.rotateZ(Math.PI / 2);
  const wz = bodyL * 0.32;
  for (const wx of [-bodyW / 2 + 0.04, bodyW / 2 - 0.04]) {
    for (const zOff of [-wz, wz]) {
      const wheel = new THREE.Mesh(wheelGeo, tireMat);
      wheel.position.set(wx, 0.32, zOff);
      wheel.castShadow = cast;
      g.add(wheel);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      rim.position.set(wx, 0.32, zOff);
      g.add(rim);
    }
  }

  // Headlights (+Z front) & Taillights (-Z rear)
  const lightGeo = new THREE.BoxGeometry(0.34, 0.16, 0.08);
  for (const lx of [-0.56, 0.56]) {
    const hl = new THREE.Mesh(lightGeo, headlightMat);
    hl.position.set(lx, 0.62, bodyL / 2 + 0.02);
    g.add(hl);
    const tl = new THREE.Mesh(lightGeo, taillightMat);
    tl.position.set(lx, 0.64, -bodyL / 2 - 0.02);
    g.add(tl);
  }

  return g;
}

function createTamarindTree(scale: number, isSoftwareGl: boolean, seed: number): THREE.Group {
  const rand = seededRand(seed);
  const g = new THREE.Group();
  const cast = !isSoftwareGl;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x6c4c34,
    roughness: 0.92,
    metalness: 0.0,
  });

  // Main sturdy curved trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24 * scale, 0.42 * scale, 2.25 * scale, 7), trunkMat);
  trunk.position.y = 1.1 * scale;
  trunk.rotation.z = (rand() - 0.5) * 0.1;
  trunk.castShadow = cast;
  trunk.receiveShadow = true;
  g.add(trunk);

  // 3 branching boughs supporting the wide umbrella canopy
  for (let b = 0; b < 3; b++) {
    const ang = (b / 3) * Math.PI * 2 + rand() * 0.6;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * scale, 0.18 * scale, 1.3 * scale, 6), trunkMat);
    branch.position.set(Math.cos(ang) * 0.45 * scale, 2.15 * scale, Math.sin(ang) * 0.45 * scale);
    branch.rotation.z = -Math.cos(ang) * 0.55;
    branch.rotation.x = Math.sin(ang) * 0.55;
    branch.castShadow = cast;
    g.add(branch);
  }

  // Wide lush dome-shaped tamarind canopy (multi-lobe vibrant greens matching Map 2!)
  const greens = [0x469838, 0x57ad3e, 0x6bc042, 0x3b8430, 0x76c948];
  const crownCenterY = 2.85 * scale;
  const lobes: [number, number, number, number][] = [
    [0, 0.42, 0, 1.65],
    [1.15, 0.05, 0.4, 1.22],
    [-1.18, 0.0, 0.35, 1.2],
    [0.55, 0.12, -1.05, 1.18],
    [-0.62, 0.08, -0.95, 1.15],
    [0.15, -0.02, 1.15, 1.12],
    [1.45, -0.18, -0.3, 0.92],
    [-1.4, -0.2, -0.25, 0.9],
  ];

  lobes.forEach(([lx, ly, lz, r], idx) => {
    const mat = new THREE.MeshStandardMaterial({
      color: greens[(idx + Math.floor(rand() * greens.length)) % greens.length],
      roughness: 0.78,
      metalness: 0.0,
      flatShading: true,
    });
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    puff.scale.set(1.18, 0.72, 1.15);
    puff.position.set(lx * scale, crownCenterY + ly * scale, lz * scale);
    puff.rotation.set(rand() * 1.2, rand() * 3.1, rand() * 0.6);
    puff.castShadow = cast;
    puff.receiveShadow = true;
    g.add(puff);
  });

  return g;
}

function createBroadleafTree(scale: number, colorSet: number[], isSoftwareGl: boolean, seed: number): THREE.Group {
  const rand = seededRand(seed);
  const g = new THREE.Group();
  const cast = !isSoftwareGl;

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x735238,
    roughness: 0.92,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.32 * scale, 2.7 * scale, 7), trunkMat);
  trunk.position.y = 1.35 * scale;
  trunk.castShadow = cast;
  g.add(trunk);

  const offsets: [number, number, number, number][] = [
    [0, 3.6, 0, 1.65],
    [0.95, 3.15, 0.55, 1.2],
    [-0.95, 3.05, 0.45, 1.18],
    [0.2, 3.2, -0.95, 1.22],
    [-0.5, 4.15, -0.15, 1.12],
    [0.65, 4.05, 0.15, 1.0],
  ];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: colorSet[(i + Math.floor(rand() * colorSet.length)) % colorSet.length],
      roughness: 0.78,
      flatShading: true,
    });
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
    m.scale.set(1.08, 0.85, 1.05);
    m.position.set(ox * scale, oy * scale, oz * scale);
    m.rotation.set(rand(), rand(), rand());
    m.castShadow = cast;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

function createPalmTree(height: number, isSoftwareGl: boolean, seed: number): THREE.Group {
  const rand = seededRand(seed);
  const g = new THREE.Group();
  const cast = !isSoftwareGl;
  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x87684a,
    roughness: 0.9,
    flatShading: true,
  });

  // Slightly curved segmented palm trunk
  const segs = 6;
  let cx = 0;
  let cy = 0;
  const leanX = (rand() - 0.5) * 0.22;
  const leanZ = (rand() - 0.5) * 0.22;
  for (let i = 0; i < segs; i++) {
    const segH = height / segs;
    const rBot = 0.24 - i * 0.022;
    const rTop = 0.21 - i * 0.022;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH + 0.08, 7), trunkMat);
    seg.position.set(cx, cy + segH / 2, (i / segs) * leanZ * 1.4);
    seg.rotation.z = -leanX * 0.45;
    seg.castShadow = cast;
    g.add(seg);
    cx += leanX * (segH * 0.45);
    cy += segH;
  }

  // Graceful arching palm fronds
  const frondColors = [0x3c9436, 0x4eab3c, 0x62bd44];
  const crownZ = leanZ * 1.4;
  for (let f = 0; f < 9; f++) {
    const ang = (f / 9) * Math.PI * 2 + rand() * 0.2;
    const frondGroup = new THREE.Group();
    frondGroup.position.set(cx, cy, crownZ);
    frondGroup.rotation.y = ang;
    frondGroup.rotation.z = 0.35 + (f % 2) * 0.22;

    const mat = new THREE.MeshStandardMaterial({
      color: frondColors[f % frondColors.length],
      roughness: 0.72,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const blade1 = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.25, 4), mat);
    blade1.scale.set(0.9, 1, 0.26);
    blade1.rotation.z = -Math.PI / 2 - 0.12;
    blade1.position.set(1.05, 0.22, 0);
    blade1.castShadow = cast;
    frondGroup.add(blade1);

    const blade2 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.45, 4), mat);
    blade2.scale.set(0.85, 1, 0.24);
    blade2.rotation.z = -Math.PI / 2 - 0.65;
    blade2.position.set(2.35, -0.35, 0);
    frondGroup.add(blade2);

    g.add(frondGroup);
  }

  return g;
}

function createShrub(color: number, flowerColor: number | null, scale: number, seed: number): THREE.Group {
  const rand = seededRand(seed);
  const g = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.82,
    flatShading: true,
  });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.DodecahedronGeometry((0.52 + rand() * 0.25) * scale, 0), baseMat);
    puff.position.set((i - 1) * 0.38 * scale, 0.35 * scale, (rand() - 0.5) * 0.3 * scale);
    puff.scale.set(1.1, 0.78, 1.05);
    puff.rotation.set(rand(), rand(), rand());
    puff.receiveShadow = true;
    g.add(puff);
  }
  if (flowerColor !== null) {
    const fMat = new THREE.MeshStandardMaterial({
      color: flowerColor,
      roughness: 0.65,
      flatShading: true,
    });
    for (let j = 0; j < 5; j++) {
      const fl = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 * scale, 0), fMat);
      fl.position.set((rand() - 0.5) * 1.15 * scale, (0.48 + rand() * 0.32) * scale, (rand() - 0.5) * 0.7 * scale);
      g.add(fl);
    }
  }
  return g;
}

function createStaffFigure(shirtColor: number, pantsColor: number, hairColor: number, isSoftwareGl: boolean): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
} {
  const g = new THREE.Group();
  const cast = !isSoftwareGl;

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cfa9, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });

  // Legs
  const legGeo = new THREE.BoxGeometry(0.14, 0.52, 0.14);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.1, 0.26, 0);
  leftLeg.castShadow = cast;
  g.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.1, 0.26, 0);
  rightLeg.castShadow = cast;
  g.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), shirtMat);
  torso.position.y = 0.78;
  torso.castShadow = cast;
  g.add(torso);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.12, 0.44, 0.12);
  const leftArm = new THREE.Mesh(armGeo, shirtMat);
  leftArm.position.set(-0.26, 0.78, 0);
  g.add(leftArm);
  const rightArm = new THREE.Mesh(armGeo, shirtMat);
  rightArm.position.set(0.26, 0.78, 0);
  g.add(rightArm);

  // Head + Hair cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), skinMat);
  head.position.y = 1.24;
  head.castShadow = cast;
  g.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hair.position.set(0, 1.26, -0.02);
  g.add(hair);

  return { group: g, leftLeg, rightLeg, leftArm, rightArm };
}

export function buildSiteAndProps(
  scene: THREE.Scene,
  textures: SceneTextures,
  isSoftwareGl: boolean
): SiteAnimRefs {
  const swayTrees: { group: THREE.Group; phase: number; amp: number }[] = [];
  const clouds: { group: THREE.Group; speed: number; baseX: number; baseZ: number; mat: THREE.MeshStandardMaterial }[] = [];
  const actors: WalkingActor[] = [];
  const lampBulbMaterials: THREE.MeshStandardMaterial[] = [];
  const skywalkGlowMaterials: THREE.MeshStandardMaterial[] = [];
  const siteLights: THREE.PointLight[] = [];
  const carHeadlightMaterials: THREE.MeshStandardMaterial[] = [];
  const carTaillightMaterials: THREE.MeshStandardMaterial[] = [];
  const mountainMaterials: THREE.MeshStandardMaterial[] = [];
  const interactiveTargets: { mesh: THREE.Object3D; locationId: string }[] = [];

  const castShadow = !isSoftwareGl;

  // =========================================================================
  // 1. EXPANSIVE GROUND TERRAIN & LUSH FRONT LAWN
  // =========================================================================
  const groundMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    roughness: 0.92,
    metalness: 0.0,
  });
  const outerGround = new THREE.Mesh(new THREE.CircleGeometry(190, 48), groundMat);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.04;
  outerGround.receiveShadow = true;
  scene.add(outerGround);

  // Subtle brighter central lawn patch for crisp foreground diorama readability
  const frontLawnMat = new THREE.MeshStandardMaterial({
    color: 0x86d149,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const lawnShape = new THREE.Shape();
  lawnShape.moveTo(-25, -10.5);
  lawnShape.lineTo(22, -10.5);
  lawnShape.lineTo(22, -15.5);
  lawnShape.quadraticCurveTo(0, -29.0, -25, -15.5);
  lawnShape.closePath();
  const lawnMesh = new THREE.Mesh(new THREE.ShapeGeometry(lawnShape), frontLawnMat);
  lawnMesh.rotation.x = -Math.PI / 2;
  lawnMesh.position.y = 0.03;
  lawnMesh.receiveShadow = true;
  scene.add(lawnMesh);
  interactiveTargets.push({ mesh: lawnMesh, locationId: 'lawn' });

  // =========================================================================
  // 2. LAYERED 3D LOEI MOUNTAINS (ALL AROUND HORIZON)
  // =========================================================================
  const buildMountainRing = (
    radius: number,
    peaks: number,
    minH: number,
    maxH: number,
    baseColor: number,
    arcStart: number,
    arcEnd: number,
    seed: number
  ) => {
    const rand = seededRand(seed);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor,
      roughness: 0.94,
      metalness: 0.0,
      flatShading: true,
    });
    mountainMaterials.push(mat);

    const group = new THREE.Group();
    for (let i = 0; i < peaks; i++) {
      const t = i / (peaks - 1);
      const ang = THREE.MathUtils.lerp(arcStart, arcEnd, t) + (rand() - 0.5) * 0.08;
      const dist = radius + (rand() - 0.5) * 18;
      const h = THREE.MathUtils.lerp(minH, maxH, rand());
      const r = h * (1.2 + rand() * 0.75);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), mat);
      cone.position.set(Math.cos(ang) * dist, h * 0.36 - 2, Math.sin(ang) * dist);
      cone.scale.set(1.25 + rand() * 0.4, 1, 0.85 + rand() * 0.3);
      cone.rotation.y = rand() * Math.PI;
      group.add(cone);
    }
    scene.add(group);
  };

  // Back horizon layered blue-teal Loei mountains (iconic backdrop in Map 2!)
  buildMountainRing(92, 16, 13, 24, 0x5ea28c, Math.PI * 1.02, Math.PI * 1.98, 101);
  buildMountainRing(118, 18, 19, 34, 0x5696c4, Math.PI * 0.95, Math.PI * 2.05, 202);
  buildMountainRing(148, 22, 26, 46, 0x7ab4df, Math.PI * 0.88, Math.PI * 2.12, 303);
  // Subtle lower rolling hills on side/front far horizon so 360° orbit feels surrounded by nature
  buildMountainRing(126, 12, 10, 20, 0x6ba892, Math.PI * 0.05, Math.PI * 0.92, 404);

  // =========================================================================
  // 3. CURVED LOOP ASPHALT ROAD & CONCRETE CURBS
  // =========================================================================
  const roadMat = new THREE.MeshStandardMaterial({
    map: textures.asphalt,
    roughness: 0.9,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0xd8d5ce,
    roughness: 0.86,
  });
  const stripeMat = new THREE.MeshBasicMaterial({
    color: 0xf4f5f7,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const buildFlatRibbonRoad = (points: THREE.Vector3[], width: number, y: number) => {
    const curve = new THREE.CatmullRomCurve3(points);
    const segs = 72;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const up = new THREE.Vector3(0, 1, 0);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tan, up).normalize();

      const l = p.clone().addScaledVector(right, -width / 2);
      const r = p.clone().addScaledVector(right, width / 2);
      positions.push(l.x, y, l.z, r.x, y, r.z);
      uvs.push(0, t * 14, 1, t * 14);

      if (i < segs) {
        const base = i * 2;
        indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, roadMat);
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Subtle white dashed centerlines
    for (let i = 2; i < segs - 2; i += 4) {
      const t = i / segs;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t).normalize();
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 1.45), stripeMat);
      dash.rotation.x = -Math.PI / 2;
      dash.rotation.z = -Math.atan2(tan.x, tan.z);
      dash.position.set(p.x, y + 0.025, p.z);
      scene.add(dash);
    }
    return curve;
  };

  // Main curved perimeter road: left-back -> left side (outside Buddha Shrine) -> front arc -> right side
  buildFlatRibbonRoad(
    [
      new THREE.Vector3(-27.2, 0, -24.0),
      new THREE.Vector3(-30.2, 0, -14.0),
      new THREE.Vector3(-29.8, 0, -1.5),
      new THREE.Vector3(-31.0, 0, 14.5),
      new THREE.Vector3(-20.4, 0, 27.6),
      new THREE.Vector3(0.0, 0, 32.0),
      new THREE.Vector3(22.8, 0, 28.2),
      new THREE.Vector3(33.2, 0, 14.8),
      new THREE.Vector3(28.8, 0, -4.0),
      new THREE.Vector3(24.5, 0, -17.0),
    ],
    4.9,
    0.05
  );

  // Rear access road running BETWEEN the main office building (-13.4) and the carport (-19.5)
  buildFlatRibbonRoad(
    [
      new THREE.Vector3(-29.8, 0, -16.9),
      new THREE.Vector3(-18.0, 0, -16.9),
      new THREE.Vector3(-6.0, 0, -16.9),
      new THREE.Vector3(10.0, 0, -16.9),
      new THREE.Vector3(24.5, 0, -16.9),
    ],
    4.8,
    0.05
  );

  // Crisp concrete edge curbs along the rear road between office & carport
  for (const cz of [-14.48, -19.32]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(50.2, 0.14, 0.24), curbMat);
    curb.position.set(-2.2, 0.07, cz);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // Connecting road passing RIGHT BETWEEN @SESAO LOEI-NONGBUALAMPHU sign (z~8.8) and Relaxation Pavilion (z~16.4)!
  buildFlatRibbonRoad(
    [
      new THREE.Vector3(11.8, 0, 11.4),
      new THREE.Vector3(17.5, 0, 11.4),
      new THREE.Vector3(24.5, 0, 11.4),
      new THREE.Vector3(32.8, 0, 11.4),
    ],
    3.6,
    0.055
  );
  // Crisp curbs framing the road between @SESAO sign & Pavilion
  // North curb begins at the east edge of the concrete plaza (x=16.8) so it doesn't cross the driveway
  const northRoadCurb = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.12, 0.2), curbMat);
  northRoadCurb.position.set(24.2, 0.06, 9.58);
  northRoadCurb.receiveShadow = true;
  scene.add(northRoadCurb);

  const southRoadCurb = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.12, 0.2), curbMat);
  southRoadCurb.position.set(21.8, 0.06, 13.22);
  southRoadCurb.receiveShadow = true;
  scene.add(southRoadCurb);

  // =========================================================================
  // 4. CONCRETE FORECOURT PLAZA & PARKING BAYS (ลานจอดรถ)
  // =========================================================================
  const plazaMat = new THREE.MeshStandardMaterial({
    map: textures.concrete,
    roughness: 0.86,
    metalness: 0.0,
  });
  const plazaMesh = new THREE.Mesh(new THREE.BoxGeometry(42.5, 0.14, 15.8), plazaMat);
  plazaMesh.position.set(-4.5, 0.07, 3.2);
  plazaMesh.receiveShadow = true;
  scene.add(plazaMesh);
  interactiveTargets.push({ mesh: plazaMesh, locationId: 'parking' });

  // Subtle rounded concrete forecourt extension linking to front left road
  const leftApron = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.12, 6.2), plazaMat);
  leftApron.position.set(-25.8, 0.06, 6.2);
  leftApron.receiveShadow = true;
  scene.add(leftApron);

  // Parking bay white stall lines (Left bay & Right bay)
  const drawStallLines = (xs: number[], zCenter: number, len: number) => {
    const lineMat = new THREE.MeshBasicMaterial({
      color: 0xfafafa,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (const lx of xs) {
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.14, len), lineMat);
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(lx, 0.155, zCenter);
      scene.add(strip);
    }
    const backBar = new THREE.Mesh(new THREE.PlaneGeometry(xs[xs.length - 1] - xs[0], 0.14), lineMat);
    backBar.rotation.x = -Math.PI / 2;
    backBar.position.set((xs[0] + xs[xs.length - 1]) / 2, 0.155, zCenter - len / 2);
    scene.add(backBar);
  };

  drawStallLines([-20.5, -17.4, -14.3, -11.2, -8.1, -5.0], 5.6, 4.6);
  drawStallLines([2.6, 5.7, 8.8, 12.2], 5.6, 4.6);

  // Iconic BLUE DISABLED / ACCESSIBLE PARKING STALL on right bay!
  const disabledMat = new THREE.MeshStandardMaterial({
    map: textures.disabledStall,
    roughness: 0.72,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const disabledMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 4.45), disabledMat);
  disabledMesh.rotation.x = -Math.PI / 2;
  disabledMesh.position.set(10.5, 0.16, 5.6);
  disabledMesh.receiveShadow = true;
  scene.add(disabledMesh);

  // =========================================================================
  // 5. PARKED VEHICLES (Front Bays + Rear Carport)
  // =========================================================================
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffce8,
    emissive: new THREE.Color(0xffefaa),
    emissiveIntensity: 0.1,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xc92a2a,
    emissive: new THREE.Color(0xff3b30),
    emissiveIntensity: 0.1,
    roughness: 0.25,
  });
  carHeadlightMaterials.push(headlightMat);
  carTaillightMaterials.push(taillightMat);

  // Left front parking cars (matching Map 2!)
  const frontCars: { x: number; z: number; color: number; rot: number; type: 'sedan' | 'hatch' | 'suv' }[] = [
    { x: -19.0, z: 5.5, color: 0xf5f6f8, rot: Math.PI, type: 'sedan' },
    { x: -15.85, z: 5.6, color: 0xb9c0c7, rot: Math.PI, type: 'sedan' },
    { x: -9.65, z: 5.45, color: 0xcf3834, rot: Math.PI, type: 'hatch' },
    { x: -6.55, z: 5.55, color: 0xf2f3f5, rot: Math.PI, type: 'suv' },
    // Right front parking cars
    { x: 4.15, z: 5.55, color: 0xf4f6f9, rot: Math.PI, type: 'sedan' },
    { x: 7.25, z: 5.65, color: 0x8f98a2, rot: Math.PI, type: 'sedan' },
  ];
  for (const c of frontCars) {
    const car = createVehicle(c.color, isSoftwareGl, headlightMat, taillightMat, c.type);
    car.position.set(c.x, 0.14, c.z);
    car.rotation.y = c.rot;
    scene.add(car);
  }

  // Rear Carport parked cars (tucked underneath roof at z=-22.2 facing the separating road!)
  const rearCars = [
    { x: -19.8, color: 0xd0d6dc, type: 'sedan' as const },
    { x: -14.2, color: 0xf1f3f5, type: 'suv' as const },
    { x: -8.4, color: 0x2f5b8f, type: 'sedan' as const },
    { x: -2.6, color: 0xc7403a, type: 'hatch' as const },
    { x: 3.1, color: 0xe6e8eb, type: 'sedan' as const },
  ];
  for (const rc of rearCars) {
    const car = createVehicle(rc.color, isSoftwareGl, headlightMat, taillightMat, rc.type);
    car.position.set(rc.x, 0.14, -22.2);
    car.rotation.y = 0; // Face +Z toward the rear road
    scene.add(car);
  }

  // =========================================================================
  // 6. FLAGPOLE PLAZA & ANIMATED WAVING THAI FLAG (เสาธงชาติ)
  // =========================================================================
  const flagGroup = new THREE.Group();
  flagGroup.position.set(-1.2, 0.14, 9.5);
  scene.add(flagGroup);

  const stepMat = new THREE.MeshStandardMaterial({ color: 0xeae6de, roughness: 0.82 });
  const stepSizes = [
    [4.4, 0.3, 4.4, 0.15],
    [3.35, 0.3, 3.35, 0.45],
    [2.3, 0.3, 2.3, 0.75],
    [1.35, 0.34, 1.35, 1.07],
  ];
  for (const [w, h, d, y] of stepSizes) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stepMat);
    s.position.y = y;
    s.castShadow = castShadow;
    s.receiveShadow = true;
    flagGroup.add(s);
    interactiveTargets.push({ mesh: s, locationId: 'flagpole' });
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.28, metalness: 0.75 });
  const poleH = 11.2;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.12, poleH, 12), poleMat);
  pole.position.y = 1.24 + poleH / 2;
  pole.castShadow = castShadow;
  flagGroup.add(pole);

  // Golden finial sphere at pole tip
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be43, roughness: 0.2, metalness: 0.9 });
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), goldMat);
  finial.position.y = 1.24 + poleH + 0.12;
  flagGroup.add(finial);

  // Waving Thai Flag (subdivided plane so vertex wave animates gracefully!)
  const flagW = 2.95;
  const flagH = 1.92;
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 18, 10);
  // Shift pivot to left edge touching flagpole
  flagGeo.translate(flagW / 2 + 0.08, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    map: textures.thaiFlag,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0, 1.24 + poleH - flagH / 2 - 0.15, 0);
  flagMesh.castShadow = castShadow;
  flagGroup.add(flagMesh);
  const flagBasePos = new Float32Array(flagGeo.attributes.position.array);

  // =========================================================================
  // 7. OUTDOOR SPORTS COURT (สนามกีฬา) — LEFT OF FRONT LAWN
  // =========================================================================
  const courtGroup = new THREE.Group();
  courtGroup.position.set(-14.6, 0.08, 15.6);
  scene.add(courtGroup);

  const courtMat = new THREE.MeshStandardMaterial({
    map: textures.sportsCourt,
    roughness: 0.72,
    metalness: 0.02,
  });
  const courtPad = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.1, 5.4), courtMat);
  courtPad.receiveShadow = true;
  courtGroup.add(courtPad);
  interactiveTargets.push({ mesh: courtPad, locationId: 'sportsCourt' });

  // Central net poles & crisp translucent grid net
  const netPoleMat = new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.4, metalness: 0.7 });
  for (const pz of [-2.15, 2.15]) {
    const np = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.52, 8), netPoleMat);
    np.position.set(0, 0.76, pz);
    np.castShadow = castShadow;
    courtGroup.add(np);
  }
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.58,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });
  const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 0.72), netMat);
  netMesh.rotation.y = Math.PI / 2;
  netMesh.position.set(0, 1.12, 0);
  courtGroup.add(netMesh);
  // White top tape on net
  const netTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.08, 4.3),
    new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.5 })
  );
  netTape.position.set(0, 1.48, 0);
  courtGroup.add(netTape);

  // =========================================================================
  // 8. CURVED ELEVATED SKYWALK (สกายวอล์ก) + VIEWING PLATFORM + RED RAILINGS
  // =========================================================================
  const deckY = 2.15;
  const skywalkPts = [
    new THREE.Vector3(-25.4, deckY, 15.8),
    new THREE.Vector3(-21.6, deckY, 21.8),
    new THREE.Vector3(-13.8, deckY, 25.6),
    new THREE.Vector3(-4.8, deckY, 27.6),
    new THREE.Vector3(4.8, deckY, 27.4),
    new THREE.Vector3(13.8, deckY, 24.8),
    new THREE.Vector3(19.2, deckY, 20.8),
    new THREE.Vector3(24.0, deckY, 22.3),
  ];
  const skywalkCurve = new THREE.CatmullRomCurve3(skywalkPts);

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xebeef2,
    roughness: 0.76,
    metalness: 0.06,
  });
  const deckEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xc2c8d1,
    roughness: 0.65,
    metalness: 0.15,
  });
  const redRailMat = new THREE.MeshStandardMaterial({
    color: 0xd93832,
    roughness: 0.36,
    metalness: 0.35,
  });
  const blackSteelMat = new THREE.MeshStandardMaterial({
    color: 0x22262b,
    roughness: 0.42,
    metalness: 0.62,
  });
  const skywalkGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffeec2,
    emissive: new THREE.Color(0xffcc66),
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  skywalkGlowMaterials.push(skywalkGlowMat);

  const swSegs = 68;
  const swWidth = 2.35;
  const up = new THREE.Vector3(0, 1, 0);

  // Build smooth curved deck & side curbs
  const swPos: number[] = [];
  const swIdx: number[] = [];
  const swBotPos: number[] = [];
  const innerRailPts: THREE.Vector3[] = [];
  const outerRailPts: THREE.Vector3[] = [];
  const innerMidPts: THREE.Vector3[] = [];
  const outerMidPts: THREE.Vector3[] = [];
  const glowPts: THREE.Vector3[] = [];

  for (let i = 0; i <= swSegs; i++) {
    const t = i / swSegs;
    const p = skywalkCurve.getPointAt(t);
    const tan = skywalkCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const l = p.clone().addScaledVector(right, -swWidth / 2);
    const r = p.clone().addScaledVector(right, swWidth / 2);
    swPos.push(l.x, deckY, l.z, r.x, deckY, r.z);
    swBotPos.push(l.x, deckY - 0.28, l.z, r.x, deckY - 0.28, r.z);

    innerRailPts.push(new THREE.Vector3(l.x, deckY + 1.02, l.z));
    outerRailPts.push(new THREE.Vector3(r.x, deckY + 1.02, r.z));
    innerMidPts.push(new THREE.Vector3(l.x, deckY + 0.56, l.z));
    outerMidPts.push(new THREE.Vector3(r.x, deckY + 0.56, r.z));
    glowPts.push(new THREE.Vector3(r.x, deckY - 0.16, r.z));

    if (i < swSegs) {
      const b = i * 2;
      swIdx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  // Top deck surface
  const deckGeo = new THREE.BufferGeometry();
  deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(swPos, 3));
  deckGeo.setIndex(swIdx);
  deckGeo.computeVertexNormals();
  const deckTop = new THREE.Mesh(deckGeo, deckMat);
  deckTop.receiveShadow = true;
  deckTop.castShadow = castShadow;
  scene.add(deckTop);
  interactiveTargets.push({ mesh: deckTop, locationId: 'skywalk' });

  // Solid underside & edge skirt
  const deckBotGeo = new THREE.BufferGeometry();
  deckBotGeo.setAttribute('position', new THREE.Float32BufferAttribute(swBotPos, 3));
  deckBotGeo.setIndex([...swIdx].reverse());
  deckBotGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(deckBotGeo, deckEdgeMat));

  // Side fascias connecting deck top & bottom
  const makeRibbonWall = (aPts: THREE.Vector3[], yTop: number, yBot: number, mat: THREE.Material) => {
    const pos: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i < aPts.length; i++) {
      pos.push(aPts[i].x, yTop, aPts[i].z, aPts[i].x, yBot, aPts[i].z);
      if (i < aPts.length - 1) {
        const b = i * 2;
        idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    scene.add(m);
  };
  makeRibbonWall(innerRailPts, deckY + 0.04, deckY - 0.3, deckEdgeMat);
  makeRibbonWall(outerRailPts, deckY + 0.04, deckY - 0.3, deckEdgeMat);

  // Bright RED Handrails (TubeGeometry along top & middle rails on both sides!)
  for (const pts of [innerRailPts, outerRailPts]) {
    const rCurve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 72, 0.068, 6, false), redRailMat);
    tube.castShadow = castShadow;
    scene.add(tube);
  }
  for (const pts of [innerMidPts, outerMidPts]) {
    const rCurve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(rCurve, 72, 0.04, 6, false), redRailMat);
    scene.add(tube);
  }

  // Warm LED night glow strip along outer underside edge of Skywalk
  const glowCurve = new THREE.CatmullRomCurve3(glowPts);
  const glowTube = new THREE.Mesh(new THREE.TubeGeometry(glowCurve, 64, 0.055, 6, false), skywalkGlowMat);
  scene.add(glowTube);

  // Vertical RED Railing Posts every ~2 steps
  for (let i = 0; i <= swSegs; i += 2) {
    for (const p of [innerRailPts[i], outerRailPts[i]]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.09), redRailMat);
      post.position.set(p.x, deckY + 0.52, p.z);
      scene.add(post);
    }
  }

  // BLACK STEEL X-BRACED SUPPORT TRUSS COLUMNS under Skywalk
  const pierCount = 13;
  for (let k = 0; k < pierCount; k++) {
    const t = k / (pierCount - 1);
    const p = skywalkCurve.getPointAt(t);
    const tan = skywalkCurve.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();

    const pierGroup = new THREE.Group();
    pierGroup.position.set(p.x, 0, p.z);
    pierGroup.rotation.y = Math.atan2(tan.x, tan.z);

    // Two vertical black steel columns
    for (const sx of [-0.95, 0.95]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, deckY - 0.12, 0.18), blackSteelMat);
      col.position.set(sx, (deckY - 0.12) / 2, 0);
      col.castShadow = castShadow;
      pierGroup.add(col);
      // Concrete footing pad flush with ground
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.45), curbMat);
      pad.position.set(sx, 0.09, 0);
      pierGroup.add(pad);
    }
    // Cross-beam under deck
    const beam = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.16, 0.2), blackSteelMat);
    beam.position.set(0, deckY - 0.22, 0);
    pierGroup.add(beam);

    // Diagonal X-brace bars (distinctive visual signature from Map 2!)
    for (const dir of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 0.08), blackSteelMat);
      brace.position.set(0, deckY * 0.48, 0);
      brace.rotation.z = dir * 0.78;
      pierGroup.add(brace);
    }
    // Suppress unused right ref warning cleanly
    void right;
    scene.add(pierGroup);
  }

  // Helper to build a detailed octagonal elevated viewing platform (จุดชมวิว) at either end of the Skywalk
  const addViewingPlatform = (
    cx: number,
    cz: number,
    radius: number,
    openAngleRad: number,
    benchAngleRad: number,
    locationId: string
  ) => {
    const platGroup = new THREE.Group();
    platGroup.position.set(cx, 0, cz);
    scene.add(platGroup);

    const sides = 8;
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.3, sides), deckMat);
    slab.position.y = deckY - 0.15;
    slab.rotation.y = Math.PI / sides;
    slab.castShadow = castShadow;
    slab.receiveShadow = true;
    platGroup.add(slab);
    interactiveTargets.push({ mesh: slab, locationId });

    // Subtle underside edge rim
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.05, radius + 0.05, 0.12, sides), deckEdgeMat);
    rim.position.y = deckY - 0.28;
    rim.rotation.y = Math.PI / sides;
    platGroup.add(rim);

    // Build corner vertices for posts, railings & black steel support columns
    const railR = radius - 0.14;
    const colR = radius - 0.42;
    const corners: { x: number; z: number; ang: number }[] = [];
    for (let i = 0; i < sides; i++) {
      const ang = (i / sides) * Math.PI * 2 + Math.PI / sides;
      corners.push({ x: Math.cos(ang) * railR, z: Math.sin(ang) * railR, ang });
    }

    const angleDiff = (a: number, b: number) => {
      let d = a - b;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      return Math.abs(d);
    };

    // Vertical red railing posts & top/mid horizontal red rail bars (leave opening facing the Skywalk!)
    for (let i = 0; i < sides; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % sides];
      const midAng = Math.atan2((a.z + b.z) * 0.5, (a.x + b.x) * 0.5);
      const isOpen = angleDiff(midAng, openAngleRad) < 0.72;

      if (!isOpen) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.09), redRailMat);
        post.position.set(a.x, deckY + 0.52, a.z);
        platGroup.add(post);

        const va = new THREE.Vector3(a.x, deckY + 1.0, a.z);
        const vb = new THREE.Vector3(b.x, deckY + 1.0, b.z);
        const segLen = va.distanceTo(vb);

        const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, segLen), redRailMat);
        topBar.position.copy(va).add(vb).multiplyScalar(0.5);
        topBar.lookAt(cx + vb.x, vb.y, cz + vb.z);
        platGroup.add(topBar);

        const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, segLen), redRailMat);
        midBar.position.set((a.x + b.x) * 0.5, deckY + 0.56, (a.z + b.z) * 0.5);
        midBar.lookAt(cx + b.x, deckY + 0.56, cz + b.z);
        platGroup.add(midBar);
      }

      // Every other corner gets a sturdy black steel support column with concrete footing pad
      if (i % 2 === 0) {
        const colX = Math.cos(a.ang) * colR;
        const colZ = Math.sin(a.ang) * colR;
        const col = new THREE.Mesh(new THREE.BoxGeometry(0.18, deckY - 0.14, 0.18), blackSteelMat);
        col.position.set(colX, (deckY - 0.14) / 2, colZ);
        col.castShadow = castShadow;
        platGroup.add(col);

        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), curbMat);
        pad.position.set(colX, 0.09, colZ);
        platGroup.add(pad);
      }

      // Warm night glow bollards on alternating outer corners
      if (!isOpen && i % 2 === 1) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skywalkGlowMat);
        bulb.position.set(a.x, deckY + 1.12, a.z);
        platGroup.add(bulb);
      }
    }

    // Center X-braced cross beams connecting steel columns under the viewing deck
    for (const rotY of [0, Math.PI / 2]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(colR * 2, 0.15, 0.15), blackSteelMat);
      beam.position.y = deckY - 0.34;
      beam.rotation.y = rotY;
      platGroup.add(beam);
    }

    // Cozy wooden/white viewing bench facing outward
    const benchMat = new THREE.MeshStandardMaterial({ color: 0xc28a58, roughness: 0.72 });
    const benchGroup = new THREE.Group();
    const bR = radius * 0.44;
    benchGroup.position.set(Math.cos(benchAngleRad) * bR, deckY, Math.sin(benchAngleRad) * bR);
    benchGroup.rotation.y = -benchAngleRad + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.09, 0.46), benchMat);
    seat.position.y = 0.46;
    seat.castShadow = castShadow;
    benchGroup.add(seat);
    for (const lx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.36), blackSteelMat);
      leg.position.set(lx, 0.225, 0);
      benchGroup.add(leg);
    }
    platGroup.add(benchGroup);
  };

  // Left-end viewing platform (จุดชมวิวฝั่งซ้าย) — open toward SE connecting Skywalk
  addViewingPlatform(-25.4, 15.6, 2.05, Math.atan2(0.8, 0.6), Math.atan2(-0.4, -0.9), 'skywalk');

  // Right-end viewing platform (จุดชมวิวฝั่งขวา) — open toward NW connecting Skywalk
  addViewingPlatform(24.2, 22.4, 2.25, Math.atan2(-0.3, -1.0), Math.atan2(0.55, 0.85), 'viewpoint');

  // Short connecting bridge slab linking the Skywalk smoothly straight into the Relaxation Pavilion opening
  const pavBridge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 2.2), deckMat);
  pavBridge.position.set(18.9, deckY - 0.16, 20.1);
  pavBridge.castShadow = castShadow;
  pavBridge.receiveShadow = true;
  scene.add(pavBridge);

  // Subtle curved glowing bollards along Skywalk deck at night
  for (let b = 6; b <= swSegs - 6; b += 12) {
    const p = outerRailPts[b];
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), skywalkGlowMat);
    bulb.position.set(p.x, deckY + 1.12, p.z);
    scene.add(bulb);
  }

  // =========================================================================
  // 9. EXACTLY 6 LARGE TAMARIND TREES — ON THE INNER (LAWN) SIDE OF SKYWALK
  // =========================================================================
  const tamarindTs = [0.18, 0.30, 0.42, 0.54, 0.65, 0.76];
  tamarindTs.forEach((t, idx) => {
    const p = skywalkCurve.getPointAt(t);
    const tan = skywalkCurve.getTangentAt(t).normalize();
    // Normal pointing inward toward lawn center (0, 0, 12)
    const right = new THREE.Vector3().crossVectors(tan, up).normalize();
    const inward = new THREE.Vector3(-p.x, 0, 12 - p.z).normalize();
    const dir = right.dot(inward) > 0 ? right : right.negate();

    const treePos = p.clone().addScaledVector(dir, 2.95);
    const scale = 0.92 + (idx % 2 === 0 ? 0.08 : -0.02);
    const tamarind = createTamarindTree(scale, isSoftwareGl, 700 + idx * 31);
    tamarind.position.set(treePos.x, 0.02, treePos.z);
    tamarind.name = `TamarindTree_${idx + 1}`;
    scene.add(tamarind);
    swayTrees.push({ group: tamarind, phase: idx * 1.15, amp: 0.012 });
  });

  // =========================================================================
  // 10. RIGHT-WING GARDEN MOUND, PALMS & "@SESAO LOEI-NONGBUALAMPHU" 3D SIGN
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'RightWingGarden';
  scene.add(gardenGroup);

  // Lush raised green garden bed right in front of the blue mountain mural
  const moundMat = new THREE.MeshStandardMaterial({
    color: 0x6ebd3d,
    roughness: 0.9,
    flatShading: true,
  });
  const mound = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.48, 3.8), moundMat);
  mound.position.set(14.5, 0.24, 7.1);
  mound.receiveShadow = true;
  gardenGroup.add(mound);
  interactiveTargets.push({ mesh: mound, locationId: 'garden' });

  // Soft curved mound front edge (north side of road at z=9.6!)
  const moundEdge = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.3, 0.46, 16), moundMat);
  moundEdge.scale.set(2.8, 1, 0.85);
  moundEdge.position.set(14.5, 0.23, 7.5);
  moundEdge.receiveShadow = true;
  gardenGroup.add(moundEdge);

  // White raised lettering "@SESAO LOEI-NONGBUALAMPHU" mounted cleanly north of the connecting road!
  const sesaoMat = new THREE.MeshStandardMaterial({
    map: textures.sesaoLetters,
    transparent: true,
    alphaTest: 0.12,
    roughness: 0.35,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: 0.08,
  });
  const sesaoPlane = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.32), sesaoMat);
  sesaoPlane.position.set(15.2, 1.0, 8.92);
  sesaoPlane.rotation.y = -0.1;
  gardenGroup.add(sesaoPlane);
  // Subtle thick shadow-backed clone for crisp 3D depth look
  const sesaoBack = new THREE.Mesh(new THREE.PlaneGeometry(10.6, 1.32), new THREE.MeshBasicMaterial({
    map: textures.sesaoLetters,
    color: 0x1e4d23,
    transparent: true,
    alphaTest: 0.12,
    opacity: 0.55,
  }));
  sesaoBack.position.set(15.2, 0.98, 8.84);
  sesaoBack.rotation.y = -0.1;
  gardenGroup.add(sesaoBack);

  // 4 Tall graceful palm trees framing the blue mountain mural!
  const palmPositions: [number, number, number][] = [
    [10.2, 6.7, 6.2],
    [13.4, 6.6, 6.8],
    [16.8, 6.8, 6.4],
    [20.2, 6.6, 6.0],
  ];
  palmPositions.forEach(([px, pz, ph], idx) => {
    const palm = createPalmTree(ph, isSoftwareGl, 900 + idx * 17);
    palm.position.set(px, 0.42, pz);
    gardenGroup.add(palm);
    swayTrees.push({ group: palm, phase: idx * 1.4, amp: 0.018 });
  });

  // Colorful pink & yellow flowering shrubs in the right garden mound
  const gardenShrubs: [number, number, number, number | null, number][] = [
    [9.4, 7.6, 0x3f9638, 0xf279b1, 0.92],
    [11.4, 7.8, 0x4ca83c, 0xf7d046, 0.82],
    [19.2, 7.7, 0x3a8c32, 0xf279b1, 0.98],
    [21.0, 7.0, 0x4ea83c, 0xff8bb7, 1.05],
    [15.4, 7.4, 0x469c39, 0xf5c842, 0.75],
  ];
  gardenShrubs.forEach(([sx, sz, col, fCol, sc], i) => {
    const sh = createShrub(col, fCol, sc, 1100 + i * 23);
    sh.position.set(sx, 0.42, sz);
    gardenGroup.add(sh);
  });

  // =========================================================================
  // 11. SURROUNDING TREES, FLOWERING BUSHES & GARDEN ACCENTS
  // =========================================================================
  const normalGreens = [0x3d9437, 0x4ea93f, 0x64bc45, 0x347f30];
  const yellowBlossoms = [0xf2c92b, 0xffdc47, 0xe8b620, 0x9bd138];
  const pinkBlossoms = [0xf085b2, 0xf7a4c7, 0xe66ca0, 0x73c04a];

  // Key framing trees carefully positioned to mirror Map 2 WITHOUT blocking hero buildings
  const featuredTrees: { x: number; z: number; s: number; colors: number[]; seed: number }[] = [
    // Left yellow golden trumpet tree (iconic bottom-left foreground of Map 2!)
    { x: -25.8, z: 22.8, s: 1.25, colors: yellowBlossoms, seed: 1201 },
    // Left lush shade trees kept clear of the Buddha Shrine at (-25.4, -3.4)
    { x: -20.2, z: -0.6, s: 1.08, colors: normalGreens, seed: 1202 },
    { x: -24.2, z: 11.5, s: 1.12, colors: normalGreens, seed: 1203 },
    { x: -20.8, z: 13.8, s: 0.92, colors: pinkBlossoms, seed: 1204 },
    // Trees framing flagpole/entrance plaza (kept compact like Photo 1 & Map 2!)
    { x: -4.2, z: -0.6, s: 0.82, colors: normalGreens, seed: 1205 },
    { x: 5.8, z: -0.5, s: 1.05, colors: normalGreens, seed: 1206 },
    // Right side framing behind pavilion & outer east road (clear of z=11.4 road & right viewing platform!)
    { x: 35.6, z: 21.6, s: 1.16, colors: normalGreens, seed: 1207 },
    { x: 31.4, z: 26.8, s: 1.04, colors: normalGreens, seed: 1208 },
    { x: 31.2, z: 2.0, s: 1.28, colors: normalGreens, seed: 1209 },
    { x: 25.4, z: -10.5, s: 1.15, colors: yellowBlossoms, seed: 1210 },
    // Rear perimeter lush grove around rear building & behind carport
    { x: -26.5, z: -31.5, s: 1.32, colors: normalGreens, seed: 1211 },
    { x: -20.5, z: -35.8, s: 1.22, colors: normalGreens, seed: 1212 },
    { x: -2.8, z: -34.5, s: 1.28, colors: normalGreens, seed: 1213 },
    { x: 5.5, z: -31.2, s: 1.35, colors: normalGreens, seed: 1214 },
    { x: 15.2, z: -28.8, s: 1.28, colors: pinkBlossoms, seed: 1215 },
    { x: 22.5, z: -24.5, s: 1.18, colors: normalGreens, seed: 1216 },
    { x: -33.2, z: -6.5, s: 1.42, colors: normalGreens, seed: 1217 },
    { x: -34.0, z: 6.5, s: 1.28, colors: normalGreens, seed: 1218 },
  ];

  featuredTrees.forEach((ft, idx) => {
    const t = createBroadleafTree(ft.s, ft.colors, isSoftwareGl, ft.seed);
    t.position.set(ft.x, 0, ft.z);
    scene.add(t);
    swayTrees.push({ group: t, phase: idx * 0.8 + 0.5, amp: 0.01 });
  });

  // Scatter background woodland trees smoothly along distant foothills using deterministic loop
  const randBg = seededRand(2026);
  for (let i = 0; i < 42; i++) {
    const ang = Math.PI * (0.98 + randBg() * 1.04); // behind compound arc
    const dist = 42 + randBg() * 24;
    const x = Math.cos(ang) * dist;
    const z = Math.sin(ang) * dist - 6;
    const colSet = i % 9 === 0 ? yellowBlossoms : i % 11 === 0 ? pinkBlossoms : normalGreens;
    const tree = createBroadleafTree(0.95 + randBg() * 0.75, colSet, isSoftwareGl, 3000 + i);
    tree.position.set(x, 0, z);
    scene.add(tree);
  }

  // Scattered front lawn ornamental shrubs & flowers
  const lawnShrubs: [number, number, number | null, number][] = [
    [-5.8, 13.8, 0xf7cf48, 0.85],
    [3.5, 14.5, 0xf085b2, 0.82],
    [7.2, 13.5, 0xffffff, 0.72],
    [-1.2, 15.8, 0xf7cf48, 0.76],
    [11.0, 14.8, 0xff8c66, 0.85],
    [-22.2, 20.4, 0xf085b2, 0.92],
    [-8.0, 21.8, 0xf7cf48, 0.7],
    [5.8, 22.0, 0xf085b2, 0.72],
    [-16.5, 22.2, 0xffffff, 0.65],
    [19.2, 24.8, 0xf7cf48, 0.84],
    [18.2, 26.2, 0xf085b2, 0.82],
    [-12.2, 28.0, 0xf7cf48, 0.75],
    [1.8, 28.8, 0xf085b2, 0.7],
  ];
  lawnShrubs.forEach(([x, z, fc, sc], idx) => {
    const sh = createShrub(idx % 2 === 0 ? 0x459e38 : 0x56b242, fc, sc, 1500 + idx * 19);
    sh.position.set(x, 0.02, z);
    scene.add(sh);
  });

  // =========================================================================
  // 12. STREET LAMP POSTS & GARDEN BOLLARDS (Glow warmly at night!)
  // =========================================================================
  const lampPostMat = new THREE.MeshStandardMaterial({ color: 0x2f353d, roughness: 0.45, metalness: 0.72 });
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff4d4,
    emissive: new THREE.Color(0xffc966),
    emissiveIntensity: 0.1,
    roughness: 0.18,
  });
  lampBulbMaterials.push(lampBulbMat);

  const lampCoords: [number, number][] = [
    [-24.2, 19.5],
    [-12.0, 27.6],
    [0.0, 28.8],
    [12.2, 25.8],
    [27.0, 15.8],
    [22.6, 5.2],
    [-25.5, 4.5],
    [-24.8, -10.0],
    [16.5, -19.8],
  ];
  lampCoords.forEach(([lx, lz], idx) => {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 8), lampPostMat);
    poleL.position.y = 2.1;
    poleL.castShadow = castShadow;
    lg.add(poleL);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.07, 0.07), lampPostMat);
    arm.position.set(0.28, 4.18, 0);
    lg.add(arm);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), lampBulbMat);
    globe.position.set(0.55, 4.12, 0);
    lg.add(globe);
    scene.add(lg);

    // Add real PointLight on key foreground lamps so night mode casts warm pools!
    if (idx === 1 || idx === 2 || idx === 4 || idx === 6) {
      const pl = new THREE.PointLight(0xffcb74, 0, 18, 1.5);
      pl.position.set(lx + 0.5, 4.0, lz);
      scene.add(pl);
      siteLights.push(pl);
    }
  });

  // =========================================================================
  // 13. CUTE ANIMATED 3D STAFF CHARACTERS (Walking & Relaxing!)
  // =========================================================================
  const shirtColors = [0xffffff, 0xeef5ff, 0xfdf2e9, 0x3b82c4, 0xf7e6a3];
  const pantsColors = [0x1f2f46, 0x2c3645, 0x3a2e2a];
  const hairColors = [0x1d1a1a, 0x3b2820, 0x2a2321];

  // 4 Staff strolling peacefully along the curved elevated Skywalk
  for (let i = 0; i < 4; i++) {
    const f = createStaffFigure(
      shirtColors[i % shirtColors.length],
      pantsColors[i % pantsColors.length],
      hairColors[i % hairColors.length],
      isSoftwareGl
    );
    scene.add(f.group);
    actors.push({
      ...f,
      mode: 'curve',
      curve: skywalkCurve,
      t: 0.14 + i * 0.22,
      speed: 0.022 + i * 0.004,
      dir: i % 2 === 0 ? 1 : -1,
      phase: i * 1.3,
      baseY: deckY,
    });
  }

  // 4 Staff walking along the concrete forecourt plaza (between parking, flagpole, entrance)
  const plazaWalks: [THREE.Vector3, THREE.Vector3][] = [
    [new THREE.Vector3(-12.5, 0.14, 2.2), new THREE.Vector3(-5.0, 0.14, 9.2)],
    [new THREE.Vector3(-10.8, 0.14, -0.5), new THREE.Vector3(-1.5, 0.14, 7.6)],
    [new THREE.Vector3(3.5, 0.14, 9.0), new THREE.Vector3(10.0, 0.14, 1.5)],
    [new THREE.Vector3(-18.0, 0.14, 9.8), new THREE.Vector3(-8.5, 0.14, 9.8)],
  ];
  plazaWalks.forEach(([start, end], i) => {
    const f = createStaffFigure(
      shirtColors[(i + 2) % shirtColors.length],
      pantsColors[(i + 1) % pantsColors.length],
      hairColors[i % hairColors.length],
      isSoftwareGl
    );
    scene.add(f.group);
    actors.push({
      ...f,
      mode: 'segment',
      start,
      end,
      t: 0.2 + i * 0.18,
      speed: 0.08 + i * 0.015,
      dir: i % 2 === 0 ? 1 : -1,
      phase: i * 1.8,
      baseY: 0.14,
    });
  });

  // 2 Staff sitting/relaxing at the pink marble table inside the Pavilion!
  const pavSeatedPositions: [number, number, number][] = [
    [20.2, deckY + 0.02, 15.45],
    [21.0, deckY + 0.02, 17.55],
  ];
  pavSeatedPositions.forEach(([sx, sy, sz], i) => {
    const f = createStaffFigure(i === 0 ? 0xffffff : 0x5ca4e8, 0x20314a, 0x1d1a1a, isSoftwareGl);
    f.group.position.set(sx, sy - 0.14, sz);
    f.group.rotation.y = i === 0 ? 0 : Math.PI;
    f.leftLeg.rotation.x = -Math.PI / 2.2;
    f.rightLeg.rotation.x = -Math.PI / 2.2;
    scene.add(f.group);
  });

  // =========================================================================
  // 14. DRIFTING LOW-POLY CLOUDS & NIGHT STARS
  // =========================================================================
  const randCloud = seededRand(888);
  for (let i = 0; i < 11; i++) {
    const cg = new THREE.Group();
    const cMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.94,
      flatShading: true,
    });
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const r = 2.6 + randCloud() * 2.2;
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), cMat);
      m.position.set((p - puffs / 2) * 3.1, randCloud() * 1.1, (randCloud() - 0.5) * 1.8);
      m.scale.set(1.25, 0.58, 0.92);
      cg.add(m);
    }
    const bx = -95 + i * 20 + (randCloud() - 0.5) * 8;
    const bz = -68 - randCloud() * 44;
    const by = 29 + randCloud() * 18;
    cg.position.set(bx, by, bz);
    scene.add(cg);
    clouds.push({ group: cg, speed: 1.0 + randCloud() * 0.9, baseX: bx, baseZ: bz, mat: cMat });
  }

  // Nighttime Starfield (fades in smoothly when nightFactor > 0)
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  const randStar = seededRand(4242);
  for (let i = 0; i < starCount; i++) {
    const theta = randStar() * Math.PI * 2;
    const phi = randStar() * Math.PI * 0.44;
    const r = 165;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r + 10;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: 0xffffff,
    size: 1.35,
    transparent: true,
    opacity: 0.0,
    sizeAttenuation: true,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  return {
    flagMesh,
    flagBasePos,
    swayTrees,
    clouds,
    actors,
    lampBulbMaterials,
    skywalkGlowMaterials,
    siteLights,
    carHeadlightMaterials,
    carTaillightMaterials,
    mountainMaterials,
    interactiveTargets,
    stars,
    skywalkCurve,
  };
}
