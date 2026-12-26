// SPDX-License-Identifier: GPL-3.0-or-later
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
function lighting(scene) {
  const sun = new T.DirectionalLight(0xfff5da, 2.5);
  sun.position.set(-4, 7, 5);
  const fill = new T.DirectionalLight(0xffcf94, 1);
  fill.position.set(1, -2, 1);
  scene.add(sun, fill, new T.HemisphereLight(0xfffaff, 0xe7b985, 1.55));
}
function starGeometry() {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5,
      r = i % 2 ? 0.52 : 0.93;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const g = new T.ExtrudeGeometry(s, {
    depth: 0.22,
    bevelThickness: 0.17,
    bevelSize: 0.11,
    bevelSegments: 5,
  });
  g.center();
  return g;
}
export function stars(host) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(0, 1, 1, 0, 0.1, 500);
  cam.position.z = 230;
  lighting(scene);
  const geom = starGeometry(),
    mat = new T.MeshStandardMaterial({
      color: 0xffbf02,
      roughness: 0.33,
      metalness: 0.18,
    });
  const items = [...host.querySelectorAll("b")].map((el) => {
    const star = new T.Mesh(geom, mat);
    el.style.visibility = "hidden";
    scene.add(star);
    return { el, star };
  });
  host.append(renderer.domElement);
  function resize() {
    const w = host.offsetWidth,
      h = host.offsetHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
    cam.right = w;
    cam.top = h;
    cam.updateProjectionMatrix();
    for (const it of items) {
      it.x = it.el.offsetLeft + it.el.offsetWidth / 2;
      it.y = h - it.el.offsetTop - it.el.offsetHeight / 2;
      it.star.scale.setScalar(it.el.offsetHeight * 0.48);
    }
  }
  new ResizeObserver(resize).observe(host);
  resize();
  let x = 0,
    y = 0,
    last = 0;
  window.addEventListener("pointermove", (e) => {
    x = e.clientX / innerWidth - 0.5;
    y = e.clientY / innerHeight - 0.5;
  });
  function tick(time) {
    requestAnimationFrame(tick);
    if (
      time - last < 32 ||
      scrollY > host.offsetHeight + 150 ||
      document.querySelector("dialog[open]")
    )
      return;
    last = time;
    items.forEach(({ star, x: a, y: b }, i) => {
      const t = time * 0.001 + i * 7;
      star.position.set(
        a + Math.sin(t * 0.85) * 4 + x * 9,
        b + Math.cos(t * 1.2) * 7 - y * 9,
        0,
      );
      star.rotation.set(
        Math.sin(t) * 0.34 - y * 0.6,
        Math.cos(t * 0.87) * 0.55 +
          x +
          0.5 * Math.PI * (1 + Math.tanh(5 * Math.sin(t * 0.36))),
        Math.sin(t * 0.9) * 0.31,
      );
    });
    renderer.render(scene, cam);
  }
  tick(0);
}
function stage(host) {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setSize(1088, 612, false);
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(38, 16 / 9, 0.1, 100);
  scene.background = new T.Color(0x85dfff);
  scene.fog = new T.Fog(0xc0efff, 16, 48);
  lighting(scene);
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group();
    parent.add(g);
    g.position.set(x, y, z);
    return g;
  };
  const sphere = new T.SphereGeometry(1, 24, 16),
    mats = {};
  function mesh(parent, geom, c, x, y, z) {
    const m = new T.Mesh(
      geom,
      (mats[c] ??= new T.MeshStandardMaterial({ color: c, roughness: 0.55 })),
    );
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function ball(parent, c, x, y, z, w, h = w, d = w) {
    const b = mesh(parent, sphere, c, x, y, z);
    b.scale.set(w, h, d);
    return b;
  }
  function box(parent, c, x, y, z, w, h, d, r = 0.08) {
    return mesh(parent, new RoundedBoxGeometry(w, h, d, 2, r), c, x, y, z);
  }
  const white = 0xffffff,
    black = 0x152344,
    blue = 0x007de3,
    yellow = 0xffb507,
    red = 0xff476f;
  box(scene, 0x7cd85a, 0, -0.32, -8, 90, 0.6, 60);
  box(scene, 0xb0a196, 0, -0.09, 0, 90, 0.2, 5);
  const scenery = [];
  for (let i = 0; i < 16; i++) {
    const t = group(scene, 0, 0, -4 - (i % 3) * 2);
    box(t, 0x994b22, 0, 1, 0, 0.37, 2, 0.37);
    ball(
      t,
      i % 2 ? 0x3bb858 : 0x83cc37,
      0,
      2.4 + (i % 3) * 0.26,
      0,
      1.1,
      1.5,
      1.1,
    );
    ball(t, 0x48b831, 0.6, 2, 0, 0.73);
    ball(t, red, 0.6, 2.6, 1, 0.12);
    box(t, white, 0, 0.03, 1.75 - t.position.z, 1.25, 0.02, 0.14);
    scenery.push(t);
  }
  for (let i = 0; i < 15; i++) {
    ball(scene, 0x82d665, i * 4 - 27, 0, -15 - (i % 4), 5, 2 + (i % 4), 4);
    if (i % 2 === 0)
      for (let j = -1; j <= 1; j++)
        ball(
          scene,
          white,
          i * 4 - 27 + j,
          6 + (i % 3),
          -16,
          1.25,
          1 - 0.35 * Math.abs(j),
          1,
        );
  }
  const school = group(scene, 0, 0, -5);
  box(school, 0xffbe45, 0, 1.9, 0, 7, 3.8, 3);
  box(school, red, 0, 3.9, 0, 7.4, 0.6, 3.5);
  box(school, 0xffd767, 0, 2.5, 0.68, 2.6, 5, 2.6);
  mesh(school, new T.ConeGeometry(2.2, 1.8, 4), red, 0, 5.8, 0.68).rotation.y =
    Math.PI / 4;
  ball(school, white, 0, 3.85, 2.03, 0.7, 0.7, 0.08);
  box(school, black, 0, 4, 2.13, 0.08, 0.4, 0.03);
  box(school, black, 0.14, 3.82, 2.13, 0.34, 0.08, 0.03);
  box(school, blue, 0, 1, 2, 1.4, 2, 0.15);
  for (const side of [-1, 1])
    for (const y of [1.1, 2.7])
      box(school, 0x63d6ff, 2.36 * side, y, 1.54, 1.1, 1, 0.15);
  const bus = group(scene);
  ball(scene, 0x736e69, 0, 0.015, 0, 2.43, 0.016, 1.1);
  box(bus, blue, 0, 1, 0, 4.65, 1.38, 2.1, 0.33);
  box(bus, 0x009ffc, -0.25, 2, 0, 4.05, 1.9, 2.05, 0.26);
  box(bus, blue, -0.26, 2.89, 0, 4.28, 0.24, 2.2, 0.12);
  box(bus, yellow, -0.2, 1.14, 1.05, 4, 0.11, 0.05);
  box(bus, 0x1e4980, 1.78, 2.17, 0, 0.05, 0.97, 1.71);
  for (let i = 0; i < 3; i++) {
    const x = 1 - i * 1.3;
    box(bus, 0x254e78, x, 2.14, 1.024, 1.1, 1.14, 0.045, 0.13);
    const kid = group(bus, x, 2, 1.06);
    ball(kid, [red, yellow, 0x19d599][i], 0, -0.23, 0, 0.32, 0.21, 0.12);
    ball(kid, 0x582613, 0, 0.18, 0, 0.415, 0.42, 0.13);
    ball(
      kid,
      [0xffc48e, 0xc78155, 0xffdcac][i],
      0,
      0.08,
      0.045,
      0.37,
      0.35,
      0.14,
    );
    for (const s of [-1, 1]) {
      ball(kid, 0x502917, s * 0.15, 0.38, 0.1, 0.2, 0.11, 0.08);
      ball(kid, black, s * 0.145, 0.1, 0.18, 0.045, 0.061, 0.03);
    }
    ball(kid, black, 0, -0.042, 0.186, 0.08, 0.04, 0.02);
  }
  const wheels = [];
  for (const side of [-1, 1]) {
    for (const ix of [-1, 1]) {
      const g = group(bus, ix * 1.47, 0.56, side);
      ball(g, black, 0, 0, 0, 0.55, 0.55, 0.23);
      ball(g, white, 0, 0, 0.19 * side, 0.32, 0.32, 0.09);
      ball(g, yellow, 0, 0, 0.27 * side, 0.19, 0.19, 0.05);
      ball(g, blue, 0.105, 0, 0.315 * side, 0.055);
      wheels.push(g);
    }
    ball(bus, white, 2.32, 1.28, side * 0.53, 0.1, 0.21, 0.21);
    ball(bus, black, 2.4, 1.28, side * 0.53, 0.05, 0.15, 0.15);
    ball(bus, white, 2.45, 1.34, side * 0.51, 0.038);
    ball(bus, yellow, 2.32, 0.82, side * 0.76, 0.06, 0.15, 0.15);
  }
  ball(bus, black, 2.327, 1, 0, 0.03, 0.14, 0.34);
  ball(bus, blue, 2.344, 1.1, 0, 0.025, 0.11, 0.36);
  const star = mesh(scene, starGeometry(), yellow, 0, 4, 0);
  star.scale.setScalar(0.6);
  function frame(t) {
    const travel =
      t < 18
        ? t * 3
        : 54 + 3 * (Math.min(4, t - 18) - Math.min(4, t - 18) ** 2 / 8);
    const moving = Math.min(1, Math.max(0, (22 - t) / 4));
    scenery.forEach((g, i) => {
      g.position.x = ((5 * i - travel + 100) % 80) - 20;
      g.visible = Math.abs(g.position.x - (60 - travel + 1.6)) > 4.7;
    });
    school.position.x = 60 - travel + 1.6;
    bus.position.y = 0.03 * Math.sin(t * 8) * moving;
    bus.rotation.z = 0.012 * Math.cos(t * 8) * moving;
    wheels.forEach((w) => (w.rotation.z = -travel / 0.55));
    star.rotation.set(0.12, 2 * t, 0.2);
    star.position.set(-1.1, 4 + 0.23 * Math.sin(3 * t), 0);
    const a = 0.77 + 0.7 * Math.sin(t * 0.31),
      dist = 8.9 + 1.35 * Math.cos(0.5 * t) + 5 * (1 - moving);
    cam.position.set(
      dist * Math.sin(a),
      3.2 + 1.3 * Math.cos(t * 0.43),
      dist * Math.cos(a),
    );
    cam.lookAt(0, 1.87 + (1 - moving), 0);
    renderer.render(scene, cam);
  }
  return {
    frame,
    dispose() {
      scene.traverse((o) => o.geometry?.dispose());
      Object.values(mats).forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}
function fallback(host) {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 540;
  host.append(canvas);
  const c = canvas.getContext("2d");
  function frame(t) {
    c.fillStyle = "#90dcff";
    c.fillRect(0, 0, 960, 540);
    c.fillStyle = "#8fd355";
    c.fillRect(0, 330, 960, 210);
    c.fillStyle = "#ddd3b6";
    c.fillRect(0, 414, 960, 105);
    c.font = "120px sans-serif";
    for (let i = 0; i < 9; i++)
      c.fillText("🌳", i * 160 - ((t * 145) % 160), 375);
    c.fillText("🏫", Math.max(630, 3750 - t * 150), 380);
    c.fillStyle = "#008ee7";
    c.beginPath();
    c.roundRect(240, 190 + Math.sin(t * 6) * 4, 400, 240, 36);
    c.fill();
    c.font = "88px sans-serif";
    c.fillText("👧🏽 👦🏻 👧🏼", 261, 315);
    for (let x of [320, 560])
      for (const r of [45, 25]) {
        c.fillStyle = r === 45 ? "#253352" : "#ffc43b";
        c.beginPath();
        c.arc(x, 423, r, 0, Math.PI * 2);
        c.fill();
      }
    c.fillText("⭐", 370 + 170 * Math.sin(t), 130 + Math.cos(t * 2) * 22);
  }
  return { frame, dispose() {} };
}
export function movie(host, controls) {
  let view;
  try {
    view = stage(host);
  } catch {
    view = fallback(host);
  }
  const button = controls.querySelector("button"),
    seek = controls.querySelector("input");
  let playing = true,
    time = 0,
    prev = performance.now(),
    id;
  function tick(now) {
    if (playing) {
      time = Math.min(24, time + (now - prev) / 1000);
      seek.value = time;
      view.frame(time);
      if (time >= 24) {
        playing = false;
        button.textContent = "Replay";
      }
    }
    prev = now;
    id = requestAnimationFrame(tick);
  }
  button.onclick = () => {
    if (time >= 24) time = 0;
    playing = !playing;
    button.textContent = playing ? "Pause" : "Play";
  };
  seek.oninput = () => {
    time = +seek.value;
    view.frame(time);
    button.textContent = playing ? "Pause" : "Play";
  };
  tick(prev);
  return () => {
    cancelAnimationFrame(id);
    view.dispose();
  };
}
