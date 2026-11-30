import './style.css';
import * as THREE from 'three';
import { PhysicsWorld } from './Physics/physicsWorld.js';
import { WorldBuilder } from './world/WorldBuilder.js';
import { DomainDimension } from './world/DomainDimension.js';
import { RCJeep } from './vehicle/RCJeep.js';
import { UIManager } from './ui/UIManager.js';
import { AmbientAudio } from './audio/AmbientAudio.js';

const canvas = document.getElementById('webgl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  360
);

const physicsWorld = new PhysicsWorld();
const ambientAudio = new AmbientAudio();
const uiManager = new UIManager();
const jeep = new RCJeep(scene, physicsWorld);
const domainDimension = new DomainDimension(scene, physicsWorld);

uiManager.onToggleAudio = () => ambientAudio.toggleMute();

const domainFlash = document.getElementById('domain-flash');
const exitDomainBtn = document.getElementById('exit-domain-btn');
const identityPill = document.getElementById('identity-pill');
const speedValueEl = document.getElementById('speed-value');
const waterToast = document.getElementById('water-toast');

let isInDomain = false;
let isTransitioning = false;
let isRespawning = false;
let lastEnteredZone = null;

function enterDomainDimension(zone) {
  if (isInDomain || isTransitioning) return;
  isTransitioning = true;
  lastEnteredZone = zone;

  ambientAudio.playZoneActivationSound(zone.id);
  uiManager.showGatePrompt(null);
  uiManager.updateNPCDialogue(null);
  if (domainFlash) domainFlash.classList.add('active');

  setTimeout(() => {
    isInDomain = true;
    jeep.flatArenaMode = true;
    worldBuilder.setVisible(false);
    domainDimension.enter(zone);

    jeep.heading = 0;
    jeep.speed = 0;
    jeep.chassisBody.position.set(0, 0.55, 6);
    camOrbit.azimuthOffset = 0;

    if (identityPill) identityPill.classList.add('hidden');
    if (exitDomainBtn) exitDomainBtn.classList.remove('hidden');
    if (domainFlash) domainFlash.classList.remove('active');
    isTransitioning = false;
  }, 360);
}

function exitDomainDimension() {
  if (!isInDomain || isTransitioning) return;
  isTransitioning = true;

  uiManager.showExhibitCard(null);
  if (domainFlash) domainFlash.classList.add('active');

  setTimeout(() => {
    isInDomain = false;
    jeep.flatArenaMode = false;
    domainDimension.clear();
    worldBuilder.setVisible(true);

    if (lastEnteredZone) {
      worldBuilder.scatterZoneDoor(lastEnteredZone.id);
      const { x, z } = lastEnteredZone.position;
      const returnZ = z < 0 ? z + 6.2 : z - 6.2;
      jeep.chassisBody.position.set(x, 1.8, returnZ);
      jeep.heading = z < 0 ? 0 : Math.PI;
    } else {
      jeep.reset();
    }

    jeep.speed = 0;
    camOrbit.azimuthOffset = 0;
    if (exitDomainBtn) exitDomainBtn.classList.add('hidden');
    if (identityPill) identityPill.classList.remove('hidden');
    if (domainFlash) domainFlash.classList.remove('active');
    isTransitioning = false;
  }, 360);
}

if (exitDomainBtn) {
  exitDomainBtn.addEventListener('click', exitDomainDimension);
}

const worldBuilder = new WorldBuilder(
  scene,
  physicsWorld,
  (zoneId) => ambientAudio.playZoneActivationSound(zoneId),
  (zone) => enterDomainDimension(zone),
  (count, total, isStuntRing = false) => {
    // 1. Always update UI score & unlock badge FIRST so nothing can block 15/15
    uiManager.updateTokenCounter(count, total, isStuntRing);

    // 2. Trigger audio and Golden Turbo Jeep reward safely
    try {
      if (isStuntRing) {
        ambientAudio.playZoneActivationSound('connect');
      } else {
        ambientAudio.playOrbSound(count);
        if (count >= total && !jeep.goldenTurboUnlocked) {
          jeep.unlockGoldenTurbo();
          ambientAudio.playZoneActivationSound('ai-safety');
          worldBuilder.setPlayerSpeechBubble('★ 15/15 Orbs! Golden Turbo Jeep Unlocked!');
        }
      }
    } catch (err) {
      console.error('Reward trigger error:', err);
    }
  }
);

