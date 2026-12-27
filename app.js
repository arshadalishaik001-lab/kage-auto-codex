/**
 * KAGE // AUTO — Interactive Application Engine
 * Handles curated encyclopedia filtering, spec modals, side-by-side comparison,
 * lazy Wikipedia photography enrichment, smooth reveals, KPI counters,
 * and live Global Vehicle Registry / VIN Decoder powered by NHTSA vPIC API.
 */

(function () {
  const CARS = window.KAGE_CARS || [];
  const PAGE_SIZE = 18;
  const USD_TO_INR = 84; // approximate conversion for reference display

  const state = {
    category: "All",
    make: "All",
    fuel: "All",
    sort: "hp-desc",
    query: "",
    shown: PAGE_SIZE,
    compareIds: [],
    wikiCache: new Map()
  };

  // Spotlight flagship selection
  const SPOTLIGHT_IDS = [
    "bugatti-tourbillon",
    "koenigsegg-jesko-absolut",
    "ferrari-f80",
    "porsche-911-gt3-rs",
    "rimac-nevera",
    "nissan-skyline-r34-gtr"
  ];

  // ---------- Helpers ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function formatUSD(n) {
    if (n >= 1000000) return `$${(n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 2)}M`;
    return `$${n.toLocaleString("en-US")}`;
  }

  function formatINR(usd) {
    const inr = usd * USD_TO_INR;
    if (inr >= 10000000) return `≈ ₹${(inr / 10000000).toFixed(2)} Cr`;
    if (inr >= 100000) return `≈ ₹${(inr / 100000).toFixed(1)} L`;
    return `≈ ₹${Math.round(inr).toLocaleString("en-IN")}`;
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // ---------- Scroll Progress & Nav ----------
  const navEl = $("#site-nav");
  const progressEl = $("#scroll-progress");

  function onScroll() {
    const y = window.scrollY || 0;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressEl) progressEl.style.width = `${Math.min(100, (y / max) * 100)}%`;
    if (navEl) navEl.classList.toggle("scrolled", y > 24);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ---------- IntersectionObserver Reveals ----------
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.02, rootMargin: "0px 0px 80px 0px" }
  );
  $$(".reveal").forEach((el) => revealObserver.observe(el));

  // ---------- Animated KPI Counters ----------
  function animateCounter(el) {
    const target = Number(el.dataset.target || 0);
    const suffix = el.dataset.suffix || "";
    const prefix = el.dataset.prefix || "";
    const decimals = Number(el.dataset.decimals || 0);
    const dur = 1200;
    const start = performance.now();

    function step(now) {
      const p = Math.min(1, (now - start) / dur);
      const ease = 1 - Math.pow(1 - p, 4);
      const val = target * ease;
      el.innerHTML = `${prefix}${decimals ? val.toFixed(decimals) : Math.round(val).toLocaleString("en-US")}<span>${suffix}</span>`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  const counterObs = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          animateCounter(e.target);
          counterObs.unobserve(e.target);
        }
      });
    },
    { threshold: 0.4 }
  );
  $$("[data-counter]").forEach((el) => counterObs.observe(el));

  // ---------- Populate Hero Stats & Marquee ----------
  const uniqueMakes = Array.from(new Set(CARS.map((c) => c.make))).sort();
  const maxHp = Math.max(...CARS.map((c) => c.hp));
  const maxSpeed = Math.max(...CARS.map((c) => c.topSpeedKmh));

  const heroTotal = $("#metric-total-cars");
  if (heroTotal) heroTotal.dataset.target = String(CARS.length);
  const heroMakes = $("#metric-total-makes");
  if (heroMakes) heroMakes.dataset.target = String(uniqueMakes.length);
  const heroSpeed = $("#metric-top-speed");
  if (heroSpeed) heroSpeed.dataset.target = String(maxSpeed);
  const heroHp = $("#metric-max-hp");
  if (heroHp) heroHp.dataset.target = String(maxHp);

  const marqueeTrack = $("#marquee-track");
  if (marqueeTrack) {
    const items = [...uniqueMakes, ...uniqueMakes];
    marqueeTrack.innerHTML = items.map((m) => `<span class="marquee-item">${escapeHTML(m)}</span>`).join("");
  }

  // ---------- Wikipedia Real Photo Enrichment (Lazy + Cached + Graceful Fallback) ----------
  const photoQueueObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          photoQueueObserver.unobserve(img);
          const title = img.dataset.wiki;
          if (title) loadWikiPhoto(title, img);
        }
      });
    },
    { rootMargin: "220px" }
  );

  async function fetchWikiThumb(title) {
    if (state.wikiCache.has(title)) return state.wikiCache.get(title);
    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
    try {
      const res = await fetch(url, { mode: "cors" });
      if (!res.ok) {
        state.wikiCache.set(title, null);
        return null;
      }
      const data = await res.json();
      const src = (data.thumbnail && data.thumbnail.source) || (data.originalimage && data.originalimage.source) || null;
      state.wikiCache.set(title, src);
      return src;
    } catch {
      state.wikiCache.set(title, null);
      return null;
    }
  }

  async function loadWikiPhoto(title, imgEl) {
    const src = await fetchWikiThumb(title);
    if (!src) return;
    imgEl.onload = () => imgEl.classList.add("loaded");
    imgEl.src = src;
  }

  // ---------- Spotlight Showcase ----------
  function renderSpotlight() {
    const container = $("#spotlight-grid");
    if (!container) return;
    const picks = SPOTLIGHT_IDS.map((id) => CARS.find((c) => c.id === id)).filter(Boolean);

    container.innerHTML = picks
      .map(
        (car, idx) => `
      <article class="spotlight-card reveal reveal-delay-${idx % 3}" data-open-id="${escapeHTML(car.id)}">
        <div class="spotlight-visual">
          ${window.renderCarSilhouette(car.bodyStyle, car.color, "silhouette-svg")}
          <img class="car-photo" data-wiki="${escapeHTML(car.wikiTitle)}" alt="${escapeHTML(car.make + ' ' + car.model)}" loading="lazy" />
          <span class="spotlight-badge">${escapeHTML(car.category)} · ${car.year}</span>
        </div>
        <div class="spotlight-body">
          <div>
            <div class="spotlight-meta">
              <span>${escapeHTML(car.make)}</span>
              <span>${escapeHTML(car.country)}</span>
            </div>
            <h3 class="spotlight-title">${escapeHTML(car.model)}</h3>
          </div>
          <div class="spotlight-stats">
            <div>
              <div class="stat-mini-val">${car.hp.toLocaleString()} <span class="crimson">hp</span></div>
              <div class="stat-mini-lbl">Power</div>
            </div>
            <div>
              <div class="stat-mini-val">${car.zeroTo100}s</div>
              <div class="stat-mini-lbl">0–100 km/h</div>
            </div>
            <div>
              <div class="stat-mini-val">${car.topSpeedKmh}</div>
              <div class="stat-mini-lbl">km/h Top</div>
            </div>
          </div>
        </div>
      </article>`
      )
      .join("");

    $$(".spotlight-card", container).forEach((el) => {
      revealObserver.observe(el);
      el.addEventListener("click", () => openCarModal(el.dataset.openId));
    });
    $$("img[data-wiki]", container).forEach((img) => photoQueueObserver.observe(img));
  }

  // ---------- Populate Filters ----------
  const categories = ["All", "Hypercar", "Supercar", "JDM", "Electric", "Sedan", "Muscle", "SUV", "Luxury", "Hatch", "Pickup", "Everyday", "Classic"];
  const chipsContainer = $("#category-chips");
  if (chipsContainer) {
    chipsContainer.innerHTML = categories
      .map((cat) => `<button type="button" class="chip ${cat === "All" ? "active" : ""}" data-category="${escapeHTML(cat)}">${escapeHTML(cat)}</button>`)
      .join("");
    chipsContainer.addEventListener("click", (e) => {
      const btn = e.target.closest(".chip");
      if (!btn) return;
      state.category = btn.dataset.category;
      state.shown = PAGE_SIZE;
      $$(".chip", chipsContainer).forEach((c) => c.classList.toggle("active", c === btn));
      renderCars();
    });
  }

  const makeSelect = $("#filter-make");
  if (makeSelect) {
    makeSelect.innerHTML = `<option value="All">All Makes (${uniqueMakes.length})</option>` + uniqueMakes.map((m) => `<option value="${escapeHTML(m)}">${escapeHTML(m)}</option>`).join("");
    makeSelect.addEventListener("change", () => {
      state.make = makeSelect.value;
      state.shown = PAGE_SIZE;
      renderCars();
    });
  }

  const fuelSelect = $("#filter-fuel");
  if (fuelSelect) {
    const fuels = Array.from(new Set(CARS.map((c) => c.fuel))).sort();
    fuelSelect.innerHTML = `<option value="All">All Powertrains</option>` + fuels.map((f) => `<option value="${escapeHTML(f)}">${escapeHTML(f)}</option>`).join("");
    fuelSelect.addEventListener("change", () => {
      state.fuel = fuelSelect.value;
      state.shown = PAGE_SIZE;
      renderCars();
    });
  }

  const sortSelect = $("#filter-sort");
  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      state.sort = sortSelect.value;
      renderCars();
    });
  }

  const searchInput = $("#filter-search");
  if (searchInput) {
    let t;
    searchInput.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.query = searchInput.value.trim().toLowerCase();
        state.shown = PAGE_SIZE;
        renderCars();
      }, 120);
    });
  }

  $("#btn-reset-filters")?.addEventListener("click", () => {
    state.category = "All";
    state.make = "All";
    state.fuel = "All";
    state.sort = "hp-desc";
    state.query = "";
    state.shown = PAGE_SIZE;
    if (searchInput) searchInput.value = "";
    if (makeSelect) makeSelect.value = "All";
    if (fuelSelect) fuelSelect.value = "All";
    if (sortSelect) sortSelect.value = "hp-desc";
    $$(".chip", chipsContainer).forEach((c) => c.classList.toggle("active", c.dataset.category === "All"));
    renderCars();
  });

  function getFilteredCars() {
    const q = state.query;
    let list = CARS.filter((c) => {
      if (state.category !== "All" && c.category !== state.category) return false;
      if (state.make !== "All" && c.make !== state.make) return false;
      if (state.fuel !== "All" && c.fuel !== state.fuel) return false;
      if (q) {
        const hay = `${c.make} ${c.model} ${c.year} ${c.country} ${c.engine} ${c.category} ${c.fuel} ${c.drivetrain}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorters = {
      "hp-desc": (a, b) => b.hp - a.hp,
      "speed-desc": (a, b) => b.topSpeedKmh - a.topSpeedKmh,
      "accel-asc": (a, b) => a.zeroTo100 - b.zeroTo100,
      "pw-desc": (a, b) => b.powerToWeight - a.powerToWeight,
      "year-desc": (a, b) => b.year - a.year,
      "price-asc": (a, b) => a.priceUSD - b.priceUSD,
      "price-desc": (a, b) => b.priceUSD - a.priceUSD,
      "name-asc": (a, b) => `${a.make} ${a.model}`.localeCompare(`${b.make} ${b.model}`)
    };
    list.sort(sorters[state.sort] || sorters["hp-desc"]);
    return list;
  }

  function renderCars() {
    const grid = $("#car-grid");
    const countEl = $("#results-count");
    const loadWrap = $("#load-more-wrap");
    if (!grid) return;

    const filtered = getFilteredCars();
    if (countEl) {
      countEl.textContent = `Showing ${Math.min(state.shown, filtered.length)} of ${filtered.length} curated vehicles`;
    }

    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-state"><p style="font-size:18px;color:var(--ink);margin-bottom:8px;">No matching cars in the curated index.</p><p>Try clearing filters or scroll to the <strong>Global Vehicle Registry</strong> below to search every registered make &amp; model worldwide.</p></div>`;
      if (loadWrap) loadWrap.style.display = "none";
      return;
    }

    const slice = filtered.slice(0, state.shown);
    grid.innerHTML = slice
      .map((car, i) => {
        const selected = state.compareIds.includes(car.id);
        return `
        <article class="car-card" style="animation-delay:${Math.min(i, 11) * 0.028}s">
          <div class="car-visual" data-open-id="${escapeHTML(car.id)}">
            ${window.renderCarSilhouette(car.bodyStyle, car.color, "silhouette-svg")}
            <img class="car-photo" data-wiki="${escapeHTML(car.wikiTitle)}" alt="${escapeHTML(car.make + ' ' + car.model)}" loading="lazy" />
            <div class="car-top-tags">
              <span class="tag">${escapeHTML(car.category)} · ${car.year}</span>
              <button type="button" class="compare-toggle ${selected ? "selected" : ""}" data-compare-id="${escapeHTML(car.id)}" title="${selected ? "Remove from compare" : "Add to compare"}" aria-label="Toggle compare">${selected ? "✓" : "+"}</button>
            </div>
            <div class="car-accent-bar" style="background:linear-gradient(90deg, ${escapeHTML(car.color)}, transparent);"></div>
          </div>
          <div class="car-content">
            <div class="car-make-row">
              <span>${escapeHTML(car.make)}</span>
              <span>${escapeHTML(car.country)}</span>
            </div>
            <h3 class="car-name" data-open-id="${escapeHTML(car.id)}">${escapeHTML(car.model)}</h3>
            <div class="car-engine-line">${escapeHTML(car.engine)} · ${escapeHTML(car.drivetrain)}</div>
            <div class="car-spec-strip">
              <div>
                <div class="spec-k">Power</div>
                <div class="spec-v">${car.hp.toLocaleString()} hp</div>
              </div>
              <div>
                <div class="spec-k">0–100</div>
                <div class="spec-v">${car.zeroTo100}s</div>
              </div>
              <div>
                <div class="spec-k">Top Speed</div>
                <div class="spec-v">${car.topSpeedKmh} km/h</div>
              </div>
            </div>
            <div class="car-foot">
              <div class="car-price">
                ${formatUSD(car.priceUSD)}
                <small>${formatINR(car.priceUSD)}</small>
              </div>
              <button type="button" class="btn-inspect" data-open-id="${escapeHTML(car.id)}">Full Specs →</button>
            </div>
          </div>
        </article>`;
      })
      .join("");

    // Events
    $$("[data-open-id]", grid).forEach((el) => {
      el.addEventListener("click", (e) => {
        if (e.target.closest("[data-compare-id]")) return;
        openCarModal(el.dataset.openId);
      });
    });

    $$("[data-compare-id]", grid).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleCompare(btn.dataset.compareId);
      });
    });

    $$("img[data-wiki]", grid).forEach((img) => photoQueueObserver.observe(img));

    if (loadWrap) {
      loadWrap.style.display = filtered.length > state.shown ? "flex" : "none";
      const remaining = filtered.length - state.shown;
      const loadBtn = $("#btn-load-more");
      if (loadBtn) loadBtn.textContent = `Load ${Math.min(PAGE_SIZE, remaining)} more (${remaining} left)`;
    }
  }

  $("#btn-load-more")?.addEventListener("click", () => {
    state.shown += PAGE_SIZE;
    renderCars();
  });

  // ---------- Car Spec Modal ----------
  const specModal = $("#spec-modal");
  function openCarModal(id) {
    const car = CARS.find((c) => c.id === id);
    if (!car || !specModal) return;

    const isSelected = state.compareIds.includes(car.id);
    const dialog = $("#spec-modal-content");
    dialog.innerHTML = `
      <div class="modal-hero">
        ${window.renderCarSilhouette(car.bodyStyle, car.color, "modal-silhouette")}
        <img class="modal-photo" id="modal-wiki-img" alt="${escapeHTML(car.make + ' ' + car.model)}" />
        <button type="button" class="modal-close" id="close-spec-modal" aria-label="Close">×</button>
        <div class="modal-hero-content">
          <div class="eyebrow"><span class="eyebrow-dot"></span>${escapeHTML(car.make)} · ${escapeHTML(car.country)} · ${car.year}</div>
          <h2 class="section-heading" style="margin-top:12px;">${escapeHTML(car.model)}</h2>
          <p class="section-lead" style="margin-top:12px;color:var(--ink-secondary);">${escapeHTML(car.tagline)}</p>
          <div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:10px;">
            <button type="button" class="btn btn-primary btn-sm" id="modal-compare-btn">${isSelected ? "✓ Added to Compare" : "+ Add to Compare"}</button>
            <button type="button" class="btn btn-ghost btn-sm" id="modal-copy-btn">Copy Spec Summary</button>
          </div>
        </div>
      </div>
      <div class="modal-body">
        <div class="modal-kpis">
          <div class="kpi-box">
            <div class="kpi-val">${car.hp.toLocaleString()} <span class="crimson">hp</span></div>
            <div class="kpi-lbl">Peak Output</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-val">${car.torqueNm.toLocaleString()} Nm</div>
            <div class="kpi-lbl">Peak Torque</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-val">${car.zeroTo100}s</div>
            <div class="kpi-lbl">0–100 km/h</div>
          </div>
          <div class="kpi-box">
            <div class="kpi-val">${car.topSpeedKmh} <span style="font-size:14px;color:var(--ink-muted);">km/h</span></div>
            <div class="kpi-lbl">Top Speed</div>
          </div>
        </div>

        <div>
          <div class="spec-group-title">Engineering Highlights</div>
          <div class="highlights-list">
            ${car.highlights.map((h) => `<div class="highlight-card">${escapeHTML(h)}</div>`).join("")}
          </div>
        </div>

        <div class="spec-sections">
          <div>
            <div class="spec-group-title">Powertrain &amp; Performance</div>
            <div class="spec-table">
              <div class="spec-row"><span>Engine / Motors</span><span>${escapeHTML(car.engine)}</span></div>
              <div class="spec-row"><span>Fuel / Energy</span><span>${escapeHTML(car.fuel)}</span></div>
              <div class="spec-row"><span>Transmission</span><span>${escapeHTML(car.transmission)}</span></div>
              <div class="spec-row"><span>Drivetrain</span><span>${escapeHTML(car.drivetrain)}</span></div>
              <div class="spec-row"><span>Power-to-Weight</span><span>${car.powerToWeight} hp / ton</span></div>
              <div class="spec-row"><span>Range / Economy</span><span>${escapeHTML(car.rangeOrMpg)}</span></div>
            </div>
          </div>
          <div>
            <div class="spec-group-title">Dimensions &amp; Pricing</div>
            <div class="spec-table">
              <div class="spec-row"><span>Length × Width × Height</span><span>${car.lengthMm} × ${car.widthMm} × ${car.heightMm} mm</span></div>
              <div class="spec-row"><span>Wheelbase</span><span>${car.wheelbaseMm} mm</span></div>
              <div class="spec-row"><span>Curb / Dry Weight</span><span>${car.weightKg.toLocaleString()} kg</span></div>
              <div class="spec-row"><span>Seating Capacity</span><span>${car.seats} seats</span></div>
              <div class="spec-row"><span>Est. Global MSRP</span><span>${formatUSD(car.priceUSD)}</span></div>
              <div class="spec-row"><span>Approx. INR Equiv.</span><span>${formatINR(car.priceUSD)}</span></div>
            </div>
          </div>
        </div>
      </div>
    `;

    specModal.classList.add("open");
    document.body.style.overflow = "hidden";

    const wikiImg = $("#modal-wiki-img", dialog);
    if (wikiImg && car.wikiTitle) loadWikiPhoto(car.wikiTitle, wikiImg);

    $("#close-spec-modal", dialog).addEventListener("click", closeModals);
    $("#modal-compare-btn", dialog).addEventListener("click", () => {
      toggleCompare(car.id);
      const nowSelected = state.compareIds.includes(car.id);
      $("#modal-compare-btn", dialog).textContent = nowSelected ? "✓ Added to Compare" : "+ Add to Compare";
    });
    $("#modal-copy-btn", dialog).addEventListener("click", () => {
      const txt = `${car.year} ${car.make} ${car.model} — ${car.hp} hp | ${car.torqueNm} Nm | 0-100: ${car.zeroTo100}s | Top Speed: ${car.topSpeedKmh} km/h | ${car.engine} | ${car.drivetrain} (${formatUSD(car.priceUSD)})`;
      navigator.clipboard?.writeText(txt).then(() => showToast("Car spec summary copied!"));
    });
  }

  // ---------- Comparator ----------
  function toggleCompare(id) {
    const idx = state.compareIds.indexOf(id);
    if (idx > -1) {
      state.compareIds.splice(idx, 1);
    } else {
      if (state.compareIds.length >= 4) {
        showToast("You can compare up to 4 cars at once.");
        return;
      }
      state.compareIds.push(id);
      const car = CARS.find((c) => c.id === id);
      if (car) showToast(`Added ${car.make} ${car.model} to compare`);
    }
    updateCompareUI();
    renderCars();
  }

  function updateCompareUI() {
    const n = state.compareIds.length;
    const dock = $("#compare-dock");
    const navCount = $("#nav-compare-count");
    if (navCount) navCount.textContent = String(n);
    if (!dock) return;
    dock.classList.toggle("visible", n > 0);

    const chips = $("#dock-chips");
    if (chips) {
      chips.innerHTML = state.compareIds
        .map((id) => {
          const c = CARS.find((x) => x.id === id);
          if (!c) return "";
          return `<span class="dock-chip">${escapeHTML(c.model)}<button type="button" data-rm="${escapeHTML(id)}" aria-label="Remove">×</button></span>`;
        })
        .join("");
      $$("[data-rm]", chips).forEach((b) => b.addEventListener("click", () => toggleCompare(b.dataset.rm)));
    }
  }

  const compareModal = $("#compare-modal");
  function openCompareModal() {
    const list = state.compareIds.map((id) => CARS.find((c) => c.id === id)).filter(Boolean);
    if (!list.length) {
      showToast("Select at least 2 cars with + to compare.");
      return;
    }

    const maxP = Math.max(...list.map((c) => c.hp), 1);
    const maxT = Math.max(...list.map((c) => c.torqueNm), 1);
    const maxS = Math.max(...list.map((c) => c.topSpeedKmh), 1);
    const maxPW = Math.max(...list.map((c) => c.powerToWeight), 1);
    const minAcc = Math.min(...list.map((c) => c.zeroTo100), 1);

    const renderBarGroup = (label, getter, fmt, maxVal, inverse = false) => `
      <div class="bar-row">
        <div class="bar-label">${label}</div>
        ${list
          .map((c) => {
            const val = getter(c);
            const pct = inverse ? Math.min(100, Math.round((minAcc / val) * 100)) : Math.min(100, Math.round((val / maxVal) * 100));
            return `
            <div class="bar-item">
              <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHTML(c.make + " " + c.model)}</span>
              <div class="bar-track"><div class="bar-fill" data-width="${pct}%"></div></div>
              <span style="text-align:right;color:var(--ink);">${fmt(val)}</span>
            </div>`;
          })
          .join("")}
      </div>`;

    $("#compare-modal-content").innerHTML = `
      <div class="modal-body">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:16px;">
          <div>
            <div class="eyebrow"><span class="eyebrow-dot"></span>Head-to-Head</div>
            <h2 class="section-heading" style="margin-top:8px;">Performance Comparison</h2>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="close-compare-modal">Close ×</button>
        </div>

        <div class="compare-cards-row">
          ${list
            .map(
              (c) => `
            <div class="compare-header-card">
              <div>
                <div style="font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:var(--ink-muted);">${escapeHTML(c.make)} · ${c.year}</div>
                <div style="font-size:18px;margin-top:2px;">${escapeHTML(c.model)}</div>
                <div style="font-size:12px;color:var(--ink-faint);margin-top:4px;">${escapeHTML(c.engine)} · ${formatUSD(c.priceUSD)}</div>
              </div>
              <button type="button" data-rm-modal="${escapeHTML(c.id)}" style="color:var(--ink-muted);font-size:18px;" title="Remove">×</button>
            </div>`
            )
            .join("")}
        </div>

        <div class="compare-grid">
          ${renderBarGroup("Peak Horsepower", (c) => c.hp, (v) => `${v.toLocaleString()} hp`, maxP)}
          ${renderBarGroup("Peak Torque", (c) => c.torqueNm, (v) => `${v.toLocaleString()} Nm`, maxT)}
          ${renderBarGroup("Top Speed", (c) => c.topSpeedKmh, (v) => `${v} km/h`, maxS)}
          ${renderBarGroup("0–100 km/h (Faster = Longer Bar)", (c) => c.zeroTo100, (v) => `${v}s`, minAcc, true)}
          ${renderBarGroup("Power-to-Weight Ratio", (c) => c.powerToWeight, (v) => `${v} hp/t`, maxPW)}
        </div>
      </div>`;

    compareModal.classList.add("open");
    document.body.style.overflow = "hidden";

    requestAnimationFrame(() => {
      $$(".bar-fill", compareModal).forEach((el) => {
        el.style.width = el.dataset.width;
      });
    });

    $("#close-compare-modal").addEventListener("click", closeModals);
    $$("[data-rm-modal]", compareModal).forEach((b) =>
      b.addEventListener("click", () => {
        toggleCompare(b.dataset.rmModal);
        if (state.compareIds.length) openCompareModal();
        else closeModals();
      })
    );
  }

  $("#btn-open-compare")?.addEventListener("click", openCompareModal);
  $("#dock-compare-btn")?.addEventListener("click", openCompareModal);
  $("#dock-clear-btn")?.addEventListener("click", () => {
    state.compareIds = [];
    updateCompareUI();
    renderCars();
  });

  function closeModals() {
    specModal?.classList.remove("open");
    compareModal?.classList.remove("open");
    document.body.style.overflow = "";
  }

  [specModal, compareModal].forEach((m) =>
    m?.addEventListener("click", (e) => {
      if (e.target === m) closeModals();
    })
  );
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModals();
  });

  // ---------- Live Global Vehicle Registry (NHTSA vPIC API) ----------
  const registryTabs = $$(".registry-tab");
  const panelMakes = $("#panel-makes");
  const panelVin = $("#panel-vin");

  registryTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      registryTabs.forEach((t) => t.classList.toggle("active", t === tab));
      const mode = tab.dataset.tab;
      if (panelMakes) panelMakes.style.display = mode === "makes" ? "block" : "none";
      if (panelVin) panelVin.style.display = mode === "vin" ? "block" : "none";
    });
  });

  // Populate years 2026..1981
  const yearSelect = $("#registry-year");
  if (yearSelect) {
    let opts = "";
    for (let y = 2026; y >= 1981; y--) {
      opts += `<option value="${y}" ${y === 2024 ? "selected" : ""}>${y}</option>`;
    }
    yearSelect.innerHTML = opts;
  }

  const registryStatus = $("#registry-status");
  const registryGrid = $("#registry-grid");

  async function lookupGlobalModels() {
    const make = ($("#registry-make")?.value || "").trim();
    const year = yearSelect?.value || "2024";
    if (!make) {
      registryStatus.textContent = "Enter any automaker make (e.g. Toyota, BMW, Ferrari, Honda, Porsche, Ford).";
      registryStatus.classList.add("error");
      return;
    }

    registryStatus.classList.remove("error");
    registryStatus.textContent = `Querying NHTSA vPIC Global Registry for ${make} (${year})…`;
    registryGrid.innerHTML = "";

    try {
      const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(make)}/modelyear/${encodeURIComponent(year)}?format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const rows = data.Results || [];

      if (!rows.length) {
        registryStatus.textContent = `No registered models found for "${make}" in ${year}. Try another make or year.`;
        return;
      }

      registryStatus.textContent = `Found ${rows.length} official registered models for ${rows[0].Make_Name} (${year}).`;
      registryGrid.innerHTML = rows
        .sort((a, b) => a.Model_Name.localeCompare(b.Model_Name))
        .map(
          (r) => `
          <div class="registry-item">
            <div class="registry-item-title">${escapeHTML(r.Model_Name)}</div>
            <div class="registry-item-sub">${escapeHTML(r.Make_Name)} · ${year} · ID #${r.Model_ID}</div>
          </div>`
        )
        .join("");
    } catch (err) {
      registryStatus.classList.add("error");
      registryStatus.textContent = "Live registry is unreachable right now (offline or network blocked). All 138 curated flagship cars above remain fully searchable offline.";
    }
  }

  $("#btn-registry-search")?.addEventListener("click", lookupGlobalModels);
  $("#registry-make")?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") lookupGlobalModels();
  });

  // Quick make pills
  $$("[data-quick-make]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = $("#registry-make");
      if (input) input.value = btn.dataset.quickMake;
      lookupGlobalModels();
    });
  });

  // VIN Decoder
  const vinStatus = $("#vin-status");
  const vinResults = $("#vin-results");
  async function decodeVIN() {
    const vin = ($("#vin-input")?.value || "").trim().toUpperCase();
    if (vin.length < 11) {
      vinStatus.classList.add("error");
      vinStatus.textContent = "Please enter a valid 17-character VIN (or try the sample VIN button).";
      return;
    }

    vinStatus.classList.remove("error");
    vinStatus.textContent = `Decoding VIN ${vin} via NHTSA vPIC…`;
    vinResults.innerHTML = "";

    try {
      const url = `https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/${encodeURIComponent(vin)}?format=json`;
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const row = (data.Results && data.Results[0]) || null;
      if (!row) {
        vinStatus.textContent = "No details returned for this VIN.";
        return;
      }

      const fields = [
        ["Make", row.Make],
        ["Model", row.Model],
        ["Model Year", row.ModelYear],
        ["Trim", row.Trim],
        ["Body Class", row.BodyClass],
        ["Drive Type", row.DriveType],
        ["Engine Cylinders", row.EngineCylinders],
        ["Displacement (L)", row.DisplacementL],
        ["Engine HP", row.EngineHP],
        ["Fuel Type", row.FuelTypePrimary],
        ["Transmission", row.TransmissionStyle],
        ["Plant Country", row.PlantCountry],
        ["Manufacturer", row.Manufacturer],
        ["Vehicle Type", row.VehicleType],
        ["Doors", row.Doors],
        ["ABS / Safety", row.ABS]
      ].filter(([, v]) => v && String(v).trim() !== "");

      vinStatus.textContent = `Decoded ${fields.length} factory attributes for ${vin}.`;
      vinResults.innerHTML = fields
        .map(
          ([k, v]) => `
          <div class="registry-item">
            <div class="registry-item-sub">${escapeHTML(k)}</div>
            <div class="registry-item-title">${escapeHTML(v)}</div>
          </div>`
        )
        .join("");
    } catch {
      vinStatus.classList.add("error");
      vinStatus.textContent = "Unable to reach the NHTSA VIN decoder right now. Please try when online.";
    }
  }

  $("#btn-vin-decode")?.addEventListener("click", decodeVIN);
  $("#btn-vin-sample")?.addEventListener("click", () => {
    const input = $("#vin-input");
    if (input) input.value = "WP0AB2A99PS220123"; // sample Porsche 911 format
    decodeVIN();
  });

  // ---------- LinkedIn Share Helper ----------
  $("#btn-copy-linkedin")?.addEventListener("click", () => {
    const shareUrl = window.location.href;
    const text = `Built KAGE // AUTO — an interactive 3D WebGL global car encyclopedia inspired by ThreeUI's Kage aesthetic.\n\nExplore ${CARS.length}+ curated hypercars, supercars, JDM legends, EVs, muscle icons, SUVs & classics with full specs, side-by-side comparison, plus a live Global Vehicle Registry & VIN decoder powered by NHTSA vPIC.\n\nCheck it out: ${shareUrl}\n\n#WebDevelopment #ThreeJS #WebGL #Automotive #Frontend #DesignEngineering`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => showToast("LinkedIn post draft copied!"));
    } else {
      showToast("Copy ready in console.");
    }
  });

  // ---------- Init ----------
  renderSpotlight();
  renderCars();
  updateCompareUI();
})();
