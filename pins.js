import * as T from 'three';
import * as C from 'cannon-es';

const HEIGHT = 3.46, COM = 1.30, SPACING = 1.95;

// A single lathed shell. Closely spaced rings keep the painted stripes crisp
// without extra meshes or texture sampling.
function pinShell() {
  const profile = [
    [0, 0], [.25, 0], [.265, .01], [.27, .046], [.27, .055],
    [.30, .060], [.318, .09], [.352, .165], [.418, .345], [.505, .60],
    [.561, .82], [.579, .957], [.58, 1.03], [.564, 1.177], [.527, 1.33],
    [.471, 1.48], [.34, 1.755], [.285, 1.90], [.254, 2.018],
    [.253, 2.022], [.228, 2.165], [.227, 2.169], [.222, 2.259],
    [.222, 2.263], [.231, 2.406], [.232, 2.41], [.247, 2.49],
    [.296, 2.64], [.347, 2.78], [.375, 2.887], [.385, 2.986],
    [.376, 3.092], [.352, 3.194], [.313, 3.28], [.263, 3.35],
    [.20, 3.405], [.13, 3.439], [.065, 3.455], [0, HEIGHT]
  ];
  const shell = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y - COM)), 32);
  const colors = [], c = new T.Color();
  for (let i = 0; i < shell.attributes.position.count; ++i) {
    const y = profile[i % profile.length][1];
    const stripe = (y > 2.02 && y < 2.167) || (y > 2.261 && y < 2.408);
    c.set(y < .055 ? 0x646570 : stripe ? 0xed1223 : 0xfffdf8);
    c.multiplyScalar(.62 + .38 * Math.min(y * 2.3, 1));
    colors.push(c.r, c.g, c.b);
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  return shell;
}

function shadowTexture() {
  const size = 48;
  const data = new Uint8Array(size * size * 4).fill(255);
  for (let i = 0; i < size * size; ++i) {
    const u = (i % size + .5) * 2 / size - 1;
    const v = (Math.floor(i / size) + .5) * 2 / size - 1;
    data[i * 4 + 3] = 255 * Math.max(0, 1 - u * u - v * v) ** 3;
  }
  const map = new T.DataTexture(data, size, size);
  map.magFilter = map.minFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}

function makeBody(material) {
  const b = new C.Body({
    mass: 24, material, linearDamping: .44, angularDamping: .48,
    sleepSpeedLimit: .16, sleepTimeLimit: .32
  });
  // The flat foot keeps an untouched pin standing. Rounded sections allow
  // edge hits and pin-on-pin contacts to transfer spin and change direction.
  b.addShape(new C.Cylinder(.438, .273, .4, 8), new C.Vec3(0, .2 - COM, 0));
  for (const [y, r] of [[.652, .515], [1.02, .58], [1.369, .491],
                        [1.76, .316], [2.225, .227], [2.63, .291], [3.037, .386]]) {
    b.addShape(new C.Sphere(r), new C.Vec3(0, y - COM, 0));
  }
  return b;
}

