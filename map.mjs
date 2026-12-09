const TAU = Math.PI * 2;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const colors = {
  pond: '#a6cbdc', stream: '#80aec4', sand: '#e8dbc0', wood: '#8d8a76',
  paths: '#c5ad88', gold: '#b88532', wealth: '#67449a', low: '#b45e53', property: '#9172bd',
};

function hash(x, y, seed = 0) {
  let n = Math.imul(x + seed, 374761393) + Math.imul(y + 13, 668265263);
  n = Math.imul(n ^ n >>> 13, 1274126177);
  return ((n ^ n >>> 16) >>> 0) / 4294967296;
}

function noise(x, y, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const u = smooth(x - ix);
  const v = smooth(y - iy);
  return mix(mix(hash(ix, iy, seed), hash(ix + 1, iy, seed), u),
    mix(hash(ix, iy + 1, seed), hash(ix + 1, iy + 1, seed), u), v);
}

function polygon(ctx, color, ...points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fill();
}

function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}

function stroke(ctx, color, size, ...points) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  ctx.stroke();
}

function bakeTerrain(s) {
  const resolution = 16;
  const width = s.W * resolution;
  const height = s.H * resolution;
  const layer = document.createElement('canvas');
  layer.width = width;
  layer.height = height;
  const c = layer.getContext('2d');
  const river = [];
  for (let y = 0; y < s.H; y++) {
    let left = s.W;
    let right = 0;
    for (let x = 0; x < s.W; x++) {
      if (s.tiles[y * s.W + x].terrain !== 'water') continue;
      left = Math.min(left, x);
      right = Math.max(right, x + 1);
    }
    river.push([left, right]);
  }
  const banks = y => {
    const row = clamp(Math.floor(y), 0, s.H - 1);
    const sample = i => river[clamp(i, 0, s.H - 1)];
    const smoothBank = (i, side) => (sample(i - 2)[side] + sample(i - 1)[side] * 2 +
      sample(i)[side] * 3 + sample(i + 1)[side] * 2 + sample(i + 2)[side]) / 9;
    const left = mix(smoothBank(row, 0), smoothBank(row + 1, 0), y - row);
    const right = mix(smoothBank(row, 1), smoothBank(row + 1, 1), y - row);
    const center = (left + right) / 2;
    const span = (right - left) / 2;
    return { center, span };
  };

  const seed = s.seed % 32767;
  const elevation = (x, y) => noise(x / 44, y / 44, seed) * .64 +
    noise(x / 18, y / 23, seed + 8) * .24 + noise(x / 7, y / 7, seed + 13) * .12;
  const ground = new Float32Array((s.W * 2 + 1) * (s.H * 2 + 1));
  const stride = s.W * 2 + 1;
  for (let y = 0; y <= s.H * 2; y++) {
    for (let x = 0; x <= s.W * 2; x++) ground[y * stride + x] = elevation(x / 2, y / 2);
  }
  const sample = (x, y) => {
    const ix = Math.floor(x * 2);
    const iy = Math.floor(y * 2);
    const n = iy * stride + ix;
    return mix(mix(ground[n], ground[n + 1], x * 2 - ix),
      mix(ground[n + stride], ground[n + stride + 1], x * 2 - ix), y * 2 - iy);
  };

  const raster = c.createImageData(width, height);
  for (let py = 0; py < height; py++) {
    const y = py / resolution;
    const { center, span } = banks(y);
    for (let px = 0; px < width; px++) {
      const x = px / resolution;
      const distance = Math.abs(x - center) - span;
      const grain = (hash(px, py, seed + 120) - .5) * 8;
      const n = (py * width + px) * 4;
      // Isolines stay soft enough that trees, roofs and map labels read above them.
      const h = sample(x, y);
      const m = clamp(h * 1.5 - .17, 0, 1);
      const contour = Math.abs(h * 40 - Math.round(h * 40));
      const line = distance > 1.2 && contour < .052 ? (1 - contour / .052) * 10 : 0;
      const shade = (h - sample(Math.max(0, x - .6), Math.max(0, y - .6))) * 214;
      const meadow = clamp((noise(x / 15, y / 12, seed + 45) - .49) * 2.7, 0, .66);
      let r = mix(242, 198, m) + shade - line - meadow * 20;
      let g = mix(224, 177, m) + shade - line + meadow * 3;
      let b = mix(186, 143, m) + shade - line + meadow * 16;
      if (distance < .32) {
        const deep = clamp(-distance / 2.6, 0, 1);
        const edge = clamp((.32 - distance) * 5, 0, 1);
        r = mix(r, mix(169, 110, deep), edge);
        g = mix(g, mix(205, 166, deep), edge);
        b = mix(b, mix(214, 194, deep), edge);
      } else if (distance < 1.1) {
        r += 5;
        g += 5;
        b += 3;
      }
      raster.data[n] = r + grain;
      raster.data[n + 1] = g + grain;
      raster.data[n + 2] = b + grain;
      raster.data[n + 3] = 255;
    }
  }
  c.putImageData(raster, 0, 0);
  c.scale(resolution, resolution);
  c.lineCap = 'round';
  const groundTones = ['#b99c6b45', '#fcf0cc90', '#c4a87665', '#b6915944'];
  const treeTones = [
    ['#696957', '#8c8867', '#b0a484'], ['#72676a', '#938284', '#b7a19c'],
    ['#64777d', '#819399', '#a2adb0'], ['#88745d', '#a38a6e', '#c2a585'],
  ];

  for (let y = 0; y < s.H; y++) {
    for (let x = 0; x < s.W; x++) {
      const z = s.tiles[y * s.W + x];
      if (z.terrain === 'water') continue;
      const r = hash(x, y, seed);
      const fx = x + .19 + hash(x, y, seed + 3) * .62;
      const fy = y + .2 + hash(x, y, seed + 4) * .6;
      const nearRiver = Math.abs(fx - banks(fy).center) - banks(fy).span;
      if (nearRiver < .4) continue;
      if (z.terrain === 'forest' && noise(x / 10, y / 10, seed + 18) > .27) {
        const type = noise(x / 12, y / 12, seed + 88);
        const tone = treeTones[(Math.floor(type * 6) + (r > .85 ? 1 : 0)) % 4];
        const trees = r < .26 ? 3 : r < .78 ? 2 : 1;
        for (let i = 0; i < trees; i++) {
          const tx = fx + (hash(x * 4 + i, y, seed + 11) - .5) * 1.06;
          const ty = fy + (hash(x, y * 4 + i, seed + 15) - .5) * .8;
          const size = .38 + hash(x * 4 + i, y, seed + 19) * .42;
          oval(c, tx + size * .34, ty + size * .2, size * .65, size * .33, '#70614e52');
          if (r > .45) {
            polygon(c, tone[0], [tx, ty - size], [tx + size * .42, ty + size * .06], [tx, ty + size * .15], [tx - size * .45, ty + size * .06]);
            polygon(c, tone[1], [tx, ty - size], [tx, ty + size * .08], [tx - size * .4, ty + size * .04]);
            stroke(c, tone[2], .045, [tx - size * .27, ty - size * .16], [tx, ty - size * .25]);
          } else {
            oval(c, tx, ty - size * .32, size * .54, size * .59, tone[0]);
            oval(c, tx - size * .13, ty - size * .47, size * .43, size * .43, tone[1]);
            oval(c, tx - size * .25, ty - size * .64, size * .19, size * .16, tone[2] + 'b0');
          }
        }
      } else if (z.terrain === 'rock' && r > .22) {
        const size = .34 + r * .65;
        polygon(c, '#99826a45', [fx - size / 3, fy], [fx + size * .75, fy - .02], [fx + size * .34, fy + size * .25]);
        polygon(c, '#9d8c79', [fx - size * .47, fy], [fx - size * .12, fy - size * .55], [fx + size * .31, fy - size * .44], [fx + size * .53, fy + .03]);
        polygon(c, '#dacbb3', [fx - size * .42, fy - .04], [fx - size * .12, fy - size * .55], [fx + size * .3, fy - size * .44], [fx + size * .07, fy - size * .21]);
      } else if (r < .31) {
        const color = groundTones[Math.floor(r * 19) % groundTones.length];
        stroke(c, color, .071, [fx - .21, fy], [fx - .07, fy - .19], [fx, fy]);
        stroke(c, color, .07, [fx + .09, fy + .08], [fx + .24, fy - .12]);
      } else if (r > .77) {
        oval(c, fx, fy, .12 + r * .17, .07, groundTones[Math.floor(r * 53) % groundTones.length]);
      }
    }
  }
  return { layer, banks };
}

