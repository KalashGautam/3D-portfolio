import * as THREE from 'three';
import * as CANNON from 'cannon-es';

const LETTER_PATTERNS = {
  K: [
    [1, 0, 0, 1],
    [1, 0, 1, 0],
    [1, 1, 0, 0],
    [1, 0, 1, 0],
    [1, 0, 0, 1]
  ],
  A: [
    [0, 1, 1, 0],
    [1, 0, 0, 1],
    [1, 1, 1, 1],
    [1, 0, 0, 1],
    [1, 0, 0, 1]
  ],
  L: [
    [1, 0, 0, 0],
    [1, 0, 0, 0],
    [1, 0, 0, 0],
    [1, 0, 0, 0],
    [1, 1, 1, 1]
  ],
  S: [
    [0, 1, 1, 1],
    [1, 0, 0, 0],
    [0, 1, 1, 0],
    [0, 0, 0, 1],
    [1, 1, 1, 0]
  ],
  H: [
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [1, 1, 1, 1],
    [1, 0, 0, 1],
    [1, 0, 0, 1]
  ],
  G: [
    [0, 1, 1, 1],
    [1, 0, 0, 0],
    [1, 0, 1, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 1]
  ],
  U: [
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [1, 0, 0, 1],
    [0, 1, 1, 0]
  ],
  T: [
    [1, 1, 1, 1],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 1, 1, 0],
    [0, 1, 1, 0]
  ],
  M: [
    [1, 0, 0, 0, 1],
    [1, 1, 0, 1, 1],
    [1, 0, 1, 0, 1],
    [1, 0, 0, 0, 1],
    [1, 0, 0, 0, 1]
  ]
};

const PALETTE = [
  0xe63946, // Coral Red
  0xf59e0b, // Warm Amber
  0xfacc15, // Sun Gold
  0x10b981, // Emerald
  0x06b6d4, // Cyan
  0x3b82f6, // Cobalt
  0xa855f7  // Amethyst
];

export function createKnockableName(parentGroup, physicsWorld) {
  const blockSize = 0.42;
  const gap = 0.02;
  const step = blockSize + gap;
  const letterSpacing = 0.62;
  const wordGap = 1.6;

  const boxGeo = new THREE.BoxGeometry(blockSize, blockSize, blockSize);
  const boxShape = new CANNON.Box(
    new CANNON.Vec3(blockSize / 2, blockSize / 2, blockSize / 2)
  );

  const words = ['KALASH', 'GAUTAM'];

  let totalWidth = 0;
  words.forEach((word, wIdx) => {
    for (let c = 0; c < word.length; c++) {
      const grid = LETTER_PATTERNS[word[c]];
      totalWidth += grid[0].length * step;
      if (c < word.length - 1) totalWidth += letterSpacing;
    }
    if (wIdx < words.length - 1) totalWidth += wordGap;
  });

  let cursorX = -totalWidth / 2;
  const lineZ = -2.5;

  words.forEach((word, wIdx) => {
    for (let charIdx = 0; charIdx < word.length; charIdx++) {
      const char = word[charIdx];
      const grid = LETTER_PATTERNS[char];
      const rows = grid.length;
      const cols = grid[0].length;

      const mat = new THREE.MeshStandardMaterial({
        color: PALETTE[(charIdx + wIdx * 3) % PALETTE.length],
        roughness: 0.38
      });

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (grid[r][c] === 0) continue;

          const x = cursorX + c * step + blockSize / 2;
          const y = (rows - 1 - r) * step + blockSize / 2 + 0.01;

          const mesh = new THREE.Mesh(boxGeo, mat);
          mesh.position.set(x, y, lineZ);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          parentGroup.add(mesh);

          const body = new CANNON.Body({
            mass: 0.25,
            shape: boxShape,
            position: new CANNON.Vec3(x, y, lineZ),
            linearDamping: 0.2,
            angularDamping: 0.25,
            allowSleep: true,
            sleepSpeedLimit: 0.25,
            sleepTimeLimit: 0.1
          });

          // Start asleep so overhanging letters (K, A, L, S, G, U, T) stay perfectly intact
          // until the RC jeep physically rams into them!
          body.sleep();

          physicsWorld.world.addBody(body);
          physicsWorld.registerSync(mesh, body);
        }
      }

      cursorX += cols * step + letterSpacing;
    }
    cursorX += wordGap - letterSpacing;
  });
}