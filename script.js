const scene = new THREE.Scene();
scene.background = new THREE.Color("#e98bb5");
scene.fog = new THREE.Fog("#e98bb5", 120, 330);
const camera = new THREE.PerspectiveCamera(
  60,
  innerWidth / innerHeight,
  1,
  1000
);
camera.rotation.order = "YXZ";
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const trail = (z) => Math.sin(z / 35) * 18; // the path winds left and right

scene.add(new THREE.HemisphereLight("#ffd6ea", "#1d2a44", 0.7));
const sun = new THREE.DirectionalLight("#ffb27a", 1);
sun.position.set(-80, 60, 30);
scene.add(sun);

// random bumpy noise for the mountain shapes
const hash = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    f = x - i,
    k = y - j,
    u = f * f * (3 - 2 * f),
    v = k * k * (3 - 2 * k);
  const a = hash(i, j),
    b = hash(i + 1, j),
    c = hash(i, j + 1),
    d = hash(i + 1, j + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function height(x, z) {
  // warp the ground a bit so ridges twist like real ones
  const wx = x + noise(x * 0.02, z * 0.02) * 30,
    wz = z + noise(x * 0.02 + 9, z * 0.02 + 4) * 30;
  let h = 0,
    amp = 1,
    f = 0.012,
    prev = 1;
  for (let o = 0; o < 7; o++) {
    let r = 1 - Math.abs(noise(wx * f, wz * f) * 2 - 1);
    r *= r;
    h += r * amp * prev;
    prev = Math.min(1, r * 1.6);
    amp *= 0.5;
    f *= 2.1;
  }
  const t = Math.min(1, Math.max(0, (Math.abs(x - trail(z)) - 8) / 65));
  return h * 52 * t * t * (3 - 2 * t) + noise(x * 0.15, z * 0.15) * 0.8;
}

const geo = new THREE.PlaneGeometry(400, 400, 399, 399);
geo.rotateX(-Math.PI / 2);
const p = geo.attributes.position,
  colors = [];
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
geo.computeVertexNormals();
const C = (col) => new THREE.Color(col),
  rock = C("#4d4a52"),
  rock2 = C("#6e6560"),
  snow = C("#eef0f8"),
  forest = C("#1b3328"),
  dirt = C("#8a6a52");
const step = (a, b, v) => Math.min(1, Math.max(0, (v - a) / (b - a)));
for (let i = 0; i < p.count; i++) {
  const x = p.getX(i),
    y = p.getY(i),
    z = p.getZ(i),
    flat = geo.attributes.normal.getY(i),
    n = noise(x * 0.3, z * 0.3);
  const c = rock.clone().lerp(rock2, noise(x * 0.08, y * 0.5));
  c.lerp(forest, (1 - step(12, 20, y + n * 6)) * step(0.45, 0.7, flat));
  c.lerp(snow, step(22, 30, y + n * 9) * step(0.4, 0.65, flat + n * 0.15));
  c.lerp(dirt, 1 - step(2.5, 4.5, Math.abs(x - trail(z)) + n));
  c.multiplyScalar(0.92 + n * 0.16);
  colors.push(c.r, c.g, c.b);
}
geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
scene.add(
  new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
  )
);

// pine trees
const trees = new THREE.InstancedMesh(
  new THREE.ConeGeometry(1, 4, 7),
  new THREE.MeshStandardMaterial({ color: "#14291f", roughness: 1 }),
  5000
);
const dummy = new THREE.Object3D();
for (let i = 0, tries = 0; i < 5000 && tries < 40000; tries++) {
  const x = (hash(tries, 1) - 0.5) * 300,
    z = (hash(tries, 2) - 0.5) * 400,
    y = height(x, z);
  if (y > 16 || Math.abs(x - trail(z)) < 15) continue;
  const k = 0.5 + hash(tries, 3) * 0.8;
  dummy.position.set(x, y + 1.6 * k, z);
  dummy.scale.set(k, k, k);
  dummy.updateMatrix();
  trees.setMatrixAt(i, dummy.matrix);
  trees.count = ++i;
}
scene.add(trees);

