import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { getSurfaceHeight } from '../world/terrainHeights.js';

export class RCJeep {
  constructor(scene, physicsWorld) {
    this.scene = scene;
    this.physicsWorld = physicsWorld;

    this.input = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      boost: false
    };

    this.heading = 0;
    this.speed = 0;
    this.wheelSpin = 0;
    this.steerAngle = 0;
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.flatArenaMode = false;
    this.goldenTurboUnlocked = false;

    this.visualPitch = 0;
    this.visualRoll = 0;

    this.buildPhysicsBody();
    this.buildVisualMesh();
    this.bindControls();
  }

  buildPhysicsBody() {
    const shape = new CANNON.Box(new CANNON.Vec3(0.85, 0.45, 1.5));
    this.chassisBody = new CANNON.Body({
      mass: 60,
      shape,
      position: new CANNON.Vec3(0, 0.55, 8),
      linearDamping: 0.3,
      angularDamping: 0.95,
      allowSleep: false
    });
    this.chassisBody.angularFactor.set(0, 1, 0);
    this.physicsWorld.world.addBody(this.chassisBody);
  }

  buildVisualMesh() {
    this.carGroup = new THREE.Group();
    this.bodyTiltGroup = new THREE.Group();
    this.carGroup.add(this.bodyTiltGroup);

    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d');
    const grad = sCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.55)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 3.8),
      new THREE.MeshBasicMaterial({
        map: new THREE.CanvasTexture(shadowCanvas),
        transparent: true,
        depthWrite: false
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.48;
    this.carGroup.add(contactShadow);

    this.underglowMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      depthWrite: false
    });
    this.underglowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 3.6), this.underglowMat);
    this.underglowMesh.rotation.x = -Math.PI / 2;
    this.underglowMesh.position.y = -0.44;
    this.carGroup.add(this.underglowMesh);

    this.bodyMat = new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d1e2c, roughness: 0.7 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xa8dadc,
      roughness: 0.15,
      metalness: 0.2
    });
    const lightMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfef08a,
      emissiveIntensity: 0.8
    });

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.55, 3.05), this.bodyMat);
    lowerBody.position.y = 0.05;
    this.bodyTiltGroup.add(lowerBody);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 1.55), this.bodyMat);
    cabin.position.set(0, 0.55, 0.28);
    this.bodyTiltGroup.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.44, 0.12), glassMat);
    windshield.position.set(0, 0.55, -0.52);
    windshield.rotation.x = -0.25;
    this.bodyTiltGroup.add(windshield);

    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.2), darkMat);
    rack.position.set(0, 0.85, 0.28);
    this.bodyTiltGroup.add(rack);

    this.roofCrown = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        metalness: 0.8,
        roughness: 0.15
      })
    );
    this.roofCrown.position.set(0, 1.18, 0.28);
    this.roofCrown.visible = false;
    this.bodyTiltGroup.add(this.roofCrown);

    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.25), darkMat);
    frontBumper.position.set(0, -0.05, -1.56);
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.25), darkMat);
    rearBumper.position.set(0, -0.05, 1.56);

    const headLightL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), lightMat);
    headLightL.rotation.x = Math.PI / 2;
    headLightL.position.set(-0.52, 0.12, -1.54);

    const headLightR = headLightL.clone();
    headLightR.position.x = 0.52;

    this.bodyTiltGroup.add(frontBumper, rearBumper, headLightL, headLightR);

    this.wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.32, 18);
    tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.34, 10);
    rimGeo.rotateZ(Math.PI / 2);
    this.rimMat = new THREE.MeshStandardMaterial({ color: 0xf1faee, roughness: 0.4 });

    const offsets = [
      [-0.9, -0.15, -1.0],
      [0.9, -0.15, -1.0],
      [-0.9, -0.15, 1.0],
      [0.9, -0.15, 1.0]
    ];

    offsets.forEach(([x, y, z]) => {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);

      const spinner = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, darkMat);
      const rim = new THREE.Mesh(rimGeo, this.rimMat);
      spinner.add(tire, rim);

      pivot.add(spinner);
      this.carGroup.add(pivot);
      this.wheels.push({ pivot, spinner });
    });

    this.carGroup.traverse((c) => {
      if (c.isMesh && c !== contactShadow && c !== this.underglowMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });

    this.scene.add(this.carGroup);
  }

  unlockGoldenTurbo() {
    this.goldenTurboUnlocked = true;

    if (this.bodyMat) {
      this.bodyMat.color.setHex(0xfacc15);
      this.bodyMat.emissive.setHex(0xd97706);
      this.bodyMat.emissiveIntensity = 0.35;
      this.bodyMat.metalness = 0.75;
      this.bodyMat.roughness = 0.2;
      this.bodyMat.needsUpdate = true;
    }

    if (this.rimMat) {
      this.rimMat.color.setHex(0x38bdf8);
      this.rimMat.emissive.setHex(0x0284c7);
      this.rimMat.emissiveIntensity = 0.5;
      this.rimMat.needsUpdate = true;
    }

    if (this.underglowMat) {
      this.underglowMat.opacity = 0.5;
    }

    if (this.roofCrown) {
      this.roofCrown.visible = true;
    }
  }

  bindControls() {
    window.addEventListener('keydown', (e) => {
      if (
        document.activeElement &&
        (document.activeElement.tagName === 'INPUT' ||
          document.activeElement.tagName === 'TEXTAREA')
      ) {
        return;
      }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.boost = true;
          break;
        case 'Space':
          this.hop();
          break;
        case 'KeyR':
          this.reset();
          break;
      }
    });

    window.addEventListener('keyup', (e) => {
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          this.input.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          this.input.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          this.input.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          this.input.right = false;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          this.input.boost = false;
          break;
      }
    });

    const bindTouch = (id, key, onPress = null) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const start = (e) => {
        e.preventDefault();
        if (key) this.input[key] = true;
        if (onPress) onPress();
      };
      const end = (e) => {
        e.preventDefault();
        if (key) this.input[key] = false;
      };
      btn.addEventListener('touchstart', start, { passive: false });
      btn.addEventListener('touchend', end, { passive: false });
      btn.addEventListener('touchcancel', end, { passive: false });
      btn.addEventListener('pointerdown', start);
      btn.addEventListener('pointerup', end);
      btn.addEventListener('pointerleave', end);
    };

    bindTouch('btn-left', 'left');
    bindTouch('btn-right', 'right');
    bindTouch('btn-gas', 'forward');
    bindTouch('btn-brake', 'backward');
    bindTouch('btn-hop', null, () => this.hop());
    bindTouch('btn-reset', null, () => this.reset());
  }

  hop() {
    if (this.isGrounded) {
      this.verticalVelocity = this.goldenTurboUnlocked ? 10.2 : 8.2;
      this.isGrounded = false;
    }
  }

  reset() {
    this.heading = 0;
    this.speed = 0;
    this.verticalVelocity = 0;
    this.chassisBody.position.set(0, 0.6, 8);
    this.chassisBody.quaternion.set(0, 0, 0, 1);
    this.chassisBody.velocity.set(0, 0, 0);
    this.chassisBody.angularVelocity.set(0, 0, 0);
  }

  getSpeed() {
    return Math.abs(this.speed);
  }

  getPosition() {
    return this.carGroup.position;
  }

  update(isPaused = false, dt = 0.016) {
    const baseMax = this.goldenTurboUnlocked ? 17.5 : 14;
    const boostMax = this.goldenTurboUnlocked ? 29 : 22;
    const maxSpeed = this.input.boost ? boostMax : baseMax;
    const accel = this.goldenTurboUnlocked ? 0.72 : 0.55;
    const friction = 0.92;
    const prevSpeed = this.speed;

    if (this.goldenTurboUnlocked && this.roofCrown) {
      this.roofCrown.rotation.y += 3.0 * dt;
    }

    if (!isPaused) {
      if (this.input.forward) {
        this.speed = Math.min(this.speed + accel, maxSpeed);
      } else if (this.input.backward) {
        this.speed = Math.max(this.speed - accel, -maxSpeed * 0.6);
      } else {
        this.speed *= friction;
      }

      const targetSteer = (this.input.left ? 1 : 0) - (this.input.right ? 1 : 0);
      this.steerAngle += (targetSteer * 0.45 - this.steerAngle) * 0.2;

      if (Math.abs(this.speed) > 0.15) {
        const reverseFactor = this.speed >= 0 ? 1 : -1;
        this.heading += this.steerAngle * 0.065 * reverseFactor;
      }
    } else {
      this.speed *= 0.85;
    }

    const vx = -Math.sin(this.heading) * this.speed;
    const vz = -Math.cos(this.heading) * this.speed;

    const nextX = this.chassisBody.position.x + vx * dt;
    const nextZ = this.chassisBody.position.z + vz * dt;

    const groundY = this.flatArenaMode ? 0 : getSurfaceHeight(nextX, nextZ);
    const rideHeight = 0.52;
    const targetGroundY = groundY + rideHeight;

    this.verticalVelocity -= 22 * dt;
    let nextY = this.chassisBody.position.y + this.verticalVelocity * dt;

    if (nextY <= targetGroundY && groundY > -1.0) {
      nextY = targetGroundY;
      this.verticalVelocity = 0;
      this.isGrounded = true;
    } else {
      this.isGrounded = false;
    }

    this.chassisBody.position.set(nextX, nextY, nextZ);
    this.chassisBody.velocity.set(vx, this.verticalVelocity, vz);

    const forwardX = nextX - Math.sin(this.heading) * 1.2;
    const forwardZ = nextZ - Math.cos(this.heading) * 1.2;
    const rightX = nextX + Math.cos(this.heading) * 0.9;
    const rightZ = nextZ - Math.sin(this.heading) * 0.9;

    const hFront = this.flatArenaMode ? 0 : getSurfaceHeight(forwardX, forwardZ);
    const hRight = this.flatArenaMode ? 0 : getSurfaceHeight(rightX, rightZ);

    const slopePitch = Math.atan2(hFront - groundY, 1.2);
    const slopeRoll = -Math.atan2(hRight - groundY, 0.9);

    const accelDelta = this.speed - prevSpeed;
    const suspensionPitch = THREE.MathUtils.clamp(accelDelta * 0.14, -0.12, 0.12);
    const suspensionRoll = -this.steerAngle * (this.speed / 16) * 0.18;

    this.visualPitch += (slopePitch + suspensionPitch - this.visualPitch) * 0.18;
    this.visualRoll += (slopeRoll + suspensionRoll - this.visualRoll) * 0.18;

    this.chassisBody.quaternion.setFromEuler(0, this.heading, 0);
    this.carGroup.position.copy(this.chassisBody.position);
    this.carGroup.rotation.set(0, this.heading, 0);
    this.bodyTiltGroup.rotation.set(this.visualPitch, 0, this.visualRoll);

    this.wheelSpin -= this.speed * 0.08;
    this.wheels.forEach((w, idx) => {
      if (idx < 2) w.pivot.rotation.y = this.steerAngle;
      w.spinner.rotation.x = this.wheelSpin;
    });
  }
}