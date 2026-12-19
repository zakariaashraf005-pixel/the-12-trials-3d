import * as THREE from 'three';
import type { PaintFinish, VehicleType } from '../types/game';

export interface VehicleRig {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Object3D[];
  paintMaterials: THREE.MeshPhysicalMaterial[];
  headlightMaterial: THREE.MeshStandardMaterial;
  taillightMaterial: THREE.MeshStandardMaterial;
  type: VehicleType;
}

export interface CharacterRig {
  group: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  torso: THREE.Group;
}

function makeContactShadow(
  shadowTex: THREE.Texture,
  width: number,
  length: number
): THREE.Mesh {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, length),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    })
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.03;
  return plane;
}

function makeWheel(
  radius: number,
  width: number,
  tireMat: THREE.Material,
  rimMat: THREE.Material
): THREE.Group {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, width, 18),
    tireMat
  );
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  wheel.add(tire);

  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.58, radius * 0.58, width + 0.02, 10),
    rimMat
  );
  rim.rotation.z = Math.PI / 2;
  wheel.add(rim);

  // Spoke bar so wheel spin is visibly legible
  const spoke = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.03, radius * 1.02, radius * 0.16),
    rimMat
  );
  wheel.add(spoke);

  return wheel;
}

export function createVehicleModel(
  type: VehicleType,
  paint: PaintFinish,
  shadowTex: THREE.Texture
): VehicleRig {
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(paint.hex),
    metalness: paint.metalness,
    roughness: paint.roughness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.12,
  });

  const darkMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.72,
    roughness: 0.36,
  });

  const matteTrim = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.15,
    roughness: 0.82,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.94,
    roughness: 0.14,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    metalness: 0.05,
    roughness: 0.9,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0b1526,
    metalness: 0.15,
    roughness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.84,
  });

  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  const wheels: THREE.Object3D[] = [];

  if (type === 'moto') {
    group.add(makeContactShadow(shadowTex, 1.35, 2.9));

    // Wheels (front & rear)
    const frontWheel = makeWheel(0.38, 0.2, tireMat, chromeMat);
    frontWheel.position.set(0, 0.38, -0.92);
    bodyGroup.add(frontWheel);
    wheels.push(frontWheel);

    const rearWheel = makeWheel(0.4, 0.26, tireMat, chromeMat);
    rearWheel.position.set(0, 0.4, 0.88);
    bodyGroup.add(rearWheel);
    wheels.push(rearWheel);

    // Lower engine block & swingarm
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.95), darkMetal);
    engine.position.set(0, 0.56, 0.04);
    engine.castShadow = true;
    bodyGroup.add(engine);

    // Sculpted fuel tank & nose fairing
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.38, 1.25), paintMat);
    tank.position.set(0, 0.92, -0.15);
    tank.rotation.x = 0.08;
    tank.castShadow = true;
    bodyGroup.add(tank);

    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.65), paintMat);
    nose.position.set(0, 0.96, -0.82);
    nose.rotation.x = 0.32;
    nose.castShadow = true;
    bodyGroup.add(nose);

    // Tinted windscreen
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.3, 0.32), glassMat);
    screen.position.set(0, 1.18, -0.78);
    screen.rotation.x = -0.55;
    bodyGroup.add(screen);

    // Front forks & handlebars
    const forkL = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.86, 8), chromeMat);
    forkL.position.set(-0.15, 0.72, -0.78);
    forkL.rotation.x = 0.34;
    bodyGroup.add(forkL);

    const forkR = forkL.clone();
    forkR.position.x = 0.15;
    bodyGroup.add(forkR);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.86, 8), darkMetal);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.12, -0.58);
    bodyGroup.add(handlebar);

    // Rider saddle & tail cowling
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.72), matteTrim);
    seat.position.set(0, 0.94, 0.55);
    bodyGroup.add(seat);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.55), paintMat);
    tail.position.set(0, 1.0, 0.95);
    tail.rotation.x = 0.18;
    bodyGroup.add(tail);

    // Twin chrome exhaust pipes
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 10), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.12;
    exhaust.position.set(0.28, 0.52, 0.65);
    bodyGroup.add(exhaust);

    // Headlight & taillight
    const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.08), headlightMat);
    headlight.position.set(0, 0.94, -1.14);
    bodyGroup.add(headlight);

    const taillight = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.08), taillightMat);
    taillight.position.set(0, 1.02, 1.22);
    bodyGroup.add(taillight);
  } else if (type === 'coupe') {
    group.add(makeContactShadow(shadowTex, 2.55, 5.1));

    // 4 wheels
    const wheelOffsets: [number, number, number][] = [
      [-1.02, 0.38, -1.42],
      [1.02, 0.38, -1.42],
      [-1.04, 0.4, 1.4],
      [1.04, 0.4, 1.4],
    ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const w = makeWheel(wy, 0.32, tireMat, chromeMat);
      w.position.set(wx, wy, wz);
      bodyGroup.add(w);
      wheels.push(w);
    }

    // Lower carbon skirt / splitter
    const underbody = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.24, 4.55), matteTrim);
    underbody.position.set(0, 0.36, 0);
    underbody.castShadow = true;
    bodyGroup.add(underbody);

    // Sculpted primary chassis
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.56, 4.42), paintMat);
    body.position.set(0, 0.72, 0.02);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyGroup.add(body);

    // Tapered front nose
    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.26, 1.55), paintMat);
    hood.position.set(0, 0.98, -1.25);
    hood.rotation.x = 0.08;
    hood.castShadow = true;
    bodyGroup.add(hood);

    // Sleek cabin canopy
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.54, 1.92), glassMat);
    cabin.position.set(0, 1.24, 0.2);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.1, 1.45), paintMat);
    roof.position.set(0, 1.52, 0.24);
    bodyGroup.add(roof);

    // Rear aerodynamic spoiler
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.08, 0.38), matteTrim);
    wing.position.set(0, 1.24, 2.02);
    wing.castShadow = true;
    bodyGroup.add(wing);

    const strutL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.26, 0.2), darkMetal);
    strutL.position.set(-0.62, 1.08, 2.0);
    bodyGroup.add(strutL);
    const strutR = strutL.clone();
    strutR.position.x = 0.62;
    bodyGroup.add(strutR);

    // Dual headlights & full-width rear LED lightbar
    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 0.1), headlightMat);
    hlL.position.set(-0.68, 0.82, -2.21);
    bodyGroup.add(hlL);
    const hlR = hlL.clone();
    hlR.position.x = 0.68;
    bodyGroup.add(hlR);

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.12, 0.08), taillightMat);
    tailBar.position.set(0, 0.86, 2.24);
    bodyGroup.add(tailBar);

    // Quad exhaust tips
    const pipeL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.22, 10), chromeMat);
    pipeL.rotation.x = Math.PI / 2;
    pipeL.position.set(-0.55, 0.34, 2.28);
    bodyGroup.add(pipeL);
    const pipeR = pipeL.clone();
    pipeR.position.x = 0.55;
    bodyGroup.add(pipeR);
  } else {
    // Aegis Rover (armored SUV)
    group.add(makeContactShadow(shadowTex, 2.8, 5.2));

    const wheelOffsets: [number, number, number][] = [
      [-1.12, 0.48, -1.52],
      [1.12, 0.48, -1.52],
      [-1.12, 0.48, 1.48],
      [1.12, 0.48, 1.48],
    ];
    for (const [wx, wy, wz] of wheelOffsets) {
      const w = makeWheel(0.48, 0.38, tireMat, darkMetal);
      w.position.set(wx, wy, wz);
      bodyGroup.add(w);
      wheels.push(w);
    }

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 4.65), matteTrim);
    chassis.position.set(0, 0.56, 0);
    chassis.castShadow = true;
    bodyGroup.add(chassis);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.78, 4.55), paintMat);
    hull.position.set(0, 1.06, 0.02);
    hull.castShadow = true;
    bodyGroup.add(hull);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.72, 2.75), glassMat);
    cabin.position.set(0, 1.76, 0.42);
    cabin.castShadow = true;
    bodyGroup.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.14, 2.82), paintMat);
    roof.position.set(0, 2.16, 0.42);
    bodyGroup.add(roof);

    // Roof utility rack & LED lightbar
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.1, 2.2), darkMetal);
    rack.position.set(0, 2.28, 0.52);
    bodyGroup.add(rack);

    const lightbar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.14), headlightMat);
    lightbar.position.set(0, 2.28, -0.78);
    bodyGroup.add(lightbar);

    // Front bullbar
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.36, 0.16), darkMetal);
    bullbar.position.set(0, 0.92, -2.36);
    bodyGroup.add(bullbar);

    // Rear mounted spare wheel
    const spare = makeWheel(0.42, 0.28, tireMat, darkMetal);
    spare.rotation.y = Math.PI / 2;
    spare.position.set(0, 1.2, 2.38);
    bodyGroup.add(spare);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.1), headlightMat);
    hlL.position.set(-0.74, 1.08, -2.28);
    bodyGroup.add(hlL);
    const hlR = hlL.clone();
    hlR.position.x = 0.74;
    bodyGroup.add(hlR);

    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.1), taillightMat);
    tlL.position.set(-0.88, 1.18, 2.3);
    bodyGroup.add(tlL);
    const tlR = tlL.clone();
    tlR.position.x = 0.88;
    bodyGroup.add(tlR);
  }

  return {
    group,
    bodyGroup,
    wheels,
    paintMaterials: [paintMat],
    headlightMaterial: headlightMat,
    taillightMaterial: taillightMat,
    type,
  };
}