export function makePins(onHit) {
  const root = new T.Group();
  const world = new C.World({gravity: new C.Vec3(0, -14.5, 0), allowSleep: true});
  world.solver.iterations = 10;
  const pinMat = new C.Material('lacquer'), laneMat = new C.Material('maple');
  const bumper = new C.Material('bumper');
  for (const [other, friction, restitution] of [
    [pinMat, .26, .53], [laneMat, .38, .23], [bumper, .24, .12]
  ]) {
    world.addContactMaterial(new C.ContactMaterial(pinMat, other, {friction, restitution}));
  }
  const ground = new C.Body({mass: 0, material: laneMat, shape: new C.Plane()});
  ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
  world.addBody(ground);

  const car = new C.Body({type: C.Body.KINEMATIC, material: bumper, allowSleep: false});
  car.addShape(new C.Box(new C.Vec3(1.025, .36, 1.94)), new C.Vec3(0, .49, .06));
  car.addShape(new C.Box(new C.Vec3(.85, .25, 1.04)), new C.Vec3(0, 1.10, .22));
  const ramp = new C.Quaternion();
  ramp.setFromEuler(-.615, 0, 0);
  car.addShape(new C.Box(new C.Vec3(.98, .073, .474)), new C.Vec3(0, .266, -2.14), ramp);
  world.addBody(car);

  const shell = pinShell();
  const paint = new T.MeshStandardMaterial({
    vertexColors: true, roughness: .21, metalness: .045
  });
  const blob = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  const shadeMap = shadowTexture();
  const rack = [];
  let live, active, tick, nextSound, strongest, source;
  for (let row = 0; row < 4; ++row) {
    for (let col = 0; col <= row; ++col) {
      const mesh = new T.Mesh(shell, paint);
      mesh.castShadow = mesh.receiveShadow = true;
      const shadow = new T.Mesh(blob, new T.MeshBasicMaterial({
        map: shadeMap, color: 0x191323, transparent: true, depthWrite: false
      }));
      const x = SPACING * (col - row * .5), z = -65 - SPACING * row * Math.sqrt(.75);
      const body = makeBody(pinMat);
      if (onHit) body.addEventListener('collide', e => {
        if (e.body.material === pinMat && e.body.id < body.id) return;
        const impact = Math.abs(e.contact.getImpactVelocityAlongNormal());
        if (impact > strongest) {
          strongest = impact;
          source = mesh.position;
        }
      });
      root.add(mesh, shadow);
      rack.push({body, mesh, shadow, x, z, bit: 1 << rack.length});
    }
  }
  const up = new T.Vector3();
  function sync({body, mesh, shadow, bit, x, z}) {
    mesh.position.copy(body.position);
    mesh.quaternion.copy(body.quaternion);
    up.set(0, 1, 0).applyQuaternion(mesh.quaternion);
    // Count a pin once it has tipped past recovery or flown off its spot.
    // An airborne pin spinning briefly upright must not add to the score twice.
    if (up.y < .82 || (body.position.x - x) ** 2 + (body.position.z - z) ** 2 > 3) {
      live &= ~bit;
    }
    // Damp rolling pins on the wood, leaving the initial transfer of
    // momentum and the airborne arc free of that additional drag.
    const rolling = up.y < .52 && body.position.y < .75;
    body.linearDamping = rolling ? .82 : .44;
    body.angularDamping = rolling ? .85 : .48;
    // Stretch the contact shadow along the pin as it tips.
    const flat = Math.hypot(up.x, up.z);
    shadow.position.set(body.position.x + .28 * up.x, .013, body.position.z + .28 * up.z);
    shadow.rotation.y = Math.atan2(up.x, up.z);
    shadow.scale.set(1.95, 1, 1.95 + 3.4 * flat);
    const gap = Math.max(0, body.position.y - Math.max(.56, COM * up.y + .27 * flat, -(HEIGHT - COM) * up.y));
    shadow.material.opacity = .58 / (1 + 3 * gap);
  }

  function reset(mask = 1023) {
    live = mask & 1023;
    active = false;
    tick = nextSound = 0;
    car.position.set(0, 0, 0);
    car.velocity.setZero();
    for (const p of rack) {
      const {body, mesh, shadow, bit, x, z} = p;
      if (body.world) world.removeBody(body);
      mesh.visible = shadow.visible = !!(mask & bit);
      if (!mesh.visible) continue;
      body.position.set(x, COM, z);
      body.quaternion.set(0, 0, 0, 1);
      body.force.setZero();
      body.torque.setZero();
      body.aabbNeedsUpdate = true;
      world.addBody(body);
      body.updateInertiaWorld(true);
      body.sleep();
      sync(p);
    }
    world.collisionMatrix.reset();
    world.collisionMatrixPrevious.reset();
  }

  function step(dt, {x, z, yaw, speed}) {
    if (z > -60 && !active) return;
    active = true;
    const vx = Math.sin(yaw) * speed, vz = -Math.cos(yaw) * speed;
    // Integrate the kinematic body into this tick's target pose.
    car.position.set(x - dt * vx, 0, z - dt * vz);
    car.quaternion.setFromEuler(0, -yaw, 0);
    car.velocity.set(vx, 0, vz);
    car.aabbNeedsUpdate = true;
    // Compound shapes can produce many contacts in one tick. Emit the
    // strongest transient only, with a brief gap before the next one.
    strongest = 1.8;
    world.step(dt);
    if (strongest > 1.8 && tick >= nextSound) {
      onHit(strongest, source);
      nextSound = tick + .031;
    }
    tick += dt;
    for (const p of rack) if (p.body.world) sync(p);
  }

  function speed() {
    let sq = 0;
    for (const {body} of rack) if (body.world) {
      sq = Math.max(sq, body.velocity.lengthSquared(), body.angularVelocity.lengthSquared() * .36);
    }
    return Math.sqrt(sq);
  }

  reset();
  return {root, reset, step, standing: () => live, speed,
    positions: () => rack.map(p => p.body.world ? p.mesh.position : null)};
}
