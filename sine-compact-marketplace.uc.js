(() => {
  const ITEMS_PER_PAGE = 6;
  let currentPage = 0;

  function parseTitleAndVersion(rawText) {
    const text = (rawText || "").trim();
    const match = text.match(/^(.*?)\s*\((v?[^()\s]+)\)\s*$/i);
    if (match) {
      return {
        title: match[1].trim(),
        version: match[2].startsWith("v") || match[2].startsWith("V")
          ? match[2]
          : `v${match[2]}`,
      };
    }
    return { title: text, version: "—" };
  }

  function enhanceCard(card) {
    if (!card || card.dataset.scmEnhanced === "1") return;

    const titleEl = card.querySelector(".sineMarketplaceItemTitle");
    if (titleEl) {
      const { title, version } = parseTitleAndVersion(titleEl.textContent);
      titleEl.textContent = title;
      titleEl.title = title;
      card.dataset.scmVersion = version;
    }

    const descEl = card.querySelector(".sineMarketplaceItemDescription");
    if (descEl) {
      descEl.title = (descEl.textContent || "").trim();
    }

    const repoLink = card.querySelector(".sineItemPreferenceDialog a[href]");
    const repoUrl = repoLink ? repoLink.getAttribute("href") : "";

    let btnContainer = card.querySelector(".sineMarketplaceButtonContainer");
    if (!btnContainer) {
      btnContainer = card.ownerDocument.createElement("div");
      btnContainer.className = "sineMarketplaceButtonContainer scm-action-bar";
      card.appendChild(btnContainer);
    } else {
      btnContainer.classList.add("scm-action-bar");
    }

    const installBtn = btnContainer.querySelector(".sineMarketplaceItemButton");
    const openBtn = btnContainer.querySelector(".sineMarketplaceOpenButton");
    if (openBtn) {
      openBtn.style.display = "none";
    }

    // 1. Disabled Version button
    const versionBtn = card.ownerDocument.createElement("button");
    versionBtn.type = "button";
    versionBtn.className = "scm-version-btn";
    versionBtn.disabled = true;
    versionBtn.setAttribute("disabled", "true");
    versionBtn.textContent = card.dataset.scmVersion || "—";

    // 2. Store button (opens mod repository/store link)
    const storeBtn = card.ownerDocument.createElement("button");
    storeBtn.type = "button";
    storeBtn.className = "scm-store-btn";
    storeBtn.textContent = "Store";
    if (repoUrl) {
      storeBtn.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        window.open(repoUrl, "_blank", "noopener,noreferrer");
      });
    } else {
      storeBtn.disabled = true;
    }

    // Clear and re-order: Version, Store, Install
    while (btnContainer.firstChild) {
      btnContainer.removeChild(btnContainer.firstChild);
    }
    btnContainer.appendChild(versionBtn);
    btnContainer.appendChild(storeBtn);
    if (installBtn) {
      btnContainer.appendChild(installBtn);
    }

    card.dataset.scmEnhanced = "1";
  }

  function renderPagination(listEl, totalItems) {
    const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));
    if (currentPage >= totalPages) {
      currentPage = totalPages - 1;
    }

    const start = currentPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;

    const cards = Array.from(listEl.querySelectorAll(":scope > .sineInstallationItem"));
    cards.forEach((card, idx) => {
      enhanceCard(card);
      if (idx >= start && idx < end) {
        card.classList.remove("scm-hidden-page");
      } else {
        card.classList.add("scm-hidden-page");
      }
    });

    let pager = listEl.parentElement?.querySelector(".scm-pagination-bar");
    if (!pager && listEl.parentElement) {
      pager = listEl.ownerDocument.createElement("div");
      pager.className = "scm-pagination-bar";

      const prevBtn = listEl.ownerDocument.createElement("button");
      prevBtn.type = "button";
      prevBtn.className = "scm-prev-btn";
      prevBtn.textContent = "Prev";
      prevBtn.addEventListener("click", () => {
        if (currentPage > 0) {
          currentPage -= 1;
          applyLayout(listEl.ownerDocument);
        }
      });

      const indicator = listEl.ownerDocument.createElement("span");
      indicator.className = "scm-page-indicator";

      const nextBtn = listEl.ownerDocument.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "scm-next-btn";
      nextBtn.textContent = "Next";
      nextBtn.addEventListener("click", () => {
        const count = listEl.querySelectorAll(":scope > .sineInstallationItem").length;
        const maxPage = Math.max(0, Math.ceil(count / ITEMS_PER_PAGE) - 1);
        if (currentPage < maxPage) {
          currentPage += 1;
          applyLayout(listEl.ownerDocument);
        }
      });

      pager.appendChild(prevBtn);
      pager.appendChild(indicator);
      pager.appendChild(nextBtn);
      listEl.insertAdjacentElement("afterend", pager);
    }

    if (pager) {
      const prevBtn = pager.querySelector(".scm-prev-btn");
      const nextBtn = pager.querySelector(".scm-next-btn");
      const indicator = pager.querySelector(".scm-page-indicator");
      if (prevBtn) prevBtn.disabled = currentPage <= 0;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages - 1;
      if (indicator) indicator.textContent = `Page ${currentPage + 1} / ${totalPages}`;
    }
  }

  function applyLayout(doc) {
    if (!doc) return;
    const listEl = doc.getElementById("sineInstallationList");
    if (!listEl) return;

    listEl.classList.add("scm-grid");
    const cards = listEl.querySelectorAll(":scope > .sineInstallationItem");
    renderPagination(listEl, cards.length);
  }

  function init() {
    applyLayout(document);

    const observer = new MutationObserver(() => {
      applyLayout(document);
    });

    observer.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
