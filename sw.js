/* Trading calcio: tiene sul telefono solo i file dell'app, così si apre anche senza rete.
   - La pagina si chiede sempre prima alla rete (al massimo 4 secondi): le versioni nuove arrivano da sole alla riapertura.
   - Quote, operazioni e accesso non passano mai di qui: un dato vecchio non deve sembrare di adesso.
   Se cambiano icone o manifest, aumentare il numero in CASSETTO. */
const CASSETTO = "trading-1";
const FILE = ["./", "manifest.webmanifest", "icone/icona-192.png", "icone/icona-512.png", "icone/icona-piena-512.png", "icone/icona-180.png"];

self.addEventListener("install", e => e.waitUntil(
  caches.open(CASSETTO).then(c => c.addAll(FILE.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(nomi => Promise.all(nomi.filter(n => n.startsWith("trading-") && n !== CASSETTO).map(n => caches.delete(n))))
    .then(() => self.clients.claim())));

async function pagina(evento) {
  const c = await caches.open(CASSETTO);
  const rete = fetch(evento.request, {cache: "no-cache"}).then(async r => { if (r.ok) await c.put("./", r.clone()); return r; });
  evento.waitUntil(rete.catch(() => {}));
  const lenta = new Promise(fatto => setTimeout(fatto, 4000));
  const risposta = await Promise.race([rete.catch(() => null), lenta]);
  return (risposta && risposta.ok ? risposta : null) || await c.match("./") || rete;
}
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url), base = new URL("./", self.location).pathname;
  if (e.request.method !== "GET" || u.origin !== self.location.origin) return;   // database e caratteri: sempre diretti
  if (e.request.mode === "navigate") {
    if (u.pathname === base || u.pathname === base + "index.html") e.respondWith(pagina(e));
  } else if (FILE.slice(1).some(f => u.pathname === base + f)) {
    e.respondWith(caches.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request)));
  }
});
