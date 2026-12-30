// Two tools that run locally without sending inputs anywhere.
const experiments = (() => {
  const byId = (id) => document.getElementById(id);
  const dialog = byId('demo'),
    body = byId('demoContent'),
    title = byId('demoTitle');
  const cyan = '#43e3ff',
    purple = '#b386ff',
    green = '#42f6c0';
  const random = (seed) => () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  // Both axes use the same scale. The test split never votes.
  function generate(count, seed) {
    const rand = random(seed);
    const noise = () => (rand() + rand() + rand() - 1.5) * 0.29;
    return Array.from({ length: count }, (_, i) => {
      const c = i % 2,
        t = rand() * Math.PI;
      return {
        x: 0.99 + 0.88 * Math.cos(t) + c * 0.99 + noise(),
        y: 1.2 + (c ? -0.4 : 0.05) + (c ? 1 : -1) * 0.7 * Math.sin(t) + noise(),
        c,
      };
    });
  }
  const train = generate(84, 73),
    test = generate(60, 913);
  function neighbors(q) {
    return train
      .map((p, i) => ({ i, dist: (q.x - p.x) ** 2 + (q.y - p.y) ** 2 }))
      .sort((a, b) => a.dist - b.dist)
      .map((n) => train[n.i]);
  }
  const vote = (near, k) => near.slice(0, k).reduce((sum, p) => sum + p.c, 0);
  const predict = (near, k) => Number(vote(near, k) > k / 2);
  const evalList = test.map((p) => ({ actual: p.c, near: neighbors(p) }));
  const accuracy = (k) => evalList.filter((p) => p.actual === predict(p.near, k)).length;
  let query = { x: 1.47, y: 1.04 },
    k = 5;
  // Each grid cell has the same neighbor order for every k. Cache cumulative
  // votes once, so moving the slider never sorts the full grid again.
  const maxK = 23;
  const cellVotes = new Uint8Array(120 * 70 * maxK);
  function cacheVotes() {
    const distances = new Float64Array(train.length);
    const order = train.map((_, i) => i);
    let offset = 0;
    for (let y = 2; y < 280; y += 4) {
      for (let x = 2; x < 480; x += 4) {
        for (let i = 0; i < train.length; i++) {
          const p = train[i];
          distances[i] = (x / 160 - p.x) ** 2 + (y / 160 - p.y) ** 2;
        }
        order.sort((a, b) => distances[a] - distances[b] || a - b);
        let votes = 0;
        for (let i = 0; i < maxK; i++) {
          votes += train[order[i]].c;
          cellVotes[offset++] = votes;
        }
      }
    }
  }
  const regions = new Map();
  function surface(k) {
    if (regions.has(k)) return regions.get(k);
    const map = document.createElement('canvas');
    map.width = 480;
    map.height = 280;
    const c = map.getContext('2d');
    if (!regions.size) cacheVotes();
    let offset = k - 1;
    for (let y = 0; y < 280; y += 4)
      for (let x = 0; x < 480; x += 4) {
        const cls = cellVotes[offset] > k / 2;
        offset += maxK;
        c.fillStyle = cls ? '#211944' : '#092738';
        c.fillRect(x, y, 4, 4);
      }
    regions.set(k, map);
    return map;
  }
  function grid(c, w, h, gap = 48) {
    c.lineWidth = 1;
    c.strokeStyle = '#8ab9ff1f';
    c.beginPath();
    for (let x = 0; x < w; x += gap) {
      c.moveTo(x, 0);
      c.lineTo(x, h);
    }
    for (let y = 0; y < h; y += gap) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    c.stroke();
  }
  function renderPlot(canvas) {
    const c = canvas.getContext('2d'),
      w = canvas.width,
      h = canvas.height;
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = true;
    c.drawImage(surface(k), 0, 0, w, h);
    grid(c, w, h, w / 14);
    const px = (p) => (p.x * w) / 3,
      py = (p) => (p.y * h) / 1.75;
    const ns = neighbors(query).slice(0, k);
    const dot = (p, r, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.arc(px(p), py(p), r, 0, Math.PI * 2);
      c.fill();
    };
    c.strokeStyle = '#e8f4ffb0';
    c.lineWidth = 1.6;
    for (const n of ns) {
      c.beginPath();
      c.moveTo(px(query), py(query));
      c.lineTo(px(n), py(n));
      c.stroke();
    }
    train.forEach((p) => {
      if (ns.includes(p)) dot(p, w * 0.0095, '#fdfdff');
      c.shadowColor = p.c ? purple : cyan;
      c.shadowBlur = 9;
      dot(p, w * 0.006, p.c ? purple : cyan);
      c.shadowBlur = 0;
    });
    dot(query, w * 0.022, '#ffffff3a');
    dot(query, w * 0.012, 'white');
    dot(query, w * 0.007, '#131932');
  }
  const pipelineVisibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries)
      target.classList.toggle('away', !isIntersecting || !dialog.open);
  });
  dialog.addEventListener('close', () => {
    pipelineVisibility.disconnect();
    body.querySelector('.pipeline ol')?.classList.add('away');
  });
  function addPipeline(expanded) {
    const fragment = byId('pipelineTemplate').content.cloneNode(true);
    for (const icon of fragment.querySelectorAll('i')) icon.innerHTML = svg(icon.dataset.icon, 16);
    const details = fragment.querySelector('details');
    const steps = fragment.querySelector('ol');
    details.open = expanded;
    details.addEventListener('toggle', () => {
      if (!details.open) steps.classList.add('away');
    });
    body.prepend(fragment);
    byId('dataStep').textContent = `${train.length} training points and ${test.length} test points.`;
    pipelineVisibility.observe(steps);
  }
  function updateK() {
    const n = vote(neighbors(query), k);
    byId('kValue').textContent = k;
    renderPlot(byId('plot'));
    const winner = n > k / 2 ? 'Purple' : 'Cyan';
    const voteText = k === 1 ? '1 of 1 vote' : `${Math.max(n, k - n)} of ${k} votes`;
    byId('prediction').textContent = winner + ' · ' + voteText;
    byId('modelStep').textContent = k === 1 ? 'Find the closest point.' : `Find the ${k} closest points.`;
    byId('predictionStep').textContent =
      k === 1 ? winner + ' wins the only vote.' : `${winner} wins ${voteText}.`;
    const score = accuracy(k);
    byId('score').textContent = score + ' / 60 correct · ' + ((score / 60) * 100).toFixed(1) + '%';
  }
  function knn(expanded) {
    k = 5;
    query = { x: 1.47, y: 1.04 };
    title.textContent = 'Nearest Neighbors';
    body.innerHTML = `<p>Click the plot to move the white point. The closest training points vote on its class. Change <em>k</em> to choose how many get a vote.</p>
    <canvas id="plot" width="960" height="560" tabindex="0" aria-label="Two-class nearest neighbor plot. Move the white point with the arrow keys."></canvas>
    <div class="slider"><label for="k">Neighbors</label> <output id="kValue" for="k" aria-label="Selected count"></output><input aria-label="Number of neighbors" type="range" min="1" max="${maxK}" step="2" value="5" id="k"></div>
    <div class="outcomes" aria-live="polite"><div>Prediction<strong id="prediction"></strong></div><div>Test accuracy<strong id="score"></strong></div></div>
    <p class="aside">Simulated data · 84 training points and 60 separate test points. The plot shows training points only. Moving the white point changes the prediction, while the test set stays fixed.</p>`;
    addPipeline(expanded);
    const plot = byId('plot');
    plot.onclick = (e) => {
      query = { x: (e.offsetX / plot.clientWidth) * 3, y: (e.offsetY / plot.clientHeight) * 1.75 };
      updateK();
    };
    plot.onkeydown = (e) => {
      if (!e.key.startsWith('Arrow')) return;
      e.preventDefault();
      query.x = Math.min(
        3,
        Math.max(0, query.x + 0.045 * ((e.key === 'ArrowRight') - (e.key === 'ArrowLeft'))),
      );
      query.y = Math.min(
        1.75,
        Math.max(0, query.y + 0.045 * ((e.key === 'ArrowDown') - (e.key === 'ArrowUp'))),
      );
      updateK();
    };
    byId('k').oninput = (e) => {
      k = Number(e.target.value);
      updateK();
    };
    updateK();
  }
  // Public sample in Ashu1021/Python-Coding-Tasks, task_2.py.
  const records = [
    ['Delhi', 85],
    ['Delhi', 90],
    ['Mumbai', null],
    ['Delhi', 76],
    [null, 88],
    ['Mumbai', 95],
    ['Delhi', 65],
    ['Mumbai', null],
    ['Delhi', 72],
    ['Mumbai', 91],
  ];
  const mean = (a) => a.reduce((n, x) => n + x, 0) / a.length;
  const all = mean(records.filter((r) => r[1] !== null).map((r) => r[1]));
  function updateMarks(fill) {
    const cities = ['Delhi', 'Mumbai'];
    const avg = (city) =>
      mean(records.filter(([place, v]) => city === place && (v !== null || fill)).map(([, v]) => v ?? all));
    for (const btn of body.querySelectorAll('[data-fill]'))
      btn.setAttribute('aria-pressed', String((btn.dataset.fill === 'yes') === fill));
    byId('marks').innerHTML = cities
      .map(
        (c) =>
          `<div class="avg"><div>${c}<strong>${avg(c).toFixed(2)}</strong></div><div><b style="width:${avg(c)}%"></b></div></div>`,
      )
      .join('');
    byId('scoreList').innerHTML = records
      .map(
        ([city, v]) =>
          `<div class="${v === null ? 'gap' : ''}"><span>${city || 'No city'}</span><strong>${v ?? (fill ? all : '—')}</strong></div>`,
      )
      .join('');
    byId('finding').textContent = fill
      ? 'The two missing scores are now 82.75. Mumbai’s average falls from 93.00 to 87.88. Delhi’s average stays at 77.60.'
      : 'Mumbai’s average uses just two scores. Both missing marks are from Mumbai, so Delhi’s result is unchanged by the choice of method.';
  }
  function marks() {
    title.textContent = 'Missing Marks';
    body.innerHTML = `<p>Ten sample student records have two missing marks. Compare the city averages before and after replacing those gaps with the overall mean.</p>
    <div class="filters"><button data-fill="no">Skip missing marks</button><button data-fill="yes">Fill with mean</button></div>
    <div id="scoreList"></div><h4>Average marks by city</h4>
    <div id="marks" aria-live="polite"></div><p id="finding"></p>
    <p class="aside">The score of 88 has no city. It counts toward the overall mean but is excluded from both city groups.</p>`;
    for (const b of body.querySelectorAll('[data-fill]'))
      b.onclick = () => updateMarks(b.dataset.fill === 'yes');
    updateMarks(false);
  }
  function preview() {
    renderPlot(byId('previewK'));
    const canvas = byId('previewM'),
      c = canvas.getContext('2d');
    c.fillStyle = '#091e27';
    c.fillRect(0, 0, 700, 360);
    grid(c, 700, 360, 50);
    const p = records.map(([, mark], i) => [73 + i * 61, 309 - (mark ?? all) * 2.38]);
    p.forEach(([x, y], i) => {
      const gap = records[i][1] === null;
      const g = c.createLinearGradient(0, y, 0, 309);
      g.addColorStop(0, gap ? purple : green);
      g.addColorStop(1, gap ? '#6b37fb38' : '#1bffc71c');
      c.fillStyle = g;
      c.fillRect(x - 16, y, 32, 309 - y);
      c.font = 'bold 16px monospace';
      c.textAlign = 'center';
      c.fillStyle = gap ? purple : green;
      c.fillText(records[i][1] ?? '?', x, y - 13);
    });
    c.strokeStyle = '#ffffffb0';
    c.lineWidth = 1.8;
    c.setLineDash([7, 8]);
    c.beginPath();
    c.moveTo(24, 309 - 2.38 * all);
    c.lineTo(676, 309 - 2.38 * all);
    c.stroke();
  }
  function open(id, expanded = false) {
    if (id === 'devscope') {
      window.open('devscope.html', '_blank', 'noopener');
      return;
    }
    if (id === 'knn') knn(expanded);
    else marks();
    dialog.showModal();
    body.scrollTop = 0;
  }
  preview();
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-demo]');
    if (btn) open(btn.dataset.demo, btn.hasAttribute('data-explain'));
  });
  return { open };
})();
