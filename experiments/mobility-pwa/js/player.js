import { exById } from "./data.js";
import { S, logSession, streakDays } from "./engine.js";
import { esc, fmtClock, fmtHours, figure, hueFor, sheet, confirmDialog, haptic, confetti, ring, zoneList } from "./ui.js";

let audioCtx;
function beep(freq = 880, dur = 0.12) {
  if (!S().settings.sound) return;
  try {
    audioCtx ??= new AudioContext();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.15, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.connect(g).connect(audioCtx.destination);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* audio unavailable */ }
}
function say(text) {
  if (!S().settings.voice || !("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "fr-FR";
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

function buildPhases(protocol) {
  const st = S().settings;
  const phases = [];
  protocol.items.forEach((it, idx) => {
    const ex = exById(it.exId);
    if (!ex) return;
    phases.push({ type: idx === 0 ? "prep" : "transition", idx, ex, sec: idx === 0 ? st.prepSec : st.transitionSec });
    if (ex.side) {
      phases.push({ type: "work", idx, ex, sec: it.sec, side: "gauche" });
      phases.push({ type: "switch", idx, ex, sec: 3 });
      phases.push({ type: "work", idx, ex, sec: it.sec, side: "droite" });
    } else phases.push({ type: "work", idx, ex, sec: it.sec });
  });
  return phases;
}

/** Open the full-screen player. onExit(result) is called when it closes. */
export function openPlayer(protocol, onExit) {
  const phases = buildPhases(protocol);
  if (!phases.length) return;
  let pi = 0, left = phases[0].sec, paused = false, workSec = 0, last = performance.now(), raf, wakeLock = null;
  const el = document.createElement("div");
  el.className = "player";
  document.body.append(el);

  const lockScreen = async () => {
    try { wakeLock = await navigator.wakeLock?.request("screen"); } catch { wakeLock = null; }
  };
  lockScreen();
  const onVis = () => document.visibilityState === "visible" && !paused && lockScreen();
  document.addEventListener("visibilitychange", onVis);

  const nextWorkIdx = (from) => phases.findIndex((p, i) => i > from && p.type === "work");

  function render() {
    const ph = phases[pi];
    const ex = ph.ex;
    const h = hueFor(ex.zones[0]);
    const doneItems = ph.idx;
    const segs = protocol.items.map((_, i) => {
      let w = i < doneItems ? 100 : 0;
      if (i === ph.idx && ph.type === "work") {
        const sideOffset = ph.side === "droite" ? 50 : 0;
        const span = ph.side ? 50 : 100;
        w = sideOffset + span * (1 - left / ph.sec);
      } else if (i === ph.idx && ph.type === "switch") w = 50;
      return `<i><b style="width:${w}%"></b></i>`;
    }).join("");
    const label = { prep: "Prêt ?", transition: "Exercice suivant", switch: "Changez de côté", work: "" }[ph.type];
    const nxt = phases[nextWorkIdx(pi)];
    el.innerHTML = `
      <div class="segbar">${segs}</div>
      <div class="row between" style="padding:10px 14px 0">
        <button class="iconbtn" data-a="close" aria-label="Quitter">✕</button>
        <div class="small muted">${ph.idx + 1} / ${protocol.items.length}</div>
        <button class="iconbtn" data-a="info" aria-label="Consignes">i</button>
      </div>
      <div class="stage">
        <div class="visual" style="background:radial-gradient(100% 100% at 50% 30%,hsl(${h} 50% 30%),#0b0d12)">
          ${figure(ex.zones[0], "fig")}
          ${label ? `<div style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.55)"><div><div class="xs muted">${label}</div><div style="font-size:54px;font-weight:700">${Math.ceil(left)}</div></div></div>` : ""}
        </div>
        <h2>${esc(ex.name)}</h2>
        <div class="muted small" style="margin:4px 0 10px">${esc(zoneList(ex.zones))}</div>
        ${ex.side ? `<div class="sidepill"><span class="${ph.side !== "droite" ? "on" : ""}">Gauche</span><span class="${ph.side === "droite" ? "on" : ""}">Droite</span></div>` : ""}
        ${ph.type === "work" ? `<div class="bigtime" style="margin-top:8px">${fmtClock(left)}</div>` : `<div class="muted" style="margin-top:14px">${ex.side ? "Chaque côté · " : ""}${fmtClock(phases.find((p) => p.type === "work" && p.idx === ph.idx)?.sec ?? 0)}</div>`}
        ${nxt && ph.type === "work" ? `<div class="small muted" style="margin-top:10px">Ensuite : ${esc(nxt.idx === ph.idx ? `${nxt.ex.name} (côté droit)` : nxt.ex.name)}</div>` : ""}
      </div>
      <div class="ctrls">
        <button class="iconbtn" data-a="prev" aria-label="Précédent">⏮</button>
        <button class="play" data-a="pause" aria-label="${paused ? "Reprendre" : "Pause"}">${paused ? "▶" : "❚❚"}</button>
        <button class="iconbtn" data-a="next" aria-label="Suivant">⏭</button>
      </div>`;
  }

  function enter(i) {
    pi = i;
    const ph = phases[pi];
    left = ph.sec;
    if (ph.type === "work") { beep(1040, 0.2); haptic([30]); say(ph.side ? `${ph.ex.name}, côté ${ph.side}` : ph.ex.name); }
    if (ph.type === "switch") { haptic([20, 60, 20]); say("Changez de côté"); }
    if (ph.type === "transition") say(`Suivant : ${ph.ex.name}`);
    render();
  }

  function tick(now) {
    const dt = (now - last) / 1000;
    last = now;
    if (!paused) {
      const before = Math.ceil(left);
      left -= dt;
      if (phases[pi].type === "work") workSec += dt;
      if (Math.ceil(left) !== before && left > 0 && left <= 3) beep(660);
      if (left <= 0) {
        if (pi + 1 >= phases.length) return finish(true);
        enter(pi + 1);
      } else if (Math.ceil(left) !== before) render();
    }
    raf = requestAnimationFrame(tick);
  }

  function cleanup() {
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVis);
    wakeLock?.release?.().catch(() => {});
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    el.remove();
  }

  function finish(completed) {
    cleanup();
    const elapsed = Math.round(workSec);
    if (elapsed < 20) return onExit?.({ completed: false, elapsed });
    const rewards = logSession(protocol, elapsed);
    endScreen(protocol, elapsed, completed, rewards, onExit);
  }

  el.addEventListener("click", async (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (!a) return;
    haptic(8);
    if (a === "pause") { paused = !paused; render(); }
    if (a === "next") { if (pi + 1 >= phases.length) finish(true); else enter(nextWorkIdx(pi) === -1 ? phases.length - 1 : nextWorkIdx(pi)); }
    if (a === "prev") {
      const prevs = phases.map((p, i) => [p, i]).filter(([p, i]) => p.type === "work" && i < pi);
      enter(prevs.length ? prevs.at(-1)[1] : 0);
    }
    if (a === "info") {
      const wasPaused = paused;
      paused = true; render();
      const ex = phases[pi].ex;
      sheet(`<h2>${esc(ex.name)}</h2><p class="muted small">${esc(zoneList(ex.zones))}${ex.side ? " · chaque côté" : ""}</p>
        <ol style="padding-left:18px;line-height:1.7">${ex.steps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
        <button class="btn" data-close>Reprendre</button>`, {
        onMount: (s, close) => s.querySelector("[data-close]").onclick = () => { close(); paused = wasPaused; last = performance.now(); render(); },
      });
    }
    if (a === "close") {
      const was = paused;
      paused = true; render();
      const ok = await confirmDialog({ title: "Quitter la séance ?", text: workSec > 20 ? "Le temps déjà effectué sera comptabilisé." : "Votre progression ne sera pas enregistrée.", ok: "Quitter", cancel: "Continuer", danger: true });
      if (ok) finish(false);
      else { paused = was; last = performance.now(); render(); }
    }
  });

  enter(0);
  raf = requestAnimationFrame((t) => { last = t; tick(t); });
}

function endScreen(protocol, elapsed, completed, rewards, onExit) {
  const el = document.createElement("div");
  el.className = "player";
  const streak = streakDays();
  el.innerHTML = `<div class="stage" style="gap:12px">
      ${ring(completed ? 1 : 0.6, { size: 150, label: `<div style="font-size:34px">${completed ? "✓" : "◐"}</div>` })}
      <h1>${completed ? "Bravo !" : "Séance enregistrée"}</h1>
      <p class="muted" style="margin:0">${esc(protocol.title)}</p>
      <div class="kpis" style="width:100%;margin-top:10px">
        <div class="kpi"><b>${fmtHours(elapsed)}</b><span class="small muted">mobilisé</span></div>
        <div class="kpi"><b>${protocol.items.length}</b><span class="small muted">exercices</span></div>
        <div class="kpi"><b>${streak} j</b><span class="small muted">d'affilée</span></div>
      </div>
      ${rewards.medal ? `<div class="card" style="width:100%"><b>🏅 Nouvelle médaille : ${rewards.medal} h de mobilisation</b></div>` : ""}
      ${rewards.challenge?.won ? `<div class="card" style="width:100%"><b>🏆 Challenge ${rewards.challenge.goalH} h réussi !</b></div>` : ""}
      <div class="card" style="width:100%"><div class="small muted" style="margin-bottom:8px">Comment vous sentez-vous ?</div>
        <div class="row between" data-feel>${["😣", "😕", "🙂", "😊", "🤩"].map((f, i) => `<button style="font-size:28px;opacity:.5" data-v="${i}">${f}</button>`).join("")}</div></div>
    </div>
    <div style="padding:0 20px calc(var(--safe-b) + 24px)"><button class="btn" data-done>Terminer</button></div>`;
  document.body.append(el);
  if (completed) confetti();
  el.querySelector("[data-feel]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-v]");
    if (!b) return;
    el.querySelectorAll("[data-v]").forEach((x) => (x.style.opacity = x === b ? "1" : ".35"));
    haptic(10);
  });
  el.querySelector("[data-done]").onclick = () => { el.remove(); onExit?.({ completed, elapsed, rewards }); };
}
