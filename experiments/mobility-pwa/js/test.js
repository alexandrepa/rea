import { FOCUS, ARCHETYPES, MOBILITY_TEST } from "./data.js";
import { update, S, focusPriorities, mobilityFocus, levelLabel, latestTest } from "./engine.js";
import { computeMobilityResult } from "./score.js";
import { esc, ring, scoreColor, haptic, toast, fmtDate } from "./ui.js";

export function testIntro(root, go) {
  const slides = [
    ["Un test simple, sans matériel", `${MOBILITY_TEST.length} positions à reproduire, un mur et un peu de place au sol. Pour chacune, choisissez la réponse qui correspond le mieux à ce que vous atteignez.`],
    [`${Object.keys(ARCHETYPES).length} zones analysées`, Object.values(ARCHETYPES).map((a) => a.label).join(" · ")],
    ["Votre score et votre Focus", "Un score global, un score par zone, votre point faible et les priorités sur lesquelles vos protocoles vont se concentrer."],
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
          <div class="card row"><b style="font-size:22px">⏱</b><div>Durée moyenne : 10 min</div></div>
          <div class="card row"><b style="font-size:22px">🚫</b><div>Évitez de faire le test juste après un entraînement</div></div>
          <div class="card row"><b style="font-size:22px">🎯</b><div>Ne forcez pas : notez la position atteinte sans compensation</div></div>
          <div class="card row"><b style="font-size:22px">🔁</b><div>Refaites le test tous les 30 jours pour suivre vos progrès</div></div>
        </div>
        <div class="sticky-cta"><button class="btn" data-start>Commencer le test</button></div>`}
    </div>`;
  };
  draw();
  root.onclick = (e) => {
    if (e.target.closest("[data-back]")) return i ? (i--, draw()) : history.back();
    if (e.target.closest("[data-next]")) { i++; draw(); }
    if (e.target.closest("[data-start]")) runTest(root, go);
  };
}

// One step per answer: unilateral questions take a left then a right step.
const STEPS = MOBILITY_TEST.flatMap((q) => (q.unilateral ? [[q, "left"], [q, "right"]] : [[q, "value"]]));
const SIDE_LABEL = { left: "Côté gauche", right: "Côté droit" };

function runTest(root, go) {
  const answers = {};
  let si = 0;

  function draw() {
    const [q, side] = STEPS[si];
    const qi = MOBILITY_TEST.indexOf(q);
    const chosen = answers[q.id]?.[side];
    root.innerHTML = `<div class="screen full">
      <div class="topbar"><button class="iconbtn" data-back aria-label="Retour">‹</button><div class="title">${qi + 1} / ${MOBILITY_TEST.length} · ${esc(ARCHETYPES[q.archetype].label)}</div><button class="iconbtn" data-quit aria-label="Quitter">✕</button></div>
      <div class="progress"><i style="width:${(si / STEPS.length) * 100}%"></i></div>
      <h1 class="steptitle">${esc(q.name)}</h1>
      ${SIDE_LABEL[side] ? `<span class="badge accent">${SIDE_LABEL[side]}</span>` : ""}
      <div class="card col" style="margin-top:14px">
        ${q.steps.map((t, n) => `<div class="row"><b class="accent">${n + 1}</b><div>${esc(t)}</div></div>`).join("")}
        <div class="small muted">Objectif : ${esc(q.goal)}</div>
      </div>
      <h3 style="margin:18px 2px 8px">Quelle position atteignez-vous ?</h3>
      <div class="list">
        ${q.answers.map((a, n) => `<button class="card row tap${chosen === n ? " sel" : ""}" data-answer="${n}" style="text-align:left;width:100%"><b class="accent">${n + 1}</b><div class="grow">${esc(a.label)}</div></button>`).join("")}
      </div>
    </div>`;
  }

  function finish() {
    const result = computeMobilityResult(answers);
    root.innerHTML = `<div class="screen full center" style="padding-top:30vh">${ring(0.75, { size: 110, label: "…" })}<h2 style="margin-top:20px">Calcul de votre score de mobilité</h2></div>`;
    update((s) => s.tests.push(result));
    setTimeout(() => go("/score?fresh=1"), 1000);
  }

  root.onclick = (e) => {
    if (e.target.closest("[data-quit]")) return history.back();
    if (e.target.closest("[data-back]")) return si ? (si--, draw()) : history.back();
    const btn = e.target.closest("[data-answer]");
    if (!btn) return;
    const [q, side] = STEPS[si];
    (answers[q.id] ??= {})[side] = Number(btn.dataset.answer);
    haptic(20);
    if (++si >= STEPS.length) return finish();
    draw();
  };
  draw();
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
    ${weakPointCard(test)}
    <div class="section"><div class="row between"><h2>Votre Focus de mobilité</h2></div>
      <div class="row" style="gap:10px">${focus.map((f, i) => `<div class="card grow"><div class="xs muted">Priorité ${i + 1}</div><h3 style="margin-top:4px">${FOCUS[f].label}</h3><div class="small accent">${prio[f]} % de vos protocoles</div></div>`).join("")}</div>
      <p class="small muted">Calculé à partir de votre test et des exigences de vos sports principaux.</p></div>
    <div class="section"><div class="row between"><h2>Détail par zone</h2></div><div class="list">
      ${Object.entries(FOCUS).map(([k, f]) => {
        const s = test.scores[k];
        if (!s) return "";
        return `<div class="card"><div class="row between"><b>${f.label}</b><b style="color:${scoreColor(s.score)}">${s.score}%</b></div>
          <div class="gauge" style="margin-top:8px"><i style="width:${s.score}%;background:${scoreColor(s.score)}"></i></div>
          ${s.max ? `<div class="xs muted" style="margin-top:6px">${fmtPts(s.points)} / ${s.max} pts${s.left != null ? ` · gauche ${s.left}% · droite ${s.right}%` : ""}</div>` : ""}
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

const fmtPts = (n) => String(Math.round(n * 10) / 10).replace(".", ",");

// Weak point as in the 2.0.5 result screen; "normal" means a balanced profile.
function weakPointCard(test) {
  if (!test.archetype) return "";
  if (test.archetype === "normal") {
    return `<div class="section card"><div class="xs muted">Profil configuré</div><h3 style="margin:6px 0">Équilibré</h3>
      <div class="small muted">Aucune zone ne ressort nettement : vos protocoles travailleront toutes les zones pendant un mois.</div></div>`;
  }
  const a = ARCHETYPES[test.archetype];
  return `<div class="section card"><div class="xs muted">Point faible configuré</div><h3 style="margin:6px 0">${esc(a.label)}</h3>
    <div class="small muted">C'est la zone où vous gagnerez le plus. Vos protocoles en tiendront compte pendant un mois, jusqu'au prochain test.</div></div>`;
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
  const keys = Object.keys(FOCUS).filter((k) => test.scores[k]);
  keys.forEach((k, i) => {
    const s = test.scores[k]?.score ?? 0;
    const bx = 540 - (keys.length * 145 - 55) / 2 + i * 145, h = 420 * (s / 100);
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
