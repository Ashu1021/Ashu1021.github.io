// Procedural 3D point cloud. Each particle has a position on a distorted sphere.
// Project the points and their nearest-neighbor links into the same camera.
(() => {
  const canvas = document.getElementById('core'),
    scene = document.getElementById('visual');
  const ctx = canvas.getContext('2d', { alpha: true });
  const motion = document.getElementById('motion'),
    expand = document.getElementById('expand');
  const TAU = Math.PI * 2,
    { sin, cos, sqrt } = Math;
  let seed = 461;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !reduced.matches,
    covered = !!document.querySelector('dialog[open]:not(#wide)'),
    visible = true,
    light = false,
    last = 0,
    time = 0,
    angle = 0.28,
    pitch = -0.2,
    drag,
    hoverX = 0,
    hoverY = 0,
    tx = 0,
    ty = 0;
  let frame = 0,
    scale = 1,
    gradient,
    dust,
    backdrop;
  const W = 700,
    H = 610,
    R = 193;
  const nodes = [],
    edges = [],
    stars = [],
    traces = [];
  // A quasi-uniform sampling keeps the network even at the poles.
  for (let i = 0; i < 490; i++) {
    const y = (i + 0.5) / 245 - 1,
      a = i * 2.39996 + rand() * 0.08,
      r = sqrt(1 - y * y),
      radius = 0.89 + rand() * 0.19;
    const n = {
      x: r * cos(a) * radius,
      y: y * radius,
      z: r * sin(a) * radius,
      size: rand() ** 5 * 2.6 + 0.75,
      phase: rand() * TAU,
    };
    const near = [];
    for (const p of nodes) {
      const d = (p.x - n.x) ** 2 + (p.y - n.y) ** 2 + (p.z - n.z) ** 2;
      if (d < 0.088) near.push([d, p]);
    }
    near.sort((a, b) => a[0] - b[0]);
    for (const [, p] of near.slice(0, 3)) edges.push([p, n]);
    nodes.push(n);
  }
  for (let i = 0; i < 1120; i++) {
    const a = rand() * TAU,
      r = 100 + 260 * rand() ** 1.6;
    stars.push([r * cos(a), r * sin(a) * 0.84, 0.26 + rand() ** 5 * 1.35, rand()]);
  }
  // Fine undulating filaments run through the graph. Only their projected
  // positions are updated each frame, leaving the topology stable.
  for (let i = 0; i < 105; i++) {
    const t = (i + 0.5) / 105,
      lat = (t - 0.5) * Math.PI,
      line = [];
    const jitter = rand() * 0.008;
    for (let j = 0; j < 166; j++) {
      const a = (TAU * j) / 166;
      const b = lat + cos(lat) * (0.36 * sin(2 * a + lat * 3) + 0.19 * cos(3 * a - 4 * lat) + jitter);
      const r = 0.968 + 0.054 * sin(4 * a + lat * 6) * cos(lat) + 0.031 * cos(8 * lat - 3 * a);
      line.push({ x: r * cos(b) * cos(a), y: r * sin(b), z: r * cos(b) * sin(a), dot: rand() });
    }
    traces.push(line);
  }
  const orbits = [
    [-0.39, 0.28, 308],
    [0.38, 0.54, 259],
    [-1.08, 0.53, 245],
  ];
  function radial(c, x, y, r, stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([k, v]) => g.addColorStop(k, v));
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function resize() {
    if (!canvas.clientWidth) return;
    scale = Math.min(2.15, Math.max(1, (canvas.clientWidth * devicePixelRatio) / W));
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    light = document.documentElement.dataset.theme === 'light';
    gradient = ctx.createLinearGradient(-185, -84, 192, 80);
    const palette = light
      ? ['#007394', '#008cb5', '#2955bb', '#6845da', '#a238c3']
      : ['#61fff6', '#03ceff', '#3982ff', '#975aff', '#e38bff'];
    palette.forEach((col, i) => gradient.addColorStop(i / 4, col));
    const off = document.createElement('canvas');
    off.width = canvas.width;
    off.height = canvas.height;
    const g = off.getContext('2d');
    g.setTransform(scale, 0, 0, scale, canvas.width / 2, canvas.height / 2);
    radial(g, -92, -54, 245, [
      [0, '#00beff35'],
      [0.48, '#008df422'],
      [1, '#008df400'],
    ]);
    radial(g, 105, 60, 235, [
      [0, '#6d31ff46'],
      [0.57, '#6d31ff19'],
      [1, '#6d31ff00'],
    ]);
    g.fillStyle = gradient;
    for (const [x, y, size, f] of stars) {
      g.globalAlpha = 0.14 + 0.76 * f;
      g.beginPath();
      g.arc(x, y, size, 0, TAU);
      g.fill();
    }
    g.globalAlpha = 1;
    for (const r of [251, 263]) {
      g.beginPath();
      g.arc(0, 0, r, 0, TAU);
      g.strokeStyle = light ? '#4263bb26' : '#4193ee2b';
      g.lineWidth = 1;
      g.setLineDash(r === 251 ? [1, 7] : []);
      g.stroke();
    }
    g.setLineDash([]);
    for (let i = 0; i < 120; i++) {
      g.rotate(TAU / 120);
      g.fillStyle = i % 5 ? '#678ed64a' : '#78b3ed99';
      g.fillRect(0, 264, 1, i % 5 ? 3 : 7);
    }
    for (const [a, h, r] of orbits) {
      g.beginPath();
      g.ellipse(0, 0, r, r * h, a, 0, TAU);
      g.strokeStyle = gradient;
      g.globalAlpha = 0.36;
      g.lineWidth = 0.85;
      g.stroke();
    }
    g.globalAlpha = 1;
    radial(g, 0, 0, 244, [
      [0, light ? '#e4effb88' : '#04071ccd'],
      [0.6, light ? '#c2d7ff36' : '#090e2c87'],
      [0.8, '#3575f522'],
      [1, '#3569ff00'],
    ]);
    backdrop = off;
    dust = palette.map((color) => {
      const sp = document.createElement('canvas');
      sp.width = sp.height = 64;
      const p = sp.getContext('2d');
      radial(p, 32, 32, 32, [
        [0, '#ffffff'],
        [0.09, '#edffff'],
        [0.16, color],
        [0.37, color + '68'],
        [1, color + '00'],
      ]);
      return sp;
    });
    draw();
  }
  function draw() {
    if (!backdrop) return;
    ctx.clearRect(-W / 2 - 1, -H / 2 - 1, W + 2, H + 2);
    ctx.drawImage(backdrop, -W / 2, -H / 2, W, H);
    const a = angle + tx,
      b = pitch + ty,
      ca = cos(a),
      sa = sin(a),
      cb = cos(b),
      sb = sin(b),
      tilt = -0.38 + 0.09 * sin(time * 0.21),
      ct = cos(tilt),
      st = sin(tilt);
    function project(p) {
      const x = p.x * ca + p.z * sa,
        z = p.z * ca - p.x * sa;
      const y = p.y * cb - z * sb;
      p.d = z * cb + p.y * sb;
      const f = R / (1 - p.d * 0.145);
      p.u = (x * ct - y * st) * f;
      p.v = (x * st + y * ct) * f;
    }
    ctx.strokeStyle = gradient;
    ctx.fillStyle = gradient;
    ctx.globalCompositeOperation = light ? 'source-over' : 'lighter';
    const stride = canvas.clientWidth < 480 ? 2 : 1;
    for (let i = 0; i < traces.length; i += stride) {
      const line = traces[i];
      ctx.beginPath();
      for (const p of line) {
        project(p);
        ctx.lineTo(p.u, p.v);
      }
      ctx.closePath();
      ctx.globalAlpha = (i % 4 === 0 ? 0.29 : 0.115) * (light ? 0.74 : 1);
      ctx.lineWidth = i % 4 === 0 ? 0.83 : 0.57;
      ctx.stroke();
      ctx.globalAlpha = light ? 0.53 : 0.72;
      for (const p of line) {
        if (p.dot < 0.33 || p.d < -0.35) continue;
        const s = (p.dot ** 3 * 1.4 + 0.42) * (1 + p.d * 0.3);
        ctx.fillRect(p.u, p.v, s, s);
      }
    }
    nodes.forEach(project);
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (const [p, q] of edges) {
        const depth = p.d + q.d;
        if ((depth < -0.1 ? 0 : depth < 0.85 ? 1 : 2) !== i) continue;
        ctx.moveTo(p.u, p.v);
        ctx.lineTo(q.u, q.v);
      }
      ctx.lineWidth = [0.55, 0.78, 1.04][i];
      ctx.globalAlpha = [0.16, 0.38, 0.58][i];
      ctx.stroke();
    }
    for (const p of nodes) {
      const r = p.size * (0.92 + 0.22 * sin(time * 1.4 + p.phase)) * (1 + 0.2 * p.d);
      ctx.globalAlpha = p.d < -0.2 ? 0.36 : 0.96;
      if (r > 1.55) {
        const s = r * 7;
        ctx.drawImage(
          dust[Math.max(0, Math.min(4, Math.round(2 + p.u / 96)))],
          p.u - s,
          p.v - s,
          s * 2,
          s * 2,
        );
      } else ctx.fillRect(p.u - r, p.v - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < orbits.length; i++) {
      const [a, h, r] = orbits[i],
        t = 0.3 + i * 2.4 + time * (i % 2 ? -0.26 : 0.16) + tx;
      const x = cos(t) * r,
        y = sin(t) * r * h;
      ctx.drawImage(dust[[0, 4, 1][i]], x * cos(a) - y * sin(a) - 25, x * sin(a) + y * cos(a) - 25, 50, 50);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  function tick(now) {
    frame = 0;
    if (!visible || document.hidden || covered) return;
    if (now - last >= 32) {
      const dt = Math.min(0.06, (now - last) * 0.001);
      last = now;
      if (playing && !drag) {
        angle += dt * 0.092;
        time += dt;
      }
      tx += (hoverX - tx) * 0.12;
      ty += (hoverY - ty) * 0.12;
      draw();
    }
    if (playing || Math.abs(tx - hoverX) + Math.abs(ty - hoverY) > 0.001) wake();
  }
  function wake() {
    if (!frame && visible && !document.hidden && !covered) frame = requestAnimationFrame(tick);
  }
  function sync() {
    motion.innerHTML = svg(playing ? 'pause' : 'play');
    motion.title = playing ? 'Pause rotation' : 'Play rotation';
    motion.setAttribute('aria-label', motion.title);
    wake();
  }
  motion.onclick = () => {
    playing = !playing;
    sync();
  };
  reduced.addEventListener('change', () => {
    playing = !reduced.matches;
    if (!playing) hoverX = hoverY = tx = ty = 0;
    sync();
  });
  canvas.onpointerdown = (e) => {
    drag = [e.clientX, e.clientY, angle, pitch];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (drag) {
      angle = drag[2] + (e.clientX - drag[0]) * 0.009;
      pitch = drag[3] - (e.clientY - drag[1]) * 0.008;
      if (!playing) draw();
    }
  };
  canvas.onlostpointercapture = () => {
    drag = null;
  };
  // Follow the pointer across the hero as well as over the pins. Leave touch
  // scrolling and deliberate dragging separate from this small change in view.
  function follow(event) {
    if (drag || !playing || reduced.matches || event.pointerType !== 'mouse' || !visible) return;
    const rect = event.currentTarget.getBoundingClientRect();
    hoverX = ((event.clientX - rect.left) / rect.width - 0.5) * 0.34;
    hoverY = ((event.clientY - rect.top) / rect.height - 0.5) * 0.24;
  }
  canvas.onkeydown = (e) => {
    if (e.key === ' ') {
      e.preventDefault();
      motion.click();
    }
    if (e.key.startsWith('Arrow')) {
      e.preventDefault();
      angle += e.key === 'ArrowLeft' ? -0.22 : e.key === 'ArrowRight' ? 0.22 : 0;
      pitch += e.key === 'ArrowDown' ? -0.22 : e.key === 'ArrowUp' ? 0.22 : 0;
      draw();
    }
  };
  const modal = document.createElement('dialog');
  modal.id = 'wide';
  modal.setAttribute('aria-label', 'Neural core viewer');
  document.body.append(modal);
  const scope = scene.querySelector('.scope');
  for (const area of [scene.closest('.hero'), modal]) {
    area.addEventListener('pointermove', follow, { passive: true });
    area.onpointerleave = () => {
      hoverX = hoverY = 0;
    };
  }
  expand.onclick = () => {
    if (modal.open) {
      modal.close();
      return;
    }
    modal.append(scope);
    modal.showModal();
    expand.innerHTML = svg('minimize');
    expand.title = 'Exit expanded view';
    expand.setAttribute('aria-label', expand.title);
    expand.focus({ preventScroll: true });
    resize();
  };
  modal.onclose = () => {
    scene.append(scope);
    expand.innerHTML = svg('maximize');
    expand.title = 'Expand sphere';
    expand.setAttribute('aria-label', expand.title);
    expand.focus({ preventScroll: true });
    resize();
  };
  new ResizeObserver(resize).observe(canvas);
  new MutationObserver(resize).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
  }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  const dialogs = [...document.querySelectorAll('dialog:not(#wide)')];
  const coverObserver = new MutationObserver(() => {
    covered = dialogs.some((dialog) => dialog.open);
    if (!covered) wake();
  });
  dialogs.forEach((dialog) =>
    coverObserver.observe(dialog, { attributes: true, attributeFilter: ['open'] }),
  );
  resize();
  sync();
})();
