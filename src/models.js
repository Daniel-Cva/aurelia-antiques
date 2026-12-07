import * as T from "three";

export function antique(index) {
  const root = new T.Group();
  const metal = new T.MeshStandardMaterial({
    color: 0xe0a64e,
    roughness: 0.23,
    metalness: 0.86,
  });
  const dark = new T.MeshStandardMaterial({ color: 0x29180f, roughness: 0.34 });
  const blue = new T.MeshStandardMaterial({
    color: 0x103992,
    roughness: 0.15,
    metalness: 0.32,
  });
  const glass = new T.MeshPhongMaterial({
    color: 0xbfeeff,
    transparent: true,
    opacity: 0.26,
    shininess: 100,
    depthWrite: false,
    side: T.DoubleSide,
  });
  function part(g, m, y = 0, x = 0, z = 0) {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    root.add(o);
    return o;
  }
  const disk = (r, h, y, m = metal) =>
    part(new T.CylinderGeometry(r, r, h, 64), m, y);
  const ring = (r, y, t = 0.02) =>
    part(new T.TorusGeometry(r, t, 10, 64), metal, y);
  const turn = (p, m) =>
    part(
      new T.LatheGeometry(
        p.map(([x, y]) => new T.Vector2(x, y)),
        64,
      ),
      m,
    );
  if (index === 0) {
    for (const sign of [-1, 1]) {
      disk(0.54, 0.105, 0.85 * sign);
      disk(0.5, 0.035, 0.923 * sign, dark);
      disk(0.45, 0.025, 0.95 * sign);
      const bulb = turn(
        [
          [0.035, 0],
          [0.05, 0.09],
          [0.284, 0.41],
          [0.333, 0.52],
          [0.336, 0.65],
          [0.28, 0.75],
          [0.19, 0.8],
          [0, 0.8],
        ],
        glass,
      );
      bulb.rotation.x = sign < 0 ? Math.PI : 0;
    }
    turn(
      [
        [0, -0.8],
        [0.2, -0.78],
        [0.29, -0.7],
        [0.31, -0.56],
        [0.01, -0.4],
        [0.009, 0.1],
        [0.18, 0.295],
        [0, 0.295],
      ],
      new T.MeshStandardMaterial({ color: 0xf5c477 }),
    );
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.45;
      const post = turn(
        [
          [0.07, -0.81],
          [0.07, -0.72],
          [0.04, -0.69],
          [0.06, -0.62],
          [0.03, -0.56],
          [0.03, 0.56],
          [0.06, 0.62],
          [0.04, 0.69],
          [0.07, 0.72],
          [0.07, 0.81],
        ],
        metal,
      );
      post.position.set(0.456 * Math.sin(a), 0, 0.456 * Math.cos(a));
    }
  } else if (index === 1) {
    const profile = [
      [0.3, -0.83],
      [0.18, -0.73],
      [0.23, -0.6],
      [0.4, -0.41],
      [0.52, -0.18],
      [0.56, 0.06],
      [0.55, 0.21],
      [0.5, 0.32],
      [0.39, 0.43],
      [0.24, 0.51],
      [0.19, 0.61],
      [0.2, 0.75],
      [0.31, 0.86],
      [0.27, 0.87],
      [0.17, 0.76],
      [0.16, 0.6],
      [0.2, 0.5],
      [0, 0.35],
    ];
    turn(profile, blue);
    for (const [r, y] of profile.slice(0, 13))
      ring(r, y, y === 0.86 ? 0.042 : 0.013).rotation.x = Math.PI / 2;
    disk(0.35, 0.09, -0.87);
    disk(0.31, 0.04, -0.94);
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      const petal = part(
        new T.SphereGeometry(1, 14, 12),
        metal,
        0.045,
        0.556 * Math.sin(a),
        0.556 * Math.cos(a),
      );
      petal.scale.set(0.036, 0.13, 0.012);
      petal.rotation.y = a;
    }
  } else {
    disk(0.5, 0.13, -0.858, dark);
    disk(0.54, 0.055, -0.78);
    part(new T.CylinderGeometry(0.736, 0.736, 0.36, 80), metal).rotation.x =
      Math.PI / 2;
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff0cb";
    ctx.fillRect(0, 0, 512, 512);
    ctx.translate(256, 256);
    ctx.fillStyle = "#23190e";
    ctx.font = "48px Georgia";
    ctx.textAlign = "center";
    for (let i = 0; i < 60; i++) {
      ctx.fillRect(-2, -244, 4, i % 5 ? 9 : 20);
      if (i % 5 === 0) ctx.fillText(String(i / 5 || 12), 0, -169);
      ctx.rotate(Math.PI / 30);
    }
    const tex = new T.CanvasTexture(c);
    tex.colorSpace = T.SRGBColorSpace;
    part(
      new T.CircleGeometry(0.675, 64),
      new T.MeshStandardMaterial({ map: tex }),
      0,
      0,
      0.184,
    );
    ring(0.67, 0, 0.043).position.z = 0.19;
    ring(0.16, 0.864, 0.028);
    for (const [a, h] of [
      [1, 0.335],
      [-1.05, 0.49],
    ]) {
      const hand = part(
        new T.BoxGeometry(0.035, h, 0.023),
        dark,
        (Math.cos(a) * h) / 2,
        (-Math.sin(a) * h) / 2,
        0.21,
      );
      hand.rotation.z = a;
    }
    part(new T.SphereGeometry(0.049), metal, 0, 0, 0.238);
  }
  return root;
}
