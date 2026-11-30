import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { ZONES_DATA } from '../data/zonesData.js';
import { createKnockableName } from './LetterBlocks.js';
import { getTerrainHeight } from './terrainHeights.js';

export const NPC_ENGINEERS = [
  {
    id: 'nikhil',
    name: 'Nikhil',
    color: 0x2563eb,
    position: { x: 21.2, z: -12 },
    rotY: -0.35,
    idleTag: 'Nikhil • Pull up to chat!',
    greeting: "Yo Kalash! Cloud Run latency looking super clean today—what's up?",
    quickReplies: [
      {
        label: 'How’s your build going?',
        player: 'How’s your FastAPI build going?',
        reply: 'Just finished load-testing FastAPI workers! Zero cold-start spikes so far.'
      },
      {
        label: 'StriSethu status?',
        player: 'How’s StriSethu holding up?',
        reply: '60 concurrent users with 98% positive feedback—take the NW trail to Sanctum of Blossoms!'
      },
      {
        label: 'Race you later!',
        player: 'Race you up the jump ramps later!',
        reply: 'Bet! Hit Shift on that orange ramp outside the pit-stop and fly through the stunt ring!'
      }
    ]
  },
  {
    id: 'arjun',
    name: 'Arjun',
    color: 0x10b981,
    position: { x: 26.8, z: -12 },
    rotY: 0.4,
    idleTag: 'Arjun • Pull up to chat!',
    greeting: 'Hey bro! Careful with those drifts—almost clipped my bumper haha!',
    quickReplies: [
      {
        label: 'What are you tuning?',
        player: 'What guardrails are you tuning today?',
        reply: 'Testing Model Armor + regex PII scrubbing so zero sensitive text ever hits the logs.'
      },
      {
        label: 'AI Safety zone?',
        player: 'Where’s the AI Safety & Privacy showcase?',
        reply: 'Head northeast to Citadel of Aegis! All the guardrail & telemetry work lives there.'
      },
      {
        label: 'Visitor links?',
        player: 'Where can recruiters reach me?',
        reply: 'Spire of Zephyrs in the SE or 2D Quick View at the top-right has all your links!'
      }
    ]
  }
];

