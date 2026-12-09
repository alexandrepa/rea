import { ZONES, ZONE_SHORTCUTS, FOCUS, TOOLS, CATEGORIES, GOALS, SPORTS, sportById, MOVEMENTS, MOVEMENT_FAMILIES, movementById, EXERCISES, exById, DURATIONS, CLASSIC_FLOWS, MEDALS, TROPHY_TIERS, tierFor } from "./data.js";
import * as E from "./engine.js";
import { esc, $, fmtMin, fmtHours, fmtDate, icon, thumb, gradient, exerciseRow, ring, scoreColor, bodyMap, sheet, confirmDialog, toast, haptic, equipLabel, zoneList, confetti } from "./ui.js";
import { openPlayer } from "./player.js";
import { testIntro, scoreScreen } from "./test.js";
import { startReminderLoop, remindersScreen } from "./reminders.js";
import { pwaScreen } from "./pwa.js";
import * as P from "./program.js";

const root = document.getElementById("app");
// Same four tabs as the original 5.x app: protocols, weekly program, dashboard, profile.
const TABS = [["/home", "Accueil", "home"], ["/program", "Programme", "cal"], ["/dashboard", "Tableau de bord", "stats"], ["/profile", "Profil", "user"]];
const memory = { protocols: {} }; // generated protocols for this session

// ---------- Router ----------
export function go(path, { replace = false } = {}) {
  const h = `#${path}`;
  if (replace) location.replace(h); else location.hash = h;
}
function parse() {
  const raw = location.hash.slice(1) || "/home";
  const [path, qs] = raw.split("?");
  return { path, parts: path.split("/").filter(Boolean), params: Object.fromEntries(new URLSearchParams(qs ?? "")) };
}
function render() {
  const { path, parts, params } = parse();
  const st = E.S();
  root.onclick = root.oninput = root.onchange = null;
  if (!st.profile.onboarded && parts[0] !== "welcome" && parts[0] !== "import") return go("/welcome", { replace: true });
  if (st.profile.onboarded && parts[0] === "welcome") return go("/home", { replace: true });
  const r = ROUTES[parts[0]] ?? ROUTES.home;
  r(parts, params);
  const tab = TABS.find(([p]) => p === path);
  document.querySelector(".tabbar")?.remove();
  if (tab) {
    const bar = document.createElement("nav");
    bar.className = "tabbar";
    bar.innerHTML = TABS.map(([p, l, i]) => `<button class="${p === path ? "on" : ""}" data-tab="${p}">${icon(i)}<span>${l}</span></button>`).join("");
    bar.onclick = (e) => { const b = e.target.closest("[data-tab]"); if (b) { haptic(6); go(b.dataset.tab, { replace: true }); } };
    document.body.append(bar);
  }
  window.scrollTo(0, 0);
}
// Delegated click helper: elements with data-a="name" call handlers[name](el, event).
function on(handlers) {
  root.onclick = (e) => {
    const el = e.target.closest("[data-a]");
    if (el && handlers[el.dataset.a]) handlers[el.dataset.a](el, e);
  };
}
const back = () => (history.length > 1 ? history.back() : go("/home"));
const topbar = (title = "", right = '<span style="width:40px"></span>') => `<div class="topbar"><button class="iconbtn" data-a="back" aria-label="Retour">‹</button><div class="title">${esc(title)}</div>${right}</div>`;

// ---------- Onboarding ----------
const ob = { step: 0, data: null };
function welcome() {
  const st = E.S();
  ob.data ??= { name: st.profile.name, goals: [...st.profile.goals], sports: [...st.profile.sports], mainSports: [...st.profile.mainSports], equipment: [...st.profile.equipment] };
  const d = ob.data;
  const steps = ["intro", "name", "goals", "sports", "classify", "equipment", "done"];
  const s = steps[ob.step];
  const pct = (ob.step / (steps.length - 1)) * 100;
  let body = "", cta = "Continuer", disabled = false;
  if (s === "intro") {
    body = `<div class="hero" style="min-height:52vh;margin-top:8px;${gradient(225)}"><div class="xs muted">Bienvenue</div><h1 style="font-size:34px;margin-top:6px">Bougez mieux,<br>performez mieux.</h1></div>
      <p class="muted" style="font-size:16px">Des protocoles de mobilité adaptés à vos sports, à votre corps et au temps dont vous disposez.</p>
      <p class="small muted">Étude PWA : pas de compte, vos données restent sur cet appareil.</p>`;
    cta = "Commencer";
  } else if (s === "name") {
    body = `<h1 class="steptitle">Comment vous appelez-vous ?</h1><p class="muted">Pour personnaliser votre interface.</p><input class="field" data-name placeholder="Prénom" value="${esc(d.name)}" autocomplete="given-name">`;
  } else if (s === "goals") {
    body = `<h1 class="steptitle">Que recherchez-vous ?</h1><p class="muted">Dites-nous ce que vous attendez de l'app. Plusieurs choix possibles.</p>
      <div class="list" style="margin-top:14px">${GOALS.map((g) => `<button class="opt ${d.goals.includes(g.id) ? "on" : ""}" data-a="goal" data-id="${g.id}"><span class="check">${d.goals.includes(g.id) ? "✓" : ""}</span>${g.label}</button>`).join("")}</div>`;
    disabled = !d.goals.length;
  } else if (s === "sports") {
    body = sportsPicker(d.sports);
    disabled = !d.sports.length;
  } else if (s === "classify") {
    body = classifyBody(d);
  } else if (s === "equipment") {
    body = equipmentBody(d.equipment);
  } else {
    body = `<div class="center" style="padding-top:12vh">${ring(1, { size: 130, label: '<div style="font-size:40px">✓</div>' })}
      <h1 style="margin-top:20px">Tout est prêt${d.name ? `, ${esc(d.name)}` : ""} !</h1>
      <p class="muted">Pour des protocoles vraiment adaptés, commencez par le test de mobilité (10 min).</p></div>`;
    cta = "Faire le test de mobilité";
  }
  root.innerHTML = `<div class="screen full">
    ${ob.step ? `<div class="topbar"><button class="iconbtn" data-a="prev">‹</button><div class="grow progress"><i style="width:${pct}%"></i></div><span style="width:40px"></span></div>` : ""}
    ${body}<div style="height:90px"></div>
    <div class="sticky-cta col"><button class="btn" data-a="next" ${disabled ? "disabled" : ""}>${cta}</button>${s === "done" ? '<button class="btn ghost" data-a="later">Plus tard</button>' : ""}${s === "name" ? '<button class="btn ghost" data-a="next">Passer</button>' : ""}</div>
  </div>`;
  const finish = (to) => {
    E.update((st2) => { Object.assign(st2.profile, d, { onboarded: true }); if (!st2.profile.mainSports.length) st2.profile.mainSports = d.sports.slice(0, 2); });
    ob.step = 0; ob.data = null;
    go(to, { replace: true });
  };
  on({
    prev: () => { ob.step--; welcome(); },
    next: () => {
      if (s === "name") d.name = $("[data-name]")?.value.trim().slice(0, 30) ?? d.name;
      if (s === "done") return finish("/test");
      ob.step++; welcome();
    },
    later: () => finish("/home"),
    goal: (el) => { toggle(d.goals, el.dataset.id); welcome(); },
    sport: (el) => { toggle(d.sports, el.dataset.id); d.mainSports = d.mainSports.filter((x) => d.sports.includes(x)); welcome(); },
    main: (el) => { toggleMain(d, el.dataset.id); welcome(); },
    equip: (el) => { toggle(d.equipment, el.dataset.id); welcome(); },
  });
  bindSportSearch();
}
const toggle = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); else arr.push(v); haptic(8); };
function toggleMain(d, id) {
  if (d.mainSports.includes(id)) d.mainSports = d.mainSports.filter((x) => x !== id);
  else if (d.mainSports.length < 2) d.mainSports.push(id);
  else toast("2 sports principaux maximum");
}
function sportsPicker(selected) {
  return `<h1 class="steptitle">Quels sports pratiquez-vous ?</h1><p class="muted">Ajoutez tous les sports que vous pratiquez.</p>
    <input class="field" data-search placeholder="Rechercher un sport" style="margin:10px 0 14px">
    <div class="chips" data-sportlist>${SPORTS.map((sp) => `<button class="chip ${selected.includes(sp.id) ? "on" : ""}" data-a="sport" data-id="${sp.id}" data-label="${esc(sp.label.toLowerCase())}">${esc(sp.label)}</button>`).join("")}</div>`;
}
function bindSportSearch() {
  root.oninput = (e) => {
    if (!e.target.matches("[data-search]")) return;
    const q = e.target.value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
    root.querySelectorAll("[data-sportlist] .chip").forEach((c) => { c.hidden = !c.dataset.label.normalize("NFD").replace(/\p{M}/gu, "").includes(q); });
  };
}
function classifyBody(d) {
  return `<h1 class="steptitle">Classez vos sports</h1><p class="muted">Choisissez jusqu'à 2 sports principaux : vos protocoles quotidiens s'adapteront en priorité à leurs exigences. Les autres restent disponibles pour les protocoles Activation et Récupération.</p>
    <div class="list" style="margin-top:14px">${d.sports.map((id) => {
      const rank = d.mainSports.indexOf(id);
      return `<button class="opt ${rank >= 0 ? "on" : ""}" data-a="main" data-id="${id}"><span class="check">${rank >= 0 ? rank + 1 : ""}</span><span class="grow">${esc(sportById(id).label)}</span><span class="small muted">${rank >= 0 ? `Sport principal ${rank + 1}` : "Autre sport"}</span></button>`;
    }).join("")}</div>`;
}
function equipmentBody(selected) {
  return `<h1 class="steptitle">Quel équipement avez-vous ?</h1><p class="muted">Sélectionnez le matériel dont vous disposez. Aucun matériel ? Les protocoles s'adaptent.</p>
    <div class="list" style="margin-top:14px">${Object.entries(TOOLS).map(([k, v]) => `<button class="opt ${selected.includes(k) ? "on" : ""}" data-a="equip" data-id="${k}"><span class="check">${selected.includes(k) ? "✓" : ""}</span><span style="width:22px;text-align:center">${v.icon}</span>${v.label}</button>`).join("")}</div>`;
}