// gradient evening sky
const sky = document.createElement("canvas");
sky.width = 2;
sky.height = 256;
const sg = sky.getContext("2d"),
  grad = sg.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0, "#27396b");
grad.addColorStop(0.4, "#a97ba8");
grad.addColorStop(0.55, "#f0a9a4");
grad.addColorStop(1, "#f0a9a4");
sg.fillStyle = grad;
sg.fillRect(0, 0, 2, 256);
scene.background = new THREE.CanvasTexture(sky);
scene.fog = new THREE.Fog("#c493a8", 70, 330);

// floating photos
const frames = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(),
    z = 120 - i * 45,
    side = i % 2 ? 1 : -1;
  const border = new THREE.Mesh(
    new THREE.PlaneGeometry(15, 19),
    new THREE.MeshBasicMaterial({ color: "#ff1493", side: THREE.DoubleSide })
  );
  const pic = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 17.5),
    new THREE.MeshBasicMaterial({ color: "#ffd1e8", fog: false })
  );
  pic.position.z = 0.1;
  g.add(border, pic);
  g.position.set(trail(z) + side * 11, 10, z);
  g.rotation.y = -side * 0.6;
  scene.add(g);
  frames.push({ g, pic, border });
  setPhoto(i, PHOTOS[i]);
}
function setPhoto(i, url) {
  new THREE.TextureLoader().load(url, (t) => {
    t.minFilter = THREE.LinearFilter;
    // make the frame the same shape as the photo, so nothing gets cut off
    const r = t.image.width / t.image.height;
    const w = r > 1 ? 19 : 18 * r,
      h = r > 1 ? 19 / r : 18;
    const { pic, border } = frames[i];
    pic.scale.set(w / 13.5, h / 17.5, 1);
    border.scale.set((w + 1.4) / 15, (h + 1.4) / 19, 1);
    pic.material.map = t;
    pic.material.color.set("#fff");
    pic.material.needsUpdate = true;
  });
}
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
// life in the world
function dots(n, color, size, place) {
  const geo = new THREE.BufferGeometry(),
    a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set(place(i), i * 3);
  geo.setAttribute("position", new THREE.BufferAttribute(a, 3));
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color, size, fog: false })
  );
  pts.frustumCulled = false;
  scene.add(pts);
  return pts;
}
const rand = (a, b) => a + Math.random() * (b - a);
const flakes = dots(2500, "#ffffff", 0.35, () => [
  rand(-60, 60),
  rand(0, 60),
  rand(-200, 200),
]);
const lanterns = dots(220, "#ffc46b", 1.3, () => {
  const z = rand(-180, 170);
  return [trail(z) + rand(-25, 25), rand(4, 40), z];
});

