// 每天要做的事：改這裡就好。hour 是 24 小時制，12.5 = 12:30。id 不要重複。
const TASKS = [
  { id: "water", hour: 8, name: "喝一杯水" },
  { id: "plan", hour: 9, name: "寫下三件要事" },
  { id: "walk", hour: 12.5, name: "飯後散步" },
  { id: "stretch", hour: 15.5, name: "起身伸展" },
  { id: "move", hour: 19, name: "運動 20 分鐘" },
  { id: "tidy", hour: 22, name: "準備明天的東西" },
];
const TURN = 4;   // the day starts anew at 4:00
const N = TASKS.length, WEEK = "日一二三四五六";

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading", textAlign: "leading" };
const GROUND = { light: "#E0C8FE", dark: "#2E1C41" }, INK = { light: "#261736", dark: "#F5EEFF" };
const GRAY = { light: "#261736BF", dark: "#F5EEFFB8" }, ACCENT = { light: "#5D258B", dark: "#D7B6FF" };
const FAINT = { color: INK, opacity: 0.25 };
const ROOT = { containerBackground: { linear: [GROUND, GROUND] }, tint: ACCENT, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const todayOf = now => { const d = new Date(now); return dayAt(d.getFullYear(), d.getMonth() + 1, d.getDate()) - (d.getHours() < TURN ? 1 : 0); };
const hourOf = now => { const d = new Date(now), h = d.getHours() + d.getMinutes() / 60; return h < TURN ? h + 24 : h; };
const doneOn = (ctx, day) => (ctx.state.log[day] ?? []).filter(id => TASKS.some(x => x.id === id));

// Everything that the pictures need, from the clock and the ticks.
const look = ctx => {
  const day = todayOf(ctx.now), hour = hourOf(ctx.now), done = doneOn(ctx, day);
  const open = TASKS.filter(x => !done.includes(x.id)), due = open.filter(x => x.hour <= hour);
  const cur = due.at(-1) ?? open[0], isDue = due.length > 0;
  const clock = h => { const m = String(Math.round(h % 1 * 60)).padStart(2, "0"), k = Math.floor(h); return ctx.units.hours === 12 ? (k < 12 ? "上午 " : "下午 ") + (k % 12 || 12) + ":" + m : String(k).padStart(2, "0") + ":" + m; };
  const label = !cur ? "明天 " + clock(TASKS[0].hour) + " 再開始" : (isDue ? "現在該做 · " : "接下來 · ") + clock(cur.hour);
  const brief = !cur ? "明天 " + clock(TASKS[0].hour) : (isDue ? "現在 · " : "接著 · ") + clock(cur.hour);   // for small
  return { day, hour, done, open, cur, isDue, clock, label, brief, title: cur ? cur.name : "今天都完成了" };
};

// The motif: the sun's path over the day, 1 stop for each task. Solid = done, the sun stands on the one that counts now.
const path = (v, w, h, dot, sun) => {
  const at = s => [sun / 2 + (w - sun) / 2 * (1 - Math.cos(Math.PI * s)), sun / 2 + (h - sun) * (1 - Math.sin(Math.PI * s))];
  const stops = TASKS.map((x, i) => ({ x, p: at(N < 2 ? 0.5 : w > 3 * h ? Math.acos(1 - 2 * i / (N - 1)) / Math.PI : i / (N - 1)), now: x === v.cur, on: v.done.includes(x.id) }));
  const d = []; let pen = false;
  for (let k = 0; k <= 120; k++) {
    const p = at(k / 120), free = stops.every(s => Math.hypot(s.p[0] - p[0], s.p[1] - p[1]) > (s.now ? sun : dot) / 2 + 3);
    if (free) d.push([pen ? "L" : "M", p[0] / w, p[1] / h]);
    pen = free;
  }
  return ZStack({ align: "topLeading", width: w, height: h, frameAlign: "topLeading", label: v.done.length + " / " + N + " 件完成" },
    Path({ d, width: w, height: h, stroke: FAINT, lineWidth: 2, lineCap: "round" }),
    stops.map(s => (s.now
      ? Icon(s.x.hour >= 18 ? "moon" : "sun", { font: sun > 30 ? 28 : 17, style: "fill", color: ACCENT, width: sun, height: sun, offset: { x: s.p[0] - sun / 2, y: s.p[1] - sun / 2 } })
      : Circle({ fill: s.on ? ACCENT : FAINT, width: dot, height: dot, offset: { x: s.p[0] - dot / 2, y: s.p[1] - dot / 2 } }))));
};

const row = (v, x, h, two) => {
  const on = v.done.includes(x.id), now = x === v.cur && v.isDue, late = !on && !now && x.hour <= v.hour;
  const when = (now ? "現在 · " : late ? "還沒做 · " : "") + v.clock(x.hour);
  const name = t(x.name, two ? 13 : 15, "semibold", { ...LEFT, color: on ? GRAY : INK }), time = o => t(when, two ? 13 : 15, now ? "semibold" : "regular", { color: now ? ACCENT : GRAY, ...o });
  return Button({ action: "mark", args: { id: x.id, on: !on } }, HStack({ spacing: 8, height: h, maxWidth: "infinity" },
    Icon(on ? "check-circle" : "circle", { font: 20, weight: "semibold", style: on ? "fill" : "bold", color: ACCENT, label: on ? "已完成" : "未完成", effect: { value: on } }),
    two ? VStack({ align: "leading", spacing: 2, ...LEFT }, name, time(LEFT)) : name, two ? null : time({ fixedSize: true })));
};
const rows = (v, h) => List({ id: "tasks", spacing: 0 }, TASKS.map(x => row(v, x, h)));

// The path with the task of the hour under its arch.
const hero = (v, w, h) => ZStack({ align: "bottom", width: w, height: h }, path(v, w, h, 14, 33.6),
  VStack({ spacing: 4, width: w - 72 }, t(v.label, 15, "regular", { color: GRAY }), t(v.title, 28, "bold", { minScale: 0.7, accentable: true })));

const week = (v, ctx, w, h) => {
  const days = weekOf(v.day, 1), sum = days.reduce((a, d) => a + doneOn(ctx, d).length, 0), bar = 14, room = h - 50;
  return VStack({ align: "leading", spacing: 8, width: w, height: h },
    HStack({ maxWidth: "infinity" }, t("這一週", 15, "semibold"), Spacer(), t("完成 " + sum + " 件", 15, "regular", { color: GRAY })),
    HStack({ align: "bottom", spacing: 0, maxWidth: "infinity" }, days.map(d => {
      const n = doneOn(ctx, d).length, now = d === v.day;
      return VStack({ spacing: 4, maxWidth: "infinity" },
        ZStack({ align: "bottom", width: bar, height: room, frameAlign: "bottom" }, Capsule({ fill: n || now ? ACCENT : FAINT, width: bar, height: Math.max(bar, n / N * room) })),
        t(WEEK[partsOf(d).weekday], 13, now ? "bold" : "regular", { color: now ? INK : GRAY, label: "星期" + WEEK[partsOf(d).weekday] + "，完成 " + n + " 件" }));
    })));
};

widget = {
  layout: 2,
  initialState: { log: {}, last: null },   // log: the ids that are done, by day
  refreshMinutes: 60,
  actions: {
    mark(ctx, a) {
      const day = todayOf(ctx.now), others = doneOn(ctx, day).filter(id => id !== a.id);
      const past = Object.entries(ctx.state.log).filter(([d]) => +d !== day && +d > day - 14);
      ctx.state.log = Object.fromEntries([...past, [day, a.on ? [...others, a.id] : others]]);
    },
  },
  timeline(ctx) {
    const d = new Date(ctx.now), at = h => { const x = m => new Date(d.getFullYear(), d.getMonth(), d.getDate() + m, 0, Math.round(h * 60)).getTime() + 1000; return x(0) > ctx.now ? x(0) : x(1); };
    return [...new Set([TURN, ...TASKS.flatMap(x => [x.hour, (x.hour + 1) % 24])])].map(h => ({ at: at(h), state: {} })).sort((a, b) => a.at - b.at);
  },
  relevantNow(ctx) { const v = look(ctx); return v.isDue && v.hour < v.cur.hour + 1; },
  render(ctx) {
    const v = look(ctx), W = ctx.width - 40, H = ctx.height - 40, f = ctx.family;
    if (f === "small") {
      const undo = v.done.length > 0 && !v.isDue, id = undo ? v.done.at(-1) : v.cur.id;   // nothing due: the button takes back the last tick
      return VStack({ ...ROOT, align: "leading", spacing: 0, padding: { top: 4, horizontal: 4 } },
        path(v, W, 34, 10, 20.4), Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 2 }, t(v.brief, 15, "regular", { color: GRAY, minScale: 0.87, ...LEFT }), t(v.title, 17, "bold", { minScale: 0.8, accentable: true, ...LEFT })),
        Spacer({ minLength: 0 }),
        Button({ action: "mark", args: { id, on: !undo }, margin: { horizontal: -4 } }, HStack({ spacing: 6, height: 36, maxWidth: "infinity", clip: "capsule", ...(undo ? { border: { color: { color: INK, opacity: 0.25 }, width: 1 } } : { background: INK }) },
          Icon(undo ? "arrow-bend-up-left" : "check", { font: 17, weight: "semibold", color: undo ? INK : GROUND }), t(undo ? "復原上一件" : "完成", 15, "semibold", { color: undo ? INK : GROUND, padding: { trailing: 4 } }))));
    }
    if (f === "medium") {
      const p = partsOf(v.day), first = Math.max(0, TASKS.findLastIndex(x => x.hour <= v.hour)), turned = [...TASKS.slice(first), ...TASKS.slice(0, first)];   // by the clock, so a tick moves no row
      return HStack({ ...ROOT, spacing: 20, padding: { bottom: 4, horizontal: 4 } },
        VStack({ spacing: 4, width: 108, maxHeight: "infinity" }, ZStack({ align: "bottom", width: 108, height: 84 }, path(v, 108, 72, 12, 20.4), t(v.open.length, 34, "bold", { contentTransition: "numericText", accentable: true })),
          t(v.open.length ? "件還沒做" : "今天都完成了", 15, "regular", { color: GRAY })),
        List({ id: "tasks", spacing: 0 }, Header({ height: 32 }, t("星期" + WEEK[p.weekday], 15, "semibold", LEFT)), turned.map(x => row(v, x, 47, true))));
    }
    if (f === "extraWide") {
      const w = (W - 32) / 2;
      return HStack({ ...ROOT, spacing: 32 }, VStack({ spacing: 0, width: w, maxHeight: "infinity" }, hero(v, w, 156), Spacer(), week(v, ctx, w, 134)), rows(v, Math.min(56, Math.floor(H / N))));
    }
    if (f === "extraLarge") return VStack({ ...ROOT, spacing: 16 }, hero(v, W, 128), week(v, ctx, W, 114), rows(v, Math.min(56, Math.floor((H - 274) / N))));
    return VStack({ ...ROOT, spacing: 12 }, hero(v, W, 108), rows(v, Math.floor((H - 120) / N)));
  },
  lockScreen: {
    circular: ctx => { const v = look(ctx); return Gauge({ value: v.done.length, max: N, valueLabel: v.done.length + "/" + N, label: "今日", style: "circularCapacity" }); },
    rectangular: ctx => { const v = look(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      t(v.title, 15, "semibold", { color: undefined }), t(v.label, 15, "regular", { color: "secondary", minScale: 0.8 }), Progress({ value: v.done.length, total: N })); },
    inline: ctx => { const v = look(ctx); return Text(v.cur ? v.clock(v.cur.hour) + " " + v.title : v.title); },
  },
  extraWide: ctx => widget.render(ctx),
};