// ---------- Home ----------
// 5.x home: a greeting, then four large cards (daily, before training, after
// training, library), then the sport-specific routines and your own protocols.
function greeting() {
  return new Date().getHours() < 18 ? "Bonjour" : "Bonsoir";
}
const HOME_CARDS = [
  { a: "daily", title: "Quotidien", sub: "À la maison", hue: 222 },
  { a: "activate", title: "Activation", sub: "Avant l'entraînement", hue: 28 },
  { a: "recover", title: "Récupération", sub: "Après l'entraînement", hue: 170 },
  { a: "library", title: "Bibliothèque", sub: `${EXERCISES.length} exercices`, hue: 275 },
];
function home() {
  const st = E.S();
  const sports = homeSports();
  root.innerHTML = `<div class="screen">
    <div class="row between" style="margin:6px 0 18px">
      <h1>${greeting()}${st.profile.name ? `, ${esc(st.profile.name)}` : ""}</h1>
      <button class="avatar" data-a="profile" aria-label="Profil">${esc((st.profile.name || "?")[0].toUpperCase())}</button>
    </div>
    <div class="homegrid">${HOME_CARDS.map((c) => `<button class="homecard tap" data-a="${c.a}" style="${gradient(c.hue)}"><b>${c.title}</b><span>${esc(c.sub)}</span></button>`).join("")}</div>
    ${sports.length ? `<div class="section"><div class="row between"><h2>Essentiels</h2><span class="small muted">Routines par sport</span></div>
      <div class="hscroll">${sports.map((sp) => essentialTile(sp)).join("")}</div></div>` : ""}
    <div class="section"><div class="row between"><h2>Mes protocoles</h2><button class="small accent" data-a="lib" data-tab="perso">Tout voir</button></div>
      <div class="hscroll">
        <div class="tile tap" data-a="favorites" style="background:linear-gradient(160deg,#2a3450,#151821)"><div style="font-size:26px">💙</div><b>Favoris</b><div class="small muted">${st.favorites.length} exercices</div></div>
        ${st.protocols.map((p) => `<div class="tile tap" data-a="perso" data-id="${p.id}" style="${gradient(250)}"><b>${esc(p.name)}</b><div class="small" style="opacity:.75">${p.items.length} exercices · ${fmtMin(E.protocolSeconds(p))}</div></div>`).join("")}
        <div class="tile tap" data-a="newproto" style="background:var(--card);border:1px dashed var(--line)"><div style="font-size:26px">＋</div><b>Créer un protocole</b></div>
      </div>
    </div>
  </div>`;
  on({
    profile: () => go("/profile", { replace: true }), daily: () => go("/daily"),
    activate: () => go("/build/activate"), recover: () => go("/build/recover"), library: () => go("/library"),
    essential: (el) => go(`/essentials/${el.dataset.id}`),
    lib: () => go("/library?tab=perso"),
    favorites: () => go("/protocol/favorites"), perso: (el) => go(`/protocol/p-${el.dataset.id}`), newproto: () => newProtocol(),
  });
}
// Main sports first, then the other ones.
function homeSports() {
  const pr = E.S().profile;
  return [...new Set([...pr.mainSports, ...pr.sports])].map(sportById).filter(Boolean);
}
const essentialTile = (sp) => `<div class="tile tap" data-a="essential" data-id="${sp.id}" style="${gradient((sp.label.length * 37) % 360)}"><span class="badge" style="position:absolute;top:10px;left:10px">Essentiels</span><b>${esc(sp.label)}</b><div class="small" style="opacity:.75">Routine spécifique</div></div>`;
function challengeCard(ch) {
  const tier = tierFor(ch.goalH);
  const label = ch.status === "won" ? "Challenge réussi !" : ch.status === "failed" ? "Vous y étiez presque !" : `${ch.daysLeft} jours restants`;
  return `<div class="section card row tap" data-a="challenge">${ring(ch.pct, { size: 64, stroke: 7, color: tier.color, label: `<b style="font-size:12px">${Math.round(ch.pct * 100)}%</b>` })}
    <div class="grow"><div class="xs muted">Challenge ${ch.goalH} h</div><b>${fmtHours(ch.done * 3600)} / ${ch.goalH} h</b><div class="small muted">${label}</div></div><span class="muted">›</span></div>`;
}

// ---------- Daily flow ----------
// Saved daily duration, snapped to the offered ones (older saves used 5-30 min).
function dailyMinutes() {
  const durations = E.CATEGORIES.entretien.durations;
  const saved = E.S().settings.dailyMinutes ?? durations[0];
  return durations.reduce((b, m) => (Math.abs(m - saved) < Math.abs(b - saved) ? m : b));
}

// 5.x « Quotidien » hub: personalized flow, sport essentials, body zones, classic flows.
function daily() {
  const test = E.latestTest();
  const sports = homeSports();
  root.innerHTML = `<div class="screen full">${topbar("Quotidien")}
    <div class="hero tap" data-a="flow" style="min-height:210px;${gradient(222)}">
      <span class="badge accent">Recommandé</span>
      <h2 style="font-size:24px">Flow personnalisé</h2>
      <div class="small" style="opacity:.85">${test ? `Adapté à votre Focus de mobilité : ${E.mobilityFocus().map((f) => FOCUS[f].label).join(", ")}` : "Adapté à votre profil et à votre temps"}</div>
      <div class="row" style="margin-top:12px"><span class="badge">⏱ ${dailyMinutes()} min</span><span class="badge">${INTENSITIES[dailyIntensity()].label}</span></div>
    </div>
    <div class="card row tap" data-a="zones" style="margin-top:12px"><div class="thumb" style="${gradient(300)}">🎯</div><div class="grow"><b>Par zones du corps</b><div class="small muted">Ciblez des zones spécifiques du corps</div></div><span class="muted">›</span></div>
    ${sports.length ? `<div class="section"><div class="row between"><h2>Essentiels</h2></div><div class="hscroll">${sports.map((sp) => essentialTile(sp)).join("")}</div></div>` : ""}
    <div class="section"><div class="row between"><h2>Flows classiques</h2></div>
      <div class="list">${CLASSIC_FLOWS.map((f) => `<button class="item" data-a="classic" data-id="${f.id}"><div class="thumb" style="${gradient(f.hue)}"></div><div class="grow"><b>${esc(f.title)}</b><div class="small muted">${esc(f.sub)} · ${fmtMin(E.protocolSeconds(E.classicProtocol(f.id)))}</div></div><span class="muted">›</span></button>`).join("")}</div>
    </div>
  </div>`;
  on({
    back, flow: () => go("/flow"), zones: () => go("/build/zones"),
    essential: (el) => go(`/essentials/${el.dataset.id}`), classic: (el) => go(`/protocol/classic-${el.dataset.id}`),
  });
}

// Intensity of the personalized flow (5.x): more passive or more active exercises.
const INTENSITIES = {
  1: { label: "Calme", sub: "Surtout des exercices passifs, pour relâcher les tensions" },
  2: { label: "Standard", sub: "Un mélange équilibré d'exercices actifs et passifs" },
  3: { label: "Dynamique", sub: "Surtout des exercices actifs, plus exigeants" },
};
const dailyIntensity = () => E.S().settings.dailyIntensity ?? 2;

function flowSettings(minutes, equipment, intensity, extra = "") {
  const durations = E.CATEGORIES.entretien.durations;
  return `<div class="card col" style="margin-top:14px">
      <div class="small muted">Votre temps disponible</div><div class="seg">${durations.map((m) => `<button class="${m === minutes ? "on" : ""}" data-a="dmin" data-v="${m}">${m} min</button>`).join("")}</div>
      <div class="small muted">Intensité de votre protocole</div><div class="seg">${Object.entries(INTENSITIES).map(([k, v]) => `<button class="${Number(k) === intensity ? "on" : ""}" data-a="dint" data-v="${k}">${v.label}</button>`).join("")}</div>
      <div class="xs muted" style="text-transform:none;letter-spacing:0">${INTENSITIES[intensity].sub}</div>
      <div class="small muted">Votre équipement</div><div class="chips">${Object.entries(TOOLS).map(([k, v]) => `<button class="chip ${equipment.includes(k) ? "on" : ""}" data-a="dgear" data-id="${k}">${v.icon} ${esc(v.label)}</button>`).join("")}</div>${extra}</div>`;
}
const flowHandlers = (rerender) => ({
  dmin: (el) => { E.update((s) => (s.settings.dailyMinutes = Number(el.dataset.v))); rerender(); },
  dint: (el) => { E.update((s) => (s.settings.dailyIntensity = Number(el.dataset.v))); rerender(); },
  dgear: (el) => { E.update((s) => { const g = [...(s.settings.dailyEquipment ?? s.profile.equipment)]; toggle(g, el.dataset.id); s.settings.dailyEquipment = g; }); rerender(); },
});

function flow() {
  const st = E.S();
  // Same choices as the original daily flow: time (8 / 15 / 22 min), intensity and equipment.
  const minutes = dailyMinutes();
  const intensity = dailyIntensity();
  const equipment = st.settings.dailyEquipment ?? st.profile.equipment;
  const seed = Number(new Date().toISOString().slice(0, 10).replaceAll("-", "")) + minutes * 7 + intensity * 13 + (memory.dailyShuffle ?? 0);
  const p = E.generateProtocol({ kind: "daily", minutes, intensity, equipment, seed, title: "Flow personnalisé" });
  memory.protocols.daily = p;
  protocolView(p, {
    id: "daily",
    header: flowSettings(minutes, equipment, intensity),
    extra: flowHandlers(flow),
    onShuffle: () => { memory.dailyShuffle = (memory.dailyShuffle ?? 0) + 1; flow(); },
  });
}

