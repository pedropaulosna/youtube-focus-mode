/**
 * YouTube Focus Mode
 * Injeta uma mensagem limpa na home, esconde Shorts dos resultados,
 * e lida com navegação SPA do YouTube.
 */

(function () {
  "use strict";

  const FOCUS_MSG_ID = "yt-focus-home-message";

  function isHomePage() {
    return (
      location.pathname === "/" ||
      location.pathname === "/feed/subscriptions" ||
      location.pathname === "/feed/trending" ||
      location.pathname === "/feed/explore"
    );
  }

  function isSearchPage() {
    return location.pathname === "/results";
  }

  function isWatchPage() {
    return location.pathname === "/watch";
  }

  function injectHomeMessage() {
    if (document.getElementById(FOCUS_MSG_ID)) return;

    const container = document.querySelector("ytd-page-manager") || document.querySelector("#page-manager");
    if (!container) return;

    const msg = document.createElement("div");
    msg.id = FOCUS_MSG_ID;
    msg.innerHTML = `
      <h2>🎯 Focus Mode ativo</h2>
      <p>Use a barra de busca acima para encontrar o que precisa.</p>
      <p style="margin-top: 1rem;"><kbd>/</kbd> para focar na busca</p>
    `;
    container.prepend(msg);
  }

  function removeHomeMessage() {
    const msg = document.getElementById(FOCUS_MSG_ID);
    if (msg) msg.remove();
  }

  /**
   * Esconde TUDO que é Short nos resultados de busca.
   * Ataca em 3 frentes:
   * 1. ytd-video-renderer individuais com link /shorts/
   * 2. ytd-reel-item-renderer (thumbnails de Shorts)
   * 3. ytd-shelf-renderer que contenham qualquer Short dentro
   *    (o YouTube agrupa Shorts em shelves temáticos tipo "Copa do Mundo")
   */
  function hideShortsInSearch() {
    if (!isSearchPage()) return;

    // 1. Vídeos individuais que são Shorts
    document.querySelectorAll("ytd-video-renderer").forEach((el) => {
      if (el.querySelector('a[href*="/shorts/"]')) {
        el.style.display = "none";
      }
    });

    // 2. Reel items soltos
    document.querySelectorAll("ytd-reel-item-renderer").forEach((el) => {
      el.style.display = "none";
    });

    // 3. Shelves inteiros que contenham Shorts
    document.querySelectorAll("ytd-shelf-renderer").forEach((shelf) => {
      const hasShorts =
        shelf.querySelector('a[href*="/shorts/"]') ||
        shelf.querySelector("ytd-reel-item-renderer") ||
        shelf.querySelector('[overlay-style="SHORTS"]');
      if (hasShorts) {
        shelf.style.display = "none";
      }
    });

    // 4. Seção "Shorts" explícita
    document.querySelectorAll("ytd-reel-shelf-renderer").forEach((el) => {
      el.style.display = "none";
    });
  }

  function handleNavigation() {
    if (isHomePage()) {
      injectHomeMessage();
    } else {
      removeHomeMessage();
    }

    // Esconder Shorts nos resultados após navegação
    if (isSearchPage()) {
      // Rodar com delay para esperar o DOM renderizar
      setTimeout(hideShortsInSearch, 500);
      setTimeout(hideShortsInSearch, 1500);
      setTimeout(hideShortsInSearch, 3000);
    }
  }

  // Rodar assim que possível
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", handleNavigation);
  } else {
    handleNavigation();
  }

  // YouTube é SPA — escutar mudanças de navegação
  window.addEventListener("yt-navigate-finish", handleNavigation);

  // Fallback: observar mudanças na URL via popstate
  window.addEventListener("popstate", handleNavigation);

  // Observer para:
  // 1. Injetar mensagem na home quando DOM estiver pronto
  // 2. Esconder Shorts conforme resultados de busca carregam (scroll infinito)
  const observer = new MutationObserver(() => {
    if (isHomePage() && !document.getElementById(FOCUS_MSG_ID)) {
      injectHomeMessage();
    }
    if (isSearchPage()) {
      hideShortsInSearch();
    }
  });

  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
})();