function pointToSegmentDistXZ(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export class WorldBuilder {
  constructor(
    scene,
    physicsWorld,
    onZoneActivated = null,
    onGateEntered = null,
    onTokenCollected = null
  ) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.onZoneActivated = onZoneActivated;
    this.onGateEntered = onGateEntered;
    this.onTokenCollected = onTokenCollected;

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.zonePads = [];
    this.npcCars = [];
    this.clouds = [];
    this.trees = [];
    this.orbitingCubes = [];
    this.collectibleTokens = [];
    this.stuntRings = [];
    this.windTurbines = [];
    this.skyBirds = [];
    this.dustMotes = null;
    this.dustPositions = null;

    this.grassInstances = null;
    this.grassDummy = new THREE.Object3D();
    this.grassData = [];

    this.playerBubble = null;
    this.playerBubbleTimer = 0;
    this.prevCarPos = null;

    this.contactShadowTex = this.createContactShadowTexture();

    this.setupGoldenHourAtmosphere();
    this.buildExpansiveOpenWorld();
    this.buildWindingExpeditionTrails();
    this.buildCrossroadsSignpostsAndLanterns();
    createKnockableName(this.worldGroup, this.physicsWorld);
    this.buildEngineersCarPark();
    this.buildPlayerSpeechBubble();
    this.buildUniqueZoneMonuments();
    this.buildOpenWorldLandmarksAndFoliage();
    this.buildCollectibleTokens();
    this.buildLivingAmbientDetails();
  }

  setVisible(visible) {
    this.worldGroup.visible = visible;
    if (visible) {
      this.setupGoldenHourAtmosphere();
    }
  }

  createContactShadowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, 'rgba(28, 25, 23, 0.42)');
    grad.addColorStop(0.6, 'rgba(28, 25, 23, 0.16)');
    grad.addColorStop(1, 'rgba(28, 25, 23, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(canvas);
  }

  addGroundContactShadow(x, z, radiusX, radiusZ = radiusX) {
    const y = getTerrainHeight(x, z) + 0.05;
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.set(x, y, z);
    this.worldGroup.add(shadow);
  }

  setupGoldenHourAtmosphere() {
    this.scene.background = new THREE.Color(0xfbd38d);
    this.scene.fog = new THREE.FogExp2(0xfde68a, 0.0042);

    if (!this.lightsInitialized) {
      this.lightsInitialized = true;
      const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0xd97706, 1.15);
      this.scene.add(hemiLight);

      const sunLight = new THREE.DirectionalLight(0xfff7ed, 1.75);
      sunLight.position.set(45, 65, 35);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 10;
      sunLight.shadow.camera.far = 190;

      const d = 75;
      sunLight.shadow.camera.left = -d;
      sunLight.shadow.camera.right = d;
      sunLight.shadow.camera.top = d;
      sunLight.shadow.camera.bottom = -d;
      sunLight.shadow.bias = -0.0005;
      this.scene.add(sunLight);
    }
  }

  buildExpansiveOpenWorld() {
    const size = 186;
    const segments = 128;
    const geo = new THREE.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const color = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = getTerrainHeight(vx, vz);
      pos.setY(i, vy);

      const hx = getTerrainHeight(vx + 1.2, vz);
      const hz = getTerrainHeight(vx, vz + 1.2);
      const slope = Math.hypot(hx - vy, hz - vy);
      const dist = Math.hypot(vx, vz);

      if (dist > 82) {
        color.setHex(0xfde68a);
      } else if (slope > 0.32) {
        color.setHex(0xb45309);
      } else if (vx < -25 && vz < -22) {
        color.setHex(0xf9a8d4);
      } else if (vx > 22 && vz < -25) {
        color.setHex(0x99f6e4);
      } else if (vx > 24 && vz > 16) {
        color.setHex(0x86efac);
      } else {
        color.setHex(0xe07a3f);
      }

      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      flatShading: true
    });

    const terrainMesh = new THREE.Mesh(geo, terrainMat);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    this.worldGroup.add(terrainMesh);

    const oceanMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(650, 650),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.25,
        roughness: 0.2
      })
    );
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.y = -1.25;
    this.worldGroup.add(oceanMesh);

    const curbMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 });
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const r = 76;
      const wx = Math.cos(a) * r;
      const wz = Math.sin(a) * r;
      const wy = getTerrainHeight(wx, wz);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.65, 0.7), curbMat);
      wall.position.set(wx, wy + 0.3, wz);
      wall.rotation.y = -a + Math.PI / 2;
      wall.receiveShadow = true;
      this.worldGroup.add(wall);
    }
  }

  buildWindingExpeditionTrails() {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      roughness: 0.8
    });

    const waypoints = [
      { from: [0, 22], to: [0, -32], width: 5.2 },
      { from: [0, -18], to: [-46, -34], width: 4.0 },
      { from: [0, -24], to: [42, -40], width: 4.0 },
      { from: [0, 14], to: [-48, 28], width: 4.0 },
      { from: [0, 14], to: [45, 26], width: 4.0 },
      { from: [0, -12], to: [24, -12], width: 3.8 }
    ];

    waypoints.forEach((seg) => {
      const [x1, z1] = seg.from;
      const [x2, z2] = seg.to;
      const dist = Math.hypot(x2 - x1, z2 - z1);
      const steps = Math.ceil(dist / 2.2);
      const angle = Math.atan2(x2 - x1, z2 - z1);

      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const px = x1 + (x2 - x1) * t;
        const pz = z1 + (z2 - z1) * t;
        const py = getTerrainHeight(px, pz);

        const tile = new THREE.Mesh(new THREE.BoxGeometry(seg.width, 0.08, 2.5), roadMat);
        tile.position.set(px, py + 0.05, pz);
        tile.rotation.y = angle;
        tile.receiveShadow = true;
        this.worldGroup.add(tile);
      }
    });
  }

  buildCrossroadsSignpostsAndLanterns() {
    const postMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const lanternGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95
    });

    const signpostClusters = [
      {
        x: -3.6,
        z: -14.5,
        boards: [
          { label: '← StriSethu.in (NW)', rotY: 0.55, color: '#ec4899' },
          { label: 'AI Safety (NE) →', rotY: -0.55, color: '#06b6d4' },
          { label: 'Engineers Pit-Stop →', rotY: -0.1, color: '#3b82f6' }
        ]
      },
      {
        x: 3.8,
        z: 13.5,
        boards: [
          { label: '← Multi-Agent (SW)', rotY: -0.45, color: '#f59e0b' },
          { label: 'Connect Spire (SE) →', rotY: 0.45, color: '#10b981' }
        ]
      }
    ];

    signpostClusters.forEach((cluster) => {
      const gy = getTerrainHeight(cluster.x, cluster.z);
      const group = new THREE.Group();
      group.position.set(cluster.x, gy, cluster.z);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.6, 8), postMat);
      pole.position.y = 1.8;
      pole.castShadow = true;
      group.add(pole);

      cluster.boards.forEach((b, idx) => {
        const boardCanvas = document.createElement('canvas');
        boardCanvas.width = 360;
        boardCanvas.height = 72;
        const ctx = boardCanvas.getContext('2d');

        ctx.fillStyle = '#1e1b18';
        ctx.beginPath();
        ctx.roundRect(6, 6, 348, 60, 14);
        ctx.fill();

        ctx.strokeStyle = b.color;
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.fillStyle = '#fefce8';
        ctx.font = 'bold 24px Inter, Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, 180, 36);

        const tex = new THREE.CanvasTexture(boardCanvas);
        const boardMesh = new THREE.Mesh(
          new THREE.BoxGeometry(2.3, 0.46, 0.1),
          new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })
        );
        boardMesh.position.set(0, 3.15 - idx * 0.56, 0);
        boardMesh.rotation.y = b.rotY;
        boardMesh.castShadow = true;
        group.add(boardMesh);
      });

      this.worldGroup.add(group);
      this.addGroundContactShadow(cluster.x, cluster.z, 1.1);
    });

    const lanternCoords = [
      [-4.2, 4], [4.2, 4], [-4.2, -9], [4.2, -9],
      [-18, -22], [-32, -29], [16, -28], [30, -35],
      [-18, 18], [-34, 24], [18, 18], [32, 23],
      [11, -14.5], [17, -14.5]
    ];

    lanternCoords.forEach(([lx, lz]) => {
      const gy = getTerrainHeight(lx, lz);
      const lantern = new THREE.Group();
      lantern.position.set(lx, gy, lz);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 2.2, 6), postMat);
      shaft.position.y = 1.1;
      shaft.castShadow = true;

      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.08), postMat);
      arm.position.set(0.22, 2.15, 0);

      const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lanternGlowMat);
      bulb.position.set(0.44, 1.95, 0);

      lantern.add(shaft, arm, bulb);
      this.worldGroup.add(lantern);
    });
  }

  buildPlayerSpeechBubble() {
    const canvas = document.createElement('canvas');
    canvas.width = 680;
    canvas.height = 240;
    const tex = new THREE.CanvasTexture(canvas);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tex, transparent: true })
    );
    sprite.scale.set(6.8, 2.4, 1);
    sprite.visible = false;
    this.worldGroup.add(sprite);

    this.playerBubble = {
      canvas,
      tex,
      sprite
    };
  }

  setPlayerSpeechBubble(text) {
    if (!this.playerBubble) return;
    this.renderBubbleToCanvas(this.playerBubble.canvas, 'YOU (KALASH)', '#e63946', text, 'speaker');
    this.playerBubble.tex.needsUpdate = true;
    this.playerBubble.sprite.visible = true;
    this.playerBubbleTimer = 5.0;
  }

  buildEngineersCarPark() {
    const parkX = 24;
    const parkZ = -12;
    const gy = getTerrainHeight(parkX, parkZ);

    const lotPad = new THREE.Mesh(
      new THREE.CylinderGeometry(8.8, 9.2, 0.12, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 })
    );
    lotPad.position.set(parkX, gy + 0.06, parkZ);
    lotPad.receiveShadow = true;
    this.worldGroup.add(lotPad);

    NPC_ENGINEERS.forEach((npc) => {
      const { x, z } = npc.position;
      const carY = getTerrainHeight(x, z) + 0.52;

      const bayMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide });
      const bayRing = new THREE.Mesh(new THREE.RingGeometry(2.3, 2.55, 28), bayMat);
      bayRing.rotation.x = -Math.PI / 2;
      bayRing.position.set(x, getTerrainHeight(x, z) + 0.14, z);
      this.worldGroup.add(bayRing);

      const carRig = this.createNPCCarMesh(npc.color);
      carRig.group.position.set(x, carY, z);
      carRig.group.rotation.y = npc.rotY;
      this.worldGroup.add(carRig.group);
      this.addGroundContactShadow(x, z, 2.0);

      const carCollider = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Box(new CANNON.Vec3(0.95, 0.7, 1.6)),
        position: new CANNON.Vec3(x, carY, z)
      });
      carCollider.quaternion.setFromEuler(0, npc.rotY, 0);
      this.physicsWorld.world.addBody(carCollider);

      const bubbleCanvas = document.createElement('canvas');
      bubbleCanvas.width = 720;
      bubbleCanvas.height = 260;
      const bubbleTex = new THREE.CanvasTexture(bubbleCanvas);
      const bubbleSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: bubbleTex, transparent: true })
      );
      bubbleSprite.position.set(x, carY + 3.05, z);
      bubbleSprite.scale.set(7.4, 2.65, 1);
      this.worldGroup.add(bubbleSprite);

      const npcEntry = {
        data: npc,
        carMesh: carRig.group,
        frontPivots: carRig.frontPivots,
        headlightMat: carRig.headlightMat,
        bubbleCanvas,
        bubbleTex,
        bubbleSprite,
        baseBubbleY: carY + 3.05,
        mode: 'idle',
        flashTimer: 0
      };

      this.drawSpeechBubble(npcEntry, npc.idleTag, 'idle');
      this.npcCars.push(npcEntry);
    });
  }

  renderBubbleToCanvas(canvas, speakerLabel, accentHex, text, mode) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    if (mode === 'idle') {
      ctx.fillStyle = 'rgba(20, 22, 34, 0.92)';
      ctx.beginPath();
      ctx.roundRect(w * 0.2, h * 0.48, w * 0.6, 68, 34);
      ctx.fill();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px Inter, Segoe UI, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, w * 0.5, h * 0.48 + 34);
      return;
    }

    if (mode === 'typing') {
      const boxW = 240;
      const boxH = 92;
      const boxX = (w - boxW) / 2;
      const boxY = h - 140;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 28);
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w / 2 - 16, boxY + boxH);
      ctx.lineTo(w / 2, boxY + boxH + 26);
      ctx.lineTo(w / 2 + 16, boxY + boxH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.roundRect(boxX, boxY, boxW, boxH, 28);
      ctx.stroke();

      [0, 1, 2].forEach((dotIdx) => {
        ctx.fillStyle = accentHex;
        ctx.beginPath();
        ctx.arc(w / 2 - 36 + dotIdx * 36, boxY + boxH / 2, 10, 0, Math.PI * 2);
        ctx.fill();
      });
      return;
    }

    const padX = 24;
    const boxW = w - padX * 2;
    const boxH = h - 54;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
    ctx.beginPath();
    ctx.roundRect(padX, 14, boxW, boxH, 30);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(w / 2 - 18, 14 + boxH);
    ctx.lineTo(w / 2, 14 + boxH + 30);
    ctx.lineTo(w / 2 + 18, 14 + boxH);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.roundRect(padX, 14, boxW, boxH, 30);
    ctx.stroke();

    ctx.fillStyle = accentHex;
    ctx.font = '800 22px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(speakerLabel, padX + 26, 28);

    ctx.fillStyle = '#0f172a';
    ctx.font = '600 25px Inter, Segoe UI, sans-serif';
    const words = text.split(' ');
    let line = '';
    let lineY = 64;
    const maxWidth = boxW - 52;

    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + ' ';
      if (ctx.measureText(testLine).width > maxWidth && i > 0) {
        ctx.fillText(line.trim(), padX + 26, lineY);
        line = words[i] + ' ';
        lineY += 34;
        if (lineY > boxH - 22) break;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line.trim(), padX + 26, lineY);
  }

  drawSpeechBubble(npcEntry, text, mode = 'speaker') {
    const accentHex = `#${npcEntry.data.color.toString(16).padStart(6, '0')}`;
    this.renderBubbleToCanvas(
      npcEntry.bubbleCanvas,
      npcEntry.data.name.toUpperCase(),
      accentHex,
      text,
      mode
    );
    npcEntry.bubbleTex.needsUpdate = true;
    npcEntry.mode = mode;
  }

  setNPCTyping(npcId) {
    const npcEntry = this.npcCars.find((n) => n.data.id === npcId);
    if (!npcEntry) return;
    this.drawSpeechBubble(npcEntry, '...', 'typing');
  }

  setNPCSpeechBubble(npcId, text) {
    const npcEntry = this.npcCars.find((n) => n.data.id === npcId);
    if (!npcEntry) return;
    npcEntry.flashTimer = 0.45;
    this.drawSpeechBubble(npcEntry, text, 'speaker');
  }

  createNPCCarMesh(paintHex) {
    const group = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: paintHex, roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.15 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 0.3
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 2.95), bodyMat);
    chassis.position.y = 0.05;

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.48, 1.5), bodyMat);
    cabin.position.set(0, 0.5, 0.2);

    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.4, 0.12), glassMat);
    glass.position.set(0, 0.5, -0.56);
    glass.rotation.x = -0.22;

    const lightL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.1, 12), headlightMat);
    lightL.rotation.x = Math.PI / 2;
    lightL.position.set(-0.5, 0.1, -1.49);
    const lightR = lightL.clone();
    lightR.position.x = 0.5;

    group.add(chassis, cabin, glass, lightL, lightR);

    const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.3, 16);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.32, 10);
    rimGeo.rotateZ(Math.PI / 2);

    const frontPivots = [];
    [
      [-0.86, -0.15, -0.95, true],
      [0.86, -0.15, -0.95, true],
      [-0.86, -0.15, 0.95, false],
      [0.86, -0.15, 0.95, false]
    ].forEach(([wx, wy, wz, isFront]) => {
      const pivot = new THREE.Group();
      pivot.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(tireGeo, darkMat);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      pivot.add(tire, rim);
      group.add(pivot);
      if (isFront) frontPivots.push(pivot);
    });

    group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    return { group, frontPivots, headlightMat };
  }

  createFloatingLabel(badgeText, titleText, x, y, z, accentHex) {
    const canvas = document.createElement('canvas');
    canvas.width = 560;
    canvas.height = 144;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = 'rgba(20, 22, 32, 0.94)';
    ctx.beginPath();
    ctx.roundRect(14, 14, 532, 116, 28);
    ctx.fill();

    const hexStr = `#${accentHex.toString(16).padStart(6, '0')}`;
    ctx.strokeStyle = hexStr;
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = hexStr;
    ctx.font = 'bold 20px Inter, Segoe UI, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(badgeText, 280, 46);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 31px Inter, Segoe UI, sans-serif';
    ctx.fillText(titleText, 280, 92);

    const texture = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: texture, transparent: true });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(x, y, z);
    sprite.scale.set(8.2, 2.1, 1);
    this.worldGroup.add(sprite);
    return sprite;
  }

  buildUniqueZoneMonuments() {
    ZONES_DATA.forEach((zone) => {
      const { x, z } = zone.position;
      const groundY = getTerrainHeight(x, z);

      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(4.0, 4.3, 0.14, 36),
        new THREE.MeshStandardMaterial({
          color: 0x18181b,
          emissive: zone.color,
          emissiveIntensity: 0.4,
          roughness: 0.4
        })
      );
      pad.position.set(x, groundY + 0.08, z);
      pad.receiveShadow = true;

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(4.15, 4.55, 36),
        new THREE.MeshBasicMaterial({ color: zone.accentColor, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, groundY + 0.16, z);
      this.worldGroup.add(pad, ring);

      const doorZ = z < 0 ? z - 5.4 : z + 5.4;
      const doorGroundY = getTerrainHeight(x, doorZ);
      const doorBase = new THREE.Vector3(x, doorGroundY, doorZ);
      const labelZ = z < 0 ? z - 2.6 : z + 2.6;

      this.buildLandmarkArchitecture(zone, doorBase);

      const doorSystem = this.createRammableDomainGate(zone, doorBase);
      const label = this.createFloatingLabel(
        zone.badge,
        zone.title,
        x,
        doorGroundY + 8.2,
        labelZ,
        zone.accentColor
      );

      this.zonePads.push({
        data: zone,
        ring,
        label,
        baseY: doorGroundY + 8.2,
        doorBase,
        ...doorSystem,
        doorState: 'scattered',
        assembleProgress: 0,
        lightProgress: 0,
        idleTimer: 0
      });
    });
  }

  buildLandmarkArchitecture(zone, base) {
    if (zone.id === 'connect') {
      const tower = new THREE.Group();
      tower.position.set(base.x - 6.2, base.y, base.z);

      const tierColors = [0x10b981, 0xf8fafc, 0x10b981, 0xf8fafc, 0x10b981];
      tierColors.forEach((hex, idx) => {
        const seg = new THREE.Mesh(
          new THREE.CylinderGeometry(1.4 - idx * 0.12, 1.55 - idx * 0.12, 1.7, 16),
          new THREE.MeshStandardMaterial({ color: hex, roughness: 0.45 })
        );
        seg.position.y = 0.85 + idx * 1.7;
        seg.castShadow = true;
        tower.add(seg);
      });

      const beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 1.1, 16),
        new THREE.MeshStandardMaterial({
          color: 0xfef08a,
          emissive: 0xfbbf24,
          emissiveIntensity: 0.9
        })
      );
      beacon.position.y = 9.0;

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.35, 1.4, 16),
        new THREE.MeshStandardMaterial({ color: 0x059669 })
      );
      roof.position.y = 10.2;

      tower.add(beacon, roof);
      this.worldGroup.add(tower);
      this.addGroundContactShadow(base.x - 6.2, base.z, 2.2);
    } else if (zone.id === 'multi-agent') {
      const goldMat = new THREE.MeshStandardMaterial({
        color: 0xfbbf24,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.55
      });
      for (let i = 0; i < 4; i++) {
        const cube = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), goldMat);
        this.worldGroup.add(cube);
        this.orbitingCubes.push({
          mesh: cube,
          centerX: base.x,
          centerY: base.y + 4.8,
          centerZ: base.z,
          radius: 4.5,
          angleOffset: (i / 4) * Math.PI * 2
        });
      }
    } else if (zone.id === 'ai-safety') {
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35 });
      const cyanMat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x06b6d4,
        emissiveIntensity: 0.7
      });

      [-4.2, 4.2].forEach((ox) => {
        const obelisk = new THREE.Mesh(new THREE.BoxGeometry(0.9, 6.8, 0.9), darkMat);
        obelisk.position.set(base.x + ox, base.y + 3.4, base.z);
        obelisk.castShadow = true;

        const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.65), cyanMat);
        core.position.set(base.x + ox, base.y + 7.4, base.z);
        this.worldGroup.add(obelisk, core);
      });
    }
  }

  createRammableDomainGate(zone, base) {
    const blocks = [];

    const step1 = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.25, 2.2),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 })
    );
    step1.position.set(base.x, base.y + 0.125, base.z);
    step1.receiveShadow = true;
    this.worldGroup.add(step1);
    this.addGroundContactShadow(base.x, base.z, 4.0, 1.6);

    const blockGeo = new THREE.BoxGeometry(0.82, 0.76, 0.76);
    const blockShape = new CANNON.Box(new CANNON.Vec3(0.41, 0.38, 0.38));

    const primaryMat = new THREE.MeshStandardMaterial({
      color: zone.id === 'ai-safety' ? 0x0f172a : 0xf8fafc,
      roughness: 0.35
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: zone.color,
      emissive: zone.color,
      emissiveIntensity: 0.4,
      roughness: 0.3
    });

    const slots = [];
    for (let i = 0; i < 3; i++) {
      slots.push({
        x: base.x - 2.45,
        y: base.y + 0.7 + i * 0.78,
        angle: 0,
        mat: i === 1 ? accentMat : primaryMat
      });
    }
    for (let i = 0; i < 3; i++) {
      slots.push({
        x: base.x + 2.45,
        y: base.y + 0.7 + i * 0.78,
        angle: 0,
        mat: i === 1 ? accentMat : primaryMat
      });
    }
    const archSteps = 13;
    const archRadius = 2.45;
    const archCenterY = base.y + 2.95;
    for (let i = 0; i < archSteps; i++) {
      const theta = (i / (archSteps - 1)) * Math.PI;
      slots.push({
        x: base.x + Math.cos(theta) * archRadius,
        y: archCenterY + Math.sin(theta) * archRadius,
        angle: theta - Math.PI / 2,
        mat: i % 2 === 0 ? accentMat : primaryMat
      });
    }

    slots.forEach((s) => {
      const targetPos = new THREE.Vector3(s.x, s.y, base.z);
      const targetQuat = new THREE.Quaternion().setFromEuler(0, 0, s.angle);

      const mesh = new THREE.Mesh(blockGeo, s.mat);
      mesh.position.copy(targetPos);
      mesh.quaternion.copy(targetQuat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.worldGroup.add(mesh);

      const body = new CANNON.Body({
        mass: 0.4,
        shape: blockShape,
        position: new CANNON.Vec3(targetPos.x, targetPos.y, targetPos.z),
        linearDamping: 0.25,
        angularDamping: 0.25
      });
      body.quaternion.set(targetQuat.x, targetQuat.y, targetQuat.z, targetQuat.w);
      this.physicsWorld.world.addBody(body);

      blocks.push({ mesh, body, targetPos, targetQuat });
    });

    const doorAssembly = new THREE.Group();
    doorAssembly.position.set(base.x, base.y + 0.3, base.z);
    doorAssembly.scale.set(1, 0.001, 1);

    const lightCurtain = new THREE.Mesh(
      new THREE.PlaneGeometry(4.0, 4.6),
      new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88
      })
    );
    lightCurtain.position.set(0, 2.3, 0);
    doorAssembly.add(lightCurtain);

    const leafMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45 });
    const leftDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.2, 0.22), leafMat);
    leftDoor.position.set(-1.0, 2.1, 0.08);
    const rightDoor = new THREE.Mesh(new THREE.BoxGeometry(2.0, 4.2, 0.22), leafMat);
    rightDoor.position.set(1.0, 2.1, 0.08);

    doorAssembly.add(leftDoor, rightDoor);
    this.worldGroup.add(doorAssembly);

    return { blocks, doorAssembly, leftDoor, rightDoor, lightCurtain };
  }

  lockArchBlocks(pad, lerpAlpha = 0.16) {
    pad.blocks.forEach((b) => {
      b.mesh.position.lerp(b.targetPos, lerpAlpha);
      b.mesh.quaternion.slerp(b.targetQuat, lerpAlpha);

      b.body.position.set(b.mesh.position.x, b.mesh.position.y, b.mesh.position.z);
      b.body.quaternion.set(
        b.mesh.quaternion.x,
        b.mesh.quaternion.y,
        b.mesh.quaternion.z,
        b.mesh.quaternion.w
      );
      b.body.velocity.set(0, 0, 0);
      b.body.angularVelocity.set(0, 0, 0);
    });
  }

  scatterZoneDoor(zoneId) {
    const pad = this.zonePads.find((p) => p.data.id === zoneId);
    if (!pad) return;

    pad.doorState = 'scattered';
    pad.assembleProgress = 0;
    pad.lightProgress = 0;
    pad.idleTimer = 0;
    pad.doorAssembly.scale.set(1, 0.001, 1);

    pad.blocks.forEach((b, idx) => {
      const spreadAngle = ((idx / pad.blocks.length) - 0.5) * Math.PI * 1.4;
      const outwardX = Math.sin(spreadAngle) * (5 + Math.random() * 6);
      const outwardY = 3.2 + Math.random() * 4.5;
      const outwardZ = (Math.random() - 0.5) * 9;

      b.body.wakeUp();
      b.body.velocity.set(outwardX, outwardY, outwardZ);
      b.body.angularVelocity.set(
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10,
        (Math.random() - 0.5) * 10
      );
    });
  }

  buildOpenWorldLandmarksAndFoliage() {
    const rampConfigs = [
      { x: -16, z: 6, rotY: 0 },
      { x: 18, z: -2, rotY: 0 }
    ];
    rampConfigs.forEach((rc) => {
      const gy = getTerrainHeight(rc.x, rc.z);
      const rampGroup = new THREE.Group();
      rampGroup.position.set(rc.x, gy, rc.z);
      rampGroup.rotation.y = rc.rotY;

      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(5.2, 0.28, 6.7),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      deck.position.set(0, 0.72, 0);
      deck.rotation.x = 0.235;
      deck.castShadow = true;
      deck.receiveShadow = true;
      rampGroup.add(deck);

      const ringMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.75,
        roughness: 0.25
      });
      const ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 12, 32), ringMat);
      ringMesh.position.set(rc.x, gy + 3.6, rc.z - 4.2);
      this.worldGroup.add(ringMesh);
      this.stuntRings.push({
        mesh: ringMesh,
        mat: ringMat,
        x: rc.x,
        y: gy + 3.6,
        z: rc.z - 4.2,
        cooldown: 0
      });

      this.worldGroup.add(rampGroup);
      this.addGroundContactShadow(rc.x, rc.z, 3.0);
    });

    const stackColors = [0xef4444, 0x3b82f6, 0x22c55e, 0xfbbf24, 0xa855f7];
    const boxGeo = new THREE.BoxGeometry(1.1, 0.85, 1.1);
    const boxShape = new CANNON.Box(new CANNON.Vec3(0.55, 0.425, 0.55));

    for (let col = 0; col < 3; col++) {
      for (let row = 0; row < 4 - col; row++) {
        const bx = 13 + col * 1.25;
        const bz = 5;
        const gy = getTerrainHeight(bx, bz);
        const by = gy + 0.45 + row * 0.88;

        const mesh = new THREE.Mesh(
          boxGeo,
          new THREE.MeshStandardMaterial({ color: stackColors[(row + col) % stackColors.length] })
        );
        mesh.position.set(bx, by, bz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        this.worldGroup.add(mesh);

        const body = new CANNON.Body({
          mass: 0.65,
          shape: boxShape,
          position: new CANNON.Vec3(bx, by, bz),
          allowSleep: true
        });
        body.sleep();
        this.physicsWorld.world.addBody(body);
        this.physicsWorld.registerSync(mesh, body);
      }
    }

    const rockMat = new THREE.MeshStandardMaterial({
      color: 0xb45309,
      roughness: 0.88,
      flatShading: true
    });
    const boulderSpots = [
      [-24, 14, 1.6], [-42, 8, 2.2], [-22, -38, 1.9], [-58, -10, 2.4],
      [28, 12, 1.8], [48, -14, 2.1], [14, 38, 1.7], [-14, 42, 2.0],
      [54, 4, 2.3], [-52, 42, 2.1]
    ];

    boulderSpots.forEach(([rx, rz, scale]) => {
      const gy = getTerrainHeight(rx, rz);
      const cluster = new THREE.Group();
      cluster.position.set(rx, gy, rz);

      const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale, 0), rockMat);
      mainRock.position.y = scale * 0.55;
      mainRock.rotation.set(0.3, scale, 0.2);
      mainRock.castShadow = true;
      mainRock.receiveShadow = true;

      const sideRock = new THREE.Mesh(new THREE.DodecahedronGeometry(scale * 0.6, 0), rockMat);
      sideRock.position.set(scale * 0.95, scale * 0.32, scale * 0.4);
      sideRock.castShadow = true;

      cluster.add(mainRock, sideRock);
      this.worldGroup.add(cluster);
      this.addGroundContactShadow(rx, rz, scale * 1.4);

      const rockCollider = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Sphere(scale * 0.85),
        position: new CANNON.Vec3(rx, gy + scale * 0.5, rz)
      });
      this.physicsWorld.world.addBody(rockCollider);
    });

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
    const treePositions = [
      [-12, -10, 'pine', 0x0d9488], [-28, -22, 'broad', 0x65a30d], [-55, -25, 'broad', 0xf472b6],
      [-34, -52, 'broad', 0xf9a8d4], [12, -22, 'pine', 0x15803d], [34, -26, 'pine', 0x0f766e],
      [52, -32, 'pine', 0x14b8a6], [30, -56, 'pine', 0x0d9488], [-15, 16, 'broad', 0x65a30d],
      [-34, 22, 'broad', 0xd97706], [-56, 18, 'broad', 0xf59e0b], [-32, 48, 'broad', 0x65a30d],
      [16, 18, 'broad', 0x4d7c0f], [34, 20, 'broad', 0x16a34a], [56, 16, 'pine', 0x15803d],
      [32, 48, 'broad', 0x22c55e], [-62, -4, 'pine', 0x15803d], [62, -6, 'pine', 0x0f766e],
      [-42, -14, 'pine', 0x0d9488], [44, -24, 'broad', 0x14b8a6], [-24, 34, 'pine', 0x15803d],
      [24, 36, 'broad', 0x65a30d]
    ];

    treePositions.forEach(([tx, tz, type, leafHex], idx) => {
      const gy = getTerrainHeight(tx, tz);
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 2.0, 8), trunkMat);
      trunk.position.y = 1.0;

      const foliage = new THREE.Group();
      const leafMat = new THREE.MeshStandardMaterial({
        color: leafHex,
        roughness: 0.75,
        flatShading: true
      });

      if (type === 'pine') {
        [
          [2.0, 2.2, 2.2],
          [1.5, 1.9, 3.4],
          [1.0, 1.6, 4.5]
        ].forEach(([r, h, py]) => {
          const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), leafMat);
          cone.position.y = py;
          foliage.add(cone);
        });
      } else {
        const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.9, 1), leafMat);
        c1.position.y = 2.7;
        const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), leafMat);
        c2.position.set(0.9, 3.3, 0.5);
        foliage.add(c1, c2);
      }

      tree.add(trunk, foliage);
      tree.position.set(tx, gy - 0.05, tz);
      tree.traverse((c) => {
        if (c.isMesh) {
          c.castShadow = true;
          c.receiveShadow = true;
        }
      });
      this.worldGroup.add(tree);
      this.trees.push({ foliage, phase: idx * 0.6 });
      this.addGroundContactShadow(tx, tz, 2.2);

      const collider = new CANNON.Body({
        type: CANNON.Body.STATIC,
        shape: new CANNON.Cylinder(0.55, 0.55, 3.0, 8),
        position: new CANNON.Vec3(tx, gy + 1.5, tz)
      });
      this.physicsWorld.world.addBody(collider);
    });

    const grassCount = 1350;
    const bladeGeo = new THREE.ConeGeometry(0.13, 0.6, 3);
    bladeGeo.translate(0, 0.3, 0);
    const bladeMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      flatShading: true
    });

    this.grassInstances = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
    const tempColor = new THREE.Color();

    for (let i = 0; i < grassCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 10 + Math.random() * 69;
      const gx = Math.cos(a) * r;
      const gz = Math.sin(a) * r;
      const gy = getTerrainHeight(gx, gz);

      const scaleY = 0.7 + Math.random() * 0.9;
      const rotY = Math.random() * Math.PI * 2;
      this.grassData.push({ x: gx, y: gy, z: gz, scaleY, rotY, phase: Math.random() * Math.PI * 2 });

      if (gx < -25 && gz < -22) tempColor.setHex(0xf472b6);
      else if (gx > 22 && gz < -25) tempColor.setHex(0x2dd4bf);
      else if (gx > 24 && gz > 16) tempColor.setHex(0x22c55e);
      else tempColor.setHex(i % 3 === 0 ? 0xfbbf24 : 0x65a30d);

      this.grassInstances.setColorAt(i, tempColor);
    }
    this.grassInstances.instanceMatrix.needsUpdate = true;
    if (this.grassInstances.instanceColor) this.grassInstances.instanceColor.needsUpdate = true;
    this.worldGroup.add(this.grassInstances);

    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.92 });
    for (let i = 0; i < 16; i++) {
      const cloud = new THREE.Group();
      const puff1 = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6, 1), cloudMat);
      const puff2 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 1), cloudMat);
      puff2.position.set(2.8, -0.3, 0.5);
      const puff3 = new THREE.Mesh(new THREE.DodecahedronGeometry(2.5, 1), cloudMat);
      puff3.position.set(-2.7, -0.4, -0.4);

      cloud.add(puff1, puff2, puff3);
      const angle = (i / 16) * Math.PI * 2;
      const radius = 85 + (i % 3) * 20;
      cloud.position.set(Math.cos(angle) * radius, 24 + (i % 4) * 4, Math.sin(angle) * radius);
      this.worldGroup.add(cloud);
      this.clouds.push({ mesh: cloud, speed: 0.02 + (i % 3) * 0.01 });
    }
  }

  // All 15 orbs sit visibly along the main roads & trails + get a sky beacon when <= 3 remain!
  buildCollectibleTokens() {
    const tokenCoords = [
      // Main North Avenue (4 orbs right ahead of spawn)
      [0, 2, 1.0], [0, -14, 1.0], [0, -26, 1.0], [0, -40, 1.0],
      // NW Trail to StriSethu (2 orbs)
      [-15, -23, 1.0], [-30, -28, 1.0],
      // NE Trail to AI Safety (2 orbs)
      [14, -29, 1.0], [28, -34, 1.0],
      // SW Trail to Multi-Agent (2 orbs)
      [-16, 19, 1.0], [-32, 23, 1.0],
      // SE Trail to Connect (2 orbs)
      [16, 18, 1.0], [31, 22, 1.0],
      // East Trail to Engineers' Pit-Stop (2 orbs)
      [10, -12, 1.0], [16, -12, 1.0],
      // South Crossroads Plaza (1 orb right on the yellow road)
      [0, 14, 1.0]
    ];

    const coinGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.22, 18);
    coinGeo.rotateX(Math.PI / 2);
    const coinMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      metalness: 0.6,
      roughness: 0.2
    });

    const beamGeo = new THREE.CylinderGeometry(0.18, 0.55, 22, 12, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      depthWrite: false
    });

    tokenCoords.forEach(([tx, tz, heightOffset], idx) => {
      const gy = getTerrainHeight(tx, tz);
      const mesh = new THREE.Mesh(coinGeo, coinMat);
      mesh.position.set(tx, gy + heightOffset, tz);
      mesh.castShadow = true;
      this.worldGroup.add(mesh);

      const beacon = new THREE.Mesh(beamGeo, beamMat);
      beacon.position.set(tx, gy + 11, tz);
      beacon.visible = false;
      this.worldGroup.add(beacon);

      this.collectibleTokens.push({
        mesh,
        beacon,
        x: tx,
        baseY: gy + heightOffset,
        z: tz,
        phase: idx * 0.5,
        collected: false
      });
    });
  }

  buildLivingAmbientDetails() {
    const turbineSpots = [
      [-58, -46], [56, -42], [-58, 46]
    ];
    const towerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35 });

    turbineSpots.forEach(([wx, wz], idx) => {
      const gy = getTerrainHeight(wx, wz);
      const turbine = new THREE.Group();
      turbine.position.set(wx, gy, wz);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.35, 11, 10), towerMat);
      mast.position.y = 5.5;
      mast.castShadow = true;

      const rotor = new THREE.Group();
      rotor.position.set(0, 10.8, 0.3);

      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.6, 0.08), bladeMat);
        blade.position.y = 1.8;
        const pivot = new THREE.Group();
        pivot.rotation.z = (b / 3) * Math.PI * 2;
        pivot.add(blade);
        rotor.add(pivot);
      }

      turbine.add(mast, rotor);
      this.worldGroup.add(turbine);
      this.windTurbines.push({ rotor, speed: 1.4 + idx * 0.25 });
    });

    const moteCount = 260;
    const moteGeo = new THREE.BufferGeometry();
    this.dustPositions = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 140;
      this.dustPositions[i * 3 + 1] = 0.8 + Math.random() * 12;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }
    moteGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    const moteMat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.32,
      transparent: true,
      opacity: 0.75
    });
    this.dustMotes = new THREE.Points(moteGeo, moteMat);
    this.worldGroup.add(this.dustMotes);

    const birdMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    for (let i = 0; i < 6; i++) {
      const bird = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.25), birdMat);
      wingL.position.x = -0.4;
      const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.06, 0.25), birdMat);
      wingR.position.x = 0.4;
      bird.add(wingL, wingR);
      this.worldGroup.add(bird);

      this.skyBirds.push({
        group: bird,
        wingL,
        wingR,
        centerX: (i % 2 === 0 ? -1 : 1) * 28,
        centerZ: (i < 3 ? -1 : 1) * 24,
        radius: 16 + (i % 3) * 6,
        altitude: 17 + (i % 3) * 3,
        speed: 0.35 + (i % 2) * 0.12,
        phase: i * 1.1
      });
    }
  }

  update(elapsedTime, carPosition, isPaused = false, dt = 0.016) {
    if (!this.worldGroup.visible) return { activeZone: null, nearbyNPC: null };

    if (this.playerBubble && this.playerBubble.sprite.visible && carPosition) {
      this.playerBubble.sprite.position.set(
        carPosition.x,
        carPosition.y + 2.6 + Math.sin(elapsedTime * 3.2) * 0.1,
        carPosition.z
      );
      this.playerBubbleTimer -= dt;
      if (this.playerBubbleTimer <= 0) {
        this.playerBubble.sprite.visible = false;
      }
    }

    this.windTurbines.forEach((wt) => {
      wt.rotor.rotation.z += wt.speed * dt;
    });

    if (this.dustMotes && this.dustPositions) {
      for (let i = 0; i < this.dustPositions.length; i += 3) {
        this.dustPositions[i] += 0.35 * dt;
        this.dustPositions[i + 1] += Math.sin(elapsedTime * 1.5 + i) * 0.12 * dt;
        if (this.dustPositions[i] > 70) this.dustPositions[i] = -70;
      }
      this.dustMotes.geometry.attributes.position.needsUpdate = true;
    }

    this.skyBirds.forEach((b) => {
      const a = elapsedTime * b.speed + b.phase;
      b.group.position.set(
        b.centerX + Math.cos(a) * b.radius,
        b.altitude + Math.sin(elapsedTime * 2 + b.phase) * 0.6,
        b.centerZ + Math.sin(a) * b.radius
      );
      b.group.rotation.y = -a;
      const flap = Math.sin(elapsedTime * 8 + b.phase) * 0.38;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
    });

    const prevX = this.prevCarPos ? this.prevCarPos.x : carPosition ? carPosition.x : 0;
    const prevZ = this.prevCarPos ? this.prevCarPos.z : carPosition ? carPosition.z : 0;
    const remainingBefore = this.collectibleTokens.filter((t) => !t.collected).length;

    this.collectibleTokens.forEach((tok) => {
      if (tok.collected) return;
      tok.mesh.rotation.y = elapsedTime * 2.6 + tok.phase;
      tok.mesh.position.y = tok.baseY + Math.sin(elapsedTime * 3.0 + tok.phase) * 0.22;

      // Light up a tall golden sky-beam when 3 or fewer orbs remain so the last orb is easy to spot!
      if (tok.beacon) {
        tok.beacon.visible = remainingBefore <= 3;
        tok.beacon.rotation.y = elapsedTime * 1.5;
      }

      if (carPosition) {
        const sweptDistXZ = pointToSegmentDistXZ(
          tok.x,
          tok.z,
          prevX,
          prevZ,
          carPosition.x,
          carPosition.z
        );
        if (sweptDistXZ < 3.4) {
          tok.collected = true;
          tok.mesh.visible = false;
          if (tok.beacon) tok.beacon.visible = false;
          const totalCollected = this.collectibleTokens.filter((t) => t.collected).length;
          if (this.onTokenCollected) {
            this.onTokenCollected(totalCollected, this.collectibleTokens.length, false);
          }
        }
      }
    });

    if (carPosition) {
      this.prevCarPos = { x: carPosition.x, z: carPosition.z };
    }

    this.stuntRings.forEach((sr) => {
      sr.mesh.rotation.z = elapsedTime * 1.4;
      if (sr.cooldown > 0) {
        sr.cooldown -= dt;
        sr.mat.color.setHex(0x22c55e);
        sr.mat.emissive.setHex(0x16a34a);
      } else {
        sr.mat.color.setHex(0x38bdf8);
        sr.mat.emissive.setHex(0x0284c7);
      }

      if (carPosition && sr.cooldown <= 0) {
        const dXZ = Math.hypot(carPosition.x - sr.x, carPosition.z - sr.z);
        const dY = Math.abs(carPosition.y - sr.y);
        if (dXZ < 2.5 && dY < 2.4) {
          sr.cooldown = 2.5;
          const totalCollected = this.collectibleTokens.filter((t) => t.collected).length;
          if (this.onTokenCollected) {
            this.onTokenCollected(totalCollected, this.collectibleTokens.length, true);
          }
        }
      }
    });

    if (this.grassInstances) {
      for (let i = 0; i < this.grassData.length; i++) {
        const g = this.grassData[i];
        this.grassDummy.position.set(g.x, g.y + 0.02, g.z);
        this.grassDummy.rotation.set(
          Math.cos(elapsedTime * 2.0 + g.phase) * 0.14,
          g.rotY,
          Math.sin(elapsedTime * 2.4 + g.phase) * 0.16
        );
        this.grassDummy.scale.set(1, g.scaleY, 1);
        this.grassDummy.updateMatrix();
        this.grassInstances.setMatrixAt(i, this.grassDummy.matrix);
      }
      this.grassInstances.instanceMatrix.needsUpdate = true;
    }

    let nearbyNPC = null;
    let closestDist = 4.8;

    this.npcCars.forEach((npcObj, idx) => {
      npcObj.bubbleSprite.position.y =
        npcObj.baseBubbleY + Math.sin(elapsedTime * 2.6 + idx) * 0.14;
      npcObj.carMesh.position.y =
        getTerrainHeight(npcObj.data.position.x, npcObj.data.position.z) +
        0.52 +
        Math.sin(elapsedTime * 8 + idx) * 0.015;

      if (npcObj.flashTimer > 0) {
        npcObj.flashTimer -= dt;
        npcObj.headlightMat.emissiveIntensity = 1.6;
      } else {
        npcObj.headlightMat.emissiveIntensity = 0.3;
      }

      const dist = carPosition
        ? Math.hypot(
            carPosition.x - npcObj.data.position.x,
            carPosition.z - npcObj.data.position.z
          )
        : 999;

      if (dist < closestDist) {
        closestDist = dist;
        nearbyNPC = npcObj.data;

        const angleToPlayer = Math.atan2(
          carPosition.x - npcObj.data.position.x,
          carPosition.z - npcObj.data.position.z
        );
        const relSteer = THREE.MathUtils.clamp(
          Math.sin(angleToPlayer - npcObj.data.rotY) * 0.45,
          -0.4,
          0.4
        );
        npcObj.frontPivots.forEach((p) => {
          p.rotation.y += (relSteer - p.rotation.y) * 0.15;
        });

        if (npcObj.mode === 'idle') {
          npcObj.flashTimer = 0.45;
          this.drawSpeechBubble(npcObj, npcObj.data.greeting, 'speaker');
        }
      } else {
        npcObj.frontPivots.forEach((p) => {
          p.rotation.y *= 0.88;
        });
        if (npcObj.mode !== 'idle' && dist > 6.4) {
          this.drawSpeechBubble(npcObj, npcObj.data.idleTag, 'idle');
        }
      }
    });

    this.orbitingCubes.forEach((c) => {
      const a = elapsedTime * 1.1 + c.angleOffset;
      c.mesh.position.set(
        c.centerX + Math.cos(a) * c.radius,
        c.centerY + Math.sin(elapsedTime * 2.5 + c.angleOffset) * 0.5,
        c.centerZ + Math.sin(a) * c.radius
      );
      c.mesh.rotation.x = elapsedTime * 1.2;
      c.mesh.rotation.y = elapsedTime * 1.5;
    });

    let activeZonePrompt = null;

    this.zonePads.forEach((pad, idx) => {
      pad.label.position.y = pad.baseY + Math.sin(elapsedTime * 2.2 + idx) * 0.2;
      const scale = 1 + Math.sin(elapsedTime * 3 + idx) * 0.04;
      pad.ring.scale.set(scale, scale, 1);

      const distToPad = carPosition
        ? Math.hypot(carPosition.x - pad.data.position.x, carPosition.z - pad.data.position.z)
        : 999;

      const carInsidePad = distToPad <= 4.3 && !isPaused;

      if (carInsidePad) {
        if (pad.doorState !== 'assembling' && this.onZoneActivated) {
          this.onZoneActivated(pad.data.id);
        }
        pad.doorState = 'assembling';
        pad.idleTimer = 0;
        pad.assembleProgress = Math.min(pad.assembleProgress + 0.05, 1);
        pad.lightProgress = Math.min(pad.lightProgress + 0.05, 1);
        activeZonePrompt = pad.data;
      } else if (pad.doorState === 'assembling') {
        pad.doorState = 'standing_idle';
        pad.idleTimer = 0;
      }

      if (pad.doorState === 'assembling') {
        this.lockArchBlocks(pad, 0.16);

        const rise = Math.min(pad.lightProgress * 1.8, 1);
        pad.doorAssembly.scale.set(1, Math.max(0.001, rise), 1);

        const slideOpen = Math.max(0, (pad.lightProgress - 0.45) / 0.55);
        pad.leftDoor.position.x = -1.0 - slideOpen * 1.4;
        pad.rightDoor.position.x = 1.0 + slideOpen * 1.4;
        pad.lightCurtain.material.opacity = 0.4 + slideOpen * 0.55;

        const distToDoor = carPosition
          ? Math.hypot(carPosition.x - pad.doorBase.x, carPosition.z - pad.doorBase.z)
          : 999;
        if (pad.lightProgress > 0.65 && distToDoor < 2.4 && this.onGateEntered) {
          this.onGateEntered(pad.data);
        }
      } else if (pad.doorState === 'standing_idle') {
        pad.lightProgress = Math.max(pad.lightProgress - 0.14, 0.001);
        pad.doorAssembly.scale.set(1, pad.lightProgress, 1);

        this.lockArchBlocks(pad, 0.25);
        pad.idleTimer += dt;

        const distToDoor = carPosition
          ? Math.hypot(carPosition.x - pad.doorBase.x, carPosition.z - pad.doorBase.z)
          : 999;
        const carRammedDoor = distToDoor < 3.5;

        if (carRammedDoor || pad.idleTimer >= 5.0) {
          pad.doorState = 'scattered';
          pad.assembleProgress = 0;
          pad.blocks.forEach((b) => {
            b.body.wakeUp();
            if (!carRammedDoor) {
              b.body.velocity.set(
                (Math.random() - 0.5) * 0.9,
                0,
                (Math.random() - 0.5) * 1.4
              );
            }
          });
        }
      } else {
        pad.lightProgress = Math.max(pad.lightProgress - 0.14, 0.001);
        pad.doorAssembly.scale.set(1, pad.lightProgress, 1);

        pad.blocks.forEach((b) => {
          b.mesh.position.copy(b.body.position);
          b.mesh.quaternion.copy(b.body.quaternion);
        });
      }
    });

    this.trees.forEach((t) => {
      t.foliage.rotation.z = Math.sin(elapsedTime * 1.6 + t.phase) * 0.04;
    });

    this.clouds.forEach((c) => {
      c.mesh.position.x += c.speed;
      if (c.mesh.position.x > 130) c.mesh.position.x = -130;
    });

    return { activeZone: activeZonePrompt, nearbyNPC };
  }
}