// Sport-specific routine to do at home (« Essentiels » in 5.x): the zones the sport loads the most.
function essentials(parts) {
  const sp = sportById(parts[1]);
  if (!sp) return go("/daily", { replace: true });
  const st = E.S();
  const minutes = dailyMinutes();
  const intensity = dailyIntensity();
  const equipment = st.settings.dailyEquipment ?? st.profile.equipment;
  const seed = Number(new Date().toISOString().slice(0, 10).replaceAll("-", "")) + sp.id.length * 101 + minutes + (memory.essShuffle ?? 0);
  const p = E.generateProtocol({ kind: "daily", minutes, intensity, equipment, zones: sportZones(sp.id), seed, title: `Essentiels · ${sp.label}` });
  p.kind = "essentials";
  memory.protocols[`ess-${sp.id}`] = p;
  protocolView(p, {
    id: `ess-${sp.id}`,
    header: `<p class="small muted" style="margin:10px 0 0">Routine de mobilité spécifique au ${esc(sp.label.toLowerCase())}, à faire chez vous.</p>${flowSettings(minutes, equipment, intensity)}`,
    extra: flowHandlers(() => essentials(parts)),
    onShuffle: () => { memory.essShuffle = (memory.essShuffle ?? 0) + 1; essentials(parts); },
  });
}

// ---------- Protocol builder ----------
const bd = { kind: null, step: 0, d: null };
function builder(parts, params = {}) {
  const kind = parts[1];
  if (bd.kind !== kind) {
    // Coming from the weekly program, the sport is already known: skip the activity step.
    const sport = sportById(params.sport) ? params.sport : null;
    bd.kind = kind; bd.step = sport ? 1 : 0; bd.d = { sport, movements: [], zones: [], minutes: 10, equipment: [...E.S().profile.equipment] };
  }
  const d = bd.d;
  const steps = kind === "zones" ? ["zones", "duration", "equipment", "resume"] : ["activity", d.sport === "_zones" ? "zones" : "movements", "duration", "equipment", "resume"];
  const s = steps[bd.step];
  const title = { activate: "Activation", recover: "Récupération", zones: "Par zones du corps" }[kind];
  const st = E.S();
  let body = "", ok = true;
  if (s === "activity") {
    const sports = st.profile.sports.map(sportById).filter(Boolean);
    body = `<h1 class="steptitle">${kind === "activate" ? "Quelle activité allez-vous pratiquer ?" : "Quelle activité avez-vous pratiquée ?"}</h1>
      <div class="list" style="margin-top:14px">${sports.map((sp) => `<button class="opt ${d.sport === sp.id ? "on" : ""}" data-a="sport" data-id="${sp.id}"><span class="check">${d.sport === sp.id ? "✓" : ""}</span>${esc(sp.label)}${st.profile.mainSports.includes(sp.id) ? '<span class="badge accent" style="margin-left:auto">Principal</span>' : ""}</button>`).join("")}
      <button class="opt ${d.sport === "_zones" ? "on" : ""}" data-a="sport" data-id="_zones"><span class="check">${d.sport === "_zones" ? "✓" : ""}</span>Aucun sport : choisir des zones du corps</button></div>`;
    ok = !!d.sport;
  } else if (s === "movements") {
    body = `<h1 class="steptitle">${kind === "activate" ? "Les mouvements de votre entraînement" : "Les mouvements effectués"}</h1><p class="muted">Votre protocole ${kind === "activate" ? "préparera" : "ciblera"} les zones sollicitées par ces mouvements. Facultatif.</p>
      <input class="field" data-msearch placeholder="Rechercher un mouvement" style="margin:10px 0 4px">
      ${d.movements.length ? `<div class="small muted" style="margin:8px 0">Choisis : ${esc(d.movements.map((id) => movementById(id).label).join(", "))}</div>` : ""}
      ${Object.entries(MOVEMENT_FAMILIES).map(([f, label]) => `<div data-mfam><h3 style="margin:16px 0 8px">${label}</h3><div class="chips">${MOVEMENTS.filter((m) => m.family === f).map((m) => `<button class="chip ${d.movements.includes(m.id) ? "on" : ""}" data-a="mov" data-id="${m.id}" data-label="${esc(fold(m.label))}">${esc(m.label)}</button>`).join("")}</div></div>`).join("")}`;
  } else if (s === "zones") {
    body = `<h1 class="steptitle">Vos zones ciblées</h1><p class="muted">Touchez les zones à travailler.</p>
      <div class="chips" style="margin:12px 0">${ZONE_SHORTCUTS.map((z) => `<button class="chip" data-a="short" data-id="${z.id}">${z.label}</button>`).join("")}<button class="chip" data-a="clearz">Effacer</button></div>
      ${bodyMap(d.zones)}
      <div class="small muted center" style="margin-top:10px">${d.zones.length ? esc(zoneList(d.zones)) : "Sélectionnez au moins une zone"}</div>`;
    ok = d.zones.length > 0;
  } else if (s === "duration") {
    const rec = kind === "activate" ? 10 : 15;
    body = `<h1 class="steptitle">Votre temps disponible</h1>
      <div class="list" style="margin-top:14px">${DURATIONS.map((m) => `<button class="opt ${d.minutes === m ? "on" : ""}" data-a="min" data-v="${m}"><span class="check">${d.minutes === m ? "✓" : ""}</span>${m} minutes${m === rec ? '<span class="badge accent" style="margin-left:auto">Recommandé</span>' : ""}</button>`).join("")}</div>`;
  } else if (s === "equipment") {
    body = `${equipmentBody(d.equipment).replace("Quel équipement avez-vous ?", "Votre équipement")}`;
  } else {
    const zones = d.sport === "_zones" || kind === "zones" ? d.zones : null;
    body = `<h1 class="steptitle">Récapitulatif</h1><div class="list" style="margin-top:14px">
      ${d.sport && d.sport !== "_zones" ? `<div class="card row between"><span class="muted">Activité</span><b>${esc(sportById(d.sport).label)}</b></div>` : ""}
      ${d.movements.length ? `<div class="card row between"><span class="muted">Mouvements</span><b style="text-align:right">${esc(d.movements.map((id) => movementById(id).label).join(", "))}</b></div>` : ""}
      ${zones ? `<div class="card row between"><span class="muted">Zones</span><b style="text-align:right">${esc(zoneList(zones))}</b></div>` : ""}
      <div class="card row between"><span class="muted">Durée</span><b>${d.minutes} min</b></div>
      <div class="card row between"><span class="muted">Équipement</span><b style="text-align:right">${d.equipment.length ? esc(d.equipment.map(equipLabel).join(", ")) : "Aucun"}</b></div>
      ${E.latestTest() ? `<div class="card row between"><span class="muted">Focus de mobilité</span><b>${E.mobilityFocus().map((f) => FOCUS[f].label).join(", ")}</b></div>` : ""}
    </div>`;
  }
  root.innerHTML = `<div class="screen full">${topbar(title)}<div class="progress"><i style="width:${((bd.step + 1) / steps.length) * 100}%"></i></div>${body}<div style="height:90px"></div>
    <div class="sticky-cta"><button class="btn" data-a="next" ${ok ? "" : "disabled"}>${s === "resume" ? "Générer mon protocole" : "Continuer"}</button></div></div>`;
  const rerender = () => builder(parts, params);
  on({
    back: () => (bd.step ? (bd.step--, rerender()) : (bd.kind = null, back())),
    sport: (el) => { d.sport = el.dataset.id; rerender(); },
    mov: (el) => { toggle(d.movements, el.dataset.id); rerender(); },
    short: (el) => { d.zones = [...new Set([...d.zones, ...ZONE_SHORTCUTS.find((z) => z.id === el.dataset.id).zones])]; rerender(); },
    clearz: () => { d.zones = []; rerender(); },
    min: (el) => { d.minutes = Number(el.dataset.v); rerender(); },
    equip: (el) => { toggle(d.equipment, el.dataset.id); rerender(); },
    next: async () => {
      if (s === "equipment" && kind === "recover" && !d.equipment.some((x) => x === "rouleau" || x === "balle")) {
        const goOn = await confirmDialog({ title: "Équipement recommandé", text: "Les protocoles de récupération reposent surtout sur l'auto-massage. Sans rouleau ni balle, votre protocole contiendra uniquement des étirements.", ok: "Continuer quand même", cancel: "Modifier" });
        if (!goOn) return;
      }
      if (s !== "resume") { bd.step++; return rerender(); }
      // Movements drive the engine; without any, fall back to the zones of the sport.
      const byZones = d.sport === "_zones" || kind === "zones";
      const zones = byZones ? d.zones : d.movements.length ? [] : sportZones(d.sport);
      const p = E.generateProtocol({ kind: kind === "zones" ? "zones" : kind, minutes: d.minutes, movements: byZones ? [] : d.movements, zones, equipment: d.equipment, title: `${title}${d.sport && d.sport !== "_zones" ? ` · ${sportById(d.sport).label}` : ""}` });
      memory.protocols.tmp = p;
      bd.kind = null;
      go("/protocol/tmp", { replace: true });
    },
  });
  root.querySelectorAll(".bodymap .z").forEach((z) => z.addEventListener("click", () => { toggle(d.zones, z.dataset.zone); rerender(); }));
  root.oninput = (e) => {
    if (!e.target.matches("[data-msearch]")) return;
    const q = fold(e.target.value);
    root.querySelectorAll("[data-mfam]").forEach((fam) => {
      let any = false;
      fam.querySelectorAll(".chip").forEach((c) => { c.hidden = !c.dataset.label.includes(q); any ||= !c.hidden; });
      fam.hidden = !any;
    });
  };
}
const fold = (s) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
function sportZones(id) {
  const sp = sportById(id);
  if (!sp) return [];
  const top = Object.entries(sp.demand).filter(([, v]) => v >= 3).map(([f]) => f);
  return Object.entries(ZONES).filter(([, z]) => top.includes(z.focus)).map(([k]) => k);
}

