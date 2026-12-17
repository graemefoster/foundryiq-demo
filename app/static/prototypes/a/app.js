/* ==========================================================================
   Foundry IQ — Direction A: Keynote Stage Deck Controller
   Routing (?state=..., ?scale=present), keyboard navigation, top rail stepper,
   portal shortcuts (/api/config), diagram sub-controls, and slide-over drawer.
   ========================================================================== */

(function () {
  "use strict";

  const CHAPTERS = [
    {
      id: "overview",
      num: "0",
      short: "Overview",
      title: "Architecture Overview",
      kicker: "Keynote Storyboard",
      preview: false,
      thesis: "End-to-end Azure AI Search & Foundry IQ architecture.",
      desc: "Live environment overview and direct entry into all 7 interactive architecture stages.",
    },
    {
      id: "skills",
      num: "1",
      short: "Skills",
      title: "Skills Pipeline & Index Projections",
      kicker: "Ingestion & Projection",
      preview: false,
      thesis: "SplitSkill overlaps document boundaries, embeds float32[3072] vectors, and projects 1 parent document into N searchable child rows.",
      desc: "Overlapping chunks, text-embedding-3-large vectorization, and 1-to-many index projections.",
    },
    {
      id: "vectors",
      num: "2",
      short: "Vectors",
      title: "Vector Search & Quantization",
      kicker: "ANN, Compression & Hybrid",
      preview: false,
      thesis: "Compare Exhaustive kNN exact scans against HNSW 3D layers, Scalar int8 / Binary 1-bit quantization with disk rescoring, and Hybrid RRF + L2.",
      desc: "4-mode interactive visual: Exhaustive kNN, HNSW layers, Scalar/Binary quantization, Hybrid RRF + L2.",
    },
    {
      id: "kb",
      num: "3",
      short: "KB & SP",
      title: "Knowledge Bases & Remote SharePoint",
      kicker: "Agentic Multi-Source Retrieval",
      preview: true,
      thesis: "Parallel query fan-out across Search Indexes and Remote SharePoint (freshness follows M365) with Retriever 1 cutting blended latency from 5.09s to 0.76s.",
      desc: "Query planning, Remote SharePoint, Retriever 1 latency gains, and Fabric IQ / Ontology ecosystem.",
    },
    {
      id: "entity",
      num: "4",
      short: "Entity",
      title: "Entity Graph & GQL Traversal",
      kicker: "Multi-Hop Structured Reasoning",
      preview: true,
      thesis: "Anchor-first hop-by-hop GQL traversal across typed ontology relationships with configurable provenance (none | ids | hydrate).",
      desc: "Unified connected graph, relationship edge pills, and live GQL + provenance hydration.",
    },
    {
      id: "topic",
      num: "5",
      short: "Topic",
      title: "Topic Graph Diversification",
      kicker: "Centroid-Aware Top-K Breadth",
      preview: true,
      thesis: "Oversample a 250-candidate pool, bucket by learned topic centroids with a relevance drop-off gate, and diversify Top-K coverage.",
      desc: "Oversampled pool, centroid buckets, drop-off gate, and none vs balanced vs diverse comparison.",
    },
    {
      id: "agent",
      num: "6",
      short: "Agent",
      title: "2-User Security-Trimmed Agent",
      kicker: "Pre-LLM SharePoint ACL Enforcement",
      preview: true,
      thesis: "Per-user Entra JWT tokens flow via MCP to enforce SharePoint ACL trimming BEFORE passages ever enter the LLM context window.",
      desc: "Single unified pipeline with User A vs User B toggle and live Foundry Prompt Agent comparison.",
    },
    {
      id: "scaling",
      num: "7",
      short: "Scaling",
      title: "Scaling, SLA & Serverless Compute",
      kicker: "Replicas × Partitions vs Elastic CU/h",
      preview: false,
      thesis: "Provisioned Search Units scale storage via Partitions and QPS/SLA via Replicas; Serverless scales compute to 0 CU/h after ~10m idle (storage GB/mo still billed).",
      desc: "Interactive Replicas × Partitions grid (1R/2R/3R SLA) alongside Serverless CU/h elasticity curve.",
    },
  ];

  const VALID_IDS = new Set(CHAPTERS.map((c) => c.id));

  // DOM References
  const stepperNav = document.getElementById("stepperNav");
  const overviewView = document.getElementById("overviewView");
  const chapterView = document.getElementById("chapterView");
  const overviewChapterCards = document.getElementById("overviewChapterCards");
  const scaleToggleBtn = document.getElementById("scaleToggleBtn");
  const portalMenuBtn = document.getElementById("portalMenuBtn");
  const portalPopover = document.getElementById("portalPopover");
  const portalLinksList = document.getElementById("portalLinksList");
  const envStatusBadge = document.getElementById("envStatusBadge");

  const chapterIndex = document.getElementById("chapterIndex");
  const chapterPreviewTag = document.getElementById("chapterPreviewTag");
  const chapterKicker = document.getElementById("chapterKicker");
  const chapterTitle = document.getElementById("chapterTitle");
  const chapterThesis = document.getElementById("chapterThesis");
  const diagramToolbar = document.getElementById("diagramToolbar");

  const frameCounter = document.getElementById("frameCounter");
  const nextStepBtn = document.getElementById("nextStepBtn");
  const resetStepBtn = document.getElementById("resetStepBtn");
  const captionFrameTag = document.getElementById("captionFrameTag");
  const captionText = document.getElementById("captionText");
  const captionFactNote = document.getElementById("captionFactNote");

  const prevChapterBtn = document.getElementById("prevChapterBtn");
  const nextChapterBtn = document.getElementById("nextChapterBtn");

  // Drawer DOM
  const drawerBackdrop = document.getElementById("drawerBackdrop");
  const workbenchDrawer = document.getElementById("workbenchDrawer");
  const drawerChapterTag = document.getElementById("drawerChapterTag");
  const tabLiveLab = document.getElementById("tabLiveLab");
  const tabApiInspector = document.getElementById("tabApiInspector");
  const labPane = document.getElementById("labPane");
  const apiPane = document.getElementById("apiPane");

  const stageCanvas = document.getElementById("stageCanvas");
  const diagram = new window.FoundryDiagrams.DiagramController(stageCanvas);

  const lab = new window.FoundryLab.LiveLabManager({
    labPane,
    apiHistoryStrip: document.getElementById("apiHistoryStrip"),
    apiDetailView: document.getElementById("apiDetailView"),
    apiCallCount: document.getElementById("apiCallCount"),
    onDataLoaded: (kind, data) => {
      if (kind === "graph") diagram.setLiveGraph(data);
      if (kind === "vectors") diagram.setLiveVectorStats(data);
    },
  });

  let currentState = "overview";

  /* ------------------------------------------------------------------------
     URL State & Scale Helpers
     ------------------------------------------------------------------------ */
  function readUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const st = params.get("state");
    const scale = params.get("scale");
    return {
      state: st && VALID_IDS.has(st) ? st : "overview",
      present: scale === "present",
    };
  }

  function syncUrl(state, present) {
    const params = new URLSearchParams(window.location.search);
    params.set("state", state);
    if (present) params.set("scale", "present");
    else params.delete("scale");
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, "", nextUrl);
  }

  function setPresentScale(enabled, updateUrl) {
    document.documentElement.setAttribute("data-scale", enabled ? "present" : "standard");
    scaleToggleBtn.setAttribute("aria-pressed", enabled ? "true" : "false");
    scaleToggleBtn.querySelector(".btn-label").textContent = enabled ? "Present: ON" : "Present";
    if (updateUrl) syncUrl(currentState, enabled);
    diagram.render();
  }

  /* ------------------------------------------------------------------------
     Render Top Stepper & Overview Cards
     ------------------------------------------------------------------------ */
  function buildStepper() {
    stepperNav.innerHTML = CHAPTERS.map(
      (c) => `
      <button type="button" class="step-tab" data-state="${c.id}" aria-current="false">
        <span class="step-num">${c.num}.</span>
        <span>${c.short}</span>
        ${c.preview ? '<span class="step-preview-dot">PREVIEW</span>' : ""}
      </button>`
    ).join("");

    stepperNav.querySelectorAll(".step-tab").forEach((btn) => {
      btn.addEventListener("click", () => navigateTo(btn.dataset.state));
    });

    overviewChapterCards.innerHTML = CHAPTERS.filter((c) => c.id !== "overview")
      .map(
        (c) => `
      <button type="button" class="chapter-card" data-state="${c.id}">
        <div>
          <div class="chapter-card-top">
            <span class="chapter-index">0${c.num} / 07</span>
            ${c.preview ? '<span class="sq-tag sq-tag-amber">PREVIEW</span>' : '<span class="sq-tag sq-tag-neutral">GA</span>'}
          </div>
          <h2 class="chapter-card-title">${c.title}</h2>
          <p class="chapter-card-desc">${c.desc}</p>
        </div>
        <div class="chapter-card-foot">
          <span>${c.kicker}</span>
          <span>Open →</span>
        </div>
      </button>`
      )
      .join("");

    overviewChapterCards.querySelectorAll(".chapter-card").forEach((card) => {
      card.addEventListener("click", () => navigateTo(card.dataset.state));
    });
  }

  /* ------------------------------------------------------------------------
     Chapter Sub-Toolbars (Vectors, Entity Graph, Agent, Scaling)
     ------------------------------------------------------------------------ */
  function renderDiagramToolbar(chapterId) {
    diagramToolbar.innerHTML = "";
    diagramToolbar.hidden = true;

    if (chapterId === "vectors") {
      diagramToolbar.hidden = false;
      const modes = [
        { id: "knn", label: "1. Exhaustive kNN" },
        { id: "hnsw", label: "2. HNSW 3D Layers" },
        { id: "quant", label: "3. Scalar / Binary Quantization" },
        { id: "hybrid", label: "4. Hybrid BM25 + RRF + L2" },
      ];
      const modeBtns = modes
        .map(
          (m) =>
            `<button type="button" class="seg-btn${diagram.vectorMode === m.id ? " is-active" : ""}" data-vmode="${window.FoundryLab.escapeHtml(m.id)}">${window.FoundryLab.escapeHtml(m.label)}</button>`
        )
        .join("");
      const wrap = document.createElement("div");
      wrap.className = "seg-group";
      wrap.setAttribute("role", "group");
      wrap.setAttribute("aria-label", "Vector Search Mode");
      const lbl = document.createElement("span");
      lbl.className = "seg-label";
      lbl.textContent = "Mode";
      wrap.appendChild(lbl);
      modes.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "seg-btn" + (diagram.vectorMode === m.id ? " is-active" : "");
        b.dataset.vmode = m.id;
        b.textContent = m.label;
        b.addEventListener("click", () => {
          diagram.vectorMode = m.id;
          diagram.reset();
          renderDiagramToolbar("vectors");
          updateStepChrome();
        });
        wrap.appendChild(b);
      });
      void modeBtns;
      diagramToolbar.appendChild(wrap);
    } else if (chapterId === "entity") {
      diagramToolbar.hidden = false;
      const modes = ["none", "ids", "hydrate"];
      const wrap = document.createElement("div");
      wrap.className = "seg-group";
      wrap.setAttribute("role", "group");
      wrap.setAttribute("aria-label", "Provenance Mode");
      const lbl = document.createElement("span");
      lbl.className = "seg-label";
      lbl.textContent = "Provenance Mode";
      wrap.appendChild(lbl);
      modes.forEach((m) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "seg-btn" + (diagram.provenanceMode === m ? " is-active" : "");
        b.dataset.pmode = m;
        b.textContent = m;
        b.addEventListener("click", () => {
          diagram.provenanceMode = m;
          renderDiagramToolbar("entity");
          diagram.render();
        });
        wrap.appendChild(b);
      });
      diagramToolbar.appendChild(wrap);
    } else if (chapterId === "agent") {
      diagramToolbar.hidden = false;
      const wrap = document.createElement("div");
      wrap.className = "seg-group";
      wrap.setAttribute("role", "group");
      wrap.setAttribute("aria-label", "Active User Persona");
      const lbl = document.createElement("span");
      lbl.className = "seg-label";
      lbl.textContent = "Persona";
      wrap.appendChild(lbl);
      [
        { id: "userA", cls: " is-active-emerald", text: "User A (Authorized · Exec + HR)" },
        { id: "userB", cls: " is-active-crimson", text: "User B (Restricted · Standard)" },
      ].forEach((u) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "seg-btn" + (diagram.agentUser === u.id ? u.cls : "");
        b.dataset.persona = u.id;
        b.textContent = u.text;
        b.addEventListener("click", () => {
          diagram.agentUser = u.id;
          renderDiagramToolbar("agent");
          diagram.render();
        });
        wrap.appendChild(b);
      });
      diagramToolbar.appendChild(wrap);
    } else if (chapterId === "scaling") {
      diagramToolbar.hidden = false;
      const grp = document.createElement("div");
      grp.className = "seg-group";

      const mkRange = (labelText, idPrefix, min, max, val, onChange, ml) => {
        const lbl = document.createElement("label");
        lbl.className = "range-inline";
        if (ml) lbl.style.marginLeft = ml;
        lbl.appendChild(document.createTextNode(labelText + ": "));
        const strong = document.createElement("strong");
        strong.id = idPrefix + "Val";
        strong.textContent = String(val);
        lbl.appendChild(strong);
        const inp = document.createElement("input");
        inp.type = "range";
        inp.id = idPrefix + "Slider";
        inp.min = String(min);
        inp.max = String(max);
        inp.value = String(val);
        inp.addEventListener("input", () => {
          const next = Number(inp.value);
          strong.textContent = String(next);
          onChange(next);
          diagram.render();
        });
        lbl.appendChild(inp);
        return lbl;
      };

      grp.appendChild(mkRange("Replicas", "rep", 1, 3, diagram.replicas, (v) => { diagram.replicas = v; }));
      grp.appendChild(mkRange("Partitions", "part", 1, 4, diagram.partitions, (v) => { diagram.partitions = v; }, "14px"));
      const note = document.createElement("div");
      note.className = "mono";
      note.style.fontSize = "0.78rem";
      note.style.color = "#475569";
      note.textContent = "1R: No SLA · 2R: 99.9% Read · 3R: 99.9% Read+Write";
      diagramToolbar.appendChild(grp);
      diagramToolbar.appendChild(note);
    }
  }

  function updateStepChrome() {
    const maxF = diagram.getMaxFrame();
    frameCounter.textContent = `Frame ${diagram.frame} / ${maxF}`;
    captionFrameTag.textContent = `FRAME ${diagram.frame}`;
    const cap = diagram.getCaption();
    captionText.textContent = cap.text;
    captionFactNote.textContent = cap.fact;
    nextStepBtn.textContent = diagram.frame >= maxF ? "Replay ↺" : "Step →";
  }

  /* ------------------------------------------------------------------------
     Navigation
     ------------------------------------------------------------------------ */
  function navigateTo(stateId) {
    if (!VALID_IDS.has(stateId)) stateId = "overview";
    currentState = stateId;
    const isPresent = document.documentElement.getAttribute("data-scale") === "present";
    syncUrl(stateId, isPresent);

    stepperNav.querySelectorAll(".step-tab").forEach((btn) => {
      const active = btn.dataset.state === stateId;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-current", active ? "step" : "false");
    });

    drawerChapterTag.textContent = stateId;
    lab.renderLabForChapter(stateId);

    const idx = CHAPTERS.findIndex((c) => c.id === stateId);
    const meta = CHAPTERS[idx];

    if (stateId === "overview") {
      overviewView.hidden = false;
      chapterView.hidden = true;
      return;
    }

    overviewView.hidden = true;
    chapterView.hidden = false;

    chapterIndex.textContent = `0${meta.num} / 07`;
    chapterPreviewTag.hidden = !meta.preview;
    chapterKicker.textContent = meta.kicker;
    chapterTitle.textContent = meta.title;
    chapterThesis.textContent = meta.thesis;

    prevChapterBtn.disabled = idx <= 0;
    nextChapterBtn.disabled = idx >= CHAPTERS.length - 1;
    prevChapterBtn.textContent = idx > 0 ? `← ${CHAPTERS[idx - 1].num}. ${CHAPTERS[idx - 1].short}` : "← Previous";
    nextChapterBtn.textContent = idx < CHAPTERS.length - 1 ? `${CHAPTERS[idx + 1].num}. ${CHAPTERS[idx + 1].short} →` : "End";

    diagram.setChapter(stateId);
    renderDiagramToolbar(stateId);
    updateStepChrome();
  }

  /* ------------------------------------------------------------------------
     Slide-Over Drawer Controls
     ------------------------------------------------------------------------ */
  function openDrawer(tab) {
    drawerBackdrop.hidden = false;
    workbenchDrawer.hidden = false;
    switchDrawerTab(tab || "lab");
  }

  function closeDrawer() {
    drawerBackdrop.hidden = true;
    workbenchDrawer.hidden = true;
  }

  function switchDrawerTab(tab) {
    const isLab = tab === "lab";
    tabLiveLab.classList.toggle("is-active", isLab);
    tabLiveLab.setAttribute("aria-selected", isLab ? "true" : "false");
    tabApiInspector.classList.toggle("is-active", !isLab);
    tabApiInspector.setAttribute("aria-selected", !isLab ? "true" : "false");
    labPane.hidden = !isLab;
    apiPane.hidden = isLab;
  }

  /* ------------------------------------------------------------------------
     Live Bootstrap: /api/config + silent warmups (/api/vectors/stats, /api/graph/overview)
     ------------------------------------------------------------------------ */
  async function bootstrapLiveBackend() {
    try {
      const cfg = await lab.apiFetch("GET", "/api/config");
      envStatusBadge.textContent = `Live · ${cfg.searchServiceName || "Azure Search"}`;
      envStatusBadge.classList.add("is-live");

      document.getElementById("metaSearchName").textContent = cfg.searchServiceName || "—";
      document.getElementById("metaKbName").textContent = cfg.knowledgeBaseName || "—";
      document.getElementById("metaGraphIndex").textContent = cfg.graphIndexName || "resolving…";
      document.getElementById("metaAgentName").textContent = cfg.promptAgentName || "—";
      document.getElementById("overviewModelTag").textContent = `${cfg.kbModel || "gpt-5-mini"} · ${cfg.embeddingModel || "text-embedding-3-large"}`;

      const urls = cfg.portalUrls || {};
      const items = [
        ["Azure AI Search Overview", urls.search],
        ["Search Indexes", urls.searchIndexes],
        ["Search Skillsets", urls.searchSkillsets],
        ["Search Indexers", urls.searchIndexers],
        ["AI Foundry Studio", urls.foundry],
        ["Resource Group", urls.resourceGroup],
      ].filter((x) => Boolean(x[1]));

      portalLinksList.innerHTML = items
        .map(
          ([label, href]) =>
            `<a class="portal-link" href="${window.FoundryLab.escapeHtml(href)}" target="_blank" rel="noopener noreferrer" role="menuitem"><span>${window.FoundryLab.escapeHtml(label)}</span><span>↗</span></a>`
        )
        .join("");

      // Warm live stats & graph in background so stage diagrams reflect real backend data
      lab
        .apiFetch("GET", "/api/vectors/stats")
        .then((v) => diagram.setLiveVectorStats(v))
        .catch(() => {});

      lab
        .apiFetch("GET", "/api/graph/overview")
        .then((g) => {
          diagram.setLiveGraph(g);
          if (g && g.graphIndexName) {
            document.getElementById("metaGraphIndex").textContent = g.graphIndexName;
          }
        })
        .catch(() => {});
    } catch (_err) {
      envStatusBadge.textContent = "Backend Offline";
    }
  }

  /* ------------------------------------------------------------------------
     Event Wiring
     ------------------------------------------------------------------------ */
  document.getElementById("brandHomeBtn").addEventListener("click", () => navigateTo("overview"));
  document.getElementById("startKeynoteBtn").addEventListener("click", () => navigateTo("skills"));
  document.getElementById("overviewLabBtn").addEventListener("click", () => openDrawer("lab"));
  document.getElementById("openLabBtn").addEventListener("click", () => openDrawer("lab"));
  document.getElementById("openApiBtn").addEventListener("click", () => openDrawer("api"));
  document.getElementById("footerLabTrigger").addEventListener("click", () => openDrawer("lab"));
  document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
  drawerBackdrop.addEventListener("click", closeDrawer);
  tabLiveLab.addEventListener("click", () => switchDrawerTab("lab"));
  tabApiInspector.addEventListener("click", () => switchDrawerTab("api"));
  document.getElementById("clearApiLogBtn").addEventListener("click", () => lab.clearHistory());

  scaleToggleBtn.addEventListener("click", () => {
    const isNowPresent = document.documentElement.getAttribute("data-scale") !== "present";
    setPresentScale(isNowPresent, true);
  });

  portalMenuBtn.addEventListener("click", () => {
    const willOpen = portalPopover.hidden;
    portalPopover.hidden = !willOpen;
    portalMenuBtn.setAttribute("aria-expanded", willOpen ? "true" : "false");
  });

  document.addEventListener("click", (ev) => {
    if (!portalPopover.hidden && !portalPopover.contains(ev.target) && !portalMenuBtn.contains(ev.target)) {
      portalPopover.hidden = true;
      portalMenuBtn.setAttribute("aria-expanded", "false");
    }
  });

  nextStepBtn.addEventListener("click", () => {
    diagram.step();
    updateStepChrome();
  });

  resetStepBtn.addEventListener("click", () => {
    diagram.reset();
    updateStepChrome();
  });

  prevChapterBtn.addEventListener("click", () => {
    const idx = CHAPTERS.findIndex((c) => c.id === currentState);
    if (idx > 0) navigateTo(CHAPTERS[idx - 1].id);
  });

  nextChapterBtn.addEventListener("click", () => {
    const idx = CHAPTERS.findIndex((c) => c.id === currentState);
    if (idx < CHAPTERS.length - 1) navigateTo(CHAPTERS[idx + 1].id);
  });

  // Keyboard navigation: ArrowLeft / ArrowRight for slides, Escape closes drawer/popover
  document.addEventListener("keydown", (ev) => {
    const tag = (ev.target && ev.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if (ev.key === "Escape") {
      closeDrawer();
      portalPopover.hidden = true;
      portalMenuBtn.setAttribute("aria-expanded", "false");
      return;
    }

    if (ev.key === "ArrowRight") {
      ev.preventDefault();
      const idx = CHAPTERS.findIndex((c) => c.id === currentState);
      if (idx < CHAPTERS.length - 1) navigateTo(CHAPTERS[idx + 1].id);
    } else if (ev.key === "ArrowLeft") {
      ev.preventDefault();
      const idx = CHAPTERS.findIndex((c) => c.id === currentState);
      if (idx > 0) navigateTo(CHAPTERS[idx - 1].id);
    }
  });

  // Init
  buildStepper();
  const initial = readUrlParams();
  setPresentScale(initial.present, false);
  navigateTo(initial.state);
  bootstrapLiveBackend();
})();
