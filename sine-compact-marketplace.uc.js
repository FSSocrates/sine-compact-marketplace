(() => {
  const ITEMS_PER_PAGE = 6;
  let currentPage = 0;

  function parseTitleAndVersion(rawText) {
    const text = (rawText || "").trim();
    const match = text.match(/^(.*?)\s*\(([^()]+)\)\s*$/);
    if (match) {
      const cleanTitle = match[1].trim();
      const rawVer = match[2].trim();
      const version = /^v/i.test(rawVer) ? rawVer : `v${rawVer}`;
      return { title: cleanTitle, version };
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

    const doc = card.ownerDocument;
    let btnContainer = card.querySelector(".sineMarketplaceButtonContainer");
    if (!btnContainer) {
      btnContainer = doc.createElement("div");
      btnContainer.className = "sineMarketplaceButtonContainer scm-action-bar";
      card.appendChild(btnContainer);
    } else {
      btnContainer.classList.add("scm-action-bar");
    }

    const installBtn = btnContainer.querySelector(".sineMarketplaceItemButton");
    if (installBtn) {
      installBtn.removeAttribute("data-l10n-id");
      if (!installBtn.textContent || !installBtn.textContent.trim()) {
        installBtn.textContent = "Install";
      }
    }

    const openBtn = btnContainer.querySelector(".sineMarketplaceOpenButton");
    if (openBtn) {
      openBtn.style.display = "none";
    }

    const versionBtn = doc.createElement("button");
    versionBtn.type = "button";
    versionBtn.className = "scm-version-btn";
    versionBtn.disabled = true;
    versionBtn.setAttribute("disabled", "true");
    versionBtn.textContent = card.dataset.scmVersion || "—";

    const storeBtn = doc.createElement("button");
    storeBtn.type = "button";
    storeBtn.className = "scm-store-btn";
    storeBtn.textContent = "Store";
    if (repoUrl) {
      storeBtn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        window.open(repoUrl, "_blank", "noopener,noreferrer");
      });
    } else {
      storeBtn.disabled = true;
    }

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

  function updateListInDocument(doc) {
    if (!doc || !doc.getElementById) return false;
    const listEl = doc.getElementById("sineInstallationList");
    if (!listEl) return false;

    listEl.classList.add("scm-grid");

    const cards = Array.from(listEl.children).filter((el) =>
      el.classList && el.classList.contains("sineInstallationItem")
    );

    cards.forEach(enhanceCard);

    const totalPages = Math.max(1, Math.ceil(cards.length / ITEMS_PER_PAGE));
    if (currentPage >= totalPages) {
      currentPage = totalPages - 1;
    }

    const start = currentPage * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;

    cards.forEach((card, idx) => {
      if (idx >= start && idx < end) {
        card.classList.remove("scm-hidden-page");
      } else {
        card.classList.add("scm-hidden-page");
      }
    });

    if (listEl.parentElement) {
      let pager = listEl.parentElement.querySelector(".scm-pagination-bar");
      if (!pager) {
        pager = doc.createElement("div");
        pager.className = "scm-pagination-bar";

        const prevBtn = doc.createElement("button");
        prevBtn.type = "button";
        prevBtn.className = "scm-prev-btn";
        prevBtn.textContent = "Prev";
        prevBtn.addEventListener("click", () => {
          if (currentPage > 0) {
            currentPage -= 1;
            scanAllDocuments();
          }
        });

        const pageLabel = doc.createElement("span");
        pageLabel.className = "scm-page-indicator";

        const nextBtn = doc.createElement("button");
        nextBtn.type = "button";
        nextBtn.className = "scm-next-btn";
        nextBtn.textContent = "Next";
        nextBtn.addEventListener("click", () => {
          const currentCards = Array.from(listEl.children).filter((el) =>
            el.classList && el.classList.contains("sineInstallationItem")
          );
          const maxPage = Math.max(0, Math.ceil(currentCards.length / ITEMS_PER_PAGE) - 1);
          if (currentPage < maxPage) {
            currentPage += 1;
            scanAllDocuments();
          }
        });

        pager.appendChild(prevBtn);
        pager.appendChild(pageLabel);
        pager.appendChild(nextBtn);
        listEl.insertAdjacentElement("afterend", pager);
      }

      const prevBtn = pager.querySelector(".scm-prev-btn");
      const nextBtn = pager.querySelector(".scm-next-btn");
      const pageLabel = pager.querySelector(".scm-page-indicator");
      if (prevBtn) prevBtn.disabled = currentPage <= 0;
      if (nextBtn) nextBtn.disabled = currentPage >= totalPages - 1;
      if (pageLabel) pageLabel.textContent = `Page ${currentPage + 1} / ${totalPages}`;
    }

    return true;
  }

  function scanAllDocuments(rootDoc = document) {
    updateListInDocument(rootDoc);
    const frames = rootDoc.querySelectorAll ? rootDoc.querySelectorAll("iframe, browser") : [];
    frames.forEach((frame) => {
      try {
        if (frame.contentDocument) {
          scanAllDocuments(frame.contentDocument);
        }
      } catch (_) {}
    });
  }

  function startObserver() {
    scanAllDocuments(document);
    const observer = new MutationObserver(() => {
      scanAllDocuments(document);
    });
    observer.observe(document.documentElement || document.body, {
      childList: true,
      subtree: true,
    });
    setInterval(() => scanAllDocuments(document), 1000);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", startObserver, { once: true });
  } else {
    startObserver();
  }
})();