// ---------- Protocol detail ----------
function resolveProtocol(id) {
  const st = E.S();
  if (id === "tmp" || id === "daily" || id.startsWith("ess-")) return memory.protocols[id];
  if (id === "favorites") return { id: "favorites", kind: "favorites", title: "Vos favoris", items: st.favorites.filter(exById).map((exId) => ({ exId, sec: exById(exId).sec })) };
  if (id.startsWith("classic-")) return E.classicProtocol(id.slice(8));
  if (id.startsWith("p-")) {
    const p = st.protocols.find((x) => x.id === id.slice(2));
    return p && { ...p, title: p.name, kind: "personal" };
  }
  return null;
}
function protocolView(p, { id, header = "", extra = {}, onShuffle } = {}) {
  const st = E.S();
  const equip = E.protocolEquipment(p);
  const personal = id.startsWith("p-");
  const hue = p.hue ?? (p.kind === "recover" ? 170 : p.kind === "activate" ? 28 : 222);
  root.innerHTML = `<div class="screen">
    ${topbar("", `<div class="row" style="gap:6px">${personal ? '<button class="iconbtn" data-a="share" aria-label="Partager">⤴</button>' : ""}${personal || id === "favorites" || id === "tmp" ? '<button class="iconbtn" data-a="more" aria-label="Options">⋯</button>' : '<span style="width:40px"></span>'}</div>`)}
    <div class="hero" style="min-height:150px;${gradient(hue)}"><span class="badge">${esc({ daily: "Quotidien", activate: "Activation", recover: "Récupération", zones: "Zones du corps", classic: "Flow classique", essentials: "Essentiels", personal: "Protocole perso", favorites: "Favoris" }[p.kind] ?? "")}</span>
      <h1 style="font-size:26px">${esc(p.title)}</h1>
      <div class="meta" style="color:#dfe6ff">${p.items.length} exercices · ${fmtMin(E.protocolSeconds(p))}${p.author ? ` · par ${esc(p.author)}` : ""}</div></div>
    ${header}
    ${equip.length ? `<div class="section" style="margin-top:16px"><div class="small muted" style="margin-bottom:8px">Équipement nécessaire</div><div class="chips">${equip.map((k) => `<span class="chip">${TOOLS[k].icon} ${esc(TOOLS[k].label)}</span>`).join("")}</div></div>` : `<div class="small muted" style="margin-top:14px">Aucun équipement nécessaire pour ce protocole</div>`}
    <div class="btns" style="margin-top:16px"><button class="btn" data-a="start" ${p.items.length ? "" : "disabled"}>▶ Démarrer</button><button class="btn sec" data-a="shuffle" ${p.items.length > 1 ? "" : "disabled"}>⤨ Mélanger</button></div>
    <div class="list" style="margin-top:16px">${p.items.length ? p.items.map((it, i) => exerciseRow(it, { fav: st.favorites.includes(it.exId), action: `data-a="ex" data-i="${i}"`, extra: `<button class="iconbtn ghost" data-a="exmenu" data-i="${i}" aria-label="Options">⋮</button>` })).join("") : `<div class="card center muted">${id === "favorites" ? "Ajoutez des exercices à vos favoris pour les retrouver en un clic." : "Aucun exercice pour l'instant."}</div>`}</div>
    ${personal ? '<button class="btn sec" style="margin-top:12px" data-a="addex">＋ Ajouter des exercices</button>' : ""}
    ${id === "tmp" || id === "daily" ? '<button class="btn ghost" style="margin-top:12px" data-a="saveas">Enregistrer comme protocole perso</button>' : ""}
  </div>`;
  const persoId = personal ? id.slice(2) : null;
  on({
    back,
    ...extra,
    start: () => openPlayer(p, () => render()),
    shuffle: () => {
      haptic(10);
      if (onShuffle) return onShuffle();
      const items = E.shuffle(p.items);
      if (personal) E.update((s) => (s.protocols.find((x) => x.id === persoId).items = items));
      else memory.protocols[id] = { ...p, items };
      protocolView(personal ? resolveProtocol(id) : memory.protocols[id], { id, header, extra, onShuffle });
    },
    ex: (el, e) => { if (!e.target.closest("[data-a=exmenu]")) exerciseSheet(p.items[el.dataset.i].exId); },
    exmenu: (el) => exerciseMenu(p, Number(el.dataset.i), personal ? persoId : null, () => protocolView(resolveWithMemory(id) ?? p, { id, header, extra, onShuffle })),
    addex: () => go(`/pick/${persoId}`),
    share: () => sharePersonal(persoId),
    saveas: () => saveAsPersonal(p),
    more: () => protocolMenu(id, p),
  });
}
// Generated and shuffled protocols live in memory for the session.
const resolveWithMemory = (id) => (id.startsWith("p-") ? resolveProtocol(id) : memory.protocols[id] ?? resolveProtocol(id));

function exerciseSheet(exId) {
  const ex = exById(exId);
  const fav = () => E.S().favorites.includes(exId);
  sheet(`<div class="center" style="margin-bottom:12px">${thumb(ex, { size: 96 }).replace('class="thumb"', 'class="thumb" style="margin:0 auto"')}</div>
    <h2 class="center">${esc(ex.name)}</h2><div class="center small muted" style="margin:4px 0 12px">${CATEGORIES[ex.cat].label} · ${esc(zoneList(ex.zones))} · ${ex.side ? `${ex.sec} s par côté` : fmtMin(ex.sec)}</div>
    <div class="chips" style="justify-content:center;margin-bottom:10px">${ex.tools.map((k) => `<span class="chip">${TOOLS[k].icon} ${esc(TOOLS[k].label)}</span>`).join("")}${ex.pre ? '<span class="chip">Avant séance</span>' : ""}${ex.post ? '<span class="chip">Après séance</span>' : ""}</div>
    <div class="card"><div class="xs muted" style="margin-bottom:6px">Consignes</div><ol style="padding-left:18px;margin:0;line-height:1.7">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></div>
    <div class="col" style="margin-top:14px"><button class="btn sec" data-s="fav">${fav() ? "Retirer des favoris" : "Ajouter aux favoris"}</button><button class="btn sec" data-s="add">Ajouter à un protocole</button><button class="btn" data-s="play">▶ Faire cet exercice</button></div>`, {
    onMount: (s, close) => s.addEventListener("click", (e) => {
      const a = e.target.closest("[data-s]")?.dataset.s;
      if (a === "fav") { toggleFav(exId); close(); render(); }
      if (a === "add") { close(); addToProtocolSheet([exId]); }
      if (a === "play") { close(); openPlayer({ id: "single", kind: "single", title: ex.name, items: [{ exId, sec: ex.sec }] }, () => render()); }
    }),
  });
}
function toggleFav(exId) {
  let added;
  E.update((s) => { const i = s.favorites.indexOf(exId); added = i < 0; if (added) s.favorites.push(exId); else s.favorites.splice(i, 1); });
  toast(added ? "Ajouté à vos favoris" : "Retiré des favoris");
}
function exerciseMenu(p, i, persoId, rerender) {
  const exId = p.items[i].exId;
  const fav = E.S().favorites.includes(exId);
  sheet(`<h3 style="margin-bottom:12px">${esc(exById(exId).name)}</h3><div class="col">
    <button class="btn sec" data-m="fav">${fav ? "Retirer des favoris" : "Ajouter aux favoris"}</button>
    <button class="btn sec" data-m="add">Ajouter à un protocole</button>
    ${persoId ? `<div class="row" style="gap:10px"><button class="btn sec" data-m="up" ${i ? "" : "disabled"}>↑ Monter</button><button class="btn sec" data-m="down" ${i < p.items.length - 1 ? "" : "disabled"}>↓ Descendre</button></div>
      <div class="card row between"><span>Durée</span><div class="row"><button class="iconbtn" data-m="minus">−</button><b data-sec>${p.items[i].sec} s</b><button class="iconbtn" data-m="plus">＋</button></div></div>
      <button class="btn danger" data-m="del">Retirer du protocole</button>` : ""}</div>`, {
    onMount: (s, close) => s.addEventListener("click", (e) => {
      const a = e.target.closest("[data-m]")?.dataset.m;
      if (!a) return;
      if (a === "fav") { toggleFav(exId); close(); rerender(); }
      if (a === "add") { close(); addToProtocolSheet([exId]); }
      const mut = (fn) => E.update((st) => fn(st.protocols.find((x) => x.id === persoId).items));
      if (a === "up" || a === "down") { mut((items) => { const j = a === "up" ? i - 1 : i + 1; [items[i], items[j]] = [items[j], items[i]]; }); close(); rerender(); }
      if (a === "del") { mut((items) => items.splice(i, 1)); close(); rerender(); }
      if (a === "minus" || a === "plus") {
        mut((items) => (items[i].sec = Math.max(15, Math.min(300, items[i].sec + (a === "plus" ? 15 : -15)))));
        const sec = E.S().protocols.find((x) => x.id === persoId).items[i].sec;
        s.querySelector("[data-sec]").textContent = `${sec} s`;
        p.items[i].sec = sec;
        s.closest(".backdrop").addEventListener("click", (ev) => ev.target === ev.currentTarget && rerender(), { once: true });
      }
    }),
  });
}
function protocolMenu(id, p) {
  const personal = id.startsWith("p-");
  sheet(`<div class="col">
    ${personal ? '<button class="btn sec" data-m="rename">Renommer</button><button class="btn sec" data-m="dup">Dupliquer</button><button class="btn danger" data-m="del">Supprimer ce protocole</button>' : ""}
    ${id === "favorites" ? '<button class="btn danger" data-m="clearfav">Vider les favoris</button>' : ""}
    ${id === "tmp" ? '<button class="btn sec" data-m="saveas">Enregistrer comme protocole perso</button>' : ""}
  </div>`, {
    onMount: (s, close) => s.addEventListener("click", async (e) => {
      const a = e.target.closest("[data-m]")?.dataset.m;
      if (!a) return;
      close();
      const pid = id.slice(2);
      if (a === "rename") askName("Renommer", p.title, (name) => { E.update((st) => (st.protocols.find((x) => x.id === pid).name = name)); render(); });
      if (a === "dup") { const nid = E.uid(); E.update((st) => st.protocols.push({ id: nid, name: `${p.title} (copie)`, items: p.items.map((x) => ({ ...x })) })); go(`/protocol/p-${nid}`); }
      if (a === "del" && await confirmDialog({ title: "Supprimer ce protocole ?", text: "Cette action est irréversible.", ok: "Supprimer", danger: true })) { E.update((st) => (st.protocols = st.protocols.filter((x) => x.id !== pid))); back(); }
      if (a === "clearfav" && await confirmDialog({ title: "Vider vos favoris ?", ok: "Vider", danger: true })) { E.update((st) => (st.favorites = [])); toast("Favoris vidés"); render(); }
      if (a === "saveas") saveAsPersonal(p);
    }),
  });
}
function askName(title, value, cb) {
  sheet(`<h2>${esc(title)}</h2><input class="field" data-n maxlength="40" value="${esc(value)}" placeholder="Nom du protocole" style="margin:14px 0"><button class="btn" data-ok>Valider</button>`, {
    onMount: (s, close) => {
      const inp = s.querySelector("[data-n]");
      setTimeout(() => inp.focus(), 50);
      const okFn = () => { const v = inp.value.trim(); if (!v) return toast("Nom requis"); close(); cb(v); };
      s.querySelector("[data-ok]").onclick = okFn;
      inp.onkeydown = (e) => e.key === "Enter" && okFn();
    },
  });
}
function newProtocol(items = []) {
  askName("Nouveau protocole", "", (name) => {
    const id = E.uid();
    E.update((s) => s.protocols.push({ id, name, items }));
    go(items.length ? `/protocol/p-${id}` : `/pick/${id}`);
  });
}
function saveAsPersonal(p) {
  askName("Enregistrer le protocole", p.title, (name) => {
    const id = E.uid();
    E.update((s) => s.protocols.push({ id, name, items: p.items.map((x) => ({ ...x })) }));
    toast("Protocole enregistré");
    go(`/protocol/p-${id}`);
  });
}
function addToProtocolSheet(exIds) {
  const st = E.S();
  sheet(`<h2 style="margin-bottom:12px">Ajouter à un protocole</h2><div class="list">
    ${st.protocols.map((p) => `<button class="item" data-p="${p.id}"><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.items.length} exercices</div></div><span class="accent">＋</span></button>`).join("")}
    <button class="item" data-p="_new"><div class="grow accent"><b>＋ Créer un nouveau protocole</b></div></button></div>`, {
    onMount: (s, close) => s.addEventListener("click", (e) => {
      const b = e.target.closest("[data-p]");
      if (!b) return;
      close();
      const items = exIds.map((exId) => ({ exId, sec: exById(exId).sec }));
      if (b.dataset.p === "_new") return newProtocol(items);
      E.update((st2) => st2.protocols.find((x) => x.id === b.dataset.p).items.push(...items));
      toast("Ajouté au protocole");
    }),
  });
}
async function sharePersonal(pid) {
  const p = E.S().protocols.find((x) => x.id === pid);
  const url = `${location.origin}${location.pathname}#/import?d=${encodeURIComponent(E.encodeProtocol(p))}`;
  if (navigator.share) {
    try { await navigator.share({ title: p.name, text: `Mon protocole de mobilité « ${p.name} »`, url }); } catch { /* cancelled */ }
  } else {
    try { await navigator.clipboard.writeText(url); toast("Lien copié"); } catch { prompt("Lien de partage", url); }
  }
}
function importScreen(parts, params) {
  const p = E.decodeProtocol(params.d ?? "");
  if (!p) { toast("Lien de partage invalide"); return go("/home", { replace: true }); }
  const tmp = { id: "import", kind: "personal", title: p.name, author: p.author, items: p.items };
  memory.protocols.import = tmp;
  protocolView(tmp, {
    id: "import",
    header: `<div class="card small" style="margin-top:14px">Protocole partagé${p.author ? ` par <b>${esc(p.author)}</b>` : ""}. Le partage crée une copie : vos modifications n'affecteront pas l'original.</div>
      <button class="btn" style="margin-top:12px" data-a="importit">Ajouter à mes protocoles</button>`,
    extra: {
      importit: () => {
        if (!E.S().profile.onboarded) E.update((s) => (s.profile.onboarded = true));
        const id = E.uid();
        E.update((s) => s.protocols.push({ id, name: p.name, items: p.items }));
        toast("Protocole dupliqué");
        go(`/protocol/p-${id}`, { replace: true });
      },
    },
  });
}