function roof(ctx, shade, wall) {
  polygon(ctx, '#53424b3a', [-.54, .12], [.49, .08], [.79, .31], [.27, .51], [-.54, .39]);
  polygon(ctx, wall, [-.45, -.11], [.33, -.11], [.33, .38], [-.45, .38]);
  polygon(ctx, '#a18774', [.33, -.11], [.59, -.32], [.59, .17], [.33, .38]);
  polygon(ctx, shade[0], [-.57, -.06], [-.25, -.65], [.54, -.65], [.24, -.06]);
  polygon(ctx, shade[1], [.24, -.06], [.54, -.65], [.69, -.22], [.37, .03]);
  stroke(ctx, shade[2], .044, [-.52, -.13], [.22, -.13]);
  stroke(ctx, shade[2], .043, [-.44, -.27], [.31, -.27]);
  stroke(ctx, shade[2], .04, [-.35, -.42], [.39, -.42]);
  polygon(ctx, '#705263', [-.18, .14], [-.03, .14], [-.03, .37], [-.18, .37]);
  polygon(ctx, '#ffdca0', [.09, .08], [.23, .08], [.23, .22], [.09, .22]);
}

function field(ctx, x, y, id, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  ctx.rotate((id % 3 - 1) * .19);
  polygon(ctx, '#9b74454a', [-.95, -.57], [.94, -.56], [.98, .51], [-.99, .55]);
  polygon(ctx, '#d0a150', [-.96, -.56], [.92, -.56], [.92, .45], [-.96, .45]);
  for (let i = 0; i < 4; i++) {
    const yy = -.43 + i * .23;
    stroke(ctx, '#a97f41', .079, [-.86, yy], [.82, yy]);
    stroke(ctx, '#e7c17a', .066, [-.85, yy + .058], [.82, yy + .058]);
  }
  ctx.restore();
}

