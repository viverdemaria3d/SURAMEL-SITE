/* Service worker mínimo da SURAMEL: existe para o celular oferecer o
   ícone na tela inicial. Não guarda cópia de página nenhuma — tudo vem
   da rede, sempre fresco (a Sala dos filhos nunca mostra tela velha). */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (evento) => evento.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (evento) => {
  evento.respondWith(fetch(evento.request));
});
