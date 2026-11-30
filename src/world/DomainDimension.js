import * as THREE from 'three';
import * as CANNON from 'cannon-es';

export class DomainDimension {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.group = new THREE.Group();
    this.group.visible = false;
    this.scene.add(this.group);

    this.activeZone = null;
    this.exhibitStations = [];
    this.animatedProps = [];
    this.particles = [];
    this.threatCubes = [];
    this.bodies = [];
  }

  enter(zone) {
    this.clear();
    this.activeZone = zone;
    this.group.visible = true;

    if (zone.id === 'strisethu') {
      this.buildWellnessGardenWorld(zone);
    } else if (zone.id === 'ai-safety') {
      this.buildAegisSecurityVault(zone);
    } else if (zone.id === 'multi-agent') {
      this.buildTerracedObservatory(zone);
    } else {
      this.buildSkyTempleColonnade(zone);
    }

    this.buildExitPortal();
  }

  // =========================================================================
  // 1. STRISETHU.IN: Lush Botanical Garden, Wooden Pergola Shrines & Gazebo
  // =========================================================================
  buildWellnessGardenWorld(zone) {
    this.scene.background = new THREE.Color(0xffe4e6);
    this.scene.fog = new THREE.FogExp2(0xffedd5, 0.009);

    // Rich layered garden terrain: soft moss grass + warm sandstone walkways + sunken koi stream
    const grassFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(27, 26, 0.8, 48),
      new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.88 })
    );
    grassFloor.position.y = -0.4;
    grassFloor.receiveShadow = true;

    // Cross-shaped warm cream flagstone garden walkways
    const walkMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });
    const walkNS = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 36), walkMat);
    walkNS.position.set(0, 0.03, -4);
    walkNS.receiveShadow = true;

    const walkEW = new THREE.Mesh(new THREE.BoxGeometry(28, 0.06, 3.8), walkMat);
    walkEW.position.set(0, 0.03, -12);
    walkEW.receiveShadow = true;

    this.group.add(grassFloor, walkNS, walkEW);

    // Ornate Central Garden Gazebo & Lotus Koi Pond at (0, 0, -12)
    const pondWater = new THREE.Mesh(
      new THREE.CircleGeometry(4.6, 36),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0xfbcfe8,
        emissiveIntensity: 0.2,
        roughness: 0.12
      })
    );
    pondWater.rotation.x = -Math.PI / 2;
    pondWater.position.set(0, 0.05, -12);

    const pondRim = new THREE.Mesh(
      new THREE.TorusGeometry(4.6, 0.25, 10, 36),
      new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.5 })
    );
    pondRim.rotation.x = Math.PI / 2;
    pondRim.position.set(0, 0.12, -12);
    this.group.add(pondWater, pondRim);

    // Gazebo Roof supported by 6 Rose-Wood Pillars over the Lotus Garden
    const gazeboGroup = new THREE.Group();
    gazeboGroup.position.set(0, 0, -12);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.5 });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      roughness: 0.45,
      flatShading: true
    });

    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.4, 8), pillarMat);
      p.position.set(Math.cos(a) * 4.2, 2.2, Math.sin(a) * 4.2);
      p.castShadow = true;
      gazeboGroup.add(p);
    }

    const roofLower = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.5, 6), roofMat);
    roofLower.position.y = 5.0;
    const roofUpper = new THREE.Mesh(
      new THREE.ConeGeometry(3.2, 1.2, 6),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.4 })
    );
    roofUpper.position.y = 6.0;
    gazeboGroup.add(roofLower, roofUpper);
    this.group.add(gazeboGroup);

    // Animated Girl in the Garden standing on a wooden bridge deck beside the lotus pond
    const bridgeDeck = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.18, 4.4),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8 })
    );
    bridgeDeck.position.set(0, 0.12, -9.2);
    this.group.add(bridgeDeck);

    const girl = this.createGardenGirlMesh();
    girl.position.set(0, 0.22, -9.2);
    this.group.add(girl);

    const centerCollider = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Cylinder(4.3, 4.3, 3.0, 16),
      position: new CANNON.Vec3(0, 1.5, -12)
    });
    this.physicsWorld.world.addBody(centerCollider);
    this.bodies.push(centerCollider);

    // Dense Perimeter Hedge Wall + Cherry Blossom Canopy Trees + Hanging Lanterns
    const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85, flatShading: true });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.65, flatShading: true });

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = 24.5;
      const bx = Math.cos(a) * r;
      const bz = Math.sin(a) * r;

      const hedge = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), hedgeMat);
      hedge.position.set(bx, 1.1, bz);
      hedge.scale.set(1.3, 0.9, 1.3);
      this.group.add(hedge);

      if (i % 2 === 0) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 2.8, 8), trunkMat);
        trunk.position.set(bx * 0.92, 1.4, bz * 0.92);
        const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4, 1), blossomMat);
        crown.position.set(bx * 0.92, 3.8, bz * 0.92);
        crown.castShadow = true;
        this.group.add(trunk, crown);
      }
    }

    // Build 4 Custom Wooden Garden Pergola Shrines (replaces generic glowing circles!)
    zone.exhibits.forEach((ex, idx) => {
      const { x, z } = ex.position;
      const shrine = new THREE.Group();
      shrine.position.set(x, 0, z);

      // Stone garden mat
      const mat = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.08, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xffe4e6, roughness: 0.6 })
      );
      mat.position.y = 0.04;
      mat.receiveShadow = true;

      // Wooden Torii / Garden Archway behind the mat
      const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.8, 8), pillarMat);
      postL.position.set(-1.9, 1.9, -2.2);
      const postR = postL.clone();
      postR.position.x = 1.9;

      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.28, 0.36), roofMat);
      beam.position.set(0, 3.7, -2.2);

      // Warm glowing paper lanterns hanging from the archway
      const lanternMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.85
      });
      const lanternL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.48, 8), lanternMat);
      lanternL.position.set(-1.3, 3.1, -2.2);
      const lanternR = lanternL.clone();
      lanternR.position.x = 1.3;

      const sign = this.createArchitecturalSign(ex.badge, ex.title, 0xf43f5e, 0xfff1f2);
      sign.position.set(0, 4.8, -2.2);

      shrine.add(mat, postL, postR, beam, lanternL, lanternR, sign);
      this.group.add(shrine);

      this.exhibitStations.push({
        data: ex,
        ring: mat,
        x,
        z,
        radius: 3.3
      });
    });

    // Golden butterflies orbiting the girl
    const wingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide });
    for (let b = 0; b < 6; b++) {
      const butterfly = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), wingMat);
      wingL.position.x = -0.12;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), wingMat);
      wingR.position.x = 0.12;
      butterfly.add(wingL, wingR);
      this.group.add(butterfly);
      this.animatedProps.push({
        mesh: butterfly,
        wingL,
        wingR,
        type: 'butterfly',
        angleOffset: (b / 6) * Math.PI * 2,
        radius: 1.9 + (b % 3) * 0.5,
        baseY: 1.6 + (b % 3) * 0.35
      });
    }

    this.spawnDimensionParticles(0xf472b6, 80, 23);
  }

  createGardenGirlMesh() {
    const girlRoot = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffedd5, roughness: 0.5 });
    const dressMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.45 });
    const skirtTrimMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.4 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x3b1d2a, roughness: 0.6 });
    const flowerPinMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.4
    });

    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.35, 16), dressMat);
    skirt.position.y = 0.72;
    skirt.castShadow = true;

    const skirtHem = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.06, 8, 20), skirtTrimMat);
    skirtHem.rotation.x = Math.PI / 2;
    skirtHem.position.y = 0.08;

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.68, 12), dressMat);
    torso.position.y = 1.55;

    const headGroup = new THREE.Group();
    headGroup.position.y = 2.18;

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 16), skinMat);
    const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 16), hairMat);
    hairCap.position.set(0, 0.05, -0.04);

    const backHair = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 12), hairMat);
    backHair.position.set(0, -0.35, -0.22);
    backHair.rotation.x = 0.18;

    const hairFlower = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), flowerPinMat);
    hairFlower.position.set(0.28, 0.2, 0.16);

    headGroup.add(head, hairCap, backHair, hairFlower);

    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.68, 8), skinMat);
    armL.position.set(-0.36, 1.5, 0);
    armL.rotation.z = 0.22;

    const rightShoulder = new THREE.Group();
    rightShoulder.position.set(0.32, 1.78, 0);
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.68, 8), skinMat);
    armR.position.set(0.18, 0.24, 0.08);
    armR.rotation.z = -2.35;
    rightShoulder.add(armR);

    girlRoot.add(skirt, skirtHem, torso, headGroup, armL, rightShoulder);

    this.animatedProps.push({
      mesh: girlRoot,
      headGroup,
      rightShoulder,
      backHair,
      type: 'gardenGirl',
      baseY: 0.22
    });

    return girlRoot;
  }

  // =========================================================================
  // 2. CITADEL OF AEGIS: Interactive Laser-Grid Security Vault & Smashable Threat Cubes
  // =========================================================================
  buildAegisSecurityVault(zone) {
    this.scene.background = new THREE.Color(0x061626);
    this.scene.fog = new THREE.FogExp2(0x092036, 0.012);

    // Metallic Hex-Grid Vault Floor with Glowing Cyan Circuit Lanes
    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 25, 0.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.5 })
    );
    floor.position.y = -0.4;
    floor.receiveShadow = true;

    const gridHelper = new THREE.GridHelper(46, 23, 0x06b6d4, 0x1e293b);
    gridHelper.position.y = 0.02;
    this.group.add(floor, gridHelper);

    // Central Aegis Core Reactor with Rotating Shield Domes at (0, 0, -13)
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 2.8, -13);

    const coreCrystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.3),
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.9
      })
    );
    const shieldCage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.6, 1),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true })
    );
    coreGroup.add(coreCrystal, shieldCage);
    this.group.add(coreGroup);
    this.animatedProps.push({ mesh: coreGroup, type: 'spinY', speed: 0.6 });

    // Interactive Gameplay: Rammable Red "Prompt-Injection / PII Threat" Cubes patrolling the vault!
    const threatGeo = new THREE.BoxGeometry(1.1, 1.1, 1.1);
    const threatShape = new CANNON.Box(new CANNON.Vec3(0.55, 0.55, 0.55));
    const threatMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.6
    });

    const threatPositions = [
      [-5, -3], [5, -3], [-4, -10], [4, -10], [0, -6]
    ];
    threatPositions.forEach(([tx, tz], idx) => {
      const mesh = new THREE.Mesh(threatGeo, threatMat);
      mesh.position.set(tx, 0.6, tz);
      mesh.castShadow = true;
      this.group.add(mesh);

      const body = new CANNON.Body({
        mass: 0.8,
        shape: threatShape,
        position: new CANNON.Vec3(tx, 0.6, tz),
        linearDamping: 0.25
      });
      this.physicsWorld.world.addBody(body);
      this.bodies.push(body);
      this.threatCubes.push({ mesh, body, homeX: tx, homeZ: tz, phase: idx });
    });

    // Build 3 Laser-Gated Security Consoles (distinct from circular pads!)
    zone.exhibits.forEach((ex) => {
      const { x, z } = ex.position;
      const bay = new THREE.Group();
      bay.position.set(x, 0, z);

      // Rectangular high-tech scanner platform
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(4.8, 0.14, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 })
      );
      deck.position.y = 0.07;

      // Twin Laser Pylons flanking the console
      const pylonMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5 });
      const pL = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.6, 0.35), pylonMat);
      pL.position.set(-2.2, 1.8, -2.0);
      const pR = pL.clone();
      pR.position.x = 2.2;

      const sign = this.createArchitecturalSign(ex.badge, ex.title, 0x38bdf8, 0x0f172a);
      sign.position.set(0, 4.4, -2.0);

      bay.add(deck, pL, pR, sign);
      this.group.add(bay);

      this.exhibitStations.push({
        data: ex,
        ring: deck,
        x,
        z,
        radius: 3.4
      });
    });

    this.spawnDimensionParticles(0x38bdf8, 60, 22);
  }

  // =========================================================================
  // 3. NEXUS OF MONOLITHS: Multi-Level Terraced Liyue Canyon & Holographic Globe
  // =========================================================================
  buildTerracedObservatory(zone) {
    this.scene.background = new THREE.Color(0x1a2634);
    this.scene.fog = new THREE.FogExp2(0x1e2f42, 0.011);

    // Lower Terraced Amber Stone Floor
    const lowerFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 25, 0.8, 12),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.8, flatShading: true })
    );
    lowerFloor.position.y = -0.4;
    lowerFloor.receiveShadow = true;

    // Upper Stone Sanctuary Terrace at rear
    const upperTerrace = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.4, 12),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.75, flatShading: true })
    );
    upperTerrace.position.set(0, 0.15, -16);
    upperTerrace.receiveShadow = true;

    // Surrounding Bioluminescent Marine Ocean
    const ocean = new THREE.Mesh(
      new THREE.RingGeometry(26, 95, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0284c7,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.35,
        side: THREE.DoubleSide
      })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.35;
    this.group.add(lowerFloor, upperTerrace, ocean);

    // Giant Holographic Marine & Earth Globe at (0, 3.4, -14)
    const globeGroup = new THREE.Group();
    globeGroup.position.set(0, 3.4, -14);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.55 })
    );
    const lattice = new THREE.Mesh(
      new THREE.IcosahedronGeometry(2.4, 2),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, wireframe: true })
    );
    globeGroup.add(sphere, lattice);
    this.group.add(globeGroup);
    this.animatedProps.push({ mesh: globeGroup, type: 'spinY', speed: 0.45 });

    // Towering Carved Sandstone Monoliths around the Canyon
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82, flatShading: true });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 28 + (i % 3) * 4;
      const h = 8 + (i % 4) * 4;
      const monolith = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 2.0, h, 5), rockMat);
      monolith.position.set(Math.cos(a) * r, h / 2 - 2, Math.sin(a) * r);
      this.group.add(monolith);
    }

    // 3 Carved Stone Obelisk Shrines for the Research Exhibits
    zone.exhibits.forEach((ex) => {
      const { x, z } = ex.position;
      const shrine = new THREE.Group();
      shrine.position.set(x, 0, z);

      const stoneSquare = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 0.14, 4.4),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 })
      );
      stoneSquare.position.y = 0.07;

      const obelisk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.85, 3.4, 4),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })
      );
      obelisk.position.set(0, 1.7, -2.2);

      const sign = this.createArchitecturalSign(ex.badge, ex.title, 0xfbbf24, 0x291808);
      sign.position.set(0, 4.4, -2.2);

      shrine.add(stoneSquare, obelisk, sign);
      this.group.add(shrine);

      this.exhibitStations.push({
        data: ex,
        ring: stoneSquare,
        x,
        z,
        radius: 3.4
      });
    });

    this.spawnDimensionParticles(0xfbbf24, 65, 22);
  }

  // =========================================================================
  // 4. SPIRE OF ZEPHYRS: Celestial Marble Sky-Colonnade & Wind Boost Rings
  // =========================================================================
  buildSkyTempleColonnade(zone) {
    this.scene.background = new THREE.Color(0x38bdf8);
    this.scene.fog = new THREE.FogExp2(0xe0f2fe, 0.009);

    const marbleFloor = new THREE.Mesh(
      new THREE.CylinderGeometry(26, 25, 0.8, 36),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    marbleFloor.position.y = -0.4;
    marbleFloor.receiveShadow = true;

    const goldCompass = new THREE.Mesh(
      new THREE.RingGeometry(5.5, 6.2, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, side: THREE.DoubleSide })
    );
    goldCompass.rotation.x = -Math.PI / 2;
    goldCompass.position.set(0, 0.03, -11);
    this.group.add(marbleFloor, goldCompass);

    // Classical White-and-Gold Temple Colonnade Pillars around the Sky Island
    const colMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const r = 24.2;
      const px = Math.cos(a) * r;
      const pz = Math.sin(a) * r;

      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 5.5, 12), colMat);
      col.position.set(px, 2.75, pz);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 1.3), capMat);
      cap.position.set(px, 5.6, pz);
      this.group.add(col, cap);
    }

    // 3 Grand Elemental Beacon Archways for LinkedIn, GitHub & Email
    zone.exhibits.forEach((ex) => {
      const { x, z } = ex.position;
      const beacon = new THREE.Group();
      beacon.position.set(x, 0, z);

      const dais = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 3.0, 0.16, 6),
        new THREE.MeshStandardMaterial({ color: 0xd1fae5, roughness: 0.5 })
      );
      dais.position.y = 0.08;

      const windArch = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.16, 8, 24, Math.PI),
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x059669,
          emissiveIntensity: 0.5
        })
      );
      windArch.position.set(0, 1.2, -2.0);

      const sign = this.createArchitecturalSign(ex.badge, ex.title, 0x10b981, 0x064e3b);
      sign.position.set(0, 4.3, -2.0);

      beacon.add(dais, windArch, sign);
      this.group.add(beacon);

      this.exhibitStations.push({
        data: ex,
        ring: dais,
        x,
        z,
        radius: 3.4
      });
    });

    this.spawnDimensionParticles(0x34d399, 60, 22);
  }

  // Architectural 3D signboard (replaces generic floating dark ovals)
  createArchitecturalSign(badge, title, borderHex, bgHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 140;
    const ctx = canvas.getContext('2d');

    const bgStr = `#${bgHex.toString(16).padStart(6, '0')}`;
    const borderStr = `#${borderHex.toString(16).padStart(6, '0')}`;

    ctx.fillStyle = bgStr;
    ctx.beginPath();
    ctx.roundRect(10, 10, 540, 120, 18);
    ctx.fill();

    ctx.strokeStyle = borderStr;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = borderStr;
    ctx.font = 'bold 20px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badge, 280, 44);

    // Use dark text on light rose background for StriSethu, white text on dark themes
    ctx.fillStyle = bgHex === 0xfff1f2 ? '#881337' : '#ffffff';
    ctx.font = 'bold 28px Inter, Segoe UI, sans-serif';
    ctx.fillText(title, 280, 90);

    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    sprite.scale.set(6.4, 1.65, 1);
    return sprite;
  }

  spawnDimensionParticles(colorHex, count, radius) {
    const geo = new THREE.PlaneGeometry(0.22, 0.16);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85
    });

    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(geo, mat);
      p.position.set(
        (Math.random() - 0.5) * radius * 2,
        0.5 + Math.random() * 8,
        (Math.random() - 0.5) * radius * 2
      );
      this.group.add(p);
      this.particles.push({
        mesh: p,
        speedY: 0.008 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  buildExitPortal() {
    const portalGroup = new THREE.Group();
    portalGroup.position.set(0, 0, 12);

    const archMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xd97706,
      emissiveIntensity: 0.3
    });

    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.7, 4.2, 0.7), archMat);
    pL.position.set(-2.1, 2.1, 0);
    const pR = pL.clone();
    pR.position.x = 2.1;

    const top = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.65, 0.85), goldMat);
    top.position.set(0, 4.3, 0);

    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 3.9),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72
      })
    );
    curtain.position.set(0, 2.0, 0);

    const label = this.createArchitecturalSign('EXIT PORTAL', 'Return to Main Island', 0xfbbf24, 0x18181b);
    label.position.set(0, 5.4, 0);

    portalGroup.add(pL, pR, top, curtain, label);
    this.group.add(portalGroup);
  }

  clear() {
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    for (const b of this.bodies) {
      this.physicsWorld.world.removeBody(b);
    }
    this.bodies = [];
    this.threatCubes = [];
    this.exhibitStations = [];
    this.animatedProps = [];
    this.particles = [];
    this.activeZone = null;
    this.group.visible = false;
  }

  update(elapsedTime, carPos) {
    if (!this.group.visible) return { activeExhibit: null, hitExitPortal: false };

    // Sync smashable threat cubes in Citadel of Aegis
    this.threatCubes.forEach((t) => {
      t.mesh.position.copy(t.body.position);
      t.mesh.quaternion.copy(t.body.quaternion);
    });

    this.animatedProps.forEach((p) => {
      if (p.type === 'gardenGirl') {
        p.mesh.position.y = p.baseY + Math.sin(elapsedTime * 2.2) * 0.03;
        p.headGroup.rotation.z = Math.sin(elapsedTime * 1.4) * 0.06;
        p.headGroup.rotation.y = Math.sin(elapsedTime * 0.9) * 0.14;
        p.backHair.rotation.z = Math.sin(elapsedTime * 2.0) * 0.07;
        p.rightShoulder.rotation.z = Math.sin(elapsedTime * 3.6) * 0.22;
      } else if (p.type === 'butterfly') {
        const orbitAngle = elapsedTime * 1.1 + p.angleOffset;
        p.mesh.position.set(
          Math.cos(orbitAngle) * p.radius,
          p.baseY + Math.sin(elapsedTime * 3.0 + p.angleOffset) * 0.28,
          -9.2 + Math.sin(orbitAngle) * p.radius
        );
        p.mesh.rotation.y = -orbitAngle;
        const flap = Math.sin(elapsedTime * 16 + p.angleOffset) * 0.65;
        p.wingL.rotation.y = flap;
        p.wingR.rotation.y = -flap;
      } else if (p.type === 'spinY') {
        p.mesh.rotation.y = elapsedTime * p.speed;
      }
    });

    this.particles.forEach((pt) => {
      pt.mesh.position.y -= pt.speedY;
      pt.mesh.position.x += Math.sin(elapsedTime * 1.8 + pt.phase) * 0.015;
      pt.mesh.rotation.x += 0.03;
      pt.mesh.rotation.y += 0.04;
      if (pt.mesh.position.y < 0.2) {
        pt.mesh.position.y = 8.5;
      }
    });

    let activeExhibit = null;
    for (const st of this.exhibitStations) {
      const dist = Math.hypot(carPos.x - st.x, carPos.z - st.z);
      if (dist <= st.radius) {
        activeExhibit = st.data;
      }
    }

    const distToExit = Math.hypot(carPos.x - 0, carPos.z - 12);
    const hitExitPortal = distToExit < 2.6;

    return { activeExhibit, hitExitPortal };
  }
}