import * as CANNON from 'cannon-es';
import { getTerrainHeight } from '../world/terrainHeights.js';

export class PhysicsWorld {
  constructor() {
    this.world = new CANNON.World();
    this.world.gravity.set(0, -18, 0);
    this.world.broadphase = new CANNON.SAPBroadphase(this.world);
    this.world.allowSleep = true;

    this.defaultMaterial = new CANNON.Material('default');
    this.wheelMaterial = new CANNON.Material('wheel');

    const wheelGroundContact = new CANNON.ContactMaterial(
      this.wheelMaterial,
      this.defaultMaterial,
      {
        friction: 0.35,
        restitution: 0.1,
        contactEquationStiffness: 1000
      }
    );

    const defaultContact = new CANNON.ContactMaterial(
      this.defaultMaterial,
      this.defaultMaterial,
      {
        friction: 0.5,
        restitution: 0.2
      }
    );

    this.world.addContactMaterial(wheelGroundContact);
    this.world.addContactMaterial(defaultContact);
    this.world.defaultContactMaterial = defaultContact;

    this.syncList = [];
    this.createGround();
  }

  createGround() {
    const groundBody = new CANNON.Body({
      type: CANNON.Body.STATIC,
      shape: new CANNON.Cylinder(88, 88, 1.0, 32),
      position: new CANNON.Vec3(0, -0.5, 0),
      material: this.defaultMaterial
    });
    this.world.addBody(groundBody);
  }

  registerSync(mesh, body) {
    this.syncList.push({ mesh, body });
  }

  step(dt) {
    this.world.step(1 / 60, dt, 3);

    // Find the RC jeep chassis (mass === 60) to apply directional impact & wake up the whole hit letter
    const chassis = this.world.bodies.find((b) => b.mass === 60);

    for (const body of this.world.bodies) {
      if (body.type === CANNON.Body.DYNAMIC && body.mass < 10) {
        // 1. Check direct impact with the RC jeep and wake up neighboring blocks of that letter
        if (chassis) {
          const dx = body.position.x - chassis.position.x;
          const dy = body.position.y - chassis.position.y;
          const dz = body.position.z - chassis.position.z;
          const distXZ = Math.hypot(dx, dz);

          if (distXZ < 2.2 && Math.abs(dy) < 2.4) {
            const impactSpeed = Math.max(
              Math.hypot(chassis.velocity.x, chassis.velocity.z),
              4.0
            );

            // Wake up this block + every sleeping block within the same letter (radius 2.4m)
            for (const neighbor of this.world.bodies) {
              if (
                neighbor.type === CANNON.Body.DYNAMIC &&
                neighbor.mass < 10 &&
                neighbor.sleepState === CANNON.Body.SLEEPING
              ) {
                const ndx = neighbor.position.x - body.position.x;
                const ndz = neighbor.position.z - body.position.z;
                if (Math.hypot(ndx, ndz) < 2.4) {
                  neighbor.wakeUp();
                }
              }
            }

            // Apply proportional impact velocity in the direction of the car's hit
            if (distXZ < 1.85 && Math.abs(dy) < 1.35) {
              body.wakeUp();
              const nx = dx / (distXZ || 1);
              const nz = dz / (distXZ || 1);
              body.velocity.set(
                chassis.velocity.x * 0.85 + nx * impactSpeed * 0.65,
                Math.max(body.velocity.y, impactSpeed * 0.35),
                chassis.velocity.z * 0.85 + nz * impactSpeed * 0.65
              );
              body.angularVelocity.set(
                (Math.random() - 0.5) * impactSpeed * 0.9,
                (Math.random() - 0.5) * impactSpeed * 0.9,
                (Math.random() - 0.5) * impactSpeed * 0.9
              );
            }
          }
        }

        if (body.sleepState === CANNON.Body.SLEEPING) continue;

        // 2. Keep active blocks resting on the sculpted terrain elevation
        const floorY = getTerrainHeight(body.position.x, body.position.z) + 0.22;
        if (body.position.y < floorY && floorY > -0.5) {
          body.position.y = floorY;
          if (body.velocity.y < 0) body.velocity.y = 0;
          body.velocity.x *= 0.85;
          body.velocity.z *= 0.85;
        }
      }
    }

    for (const item of this.syncList) {
      item.mesh.position.copy(item.body.position);
      item.mesh.quaternion.copy(item.body.quaternion);
    }
  }
}