// ---------- Library ----------
const lib = { q: "", cat: null, zone: null, noEquip: false };
function library(parts, params) {
  const st = E.S();
  const tab = params.tab ?? "ex";
  let body = "";
  if (tab === "ex") {
    const q = lib.q.toLowerCase();
    const list = EXERCISES.filter((e) => (!q || e.name.toLowerCase().includes(q)) && (!lib.cat || e.cat === lib.cat) && (!lib.zone || e.zones.includes(lib.zone)) && (!lib.noEquip || !e.tools.length));
    body = `<input class="field" data-q placeholder="Rechercher un exercice" value="${esc(lib.q)}" style="margin-top:12px">
      <div class="hscroll" style="margin-top:10px">
        <button class="chip ${!lib.cat ? "on" : ""}" data-a="cat" data-v="">Tous</button>
        ${Object.entries(CATEGORIES).map(([k, c]) => `<button class="chip ${lib.cat === k ? "on" : ""}" data-a="cat" data-v="${k}">${c.label}</button>`).join("")}
        <button class="chip ${lib.zone ? "on" : ""}" data-a="zone">${lib.zone ? ZONES[lib.zone].label : "Zone"} ▾</button>
        <button class="chip ${lib.noEquip ? "on" : ""}" data-a="noequip">Sans matériel</button>
      </div>
      <div class="small muted" style="margin:12px 0 8px">${list.length} exercices</div>
      <div class="list">${list.map((e) => exerciseRow({ exId: e.id }, { fav: st.favorites.includes(e.id), action: `data-a="ex" data-id="${e.id}"` })).join("")}</div>`;
  } else if (tab === "perso") {
    body = `<div class="list" style="margin-top:14px">
      <div class="item" data-a="favorites"><div class="thumb" style="background:#24304f">💙</div><div class="grow"><b>Vos favoris</b><div class="small muted">${st.favorites.length} exercices</div></div><span class="muted">›</span></div>
      ${st.protocols.map((p) => `<div class="item" data-a="perso" data-id="${p.id}"><div class="thumb" style="${gradient(250)}"><b>${esc(p.name[0]?.toUpperCase() ?? "P")}</b></div><div class="grow"><b>${esc(p.name)}</b><div class="small muted">${p.items.length} exercices · ${fmtMin(E.protocolSeconds(p))}</div></div><span class="muted">›</span></div>`).join("")}
      </div><button class="btn sec" style="margin-top:14px" data-a="newproto">＋ Créer un nouveau protocole</button>
      <p class="small muted center">Créez, modifiez et partagez vos propres protocoles.</p>`;
  }
  root.innerHTML = `<div class="screen full">${topbar("Bibliothèque")}
    <div class="seg"><button class="${tab === "ex" ? "on" : ""}" data-a="tab" data-v="ex">Exercices</button><button class="${tab === "perso" ? "on" : ""}" data-a="tab" data-v="perso">Mes protocoles</button></div>
    ${body}</div>`;
  on({
    back,
    tab: (el) => go(`/library?tab=${el.dataset.v}`, { replace: true }),
    cat: (el) => { lib.cat = el.dataset.v || null; render(); },
    noequip: () => { lib.noEquip = !lib.noEquip; render(); },
    zone: () => sheet(`<h2 style="margin-bottom:12px">Filtrer par zone</h2><div class="chips"><button class="chip ${!lib.zone ? "on" : ""}" data-z="">Toutes</button>${Object.entries(ZONES).map(([k, z]) => `<button class="chip ${lib.zone === k ? "on" : ""}" data-z="${k}">${z.label}</button>`).join("")}</div>`, {
      onMount: (s, close) => s.addEventListener("click", (e) => { const b = e.target.closest("[data-z]"); if (b) { lib.zone = b.dataset.z || null; close(); render(); } }),
    }),
    ex: (el) => exerciseSheet(el.dataset.id),
    favorites: () => go("/protocol/favorites"),
    perso: (el) => go(`/protocol/p-${el.dataset.id}`),
    newproto: () => newProtocol(),
  });
  root.oninput = (e) => {
    if (!e.target.matches("[data-q]")) return;
    lib.q = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const inp = $("[data-q]");
    inp.focus(); inp.setSelectionRange(pos, pos);
  };
}

// Multi-select exercise picker for a personal protocol.
function picker(parts) {
  const pid = parts[1];
  const p = E.S().protocols.find((x) => x.id === pid);
  if (!p) return go("/library?tab=perso", { replace: true });
  memory.pick ??= { pid, sel: [] };
  if (memory.pick.pid !== pid) memory.pick = { pid, sel: [] };
  const sel = memory.pick.sel;
  const groups = Object.entries(ZONES).map(([k, z]) => [k, z.label, EXERCISES.filter((e) => e.zones[0] === k)]).filter(([, , l]) => l.length);
  root.innerHTML = `<div class="screen full">${topbar(`Ajouter à « ${p.name} »`)}
    ${groups.map(([, label, list]) => `<h3 style="margin:18px 0 8px">${label}</h3><div class="list">${list.map((e) => `<div class="item" data-a="t" data-id="${e.id}" style="${sel.includes(e.id) ? "outline:2px solid var(--accent)" : ""}">${thumb(e)}<div class="grow"><b>${esc(e.name)}</b><div class="small muted">${CATEGORIES[e.cat].label} · ${e.side ? `${e.sec} s / côté` : fmtMin(e.sec)}</div></div><span class="check" style="width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:${sel.includes(e.id) ? "var(--accent)" : "var(--card2)"}">${sel.includes(e.id) ? "✓" : ""}</span></div>`).join("")}</div>`).join("")}
    <div style="height:90px"></div><div class="sticky-cta"><button class="btn" data-a="save" ${sel.length ? "" : "disabled"}>Ajouter ${sel.length || ""} exercice${sel.length > 1 ? "s" : ""}</button></div></div>`;
  const y = memory.pickScroll ?? 0;
  on({
    back: () => { memory.pick = null; back(); },
    t: (el) => { toggle(sel, el.dataset.id); memory.pickScroll = scrollY; picker(parts); scrollTo(0, memory.pickScroll); },
    save: () => {
      E.update((s) => s.protocols.find((x) => x.id === pid).items.push(...sel.map((exId) => ({ exId, sec: exById(exId).sec }))));
      memory.pick = null;
      toast("Exercices ajoutés");
      go(`/protocol/p-${pid}`, { replace: true });
    },
  });
  scrollTo(0, y);
}

