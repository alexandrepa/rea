import { TESTS, FOCUS } from "./data.js";
import { computeTestResult, update, S, focusPriorities, mobilityFocus, levelLabel, latestTest } from "./engine.js";
import { esc, ring, scoreColor, haptic, toast, fmtDate } from "./ui.js";

// ---------- Orientation sensor wrapper ----------
const sensor = {
  last: null, absolute: false, listening: false, events: 0,
  handler(e) {
    sensor.events++;
    sensor.last = { alpha: e.alpha, beta: e.beta, gamma: e.gamma, abs: e.absolute || e.webkitCompassHeading != null, heading: e.webkitCompassHeading ?? null };
  },
  async start() {
    if (this.listening) return true;
    try {
      if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") {
        const r = await DeviceOrientationEvent.requestPermission(); // iOS Safari, needs a user gesture
        if (r !== "granted") return false;
      }
    } catch { return false; }
    const evt = "ondeviceorientationabsolute" in window ? "deviceorientationabsolute" : "deviceorientation";
    this.absolute = evt === "deviceorientationabsolute";
    addEventListener(evt, this.handler);
    this.listening = true;
    return true;
  },
};

// Read the value used by a test from the current orientation.
function reading(test) {
  const o = sensor.last;
  if (!o || o.beta == null) return null;
  if (test.mode === "compass") return o.heading ?? o.alpha;
  return test.axis === "gamma" ? o.gamma : o.beta;
}
const angleDelta = (a, b, wrap) => {
  let d = a - b;
  if (wrap) { d = ((d + 540) % 360) - 180; }
  return Math.abs(d);
};

export function testIntro(root, go) {
  const slides = [
    ["Un test conçu avec des experts", "Six mouvements simples, inspirés des évaluations utilisées par les kinés et les préparateurs physiques."],
    ["6 zones analysées", Object.values(FOCUS).map((f) => f.label).join(" · ")],
    ["Votre score et votre Focus", "Un score global, un score par zone, et les deux priorités sur lesquelles vos protocoles vont se concentrer."],
  ];
  let i = 0;
  const draw = () => {
    root.innerHTML = `<div class="screen full">
      <div class="topbar"><button class="iconbtn" data-back>‹</button><div class="title">Test de mobilité</div><span style="width:40px"></span></div>
      <div class="progress"><i style="width:${((i + 1) / (slides.length + 1)) * 100}%"></i></div>
      ${i < slides.length ? `
        <div class="hero" style="margin-top:20px;min-height:260px;background:radial-gradient(120% 100% at 70% 0,#3654b8,#11141c)"><div class="xs muted">Étape ${i + 1}</div><h1 style="margin-top:6px">${slides[i][0]}</h1></div>
        <p class="muted" style="margin:18px 2px;font-size:16px">${slides[i][1]}</p>
        <div class="sticky-cta"><button class="btn" data-next>Continuer</button></div>`
      : `
        <h1 class="steptitle">Avant de commencer</h1>
        <div class="list" style="margin-top:14px">
          <div class="card row"><b style="font-size:22px">⏱</b><div>Durée moyenne : 12 min</div></div>
          <div class="card row"><b style="font-size:22px">🚫</b><div>Évitez de faire le test juste après un entraînement</div></div>
          <div class="card row"><b style="font-size:22px">📱</b><div>Retirez la coque du téléphone : elle peut perturber les capteurs</div></div>
          <div class="card row"><b style="font-size:22px">🔁</b><div>Refaites le test tous les 30 jours pour suivre vos progrès</div></div>
        </div>
        <div class="sticky-cta col"><button class="btn" data-start>Commencer le test</button><button class="btn ghost" data-manual>Saisir mes résultats manuellement</button></div>`}
    </div>`;
  };
  draw();
  root.onclick = async (e) => {
    if (e.target.closest("[data-back]")) return i ? (i--, draw()) : history.back();
    if (e.target.closest("[data-next]")) { i++; draw(); }
    if (e.target.closest("[data-start]")) {
      const ok = await sensor.start();
      if (!ok) toast("Capteurs refusés : passage en saisie manuelle");
      runTests(root, go, ok ? "sensor" : "manual");
    }
    if (e.target.closest("[data-manual]")) runTests(root, go, "manual");
  };
}