uiManager.onPlayerSpeak = (playerText) => {
  worldBuilder.setPlayerSpeechBubble(playerText);
};

uiManager.onNPCTyping = (npcId) => {
  worldBuilder.setNPCTyping(npcId);
};

uiManager.onNPCSpeak = (npcId, replyText) => {
  ambientAudio.playHopSound();
  worldBuilder.setNPCSpeechBubble(npcId, replyText);
};

const originalHop = jeep.hop.bind(jeep);
jeep.hop = () => {
  if (jeep.isGrounded) {
    ambientAudio.playHopSound();
  }
  originalHop();
};

const currentCamPos = new THREE.Vector3(0, 14, 20);
const currentLookAt = new THREE.Vector3(0, 1, 5);

const camOrbit = {
  azimuthOffset: 0,
  polar: 0.56,
  distance: 14,
  minDistance: 7,
  maxDistance: 30,
  isDragging: false,
  prevX: 0,
  prevY: 0,
  pinchStartDist: 0,
  pinchStartZoom: 14
};

function updateCameraFraming() {
  const aspect = window.innerWidth / window.innerHeight;
  camera.aspect = aspect;

  if (aspect < 1) {
    camera.fov = 62;
    if (!camOrbit.isDragging) camOrbit.distance = Math.max(camOrbit.distance, 18);
  } else {
    camera.fov = 50;
  }

  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}

canvas.addEventListener('mousedown', (e) => {
  if (uiManager.isModalOpen) return;
  camOrbit.isDragging = true;
  camOrbit.prevX = e.clientX;
  camOrbit.prevY = e.clientY;
});

window.addEventListener('mousemove', (e) => {
  if (!camOrbit.isDragging || uiManager.isModalOpen) return;
  const dx = e.clientX - camOrbit.prevX;
  const dy = e.clientY - camOrbit.prevY;
  camOrbit.prevX = e.clientX;
  camOrbit.prevY = e.clientY;

  camOrbit.azimuthOffset -= dx * 0.0065;
  camOrbit.polar = THREE.MathUtils.clamp(camOrbit.polar + dy * 0.005, 0.22, 1.25);
});

window.addEventListener('mouseup', () => {
  camOrbit.isDragging = false;
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (uiManager.isModalOpen) return;
    e.preventDefault();
    camOrbit.distance = THREE.MathUtils.clamp(
      camOrbit.distance + e.deltaY * 0.012,
      camOrbit.minDistance,
      camOrbit.maxDistance
    );
  },
  { passive: false }
);

canvas.addEventListener(
  'touchstart',
  (e) => {
    if (uiManager.isModalOpen) return;
    if (e.touches.length === 1) {
      camOrbit.isDragging = true;
      camOrbit.prevX = e.touches[0].clientX;
      camOrbit.prevY = e.touches[0].clientY;
    } else if (e.touches.length === 2) {
      camOrbit.isDragging = false;
      camOrbit.pinchStartDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      camOrbit.pinchStartZoom = camOrbit.distance;
    }
  },
  { passive: true }
);

