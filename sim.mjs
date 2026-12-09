const GOODS = ['food', 'wood', 'stone', 'tools'];
const RECIPES = {
  farm: { out: 'food', rate: 5, inputs: {} },
  lumber: { out: 'wood', rate: 3, inputs: {} },
  quarry: { out: 'stone', rate: 2, inputs: {} },
  workshop: { out: 'tools', rate: 2, inputs: { wood: 1, stone: 1 } },
};
const CENTERS = [[25, 26], [69, 65], [26, 73]];
const COLORS = ['#6652ad', '#aa513e', '#2f6c93'];
const NAMES = {
  female: ['Mira', 'Lena', 'Iris', 'Nia', 'Tess', 'Ada', 'Mae', 'June', 'Rhea', 'Sage'],
  male: ['Ari', 'Rowan', 'Noah', 'Jude', 'Emil', 'Theo', 'Silas', 'Elio', 'Finn', 'Milo'],
};
const SURNAMES = ['Reed', 'Stone', 'River', 'Ash', 'Vale', 'Hill', 'Brooks', 'Wren', 'Oak', 'Moss'];
const CLAMP = (n, low, high) => Math.min(high, Math.max(low, n));
const INVENTORY = () => ({ food: 0, wood: 0, stone: 0, tools: 0 });
const DISTANCE = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export function createWorld(seed = 1729, population = 2) {
  const W = 96;
  const H = 96;
  const founderStart = population === 2;
  const s = {
    version: 1, seed: seed >>> 0, rng: seed >>> 0, day: 0, W, H, nextId: 1,
    tiles: [], people: [], firms: [], buildings: [], tribes: [], prices: [],
    history: [], events: [], transactions: [], tax: 0.08, issued: 0, output: 0,
    births: 0, deaths: 0, arrivals: 0, founderStart,
  };

  function rand() {
    s.rng = (Math.imul(s.rng, 1664525) + 1013904223) >>> 0;
    return s.rng / 4294967296;
  }

  function normal() {
    return Math.sqrt(-2 * Math.log(Math.max(rand(), 1e-9))) * Math.cos(2 * Math.PI * rand());
  }

  const pick = list => list[Math.floor(rand() * list.length)];
  const tile = (x, y) => s.tiles[y * W + x];
  const log = text => {
    s.events.unshift({ day: s.day, text });
    if (s.events.length > 80) s.events.pop();
  };

  function issue(account, cents) {
    account.cash += cents;
    s.issued += cents;
  }

  function pay(from, to, cents, kind) {
    if (from.cash < cents) return false;
    from.cash -= cents;
    to.cash += cents;
    if (cents) {
      s.transactions.unshift({ day: s.day, from: from.name, to: to.name, amount: cents, kind });
      if (s.transactions.length > 150) s.transactions.pop();
    }
    return true;
  }

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const river = 47 + 8 * Math.sin(y / 15) + 4 * Math.sin(y / 6);
      const n = rand();
      const terrain = Math.abs(x - river) < 2.6 ? 'water' : n < .15 ? 'forest' : n < .21 ? 'rock' : 'grass';
      s.tiles.push({
        terrain, fertility: terrain === 'water' ? 0 : .45 + rand() * .55,
        stock: { forest: 35, rock: 50, grass: 15, water: 0 }[terrain], owner: null, building: null,
      });
    }
  }

  for (const [id, [x, y]] of CENTERS.entries()) {
    s.tribes.push({
      id, name: ['Willow', 'Redstone', 'Greenhaven'][id], x, y, color: COLORS[id],
      cash: 0, inventory: INVENTORY(), knowledge: 0, currency: !founderStart,
      phase: !founderStart ? 'Foraging' : id === 0 ? 'Founding camp' : 'Unsettled',
    });
    s.prices.push({ food: 100, wood: 180, stone: 230, tools: 650 });
  }

  function place(t, kind, owner) {
    for (let r = 0; r < 20; r++) {
      for (let k = 0; k < 14; k++) {
        const x = t.x + Math.round((rand() * 2 - 1) * r);
        const y = t.y + Math.round((rand() * 2 - 1) * r);
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const z = tile(x, y);
        if (z.terrain === 'water' || z.building !== null) continue;
        const b = { id: s.nextId++, tribe: t.id, kind, x, y, owner };
        z.owner = owner;
        z.building = b.id;
        s.buildings.push(b);
        return b;
      }
    }
    return null;
  }

  function citizen(t, { age = 18 + Math.floor(rand() * 37), parents = [], sex = rand() < .5 ? 'female' : 'male', home = null } = {}) {
    const traits = Object.fromEntries(['O', 'C', 'E', 'A', 'N'].map(key => [key, CLAMP(.5 + normal() * .19, 0, 1)]));
    const p = {
      id: s.nextId++, tribe: t.id, name: pick(NAMES[sex]) + ' ' + pick(SURNAMES), sex, age, parents,
      iq: Math.round(CLAMP(100 + 15 * normal(), 55, 145)), traits,
      skill: .12 + rand() * .26, education: 0, risk: rand(), cash: 0, inventory: INVENTORY(),
      health: 100, hunger: 0, energy: 86, social: 65, home, job: null, partner: null,
      action: 'Settling', reason: 'Getting established in the settlement.', x: t.x, y: t.y,
      alive: true, earned: 0, children: 0, experience: {}, ties: {}, jobSince: 0, lastShift: 0,
      nextSearch: 0, nextBusiness: 0, nextChild: 0, pregnancy: null,
    };
    s.people.push(p);
    return p;
  }

  if (founderStart) {
    for (const sex of ['female', 'male']) {
      const p = citizen(s.tribes[0], { sex, age: 23 + Math.floor(rand() * 6) });
      p.x += sex === 'female' ? -1 : 1;
      p.reason = 'Find food and materials to establish a camp.';
    }
    log('Two founders arrived in Willow with empty hands.');
  } else {
    for (let i = 0; i < population; i++) {
      const t = s.tribes[i % s.tribes.length];
      const p = citizen(t);
      p.home = place(t, 'home', p.id)?.id ?? null;
      p.inventory.food = 3;
      issue(p, 1600 + Math.floor(rand() * 900));
    }
  }

  const family = p => s.people.filter(q => q.alive && q.tribe === p.tribe &&
    (q.id === p.partner || p.parents.includes(q.id) || q.parents.includes(p.id)));

  const reserve = p => 2 + Math.round((1 - p.risk) * 2 + p.traits.C) +
    family(p).filter(q => q.age < 16).length;

  function market(buyer, g, wanted, budget = buyer.cash) {
    const t = s.tribes[buyer.tribe];
    if (!t.currency || wanted <= 0) return 0;
    const price = s.prices[t.id][g];
    const tax = Math.round(price * s.tax);
    let remaining = Math.min(wanted, Math.floor(budget / (price + tax)));
    if (!remaining) return 0;
    const sellers = [...s.firms, ...s.people].filter(a => a !== buyer && a.tribe === t.id && a.alive !== false)
      .map(a => ({ a, stock: a.inventory[g] - (g === 'food' && a.alive ? reserve(a) : 0) }))
      .filter(({ stock }) => stock > 0);
    sellers.sort((a, b) => (b.stock - a.stock) + .3 * ((buyer.ties?.[b.a.id] || 0) - (buyer.ties?.[a.a.id] || 0)) || a.a.id - b.a.id);
    let bought = 0;
    for (const { a, stock } of sellers) {
      const count = Math.min(remaining, stock);
      pay(buyer, a, count * price, 'Purchase ' + g);
      pay(buyer, t, count * tax, 'Sales tax');
      a.inventory[g] -= count;
      buyer.inventory[g] += count;
      remaining -= count;
      bought += count;
      if (!remaining) break;
    }
    return bought;
  }

  const unitFood = t => s.prices[t.id].food + Math.round(s.prices[t.id].food * s.tax);
  const cashReserve = (p, t) => unitFood(t) * (reserve(p) + 1 + Math.round((1 - p.risk) * 4));

  function homeOf(p) {
    return s.buildings.find(b => b.id === p.home) ?? s.tribes[p.tribe];
  }

  function activity(p, action, reason, place = homeOf(p)) {
    Object.assign(p, { action, reason, x: place.x, y: place.y });
  }

  function gather(p, g, t, urgent = false) {
    const terrain = { food: 'grass', wood: 'forest', stone: 'rock' }[g];
    const radius = urgent ? 16 : 10;
    let best;
    let score = -Infinity;
    for (let i = 0; i < 48; i++) {
      const x = CLAMP(t.x + Math.floor(rand() * (radius * 2 + 1)) - radius, 0, W - 1);
      const y = CLAMP(t.y + Math.floor(rand() * (radius * 2 + 1)) - radius, 0, H - 1);
      const z = tile(x, y);
      if (z.terrain !== terrain || !z.stock) continue;
      const value = z.stock * .2 + z.fertility * 2 - DISTANCE(p, { x, y }) * .17;
      if (value > score) {
        score = value;
        best = { x, y, z };
      }
    }
    if (!best) {
      activity(p, 'Searching', 'Nearby ' + g + ' sources are depleted.');
      return;
    }

    const farming = g === 'food' && t.knowledge >= 2;
    const yieldSize = g === 'food' ? (farming ? 4 + Math.round(best.z.fertility * 2) : 3) : 2;
    const count = Math.min(best.z.stock, yieldSize + Number(p.inventory.tools > 0));
    best.z.stock -= count;
    if (farming) best.z.tilled = true;
    p.inventory[g] += count;
    s.output += count;
    p.energy -= urgent ? 31 : 27;
    const actions = { food: farming ? 'Farming' : 'Foraging', wood: 'Cutting wood', stone: 'Quarrying' };
    const reason = urgent ? 'The household is running low on food.' :
      g === 'food' ? 'Putting food aside for the next few days.' :
      !p.home ? 'Collecting materials to build a shelter.' : 'Collecting materials for craft and trade.';
    activity(p, actions[g], reason, best);
    if (g === 'food' && p.home) t.knowledge += farming ? .015 : .09 + p.traits.O * .025;
    if (p.inventory.tools && rand() < .025) p.inventory.tools--;
  }

  function share(p, other, amount) {
    const food = Math.min(amount, Math.max(0, p.inventory.food - 1));
    p.inventory.food -= food;
    other.inventory.food += food;
  }

  function socialize(p, other, t) {
    p.social = Math.min(100, p.social + 33);
    other.social = Math.min(100, other.social + 11);
    p.ties[other.id] = Math.min(12, (p.ties[other.id] || 0) + 2);
    other.ties[p.id] = Math.min(12, (other.ties[p.id] || 0) + 1);
    if (other.inventory.food < 2 && p.inventory.food > reserve(p) && rand() < .35 + p.traits.A * .5) {
      share(p, other, 2);
    }
    activity(p, 'Socializing', 'Spending time with ' + other.name + '.', t);
    p.energy -= 13;
  }

  function improveShelter(p, t, household) {
    if (household.some(q => q.home)) {
      p.home = household.find(q => q.home).home;
      return false;
    }
    const builders = [p, ...household.filter(q => q.age >= 16)];
    const materials = { wood: 4, stone: 2 };
    if (Object.entries(materials).some(([g, n]) => builders.reduce((sum, q) => sum + q.inventory[g], 0) < n)) return false;
    const b = place(t, 'home', p.id);
    if (!b) return false;
    for (const [g, n] of Object.entries(materials)) {
      let left = n;
      for (const q of builders) {
        const used = Math.min(left, q.inventory[g]);
        q.inventory[g] -= used;
        left -= used;
      }
    }
    for (const q of builders) q.home = b.id;
    activity(p, 'Building shelter', 'Putting gathered wood and stone to use.', b);
    p.energy -= 34;
    log(p.name + ' completed a shelter in ' + t.name + '.');
    return true;
  }

  function startBusiness(p, t, localFirms) {
    p.nextBusiness = s.day + 18 + Math.floor(rand() * 15);
    const buffer = cashReserve(p, t);
    if (p.cash < buffer + 1200) return false;
    const prices = s.prices[t.id];
    const candidates = Object.entries(RECIPES).filter(([kind]) => kind !== 'workshop' || t.knowledge > 7);
    const opportunity = ([kind, rec]) => {
      const competitors = localFirms.filter(f => f.kind === kind && !f.closed);
      const stock = competitors.reduce((n, f) => n + f.inventory[rec.out], 0);
      const costs = Object.entries(rec.inputs).reduce((n, [g, q]) => n + prices[g] * q, 0);
      const demand = { food: 1.3, wood: 1, stone: .9, tools: .58 }[rec.out];
      return (prices[rec.out] * rec.rate - costs - 100) * demand / (1 + competitors.length + stock * .04) + (p.experience[kind] || 0) * 50;
    };
    candidates.sort((a, b) => opportunity(b) - opportunity(a));
    for (const [g, count] of [['wood', 3], ['stone', 2]]) {
      market(p, g, count - p.inventory[g], Math.max(0, p.cash - buffer - 900));
    }
    if (p.inventory.wood < 3 || p.inventory.stone < 2) return false;
    const [kind] = candidates[0];
    const building = place(t, kind, p.id);
    if (!building) return false;
    const f = {
      id: s.nextId++, tribe: t.id, name: p.name.split(' ').at(-1) + ' ' + kind, kind,
      owner: p.id, building: building.id, cash: 0, inventory: INVENTORY(), wage: Math.max(100, unitFood(t)),
      workers: [], produced: 0, days: 0, idle: 0, closed: false, stockGoal: 10,
    };
    p.inventory.wood -= 3;
    p.inventory.stone -= 2;
    pay(p, f, 900, 'Business investment');
    s.firms.push(f);
    localFirms.push(f);
    activity(p, 'Starting business', 'Investing surplus savings in a promising local market.', building);
    p.energy -= 25;
    log(p.name + ' founded ' + f.name + '.');
    return true;
  }

  function canWork(f) {
    return !f.closed && f.cash >= f.wage && f.workers.length < 4 && f.inventory[RECIPES[f.kind].out] < f.stockGoal &&
      Object.entries(RECIPES[f.kind].inputs).every(([g, n]) => f.inventory[g] >= n);
  }

  function findJob(p, t, localFirms, job, contracts) {
    if (s.day < p.nextSearch) return job;
    p.nextSearch = s.day + 4 + Math.floor(rand() * 7);
    const food = unitFood(t);
    const home = homeOf(p);
    const score = f => {
      const commute = DISTANCE(home, s.buildings.find(b => b.id === f.building));
      return f.wage / food - commute * .025 + (p.experience[f.kind] || 0) * .3 +
        Math.min(.22, f.cash / f.wage * .02);
    };
    const options = localFirms.filter(f => f !== job && canWork(f) && (contracts.get(f.id) || 0) < 4);
    options.sort((a, b) => score(b) - score(a) || a.id - b.id);
    const next = options[0];
    const threshold = job ? score(job) + .22 + (1 - p.risk) * .25 : .62 + p.inventory.food * .045;
    if (!next || score(next) < threshold) return job;
    if (job) contracts.set(job.id, contracts.get(job.id) - 1);
    p.job = next.id;
    p.jobSince = s.day;
    contracts.set(next.id, (contracts.get(next.id) || 0) + 1);
    return next;
  }

  function work(p, f) {
    const rec = RECIPES[f.kind];
    pay(f, p, f.wage, 'Wage');
    p.earned += f.wage;
    f.workers.push(p.id);
    p.lastShift = s.day;
    for (const [g, n] of Object.entries(rec.inputs)) f.inventory[g] -= n;
    const familiarity = p.experience[f.kind] || 0;
    const factor = CLAMP(.72 + p.skill * .25 + familiarity * .21 + p.traits.C * .18 +
      (p.iq - 100) * (f.kind === 'workshop' ? .002 : .001) + normal() * .09, .55, 1.55);
    const count = Math.max(1, Math.round(rec.rate * factor));
    f.inventory[rec.out] += count;
    f.produced += count;
    s.output += count;
    p.skill = Math.min(1, p.skill + .002);
    p.experience[f.kind] = Math.min(1, familiarity + .016);
    p.energy -= 34;
    activity(p, 'Working: ' + f.kind, 'Taking a paid shift at ' + f.name + '.',
      s.buildings.find(b => b.id === f.building));
  }

  function decide(p, t, neighbors, localFirms, contracts) {
    const household = family(p);
    const dependents = household.filter(q => q.age < 16);
    const target = reserve(p);
    p.energy = CLAMP(p.energy + (p.home ? 26 : 21) - p.hunger * .12, 0, 100);
    p.social = Math.max(0, p.social - 2.6 - p.traits.E * 1.6);

    if (p.inventory.food < target) {
      const essentials = Math.max(1, 1 + dependents.length - p.inventory.food);
      const budget = Math.min(p.cash, Math.max(essentials * unitFood(t), p.cash - cashReserve(p, t)));
      market(p, 'food', target - p.inventory.food, budget);
    }
    const urgent = p.inventory.food <= dependents.length || p.hunger >= 35;
    if (urgent) {
      gather(p, 'food', t, true);
      return;
    }
    if (p.energy < 36 || p.health < 64) {
      activity(p, 'Resting', p.health < 64 ? 'Recovering from poor health.' : 'Fatigue is making work less productive.');
      p.energy = Math.min(100, p.energy + (p.home ? 31 : 24));
      return;
    }
    if (!p.home && improveShelter(p, t, household)) return;
    if (!p.home) {
      const wood = [p, ...household].reduce((n, q) => n + q.inventory.wood, 0);
      gather(p, wood < 4 ? 'wood' : 'stone', t);
      return;
    }
    if (!p.inventory.tools && p.cash > cashReserve(p, t) && p.skill > .3) {
      market(p, 'tools', 1, p.cash - cashReserve(p, t));
    }
    if (!p.inventory.tools && p.inventory.wood >= 2 && p.inventory.stone >= 1) {
      p.inventory.wood -= 2;
      p.inventory.stone--;
      p.inventory.tools++;
      s.output++;
      p.energy -= 23;
      t.knowledge += .14;
      activity(p, 'Crafting tools', 'Trading some materials for better gathering tools.');
      if (s.founderStart && !t.firstTool) {
        t.firstTool = true;
        log(p.name + ' made the settlement’s first tool.');
      }
      return;
    }

    let job = localFirms.find(f => f.id === p.job && !f.closed);
    job = findJob(p, t, localFirms, job, contracts);
    const canTakeShift = job && canWork(job);
    const pressure = 1 - Math.min(1, p.cash / Math.max(1, cashReserve(p, t)));
    const socialScore = (100 - p.social) * (.33 + .33 * p.traits.E);
    const workScore = canTakeShift ? 34 + pressure * 20 + p.traits.C * 11 + Math.min(14, (s.day - p.jobSince) * .4) : -1;
    const foodScore = (target - p.inventory.food) * 13 + 20;
    const other = neighbors.filter(q => q !== p && q.age >= 16)
      .map(q => ({ q, score: (p.ties[q.id] || 0) * .35 + (q.id === p.partner ? 2 : 0) + rand() * 8 }))
      .sort((a, b) => b.score - a.score)[0]?.q;
    const jitter = () => rand() * 13;
    const choices = [
      { type: 'work', score: workScore + jitter() },
      { type: 'social', score: other ? socialScore + jitter() : -1 },
      { type: 'rest', score: (100 - p.energy) * .67 + jitter() },
      { type: 'food', score: foodScore + jitter() },
      { type: 'wood', score: 29 - p.inventory.wood * 4 + jitter() },
      { type: 'stone', score: 27 - p.inventory.stone * 5 + jitter() },
      { type: 'learn', score: 10 + p.traits.O * 22 + (t.knowledge < 2 ? 6 : 0) + jitter() },
    ];
    choices.sort((a, b) => b.score - a.score);
    const type = choices[0].type;
    const enterprise = .055 * (.5 + p.traits.O) * (.65 + p.risk) * (1.35 - p.traits.N);
    if (t.currency && t.knowledge >= 2 && p.health > 72 && p.inventory.food >= 3 &&
        s.day >= p.nextBusiness && rand() < enterprise && !localFirms.some(f => f.owner === p.id && !f.closed) &&
        startBusiness(p, t, localFirms)) return;
    if (type === 'work' && canTakeShift) work(p, job);
    else if (type === 'social') socialize(p, other, t);
    else if (type === 'rest') {
      activity(p, 'Resting', 'Taking a break after several demanding days.');
      p.energy = Math.min(100, p.energy + 30);
    } else if (type === 'learn') {
      activity(p, 'Learning', 'Experimenting with techniques around the settlement.');
      p.skill = Math.min(1, p.skill + .005 * (.85 + (p.iq - 70) / 125));
      p.education += .02;
      t.knowledge += .14;
      p.energy -= 12;
    } else gather(p, type, t);
  }

  function updateMarket(t, people, firms) {
    if (!people.length) {
      t.phase = 'Unsettled';
      return;
    }
    if (t.knowledge >= 2 && ['Founding camp', 'Unsettled', 'Foraging'].includes(t.phase)) {
      t.phase = 'Agriculture';
      log(t.name + ' began cultivating food.');
    }
    if (firms.some(f => !f.closed)) t.phase = 'Market town';
    else if (t.phase === 'Market town') t.phase = 'Agriculture';
    if (!t.currency && people.length >= 6 && people.filter(p => p.age >= 16).length >= 4 &&
        t.knowledge >= 2 && people.reduce((n, p) => n + p.inventory.food, 0) >= people.length * 2) {
      t.currency = true;
      for (const p of people) issue(p, p.age >= 16 ? 1600 : 300);
      log(t.name + ' opened a local market and issued its first currency.');
    }
    if (!t.currency) return;
    const prices = s.prices[t.id];
    for (const g of GOODS) {
      const stock = people.reduce((n, p) => n + Math.max(0, p.inventory[g] - (g === 'food' ? 1 : 0)), 0) +
        firms.reduce((n, f) => n + f.inventory[g], 0);
      const target = people.length * { food: 2, wood: 1.3, stone: 1, tools: .35 }[g];
      const base = { food: 100, wood: 180, stone: 230, tools: 650 }[g];
      const suggested = base * (1 + CLAMP((target - stock) / Math.max(1, target), -.8, 1) * .65);
      prices[g] = Math.round(prices[g] * .88 + suggested * .12);
    }
  }

  function maintainFirm(f, t, people, firms) {
    const worked = f.workers.length;
    const wanted = people.filter(p => p.job === f.id).length;
    f.workers = [];
    f.days++;
    f.produced = 0;
    if (f.closed) return;
    const rec = RECIPES[f.kind];
    const competitors = firms.filter(other => other.kind === f.kind && !other.closed).length;
    const demand = { farm: 2.8, lumber: 1.4, quarry: 1.1, workshop: .5 }[f.kind];
    f.stockGoal = Math.max(rec.rate * 2, Math.ceil(people.length * demand / competitors));
    if (f.kind === 'farm' && (s.day + f.id) % 3 === 0 && f.inventory.food > f.stockGoal) {
      f.inventory.food -= Math.ceil((f.inventory.food - f.stockGoal) * .25);
    }
    for (const [g, n] of Object.entries(rec.inputs)) {
      market(f, g, n * 4 - f.inventory[g], Math.max(0, f.cash - f.wage));
    }
    if (s.day % 7 === 0) {
      const sustainable = Math.max(65, Math.min(245, s.prices[t.id][rec.out] + (f.kind === 'farm' ? 18 : 42)));
      const adjustment = f.cash < f.wage * 4 ? -4 : wanted < 3 && worked < 3 ? 4 : 0;
      f.wage = CLAMP(f.wage + adjustment, 60, sustainable);
    }
    f.idle = f.cash < f.wage && worked === 0 ? f.idle + 1 : 0;
    if (f.idle < 30) return;
    f.closed = true;
    const owner = people.find(p => p.id === f.owner) ?? t;
    pay(f, owner, f.cash, 'Business liquidation');
    for (const g of GOODS) {
      owner.inventory[g] += f.inventory[g];
      f.inventory[g] = 0;
    }
    log(f.name + ' closed after running out of payroll funds.');
  }

  function eatAndAge(p, t, household) {
    if (p.inventory.food < 1) {
      const helper = household.filter(q => q.inventory.food > (p.age < 16 ? 1 : 2))
        .sort((a, b) => b.inventory.food - a.inventory.food)[0];
      if (helper) share(helper, p, 1);
    }
    if (p.age < 16) {
      const guardian = household.find(q => p.parents.includes(q.id));
      const place = p.age >= 7 && guardian && ['Foraging', 'Farming', 'Cutting wood'].includes(guardian.action) ? guardian : homeOf(p);
      activity(p, p.age >= 7 ? 'Learning at home' : 'Childhood', guardian ?
        'Growing up in ' + guardian.name + '’s household.' : 'Growing up in the settlement.', place);
      if (p.inventory.food < 1 && !guardian && t.inventory.food > 1) {
        t.inventory.food--;
        p.inventory.food++;
      }
    }
    if (!p.inventory.food) market(p, 'food', 1);
    if (p.inventory.food) {
      p.inventory.food--;
      p.hunger = Math.max(0, p.hunger - 19);
      p.health = Math.min(100, p.health + (p.action === 'Resting' ? 2 : 1));
    } else {
      p.hunger = Math.min(100, p.hunger + 24);
      p.health = Math.max(0, p.health - Math.max(0, p.hunger - 15) * .095);
    }
    if ((s.day + p.id) % 4 === 0 && p.inventory.food > 5) {
      p.inventory.food -= Math.ceil((p.inventory.food - 5) * .2);
    }
    p.energy = CLAMP(p.energy, 0, 100);
    p.age += 1 / 365;
    const mortality = p.age < 60 ? 0 : .000025 * Math.exp((p.age - 60) / 8);
    if (p.health > 0 && rand() >= mortality) return;
    p.alive = false;
    p.job = null;
    s.deaths++;
    const partner = household.find(q => q.id === p.partner);
    if (partner) partner.partner = null;
    const heir = partner ?? household.find(q => q.parents.includes(p.id)) ?? t;
    pay(p, heir, p.cash, 'Inheritance');
    for (const g of GOODS) {
      heir.inventory[g] += p.inventory[g];
      p.inventory[g] = 0;
    }
    for (const f of s.firms) if (f.owner === p.id) f.owner = heir.id;
    for (const b of s.buildings) {
      if (b.owner !== p.id) continue;
      b.owner = heir.id;
      tile(b.x, b.y).owner = heir.id;
    }
    log(p.name + ' died in ' + t.name + '.');
  }

  function grow(t, local) {
    const living = local.filter(p => p.alive);
    if (!living.length || s.people.filter(p => p.alive).length >= 600) return;
    const adults = living.filter(p => p.age >= 19 && p.age < 44 && p.health >= 73);
    if (s.day % 7 === 0 || s.founderStart && s.day === 2) {
      const ancestors = p => [p.id, ...p.parents, ...p.parents.flatMap(id => s.people.find(q => q.id === id)?.parents || [])];
      for (const p of adults.filter(p => !p.partner)) {
        if (p.partner) continue;
        const kin = ancestors(p);
        const other = adults.filter(q => !q.partner && q.sex !== p.sex &&
          !ancestors(q).some(id => kin.includes(id)) &&
          (s.founderStart && living.length === 2 && s.arrivals === 0 || (p.ties[q.id] || 0) + (q.ties[p.id] || 0) >= 6))
          .sort((a, b) => (p.ties[b.id] || 0) - (p.ties[a.id] || 0))[0];
        if (!other) continue;
        p.partner = other.id;
        other.partner = p.id;
        if (p.home || other.home) p.home = other.home = p.home ?? other.home;
        log(p.name + ' and ' + other.name + ' formed a household.');
      }
    }
    for (const p of living) {
      if (p.pregnancy && p.pregnancy.due <= s.day) {
        const other = s.people.find(q => q.id === p.pregnancy.other);
        const child = citizen(t, { age: 0, parents: [p.id, other.id], home: p.home });
        p.pregnancy = null;
        p.children++;
        other.children++;
        p.nextChild = other.nextChild = s.day + 430 + Math.floor(rand() * 340);
        s.births++;
        log(child.name + ' was born into the household.');
      }
      if (!adults.includes(p) || p.sex !== 'female' || !p.home || !p.partner || p.pregnancy || p.nextChild > s.day) continue;
      const q = adults.find(q => q.id === p.partner && q.home === p.home);
      if (!q || p.inventory.food + q.inventory.food < 5 || p.hunger > 12 || q.hunger > 12) continue;
      const young = living.filter(c => c.age < 5 && c.parents.includes(p.id)).length;
      if (young >= 2 || rand() >= .008 / (young + 1)) continue;
      p.pregnancy = { due: s.day + 265 + Math.floor(rand() * 16), other: q.id };
      log(p.name + ' and ' + q.name + ' are expecting a child.');
    }
    if (s.founderStart && s.day % 90 === 0 && s.day >= 720 && living.length >= 3 && t.knowledge >= 2 &&
        living.reduce((n, p) => n + p.inventory.food, 0) >= living.length * 1.5 && rand() < (living.length < 6 ? .3 : .12)) {
      const p = citizen(t, { age: 19 + Math.floor(rand() * 21) });
      if (t.currency) issue(p, 450);
      s.arrivals++;
      log(p.name + ' arrived after hearing about ' + t.name + '’s harvests.');
    }
  }

  function daily() {
    s.day++;
    s.output = 0;
    const groups = s.tribes.map(t => s.people.filter(p => p.alive && p.tribe === t.id));
    for (const t of s.tribes) {
      const people = groups[t.id];
      const firms = s.firms.filter(f => f.tribe === t.id);
      updateMarket(t, people, firms);
      for (const f of firms) maintainFirm(f, t, people, firms);
      const adults = people.filter(p => p.age >= 16);
      const contracts = new Map();
      for (const p of adults) {
        if (p.job !== null && (!firms.some(f => f.id === p.job && !f.closed) ||
            s.day - Math.max(p.lastShift, p.jobSince) > 18)) p.job = null;
        if (p.job !== null) contracts.set(p.job, (contracts.get(p.job) || 0) + 1);
      }
      const order = adults.map(p => ({ p, roll: rand() })).sort((a, b) => a.roll - b.roll);
      for (const { p } of order) decide(p, t, adults, firms, contracts);
      for (const p of people.slice().sort((a, b) => a.age - b.age)) eatAndAge(p, t, family(p));
      grow(t, people);
      if (s.day % 7 === 0) {
        for (const f of firms) {
          const owner = people.find(p => p.id === f.owner && p.alive) ?? t;
          const aboveReserve = f.cash - Math.max(2500, f.wage * 20);
          if (aboveReserve > 0) pay(f, owner, Math.floor(aboveReserve * .17), 'Owner distribution');
        }
        const relief = unitFood(t) * 2;
        const applicants = people.filter(p => p.alive && p.cash < relief && p.inventory.food < 3);
        applicants.sort((a, b) => b.hunger - a.hunger || a.cash - b.cash || a.id - b.id);
        for (const p of applicants) pay(t, p, Math.min(relief, t.cash), 'Relief');
      }
    }
    if (s.founderStart && s.day % 180 === 0) {
      const source = s.tribes.find(t => groups[t.id].length >= 14);
      const destination = s.tribes.find(t => t.phase === 'Unsettled');
      const pioneer = source && groups[source.id].find(p => p.alive && p.age >= 21 && p.age < 46 &&
        p.partner && !p.pregnancy && p.children === 0 && p.home && p.inventory.food >= 4 && p.risk > .48);
      const partner = pioneer && groups[source.id].find(p => p.alive && p.id === pioneer.partner && !p.pregnancy && p.children === 0);
      if (destination && partner) {
        destination.knowledge = Math.max(0, source.knowledge * .45);
        destination.currency = source.currency;
        destination.phase = 'Founding camp';
        for (const p of [pioneer, partner]) {
          Object.assign(p, { tribe: destination.id, x: destination.x, y: destination.y, home: null, job: null });
          activity(p, 'Settling', 'Establishing a new camp with supplies from home.', destination);
        }
        log(pioneer.name + ' and ' + partner.name + ' established a camp in ' + destination.name + '.');
      }
    }
    for (let i = s.day % 7; i < s.tiles.length; i += 7) {
      const z = s.tiles[i];
      const max = z.terrain === 'grass' ? 15 : z.terrain === 'forest' ? 35 : 0;
      if (max && z.stock < max) z.stock = Math.min(max, z.stock + (z.terrain === 'grass' ? 3 : 2));
    }
    if (s.day % 7 === 0 || s.day === 1) {
      const live = s.people.filter(p => p.alive);
      s.history.push({
        day: s.day, population: live.length,
        food: [...live, ...s.firms].reduce((n, a) => n + a.inventory.food, 0),
        firms: s.firms.filter(f => !f.closed).length, output: s.output,
        price: s.prices.reduce((n, p) => n + p.food, 0) / s.prices.length,
      });
      if (s.history.length > 300) s.history.shift();
    }
  }

  function restore(data) {
    if (!data || data.version !== 1 || data.W !== W || data.H !== H || data.tiles?.length !== W * H ||
        !['people', 'firms', 'tribes', 'prices', 'buildings', 'events', 'history', 'transactions'].every(k => Array.isArray(data[k])) ||
        data.tribes.length !== CENTERS.length || !Number.isInteger(data.rng)) throw Error('Invalid save');
    Object.assign(s, data, { founderStart: data.founderStart ?? false, arrivals: data.arrivals ?? 0 });
    for (const t of s.tribes) {
      t.color = COLORS[t.id];
      t.currency ??= true;
    }
    for (const p of s.people) {
      p.sex ??= p.id % 4 < 2 ? 'female' : 'male';
      p.partner ??= null;
      p.pregnancy ??= null;
      p.experience ??= {};
      p.ties ??= {};
      p.reason ??= 'Continuing from a saved world.';
      p.jobSince ??= s.day;
      p.lastShift ??= p.job === null ? 0 : s.day;
      p.nextSearch ??= 0;
      p.nextBusiness ??= 0;
      p.nextChild ??= 0;
    }
    for (const f of s.firms) {
      f.idle ??= 0;
      f.closed ??= false;
      f.stockGoal ??= 10;
    }
  }

  function audit() {
    const accounts = [...s.people, ...s.firms, ...s.tribes];
    return {
      money: accounts.reduce((n, a) => n + a.cash, 0), issued: s.issued,
      valid: accounts.every(a => Number.isInteger(a.cash) && a.cash >= 0 &&
        GOODS.every(g => Number.isInteger(a.inventory[g]) && a.inventory[g] >= 0)),
    };
  }

  return { state: s, daily, restore, audit };
}
