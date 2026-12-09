import * as E from "./engine.js";
import { esc, sheet, toast, confirmDialog } from "./ui.js";

const DAYS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const dayIdx = (d) => (d.getDay() + 6) % 7;

// A PWA cannot schedule local notifications while closed (no Notification Triggers,
// no exact alarms). Without a push server, reminders fire only while a page or the
// service worker is alive. This loop covers the "app open" case.
export function startReminderLoop() {
  const check = () => {
    const now = new Date();
    const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const key = now.toISOString().slice(0, 16);
    for (const r of E.S().reminders) {
      if (!r.on || r.time !== hm || !r.days.includes(dayIdx(now)) || r.lastFired === key) continue;
      E.update((s) => (s.reminders.find((x) => x.id === r.id).lastFired = key));
      notify("C'est l'heure de se mobiliser", r.label || "Votre séance de mobilité vous attend.");
    }
  };
  setInterval(check, 20000);
  check();
}

async function notify(title, body) {
  if (!("Notification" in window) || Notification.permission !== "granted") return toast(`⏰ ${title}`);
  const reg = await navigator.serviceWorker?.getRegistration();
  if (reg) reg.showNotification(title, { body, icon: "./icon.svg", tag: "reminder", data: { url: "#/daily" } });
  else new Notification(title, { body });
}

export function remindersScreen(root, go) {
  const st = E.S();
  const perm = "Notification" in window ? Notification.permission : "unsupported";
  root.innerHTML = `<div class="screen">
    <div class="topbar"><button class="iconbtn" data-a="back">‹</button><div class="title">Mes rappels</div><span style="width:40px"></span></div>
    <p class="muted">Configurez des rappels pour ne plus manquer vos séances. La régularité fait la différence.</p>
    ${perm !== "granted" ? `<div class="card col" style="margin-bottom:12px"><b>Notifications ${perm === "denied" ? "bloquées" : perm === "unsupported" ? "non supportées" : "désactivées"}</b>
      <div class="small muted">${perm === "unsupported" ? "Sur iOS, installez d'abord l'app sur l'écran d'accueil (iOS 16.4+)." : perm === "denied" ? "Autorisez-les dans les réglages du navigateur." : "Autorisez les notifications pour recevoir vos rappels."}</div>
      ${perm === "default" ? '<button class="btn sm" data-a="perm">Autoriser</button>' : ""}</div>` : ""}
    <div class="list">${st.reminders.map((r) => `<div class="item"><div class="grow" data-a="edit" data-id="${r.id}"><b style="font-size:22px">${r.time}</b><div class="small muted">${r.days.length === 7 ? "Tous les jours" : r.days.map((d) => DAYS[d]).join(", ")}${r.label ? ` · ${esc(r.label)}` : ""}</div></div>
      <button class="switch ${r.on ? "on" : ""}" data-a="toggle" data-id="${r.id}"></button></div>`).join("") || '<div class="card small muted center">Aucun rappel configuré.</div>'}</div>
    <button class="btn" style="margin-top:14px" data-a="add">＋ Ajouter un rappel</button>
    <div class="card small muted" style="margin-top:18px"><b style="color:var(--warn)">Limite PWA</b><br>Sans serveur de push, un rappel ne se déclenche que si l'app est ouverte (ou son service worker actif). L'app native utilise des alarmes exactes du système ; le web n'a pas d'équivalent fiable.</div>
  </div>`;
  root.onclick = async (e) => {
    const el = e.target.closest("[data-a]");
    if (!el) return;
    const a = el.dataset.a;
    if (a === "back") history.back();
    if (a === "perm") { await Notification.requestPermission(); remindersScreen(root, go); }
    if (a === "toggle") { E.update((s) => { const r = s.reminders.find((x) => x.id === el.dataset.id); r.on = !r.on; }); remindersScreen(root, go); }
    if (a === "add" || a === "edit") editReminder(a === "edit" ? st.reminders.find((x) => x.id === el.dataset.id) : null, () => remindersScreen(root, go));
  };
}

function editReminder(existing, done) {
  const r = existing ? structuredClone(existing) : { id: E.uid(), time: "18:00", days: [0, 1, 2, 3, 4], label: "", on: true };
  const draw = (s) => {
    s.innerHTML = `<div class="grab"></div><h2>${existing ? "Modifier le rappel" : "Nouveau rappel"}</h2>
      <input type="time" class="field" data-time value="${r.time}" style="margin:14px 0;font-size:28px;height:64px;text-align:center">
      <div class="small muted" style="margin-bottom:8px">Choisissez la récurrence</div>
      <div class="chips">${DAYS.map((d, i) => `<button class="chip ${r.days.includes(i) ? "on" : ""}" data-d="${i}">${d}</button>`).join("")}<button class="chip" data-d="all">Tous les jours</button></div>
      <input class="field" data-label placeholder="Libellé (facultatif)" value="${esc(r.label)}" style="margin-top:14px">
      <div class="col" style="margin-top:14px"><button class="btn" data-save ${r.days.length ? "" : "disabled"}>Enregistrer</button>${existing ? '<button class="btn danger" data-del>Supprimer ce rappel</button>' : ""}</div>`;
  };
  sheet("", {
    onMount: (s, close) => {
      draw(s);
      s.addEventListener("input", (e) => { if (e.target.matches("[data-time]")) r.time = e.target.value; if (e.target.matches("[data-label]")) r.label = e.target.value.slice(0, 40); });
      s.addEventListener("click", async (e) => {
        const d = e.target.closest("[data-d]")?.dataset.d;
        if (d === "all") { r.days = [0, 1, 2, 3, 4, 5, 6]; draw(s); }
        else if (d != null) { const i = Number(d); r.days = r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort(); draw(s); }
        if (e.target.closest("[data-save]")) {
          E.update((st) => { const i = st.reminders.findIndex((x) => x.id === r.id); if (i >= 0) st.reminders[i] = r; else st.reminders.push(r); });
          toast(existing ? "Rappel mis à jour" : "Nouveau rappel configuré");
          close(); done();
        }
        if (e.target.closest("[data-del]")) {
          close();
          if (await confirmDialog({ title: "Supprimer ce rappel ?", ok: "Supprimer", danger: true })) { E.update((st) => (st.reminders = st.reminders.filter((x) => x.id !== r.id))); toast("Rappel supprimé"); }
          done();
        }
      });
    },
  });
}