canvas.addEventListener(
  'touchmove',
  (e) => {
    if (uiManager.isModalOpen) return;
    if (e.touches.length === 1 && camOrbit.isDragging) {
      const dx = e.touches[0].clientX - camOrbit.prevX;
      const dy = e.touches[0].clientY - camOrbit.prevY;
      camOrbit.prevX = e.touches[0].clientX;
      camOrbit.prevY = e.touches[0].clientY;

      camOrbit.azimuthOffset -= dx * 0.0075;
      camOrbit.polar = THREE.MathUtils.clamp(camOrbit.polar + dy * 0.006, 0.22, 1.25);
    } else if (e.touches.length === 2 && camOrbit.pinchStartDist > 0) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = camOrbit.pinchStartDist / Math.max(currentDist, 1);
      camOrbit.distance = THREE.MathUtils.clamp(
        camOrbit.pinchStartZoom * scale,
        camOrbit.minDistance,
        camOrbit.maxDistance
      );
    }
  },
  { passive: true }
);

canvas.addEventListener('touchend', () => {
  camOrbit.isDragging = false;
  camOrbit.pinchStartDist = 0;
});

updateCameraFraming();
window.addEventListener('resize', updateCameraFraming);

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  physicsWorld.step(dt);
  jeep.update(uiManager.isModalOpen || isTransitioning, dt);

  const carPos = jeep.getPosition();
  const carSpeed = jeep.getSpeed();

  if (speedValueEl) {
    speedValueEl.textContent = Math.round(carSpeed * 2.4);
  }

  ambientAudio.updateCarSound(carSpeed, jeep.input.boost);

  let activeNPC = null;

  if (!isInDomain) {
    const { activeZone, nearbyNPC } = worldBuilder.update(elapsed, carPos, uiManager.isModalOpen, dt);
    activeNPC = nearbyNPC;
    uiManager.showGatePrompt(activeZone);
    uiManager.updateNPCDialogue(nearbyNPC);

    const distFromCenter = Math.hypot(carPos.x, carPos.z);
    if (distFromCenter > 86 && !isRespawning) {
      isRespawning = true;
      ambientAudio.playSplashSound();
      if (waterToast) waterToast.classList.remove('hidden');
      setTimeout(() => {
        jeep.reset();
        camOrbit.azimuthOffset = 0;
        if (waterToast) waterToast.classList.add('hidden');
        isRespawning = false;
      }, 650);
    }
  } else {
    const { activeExhibit, hitExitPortal } = domainDimension.update(elapsed, carPos);
    uiManager.showExhibitCard(activeExhibit);

    const distFromArenaCenter = Math.hypot(carPos.x, carPos.z);
    if (distFromArenaCenter > 24.2) {
      const angle = Math.atan2(carPos.z, carPos.x);
      jeep.chassisBody.position.x = Math.cos(angle) * 24.2;
      jeep.chassisBody.position.z = Math.sin(angle) * 24.2;
    }

    if (hitExitPortal) {
      exitDomainDimension();
    }
  }

  const effectiveDist =
    activeNPC && !camOrbit.isDragging
      ? Math.min(camOrbit.distance, window.innerWidth < 900 ? 15 : 11.2)
      : camOrbit.distance;

  const totalAzimuth = jeep.heading + camOrbit.azimuthOffset;
  const horizDist = effectiveDist * Math.cos(camOrbit.polar);
  const offsetX = Math.sin(totalAzimuth) * horizDist;
  const offsetY = effectiveDist * Math.sin(camOrbit.polar);
  const offsetZ = Math.cos(totalAzimuth) * horizDist;

  const targetCamPos = new THREE.Vector3(
    carPos.x + offsetX,
    carPos.y + offsetY,
    carPos.z + offsetZ
  );
  currentCamPos.lerp(targetCamPos, 0.09);
  camera.position.copy(currentCamPos);

  const lookAheadX = -Math.sin(jeep.heading) * 2.0;
  const lookAheadZ = -Math.cos(jeep.heading) * 2.0;
  const targetLook = new THREE.Vector3(
    carPos.x + lookAheadX,
    carPos.y + (activeNPC ? 1.35 : 0.9),
    carPos.z + lookAheadZ
  );
  currentLookAt.lerp(targetLook, 0.14);
  camera.lookAt(currentLookAt);

  renderer.render(scene, camera);
}

animate();