import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { antique } from "./models.js";

export function world(canvas, read, select) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.05, 100);
  const env = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer);
  const target = pm.fromScene(env);
  scene.environment = target.texture;
  env.dispose();
  pm.dispose();
  const light = new T.DirectionalLight(0xffdfb8, 2.4);
  light.position.set(-3, 6, 5);
  scene.add(light, new T.HemisphereLight(0xffedd4, 0xc7a596, 1.2));
  const loader = new T.TextureLoader();
  const groups = {};
  function group(name) {
    const g = new T.Group();
    groups[name] = g;
    scene.add(g);
    return g;
  }
  function texture(name) {
    const map = loader.load("/" + name + ".webp");
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  // Project painted scenery onto surfaces using a common reference viewpoint.
  function panel(parent, map, x0, y0, x1, y1, z0 = 0, z1 = z0) {
    const columns = z0 === z1 ? 1 : 96;
    const geo = new T.PlaneGeometry(1, 1, columns, 1),
      pos = geo.attributes.position,
      uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const x = x0 + (x1 - x0) * uv.getX(i),
        y = i <= columns ? y0 : y1,
        z = i <= columns ? z0 : z1;
      pos.setXYZ(i, x * (1 - z / 10), y * (1 - z / 10), z);
      uv.setXY(i, 0.5 + x / 16, 0.5 + y / 9);
    }
    const obj = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
    );
    parent.add(obj);
    return obj;
  }
  const cabin = group("cabin"),
    wall = texture("cabin");
  for (let i = 0; i < 40; i++) {
    const y = 4.5 - i * 0.225;
    panel(
      cabin,
      wall,
      -8,
      y,
      8,
      y - 0.225,
      0.045 * y * y,
      0.045 * (y - 0.225) ** 2,
    );
  }
  const landing = group("landing");
  panel(landing, texture("landing"), -8, 4.5, 8, -4.5);
  const terminal = group("terminal"),
    front = texture("terminal"),
    inside = texture("shop");
  panel(terminal, front, -8, 4.5, 8, 2.25);
  panel(terminal, front, -8, -2.5, 8, -4.5, 0, 4.44);
  panel(terminal, inside, -8, 4.5, 8, -4.5, -5);
  const hinges = [];
  for (const sign of [-1, 1]) {
    const x = sign * 2.05;
    panel(terminal, front, sign * 8, 2.25, x, -2.5);
    const hinge = new T.Group();
    hinge.position.x = x;
    terminal.add(hinge);
    hinges.push(hinge);
    const door = panel(hinge, front, x, 2.25, 0, -2.5);
    door.position.x = -x;
    const handle = new T.Mesh(
      new T.CylinderGeometry(0.034, 0.034, 0.46),
      new T.MeshStandardMaterial({
        color: 0xc99a47,
        metalness: 0.8,
        roughness: 0.23,
      }),
    );
    handle.position.set(-sign * 1.92, -0.65, 0.055);
    hinge.add(handle);
  }
  const shop = group("shop");
  panel(shop, inside, -8, 4.5, 8, -1.6, -2);
  panel(shop, inside, -8, -1.6, 8, -2.64, -2, 2.73);
  panel(shop, inside, -8, -2.64, 8, -4.5, 2.73);
  const objects = [0, 1, 2].map((i) => {
    const stand = new T.Group();
    stand.position.set((i - 1) * 2.85 - 1.1, -1.91, 1.25);
    shop.add(stand);
    for (const [y, r, h, color] of [
      [0.12, 0.92, 0.24, 0x351917],
      [0.235, 0.936, 0.04, 0xce9947],
      [0.28, 0.88, 0.06, 0x143e39],
    ]) {
      const disk = new T.Mesh(
        new T.CylinderGeometry(r, r, h, 64),
        new T.MeshStandardMaterial({
          color,
          roughness: 0.38,
          metalness: y === 0.235 ? 0.8 : 0.12,
        }),
      );
      disk.position.y = y;
      stand.add(disk);
    }
    const model = antique(i);
    model.position.y = 1.26;
    stand.add(model);
    return model;
  });

  const ray = new T.Raycaster();
  let down;
  function mark(e) {
    down = [e.clientX, e.clientY];
  }
  function pick(e) {
    if (
      !down ||
      read().stage !== "browse" ||
      read().focus !== null ||
      Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6
    )
      return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        ((e.clientX - b.left) / b.width) * 2 - 1,
        1 - ((e.clientY - b.top) / b.height) * 2,
      ),
      camera,
    );
    const hit = objects.findIndex(
      (o) => ray.intersectObject(o.parent, true).length > 0,
    );
    if (hit >= 0) select(hit);
  }
  canvas.addEventListener("pointerdown", mark);
  canvas.addEventListener("pointerup", pick);
  const view = new T.Vector3(),
    goal = new T.Vector3();
  let previous = "",
    start = 0,
    last = 0;
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(
      2 * Math.atan(Math.min(0.45, 0.8 / camera.aspect)),
    );
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();
  renderer.setAnimationLoop((now) => {
    const { stage, focus, turn, pan, walk, tilt } = read();
    const page = ["door", "opening"].includes(stage)
      ? "terminal"
      : ["welcome", "browse", "bye", "cashier"].includes(stage)
        ? "shop"
        : stage;
    const changed = previous !== page;
    if (changed) {
      start = now;
      previous = page;
      for (const k in groups) groups[k].visible = k === page;
    }
    const t = (now - start) / 1000,
      dt = Math.min(0.08, (now - last) / 1000);
    last = now;
    const narrow = camera.aspect < 1.1,
      edge = Math.max(0, 8 - camera.aspect * 4.5);
    goal.set(0, 0, 10);
    if (page === "cabin")
      goal.set(-Math.min(edge, 2.55), 0.015 * Math.sin(t), 9.95);
    if (page === "landing") goal.z = 9.95 - Math.min(2.3, t * 0.53);
    if (page === "terminal") {
      goal.z = stage === "terminal" ? 9.98 : stage === "door" ? 6.2 : 1.9;
      goal.y = stage === "terminal" ? 0 : -0.35;
      hinges.forEach(
        (g, i) =>
          (g.rotation.y = T.MathUtils.damp(
            g.rotation.y,
            stage === "opening" ? (i ? -1 : 1) * 1.52 : 0,
            5,
            dt,
          )),
      );
    }
    if (page === "shop") {
      if (stage !== "browse") goal.set(narrow ? 4.75 : 2.25, 0.48, 6.8);
      else {
        const close = focus !== null;
        goal.set(
          close ? objects[focus].parent.position.x : pan,
          close ? -1.04 : tilt,
          close
            ? Math.max(5.65, 1.25 + 1.98 / Math.min(camera.aspect, 1))
            : walk,
        );
        objects.forEach((m, i) => {
          m.rotation.y = focus === i ? turn : 0.22 * Math.sin(now / 1800 + i);
        });
      }
    }
    if (changed) view.copy(goal);
    view.lerp(goal, 1 - Math.exp(-dt * (stage === "opening" ? 2.1 : 4.8)));
    camera.position.copy(view);
    renderer.render(scene, camera);
  });
  return () => {
    canvas.removeEventListener("pointerdown", mark);
    canvas.removeEventListener("pointerup", pick);
    observer.disconnect();
    renderer.setAnimationLoop(null);
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    target.dispose();
    renderer.dispose();
  };
}
