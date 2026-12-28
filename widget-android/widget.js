// Previsão do Climatempo para uma cidade. Para trocar: abra a cidade em climatempo.com.br e copie o fim do endereço (558/saopaulo-sp).
const CITY = "São Paulo", PAGE = "558/saopaulo-sp", OFFSET = -3; // horas em relação ao UTC
const SITE = "https://www.climatempo.com.br/previsao-do-tempo/";
const M = Modifier, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, HOUR = 3600000, NUM = { fontFeatureSettings: "tnum" };
const K = { ground: ColorProvider("#A5DDFE", "#012A3E"), ink: ColorProvider("#012333", "#E5F4FE"), soft: ColorProvider("#204E66", "#A5C0CF"), muted: ColorProvider("#24536C", "#8EADBD"), box: ColorProvider("#7DCFFE", "#003A54"), line: ColorProvider("#5E8DA7", "#587787"), accent: ColorProvider("#024E6E", "#85D2FE"), onAccent: ColorProvider("#FFFFFF", "#012A3E"), track: ColorProvider("#83B6D3", "#3A5D6E"), band: ColorProvider("#024E6E", "#024E6E"), onBand: ColorProvider("#FFFFFF", "#E5F4FE"), softOnBand: ColorProvider("#B8CDD6", "#A5C6D6"), markOnBand: ColorProvider("#A5DDFE", "#85D2FE"), cloud: ColorProvider("#FFFFFF", "#DCE5EE"), sun: ColorProvider("#FFC24D", "#FFC24D"), moon: ColorProvider("#FFF1C7", "#EDE3C2") };
const edge = ctx => (ctx.width < 150 || ctx.height < 130 ? 16 : 20);
const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...(more?.maxLines > 1 && size < 20 ? { lineHeight: size * 1.3 } : {}), ...more });
const heroSize = (value, room, most = 34) => [48, 34, 28].find(s => s <= most && [...String(value)].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : c > '\u2E7F' ? 1 : 0.6), 0) * s <= room * 0.92) ?? 20;
const hero = (K, value, room, m = M, most = 34) => say(value, heroSize(value, room, most), FontWeight.Bold, K.ink, m, { maxLines: 2 });
const well = (K, m, ...kids) => Column(m.background(K.box, RoundedCornerShape(16)).padding({ horizontal: 14, vertical: 12 }), ...kids);
const fits = (room, pitch, ctx) => Math.max(1, Math.floor(room / (pitch * Math.min(ctx.fontScale, 1.2)) + (ctx.fontScale > 1 ? 0.15 : 0)));   // how many rows show whole in about this room. pitch: 36 to 40 for 1 line, 48 to 52 for 2. These have room for large text
const paint = (d, parts) => parts.flat(20).forEach(part => part && part(d));
const oval = (x, y, w, h, color, more) => d => d.drawOval({ color, topLeft: Offset(x, y), size: Size(w, h), ...more });
const cloud = (x, y, w, color) => { const r = (left, top, wide, high = wide) => Rect(x + w * left, y + w * top, x + w * (left + wide), y + w * (top + high)); return d => d.drawPath({ color, path: Path().addRect(r(0.15, 0.2, 0.7, 0.3)).addOval(r(0, 0.2, 0.3)).addOval(r(0.7, 0.2, 0.3)).addOval(r(0.16, 0, 0.42)).addOval(r(0.48, 0.08, 0.32)) }); };   // ONE Path, so that a see-through color shows no seams
const line = (width = 2, dash, cap = StrokeCap.Round) => ({ style: Stroke({ width, cap, ...(dash ? { pathEffect: PathEffect.dashPathEffect(dash) } : {}) }) });   // the last argument of draw, oval and rect: a line in place of a fill
const SKY_GLYPHS = { low: "M5 17.4C3.3 17.4 2 16.1 2 14.4C2 12.9 3.1 11.6 4.6 11.4C5.3 9.6 7 8.4 9 8.4C11.4 8.4 13.3 10.1 13.7 12.4C14.9 12.7 15.8 13.7 15.8 14.9C15.8 16.3 14.7 17.4 13.3 17.4Z", mid: "M5.6 15.6C3.7 15.6 2.2 14.1 2.2 12.2C2.2 10.5 3.5 9 5.2 8.8C6 6.4 7.9 4.6 10.2 4.6C12.9 4.6 15.1 6.8 15.5 9.6C16.9 9.9 17.8 11.2 17.8 12.6C17.8 14.3 16.6 15.6 15 15.6Z", high: "M5.6 12.4C3.7 12.4 2.2 10.9 2.2 9C2.2 7.3 3.5 5.8 5.2 5.6C6 3.6 7.9 2.2 10.2 2.2C12.9 2.2 15.1 4.2 15.5 6.8C16.9 7.1 17.8 8.2 17.8 9.6C17.8 11.2 16.6 12.4 15 12.4Z",
  sun: "M9.4 6.8C9.9 5.2 11.4 4.2 13 4.2C15.1 4.2 16.8 5.9 16.8 8C16.8 9.1 16.3 10.1 15.6 10.8C15.3 10.7 15.1 10.6 14.9 10.6C14 8.4 11.9 6.9 9.4 6.8Z", rays: "M13 1L13 2.2M17.9 3.1L17.1 3.9M20 8L18.8 8M8.1 3.1L8.9 3.9", moon: "M10.4 6.9C10.5 4.6 11.9 2.7 13.9 2C13.5 4.9 15.6 7.6 18.6 7.7C18.1 9.3 16.9 10.5 15.4 11C15.2 10.9 15.1 10.8 14.9 10.7C14.1 8.7 12.4 7.3 10.4 6.9Z",
  rain: "M6.4 14.6L5.4 17.8M10.4 14.6L9.4 17.8M14.4 14.6L13.4 17.8", drizzle: "M6 14.8L5.7 15.8M10 16.6L9.7 17.6M14 14.8L13.7 15.8", snow: "M6 15.2L6 15.3M10 15.2L10 15.3M14 15.2L14 15.3M8 17.8L8 17.9M12 17.8L12 17.9", fog: "M4 14.9L14 14.9M6 17.6L16 17.6", storm: "M10.8 13.2L7.6 16.6L9.8 16.6L9 19.4L12.6 15.6L10.2 15.6Z" };
