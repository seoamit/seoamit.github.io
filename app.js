/* ==========================================================
   Amit Sutar — Live SERP & AI Overview Portfolio Engine
   Reads all customizable text from ./content.json
   ========================================================== */

const state = {
  data: null,
  tab: "all",
  query: "",
  sectorFilter: "All",
  toolFilter: "All",
  openCaseIds: new Set(["loans-agency"]),
  openFaqIdx: 0,
  showAllExpBullets: false,
  typingTimer: null
};

const $ = (sel) => document.querySelector(sel);

function esc(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast(msg) {
  const toast = $("#toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => toast.classList.remove("show"), 2300);
}

async function copyText(text, label) {
  try {
    await navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`);
  } catch {
    const tmp = document.createElement("textarea");
    tmp.value = text;
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand("copy");
    tmp.remove();
    showToast(`${label} copied`);
  }
}

/* Theme Handling */
function initTheme() {
  const saved = localStorage.getItem("seoamit-theme");
  const theme = saved || "light";
  document.documentElement.setAttribute("data-theme", theme);
  $("#theme-icon").textContent = theme === "dark" ? "☀" : "☾";

  $("#theme-toggle").addEventListener("click", () => {
    const cur = document.documentElement.getAttribute("data-theme");
    const next = cur === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("seoamit-theme", next);
    $("#theme-icon").textContent = next === "dark" ? "☀" : "☾";
  });
}

/* Typing effect for preset queries */
function animateSearchInput(text) {
  const input = $("#search-input");
  clearInterval(state.typingTimer);
  input.value = "";
  let i = 0;
  state.typingTimer = setInterval(() => {
    input.value += text.charAt(i);
    i++;
    $("#search-clear").classList.toggle("hidden", input.value.length === 0);
    if (i >= text.length) clearInterval(state.typingTimer);
  }, 22);
}

/* Match helper for live search */
function matchesQuery(obj, q) {
  if (!q) return true;
  const hay = JSON.stringify(obj).toLowerCase();
  const terms = q.toLowerCase().trim().split(/\s+/);
  return terms.every((t) => hay.includes(t));
}

function getActivePreset() {
  const presets = state.data.searchPresets || [];
  const qLower = state.query.toLowerCase().trim();
  const exact = presets.find((p) => p.query.toLowerCase() === qLower);
  if (exact) return exact;
  if (state.tab !== "all") {
    const byTab = presets.find((p) => p.tab === state.tab);
    if (byTab) return byTab;
  }
  return presets[0] || { aiSummary: state.data.profile.summary, sources: [] };
}

/* Sparkline SVG Builder */
function buildSparkline(points, isBlue = false) {
  const vals = Array.isArray(points) && points.length >= 2 ? points : [50, 42, 34, 24, 15, 8];
  const step = 144 / (vals.length - 1);
  const coords = vals.map((y, idx) => `${(4 + idx * step).toFixed(1)},${y}`);
  const lineD = "M" + coords.join(" L");
  const lastX = (4 + (vals.length - 1) * step).toFixed(1);
  const lastY = vals[vals.length - 1];
  const areaD = `${lineD} L${lastX},60 L4,60 Z`;
  const stroke = isBlue ? "var(--blue-bright)" : "var(--green)";
  const fill = isBlue ? "rgba(29,78,216,0.10)" : "rgba(21,128,61,0.10)";

  return `
    <svg viewBox="0 0 152 62" class="spark-wrap" aria-hidden="true">
      <path d="${areaD}" fill="${fill}" />
      <path d="${lineD}" class="spark-line" stroke="${stroke}" />
      <circle cx="${lastX}" cy="${lastY}" r="3.6" fill="${stroke}" />
    </svg>`;
}

/* Render Preset Chips */
function renderPresets() {
  const presets = state.data.searchPresets || [];
  const row = $("#preset-row");
  row.innerHTML = `<span class="preset-label">Try searching:</span>` +
    presets.map((p) => {
      const active = state.query.toLowerCase().trim() === p.query.toLowerCase();
      return `<button type="button" class="preset-chip ${active ? "active" : ""}" data-preset="${esc(p.query)}" data-tab="${esc(p.tab || "all")}">"${esc(p.query)}"</button>`;
    }).join("");

  row.querySelectorAll(".preset-chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.query = btn.dataset.preset;
      state.tab = btn.dataset.tab || "all";
      animateSearchInput(state.query);
      updateTabUI();
      renderAll();
    });
  });
}

function updateTabUI() {
  document.querySelectorAll(".serp-tab").forEach((btn) => {
    const active = btn.dataset.tab === state.tab;
    btn.classList.toggle("active", active);
    if (active) btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
  });
}

/* Render Primary Left Column */
function renderResults() {
  const d = state.data;
  const q = state.query.trim();
  const isPresetMatch = (d.searchPresets || []).some(
    (p) => p.query.toLowerCase() === q.toLowerCase()
  );
  const filterQ = isPresetMatch ? "" : q;

  const filteredCases = d.caseStudies.filter((c) => {
    const sectorOk = state.sectorFilter === "All" || c.sector === state.sectorFilter;
    return sectorOk && matchesQuery(c, filterQ);
  });
  const filteredExp = d.experience.filter((e) => matchesQuery(e, filterQ));
  const filteredSkills = d.skillGroups.filter((s) => matchesQuery(s, filterQ));
  const filteredFaqs = d.faqs.filter((f) => matchesQuery(f, filterQ));

  const totalMatches = filteredCases.length + filteredExp.length + filteredSkills.length + filteredFaqs.length;
  const statsText = filterQ
    ? `Found ${totalMatches} matching result${totalMatches === 1 ? "" : "s"} for "${q}" (0.02 seconds)`
    : `About ${d.profile.yearsExperience} years of verified results (0.03 seconds) · Last updated ${d.site.lastUpdated}`;
  $("#result-stats").textContent = statsText;

  const parts = [];
  const showAll = state.tab === "all";

  /* AI Overview */
  if (showAll || state.tab === "cases" || state.tab === "skills" || state.tab === "experience") {
    const preset = getActivePreset();
    const aiText = filterQ
      ? `Showing filtered portfolio matches for <strong>"${esc(q)}"</strong> across Amit Sutar’s experience, case studies, skills, and recruiter Q&amp;As.`
      : preset.aiSummary;

    parts.push(`
      <section class="ai-overview" aria-label="AI Overview summary">
        <div class="ai-head">
          <div class="ai-badge">
            <span class="ai-sparkle" aria-hidden="true">✦</span>
            <span>AI Overview</span>
          </div>
          <span class="ai-meta">Portfolio synthesis · Live</span>
        </div>
        <p class="ai-body">${aiText}</p>
        ${preset.sources && preset.sources.length && !filterQ ? `
          <div class="ai-sources">
            ${preset.sources.map((s) => `
              <button type="button" class="source-pill" data-jump="${esc(s.target)}">↗ ${esc(s.label)}</button>
            `).join("")}
          </div>` : ""}
      </section>
    `);
  }

  /* #1 Organic Result */
  if (showAll && !filterQ) {
    parts.push(`
      <article class="organic-result reveal delay-1">
        <div class="result-cite-row">
          <div class="favicon-circle" aria-hidden="true">${esc(d.profile.initials)}</div>
          <div class="cite-meta">
            <div class="cite-name">${esc(d.profile.name)} — SEO Portfolio</div>
            <div class="cite-url">${esc(d.site.url)} › seo-specialist</div>
          </div>
          <span class="rank-tag">#1 Organic Match</span>
        </div>
        <h1 class="organic-title">${esc(d.profile.name)} — ${esc(d.profile.role)} | ${esc(d.profile.tagline)}</h1>
        <p class="organic-snippet">${esc(d.profile.summary)}</p>
        <div class="sitelinks">
          ${(d.sitelinks || []).map((sl) => `
            <button type="button" class="sitelink-item" data-jump="${esc(sl.tab)}">
              <span class="sitelink-title">${esc(sl.title)}</span>
              <span class="sitelink-desc">${esc(sl.subtitle)}</span>
            </button>
          `).join("")}
        </div>
      </article>
    `);
  }

  /* Case Studies Section */
  if ((showAll || state.tab === "cases") && (filteredCases.length > 0 || state.tab === "cases")) {
    const sectors = ["All", ...new Set(d.caseStudies.map((c) => c.sector))];
    parts.push(`
      <section class="reveal delay-2" id="sec-cases">
        <div class="section-head">
          <h2 class="section-title">Verified SEO Case Studies</h2>
          <span class="section-sub">Click “View breakdown” to inspect execution &amp; metrics</span>
        </div>
        <div class="filter-row">
          ${sectors.map((sec) => `
            <button type="button" class="filter-chip ${state.sectorFilter === sec ? "active" : ""}" data-sector="${esc(sec)}">${esc(sec)}</button>
          `).join("")}
        </div>
        ${filteredCases.length === 0
          ? `<div class="empty-state">No case studies matched your search. Try clearing the search filter.</div>`
          : `<div class="cases-grid">
              ${filteredCases.map((cs, idx) => {
                const isOpen = state.openCaseIds.has(cs.id);
                return `
                  <article class="case-card">
                    <div>
                      <div class="case-meta">
                        <span>${esc(cs.sector)} · ${esc(cs.duration)}</span>
                        <span>Case ${esc(cs.num)}</span>
                      </div>
                      <h3 class="case-title">${esc(cs.title)}</h3>
                      <div class="case-headline">
                        <span class="case-big-num">${esc(cs.headlineMetric)}</span>
                        <span class="case-big-label">${esc(cs.headlineLabel)}</span>
                      </div>
                    </div>
                    <p class="case-challenge">${esc(cs.challenge)}</p>
                    ${buildSparkline(cs.sparkPoints, idx % 2 === 1)}
                    <div class="metric-chips">
                      ${cs.results.slice(0, 3).map((r) => `
                        <span class="metric-chip"><strong>${esc(r.value)}</strong> ${esc(r.label)}</span>
                      `).join("")}
                    </div>
                    <button type="button" class="case-toggle" data-case-toggle="${esc(cs.id)}" aria-expanded="${isOpen}">
                      ${isOpen ? "Hide breakdown −" : "View breakdown +"}
                    </button>
                    ${isOpen ? `
                      <div class="case-details">
                        <div><strong>Work Executed:</strong> ${esc(cs.work)}</div>
                        ${cs.results.map((r, rIdx) => `
                          <div class="bar-row">
                            <div class="bar-labels">
                              <span>${esc(r.label)}</span>
                              <strong>${esc(r.value)}</strong>
                            </div>
                            <div class="bar-track">
                              <div class="bar-fill" style="width:${Number(r.barPct) || 60}%; animation-delay:${rIdx * 0.08}s;"></div>
                            </div>
                          </div>
                        `).join("")}
                      </div>
                    ` : ""}
                  </article>`;
              }).join("")}
            </div>`}
      </section>
    `);
  }

  /* Work Experience / Journey Section */
  if ((showAll || state.tab === "experience") && (filteredExp.length > 0 || state.tab === "experience")) {
    parts.push(`
      <section class="reveal delay-2" id="sec-experience">
        <div class="section-head">
          <h2 class="section-title">Career Journey &amp; Education</h2>
          <button type="button" class="case-toggle" id="toggle-exp-detail">
            ${state.showAllExpBullets ? "Show concise view" : "Expand all highlights"}
          </button>
        </div>
        ${filteredExp.length === 0
          ? `<div class="empty-state">No journey entries matched your search.</div>`
          : `<div class="timeline">
              ${filteredExp.map((item, idx) => {
                const showAllBullets = state.tab === "experience" || state.showAllExpBullets || idx === 0;
                const bullets = showAllBullets ? item.highlights : item.highlights.slice(0, 3);
                return `
                  <article class="timeline-item ${idx === 0 ? "current" : ""}">
                    <div class="tl-top">
                      <span class="tl-period">${esc(item.period)}</span>
                      <span class="tl-badge">${esc(item.badge || "Milestone")}</span>
                    </div>
                    <h3 class="tl-role">${esc(item.role)}</h3>
                    <div class="tl-company">${esc(item.company)}</div>
                    <p class="tl-summary">${esc(item.summary)}</p>
                    <ul class="tl-bullets">
                      ${bullets.map((b) => `<li>${esc(b)}</li>`).join("")}
                    </ul>
                    <div class="tl-tags">
                      ${(item.tags || []).map((t) => `<span class="tl-tag">${esc(t)}</span>`).join("")}
                    </div>
                  </article>`;
              }).join("")}
            </div>`}
      </section>
    `);
  }

  /* Skills & AI Search Section */
  if ((showAll || state.tab === "skills") && (filteredSkills.length > 0 || state.tab === "skills")) {
    parts.push(`
      <section class="reveal delay-3" id="sec-skills">
        <div class="section-head">
          <h2 class="section-title">Core SEO Skills &amp; AI Search</h2>
          <span class="section-sub">Technical SEO · Strategy · CRO · AEO / GEO</span>
        </div>
        <div class="skills-grid">
          ${filteredSkills.map((sg) => `
            <article class="skill-card">
              <h3>${esc(sg.title)}</h3>
              <p>${esc(sg.description)}</p>
              <div class="pill-wrap">
                ${sg.items.map((it) => `<span class="skill-pill">${esc(it)}</span>`).join("")}
              </div>
            </article>
          `).join("")}
        </div>
      </section>
    `);
  }

  /* Tools & Certifications full view when Tools tab selected */
  if (state.tab === "tools") {
    const categories = ["All", ...new Set(d.tools.map((t) => t.category))];
    const toolsToShow = d.tools.filter(
      (t) => (state.toolFilter === "All" || t.category === state.toolFilter) && matchesQuery(t, filterQ)
    );
    parts.push(`
      <section class="reveal delay-1">
        <div class="section-head">
          <h2 class="section-title">SEO Tools &amp; Platforms</h2>
          <span class="section-sub">${toolsToShow.length} tools</span>
        </div>
        <div class="filter-row">
          ${categories.map((cat) => `
            <button type="button" class="filter-chip ${state.toolFilter === cat ? "active" : ""}" data-tool-cat="${esc(cat)}">${esc(cat)}</button>
          `).join("")}
        </div>
        <div class="skill-card">
          <div class="pill-wrap">
            ${toolsToShow.map((t) => `<span class="skill-pill"><strong>${esc(t.name)}</strong> · ${esc(t.category)}</span>`).join("")}
          </div>
        </div>
      </section>
      <section class="reveal delay-2">
        <div class="section-head">
          <h2 class="section-title">Certifications</h2>
        </div>
        <div class="skills-grid">
          ${d.certifications.map((c) => `
            <article class="skill-card">
              <h3>${esc(c.title)}</h3>
              <p>${esc(c.issuer)} · <strong>${esc(c.date)}</strong></p>
            </article>
          `).join("")}
        </div>
      </section>
    `);
  }

  /* Contact View */
  if (state.tab === "contact") {
    parts.push(`
      <section class="contact-card reveal delay-1">
        <h2 class="section-title" style="font-size:22px;margin-bottom:8px;">Let’s talk Organic Growth &amp; Technical SEO</h2>
        <p class="organic-snippet">${esc(d.profile.availabilityLabel)}. Based in <strong>${esc(d.profile.location)}</strong> and available to discuss Senior SEO Analyst, SEO Specialist, and Organic Growth opportunities.</p>
        <div class="contact-actions">
          <a class="btn-solid" href="mailto:${esc(d.profile.email)}">✉ Email Amit</a>
          <button type="button" class="btn-outline" data-copy="${esc(d.profile.email)}" data-copy-label="Email">Copy Email</button>
          <button type="button" class="btn-outline" data-copy="${esc(d.profile.phone)}" data-copy-label="Phone">Copy Phone</button>
          <a class="btn-outline" href="${esc(d.profile.githubUrl)}" target="_blank" rel="noopener">GitHub Profile ↗</a>
          ${d.profile.linkedinUrl ? `<a class="btn-outline" href="${esc(d.profile.linkedinUrl)}" target="_blank" rel="noopener">LinkedIn ↗</a>` : ""}
          ${d.profile.resumePdfUrl ? `<a class="btn-outline" href="${esc(d.profile.resumePdfUrl)}" target="_blank" rel="noopener">Download Resume PDF ↗</a>` : ""}
        </div>
      </section>
    `);
  }

  /* People Also Ask FAQ */
  if ((showAll || state.tab === "contact") && filteredFaqs.length > 0) {
    parts.push(`
      <section class="faq-section reveal delay-3" id="sec-faq">
        <h2 class="section-title" style="margin-bottom:10px;">People also ask</h2>
        <div class="faq-list">
          ${filteredFaqs.map((faq, idx) => `
            <div class="faq-item ${state.openFaqIdx === idx ? "open" : ""}">
              <button type="button" class="faq-btn" data-faq="${idx}" aria-expanded="${state.openFaqIdx === idx}">
                <span>${esc(faq.question)}</span>
                <span class="faq-chevron" aria-hidden="true">▾</span>
              </button>
              <div class="faq-answer">
                <p>${esc(faq.answer)}</p>
              </div>
            </div>
          `).join("")}
        </div>
      </section>
    `);
  }

  if (parts.length === 0) {
    parts.push(`
      <div class="empty-state">
        <p><strong>No results found for "${esc(q)}".</strong></p>
        <p>Try searching for <em>Technical SEO</em>, <em>Loans Agency</em>, <em>Blurbpoint</em>, <em>GA4</em>, or <em>AI Overviews</em>.</p>
        <button type="button" class="btn-outline" id="reset-search-btn">Reset search</button>
      </div>
    `);
  }

  $("#main-results").innerHTML = parts.join("");

  /* Bind dynamic listeners */
  document.querySelectorAll("[data-jump]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.jump;
      updateTabUI();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  document.querySelectorAll("[data-sector]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sectorFilter = btn.dataset.sector;
      renderResults();
    });
  });

  document.querySelectorAll("[data-tool-cat]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.toolFilter = btn.dataset.toolCat;
      renderResults();
      renderKnowledgePanel();
    });
  });

  document.querySelectorAll("[data-case-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.caseToggle;
      if (state.openCaseIds.has(id)) state.openCaseIds.delete(id);
      else state.openCaseIds.add(id);
      renderResults();
    });
  });

  document.querySelectorAll("[data-faq]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.faq);
      state.openFaqIdx = state.openFaqIdx === idx ? -1 : idx;
      renderResults();
    });
  });

  document.querySelectorAll("[data-copy]").forEach((btn) => {
    btn.addEventListener("click", () => copyText(btn.dataset.copy, btn.dataset.copyLabel));
  });

  const expToggle = $("#toggle-exp-detail");
  if (expToggle) {
    expToggle.addEventListener("click", () => {
      state.showAllExpBullets = !state.showAllExpBullets;
      renderResults();
    });
  }

  const resetBtn = $("#reset-search-btn");
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      state.query = "";
      state.sectorFilter = "All";
      $("#search-input").value = "";
      $("#search-clear").classList.add("hidden");
      renderAll();
    });
  }
}

/* Render Right Knowledge Panel */
function renderKnowledgePanel() {
  const d = state.data;
  const p = d.profile;
  const categories = ["All", "SEO", "Technical", "Analytics", "CMS", "AI"];
  const visibleTools = state.toolFilter === "All"
    ? d.tools
    : d.tools.filter((t) => t.category === state.toolFilter);

  $("#knowledge-panel").innerHTML = `
    <div class="knowledge-panel reveal delay-1">
      <div class="kp-header">
        <div class="kp-avatar">
          ${p.photoUrl
            ? `<img src="${esc(p.photoUrl)}" alt="${esc(p.name)}" />`
            : esc(p.initials)}
        </div>
        <div style="min-width:0;">
          <h2 class="kp-name">${esc(p.name)}</h2>
          <div class="kp-role">${esc(p.role)}${p.company ? ` · ${esc(p.company)}` : ""}</div>
          <div class="kp-status"><span class="status-dot"></span> ${esc(p.statusLabel || "Open to Connect · Mumbai")}</div>
        </div>
      </div>
      <div class="kp-body">
        <div class="kp-stats">
          ${(d.stats || []).map((s) => `
            <div class="kp-stat">
              <div class="kp-stat-val ${esc(s.accent || "")}">${esc(s.value)}</div>
              <div class="kp-stat-label">${esc(s.label)}</div>
            </div>
          `).join("")}
        </div>

        <div>
          <h3 class="kp-section-title">Certifications</h3>
          <ul class="kp-list">
            ${d.certifications.map((c) => `
              <li>
                <span><strong>${esc(c.title)}</strong> · ${esc(c.issuer)}</span>
                <span class="kp-date">${esc(c.date)}</span>
              </li>
            `).join("")}
          </ul>
        </div>

        <div>
          <h3 class="kp-section-title">Tools &amp; Platforms</h3>
          <div class="filter-row" style="margin-bottom:8px;">
            ${categories.map((cat) => `
              <button type="button" class="filter-chip ${state.toolFilter === cat ? "active" : ""}" data-kp-tool="${esc(cat)}">${esc(cat)}</button>
            `).join("")}
          </div>
          <div class="pill-wrap">
            ${visibleTools.map((t) => `<span class="skill-pill">${esc(t.name)}</span>`).join("")}
          </div>
        </div>

        <div>
          <h3 class="kp-section-title">Education</h3>
          <ul class="kp-list">
            ${d.education.map((e) => `
              <li>
                <span><strong>${esc(e.degree)}</strong> · ${esc(e.school)}</span>
                <span class="kp-date">${esc(e.period)}</span>
              </li>
            `).join("")}
          </ul>
        </div>

        <div class="kp-contact">
          <div>
            <strong>Email:</strong>
            <a href="mailto:${esc(p.email)}">${esc(p.email)}</a>
            <button type="button" class="copy-inline" id="kp-copy-email">Copy</button>
          </div>
          <div><strong>Phone:</strong> ${esc(p.phone)}</div>
          <div><strong>Location:</strong> ${esc(p.location)}</div>
          <div>
            <strong>Links:</strong>
            <a href="${esc(p.githubUrl)}" target="_blank" rel="noopener">GitHub</a>
            ${p.linkedinUrl ? ` · <a href="${esc(p.linkedinUrl)}" target="_blank" rel="noopener">LinkedIn</a>` : ""}
            ${p.resumePdfUrl ? ` · <a href="${esc(p.resumePdfUrl)}" target="_blank" rel="noopener">Resume PDF</a>` : ""}
          </div>
        </div>
      </div>
    </div>
  `;

  document.querySelectorAll("[data-kp-tool]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.toolFilter = btn.dataset.kpTool;
      renderKnowledgePanel();
      if (state.tab === "tools") renderResults();
    });
  });

  const copyBtn = $("#kp-copy-email");
  if (copyBtn) copyBtn.addEventListener("click", () => copyText(p.email, "Email"));
}

/* Render Footer */
function renderFooter() {
  const pages = [
    { id: "all", label: "1 Overview" },
    { id: "cases", label: "2 Case Studies" },
    { id: "experience", label: "3 Journey" },
    { id: "skills", label: "4 Skills & AI" },
    { id: "tools", label: "5 Tools & Certs" },
    { id: "contact", label: "6 Contact" }
  ];

  $("#serp-footer").innerHTML = `
    <div class="footer-wordmark" aria-hidden="true">
      <span class="brand-mark brand-mark-sm">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4.5 16.5l5-5 3.5 3.5 6.5-6.5" />
          <path d="M15 8.5h4.5V13" />
        </svg>
      </span>
      <span class="brand-text"><span class="brand-seo">seo</span><span class="brand-amit">amit</span><span class="brand-dot">.</span></span>
    </div>
    <div class="footer-pages">
      ${pages.map((pg) => `
        <button type="button" class="footer-page-btn ${state.tab === pg.id ? "active" : ""}" data-foot-tab="${pg.id}">${pg.label}</button>
      `).join("")}
    </div>
    <p class="footer-note">
      ${esc(state.data.profile.name)} · Editable via <code>content.json</code> · Hosted free on GitHub Pages · Updated ${esc(state.data.site.lastUpdated)}
    </p>
  `;

  document.querySelectorAll("[data-foot-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.footTab;
      updateTabUI();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });
}

function renderAll() {
  renderPresets();
  renderResults();
  renderKnowledgePanel();
  renderFooter();
}

/* Sync SEO meta tags from content.json */
function applySeoMeta(data) {
  if (data.site?.metaTitle) document.title = data.site.metaTitle;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && data.site?.metaDescription) {
    metaDesc.setAttribute("content", data.site.metaDescription);
  }
}

/* Boot App */
async function init() {
  initTheme();
  $("#print-btn").addEventListener("click", () => window.print());

  document.querySelectorAll(".serp-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.tab = btn.dataset.tab;
      updateTabUI();
      renderAll();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  const searchInput = $("#search-input");
  const clearBtn = $("#search-clear");

  searchInput.addEventListener("input", () => {
    clearInterval(state.typingTimer);
    state.query = searchInput.value;
    clearBtn.classList.toggle("hidden", state.query.length === 0);
    renderResults();
    renderPresets();
  });

  clearBtn.addEventListener("click", () => {
    clearInterval(state.typingTimer);
    state.query = "";
    searchInput.value = "";
    clearBtn.classList.add("hidden");
    renderAll();
    searchInput.focus();
  });

  $("#search-form").addEventListener("submit", (e) => {
    e.preventDefault();
    clearInterval(state.typingTimer);
    state.query = searchInput.value;
    state.tab = "all";
    updateTabUI();
    renderAll();
  });

  try {
    const res = await fetch("./content.json", { cache: "no-store" });
    if (!res.ok) throw new Error(`Could not load content.json (HTTP ${res.status})`);
    state.data = await res.json();
    applySeoMeta(state.data);

    const firstPreset = state.data.searchPresets?.[0]?.query || "amit sutar seo mumbai";
    state.query = firstPreset;
    renderAll();
    animateSearchInput(firstPreset);
  } catch (err) {
    const banner = $("#error-banner");
    banner.classList.remove("hidden");
    banner.innerHTML = `<strong>Oops — couldn't load your portfolio data (<code>content.json</code>).</strong><br/>If you just edited <code>content.json</code> on GitHub, check for a missing comma or quote mark (you can paste it into <em>jsonlint.com</em> to spot the line).<br/><small>${esc(err.message)}</small>`;
    $("#result-stats").textContent = "Waiting for valid content.json";
  }
}

document.addEventListener("DOMContentLoaded", init);