const roofs = {
  home: [['#b1595b', '#854052', '#db8880'], ['#8173a2', '#584e7c', '#ad9dc3'], ['#b47754', '#92563f', '#d99b68']],
  farm: [['#a27c46', '#755a3e', '#d1a369']],
  lumber: [['#b0715c', '#8b4f42', '#d5987c']],
  quarry: [['#80919e', '#626c82', '#b4bec5']],
  workshop: [['#866fa5', '#614e82', '#b2a0cc']],
};

function building(ctx, b, k, selected, time, progress) {
  const scale = Math.max(.86, 10 / k);
  ctx.save();
  ctx.translate(b.x + .5, b.y + .5);
  if (progress < 1) {
    for (let i = 0; i < 7; i++) {
      const angle = i * TAU / 7;
      const radius = .25 + progress * .75;
      oval(ctx, Math.cos(angle) * radius, Math.sin(angle) * radius * .5 + .2,
        .09 + progress * .11, .065, `rgba(254,235,191,${(1 - progress) * .7})`);
    }
    ctx.globalAlpha = .45 + .55 * progress;
    ctx.scale(.78 + .22 * smooth(progress), .5 + .5 * smooth(progress));
  }
  if (b.kind === 'farm') field(ctx, .63, -.24, b.id, 1.19);
  ctx.scale(scale, scale);
  if (selected) oval(ctx, 0, .16, .75, .56, '#fef6daab');
  const options = roofs[b.kind] ?? roofs.home;
  roof(ctx, options[b.id % options.length], b.kind === 'home' ? '#f4d5ae' : '#dfc2a6');
  if (b.kind !== 'farm') {
    polygon(ctx, '#736273', [.24, -.59], [.34, -.59], [.34, -.36], [.24, -.36]);
    if (time) {
      for (let i = 0; i < 3; i++) {
        const p = (time * .32 + i / 3 + b.id * .17) % 1;
        oval(ctx, .29 + p * .42, -.62 - p * .66, .07 + p * .12, .06 + p * .07,
          `rgba(255,246,235,${(1 - p) * .45})`);
      }
    }
  }
  ctx.restore();
}

