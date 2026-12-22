// 可以挑選的項目。要加新的名稱就加在這裡：hour 是預設時間（24 小時制，12.5 = 12:30），id 不要重複。
const LIBRARY = [
  { id: "water", hour: 8, name: "喝一杯水" },
  { id: "breakfast", hour: 8.5, name: "吃早餐" },
  { id: "plan", hour: 9, name: "寫下三件要事" },
  { id: "reply", hour: 10, name: "回覆訊息" },
  { id: "walk", hour: 12.5, name: "飯後散步" },
  { id: "stretch", hour: 15.5, name: "起身伸展" },
  { id: "groceries", hour: 17.5, name: "買菜" },
  { id: "dog", hour: 18, name: "遛狗" },
  { id: "plants", hour: 18, name: "澆花" },
  { id: "move", hour: 19, name: "運動 20 分鐘" },
  { id: "trash", hour: 19.5, name: "倒垃圾" },
  { id: "laundry", hour: 20, name: "洗衣服" },
  { id: "clean", hour: 20, name: "整理房間" },
  { id: "study", hour: 20.5, name: "學習 30 分鐘" },
  { id: "family", hour: 20.5, name: "打電話給家人" },
  { id: "money", hour: 21, name: "記帳" },
  { id: "read", hour: 21.5, name: "閱讀 20 分鐘" },
  { id: "tidy", hour: 22, name: "準備明天的東西" },
  { id: "diary", hour: 22.5, name: "寫日記" },
  { id: "sleep", hour: 23, name: "放下手機睡覺" },
];
const FIRST = { water: 8, plan: 9, walk: 12.5, stretch: 15.5, move: 19, tidy: 22 };   // the plan until the person edits it: id and hour
const MOST = 7, EARLIEST = 5, LATEST = 23.5;
const planOf = ctx => ctx.state.plan ?? FIRST;
const tasksOf = ctx => { const plan = planOf(ctx); return LIBRARY.filter(x => plan[x.id] !== undefined).map(x => ({ ...x, hour: plan[x.id] })).sort((a, b) => a.hour - b.hour); };
const TURN = 4;   // the day starts anew at 4:00
const WEEK = "日一二三四五六";

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const LEFT = { maxWidth: "infinity", frameAlign: "leading", textAlign: "leading" };
const GROUND = { light: "#FFFFFF", dark: "#1C1E21" }, MIST = { light: "#F1F4F7", dark: "#25282C" }, INK = { light: "#1B1E23", dark: "#F2F4F6" };   // white frost: iOS lets no wallpaper through a widget's own ground
const GRAY = { light: "#1B1E23B3", dark: "#F2F4F6B3" }, ACCENT = { light: "#1F5FD0", dark: "#86B4FF" };
const FAINT = { color: INK, opacity: 0.25 };
const ROOT = { containerBackground: { linear: [GROUND, MIST] }, tint: ACCENT, color: INK, design: "rounded", lineGap: 3, padding: 4, ...FULL };
const t = (s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: INK, lineLimit: 1, ...o });

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const daysFrom = (first, n) => Array.from({ length: n }, (_, i) => first + i);
const weekOf = (day, firstWeekday = 0) => daysFrom(day - (partsOf(day).weekday - firstWeekday + 7) % 7, 7);
const todayOf = now => { const d = new Date(now); return dayAt(d.getFullYear(), d.getMonth() + 1, d.getDate()) - (d.getHours() < TURN ? 1 : 0); };
const hourOf = now => { const d = new Date(now), h = d.getHours() + d.getMinutes() / 60; return h < TURN ? h + 24 : h; };
const doneOn = (ctx, day) => (ctx.state.log[day] ?? []).filter(id => LIBRARY.some(x => x.id === id));