export function createCharacterModel(shadowTex: THREE.Texture): CharacterRig {
  const group = new THREE.Group();
  group.add(makeContactShadow(shadowTex, 1.0, 1.0));

  const jacketMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.25,
    roughness: 0.55,
  });
  const suitMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.15,
    roughness: 0.75,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.3,
    roughness: 0.5,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.2,
    metalness: 0.9,
    roughness: 0.1,
  });

  // Legs pivoted at hip
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.15, 0.82, 0);
  const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.22), suitMat);
  legMeshL.position.y = -0.31;
  legMeshL.castShadow = true;
  leftLeg.add(legMeshL);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.3), bootMat);
  bootL.position.set(0, -0.71, -0.04);
  leftLeg.add(bootL);
  group.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.15, 0.82, 0);
  const legMeshR = legMeshL.clone();
  rightLeg.add(legMeshR);
  const bootR = bootL.clone();
  rightLeg.add(bootR);
  group.add(rightLeg);

  // Torso group
  const torso = new THREE.Group();
  torso.position.set(0, 0.84, 0);
  group.add(torso);

  const chest = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.3), jacketMat);
  chest.position.y = 0.32;
  chest.castShadow = true;
  torso.add(chest);

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.16), bootMat);
  pack.position.set(0, 0.34, 0.21);
  torso.add(pack);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.34), suitMat);
  head.position.set(0, 0.82, 0);
  head.castShadow = true;
  torso.add(head);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.08), visorMat);
  visor.position.set(0, 0.84, -0.15);
  torso.add(visor);

  // Arms pivoted at shoulder
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.36, 0.56, 0);
  const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.54, 0.18), jacketMat);
  armMeshL.position.y = -0.24;
  armMeshL.castShadow = true;
  leftArm.add(armMeshL);
  torso.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.36, 0.56, 0);
  const armMeshR = armMeshL.clone();
  rightArm.add(armMeshR);
  torso.add(rightArm);

  return { group, leftLeg, rightLeg, leftArm, rightArm, torso };
}

