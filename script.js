(() => {
  const statusBanner = document.getElementById("catalogue-status");
  const loadingPanel = document.getElementById("catalogue-loading");
  const errorPanel = document.getElementById("catalogue-error");
  const errorDetail = document.getElementById("catalogue-error-detail");
  const emptyPanel = document.getElementById("catalogue-empty");
  const emptyDetail = document.getElementById("catalogue-empty-detail");

  let activeCategory = "all";
  let isPassiveVoice = true;

  function announceStatus(message) {
    statusBanner.hidden = false;
    statusBanner.textContent = "";
    requestAnimationFrame(() => {
      statusBanner.textContent = message;
    });
  }

  function setupMobileMenu() {
    const menuBtn = document.getElementById("mobile-menu-btn");
    const drawer = document.getElementById("mobile-nav-drawer");

    function closeMenu(returnFocus) {
      menuBtn.setAttribute("aria-expanded", "false");
      drawer.hidden = true;
      if (returnFocus) menuBtn.focus();
    }

    menuBtn.addEventListener("click", () => {
      const expanded = menuBtn.getAttribute("aria-expanded") === "true";
      menuBtn.setAttribute("aria-expanded", String(!expanded));
      drawer.hidden = expanded;
    });

    drawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => closeMenu(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !drawer.hidden) {
        closeMenu(true);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth >= 820 && !drawer.hidden) {
        closeMenu(false);
      }
    });
  }

  function setupVoiceLab() {
    const tabs = Array.from(document.querySelectorAll(".tense-tab"));
    const panels = Array.from(document.querySelectorAll(".tense-panel"));
    const voiceToggle = document.getElementById("voice-toggle");
    const modeLabel = document.getElementById("voice-mode-label");

    function syncVoiceBoxes() {
      voiceToggle.setAttribute("aria-checked", String(isPassiveVoice));
      modeLabel.textContent = isPassiveVoice ? "Mode: Passive Voice" : "Mode: Active Voice";

      document.querySelectorAll(".workbench-example-box").forEach((box) => {
        const isPassiveBox = box.dataset.voice === "passive";
        box.hidden = isPassiveVoice ? !isPassiveBox : isPassiveBox;
      });
    }

    function selectTab(tab, moveFocus) {
      const targetPanelId = tab.dataset.panel;

      tabs.forEach((item) => {
        const selected = item === tab;
        item.setAttribute("aria-selected", String(selected));
        item.tabIndex = selected ? 0 : -1;
      });

      panels.forEach((panel) => {
        panel.hidden = panel.id !== targetPanelId;
      });

      if (moveFocus) tab.focus();
    }

    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => selectTab(tab, false));

      tab.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowRight") {
          event.preventDefault();
          selectTab(tabs[(index + 1) % tabs.length], true);
        } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
          event.preventDefault();
          selectTab(tabs[(index - 1 + tabs.length) % tabs.length], true);
        } else if (event.key === "Home") {
          event.preventDefault();
          selectTab(tabs[0], true);
        } else if (event.key === "End") {
          event.preventDefault();
          selectTab(tabs[tabs.length - 1], true);
        }
      });
    });

    voiceToggle.addEventListener("click", () => {
      isPassiveVoice = !isPassiveVoice;
      syncVoiceBoxes();
    });

    syncVoiceBoxes();
  }

  function setupCatalogueFilters() {
    const filterButtons = Array.from(document.querySelectorAll(".filter-btn"));
    const searchInput = document.getElementById("module-search");
    const moduleEntries = Array.from(document.querySelectorAll(".module-entry"));
    const resetBtn = document.getElementById("reset-filters-btn");
    const dismissErrorBtn = document.getElementById("dismiss-error-btn");

    function updateVisibleModules() {
      const query = searchInput.value.trim().toLowerCase();
      let visibleCount = 0;

      moduleEntries.forEach((entry) => {
        const matchesCategory =
          activeCategory === "all" || entry.dataset.category === activeCategory;
        const matchesQuery =
          query === "" || entry.textContent.toLowerCase().includes(query);
        const visible = matchesCategory && matchesQuery;

        entry.hidden = !visible;
        if (visible) visibleCount += 1;
      });

      if (visibleCount === 0) {
        emptyDetail.textContent = query
          ? `No modules matched "${searchInput.value.trim()}". Clear the search box or switch back to All 7.`
          : "No modules matched the selected filter. Switch back to All 7 to view every semester topic.";
        emptyPanel.hidden = false;
      } else {
        emptyPanel.hidden = true;
      }
    }

    filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        activeCategory = btn.dataset.filter;
        filterButtons.forEach((item) => {
          const active = item === btn;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        updateVisibleModules();
        announceStatus(`Showing filter: ${btn.textContent.trim()}.`);
      });
    });

    searchInput.addEventListener("input", updateVisibleModules);

    resetBtn.addEventListener("click", () => {
      activeCategory = "all";
      searchInput.value = "";
      filterButtons.forEach((item) => {
        const isAll = item.dataset.filter === "all";
        item.classList.toggle("is-active", isAll);
        item.setAttribute("aria-pressed", String(isAll));
      });
      updateVisibleModules();
      searchInput.focus();
      announceStatus("Filters cleared. All 7 course modules are visible.");
    });

    dismissErrorBtn.addEventListener("click", () => {
      errorPanel.hidden = true;
    });
  }

  function setupImageFallbacks() {
    const missingSources = [];

    document.querySelectorAll(".portfolio-img").forEach((img) => {
      function handleBrokenImage() {
        const frame = img.closest(".media-frame");
        const src = img.getAttribute("src") || "unknown image";
        if (!frame || frame.classList.contains("is-broken")) return;

        frame.classList.add("is-broken");
        img.hidden = true;

        const caption = document.createElement("p");
        caption.className = "media-error-caption";
        caption.textContent = `Could not load ${src}. Place the file in images/ or update index.html.`;
        frame.appendChild(caption);

        missingSources.push(src);
        errorDetail.textContent = `Could not load: ${missingSources.join(", ")}. Check that the file exists inside the images/ folder and matches the src path in index.html.`;
        errorPanel.hidden = false;
      }

      img.addEventListener("error", handleBrokenImage);
      if (img.loading !== "lazy" && img.complete && img.naturalWidth === 0) {
        handleBrokenImage();
      }
    });
  }

  function setupScrollReveal() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!("IntersectionObserver" in window)) return;

    const targets = document.querySelectorAll(
      ".paper-spread, .voice-band, .module-entry, .closing-spread"
    );
    targets.forEach((el) => el.classList.add("reveal-ready"));

    function revealElementTree(container) {
      if (!container) return;
      if (container.classList.contains("reveal-ready")) {
        container.classList.add("is-visible");
      }
      container.querySelectorAll(".reveal-ready").forEach((child) => {
        child.classList.add("is-visible");
      });
    }

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: "0px 0px -2% 0px" }
    );

    targets.forEach((el) => observer.observe(el));

    document.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("href").slice(1);
        if (!id) return;
        revealElementTree(document.getElementById(id));
      });
    });

    window.addEventListener("hashchange", () => {
      const id = window.location.hash.slice(1);
      if (id) revealElementTree(document.getElementById(id));
    });
  }

  function init() {
    loadingPanel.hidden = false;
    setupMobileMenu();
    setupVoiceLab();
    setupCatalogueFilters();
    setupImageFallbacks();
    setupScrollReveal();
    loadingPanel.hidden = true;
  }

  init();
})();