function person(ctx, p, v, k, time, overlay, selected, running, color) {
  const x = v.x;
  const y = v.y;
  const scale = Math.max((p.age < 16 ? 13 : selected ? 24 : 19) / k, p.age < 16 ? .77 : 1.04);
  const phase = time * 11 + p.id * 1.43;
  const gait = running && v.walking ? Math.sin(phase) * .17 : 0;
  const busy = running && /Forag|Cutting|Quarr|Working|Build|Farming|Craft/.test(p.action) ? Math.sin(phase * .54) * .07 : 0;
  const coat = overlay === 'wealth' ? p.cash > 2400 ? colors.wealth : p.cash < 300 ? colors.low : '#587d97' :
    [color, '#b96862', '#526e8a', '#b77e47', '#6d5b88'][p.id % 5];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  oval(ctx, .04, .05, .35, .14, '#553d384b');
  if (selected) {
    ctx.lineWidth = .13;
    ctx.strokeStyle = '#fff8e0';
    ctx.beginPath();
    ctx.ellipse(0, .03, .47, .24, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = '#684e9d';
    ctx.lineWidth = .055;
    ctx.stroke();
  }
  ctx.translate(0, -Math.abs(gait) * .28 - Math.abs(busy) * .18);
  stroke(ctx, '#554b61', .115, [-.09, -.17], [-.12 + gait, .01]);
  stroke(ctx, '#554b61', .115, [.09, -.17], [.12 - gait, .01]);
  stroke(ctx, coat, .115, [-.13, -.36], [-.24 - gait * .4, -.17 - busy]);
  stroke(ctx, coat, .115, [.13, -.36], [.23 + gait * .4, -.17 + busy]);
  polygon(ctx, coat, [-.145, -.43], [.145, -.43], [.178, -.13], [-.182, -.13]);
  polygon(ctx, '#fff6ea65', [-.11, -.43], [-.025, -.43], [-.055, -.15], [-.135, -.15]);
  const skin = ['#edc6a4', '#9c644e', '#c68f70', '#f5d3b7', '#8b584a'][Math.floor(p.id * 2.7) % 5];
  oval(ctx, 0, -.51, .158, .184, '#514050');
  oval(ctx, v.facing * .032, -.49, .12, .14, skin);
  oval(ctx, -.035, -.619, .153, .076, '#594350');
  if (k > 12 || selected) oval(ctx, v.facing * .077, -.507, .02, .024, '#372739');
  if (busy && /Cutting|Quarr|Build/.test(p.action)) {
    stroke(ctx, '#906344', .047, [.22, -.20 + busy], [.36, -.44 + busy]);
    stroke(ctx, '#586575', .065, [.27, -.45 + busy], [.42, -.38 + busy]);
  }
  if (selected || k >= 17) {
    const label = p.name.split(' ')[0];
    ctx.font = '700 ' + (10.5 / (k * scale)) + 'px system-ui';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#30243f';
    ctx.strokeStyle = '#fff9ed';
    ctx.lineWidth = 3 / (k * scale);
    ctx.lineJoin = 'round';
    ctx.strokeText(label, 0, -.91);
    ctx.fillText(label, 0, -.91);
  }
  ctx.restore();
}

export const legends = {
  terrain: [['Woodland', colors.wood], ['River', colors.stream], ['Open land', '#dfc897']],
  ownership: [['Claimed property', colors.property]],
  wealth: [['Low cash', colors.low], ['Cash reserve', '#587d97'], ['High cash', colors.wealth]],
  resources: [['Resource stock', colors.gold]],
};

export function createMap(canvas, controls) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let model;
  let ground;
  let positions = new Map();
  let structures = new Map();
  let width = 1;
  let height = 1;
  let zoom = 1;
  let center = { x: 48, y: 48 };
  let wanted = { ...center, zoom };
  let time = 0;
  let dirty = true;
  let mapSettlements = [];
  const pointers = new Map();
  let start;
  let moved = false;

  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    dirty = true;
  }

  new ResizeObserver(resize).observe(canvas);
  motion.addEventListener('change', () => { dirty = true; });

  function reset() {
    wanted = { x: model.W / 2, y: model.H / 2 - (width > height * 1.5 ? 2 : 0), zoom: 1 };
    dirty = true;
  }

  function load(s) {
    model = s;
    ground = bakeTerrain(model);
    positions = new Map();
    structures = new Map(s.buildings.map(b => [b.id, -Infinity]));
    resize();
    reset();
    center = { x: wanted.x, y: wanted.y };
    zoom = wanted.zoom;
  }

  function focus(x, y, multiplier = 2.9) {
    wanted = { x: clamp(x, 0, model.W), y: clamp(y, 0, model.H), zoom: multiplier };
    dirty = true;
  }

  function view() {
    const k = Math.max(width / model.W, height / model.H) * zoom;
    return { k, ox: width / 2 - center.x * k, oy: height / 2 - center.y * k };
  }

  function changeZoom(factor, x = width / 2, y = height / 2) {
    const { k, ox, oy } = view();
    const next = clamp(wanted.zoom * factor, .7, 10);
    const ratio = next / zoom;
    focus((x - ox) / k - (x - width / 2) / (k * ratio),
      (y - oy) / k - (y - height / 2) / (k * ratio), next);
  }

  function waterways(k) {
    const n = model.H * 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const t = hash(i, 31, model.seed) * 1.4 + time * (.08 + hash(i, 3) * .1);
      const y = ((i * 1.91 + t) % model.H);
      const { center, span } = ground.banks(y);
      const x = center + (hash(i, 75) * 1.9 - .95) * span;
      const length = .17 + hash(i, 74) * .95;
      stroke(ctx, `rgba(242,251,252,${.12 + hash(i, 69) * .16})`,
        Math.max(.055, .42 / k), [x, y], [x + .075, y + length * .48], [x + .13, y + length]);
    }
  }

  function infrastructure(s) {
    const routes = [];
    for (const b of s.buildings) {
      const t = s.tribes[b.tribe];
      const x = b.x + .5;
      const y = b.y + .67;
      if (Math.hypot(t.x + .5 - x, t.y + .5 - y) < .9) continue;
      const elbow = hash(b.x, b.y) > .5 ? [x, t.y + .61] : [t.x + .5, y];
      routes.push([[t.x + .5, t.y + .61], elbow, [x, y]]);
    }
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const points of routes) stroke(ctx, '#a0836055', .49, ...points);
    for (const points of routes) stroke(ctx, '#efdfbca9', .25, ...points);
  }

  function draw(dt, elapsed, running, selection, overlay) {
    if (!model) return;
    const canAnimate = !motion.matches;
    const diff = Math.hypot(center.x - wanted.x, center.y - wanted.y) + Math.abs(zoom - wanted.zoom) * 10;
    if (!dirty && !(running && canAnimate) && diff < .015) return;
    const ease = canAnimate && diff > .015 ? 1 - Math.exp(-dt * 15) : 1;
    center.x = mix(center.x, wanted.x, ease);
    center.y = mix(center.y, wanted.y, ease);
    zoom = mix(zoom, wanted.zoom, ease);
    const { k, ox, oy } = view();
    if (running && canAnimate) time += dt;
    const animTime = canAnimate ? time : 0;
    ctx.fillStyle = '#e4d6b6';
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(k, k);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(ground.layer, 0, 0, model.W, model.H);
    waterways(k);

    const x0 = Math.max(0, Math.floor(-ox / k) - 1);
    const y0 = Math.max(0, Math.floor(-oy / k) - 1);
    const x1 = Math.min(model.W, Math.ceil((width - ox) / k) + 1);
    const y1 = Math.min(model.H, Math.ceil((height - oy) / k) + 1);
    const visible = (x, y, margin = 2) => x >= x0 - margin && x <= x1 + margin && y >= y0 - margin && y <= y1 + margin;
    infrastructure(model);
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const z = model.tiles[y * model.W + x];
        if (z.tilled && !z.building) field(ctx, x + .5, y + .5, x + y, .48);
        if (overlay === 'ownership' && z.owner !== null) {
          ctx.fillStyle = '#8160bd80';
          ctx.fillRect(x, y, 1, 1);
        } else if (overlay === 'resources' && z.stock > 0) {
          ctx.fillStyle = `rgba(170,109,42,${Math.min(.60, z.stock / 70)})`;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }

    const entities = [];
    for (const b of model.buildings) {
      if (!structures.has(b.id)) structures.set(b.id, animTime);
      if (!visible(b.x, b.y)) continue;
      const progress = running && canAnimate ? clamp((animTime - structures.get(b.id)) / .52, 0, 1) : 1;
      const selected = selection?.type === 'firm' && model.firms.some(f => f.id === selection.id && f.building === b.id);
      entities.push({ y: b.y + .63, render: () => building(ctx, b, k, selected, running ? animTime : 0, progress) });
    }
    const live = new Set();
    for (const p of model.people) {
      if (!p.alive) continue;
      live.add(p.id);
      const x = p.x + .5 + (hash(p.id, 1) - .5) * .58;
      const y = p.y + .5 + (hash(p.id, 2) - .5) * .58;
      const v = positions.get(p.id) ?? { x, y, facing: 1, walking: false };
      const distance = Math.hypot(x - v.x, y - v.y);
      if (Math.abs(x - v.x) > .08) v.facing = Math.sign(x - v.x);
      const progress = running && canAnimate ? Math.min(1, dt * (9 + distance * 2) / Math.max(.1, distance)) : 1;
      v.x = mix(v.x, x, progress);
      v.y = mix(v.y, y, progress);
      v.walking = distance > .055;
      positions.set(p.id, v);
      if (visible(v.x, v.y)) entities.push({ y: v.y, render: () => person(ctx, p, v, k, animTime, overlay,
        selection?.type === 'person' && selection.id === p.id, running && canAnimate, model.tribes[p.tribe].color) });
    }
    for (const id of positions.keys()) if (!live.has(id)) positions.delete(id);
    entities.sort((a, b) => a.y - b.y).forEach(entity => entity.render());

    if (running && canAnimate) {
      const dayGlow = (1 - Math.cos(elapsed * TAU)) / 2;
      ctx.fillStyle = `rgba(95,75,128,${dayGlow * .085})`;
      ctx.fillRect(0, 0, model.W, model.H);
    }
    ctx.restore();

    mapSettlements = [];
    for (const t of model.tribes) {
      const active = t.phase !== 'Unsettled';
      const x = ox + (t.x + .5) * k;
      const y = oy + (t.y - 2.45) * k - 16;
      if (x < -30 || x > width + 30 || y < -24 || y > height + 24) continue;
      if (!active && zoom > 2) continue;
      const label = active ? t.name : t.name + ' site';
      ctx.font = active ? '750 12px system-ui' : '650 11px system-ui';
      const w = ctx.measureText(label).width + (active ? 28 : 23);
      const left = x - w / 2;
      ctx.shadowColor = '#57453b38';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = active ? '#fffaf1' : '#f4e9d6ef';
      ctx.beginPath();
      ctx.roundRect(left, y - 10, w, 25, 6);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      if (active) {
        stroke(ctx, '#fdf0dc', 2, [x, y + 14], [x, y + 23]);
        oval(ctx, left + 10, y + 3, 3, 3, t.color);
      } else {
        ctx.strokeStyle = '#766659';
        ctx.lineWidth = 1;
        ctx.strokeRect(left + 8, y, 5, 5);
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = active ? '#2e253b' : '#655849';
      ctx.fillText(label, left + (active ? 17 : 16), y + 3);
      mapSettlements.push({ id: t.id, left, right: left + w, top: y - 10, bottom: y + 15 });
    }
    const distance = Math.max(1, Math.round(35 / k));
    const value = distance + (distance === 1 ? ' tile' : ' tiles');
    if (controls.scale.textContent !== value) controls.scale.textContent = value;
    dirty = false;
  }

  function hit(x, y) {
    const place = mapSettlements.find(t => x >= t.left && x <= t.right && y >= t.top && y <= t.bottom);
    if (place) return controls.settlement(place.id);
    const { k, ox, oy } = view();
    const wx = (x - ox) / k;
    const wy = (y - oy) / k;
    let nearest = Math.max(.5, 13 / k);
    let best = null;
    for (const [id, point] of positions) {
      const d = Math.hypot(point.x - wx, point.y - .36 - wy);
      if (d < nearest) {
        nearest = d;
        best = id;
      }
    }
    if (best !== null) return controls.select('person', best);
    const b = model.buildings.find(b => Math.abs(b.x + .5 - wx) < Math.max(.5, 6 / k) &&
      Math.abs(b.y + .24 - wy) < Math.max(.57, 7 / k));
    if (!b) return;
    const f = model.firms.find(f => f.building === b.id);
    if (f) controls.select('firm', f.id);
    else if (model.people.some(p => p.id === b.owner && p.alive)) controls.select('person', b.owner);
  }

  const point = e => {
    const r = canvas.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };
  canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    const p = point(e);
    if (!pointers.size) {
      start = p;
      moved = false;
    }
    pointers.set(e.pointerId, p);
    if (pointers.size > 1) moved = true;
  });
  canvas.addEventListener('pointermove', e => {
    const old = pointers.get(e.pointerId);
    if (!old) return;
    const p = point(e);
    if (pointers.size === 1) {
      if (Math.hypot(p.x - start.x, p.y - start.y) > 4) moved = true;
      if (moved) {
        const { k } = view();
        focus(wanted.x - (p.x - old.x) / k, wanted.y - (p.y - old.y) / k, wanted.zoom);
      }
    } else {
      const other = [...pointers].find(([id]) => id !== e.pointerId)[1];
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(p.x - other.x, p.y - other.y);
      if (before > 3) changeZoom(after / before, (p.x + other.x) / 2, (p.y + other.y) / 2);
    }
    pointers.set(e.pointerId, p);
  });
  function release(e) {
    if (pointers.size === 1 && !moved && e.type === 'pointerup') {
      const { x, y } = point(e);
      hit(x, y);
    }
    pointers.delete(e.pointerId);
  }
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const { x, y } = point(e);
    changeZoom(e.deltaY < 0 ? 1.17 : 1 / 1.17, x, y);
  }, { passive: false });
  canvas.addEventListener('keydown', e => {
    const offset = { ArrowUp: [0, -5], ArrowDown: [0, 5], ArrowLeft: [-5, 0], ArrowRight: [5, 0] }[e.key];
    if (offset) focus(wanted.x + offset[0] / zoom, wanted.y + offset[1] / zoom, wanted.zoom);
    else if (e.key === '+' || e.key === '=') changeZoom(1.35);
    else if (e.key === '-') changeZoom(1 / 1.35);
    else if (e.key === 'Home') reset();
    else return;
    e.preventDefault();
  });

  return {
    draw, load, focus, reset, changeZoom, get gesturing() { return pointers.size > 0; },
    invalidate() { dirty = true; },
  };
}
