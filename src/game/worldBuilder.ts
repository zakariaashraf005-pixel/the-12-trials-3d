import * as THREE from 'three';
import { createCentralObelisk, createHarbourArch, createObservatoryDome } from './models';
import type { ProceduralTextureSet } from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface WorldBuildResult {
  colliders: ColliderBox[];
  obeliskHalo: THREE.Mesh;
  waterMesh: THREE.Mesh;
  windowMaterials: THREE.MeshStandardMaterial[];
  lampBulbMat: THREE.MeshStandardMaterial;
  roadCoords: number[];
  worldBounds: { minX: number; maxX: number; minZ: number; maxZ: number };
}

// Primary road grid coordinates in Meridian City
export const ROAD_X = [-112, -56, 0, 56, 112];
export const ROAD_Z = [-158, -112, -56, 0, 56, 104];
const ROAD_WIDTH = 14.5;

export function buildMeridianCity(
  scene: THREE.Scene,
  textures: ProceduralTextureSet
): WorldBuildResult {
  const colliders: ColliderBox[] = [];
  const cityGroup = new THREE.Group();
  scene.add(cityGroup);

  // 1. Extended natural ground plane (extends far past playable zone into horizon fog)
  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x1a2634,
    roughness: 0.92,
    metalness: 0.04,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), terrainMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.04;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // 2. Urban concrete slab covering Meridian City island
  const islandSlab = new THREE.Mesh(
    new THREE.BoxGeometry(286, 0.3, 326),
    new THREE.MeshStandardMaterial({
      color: 0x263140,
      roughness: 0.85,
      metalness: 0.08,
    })
  );
  islandSlab.position.set(0, -0.15, -24);
  islandSlab.receiveShadow = true;
  cityGroup.add(islandSlab);

  // 3. Coastal Ocean Bay to the South (+Z > 136) and outer coastlines
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0c3554,
    metalness: 0.62,
    roughness: 0.24,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(1400, 420), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.position.set(0, -0.42, 340);
  cityGroup.add(waterMesh);

  // Seawall promenade rail along the southern harbour
  const seawallMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.72,
    metalness: 0.15,
  });
  const seawall = new THREE.Mesh(new THREE.BoxGeometry(292, 1.4, 2.2), seawallMat);
  seawall.position.set(0, 0.55, 134);
  seawall.castShadow = true;
  seawall.receiveShadow = true;
  cityGroup.add(seawall);

  // 4. Road network (offset Y=+0.02 so zero Z-fighting)
  const makeRoadMat = (repeatX: number, repeatY: number) => {
    const tex = textures.asphaltMap.clone();
    tex.needsUpdate = true;
    tex.repeat.set(repeatX, repeatY);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.84,
      metalness: 0.06,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  };

  // North-South Avenues
  const nsLen = 290;
  const nsRoadMat = makeRoadMat(1, 20);
  for (const rx of ROAD_X) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, nsLen), nsRoadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(rx, 0.02, -26);
    road.receiveShadow = true;
    cityGroup.add(road);
  }

  // East-West Boulevards
  const ewLen = 256;
  const ewRoadMat = makeRoadMat(1, 18);
  for (const rz of ROAD_Z) {
    const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH, ewLen), ewRoadMat);
    road.rotation.x = -Math.PI / 2;
    road.rotation.z = Math.PI / 2;
    road.position.set(0, 0.035, rz);
    road.receiveShadow = true;
    cityGroup.add(road);
  }

  // Central Meridian Plaza roundabout tiles
  const plaza = new THREE.Mesh(
    new THREE.CylinderGeometry(24, 24.4, 0.08, 32),
    new THREE.MeshStandardMaterial({
      map: textures.plazaTileMap,
      roughness: 0.65,
      metalness: 0.14,
    })
  );
  plaza.position.set(0, 0.04, 0);
  plaza.receiveShadow = true;
  cityGroup.add(plaza);

  // 5. Landmarks
  const { group: obelisk, halo: obeliskHalo } = createCentralObelisk();
  obelisk.position.set(0, 0.05, 0);
  cityGroup.add(obelisk);
  colliders.push({ minX: -7.5, maxX: 7.5, minZ: -7.5, maxZ: 7.5 });

  const harbourArch = createHarbourArch();
  harbourArch.position.set(0, 0, 118);
  cityGroup.add(harbourArch);
  colliders.push({ minX: -12, maxX: -9, minZ: 116, maxZ: 120 });
  colliders.push({ minX: 9, maxX: 12, minZ: 116, maxZ: 120 });

  const observatory = createObservatoryDome();
  observatory.position.set(0, 0, -182);
  cityGroup.add(observatory);
  colliders.push({ minX: -16, maxX: 16, minZ: -198, maxZ: -166 });

  // 6. City blocks & procedural PBR buildings
  const matGlass = new THREE.MeshStandardMaterial({
    map: textures.facadeGlassMap,
    emissive: 0x38bdf8,
    emissiveMap: textures.facadeGlassMap,
    emissiveIntensity: 0.32,
    roughness: 0.25,
    metalness: 0.62,
  });
  const matWarm = new THREE.MeshStandardMaterial({
    map: textures.facadeWarmMap,
    emissive: 0xf59e0b,
    emissiveMap: textures.facadeWarmMap,
    emissiveIntensity: 0.28,
    roughness: 0.65,
    metalness: 0.18,
  });
  const matDark = new THREE.MeshStandardMaterial({
    map: textures.facadeDarkMap,
    emissive: 0xfbbf24,
    emissiveMap: textures.facadeDarkMap,
    emissiveIntensity: 0.26,
    roughness: 0.42,
    metalness: 0.48,
  });
  const rooftopMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.8,
    metalness: 0.25,
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({
    color: 0x3b485c,
    roughness: 0.78,
    metalness: 0.08,
  });
  const accentTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.82,
    roughness: 0.26,
  });

  const windowMaterials = [matGlass, matWarm, matDark];

  const pseudoRand = (s: number) => {
    const v = Math.sin(s * 12.9898 + 78.233) * 43758.5453;
    return v - Math.floor(v);
  };

  let blockSeed = 1;
  for (let ix = 0; ix < ROAD_X.length - 1; ix++) {
    for (let iz = 0; iz < ROAD_Z.length - 1; iz++) {
      blockSeed++;
      const x0 = ROAD_X[ix] + ROAD_WIDTH / 2 + 2.4;
      const x1 = ROAD_X[ix + 1] - ROAD_WIDTH / 2 - 2.4;
      const z0 = ROAD_Z[iz] + ROAD_WIDTH / 2 + 2.4;
      const z1 = ROAD_Z[iz + 1] - ROAD_WIDTH / 2 - 2.4;
      const bw = x1 - x0;
      const bd = z1 - z0;
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;

      // Sidewalk curb island
      const curb = new THREE.Mesh(new THREE.BoxGeometry(bw + 2.4, 0.26, bd + 2.4), sidewalkMat);
      curb.position.set(cx, 0.13, cz);
      curb.receiveShadow = true;
      cityGroup.add(curb);

      // Keep the two immediate central blocks as open scenic parks
      const distFromOrigin = Math.hypot(cx, cz);
      if (distFromOrigin < 44) {
        const lawn = new THREE.Mesh(
          new THREE.BoxGeometry(bw - 1.5, 0.12, bd - 1.5),
          new THREE.MeshStandardMaterial({ color: 0x1e4033, roughness: 0.92, metalness: 0.02 })
        );
        lawn.position.set(cx, 0.28, cz);
        lawn.receiveShadow = true;
        cityGroup.add(lawn);
        continue;
      }

      // District height & style tuning
      const isFinancial = cx > 25;
      const isOldQuarter = cx < -25 && cz < 40;
      const isHarbour = cz > 62;

      const subCount = isFinancial ? 2 : 3;
      for (let b = 0; b < subCount; b++) {
        const r1 = pseudoRand(blockSeed * 17 + b * 5);
        const r2 = pseudoRand(blockSeed * 29 + b * 11);
        const r3 = pseudoRand(blockSeed * 43 + b * 13);

        const slotW = (bw - 3) / subCount;
        const w = slotW * (0.72 + r1 * 0.22);
        const d = (bd - 4) * (0.55 + r2 * 0.38);

        let h = 14 + r3 * 18;
        if (isFinancial) h = 34 + r3 * 36;
        else if (isOldQuarter) h = 11 + r3 * 12;
        else if (isHarbour) h = 12 + r3 * 14;

        const bx = x0 + 1.5 + slotW * (b + 0.5);
        const bz = cz + (r1 - 0.5) * (bd - d - 3.5);

        const chosenMat = isFinancial
          ? r2 > 0.3
            ? matGlass
            : matDark
          : isOldQuarter
            ? matWarm
            : r2 > 0.5
              ? matDark
              : matGlass;

        const tower = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), chosenMat);
        tower.position.set(bx, h / 2 + 0.24, bz);
        tower.castShadow = true;
        tower.receiveShadow = true;
        cityGroup.add(tower);

        // Stepped crown / rooftop mechanical penthouse (secondary & accent silhouette)
        const crownH = 1.6 + r1 * 2.8;
        const crown = new THREE.Mesh(
          new THREE.BoxGeometry(w * 0.68, crownH, d * 0.68),
          rooftopMat
        );
        crown.position.set(bx, h + 0.24 + crownH / 2, bz);
        cityGroup.add(crown);

        if (isFinancial && r3 > 0.45) {
          const spire = new THREE.Mesh(
            new THREE.CylinderGeometry(0.12, 0.35, 8 + r1 * 8, 6),
            accentTrimMat
          );
          spire.position.set(bx, h + crownH + 4, bz);
          cityGroup.add(spire);
        }

        colliders.push({
          minX: bx - w / 2 - 0.35,
          maxX: bx + w / 2 + 0.35,
          minZ: bz - d / 2 - 0.35,
          maxZ: bz + d / 2 + 0.35,
        });
      }
    }
  }

  // 7. Instanced Streetlamps along primary boulevards
  const lampPositions: { x: number; z: number; rotY: number }[] = [];
  for (const rx of ROAD_X) {
    for (let z = -140; z <= 96; z += 28) {
      if (ROAD_Z.some((rz) => Math.abs(z - rz) < 11)) continue;
      lampPositions.push({ x: rx + ROAD_WIDTH / 2 + 0.9, z, rotY: Math.PI });
      lampPositions.push({ x: rx - ROAD_WIDTH / 2 - 0.9, z, rotY: 0 });
    }
  }

  const poleGeo = new THREE.CylinderGeometry(0.1, 0.15, 6.8, 8);
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.32,
  });
  const bulbGeo = new THREE.BoxGeometry(0.9, 0.16, 0.34);
  const lampBulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });

  const poleInst = new THREE.InstancedMesh(poleGeo, poleMat, lampPositions.length);
  const bulbInst = new THREE.InstancedMesh(bulbGeo, lampBulbMat, lampPositions.length);
  const dummy = new THREE.Object3D();

  lampPositions.forEach((lp, i) => {
    dummy.position.set(lp.x, 3.4, lp.z);
    dummy.rotation.set(0, lp.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);

    const armOffset = lp.rotY === 0 ? 0.45 : -0.45;
    dummy.position.set(lp.x + armOffset, 6.75, lp.z);
    dummy.updateMatrix();
    bulbInst.setMatrixAt(i, dummy.matrix);
  });
  poleInst.instanceMatrix.needsUpdate = true;
  bulbInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  bulbInst.computeBoundingSphere();
  cityGroup.add(poleInst, bulbInst);

  // 8. Instanced Stylized Multi-Part Trees (Central Parks + Perimeter Grooves + Waterfront)
  const treeCoords: { x: number; z: number; scale: number; tint: number }[] = [];
  // Waterfront promenade trees
  for (let x = -132; x <= 132; x += 16) {
    if (Math.abs(x) < 15) continue;
    treeCoords.push({
      x,
      z: 122 + (x % 3) * 1.2,
      scale: 0.9 + pseudoRand(x * 7) * 0.25,
      tint: pseudoRand(x * 13),
    });
  }
  // Central park groves
  const parkCorners = [
    [-28, -28],
    [28, -28],
    [-28, 28],
    [28, 28],
  ];
  for (const [px, pz] of parkCorners) {
    for (let k = 0; k < 5; k++) {
      const ox = (pseudoRand(px * 3 + k * 7) - 0.5) * 26;
      const oz = (pseudoRand(pz * 5 + k * 11) - 0.5) * 26;
      treeCoords.push({
        x: px + ox,
        z: pz + oz,
        scale: 0.85 + pseudoRand(k * 19 + px) * 0.3,
        tint: pseudoRand(k * 23 + pz),
      });
    }
  }
  // Natural outer groves framing North, West, and East edges
  for (let i = 0; i < 95; i++) {
    const r = pseudoRand(i * 31 + 3);
    const side = i % 3;
    let tx = 0;
    let tz = 0;
    if (side === 0) {
      // North hills
      tx = -190 + pseudoRand(i * 17) * 380;
      tz = -195 - pseudoRand(i * 23) * 48;
      if (Math.abs(tx) < 26) continue;
    } else if (side === 1) {
      // West border
      tx = -148 - pseudoRand(i * 19) * 52;
      tz = -180 + pseudoRand(i * 29) * 300;
    } else {
      // East border
      tx = 148 + pseudoRand(i * 37) * 52;
      tz = -180 + pseudoRand(i * 41) * 300;
    }
    treeCoords.push({ x: tx, z: tz, scale: 0.95 + r * 0.45, tint: pseudoRand(i * 53) });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.36, 3.2, 7);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.92 });
  const canopyGeo = new THREE.DodecahedronGeometry(2.15, 1);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopyInst = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  const colorHelper = new THREE.Color();

  treeCoords.forEach((tc, i) => {
    dummy.position.set(tc.x, 1.6 * tc.scale, tc.z);
    dummy.rotation.set(0, tc.tint * Math.PI * 2, 0);
    dummy.scale.set(tc.scale, tc.scale, tc.scale);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tc.x, 4.1 * tc.scale, tc.z);
    dummy.scale.set(tc.scale * 1.08, tc.scale * 1.18, tc.scale * 1.08);
    dummy.updateMatrix();
    canopyInst.setMatrixAt(i, dummy.matrix);

    colorHelper.setHSL(0.36 + tc.tint * 0.08, 0.42, 0.24 + tc.tint * 0.12);
    canopyInst.setColorAt(i, colorHelper);
  });
  trunkInst.instanceMatrix.needsUpdate = true;
  canopyInst.instanceMatrix.needsUpdate = true;
  if (canopyInst.instanceColor) canopyInst.instanceColor.needsUpdate = true;
  trunkInst.computeBoundingSphere();
  canopyInst.computeBoundingSphere();
  cityGroup.add(trunkInst, canopyInst);

  // 9. Distant Coastal Ridges & Mountains (natural outdoor horizon framing)
  const ridgeMat = new THREE.MeshStandardMaterial({
    color: 0x162133,
    roughness: 0.94,
    metalness: 0.05,
  });
  const ridgeDefs: [number, number, number, number][] = [
    [-260, -240, 88, 72],
    [-120, -280, 110, 88],
    [40, -295, 125, 96],
    [200, -260, 102, 78],
    [-285, -70, 95, 62],
    [-280, 75, 86, 54],
    [285, -55, 98, 66],
    [280, 85, 84, 48],
  ];
  for (const [rx, rz, rad, h] of ridgeDefs) {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), ridgeMat);
    hill.position.set(rx, h / 2 - 2, rz);
    hill.rotation.y = rx * 0.05;
    cityGroup.add(hill);
  }

  return {
    colliders,
    obeliskHalo,
    waterMesh,
    windowMaterials,
    lampBulbMat,
    roadCoords: ROAD_X,
    worldBounds: { minX: -136, maxX: 136, minZ: -176, maxZ: 128 },
  };
}