function runTests(root, go, pref) {
  const measures = {};
  let ti = 0, side = "left", phase = "instr", baseline = null, max = 0, live = null, timer;
  const t = () => TESTS[ti];
  const isManual = () => pref === "manual" || t().mode === "manual" || (phase !== "instr" && sensor.events === 0);

  function stopLoop() { clearInterval(timer); timer = null; }
  function draw() {
    const test = t();
    const sideLbl = test.sides ? (side === "left" ? "Côté gauche" : "Côté droit") : "";
    const manual = isManual();
    const sliderMin = test.min ?? Math.min(0, test.bad - 20), sliderMax = test.max ?? test.good + 30;
    const curManual = measures[test.focus]?.[test.sides ? side : "value"] ?? Math.round((test.bad + test.good) / 2);
    root.innerHTML = `<div class="screen full">
      <div class="topbar"><button class="iconbtn" data-quit>✕</button><div class="title">${ti + 1} / ${TESTS.length} · ${esc(FOCUS[test.focus].label)}</div><span style="width:40px"></span></div>
      <div class="progress"><i style="width:${((ti + (side === "right" ? 0.5 : 0)) / TESTS.length) * 100}%"></i></div>
      <h1 class="steptitle">${esc(test.name)}</h1>
      ${sideLbl ? `<span class="badge accent">${sideLbl}</span>` : ""}
      <div class="card col" style="margin-top:14px">
        <div class="row"><b class="accent">1</b><div>${esc(test.setup)}</div></div>
        <div class="row"><b class="accent">2</b><div>${esc(test.move)}</div></div>
        ${!manual ? `<div class="row"><b class="accent">3</b><div>Appuyez sur Démarrer en position de départ, puis validez à l'amplitude maximale.</div></div>` : ""}
      </div>
      ${manual ? `
        <div class="card center" style="margin-top:16px">
          <div class="angle" data-val>${curManual}${test.unit}</div>
          <input type="range" min="${sliderMin}" max="${sliderMax}" value="${curManual}" data-range>
          <div class="small muted">${test.mode === "manual" ? "Mesure à la règle ou estimée" : "Capteurs indisponibles : estimez l'angle atteint"}</div>
        </div>
        <div class="sticky-cta"><button class="btn" data-save>Valider</button></div>`
      : `
        <div class="card center" style="margin-top:16px">
          <div class="xs muted">${phase === "measure" ? "Amplitude maximale" : "Prêt"}</div>
          <div class="angle" data-live>${phase === "measure" ? Math.round(max) : "—"}°</div>
          <div class="small muted" data-cur>${live == null ? "En attente des capteurs…" : `Angle actuel : ${Math.round(live)}°`}</div>
          ${test.mode === "compass" && !sensor.absolute && !sensor.last?.heading ? `<div class="small partial" style="margin-top:6px">Boussole absolue indisponible : la mesure utilise l'orientation relative.</div>` : ""}
        </div>
        <div class="sticky-cta col">${phase === "instr" ? `<button class="btn" data-go>Démarrer</button>` : `<button class="btn" data-validate>Valider ${Math.round(max)}°</button><button class="btn ghost" data-redo>Recommencer</button>`}
          <button class="btn ghost" data-switchmanual>Problème avec la mesure ? Saisir manuellement</button></div>`}
    </div>`;
  }

  function loop() {
    stopLoop();
    timer = setInterval(() => {
      const v = reading(t());
      live = v;
      if (phase === "measure" && v != null && baseline != null) {
        const d = angleDelta(v, baseline, t().mode === "compass");
        if (d > max) max = d;
        const el = root.querySelector("[data-live]");
        if (el) el.textContent = `${Math.round(max)}°`;
        const btn = root.querySelector("[data-validate]");
        if (btn) btn.textContent = `Valider ${Math.round(max)}°`;
      }
      const cur = root.querySelector("[data-cur]");
      if (cur && v != null) cur.textContent = `Angle actuel : ${Math.round(v)}°`;
    }, 100);
  }

  function store(value) {
    const test = t();
    measures[test.focus] ??= {};
    measures[test.focus][test.sides ? side : "value"] = value;
    haptic([20, 40, 20]);
    if (test.sides && side === "left") { side = "right"; }
    else { ti++; side = "left"; }
    phase = "instr"; baseline = null; max = 0;
    if (ti >= TESTS.length) { stopLoop(); return computing(); }
    draw();
  }

  function computing() {
    root.innerHTML = `<div class="screen full center" style="padding-top:30vh">${ring(0.75, { size: 110, label: "…" })}<h2 style="margin-top:20px">Calcul de votre score de mobilité</h2></div>`;
    const result = computeTestResult(measures);
    update((s) => s.tests.push(result));
    setTimeout(() => go("/score?fresh=1"), 1400);
  }

  root.onclick = (e) => {
    if (e.target.closest("[data-quit]")) { stopLoop(); return history.back(); }
    if (e.target.closest("[data-go]")) { baseline = reading(t()); max = 0; phase = "measure"; if (baseline == null) toast("Aucune donnée capteur reçue"); draw(); }
    if (e.target.closest("[data-redo]")) { phase = "instr"; max = 0; draw(); }
    if (e.target.closest("[data-validate]")) store(Math.round(max));
    if (e.target.closest("[data-switchmanual]")) { pref = "manual"; draw(); }
    if (e.target.closest("[data-save]")) store(Number(root.querySelector("[data-range]").value));
  };
  root.oninput = (e) => {
    if (e.target.matches("[data-range]")) root.querySelector("[data-val]").textContent = `${e.target.value}${t().unit}`;
  };
  draw();
  if (pref === "sensor") loop();
}

// ---------- Results ----------
export function scoreScreen(root, go, params) {
  const test = latestTest();
  if (!test) {
    root.innerHTML = `<div class="screen"><div class="topbar"><button class="iconbtn" data-back>‹</button><div class="title">Score de mobilité</div><span style="width:40px"></span></div>
      <div class="card center col" style="margin-top:30px"><h2>Pas encore de score</h2><p class="muted">Avant de découvrir et partager votre niveau de mobilité, réalisez le test.</p><button class="btn" data-test>Faire le test</button></div></div>`;
    root.onclick = (e) => { if (e.target.closest("[data-back]")) history.back(); if (e.target.closest("[data-test]")) go("/test"); };
    return;
  }
  const prio = focusPriorities();
  const focus = mobilityFocus();
  const prev = S().tests.at(-2);
  const projected = Math.min(100, test.global + Math.round((100 - test.global) * 0.18));
  const next = new Date(test.date + 30 * 864e5);
  root.innerHTML = `<div class="screen">
    <div class="topbar"><button class="iconbtn" data-back>‹</button><div class="title">Résultats du test</div><button class="iconbtn" data-share aria-label="Partager">⤴</button></div>
    <div class="center col" style="align-items:center;margin-top:10px">
      ${ring(test.global / 100, { size: 170, stroke: 12, color: scoreColor(test.global), label: `<div style="font-size:44px;font-weight:700">${test.global}<span style="font-size:18px">%</span></div><div class="small muted">${levelLabel(test.global)}</div>` })}
      <div class="small muted">Test du ${fmtDate(test.date)}${prev ? ` · ${test.global - prev.global >= 0 ? "+" : ""}${test.global - prev.global} pts depuis le précédent` : ""}</div>
    </div>
    <div class="section"><div class="row between"><h2>Votre Focus de mobilité</h2></div>
      <div class="row" style="gap:10px">${focus.map((f, i) => `<div class="card grow"><div class="xs muted">Priorité ${i + 1}</div><h3 style="margin-top:4px">${FOCUS[f].label}</h3><div class="small accent">${prio[f]} % de vos protocoles</div></div>`).join("")}</div>
      <p class="small muted">Calculé à partir de votre test et des exigences de vos sports principaux.</p></div>
    <div class="section"><div class="row between"><h2>Détail par zone</h2></div><div class="list">
      ${Object.entries(FOCUS).map(([k, f]) => {
        const s = test.scores[k];
        if (!s) return "";
        return `<div class="card"><div class="row between"><b>${f.label}</b><b style="color:${scoreColor(s.score)}">${s.score}%</b></div>
          <div class="gauge" style="margin-top:8px"><i style="width:${s.score}%;background:${scoreColor(s.score)}"></i></div>
          ${s.asym >= 15 ? `<div class="small partial" style="margin-top:6px">Asymétrie gauche/droite marquée (${s.asym} pts)</div>` : ""}</div>`;
      }).join("")}</div></div>
    <div class="section card"><div class="xs muted">Projection (estimation)</div><h3 style="margin:6px 0">Jusqu'à ${projected}% dans 30 jours</h3>
      <div class="small muted">Avec 3 séances par semaine adaptées à votre Focus. Prochain test conseillé le ${fmtDate(next)}.</div></div>
    <div class="section col"><button class="btn" data-flow>Voir mon flow personnalisé</button><button class="btn sec" data-test>Refaire le test</button></div>
  </div>`;
  root.onclick = async (e) => {
    if (e.target.closest("[data-back]")) return params.fresh ? go("/home", { replace: true }) : history.back();
    if (e.target.closest("[data-test]")) go("/test");
    if (e.target.closest("[data-flow]")) go("/daily");
    if (e.target.closest("[data-share]")) shareScore(test);
  };
}

async function shareScore(test) {
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1350;
  const x = c.getContext("2d");
  const g = x.createLinearGradient(0, 0, 0, c.height);
  g.addColorStop(0, "#2a3f8f"); g.addColorStop(1, "#0b0d12");
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = "#fff"; x.textAlign = "center";
  x.font = "600 48px system-ui"; x.fillText("MON SCORE DE MOBILITÉ", 540, 160);
  x.font = "800 260px system-ui"; x.fillText(`${test.global}%`, 540, 470);
  x.font = "500 44px system-ui"; x.fillText(levelLabel(test.global), 540, 550);
  const keys = Object.keys(FOCUS);
  keys.forEach((k, i) => {
    const s = test.scores[k]?.score ?? 0;
    const bx = 120 + i * 145, h = 420 * (s / 100);
    x.fillStyle = "rgba(255,255,255,.12)"; x.fillRect(bx, 680, 90, 420);
    x.fillStyle = s >= 70 ? "#49c98b" : s >= 45 ? "#f0b44c" : "#ef6a6a"; x.fillRect(bx, 1100 - h, 90, h);
    x.fillStyle = "#fff"; x.font = "600 30px system-ui"; x.fillText(`${s}`, bx + 45, 1150);
    x.font = "400 24px system-ui"; x.fillText(FOCUS[k].short, bx + 45, 1190);
  });
  x.font = "600 34px system-ui"; x.fillText("Flowmo", 540, 1290);
  const blob = await new Promise((r) => c.toBlob(r, "image/png"));
  const file = new File([blob], "score-mobilite.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Mon score de mobilité" }); } catch { /* cancelled */ }
  } else {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
    toast("Partage de fichier non supporté : image téléchargée");
  }
}