// ---------- Dashboard ----------
// 5.x « Tableau de bord »: mobility score, mobility time, mobility focus per main
// sport and mobility level per sport, each card opening its detail screen.
const LEVELS5 = [[40, "Risqué", "#ef6a6a"], [55, "Limitant", "#f08a4c"], [70, "Passable", "#f0c44c"], [85, "Bien", "#7fd07a"], [101, "Optimal", "#49c98b"]];
function sportLevel(sp, test) {
  const keys = Object.keys(FOCUS).filter((f) => test.scores[f]);
  const w = keys.reduce((a, f) => a + (sp.demand[f] ?? 1), 0);
  const score = Math.round(keys.reduce((a, f) => a + (sp.demand[f] ?? 1) * test.scores[f].score, 0) / (w || 1));
  const i = LEVELS5.findIndex(([max]) => score < max);
  return { score, i, label: LEVELS5[i][1], color: LEVELS5[i][2] };
}
function sportFocus(sp, test) {
  const shares = E.sessionShares(test, Object.keys(FOCUS), [sp.demand]);
  return Object.entries(shares).sort((a, b) => b[1] - a[1])[0][0];
}
function dashboard() {
  const st = E.S();
  const test = E.latestTest();
  const total = E.totalSeconds();
  const first = st.sessions[0]?.date;
  const main = (st.profile.mainSports.length ? st.profile.mainSports : st.profile.sports.slice(0, 2)).map(sportById).filter(Boolean);
  const sports = homeSports();
  const ws = +E.startOfWeek();
  const week = ["L", "M", "M", "J", "V", "S", "D"].map((l, i) => [l, E.secondsBetween(ws + i * 864e5, ws + (i + 1) * 864e5)]);
  const wmax = Math.max(60, ...week.map((w) => w[1]));
  const ch = E.challengeProgress();
  root.innerHTML = `<div class="screen">
    <h1 style="margin:6px 0 14px">Tableau de bord</h1>
    <div class="row" style="gap:12px;margin-bottom:16px"><div class="avatar">${esc((st.profile.name || "?")[0].toUpperCase())}</div>
      <div class="grow"><b>${esc(st.profile.name || "Utilisateur")}</b><div class="small muted">Membre depuis le ${fmtDate(st.profile.createdAt)}</div></div></div>
    <div class="dashgrid">
      <button class="card tap dcard" data-a="score"><div class="xs muted">Score de mobilité</div>
        ${test ? `<div class="row" style="margin-top:8px">${ring(test.global / 100, { size: 64, stroke: 7, color: scoreColor(test.global), label: `<b>${test.global}</b>` })}<div class="small muted">${E.levelLabel(test.global)}<br>${fmtDate(test.date)}</div></div>`
          : `<div class="small muted" style="margin-top:8px">Testez votre mobilité pour révéler votre score</div><span class="badge accent" style="margin-top:10px">Faire le test</span>`}
      </button>
      <button class="card tap dcard" data-a="time"><div class="xs muted">Temps de mobilité</div>
        <b style="font-size:22px;display:block;margin-top:8px">${fmtHours(total)}</b>
        <div class="small muted">${first ? `depuis le ${fmtDate(first)}` : "Réalisez des protocoles pour l'augmenter"}</div>
        <div class="minibars">${week.map(([l, v]) => `<i style="height:${Math.max(6, (v / wmax) * 100)}%;opacity:${v ? 1 : 0.25}"></i>`).join("")}</div>
      </button>
    </div>
    <div class="section"><div class="row between"><h2>Focus de mobilité</h2><button class="small accent" data-a="score">Détails</button></div>
      ${test ? `<div class="list">${(main.length ? main : [null]).map((sp, k) => { const f = sp ? sportFocus(sp, test) : E.mobilityFocus()[0]; return `<div class="item"><div class="thumb" style="${gradient(200 + k * 60)}"><b>${k + 1}</b></div><div class="grow"><b>${FOCUS[f].label}</b><div class="small muted">${sp ? `Sport principal ${k + 1} · ${esc(sp.label)}` : "Pour l'ensemble de vos protocoles"}</div></div></div>`; }).join("")}</div>`
        : `<div class="card small muted">Faites le test de mobilité pour révéler votre Focus de mobilité pour chaque sport que vous pratiquez.</div>`}
    </div>
    <div class="section"><div class="row between"><h2>Niveaux de mobilité</h2></div>
      ${!sports.length ? `<div class="card small muted">Ajoutez vos sports et testez votre mobilité pour découvrir vos niveaux de mobilité par sport.</div>`
        : !test ? `<div class="card small muted">Basés sur votre score de mobilité : faites le test pour les révéler.</div>`
        : `<div class="list">${sports.map((sp) => { const l = sportLevel(sp, test); return `<div class="card"><div class="row between"><b>${esc(sp.label)}</b><span class="small" style="color:${l.color}">${l.label}</span></div><div class="levelbar">${LEVELS5.map(([, , c], i) => `<i style="background:${i <= l.i ? l.color : "var(--card2)"}"></i>`).join("")}</div></div>`; }).join("")}
          <div class="row between xs muted" style="text-transform:none;letter-spacing:0">${LEVELS5.map(([, lab]) => `<span>${lab}</span>`).join("")}</div></div>`}
    </div>
    <div class="section list">
      ${ch ? challengeCard(ch).replace("section ", "") : `<button class="item" data-a="challenge"><span style="width:28px;text-align:center">🏆</span><div class="grow"><b>Challenge</b><div class="small muted">Atteignez un objectif d'heures en 30 jours</div></div><span class="muted">›</span></button>`}
      <button class="item" data-a="time"><span style="width:28px;text-align:center">🏅</span><div class="grow"><b>Récompenses</b><div class="small muted">${MEDALS.filter((m) => E.totalHours() >= m).length} / ${MEDALS.length} paliers atteints</div></div><span class="muted">›</span></button>
    </div>
  </div>`;
  on({ score: () => go(test ? "/score" : "/test"), time: () => go("/progress"), challenge: () => go("/challenge") });
}

// ---------- Weekly program ----------
const pg = { edit: null };
function program() {
  const st = E.S();
  const prog = st.program;
  if (!prog || pg.edit) return programConfig();
  const ws = P.weekStart();
  const weekIndex = Math.max(0, Math.round((+ws - +P.weekStart(new Date(prog.createdAt))) / (7 * 864e5)));
  const { deload, days } = P.generateWeek(prog.config, { weekIndex });
  const today = (new Date().getDay() + 6) % 7;
  const doneOn = (i) => E.secondsBetween(+ws + i * 864e5, +ws + (i + 1) * 864e5) > 0;
  const total = days.reduce((a, d) => a + d.items.reduce((b, it) => b + it.minutes, 0), 0);
  root.innerHTML = `<div class="screen">
    <div class="row between" style="margin:6px 0 4px"><h1>Programme</h1><button class="small accent" data-a="reconf">Reconfigurer</button></div>
    <div class="small muted">Semaine du ${ws.toLocaleDateString("fr-FR", { day: "numeric", month: "long" })} · ${P.LEVELS[prog.config.level].label} · ${fmtMin(total * 60)}</div>
    ${deload ? `<div class="card small" style="margin-top:12px;background:#1d2a24">Semaine de <b>décharge</b> : des flows plus courts pour laisser le corps assimiler.</div>` : ""}
    <div class="weekstrip">${days.map((d) => `<a href="#day-${d.index}" class="${d.index === today ? "on" : ""} ${doneOn(d.index) ? "done" : ""}"><span>${d.day}</span><i>${doneOn(d.index) ? "✓" : d.rest ? "–" : d.items.length}</i></a>`).join("")}</div>
    <div class="list" style="margin-top:6px">${days.map((d) => `<div class="card dayc ${d.index === today ? "today" : ""}" id="day-${d.index}">
      <div class="row between"><b>${d.day}${d.index === today ? " · aujourd'hui" : ""}</b>${doneOn(d.index) ? '<span class="small" style="color:var(--ok)">Fait ✓</span>' : ""}</div>
      ${d.rest ? '<div class="small muted" style="margin-top:6px">Repos</div>' : d.items.map((it, k) => `<button class="pitem" data-a="open" data-d="${d.index}" data-k="${k}"><div class="grow"><b>${esc(P.itemTitle(it))}</b><div class="small muted">${it.minutes} min${it.mandatory ? " · Obligatoire" : ""}</div></div><span class="muted">›</span></button>`).join("")}
    </div>`).join("")}</div>
  </div>`;
  on({
    reconf: () => { pg.edit = structuredClone(prog.config); program(); },
    open: (el) => { const it = days[Number(el.dataset.d)].items[Number(el.dataset.k)]; go(P.TYPES[it.type].route(it)); },
  });
}
function programConfig() {
  const st = E.S();
  if (!homeSports().length) {
    root.innerHTML = `<div class="screen"><h1 style="margin:6px 0 14px">Programme</h1><div class="card col"><b>Configurer mon programme</b><div class="small muted">Ajoutez vos sports pour générer votre programme de mobilité.</div><button class="btn" data-a="sports">Ajouter mes sports</button></div></div>`;
    return on({ sports: () => go("/edit/sports") });
  }
  pg.edit ??= P.defaultConfig(st.profile);
  const c = pg.edit;
  const errs = P.configErrors(c);
  const y = scrollY;
  const dayChips = (sel, a, extra = "") => `<div class="daychips">${P.DAYS.map((l, i) => `<button class="${sel.includes(i) ? "on" : ""}" data-a="${a}" data-i="${i}" ${extra}>${l}</button>`).join("")}</div>`;
  root.innerHTML = `<div class="screen">
    <div class="row between" style="margin:6px 0 14px"><h1>Configurer mon programme</h1>${st.program ? '<button class="iconbtn" data-a="cancel" aria-label="Fermer">✕</button>' : ""}</div>
    <h3>Objectif principal</h3>
    <div class="chips" style="margin:10px 0 16px">${GOALS.map((g) => `<button class="chip ${c.goal1 === g.id ? "on" : ""}" data-a="g1" data-id="${g.id}">${esc(g.label)}</button>`).join("")}</div>
    <h3>Objectif secondaire</h3>
    <div class="chips" style="margin:10px 0 16px"><button class="chip ${!c.goal2 ? "on" : ""}" data-a="g2" data-id="">Aucun</button>${GOALS.filter((g) => g.id !== c.goal1).map((g) => `<button class="chip ${c.goal2 === g.id ? "on" : ""}" data-a="g2" data-id="${g.id}">${esc(g.label)}</button>`).join("")}</div>
    <h3>Niveau d'engagement</h3>
    <div class="list" style="margin:10px 0 16px">${Object.entries(P.LEVELS).map(([k, l]) => `<button class="opt ${c.level === k ? "on" : ""}" data-a="lvl" data-id="${k}"><span class="check">${c.level === k ? "✓" : ""}</span><div class="grow"><b>${l.label}</b><div class="small muted">${l.sub} · flows de ${l.homeMin} min</div></div></button>`).join("")}</div>
    <h3>Jours où je peux m'entraîner à la maison</h3>
    <div class="small muted" style="margin-top:4px">Sélectionnez au moins ${P.LEVELS[c.level].minHomeDays} jours.</div>
    ${dayChips(c.homeDays, "home")}
    <h3 style="margin-top:16px">Jours d'entraînement par sport</h3>
    ${Object.keys(c.training).map((id) => `<div style="margin-top:10px"><div class="small">${esc(P.sportLabel(id))}</div>${dayChips(c.training[id], "train", `data-s="${id}"`)}</div>`).join("") || '<div class="small muted">Définissez vos sports principaux dans votre profil.</div>'}
    ${errs.length ? `<div class="small" style="color:var(--warn);margin-top:14px">${errs.map(esc).join("<br>")}</div>` : ""}
    <div style="height:90px"></div>
    <div class="sticky-cta" style="bottom:calc(var(--safe-b) + 64px)"><button class="btn" data-a="gen" ${errs.length ? "disabled" : ""}>Générer mon programme</button></div>
  </div>`;
  scrollTo(0, y);
  const tg = (arr, i) => { const k = arr.indexOf(i); if (k >= 0) arr.splice(k, 1); else arr.push(i); arr.sort(); };
  on({
    g1: (el) => { c.goal1 = el.dataset.id; if (c.goal2 === c.goal1) c.goal2 = null; programConfig(); },
    g2: (el) => { c.goal2 = el.dataset.id || null; programConfig(); },
    lvl: (el) => { c.level = el.dataset.id; programConfig(); },
    home: (el) => { tg(c.homeDays, Number(el.dataset.i)); programConfig(); },
    train: (el) => { tg(c.training[el.dataset.s], Number(el.dataset.i)); programConfig(); },
    cancel: () => { pg.edit = null; program(); },
    gen: () => { E.update((s) => (s.program = { config: structuredClone(c), createdAt: Date.now() })); pg.edit = null; haptic([10, 30, 10]); toast("Programme généré"); scrollTo(0, 0); program(); },
  });
}

// ---------- Progress ----------
function progress(parts, params) {
  const st = E.S();
  const range = params.r ?? "week";
  const now = new Date();
  let bars = [];
  if (range === "week") {
    const ws = +E.startOfWeek();
    bars = ["L", "M", "M", "J", "V", "S", "D"].map((l, i) => [l, E.secondsBetween(ws + i * 864e5, ws + (i + 1) * 864e5)]);
  } else if (range === "month") {
    const ms = new Date(now.getFullYear(), now.getMonth(), 1);
    bars = [0, 1, 2, 3, 4].map((w) => [`S${w + 1}`, E.secondsBetween(+ms + w * 7 * 864e5, Math.min(+ms + (w + 1) * 7 * 864e5, +new Date(now.getFullYear(), now.getMonth() + 1, 1)))]);
  } else {
    bars = "JFMAMJJASOND".split("").map((l, m) => [l, E.secondsBetween(+new Date(now.getFullYear(), m, 1), +new Date(now.getFullYear(), m + 1, 1))]);
  }
  const max = Math.max(60, ...bars.map((b) => b[1]));
  const periodTotal = bars.reduce((a, b) => a + b[1], 0);
  const total = E.totalSeconds();
  const dist = E.distributionByZone();
  const distTotal = Object.values(dist).reduce((a, b) => a + b, 0);
  const hours = E.totalHours();
  const ch = E.challengeProgress();
  root.innerHTML = `<div class="screen full">${topbar("Temps de mobilité")}
    <div class="card">
      <div class="row between"><div><div class="xs muted">Temps de mobilisation</div><b style="font-size:24px">${fmtHours(periodTotal)}</b></div></div>
      <div class="seg" style="margin:12px 0">${[["week", "Semaine"], ["month", "Mois"], ["year", "Année"]].map(([k, l]) => `<button class="${range === k ? "on" : ""}" data-a="range" data-v="${k}">${l}</button>`).join("")}</div>
      <div class="bars">${bars.map(([l, s]) => `<div><i style="height:${(s / max) * 100}%;opacity:${s ? 1 : 0.25}"></i><span>${l}</span></div>`).join("")}</div>
    </div>
    <div class="kpis" style="margin-top:12px">
      <div class="kpi"><b>${fmtHours(total)}</b><span class="small muted">au total</span></div>
      <div class="kpi"><b>${st.sessions.length}</b><span class="small muted">séances</span></div>
      <div class="kpi"><b>${E.streakDays()} j</b><span class="small muted">série</span></div>
    </div>
    ${ch ? challengeCard(ch) : `<div class="section card row tap" data-a="challenge"><div style="font-size:26px">🏆</div><div class="grow"><b>Challenges</b><div class="small muted">Atteignez un objectif d'heures en 30 jours</div></div><span class="muted">›</span></div>`}
    <div class="section"><div class="row between"><h2>Répartition par zone</h2></div>
      ${distTotal ? `<div class="list">${Object.entries(dist).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([z, s]) => `<div><div class="row between small"><span>${ZONES[z]?.label ?? z}</span><span class="muted">${Math.round((s / distTotal) * 100)}%</span></div><div class="gauge" style="margin-top:4px"><i style="width:${(s / distTotal) * 100}%;background:var(--accent)"></i></div></div>`).join("")}</div>`
        : `<div class="card muted small">Pas encore de données. Réalisez quelques protocoles pour voir la répartition.</div>`}
    </div>
    <div class="section"><div class="row between"><h2>Médailles</h2><span class="small muted">${MEDALS.filter((m) => hours >= m).length} / ${MEDALS.length}</span></div>
      <div class="hscroll">${MEDALS.map((m) => `<div class="center"><div class="medal ${hours >= m ? "" : "lock"}" style="background:conic-gradient(from 200deg,#e8c25a,#9a6a2a,#f4dd8e,#e8c25a);color:#2a1d05">${m}h</div><div class="xs muted" style="margin-top:6px">${m} h</div></div>`).join("")}</div>
    </div>
    <div class="section"><div class="row between"><h2>Historique</h2></div>
      <div class="list">${st.sessions.slice(-10).reverse().map((s) => `<div class="item"><div class="grow"><b>${esc(s.title)}</b><div class="small muted">${fmtDate(s.date)}</div></div><span class="small">${fmtHours(s.sec)}</span></div>`).join("") || '<div class="card small muted">Aucune séance pour l\'instant.</div>'}</div></div>
  </div>`;
  on({ back, range: (el) => go(`/progress?r=${el.dataset.v}`, { replace: true }), challenge: () => go("/challenge") });
}

// ---------- Challenge ----------
const chs = { goal: 10 };
function challenge() {
  const st = E.S();
  const ch = E.challengeProgress();
  let body;
  if (!ch || ch.status === "canceled") {
    const last30 = E.secondsBetween(Date.now() - 30 * 864e5, Date.now()) / 3600;
    const minRec = Math.max(1, Math.min(25, Math.ceil(last30 * 1.2) || 5));
    const tier = tierFor(chs.goal);
    body = `<h1 class="steptitle">Combien d'heures souhaitez-vous vous mobiliser sur les 30 prochains jours ?</h1>
      <div class="center" style="margin:26px 0"><div class="trophy" style="margin:0 auto;background:linear-gradient(160deg,${tier.color},#333)">${chs.goal}</div>
        <div style="margin-top:10px"><b>${tier.label}</b> · ${chs.goal} h en 30 jours</div><div class="small muted">≈ ${Math.round((chs.goal * 60) / 30)} min par jour</div></div>
      <input type="range" min="1" max="25" value="${chs.goal}" data-goal>
      <div class="row between small muted"><span>1 h</span><span>Minimum recommandé : ${minRec} h</span><span>25 h</span></div>
      <div class="chips" style="margin-top:16px;justify-content:center">${TROPHY_TIERS.map((t) => `<span class="chip" style="border-color:${t.color}">${t.label} ${t.from} h+</span>`).join("")}</div>
      <div style="height:90px"></div><div class="sticky-cta"><button class="btn" data-a="startch">Démarrer ce challenge</button></div>`;
  } else {
    const tier = tierFor(ch.goalH);
    const head = ch.status === "won" ? "Challenge réussi !" : ch.status === "failed" ? "Vous y étiez presque !" : "Challenge en cours";
    body = `<div class="center col" style="align-items:center;margin-top:16px">${ring(ch.pct, { size: 190, stroke: 14, color: tier.color, label: `<div style="font-size:30px;font-weight:700">${Math.round(ch.pct * 100)}%</div><div class="small muted">${fmtHours(ch.done * 3600)} / ${ch.goalH} h</div>` })}
      <h1 style="margin-top:12px">${head}</h1>
      <div class="muted">${ch.status === "active" ? `${ch.daysLeft} jours restants · trophée ${tier.label}` : `Objectif : ${ch.goalH} h`}</div></div>
      <div class="col" style="margin-top:24px">${ch.status === "active" ? '<button class="btn" data-a="daily">Se mobiliser maintenant</button><button class="btn danger" data-a="cancelch">Annuler ce challenge</button>' : '<button class="btn" data-a="newch">Nouveau challenge</button>'}</div>`;
  }
  root.innerHTML = `<div class="screen full">${topbar("Challenge")}${body}
    <div class="section"><div class="row between"><h2>Mes trophées</h2></div>
      ${st.trophies.length ? `<div class="hscroll">${st.trophies.map((t) => `<div class="center"><div class="trophy" style="width:80px;height:80px;font-size:22px;background:linear-gradient(160deg,${tierFor(t.goalH).color},#333)">${t.goalH}</div><div class="xs muted" style="margin-top:6px">en ${t.days} j</div></div>`).join("")}</div>` : '<div class="card small muted">Les challenges vous aident à vous fixer des objectifs, à les atteindre et à gagner des trophées.</div>'}</div></div>`;
  on({
    back,
    startch: () => { E.update((s) => (s.challenge = { goalH: chs.goal, start: Date.now(), status: "active" })); haptic([20, 40, 20]); confetti(); challenge(); },
    cancelch: async () => { if (await confirmDialog({ title: "Voulez-vous vraiment annuler ce challenge ?", ok: "Oui, annuler", cancel: "Non, je continue", danger: true })) { E.update((s) => (s.challenge = null)); challenge(); } },
    newch: () => { E.update((s) => (s.challenge = null)); challenge(); },
    daily: () => go("/flow"),
  });
  root.oninput = (e) => { if (e.target.matches("[data-goal]")) { chs.goal = Number(e.target.value); challenge(); $("[data-goal]")?.focus(); } };
}

// ---------- Profile ----------
function profile() {
  const st = E.S();
  const test = E.latestTest();
  const set = st.settings;
  const sw = (k) => `<button class="switch ${set[k] ? "on" : ""}" data-a="sw" data-k="${k}" aria-pressed="${!!set[k]}"></button>`;
  root.innerHTML = `<div class="screen">
    <div class="row" style="margin:6px 0 18px;gap:14px"><div style="width:64px;height:64px;border-radius:50%;display:grid;place-items:center;font-size:26px;font-weight:700;background:linear-gradient(135deg,var(--accent),#7b5cf0)">${esc((st.profile.name || "?")[0].toUpperCase())}</div>
      <div class="grow"><h2>${esc(st.profile.name || "Athlète")}</h2><div class="small muted">Membre depuis le ${fmtDate(st.profile.createdAt)}</div></div><button class="iconbtn" data-a="editname">✎</button></div>
    <div class="card row tap" data-a="score">${test ? ring(test.global / 100, { size: 60, stroke: 6, color: scoreColor(test.global), label: `<b style="font-size:14px">${test.global}</b>` }) : '<div style="font-size:26px">◎</div>'}
      <div class="grow"><b>Score de mobilité</b><div class="small muted">${test ? `Dernier test : ${fmtDate(test.date)}` : "Testez votre mobilité pour révéler votre score"}</div></div><span class="muted">›</span></div>
    <div class="section"><div class="row between"><h2>Mes sports</h2><button class="small accent" data-a="editsports">Modifier</button></div>
      <div class="chips">${st.profile.sports.map((id) => `<span class="chip ${st.profile.mainSports.includes(id) ? "on" : ""}">${esc(sportById(id)?.label ?? id)}</span>`).join("") || '<span class="muted small">Aucun sport sélectionné</span>'}</div></div>
    <div class="section"><div class="row between"><h2>Mon équipement</h2><button class="small accent" data-a="editequip">Modifier</button></div>
      <div class="chips">${st.profile.equipment.map((k) => `<span class="chip">${TOOLS[k].icon} ${esc(TOOLS[k].label)}</span>`).join("") || '<span class="muted small">Aucun équipement</span>'}</div></div>
    <div class="section"><div class="row between"><h2>Mes objectifs</h2><button class="small accent" data-a="editgoals">Modifier</button></div>
      <div class="small muted">${st.profile.goals.map((g) => GOALS.find((x) => x.id === g)?.label).filter(Boolean).join(" · ") || "—"}</div></div>
    <div class="section list">
      <button class="item" data-a="reminders"><span style="width:28px;text-align:center">⏰</span><div class="grow"><b>Mes rappels</b><div class="small muted">${st.reminders.filter((r) => r.on).length} actif(s)</div></div><span class="muted">›</span></button>
      <button class="item" data-a="challenge"><span style="width:28px;text-align:center">🏆</span><div class="grow"><b>Challenges et trophées</b></div><span class="muted">›</span></button>
      <button class="item" data-a="pwa"><span style="width:28px;text-align:center">🧪</span><div class="grow"><b>Capacités et limites PWA</b><div class="small muted">Ce que le navigateur permet sur cet appareil</div></div><span class="muted">›</span></button>
    </div>
    <div class="section"><h2 style="margin-bottom:10px">Lecteur</h2><div class="card col">
      <div class="row between"><span>Coach vocal</span>${sw("voice")}</div>
      <div class="row between"><span>Sons</span>${sw("sound")}</div>
      <div class="row between"><span>Vibrations</span>${sw("haptics")}</div>
      <div class="row between"><span>Temps de transition</span><div class="seg" style="width:160px">${[3, 5, 10].map((v) => `<button class="${set.transitionSec === v ? "on" : ""}" data-a="trans" data-v="${v}">${v}s</button>`).join("")}</div></div>
    </div></div>
    <div class="section col"><button class="btn danger" data-a="reset">Effacer toutes mes données</button><p class="small muted center">Flowmo · étude PWA · données locales uniquement</p></div>
  </div>`;
  on({
    editname: () => askName("Votre prénom", st.profile.name, (n) => { E.update((s) => (s.profile.name = n)); render(); }),
    score: () => go("/score"), reminders: () => go("/reminders"), challenge: () => go("/challenge"), pwa: () => go("/pwa"),
    editsports: () => go("/edit/sports"), editequip: () => go("/edit/equipment"), editgoals: () => go("/edit/goals"),
    sw: (el) => { E.update((s) => (s.settings[el.dataset.k] = !s.settings[el.dataset.k])); haptic(10); render(); },
    trans: (el) => { E.update((s) => (s.settings.transitionSec = Number(el.dataset.v))); render(); },
    reset: async () => { if (await confirmDialog({ title: "Effacer toutes vos données ?", text: "Cette action est irréversible.", ok: "Effacer", danger: true })) { E.resetAll(); go("/welcome", { replace: true }); } },
  });
}
function editScreen(parts) {
  const what = parts[1];
  const st = E.S();
  memory.edit ??= { what, d: structuredClone(st.profile) };
  if (memory.edit.what !== what) memory.edit = { what, d: structuredClone(st.profile) };
  const d = memory.edit.d;
  const body = what === "sports" ? `${sportsPicker(d.sports)}<div class="section">${classifyBody(d)}</div>` : what === "equipment" ? equipmentBody(d.equipment)
    : `<h1 class="steptitle">Vos objectifs</h1><div class="list" style="margin-top:14px">${GOALS.map((g) => `<button class="opt ${d.goals.includes(g.id) ? "on" : ""}" data-a="goal" data-id="${g.id}"><span class="check">${d.goals.includes(g.id) ? "✓" : ""}</span>${g.label}</button>`).join("")}</div>`;
  const y = scrollY;
  root.innerHTML = `<div class="screen full">${topbar("")}${body}<div style="height:90px"></div><div class="sticky-cta"><button class="btn" data-a="save">Enregistrer</button></div></div>`;
  scrollTo(0, y);
  const re = () => editScreen(parts);
  on({
    back: () => { memory.edit = null; back(); },
    sport: (el) => { toggle(d.sports, el.dataset.id); d.mainSports = d.mainSports.filter((x) => d.sports.includes(x)); re(); },
    main: (el) => { toggleMain(d, el.dataset.id); re(); },
    equip: (el) => { toggle(d.equipment, el.dataset.id); re(); },
    goal: (el) => { toggle(d.goals, el.dataset.id); re(); },
    save: () => { E.update((s) => Object.assign(s.profile, { sports: d.sports, mainSports: d.mainSports, equipment: d.equipment, goals: d.goals })); memory.edit = null; toast("Profil mis à jour"); back(); },
  });
  bindSportSearch();
}

// ---------- Route table ----------
const ROUTES = {
  welcome, home, daily, flow, essentials, dashboard, program,
  build: builder,
  protocol: (parts) => {
    const p = resolveWithMemory(parts[1]);
    if (!p) return go("/home", { replace: true });
    protocolView(p, { id: parts[1] });
  },
  library, pick: picker, progress, challenge, profile, edit: editScreen,
  import: importScreen,
  test: () => testIntro(root, go),
  score: (parts, params) => scoreScreen(root, go, params),
  reminders: () => remindersScreen(root, go),
  pwa: () => pwaScreen(root),
};

// ---------- Boot ----------
E.load();
addEventListener("hashchange", render);
render();
startReminderLoop();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js").catch(() => {});
