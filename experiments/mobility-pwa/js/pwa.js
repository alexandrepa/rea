import { esc } from "./ui.js";

// Live capability report: what the native app uses vs. what this browser offers.
export function pwaScreen(root) {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent);
  const caps = [
    ["Installation écran d'accueil", standalone ? "ok" : "partial", standalone ? "Installée" : ios ? "Partager → Sur l'écran d'accueil" : "Menu du navigateur → Installer", "Store natif"],
    ["Hors-ligne (service worker)", "serviceWorker" in navigator ? "ok" : "ko", "Cache de l'app shell", "Natif"],
    ["Capteur d'orientation", "DeviceOrientationEvent" in window ? (typeof DeviceOrientationEvent.requestPermission === "function" ? "partial" : "ok") : "ko", typeof DeviceOrientationEvent?.requestPermission === "function" ? "Permission requise à chaque session (iOS)" : "deviceorientation", "Non utilisé : le test est un questionnaire"],
    ["Boussole absolue", "ondeviceorientationabsolute" in window || ios ? "partial" : "ko", "Disponible selon l'appareil ; sinon orientation relative", "Non utilisé : le test est un questionnaire"],
    ["Écran toujours allumé", "wakeLock" in navigator ? "ok" : "ko", "Screen Wake Lock API", "Lecteur"],
    ["Vibrations", "vibrate" in navigator ? "ok" : "ko", ios ? "Non supporté par Safari" : "navigator.vibrate", "Retours haptiques"],
    ["Synthèse vocale", "speechSynthesis" in window ? "ok" : "ko", "Voix du système", "Coach vocal"],
    ["Notifications", "Notification" in window ? "partial" : "ko", "Seulement app ouverte sans serveur push ; iOS : installée uniquement", "Rappels programmés"],
    ["Partage de fichiers", navigator.canShare?.({ files: [new File([""], "a.png", { type: "image/png" })] }) ? "ok" : "partial", "Web Share API niveau 2", "Partage du score"],
    ["Stockage persistant", navigator.storage?.persist ? "partial" : "ko", "localStorage, peut être purgé (iOS : 7 jours sans visite)", "Base locale"],
    ["Achats intégrés", "ko", "Pas d'accès aux achats des stores", "Abonnement"],
    ["Santé (Health Connect / Apple Santé)", "ko", "Aucune API web", "Synchronisation santé"],
    ["Montre connectée", "ko", "Pas d'API pour les apps compagnons", "App montre"],
    ["Image dans l'image", "pictureInPictureEnabled" in document ? "partial" : "ko", "Vidéo uniquement", "Lecteur en PiP"],
    ["Diffusion TV (Cast)", "ko", "Remote Playback API limitée", "Cast"],
  ];
  const label = { ok: "✓ Oui", partial: "◐ Partiel", ko: "✕ Non" };
  root.innerHTML = `<div class="screen">
    <div class="topbar"><button class="iconbtn" data-a="back">‹</button><div class="title">Capacités et limites PWA</div><span style="width:40px"></span></div>
    <p class="muted small">Détecté en direct sur ce navigateur. Colonne de droite : la fonction équivalente dans l'app native étudiée.</p>
    <div class="card">${caps.map(([n, s, d, nat]) => `<div class="pwa-cap"><div class="grow"><b>${esc(n)}</b><div class="small muted">${esc(d)}</div><div class="xs muted" style="margin-top:2px">Natif : ${esc(nat)}</div></div><div class="${s}" style="white-space:nowrap">${label[s]}</div></div>`).join("")}</div>
    <button class="btn sec" style="margin-top:14px" data-a="persist">Demander le stockage persistant</button>
    <p class="small muted" data-out></p>
  </div>`;
  root.onclick = async (e) => {
    const a = e.target.closest("[data-a]")?.dataset.a;
    if (a === "back") history.back();
    if (a === "persist") {
      const ok = await navigator.storage?.persist?.();
      root.querySelector("[data-out]").textContent = ok ? "Stockage persistant accordé." : "Refusé ou non supporté par ce navigateur.";
    }
  };
}