const skyGlyph = (kind, s, cloud, sun, wet = cloud, night = false) => kind === "clear" ? Icon(night ? "moonFilled" : "sunFilled", M.size(s), { tint: sun, contentDescription: kind }) : Canvas(M.size(s).semantics({ contentDescription: kind }), { viewport: [20, 20] }, d => {   // the weather. kind: clear, partly, cloud, fog, drizzle, rain, snow, storm. cloud, sun, wet: colors
  const fill = (k, color) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color }), rule = (k, color, w = 13) => d.drawPath({ path: Path(SKY_GLYPHS[k]), color, ...line(s / w) });
  if (kind === "partly") { fill("low", cloud); fill(night ? "moon" : "sun", sun); if (!night) rule("rays", sun, 16); } else if (kind === "cloud") fill("mid", cloud); else { fill("high", cloud); if (kind === "storm") fill(kind, sun); else rule(kind, kind === "rain" || kind === "drizzle" ? wet : cloud, kind === "snow" ? 11 : 13); } });

// A página é HTML. Só o que segue é lido dela: a data, o resumo do dia e os 24 cartões de hora.
const pick = (text, pattern) => (text.match(pattern) ?? [])[1]?.trim() ?? null;
const num = text => (text == null ? null : Number(text.replace(",", ".")));
const kindOf = alt => (/trov|tempest|raio/i.test(alt) ? "storm" : /neve|geada/i.test(alt) ? "snow" : /garoa|chuvisco/i.test(alt) ? "drizzle" : /chuv/i.test(alt) ? "rain" : /nevoeiro|neblina|n[ée]voa/i.test(alt) ? "fog" : /muitas nuvens|nublad|encobert/i.test(alt) ? "cloud" : /nuve|nebul/i.test(alt) ? "partly" : "clear");
const WORDS = { storm: "Trovoadas", snow: "Neve", drizzle: "Garoa", rain: "Chuva", fog: "Nevoeiro", cloud: "Nublado", partly: "Com nuvens", clear: "Céu limpo" };
const parse = (html, now) => {
  const date = html.match(/campaign-date">\s*(\d{1,2})\/(\d{1,2})/), lo = num(pick(html, /id="min-temp-1"[^>]*>\s*(-?\d+)/)), hi = num(pick(html, /id="max-temp-1"[^>]*>\s*(-?\d+)/));
  if (!date || lo == null || hi == null) throw new Error("page changed");
  const year = new Date(now).getUTCFullYear(), at = [year - 1, year, year + 1].map(y => Date.UTC(y, date[2] - 1, +date[1]) - OFFSET * HOUR).sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
  const part = name => (html.split("daily-variables-grid__item -" + name + '"')[1] ?? "").split("daily-variables-grid__item")[0];
  const hours = html.split('hourly-forecast-card__time">').slice(1, 25).map(card => {
    const alt = pick(card, /alt="([^"]*)"/) ?? "";
    return { at: at + Number(card.trim().slice(0, 2)) * HOUR, temp: num(pick(card, /card__temp">\s*(-?\d+)/)), mm: num(pick(card, /metric-text">\s*([\d.,]+)\s*mm/)), kind: kindOf(alt), night: /noite/i.test(alt) };
  }).filter(h => h.temp != null && !isNaN(h.at));
  if (!hours.length) throw new Error("page changed");
  return { hours, day: { at, lo, hi, mm: num(pick(part("rain"), /([\d.,]+)\s*mm/)), chance: num(pick(part("rain"), /(\d+)%/)), wet: pick(part("humidity"), /-warm">\s*(\d+)%/), wind: pick(part("wind"), /(\d+)\s*km\/h/) } };
};
const read = async (path, now) => { const r = await fetch(SITE + path + "cidade/" + PAGE); if (!r.ok) throw new Error("HTTP " + r.status); return parse(await r.text(), now); };
const isF = ctx => (ctx.state.unit ?? ctx.units.temperature) === "fahrenheit";
const deg = (ctx, c) => Math.round(isF(ctx) ? c * 1.8 + 32 : c) + "°";
const mm = v => String(v).replace(".", ",") + " mm";
const clock = at => String(new Date(at + OFFSET * HOUR).getUTCHours()).padStart(2, "0") + "h";
const view = ctx => { // o que vale agora: a hora em curso, o seu dia, o que vem
  const w = ctx.state.w;
  if (!w) return null;
  const now = w.hours.filter(h => h.at <= ctx.now).pop() ?? w.hours[0], today = w.days.filter(d => d.at <= now.at).pop() ?? w.days[0];
  return { now, today, tomorrow: w.days.find(d => d.at > today.at), next: w.hours.filter(h => h.at > now.at).slice(0, 24), old: ctx.now - w.got > 2 * HOUR };
};

widget = {
  initialState: { w: null, unit: "celsius" },
  refreshMinutes: 60,
  leftOut: { small: ["refresh"] },
  actions: { async refresh(ctx) { await widget.load(ctx); }, unit(ctx) { ctx.state.unit = isF(ctx) ? "celsius" : "fahrenheit"; } },
  async load(ctx) {
    const [today, tomorrow] = await Promise.all([read("", ctx.now), read("amanha/", ctx.now).catch(() => null)]);
    const both = [today, tomorrow && tomorrow.day.at > today.day.at ? tomorrow : null].filter(Boolean);
    ctx.state.w = { got: ctx.now, hours: both.flatMap(p => p.hours), days: both.map(p => p.day) };
  },
  timeline(ctx) { const next = Math.ceil((ctx.now + 1000) / HOUR) * HOUR; return Array.from({ length: 6 }, (_, i) => ({ at: next + i * HOUR, state: {} })); },
  lockScreen: {
    circular: ctx => { const v = view(ctx); return Box(M.fillMaxSize().padding(10).semantics({ contentDescription: CITY + ", " + (v ? deg(ctx, v.now.temp) + ", " + WORDS[v.now.kind] : "sem previsão") }), { contentAlignment: Alignment.Center },
      Column({ horizontalAlignment: Alignment.CenterHorizontally }, skyGlyph(v?.now.kind ?? "partly", 16, Color.White, Color.White, Color.White, v?.now.night), v ? Text(deg(ctx, v.now.temp), { fontSize: 18, fontWeight: 700, lineHeight: 20, maxLines: 1 }) : null)); },
    rectangular: ctx => { const v = view(ctx); return Row(M.fillMaxSize().padding({ horizontal: 18 }), { verticalAlignment: middle }, Column(M.weight(1),
      Text(v ? WORDS[v.now.kind] : CITY, { fontSize: 12, maxLines: 1 }), Text(v ? deg(ctx, v.now.temp) : "Sem dados", { fontSize: 14, fontWeight: 700, maxLines: 1 }))); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, E = edge(ctx), fs = ctx.fontScale, v = view(ctx), open = openUrl(SITE + "cidade/" + PAGE), room = W - 2 * E;
    const line15 = (t, m = M, more) => say(t, 15, Normal, K.soft, m, more), gap = h => Spacer(M.height(h)), slack = () => Spacer(M.weight(1));
    const key = !v || f !== "small" ? IconButton(M.align(Alignment.TopEnd).padding({ top: E - 12, end: E - 12 }).size(44), { onClick: action("refresh") }, Icon("arrowClockwise", M.size(20), { bold: true, tint: K.accent, contentDescription: "Atualizar" })) : null;
    const head = say(CITY + (v?.old && W >= 200 ? " · " + clock(ctx.state.w.got) : ""), W < 150 ? 13 : 15, Normal, K.soft, M.padding({ end: key ? 28 : 0 }));
    const root = (...kids) => Surface({ color: K.ground, contentColor: K.ink }, Box(M.fillMaxSize(), Column(M.fillMaxSize().padding(E), head, gap(6), kids), key));
    // O símbolo do céu desta hora: um disco e uma nuvem, chatos.
    const sky = (R, kind, night, m = M) => Canvas(m.size(R).semantics({ contentDescription: WORDS[kind] }), d => { const disk = night ? K.moon : K.sun, wet = kind === "rain" || kind === "storm" || kind === "drizzle"; paint(d,
      kind === "clear" ? [oval(R * 0.08, R * 0.08, R * 0.84, R * 0.84, disk)]
      : [kind === "partly" || wet ? oval(R * 0.4, 0, R * 0.56, R * 0.56, disk) : null, cloud(0, R * (wet || kind === "snow" ? 0.16 : 0.3), R * 0.96, K.cloud),
        wet || kind === "snow" ? [0.24, 0.48, 0.72].map((x, i) => oval(R * x - R * 0.04, R * (i % 2 ? 0.8 : 0.72), R * 0.08, R * (kind === "snow" ? 0.08 : 0.18), K.accent)) : null,
        kind === "fog" ? [0.84, 0.94].map(y => oval(R * 0.16, R * y, R * 0.64, R * 0.06, K.accent)) : null]); });
    if (!v) return root(say(ctx.loadError ? "Sem previsão" : "Um momento", 28, Bold, K.ink, M, { maxLines: 2 }), slack(), sky(Math.min(96, H * 0.32, room * 0.7), "partly", false));
    const { now, today, tomorrow, next } = v, F = isF(ctx), big = f === "large" && W >= 300 ? (H >= 480 ? 80 : 64) : H < 330 * fs && f !== "wide" ? 40 : W < 160 ? 40 : 56, flat = f === "wide" && H < 190;
    const hero = (m, width) => Row(m.heightIn({ min: 40 }).clickable(action("unit")).semantics({ contentDescription: "Mostrar em " + (F ? "Celsius" : "Fahrenheit") }), { verticalAlignment: middle }, say(deg(ctx, now.temp) + (F ? "F" : "C"), heroSize("88°C", width, f === "small" || flat ? 34 : 48), Bold, K.ink));
    const range = deg(ctx, today.lo) + " a " + deg(ctx, today.hi), rain = (today.chance != null ? today.chance + "% · " : "") + (today.mm != null ? mm(today.mm) : "");
    const inkOf = lit => (lit ? K.accent : K.soft), mark = (h, lit) => skyGlyph(h.kind, 20, inkOf(lit), inkOf(lit), inkOf(lit), h.night);
    const top = Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) }, hero(M.weight(1), room - big - 8), sky(big, now.kind, now.night));
    const strip = icons => Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, next.slice(0, Math.min(6, Math.floor(room / (44 * fs)))).map((h, i) => Column({ horizontalAlignment: Alignment.CenterHorizontally, verticalArrangement: Arrangement.spacedBy(4) },
      say(clock(h.at), 13, Normal, inkOf(!i)), icons ? mark(h, !i) : null, say(deg(ctx, h.temp), 13, SemiBold, i ? K.ink : K.accent, M, NUM))));
    const about = (m, ...kids) => Column(m.heightIn({ min: 32 }).clickable(open), { verticalArrangement: Arrangement.spacedBy(4, Alignment.CenterVertically) }, kids);
    if (f === "small") return root(Row(M.fillMaxWidth(), { verticalAlignment: middle }, hero(M.weight(1), room - 48), sky(40, now.kind, now.night)), slack(), about(M.fillMaxWidth(), line15(WORDS[now.kind]), line15(range), rain && H >= 180 ? line15(W < 170 ? mm(today.mm ?? 0) : rain) : null));
    if (flat) return root(Row(M.fillMaxWidth(), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(12) }, hero(M, room * 0.4), sky(40, now.kind, now.night), about(M.weight(1), line15(WORDS[now.kind]), line15(range))), slack(), H < 160 ? null : strip(false));
    if (f === "wide") return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind] + " · " + range)), slack(), strip(H >= 220 * fs));
    // Alto e grande: as próximas horas em uma caixa, com a chuva de cada uma.
    const list = left => { const k = Math.min(next.length, fits(left, 38, ctx)), z = W < 160 ? 13 : 15;
      return next.length ? well(K, M.fillMaxWidth().weight(1), LazyColumn(M.weight(1), items(next, { key: h => h.at }, h => { const lit = h === next[0]; return Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: Arrangement.spacedBy(8) },
        say(clock(h.at), z, lit ? SemiBold : Normal, lit ? K.accent : K.ink, W < 200 ? M.weight(1) : M.width(40 * fs)), W < 200 ? null : mark(h, lit), W < 240 ? (W < 200 ? null : slack()) : say(h.mm ? mm(h.mm) : W < 300 * fs ? "" : WORDS[h.kind], z, Normal, K.soft, M.weight(1)), say(deg(ctx, h.temp), z, SemiBold, lit ? K.accent : K.ink, M, NUM)); })))
        : well(K, M.fillMaxWidth().weight(1), slack(), say("Fim do dia", 15, SemiBold, K.ink), slack()); };
    const headH = 2 * E + 26 + 1.17 * fs * 17 + Math.max(big, 58 * fs) + 32 + 16;
    if (f === "tall") return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind]), line15(range + (W < 230 || !rain ? "" : " · " + rain)), W < 230 && rain ? line15(W < 170 ? mm(today.mm ?? 0) : rain) : null), gap(16), list(H - headH - 50 * fs));
    const fact = (name, value) => value == null ? null : Column(M.weight(1), { verticalArrangement: Arrangement.spacedBy(4) }, say(name, 13, Normal, K.soft), say(value, 13, SemiBold, K.ink));
    const facts = Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.spacedBy(8) }, fact("Chuva", today.mm == null ? null : mm(today.mm)), fact("Umidade", today.wet && "até " + today.wet + "%"), W < 330 * fs ? null : fact("Vento", today.wind && today.wind + " km/h"));
    const high = H >= 480 && next.length > 5, T = tomorrow && H >= 480, low = H < 360 * fs;
    return root(top, about(M.fillMaxWidth(), line15(WORDS[now.kind] + " · " + range + (today.chance != null && W >= 340 * fs ? " · chuva " + today.chance + "%" : ""))), gap(16),
      high ? [Chart(M.fillMaxWidth().height(72), { type: "line", smooth: true, data: [now, ...next].map(h => ({ x: h.at, y: Math.round(F ? h.temp * 1.8 + 32 : h.temp) })), color: K.accent, lineWidth: 3, xAxis: false, yAxis: false, mark: { at: 0, dot: 10 } }), Row(M.fillMaxWidth(), { horizontalArrangement: Arrangement.SpaceBetween }, say("Agora", 13, Normal, K.muted), say(clock(next[next.length - 1].at), 13, Normal, K.muted)), gap(12)] : null,
      low ? null : [facts, gap(16)], list(H - headH - (low ? 0 : 34 * fs + 16) - (high ? 84 + 16 * fs : 0) - (T ? 30 * fs : 0)),
      T ? [gap(12), Row(M.fillMaxWidth(), say("Amanhã", 15, SemiBold, K.ink, M.weight(1)), line15(deg(ctx, tomorrow.lo) + " a " + deg(ctx, tomorrow.hi) + (tomorrow.mm != null ? " · " + mm(tomorrow.mm) : "")))] : null);
  },
};