const basic = (color) => new THREE.MeshLambertMaterial({ color });
const balloons = [
  "#ff1493",
  "#ffd84d",
  "#22e6ff",
  "#9b30ff",
  "#ff1493",
  "#ff7a45",
].map((col, i) => {
  const b = new THREE.Group();
  const top = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 16), basic(col));
  top.scale.y = 1.2;
  const basket = new THREE.Mesh(
    new THREE.BoxGeometry(2, 1.6, 2),
    basic("#6b432c")
  );
  basket.position.y = -9;
  b.add(top, basket);
  b.position.set((i % 2 ? 1 : -1) * rand(25, 60), rand(28, 50), 110 - i * 52);
  scene.add(b);
  return b;
});
const birds = Array.from({ length: 14 }, (_, i) => {
  const b = new THREE.Group();
  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(2, 0.1, 0.6),
      basic("#1a1420")
    );
    wing.position.x = side;
    const arm = new THREE.Group();
    arm.add(wing);
    b.add(arm);
  }
  scene.add(b);
  return b;
});
const bursts = [];
function firework(x, y, z) {
  const v = Array.from({ length: 150 }, () =>
    new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1))
      .normalize()
      .multiplyScalar(rand(6, 14))
  );
  const pts = dots(
    150,
    new THREE.Color().setHSL(Math.random(), 1, 0.65),
    1,
    () => [x, y, z]
  );
  bursts.push({ pts, v, life: 1.8 });
}
let nextBang = 0;
function liven(ms, dt) {
  const f = flakes.geometry.attributes.position;
  for (let i = 0; i < f.count; i++) {
    let y = f.getY(i) - dt * 5;
    if (y < 0) y = 60;
    f.setY(i, y);
    f.setX(i, f.getX(i) + Math.sin(ms / 700 + i) * dt);
  }
  f.needsUpdate = true;
  lanterns.position.y = Math.sin(ms / 1200) * 2;
  balloons.forEach(
    (b, i) => (b.position.y += Math.sin(ms / 1000 + i) * dt * 1.5)
  );
  birds.forEach((b, i) => {
    const a = ms / 5000 + i * 0.12;
    b.position.set(
      Math.cos(a) * 40 + (i % 4) * 3,
      32 + (i % 5),
      z - 60 + Math.sin(a) * 30
    );
    b.rotation.y = -a;
    b.children.forEach(
      (w, k) => (w.rotation.z = (k ? 1 : -1) * Math.sin(ms / 110 + i) * 0.6)
    );
  });
  if (ms > nextBang) {
    nextBang = ms + (z < -130 ? 300 : 1800);
    firework(trail(z - 70) + rand(-40, 40), rand(35, 60), z - rand(60, 110));
  }
  for (let k = bursts.length - 1; k >= 0; k--) {
    const b = bursts[k],
      a = b.pts.geometry.attributes.position;
    b.v.forEach((v, i) => {
      v.y -= dt * 5;
      a.setXYZ(
        i,
        a.getX(i) + v.x * dt,
        a.getY(i) + v.y * dt,
        a.getZ(i) + v.z * dt
      );
    });
    a.needsUpdate = true;
    if ((b.life -= dt) < 0) {
      scene.remove(b.pts);
      b.pts.geometry.dispose();
      b.pts.material.dispose();
      bursts.splice(k, 1);
    }
  }
}

// walking and looking around
let z = 170,
  walk = 0,
  yaw = 0,
  pitch = 0,
  drag = null,
  last = 0;
for (const [id, dir] of [
  ["fwd", 1],
  ["back", -1],
])
  document.getElementById(id).onpointerdown = () => (walk = dir);
addEventListener("pointerup", () => {
  walk = 0;
  drag = null;
});
addEventListener("pointercancel", () => {
  walk = 0;
  drag = null;
});
addEventListener("keydown", (e) => {
  if (e.key === "ArrowUp" || e.key === "w") walk = 1;
  if (e.key === "ArrowDown" || e.key === "s") walk = -1;
});
addEventListener("keyup", () => (walk = 0));
renderer.domElement.onpointerdown = (e) => (drag = [e.clientX, e.clientY]);
addEventListener("pointermove", (e) => {
  if (!drag) return;
  yaw += (e.clientX - drag[0]) * 0.004;
  pitch = Math.max(-0.6, Math.min(0.6, pitch + (e.clientY - drag[1]) * 0.003));
  drag = [e.clientX, e.clientY];
});

renderer.setAnimationLoop((ms) => {
  const dt = Math.min((ms - last) / 1000, 0.05);
  last = ms;
  z = Math.max(-150, Math.min(170, z - walk * dt * 34));
  camera.position.set(trail(z), height(trail(z), z) + 10, z);
  const ahead = Math.atan2(trail(z) - trail(z - 10), 10); // face along the path
  camera.rotation.set(pitch, ahead + yaw, 0);
  frames.forEach((f, i) => (f.g.position.y = 11 + Math.sin(ms / 900 + i)));
  if (z <= -149)
    document.getElementById("tip").textContent =
      "you made it. happy birthday, love you";
  liven(ms, dt);
  renderer.render(scene, camera);
});

// the typing intro
const lines = `> running birthday.exe ...

HAPPY BIRTHDAY LOLA

i hope you like this computer program i made you
love you
`;
let n = 0;
const typer = setInterval(() => {
  document.getElementById("type").textContent = lines.slice(0, ++n);
  if (n >= lines.length) {
    clearInterval(typer);
    document.getElementById("start").style.display = "block";
  }
}, 60);
document.getElementById("start").onclick = () =>
  document.getElementById("intro").remove();
