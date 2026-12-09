import { ZONES, exById, TOOLS, zoneLabel } from "./data.js";

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export const fmtMin = (sec) => `${Math.max(1, Math.round(sec / 60))} min`;
export const fmtClock = (sec) => {
  const s = Math.max(0, Math.ceil(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
export const fmtHours = (sec) => {
  const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60);
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
};
export const fmtDate = (t) => new Date(t).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

const ICONS = {
  home: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  lib: '<rect x="4" y="4" width="6" height="16" rx="1.5"/><rect x="12" y="4" width="8" height="7" rx="1.5"/><rect x="12" y="13" width="8" height="7" rx="1.5"/>',
  stats: '<path d="M5 20V11M12 20V5M19 20v-6"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/>',
};
export const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`;

// Simple stick figure whose highlighted limb depends on the main zone's group.
const GROUP_HUE = { dos: 160, tronc: 250, membres_sup: 210, membres_inf: 30 };
const ZONE_HUE = { cou: 190, hautdos: 170, milieudos: 155, basdos: 140, flanc: 265, pectoraux: 240, epaule: 220, bras: 205, coude: 200, avantbras: 195, poignet: 185, hanche: 30, fessiers: 15, cuisse: 330, quadriceps: 45, ischios: 285, genou: 60, jambe: 90, tibia: 100, mollet: 120, cheville: 135, pied: 150 };
export const hueFor = (zone) => ZONE_HUE[zone] ?? GROUP_HUE[zone] ?? 220;
export function figure(zone, cls = "") {
  const g = ZONES[zone]?.group;
  const on = (hit) => (hit ? "#fff" : "rgba(255,255,255,.45)");
  return `<svg class="${cls}" viewBox="0 0 60 80" fill="none" stroke-linecap="round" stroke-width="4">
    <circle cx="30" cy="10" r="6" stroke="${on(zone === "cou")}"/>
    <path d="M30 18v24" stroke="${on(g === "dos" || g === "tronc")}"/>
    <path d="M30 22 18 34 12 44M30 22l12 12 6 10" stroke="${on(g === "membres_sup")}"/>
    <path d="M30 42 20 58 18 74M30 42l10 16 2 16" stroke="${on(g === "membres_inf")}"/>
  </svg>`;
}

export function thumb(ex, { fav = false, size = 56 } = {}) {
  const z = ex.zones[0];
  const h = hueFor(z);
  return `<div class="thumb" style="width:${size}px;height:${size}px;background:linear-gradient(135deg,hsl(${h} 45% 32%),hsl(${h + 30} 40% 18%))">${figure(z)}${fav ? '<span class="fav">💙</span>' : ""}</div>`;
}

export function gradient(h) {
  return `background:radial-gradient(120% 90% at 80% 10%,hsl(${h} 60% 45%) 0%,hsl(${h + 25} 45% 22%) 45%,#0e1016 100%)`;
}

export const zoneList = (zones) => zones.map(zoneLabel).join(", ");
export const equipLabel = (k) => TOOLS[k]?.label ?? k;

export function exerciseRow(item, { fav = false, action = "", extra = "" } = {}) {
  const ex = exById(item.exId ?? item.id);
  if (!ex) return "";
  const sec = item.sec ?? ex.sec;
  return `<div class="item" ${action}>
    ${thumb(ex, { fav })}
    <div class="grow"><div style="font-weight:600">${esc(ex.name)}</div>
      <div class="meta"><span>⏱ ${ex.side ? `${sec} s / côté` : fmtMin(sec)}</span><span>${esc(zoneList(ex.zones.slice(0, 2)))}</span></div></div>
    ${extra}
  </div>`;
}

// ---------- Ring ----------
export function ring(pct, { size = 120, stroke = 10, color = "var(--accent)", label = "" } = {}) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="var(--card2)" stroke-width="${stroke}" fill="none"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" stroke="${color}" stroke-width="${stroke}" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - Math.min(1, pct))}" style="transition:stroke-dashoffset .6s"/>
  </svg><div class="lbl">${label}</div></div>`;
}

export const scoreColor = (s) => (s >= 70 ? "var(--ok)" : s >= 45 ? "var(--warn)" : "var(--bad)");

// ---------- Body map (front/back) ----------
// Tappable areas, close to the markers of the 2.0.5 body map (front: pectoraux,
// bras, avant-bras, hanche, poignet, quadriceps, tibia, cheville; back: épaule,
// haut/milieu/bas du dos, fessiers, ischios, mollet), plus a few extra zones.
const FRONT = [
  ["cou", '<rect x="44" y="26" width="12" height="8" rx="3"/>'],
  ["epaule", '<ellipse cx="27" cy="42" rx="8" ry="7"/><ellipse cx="73" cy="42" rx="8" ry="7"/>'],
  ["pectoraux", '<rect x="36" y="38" width="28" height="16" rx="7"/>'],
  ["flanc", '<rect x="30" y="58" width="8" height="22" rx="4"/><rect x="62" y="58" width="8" height="22" rx="4"/>'],
  ["bras", '<rect x="15" y="50" width="10" height="16" rx="5"/><rect x="75" y="50" width="10" height="16" rx="5"/>'],
  ["avantbras", '<rect x="15" y="68" width="10" height="14" rx="5"/><rect x="75" y="68" width="10" height="14" rx="5"/>'],
  ["poignet", '<rect x="15" y="84" width="10" height="10" rx="4"/><rect x="75" y="84" width="10" height="10" rx="4"/>'],
  ["hanche", '<rect x="35" y="86" width="30" height="14" rx="7"/>'],
  ["quadriceps", '<rect x="33" y="104" width="11" height="36" rx="5"/><rect x="56" y="104" width="11" height="36" rx="5"/>'],
  ["cuisse", '<path d="M45 104h10l-2 30h-6z"/>'],
  ["genou", '<circle cx="39" cy="146" r="6"/><circle cx="61" cy="146" r="6"/>'],
  ["tibia", '<rect x="34" y="156" width="10" height="26" rx="5"/><rect x="56" y="156" width="10" height="26" rx="5"/>'],
  ["cheville", '<rect x="34" y="185" width="10" height="7" rx="3"/><rect x="56" y="185" width="10" height="7" rx="3"/>'],
  ["pied", '<rect x="31" y="193" width="15" height="6" rx="3"/><rect x="54" y="193" width="15" height="6" rx="3"/>'],
];
const BACK = [
  ["cou", '<rect x="44" y="26" width="12" height="8" rx="3"/>'],
  ["epaule", '<ellipse cx="27" cy="42" rx="8" ry="7"/><ellipse cx="73" cy="42" rx="8" ry="7"/>'],
  ["hautdos", '<rect x="38" y="37" width="24" height="12" rx="5"/>'],
  ["milieudos", '<rect x="38" y="51" width="24" height="12" rx="5"/>'],
  ["basdos", '<rect x="38" y="65" width="24" height="16" rx="6"/>'],
  ["coude", '<circle cx="20" cy="67" r="5"/><circle cx="80" cy="67" r="5"/>'],
  ["fessiers", '<rect x="35" y="86" width="30" height="18" rx="8"/>'],
  ["ischios", '<rect x="33" y="106" width="12" height="34" rx="6"/><rect x="55" y="106" width="12" height="34" rx="6"/>'],
  ["mollet", '<rect x="34" y="154" width="10" height="28" rx="5"/><rect x="56" y="154" width="10" height="28" rx="5"/>'],
  ["cheville", '<rect x="34" y="185" width="10" height="8" rx="3"/><rect x="56" y="185" width="10" height="8" rx="3"/>'],
];
const SILHOUETTE = '<circle class="base" cx="50" cy="14" r="11"/><rect class="base" x="28" y="34" width="44" height="72" rx="14"/><rect class="base" x="14" y="38" width="12" height="58" rx="6"/><rect class="base" x="74" y="38" width="12" height="58" rx="6"/><rect class="base" x="32" y="100" width="15" height="98" rx="7"/><rect class="base" x="53" y="100" width="15" height="98" rx="7"/>';
export function bodyMap(selected) {
  const part = (list) => list.map(([z, d]) => `<g class="z ${selected.includes(z) ? "on" : ""}" data-zone="${z}"><title>${ZONES[z].label}</title>${d}</g>`).join("");
  return `<div class="bodymap">
    <div class="center"><svg viewBox="0 0 100 205">${SILHOUETTE}${part(FRONT)}</svg><div class="xs muted">Face</div></div>
    <div class="center"><svg viewBox="0 0 100 205">${SILHOUETTE}${part(BACK)}</svg><div class="xs muted">Dos</div></div>
  </div>`;
}

// ---------- Sheets, dialogs, toasts ----------
export function sheet(html, { center = false, onMount, dismissable = true } = {}) {
  const el = document.createElement("div");
  el.className = `backdrop${center ? " center" : ""}`;
  el.innerHTML = `<div class="sheet">${center ? "" : '<div class="grab"></div>'}${html}</div>`;
  const close = () => el.remove();
  if (dismissable) el.addEventListener("click", (e) => e.target === el && close());
  document.body.append(el);
  onMount?.(el.firstElementChild, close);
  return close;
}

export function confirmDialog({ title, text = "", ok = "Confirmer", cancel = "Annuler", danger = false }) {
  return new Promise((resolve) => {
    sheet(
      `<div class="col center" style="gap:14px"><h2>${esc(title)}</h2>${text ? `<p class="muted" style="margin:0">${esc(text)}</p>` : ""}
       <button class="btn ${danger ? "danger" : ""}" data-r="1">${esc(ok)}</button><button class="btn ghost" data-r="0">${esc(cancel)}</button></div>`,
      {
        center: true,
        onMount: (s, close) => s.addEventListener("click", (e) => {
          const b = e.target.closest("[data-r]");
          if (b) { close(); resolve(b.dataset.r === "1"); }
        }),
      },
    );
  });
}

export function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2200);
}

export function confetti() {
  const c = document.createElement("canvas");
  c.className = "confetti";
  c.width = innerWidth; c.height = innerHeight;
  document.body.append(c);
  const ctx = c.getContext("2d");
  const parts = Array.from({ length: 120 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, v: 2 + Math.random() * 4, r: Math.random() * 6, h: Math.random() * 360, a: Math.random() * 6 }));
  let f = 0;
  (function tick() {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of parts) {
      p.y += p.v; p.a += 0.1;
      ctx.fillStyle = `hsl(${p.h} 80% 60%)`;
      ctx.fillRect(p.x + Math.sin(p.a) * 10, p.y, 4 + p.r, 8);
    }
    if (++f < 160) requestAnimationFrame(tick); else c.remove();
  })();
}

export function haptic(pattern = 15) {
  try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
}