// Everything that the pictures need, from the clock and the ticks.
const look = ctx => {
  const day = todayOf(ctx.now), hour = hourOf(ctx.now), tasks = tasksOf(ctx), n = tasks.length, done = doneOn(ctx, day).filter(id => tasks.some(x => x.id === id));
  const open = tasks.filter(x => !done.includes(x.id)), due = open.filter(x => x.hour <= hour);
  const cur = due.at(-1) ?? open[0], isDue = due.length > 0;
  const clock = h => { const m = String(Math.round(h % 1 * 60)).padStart(2, "0"), k = Math.floor(h); return ctx.units.hours === 12 ? (k < 12 ? "上午 " : "下午 ") + (k % 12 || 12) + ":" + m : String(k).padStart(2, "0") + ":" + m; };
  const label = !cur ? "明天 " + clock(tasks[0].hour) + " 再開始" : (isDue ? "現在該做 · " : "接下來 · ") + clock(cur.hour);
  const brief = !cur ? "明天 " + clock(tasks[0].hour) : (isDue ? "現在 · " : "接著 · ") + clock(cur.hour);   // for small
  return { day, hour, tasks, n, done, open, cur, isDue, clock, label, brief, title: cur ? cur.name : "今天都完成了" };
};

// The motif: the sun's path over the day, 1 stop for each task. Solid = done, the sun stands on the one that counts now.
const path = (v, w, h, dot, sun) => {
  const at = s => [sun / 2 + (w - sun) / 2 * (1 - Math.cos(Math.PI * s)), sun / 2 + (h - sun) * (1 - Math.sin(Math.PI * s))];
  const N = v.n, stops = v.tasks.map((x, i) => ({ x, p: at(N < 2 ? 0.5 : w > 3 * h ? Math.acos(1 - 2 * i / (N - 1)) / Math.PI : i / (N - 1)), now: x === v.cur, on: v.done.includes(x.id) }));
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
const rows = (v, h) => List({ id: "tasks", spacing: 0 }, v.tasks.map(x => row(v, x, h)));
const pencil = frameAlign => Button({ action: "openEdit" }, Icon("pencil-simple", { font: 17, color: GRAY, width: 32, height: 32, frameAlign, label: "編輯項目" }));

// Editing: tick what belongs to each day, and move its time by half an hour. The order stays while the person edits.
const editor = (v, ctx, h) => {
  const plan = planOf(ctx), order = ctx.state.order ?? [], all = [...LIBRARY].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
  const step = (x, by, stop) => Button({ action: "shift", args: { id: x.id, by }, hidden: stop }, Icon(by < 0 ? "minus" : "plus", { font: 17, weight: "semibold", color: ACCENT, width: 36, height: Math.min(36, h), label: x.name + (by < 0 ? "，提早半小時" : "，延後半小時") }));
  return ZStack({ align: "topTrailing", ...FULL }, List({ id: "edit", spacing: 0 }, Header({ height: 32, padding: { trailing: 60 } }, t(v.n >= MOST ? "已滿 " + MOST + " 件" : "編輯項目", 15, "semibold", LEFT)),
    all.map(x => {
      const on = plan[x.id] !== undefined;
      return HStack({ spacing: 0, height: h, maxWidth: "infinity" },
        Button({ action: "pick", args: { id: x.id, on: !on }, hidden: on ? v.n < 2 : v.n >= MOST }, HStack({ spacing: 8, height: h, ...LEFT },
          Icon(on ? "check-circle" : "plus-circle", { font: 17, weight: "semibold", style: on ? "fill" : "bold", color: on ? ACCENT : GRAY, label: on ? "移除" : "加入" }), t(x.name, 15, on ? "semibold" : "regular", { ...LEFT, color: on ? INK : GRAY }))),
        on ? step(x, -0.5, plan[x.id] <= EARLIEST) : null, on ? t(v.clock(plan[x.id]), 15, "regular", { width: 80, textAlign: "center", monospacedDigit: true }) : null, on ? step(x, 0.5, plan[x.id] >= LATEST) : null);
    })),
    Button({ action: "closeEdit", margin: { trailing: -4 } }, t("完成", 15, "semibold", { color: GROUND, background: INK, height: 32, padding: { horizontal: 12 }, clip: "capsule" })));
};

// The path with the task of the hour under its arch.
const hero = (v, w, h) => ZStack({ align: "topTrailing", width: w, height: h }, ZStack({ align: "bottom", width: w, height: h }, path(v, w, h, 14, 33.6),
  VStack({ spacing: 4, width: w - 72 }, t(v.label, 15, "regular", { color: GRAY }), t(v.title, 28, "bold", { minScale: 0.7, accentable: true }))), pencil("topTrailing"));

// The same in less height, for a plan of 7: the words stand under a flat path.
const lowHero = (v, w, h) => ZStack({ align: "topTrailing", width: w, height: h }, VStack({ spacing: 2, width: w, height: h, frameAlign: "top" }, path(v, w - 88, 24, 10, 20.4),
  t(v.label, 15, "regular", { color: GRAY }), t(v.title, 28, "bold", { minScale: 0.7, accentable: true })), pencil("topTrailing"));

const week = (v, ctx, w, h) => {
  const days = weekOf(v.day, 1), sum = days.reduce((a, d) => a + doneOn(ctx, d).length, 0), bar = 14, room = h - 50;
  return VStack({ align: "leading", spacing: 8, width: w, height: h },
    HStack({ maxWidth: "infinity" }, t("這一週", 15, "semibold"), Spacer(), t("完成 " + sum + " 件", 15, "regular", { color: GRAY })),
    HStack({ align: "bottom", spacing: 0, maxWidth: "infinity" }, days.map(d => {
      const n = doneOn(ctx, d).length, now = d === v.day;
      return VStack({ spacing: 4, maxWidth: "infinity" },
        ZStack({ align: "bottom", width: bar, height: room, frameAlign: "bottom" }, Capsule({ fill: n || now ? ACCENT : FAINT, width: bar, height: Math.max(bar, Math.min(1, n / v.n) * room) })),
        t(WEEK[partsOf(d).weekday], 13, now ? "bold" : "regular", { color: now ? INK : GRAY, label: "星期" + WEEK[partsOf(d).weekday] + "，完成 " + n + " 件" }));
    })));
};

widget = {
  layout: 2,
  initialState: { log: {}, last: null, plan: null, edit: null, order: null },   // log: the ids that are done, by day. plan: id and hour, null = FIRST. edit: the family that is being edited
  refreshMinutes: 60,
  leftOut: { small: ["openEdit", "closeEdit", "pick", "shift"] },
  actions: {
    openEdit(ctx) { ctx.state.edit = ctx.family; ctx.state.order = tasksOf(ctx).map(x => x.id); },
    closeEdit(ctx) { ctx.state.edit = null; },
    pick(ctx, a) {
      const plan = { ...planOf(ctx) }, x = LIBRARY.find(y => y.id === a.id), n = tasksOf(ctx).length;
      if (!x || (a.on ? n >= MOST : n < 2)) return;
      if (a.on) plan[x.id] ??= x.hour; else delete plan[x.id];
      ctx.state.plan = plan;
    },
    shift(ctx, a) {
      const plan = { ...planOf(ctx) };
      if (plan[a.id] === undefined) return;
      plan[a.id] = Math.max(EARLIEST, Math.min(LATEST, plan[a.id] + a.by));
      ctx.state.plan = plan;
    },
    mark(ctx, a) {
      const day = todayOf(ctx.now), others = doneOn(ctx, day).filter(id => id !== a.id);
      const past = Object.entries(ctx.state.log).filter(([d]) => +d !== day && +d > day - 14);
      ctx.state.log = Object.fromEntries([...past, [day, a.on ? [...others, a.id] : others]]);
    },
  },
  timeline(ctx) {
    const d = new Date(ctx.now), at = h => { const x = m => new Date(d.getFullYear(), d.getMonth(), d.getDate() + m, 0, Math.round(h * 60)).getTime() + 1000; return x(0) > ctx.now ? x(0) : x(1); };
    return [...new Set([TURN, ...tasksOf(ctx).flatMap(x => [x.hour, (x.hour + 1) % 24])])].map(h => ({ at: at(h), state: {} })).sort((a, b) => a.at - b.at).slice(0, ctx.state.edit ? 4 : 15);   // the pages of the editor are large
  },
  relevantNow(ctx) { const v = look(ctx); return v.isDue && v.hour < v.cur.hour + 1; },
  render(ctx) {
    const v = look(ctx), W = ctx.width - 40, H = ctx.height - 40, f = ctx.family, N = v.n, TASKS = v.tasks, editing = ctx.state.edit === f;
    if (f === "small") {
      const undo = v.done.length > 0 && !v.isDue, id = undo ? v.done.at(-1) : v.cur.id;   // nothing due: the button takes back the last tick
      return VStack({ ...ROOT, align: "leading", spacing: 0, padding: { top: 4, horizontal: 4 } },
        path(v, W, 34, 10, 20.4), Spacer({ minLength: 0 }),
        VStack({ align: "leading", spacing: 2 }, t(v.brief, 15, "regular", { color: GRAY, minScale: 0.87, ...LEFT }), t(v.title, 17, "bold", { minScale: 0.8, accentable: true, ...LEFT })),
        Spacer({ minLength: 0 }),
        Button({ action: "mark", args: { id, on: !undo }, margin: { horizontal: -4 } }, HStack({ spacing: 6, height: 36, maxWidth: "infinity", clip: "capsule", ...(undo ? { border: { color: { color: INK, opacity: 0.25 }, width: 1 } } : { background: INK }) },
          Icon(undo ? "arrow-bend-up-left" : "check", { font: 17, weight: "semibold", color: undo ? INK : GROUND }), t(undo ? "復原上一件" : "完成", 15, "semibold", { color: undo ? INK : GROUND, padding: { trailing: 4 } }))));
    }
    if (editing && f !== "extraWide") return VStack({ ...ROOT, spacing: 0, padding: { bottom: 4, horizontal: 4 } }, editor(v, ctx, (H + 4 - 32) / (f === "medium" ? 2 : f === "large" ? 7 : 12)));
    if (f === "medium") {
      const p = partsOf(v.day), first = Math.max(0, TASKS.findLastIndex(x => x.hour <= v.hour)), turned = [...TASKS.slice(first), ...TASKS.slice(0, first)];   // by the clock, so a tick moves no row
      return HStack({ ...ROOT, spacing: 16, padding: { bottom: 4, horizontal: 4 } },
        VStack({ spacing: 4, width: 108, maxHeight: "infinity" }, ZStack({ align: "bottom", width: 108, height: 84 }, path(v, 108, 72, 12, 20.4), t(v.open.length, 34, "bold", { contentTransition: "numericText", accentable: true })),
          t(v.open.length ? "件還沒做" : "今天都完成了", 15, "regular", { color: GRAY })),
        ZStack({ align: "topTrailing", ...FULL }, List({ id: "tasks", spacing: 0 }, Header({ height: 32, padding: { trailing: 32 } }, t("週" + WEEK[p.weekday], 15, "semibold", LEFT)), turned.map(x => row(v, x, 47, true))), pencil("trailing")));
    }
    if (f === "extraWide") {
      const w = (W - 32) / 2;
      return HStack({ ...ROOT, spacing: 32 }, VStack({ spacing: 0, width: w, maxHeight: "infinity" }, hero(v, w, 156), Spacer(), week(v, ctx, w, 134)), editing ? editor(v, ctx, (H - 32) / 7) : rows(v, Math.min(56, Math.floor(H / N))));
    }
    if (f === "extraLarge") return VStack({ ...ROOT, spacing: 16 }, hero(v, W, 128), week(v, ctx, W, 114), rows(v, Math.min(56, Math.floor((H - 274) / N))));
    return VStack({ ...ROOT, spacing: 12 }, N > 6 ? lowHero(v, W, 82) : hero(v, W, 108), rows(v, Math.min(56, Math.floor((H - (N > 6 ? 94 : 120)) / N))));
  },
  lockScreen: {
    circular: ctx => { const v = look(ctx); return Gauge({ value: v.done.length, max: v.n, valueLabel: v.done.length + "/" + v.n, label: "今日", style: "circularCapacity" }); },
    rectangular: ctx => { const v = look(ctx); return VStack({ align: "leading", spacing: 0, ...LEFT },
      t(v.title, 15, "semibold", { color: undefined }), t(v.label, 15, "regular", { color: "secondary", minScale: 0.8 }), Progress({ value: v.done.length, total: v.n })); },
    inline: ctx => { const v = look(ctx); return Text(v.cur ? v.clock(v.cur.hour) + " " + v.title : v.title); },
  },
  extraWide: ctx => widget.render(ctx),
};
