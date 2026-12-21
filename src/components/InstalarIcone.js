"use client";

import { useEffect, useState } from "react";

/* Botão para pôr o ícone da SURAMEL na tela inicial do celular
   (pedido de Pai Luiz, 21 dez 2026). No Android/Chrome, quando o
   navegador oferece a instalação, o botão chama essa oferta direto.
   No iPhone (e quando a oferta não vem), mostra o caminho com as
   palavras da tela. Some quando o site já está aberto pelo ícone. */
export default function InstalarIcone() {
  const [oferta, setOferta] = useState(null);
  const [mostrarPassos, setMostrarPassos] = useState(false);
  const [jaInstalado, setJaInstalado] = useState(false);

  useEffect(() => {
    if (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone
    ) {
      setJaInstalado(true);
      return;
    }
    // Service worker mínimo (só rede, sem guardar cópia de página):
    // é o que o Chrome pede para oferecer "instalar" o ícone.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const aoOferecer = (evento) => {
      evento.preventDefault();
      setOferta(evento);
    };
    window.addEventListener("beforeinstallprompt", aoOferecer);
    return () => window.removeEventListener("beforeinstallprompt", aoOferecer);
  }, []);

  if (jaInstalado) return null;

  async function aoClicar() {
    if (oferta) {
      oferta.prompt();
      const escolha = await oferta.userChoice.catch(() => null);
      if (escolha && escolha.outcome === "accepted") {
        setJaInstalado(true);
        return;
      }
      setOferta(null);
    }
    setMostrarPassos((v) => !v);
  }

  return (
    <div className="instalar">
      <button type="button" className="botao" onClick={aoClicar}>
        📱 Pôr o ícone da SURAMEL neste celular
      </button>
      {mostrarPassos && (
        <div className="passos">
          <p>
            <strong>No Android:</strong> toque nos três pontinhos do
            navegador (⋮, no canto de cima) e depois em{" "}
            <strong>Adicionar à tela inicial</strong> ou{" "}
            <strong>Instalar aplicativo</strong>. Confirme em{" "}
            <strong>Adicionar</strong>.
          </p>
          <p>
            <strong>No iPhone:</strong> toque no botão de compartilhar
            (o quadradinho com a seta para cima) e depois em{" "}
            <strong>Adicionar à Tela de Início</strong>. Confirme em{" "}
            <strong>Adicionar</strong>.
          </p>
          <p>
            O ícone dourado da SURAMEL fica na tela do celular, junto dos
            outros aplicativos — um toque e a Casa abre.
          </p>
        </div>
      )}
    </div>
  );
}