export function createCentralObelisk(): { group: THREE.Group; halo: THREE.Mesh } {
  const group = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.2,
    roughness: 0.65,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.9,
    roughness: 0.18,
    emissive: 0x78350f,
    emissiveIntensity: 0.35,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.5,
  });

  // Stepped pedestal
  const base1 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 8.2, 0.8, 8), stoneMat);
  base1.position.y = 0.4;
  base1.receiveShadow = true;
  group.add(base1);

  const base2 = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.8, 1.0, 8), stoneMat);
  base2.position.y = 1.3;
  base2.castShadow = true;
  base2.receiveShadow = true;
  group.add(base2);

  // Tapered obelisk tower
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 2.4, 24, 4), stoneMat);
  shaft.position.y = 13.8;
  shaft.rotation.y = Math.PI / 4;
  shaft.castShadow = true;
  group.add(shaft);

  // Brass ribs
  const trimRing1 = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.6, 8), goldMat);
  trimRing1.position.y = 6.5;
  group.add(trimRing1);

  const trimRing2 = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.5, 8), goldMat);
  trimRing2.position.y = 16.5;
  group.add(trimRing2);

  // Pyramidion apex
  const apex = new THREE.Mesh(new THREE.ConeGeometry(1.55, 3.8, 4), goldMat);
  apex.position.y = 27.7;
  apex.rotation.y = Math.PI / 4;
  group.add(apex);

  // Rotating orbital halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.18, 12, 48), coreMat);
  halo.position.y = 22.5;
  group.add(halo);

  return { group, halo };
}

export function createObservatoryDome(): THREE.Group {
  const group = new THREE.Group();
  const concrete = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.2,
    roughness: 0.7,
  });
  const domeMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.72,
    roughness: 0.25,
    clearcoat: 0.8,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.85,
    roughness: 0.25,
  });

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(14, 16, 4, 16), concrete);
  plinth.position.y = 2;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  group.add(plinth);

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 11.2, 7.5, 20), concrete);
  drum.position.y = 7.75;
  drum.castShadow = true;
  group.add(drum);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(10.6, 0.35, 10, 32), goldTrim);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 11.5;
  group.add(ring);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(10.4, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat
  );
  dome.position.y = 11.5;
  dome.castShadow = true;
  group.add(dome);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(2.2, 8.2, 11.2), new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.5,
    roughness: 0.3,
  }));
  slit.position.set(0, 15.8, 3.2);
  group.add(slit);

  return group;
}

export function createHarbourArch(): THREE.Group {
  const group = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.25,
    roughness: 0.65,
  });
  const brass = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    metalness: 0.88,
    roughness: 0.22,
  });

  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13, 3.2), stone);
  pillarL.position.set(-10.5, 6.5, 0);
  pillarL.castShadow = true;
  group.add(pillarL);

  const pillarR = pillarL.clone();
  pillarR.position.x = 10.5;
  group.add(pillarR);

  const span = new THREE.Mesh(new THREE.BoxGeometry(24.5, 2.4, 3.6), stone);
  span.position.set(0, 13.8, 0);
  span.castShadow = true;
  group.add(span);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(24.8, 0.45, 3.8), brass);
  crest.position.set(0, 15.2, 0);
  group.add(crest);

  return group;
}
