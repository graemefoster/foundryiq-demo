/* diagrams.js — Bespoke SVG Spatial Flow Map & 7 Interactive Stage Explainers
 * All diagrams render paused on Frame 0 until the user clicks "Step →".
 * Built strictly with SVG DOM helpers (no untrusted innerHTML).
 */

const SVG_NS = "http://www.w3.org/2000/svg";

function el(tag, attrs = {}, text = null) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v !== null && v !== undefined) {
      node.setAttribute(k, String(v));
    }
  }
  if (text !== null) {
    node.textContent = text;
  }
  return node;
}

function makeSvg(w, h) {
  return el("svg", {
    viewBox: `0 0 ${w} ${h}`,
    role: "img",
    "aria-label": "Architecture diagram",
  });
}

function addArrowDefs(svg) {
  const defs = el("defs");
  const colors = [
    ["cobalt", "#2563eb"],
    ["violet", "#6d28d9"],
    ["emerald", "#15803d"],
    ["amber", "#b45309"],
    ["slate", "#64748b"],
  ];
  for (const [name, hex] of colors) {
    const marker = el("marker", {
      id: `arrow-${name}`,
      viewBox: "0 0 10 10",
      refX: "8",
      refY: "5",
      markerWidth: "6",
      markerHeight: "6",
      orient: "auto-start-reverse",
    });
    marker.appendChild(el("path", { d: "M 0 1 L 10 5 L 0 9 z", fill: hex }));
    defs.appendChild(marker);
  }
  svg.appendChild(defs);
  return defs;
}

function box(svg, { x, y, w, h, title, sub, stroke = "#cbd5e1", fill = "#ffffff", accent = null, active = false, opacity = 1 }) {
  const g = el("g", { opacity });
  if (active) {
    g.appendChild(el("rect", {
      x: x - 3, y: y - 3, width: w + 6, height: h + 6, rx: 10,
      fill: "none", stroke: accent || stroke, "stroke-width": 2.5, opacity: 0.35,
    }));
  }
  g.appendChild(el("rect", {
    x, y, width: w, height: h, rx: 8,
    fill, stroke: active ? (accent || stroke) : stroke, "stroke-width": active ? 2 : 1.25,
  }));
  if (accent) {
    g.appendChild(el("rect", {
      x, y, width: w, height: 4, rx: 2, fill: accent,
    }));
  }
  if (title) {
    g.appendChild(el("text", {
      x: x + 12, y: y + (sub ? 25 : h / 2 + 5),
      fill: "#0f172a", "font-size": 12.5, "font-weight": 700,
    }, title));
  }
  if (sub) {
    g.appendChild(el("text", {
      x: x + 12, y: y + 43,
      fill: "#475569", "font-size": 10.5, "font-weight": 500,
    }, sub));
  }
  svg.appendChild(g);
  return g;
}

/* ── OVERVIEW ANIMATED PARTICLE FLOW LINES ──────────────────────────────── */
export function drawOverviewConnections(svgEl, wrapEl) {
  while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
  const wrapRect = wrapEl.getBoundingClientRect();
  if (wrapRect.width < 100 || wrapRect.height < 100) return;

  svgEl.setAttribute("viewBox", `0 0 ${Math.round(wrapRect.width)} ${Math.round(wrapRect.height)}`);
  addArrowDefs(svgEl);

  const anchor = (id, side) => {
    const node = wrapEl.querySelector(`[data-map-id="${id}"]`);
    if (!node) return null;
    const r = node.getBoundingClientRect();
    const x = r.left - wrapRect.left;
    const y = r.top - wrapRect.top;
    if (side === "right") return { x: x + r.width, y: y + r.height / 2 };
    if (side === "left") return { x, y: y + r.height / 2 };
    if (side === "bottom") return { x: x + r.width / 2, y: y + r.height };
    if (side === "top") return { x: x + r.width / 2, y };
    return { x: x + r.width / 2, y: y + r.height / 2 };
  };

  const links = [
    { from: ["sources", "right"], to: ["skills", "left"], color: "#2563eb", marker: "cobalt", dur: "2.8s" },
    { from: ["skills", "right"], to: ["vectors", "left"], color: "#2563eb", marker: "cobalt", dur: "2.6s" },
    { from: ["vectors", "right"], to: ["kb", "left"], color: "#15803d", marker: "emerald", dur: "2.5s" },
    { from: ["kb", "bottom"], to: ["agent", "top"], color: "#15803d", marker: "emerald", dur: "2.2s" },
    { from: ["kb", "left"], to: ["topic", "top"], color: "#6d28d9", marker: "violet", dur: "3.1s", bi: true },
    { from: ["skills", "bottom"], to: ["entity", "top"], color: "#6d28d9", marker: "violet", dur: "3.4s" },
    { from: ["entity", "right"], to: ["topic", "left"], color: "#6d28d9", marker: "violet", dur: "3.2s", dashed: true },
    { from: ["vectors", "bottom"], to: ["topic", "top"], color: "#2563eb", marker: "cobalt", dur: "3.0s", dashed: true },
    { from: ["entity", "bottom"], to: ["scaling", "top"], color: "#b45309", marker: "amber", dur: "3.8s", dashed: true },
    { from: ["agent", "bottom"], to: ["scaling", "top"], color: "#b45309", marker: "amber", dur: "3.6s", dashed: true },
  ];

  links.forEach((lk, idx) => {
    const p1 = anchor(lk.from[0], lk.from[1]);
    const p2 = anchor(lk.to[0], lk.to[1]);
    if (!p1 || !p2) return;

    const dx = (p2.x - p1.x) * 0.45;
    const dy = (p2.y - p1.y) * 0.45;
    let d;
    if (lk.from[1] === "right" && lk.to[1] === "left") {
      d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
    } else if (lk.from[1] === "bottom" && lk.to[1] === "top") {
      d = `M ${p1.x} ${p1.y} C ${p1.x} ${p1.y + dy}, ${p2.x} ${p2.y - dy}, ${p2.x} ${p2.y}`;
    } else {
      d = `M ${p1.x} ${p1.y} Q ${(p1.x + p2.x) / 2} ${p1.y + 42}, ${p2.x} ${p2.y}`;
    }

    const pathId = `flow-path-${idx}`;
    svgEl.appendChild(el("path", {
      id: pathId,
      d,
      class: lk.dashed ? "flow-line flow-line-dashed" : "flow-line",
      stroke: lk.color,
      "marker-end": `url(#arrow-${lk.marker})`,
      "marker-start": lk.bi ? `url(#arrow-${lk.marker})` : null,
    }));

    const dot = el("circle", { r: 4, fill: lk.color, opacity: 0.92 });
    const anim = el("animateMotion", {
      dur: lk.dur,
      repeatCount: "indefinite",
      begin: `${(idx * 0.35).toFixed(2)}s`,
    });
    const mpath = el("mpath", { href: `#${pathId}` });
    anim.appendChild(mpath);
    dot.appendChild(anim);
    svgEl.appendChild(dot);
  });
}

/* ── STAGE METADATA & STEP CAPTIONS ──────────────────────────────────────── */
export const STAGE_META = {
  skills: {
    title: "1. Skills Pipeline & Chunking",
    badges: [
      { text: "GA", cls: "tag-cobalt" },
      { text: "2025-09-01", cls: "tag-neutral" },
    ],
    neighbors: ["vectors", "entity"],
    explainerTitle: "Document Cracking → Split → Embed → Index",
    thesis: "Azure AI Search skillsets split raw policies into overlapping chunks and generate 3072-d vectors at ingestion time.",
    playgroundTitle: "Live Skillset & Indexed Chunks",
    playgroundSub: "Inspects live /api/skills/overview from contoso-policies-skills.",
    frames: [
      "Frame 0 (Paused): Raw policy documents sit in Azure Blob Storage awaiting indexer cracking. Click Step → to trace the skillset.",
      "Frame 1: SplitSkill slices each document into overlapping chunks (~2000 chars) preserving paragraph boundaries and parent_id.",
      "Frame 2: AzureOpenAIEmbeddingSkill calls text-embedding-3-large (3072 dimensions) for every chunk in parallel.",
      "Frame 3: Index Projections write chunk text + float32 vectors into contoso-policies-skills (live count shown on the right).",
    ],
  },
  vectors: {
    title: "2. 4-Way Vector Indexes & Quantization",
    badges: [
      { text: "GA", cls: "tag-cobalt" },
      { text: "4 LIVE INDEXES", cls: "tag-emerald" },
    ],
    neighbors: ["skills", "kb", "topic"],
    explainerTitle: "kNN vs HNSW vs Scalar/Binary Quantization + Hybrid RRF",
    thesis: "Compare exact brute-force recall against hierarchical graphs, 1-bit binary compression with oversampling rescore, and BM25+Vector RRF.",
    playgroundTitle: "Live 4-Way Vector Benchmark",
    playgroundSub: "Queries all 4 Azure indexes simultaneously via /api/vectors/compare.",
    subtabs: [
      { id: "knn", label: "Exhaustive kNN" },
      { id: "hnsw", label: "HNSW Graph" },
      { id: "quant", label: "Binary + Rescore" },
      { id: "hybrid", label: "Hybrid BM25+RRF" },
    ],
    frames: [
      "Frame 0 (Paused): 1,232 policy chunks are indexed across four vector configurations. Select a mode above or click Step →.",
      "Frame 1: Query text is embedded into a 3072-d query vector and dispatched to the selected search structure.",
      "Frame 2: Candidate selection executes — exact scan (kNN), multi-layer greedy hop (HNSW), compressed Hamming candidates (Binary), or parallel BM25+Vector lists (Hybrid).",
      "Frame 3: Oversampling rescoring (full float32) or Reciprocal Rank Fusion (RRF) finalizes the top-K results and Recall@K.",
    ],
  },
  kb: {
    title: "3. Knowledge Base & Retriever 1",
    badges: [
      { text: "PREVIEW", cls: "tag-amber" },
      { text: "LOW EFFORT", cls: "tag-emerald" },
    ],
    neighbors: ["vectors", "entity", "topic", "agent"],
    explainerTitle: "Agentic Query Fan-Out & Remote SharePoint",
    thesis: "Knowledge Bases decompose complex questions into parallel subqueries across Search Indexes and Remote SharePoint, then rank via Retriever 1.",
    playgroundTitle: "Live Knowledge Base Retrieve",
    playgroundSub: "Runs POST /api/kb/retrieve (default low reasoning effort in australiaeast).",
    frames: [
      "Frame 0 (Paused): A user question enters contoso-enterprise-kb with per-user authorization headers. Click Step → to watch query planning.",
      "Frame 1: Reasoning planner (low effort in australiaeast) decomposes the question into targeted subqueries.",
      "Frame 2: Parallel fan-out queries contoso-policies-ks (Search Index) and contoso-sharepoint-remote-ks (Remote SharePoint; ACL freshness follows M365).",
      "Frame 3: Retriever 1 merges references, preserves source provenance, and returns grounded extractive evidence.",
    ],
  },
  entity: {
    title: "4. Entity Graph & GQL Traversal",
    badges: [
      { text: "PREVIEW", cls: "tag-amber" },
      { text: "117 NODES", cls: "tag-violet" },
    ],
    neighbors: ["skills", "kb", "topic"],
    explainerTitle: "Anchor-First GQL Hop Cascade (Live Ontology)",
    thesis: "Structured ontology extraction links Department → Policy → ProgramOrRule → Role/Location for deterministic multi-hop GQL queries.",
    playgroundTitle: "Live GQL & Multi-Hop Graph KB",
    playgroundSub: "Executes real GQL against /api/graph/gql and highlights matched nodes on the left.",
    frames: [
      "Frame 0 (Paused): Live Contoso ontology graph loaded from /api/graph/overview (4 semantic tiers). Click Step → to trace an anchor-first traversal.",
      "Frame 1: Anchor resolution locks onto starting Department entities (e.g., Strategic Sourcing, People & HR).",
      "Frame 2: Hop 1 traverses ownsPolicy edges into governing Policy nodes.",
      "Frame 3: Hop 2 traverses definesRule edges to specific ProgramOrRule constraints.",
      "Frame 4: Hop 3 reaches appliesToRole / appliesInLocation targets and hydrates source blob provenance snippets.",
    ],
  },
  topic: {
    title: "5. Topic Graph Diversity Bucketing",
    badges: [
      { text: "PREVIEW", cls: "tag-amber" },
      { text: "19 CENTROIDS", cls: "tag-violet" },
    ],
    neighbors: ["vectors", "kb", "entity"],
    explainerTitle: "Centroid Bucketing: none vs balanced vs diverse",
    thesis: "Topic Graphs cluster document vectors around 19 semantic centroids to prevent top-K redundancy and surface multi-angle evidence.",
    playgroundTitle: "Live 3-Way Topic Graph Compare",
    playgroundSub: "Runs none, balanced, and diverse simultaneously via /api/topic-graph/compare.",
    subtabs: [
      { id: "none", label: "kind: none" },
      { id: "balanced", label: "kind: balanced" },
      { id: "diverse", label: "kind: diverse" },
    ],
    frames: [
      "Frame 0 (Paused): 19 semantic centroids partition the vector space. Toggle a mode above or click Step →.",
      "Frame 1: Query vector lands near a dominant centroid and draws a candidate pool (minDiversityPoolSize ≥ 250).",
      "Frame 2: Bucketing assigns each candidate to its nearest topic centroid.",
      "Frame 3: Selection mode picks top-K — either concentrated in 1 centroid (none) or spread across distinct topics (balanced / diverse).",
    ],
  },
  agent: {
    title: "6. 2-User Security-Trimmed Prompt Agent",
    badges: [
      { text: "LIVE AUTH", cls: "tag-emerald" },
      { text: "PER-USER ACL", cls: "tag-amber" },
    ],
    neighbors: ["kb", "scaling"],
    explainerTitle: "Per-User Entra Token Propagation & ACL Trimming",
    thesis: "The same Foundry Prompt Agent (gpt-5.6-luna) returns different grounded answers for User A vs User B based on their live Entra JWT.",
    playgroundTitle: "Live 2-User Entra Sign-In & Agent Compare",
    playgroundSub: "Sign in User A and/or User B and invoke /api/agent/compare simultaneously.",
    subtabs: [
      { id: "userA", label: "Simulate User A (Full Access)" },
      { id: "userB", label: "Simulate User B (Restricted)" },
    ],
    frames: [
      "Frame 0 (Paused): Toggle User A / User B above, then click Step → to trace how per-user tokens enforce document security trimming.",
      "Frame 1: Client passes the user's Entra JWT via structured_inputs.search_auth_token to the Foundry Responses API.",
      "Frame 2: Prompt Agent invokes the Knowledge Base MCP tool, forwarding the token in x-ms-query-source-authorization.",
      "Frame 3: Search & Remote SharePoint trim unauthorized documents before synthesis (Remote SharePoint ACL freshness follows M365).",
    ],
  },
  scaling: {
    title: "7. Scaling: Replicas × Partitions vs Serverless",
    badges: [
      { text: "SERVERLESS PREVIEW", cls: "tag-amber" },
      { text: "COST MODEL", cls: "tag-cobalt" },
    ],
    neighbors: ["vectors", "agent"],
    explainerTitle: "Provisioned Search Units vs Elastic Serverless (Preview)",
    thesis: "Compare fixed Replicas × Partitions capacity against Serverless elastic compute that scales to 0 CU/h after ~10m idle (storage still billed).",
    playgroundTitle: "Interactive Capacity & Cost Estimator",
    playgroundSub: "Model Search Units (R × P) alongside live footprint metrics from /api/vectors/stats.",
    frames: [
      "Frame 0 (Paused): Compare provisioned Search Units (Replicas × Partitions) with elastic Serverless (Preview). Click Step →.",
      "Frame 1: Provisioned tier scales QPS horizontally with Replicas and storage/index size with Partitions (SU = R × P billed 24/7).",
      "Frame 2: Serverless (Preview) auto-scales Compute Units (CU/h) dynamically during traffic spikes without manual replica planning.",
      "Frame 3: After ~10 minutes idle, Serverless drops compute to 0 CU/h — note storage (GB/mo) is still billed (never zero total idle cost).",
    ],
  },
};

/* ── STAGE DIAGRAM RENDERER ──────────────────────────────────────────────── */
export function renderStageDiagram(container, stageId, step, submode, data = {}) {
  while (container.firstChild) container.removeChild(container.firstChild);
  const svg = makeSvg(680, 360);
  addArrowDefs(svg);

  if (stageId === "skills") drawSkillsDiagram(svg, step, data);
  else if (stageId === "vectors") drawVectorsDiagram(svg, step, submode || "quant", data);
  else if (stageId === "kb") drawKbDiagram(svg, step);
  else if (stageId === "entity") drawEntityDiagram(svg, step, data);
  else if (stageId === "topic") drawTopicDiagram(svg, step, submode || "diverse");
  else if (stageId === "agent") drawAgentDiagram(svg, step, submode || "userA");
  else if (stageId === "scaling") drawScalingDiagram(svg, step, data);

  container.appendChild(svg);
}

function drawSkillsDiagram(svg, step, data) {
  const docCount = data.skillsOverview?.indexStats?.documentCount ?? 29;
  const stages = [
    { x: 24, y: 115, w: 132, h: 120, title: "Blob Source", sub: "Contoso Policies", accent: "#64748b", active: step >= 0 },
    { x: 188, y: 115, w: 136, h: 120, title: "SplitSkill", sub: "2000c + overlap", accent: "#2563eb", active: step >= 1 },
    { x: 356, y: 115, w: 142, h: 120, title: "EmbeddingSkill", sub: "3072-d float32", accent: "#6d28d9", active: step >= 2 },
    { x: 530, y: 115, w: 128, h: 120, title: "Search Index", sub: `${docCount} live chunks`, accent: "#15803d", active: step >= 3 },
  ];

  // Top pipeline header
  svg.appendChild(el("text", { x: 24, y: 36, fill: "#475569", "font-size": 11.5, "font-weight": 700 }, "INGESTION SKILLSET PIPELINE (contoso-policies-skillset)"));

  // Connectors
  const arrowX = [[156, 188, 1], [324, 356, 2], [498, 530, 3]];
  for (const [x1, x2, req] of arrowX) {
    svg.appendChild(el("line", {
      x1, y1: 175, x2, y2: 175,
      stroke: step >= req ? "#2563eb" : "#cbd5e1",
      "stroke-width": step >= req ? 2.5 : 1.5,
      "marker-end": step >= req ? "url(#arrow-cobalt)" : "url(#arrow-slate)",
    }));
  }

  stages.forEach((s, i) => {
    box(svg, { ...s, opacity: step >= i ? 1 : 0.45 });
  });

  // Visual detail inside boxes depending on step
  // Blob pages
  for (let i = 0; i < 3; i++) {
    svg.appendChild(el("rect", {
      x: 42 + i * 10, y: 176 + i * 6, width: 64, height: 28, rx: 3,
      fill: "#f1f5f9", stroke: "#94a3b8", "stroke-width": 1,
    }));
  }

  // Split chunks
  if (step >= 1) {
    for (let i = 0; i < 4; i++) {
      svg.appendChild(el("rect", {
        x: 202 + i * 26, y: 184, width: 22, height: 30, rx: 3,
        fill: "#eff6ff", stroke: "#2563eb", "stroke-width": 1.2,
      }));
    }
    svg.appendChild(el("text", { x: 202, y: 228, fill: "#2563eb", "font-size": 9.5, "font-weight": 600 }, "overlap preserved"));
  }

  // Vector bars
  if (step >= 2) {
    const heights = [18, 28, 12, 24, 30, 16, 22, 14];
    heights.forEach((bh, idx) => {
      svg.appendChild(el("rect", {
        x: 372 + idx * 14, y: 218 - bh, width: 9, height: bh, rx: 2,
        fill: "#6d28d9", opacity: 0.85,
      }));
    });
  }

  // Index rows
  if (step >= 3) {
    for (let r = 0; r < 3; r++) {
      svg.appendChild(el("rect", {
        x: 544, y: 174 + r * 16, width: 100, height: 11, rx: 2,
        fill: "#f0fdf4", stroke: "#15803d", "stroke-width": 1,
      }));
    }
  }

  // Bottom progress rail
  svg.appendChild(el("rect", { x: 24, y: 292, width: 634, height: 36, rx: 6, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("text", { x: 40, y: 314, fill: "#334155", "font-size": 11.5, "font-weight": 600 },
    step === 0 ? "Status: Paused on Frame 0 — Click Step → to advance pipeline."
      : step === 1 ? "SplitSkill: Fixed-window chunking with character overlap prevents sentence truncation."
      : step === 2 ? "AzureOpenAIEmbeddingSkill: text-embedding-3-large maps semantics to 3072-d space."
      : `Index Projection: ${docCount} searchable chunks live in Azure AI Search.`
  ));
}

function drawVectorsDiagram(svg, step, mode) {
  svg.appendChild(el("text", { x: 24, y: 30, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    `VECTOR SEARCH MECHANICS — MODE: ${mode.toUpperCase()}`
  ));

  // Query vector node
  box(svg, { x: 24, y: 120, w: 124, h: 96, title: "Query Vector", sub: "3072-d float32", accent: "#2563eb", active: step >= 1 });

  // Middle structure box
  const modeInfo = {
    knn: { title: "Exhaustive kNN", sub: "100% brute-force scan", accent: "#64748b" },
    hnsw: { title: "HNSW Multi-Layer", sub: "m=4, efC=400, efS=500", accent: "#2563eb" },
    quant: { title: "Binary 1-bit + Oversample", sub: "~28x smaller RAM", accent: "#6d28d9" },
    hybrid: { title: "Hybrid BM25 + Vector", sub: "Parallel Lexical + Dense", accent: "#15803d" },
  }[mode] || { title: "HNSW", sub: "", accent: "#2563eb" };

  box(svg, { x: 194, y: 58, w: 280, h: 220, title: modeInfo.title, sub: modeInfo.sub, accent: modeInfo.accent, active: step >= 2 });

  // Result box
  box(svg, {
    x: 520, y: 112, w: 138, h: 112,
    title: step >= 3 ? (mode === "hybrid" ? "RRF Fusion Top-K" : mode === "quant" ? "Float32 Rescore" : "Top-K Ranked") : "Top-K Output",
    sub: step >= 3 ? "Recall@K verified" : "Pending step",
    accent: "#15803d", active: step >= 3, opacity: step >= 3 ? 1 : 0.5,
  });

  // Arrows
  svg.appendChild(el("line", {
    x1: 148, y1: 168, x2: 194, y2: 168,
    stroke: step >= 1 ? "#2563eb" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 1 ? "url(#arrow-cobalt)" : "url(#arrow-slate)",
  }));
  svg.appendChild(el("line", {
    x1: 474, y1: 168, x2: 520, y2: 168,
    stroke: step >= 3 ? "#15803d" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 3 ? "url(#arrow-emerald)" : "url(#arrow-slate)",
  }));

  // Mode-specific inner visualization
  if (mode === "knn") {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 8; c++) {
        const visited = step >= 2;
        svg.appendChild(el("circle", {
          cx: 222 + c * 30, cy: 134 + r * 32, r: 7,
          fill: visited ? "#dbeafe" : "#f1f5f9",
          stroke: visited ? "#2563eb" : "#94a3b8", "stroke-width": 1.4,
        }));
      }
    }
  } else if (mode === "hnsw") {
    // 3 hierarchical layers
    const ys = [132, 184, 238];
    ys.forEach((ly, li) => {
      svg.appendChild(el("rect", { x: 214, y: ly - 16, width: 240, height: 34, rx: 4, fill: "#f8fafc", stroke: "#e2e8f0" }));
      svg.appendChild(el("text", { x: 220, y: ly + 4, fill: "#64748b", "font-size": 9.5, "font-weight": 700 }, `L${2 - li}`));
      const count = 3 + li * 2;
      for (let j = 0; j < count; j++) {
        const cx = 256 + j * (180 / Math.max(count - 1, 1));
        const activeDot = step >= 2 && j === Math.min(li + 1, count - 1);
        svg.appendChild(el("circle", {
          cx, cy: ly + 1, r: activeDot ? 6.5 : 4.5,
          fill: activeDot ? "#2563eb" : "#cbd5e1",
        }));
      }
    });
    if (step >= 2) {
      svg.appendChild(el("path", {
        d: "M 256 133 L 346 133 L 346 185 L 391 239",
        fill: "none", stroke: "#2563eb", "stroke-width": 2, "stroke-dasharray": "4 3",
      }));
    }
  } else if (mode === "quant") {
    // Bit compression visual
    svg.appendChild(el("rect", { x: 214, y: 122, width: 240, height: 36, rx: 4, fill: "#f5f3ff", stroke: "#ddd6fe" }));
    svg.appendChild(el("text", { x: 224, y: 144, fill: "#6d28d9", "font-size": 11, "font-family": "monospace", "font-weight": 700 },
      "10110010 01101101 11001001 ..."
    ));
    svg.appendChild(el("text", { x: 214, y: 184, fill: "#334155", "font-size": 11, "font-weight": 600 },
      step >= 2 ? "1. Fast Hamming search fetches k × oversampling" : "32-bit float → 1-bit binary (536 KB RAM)"
    ));
    svg.appendChild(el("rect", {
      x: 214, y: 202, width: 240, height: 42, rx: 4,
      fill: step >= 3 ? "#f0fdf4" : "#f8fafc",
      stroke: step >= 3 ? "#15803d" : "#cbd5e1",
    }));
    svg.appendChild(el("text", { x: 224, y: 227, fill: step >= 3 ? "#15803d" : "#64748b", "font-size": 11, "font-weight": 600 },
      "2. Rescore candidates with original float32"
    ));
  } else {
    // Hybrid BM25 + Vector RRF
    box(svg, { x: 214, y: 120, w: 112, h: 124, title: "BM25 Lexical", sub: "Exact keywords", accent: "#b45309", active: step >= 2 });
    box(svg, { x: 342, y: 120, w: 112, h: 124, title: "Dense Vector", sub: "Semantic intent", accent: "#2563eb", active: step >= 2 });
    if (step >= 2) {
      svg.appendChild(el("text", { x: 224, y: 204, fill: "#b45309", "font-size": 10.5, "font-weight": 600 }, "1/(60+rank)"));
      svg.appendChild(el("text", { x: 352, y: 204, fill: "#2563eb", "font-size": 10.5, "font-weight": 600 }, "1/(60+rank)"));
    }
  }

  // Bottom bar
  svg.appendChild(el("rect", { x: 24, y: 302, width: 634, height: 36, rx: 6, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("text", { x: 40, y: 324, fill: "#334155", "font-size": 11.5, "font-weight": 600 },
    "Compare live RAM footprint & Recall@K in the right-hand benchmark panel."
  ));
}

function drawKbDiagram(svg, step) {
  svg.appendChild(el("text", { x: 24, y: 30, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    "AGENTIC KNOWLEDGE BASE — FAN-OUT & RETRIEVER 1 (LOW EFFORT)"
  ));

  box(svg, { x: 24, y: 128, w: 136, h: 92, title: "User Question", sub: "+ Entra JWT", accent: "#15803d", active: step >= 0 });
  box(svg, { x: 196, y: 116, w: 148, h: 116, title: "Query Planner", sub: "Effort: low (AUE)", accent: "#2563eb", active: step >= 1 });

  box(svg, { x: 392, y: 60, w: 152, h: 92, title: "Search Index KS", sub: "contoso-policies-ks", accent: "#2563eb", active: step >= 2, opacity: step >= 2 ? 1 : 0.45 });
  box(svg, { x: 392, y: 186, w: 152, h: 98, title: "Remote SharePoint", sub: "ACL follows M365", accent: "#b45309", active: step >= 2, opacity: step >= 2 ? 1 : 0.45 });

  box(svg, { x: 576, y: 118, w: 92, h: 112, title: "Retriever 1", sub: "Grounded", accent: "#15803d", active: step >= 3, opacity: step >= 3 ? 1 : 0.45 });

  // Connections
  svg.appendChild(el("line", {
    x1: 160, y1: 174, x2: 196, y2: 174,
    stroke: step >= 1 ? "#2563eb" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 1 ? "url(#arrow-cobalt)" : "url(#arrow-slate)",
  }));

  svg.appendChild(el("path", {
    d: "M 344 152 C 368 152, 368 106, 392 106",
    fill: "none", stroke: step >= 2 ? "#2563eb" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 2 ? "url(#arrow-cobalt)" : "url(#arrow-slate)",
  }));
  svg.appendChild(el("path", {
    d: "M 344 196 C 368 196, 368 235, 392 235",
    fill: "none", stroke: step >= 2 ? "#b45309" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 2 ? "url(#arrow-amber)" : "url(#arrow-slate)",
  }));

  svg.appendChild(el("path", {
    d: "M 544 106 C 562 106, 562 152, 576 152",
    fill: "none", stroke: step >= 3 ? "#15803d" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 3 ? "url(#arrow-emerald)" : "url(#arrow-slate)",
  }));
  svg.appendChild(el("path", {
    d: "M 544 235 C 562 235, 562 196, 576 196",
    fill: "none", stroke: step >= 3 ? "#15803d" : "#cbd5e1", "stroke-width": 2.2,
    "marker-end": step >= 3 ? "url(#arrow-emerald)" : "url(#arrow-slate)",
  }));

  svg.appendChild(el("rect", { x: 24, y: 304, width: 644, height: 36, rx: 6, fill: "#fffbeb", stroke: "#fde68a" }));
  svg.appendChild(el("text", { x: 38, y: 326, fill: "#78350f", "font-size": 11, "font-weight": 600 },
    "Fact check: Remote SharePoint ACL freshness follows M365 propagation (not immediate). Keep reasoning effort = low in australiaeast."
  ));
}

function drawEntityDiagram(svg, step, data) {
  const graph = data.graphOverview;
  const highlights = data.entityHighlights || new Set();
  const nodes = graph?.nodes || [];
  const edges = graph?.edges || [];

  svg.appendChild(el("text", { x: 24, y: 26, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    `LIVE ENTITY GRAPH (${nodes.length || 117} NODES · ${edges.length || 109} EDGES) — 4 ONTOLOGY TIERS`
  ));

  const tiers = [
    { type: "Department", x: 92, color: "#2563eb", label: "Department", minStep: 1 },
    { type: "Policy", x: 264, color: "#6d28d9", label: "Policy", minStep: 2 },
    { type: "ProgramOrRule", x: 444, color: "#15803d", label: "Program / Rule", minStep: 3 },
    { type: "Role", x: 604, color: "#b45309", label: "Role / Location", minStep: 4 },
  ];

  // Column headers
  tiers.forEach((t) => {
    svg.appendChild(el("text", {
      x: t.x, y: 50, "text-anchor": "middle", fill: t.color,
      "font-size": 10.5, "font-weight": 700,
    }, t.label));
  });

  // Group live nodes by tier (cap visible plotted nodes cleanly while preserving real topology)
  const grouped = { Department: [], Policy: [], ProgramOrRule: [], Role: [] };
  for (const n of nodes) {
    if (n.type === "Location") grouped.Role.push(n);
    else if (grouped[n.type]) grouped[n.type].push(n);
  }

  const posMap = new Map();
  tiers.forEach((t) => {
    const list = grouped[t.type].slice(0, 14);
    const count = Math.max(list.length, 1);
    list.forEach((n, idx) => {
      const y = 72 + (idx / Math.max(count - 1, 1)) * 246;
      posMap.set(n.id, { x: t.x, y, color: t.color, minStep: t.minStep, label: n.label });
    });
  });

  // Draw edges
  for (const e of edges) {
    const p1 = posMap.get(e.source);
    const p2 = posMap.get(e.target);
    if (!p1 || !p2) continue;
    const isHit = highlights.size > 0 && (highlights.has(e.source) || highlights.has(e.target));
    const isStepActive = step === 0 || (step >= p2.minStep);
    svg.appendChild(el("line", {
      x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
      stroke: isHit ? "#6d28d9" : isStepActive ? "#94a3b8" : "#e2e8f0",
      "stroke-width": isHit ? 2.2 : 1,
      opacity: isHit ? 0.95 : isStepActive ? 0.48 : 0.2,
    }));
  }

  // Draw nodes
  for (const [id, p] of posMap.entries()) {
    const isHit = highlights.has(id);
    const isStepActive = step === 0 || step >= p.minStep;
    const r = isHit ? 7 : 4.5;
    const circle = el("circle", {
      cx: p.x, cy: p.y, r,
      fill: isHit ? "#6d28d9" : isStepActive ? p.color : "#cbd5e1",
      stroke: isHit ? "#ffffff" : "none",
      "stroke-width": isHit ? 2 : 0,
      opacity: isStepActive || isHit ? 1 : 0.35,
    });
    const titleEl = el("title", {}, id);
    circle.appendChild(titleEl);
    svg.appendChild(circle);

    if (isHit || (step >= p.minStep && p.minStep === step && step > 0)) {
      const short = id.length > 20 ? `${id.slice(0, 19)}…` : id;
      svg.appendChild(el("text", {
        x: p.x + (p.x > 520 ? -8 : 8),
        y: p.y + 3,
        "text-anchor": p.x > 520 ? "end" : "start",
        fill: "#0f172a",
        stroke: "#f8fafc",
        "stroke-width": 3,
        "paint-order": "stroke",
        "font-size": 9,
        "font-weight": isHit ? 700 : 600,
      }, short));
    }
  }

  // Footer
  svg.appendChild(el("rect", { x: 24, y: 328, width: 632, height: 24, rx: 4, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("text", { x: 36, y: 344, fill: "#334155", "font-size": 10.5, "font-weight": 600 },
    highlights.size > 0
      ? `Live GQL matched ${highlights.size} entities (highlighted in violet).`
      : "Run any GQL query on the right to highlight matching live entities here."
  ));
}

function drawTopicDiagram(svg, step, mode) {
  svg.appendChild(el("text", { x: 24, y: 28, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    `TOPIC GRAPH (19 CENTROIDS) — SELECTION MODE: ${mode.toUpperCase()}`
  ));

  // Draw 19 deterministic semantic centroids across the 2D projection
  const colors = ["#2563eb", "#6d28d9", "#15803d", "#b45309", "#0891b2", "#be185d"];
  const centroids = [];
  for (let i = 0; i < 19; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const cx = 92 + col * 124 + (row % 2 ? 32 : 0);
    const cy = 84 + row * 66;
    centroids.push({ id: i, cx, cy, color: colors[i % colors.length] });
  }

  // Query star
  const qx = 248;
  const qy = 148;

  // Candidate pool halo on step >= 1
  if (step >= 1) {
    svg.appendChild(el("circle", {
      cx: qx, cy: qy, r: mode === "none" ? 68 : mode === "balanced" ? 132 : 185,
      fill: "#eff6ff", stroke: "#2563eb", "stroke-width": 1.5, "stroke-dasharray": "5 4", opacity: 0.55,
    }));
  }

  // Centroids & cluster dots
  centroids.forEach((c, idx) => {
    const dist = Math.hypot(c.cx - qx, c.cy - qy);
    const inPool = step >= 2 && dist < (mode === "none" ? 95 : mode === "balanced" ? 160 : 230);
    svg.appendChild(el("circle", {
      cx: c.cx, cy: c.cy, r: inPool ? 24 : 18,
      fill: inPool ? "#ffffff" : "#f8fafc",
      stroke: inPool ? c.color : "#cbd5e1",
      "stroke-width": inPool ? 1.8 : 1,
      opacity: inPool ? 0.95 : 0.6,
    }));
    svg.appendChild(el("circle", {
      cx: c.cx, cy: c.cy, r: 4, fill: c.color,
    }));
    svg.appendChild(el("text", {
      x: c.cx, y: c.cy + 15, "text-anchor": "middle", fill: "#64748b", "font-size": 8.5, "font-weight": 600,
    }, `T${idx + 1}`));
  });

  // Selected top-K markers on step >= 3
  if (step >= 3) {
    const picks = mode === "none"
      ? [centroids[6], centroids[6], centroids[6], centroids[6], centroids[6], centroids[1]]
      : mode === "balanced"
        ? [centroids[6], centroids[6], centroids[1], centroids[7], centroids[11], centroids[5]]
        : [centroids[6], centroids[1], centroids[7], centroids[11], centroids[5], centroids[12]];

    picks.forEach((c, k) => {
      const ang = (k / picks.length) * Math.PI * 2;
      const px = c.cx + Math.cos(ang) * 11;
      const py = c.cy + Math.sin(ang) * 11;
      svg.appendChild(el("circle", { cx: px, cy: py, r: 5.5, fill: "#0f172a", stroke: "#ffffff", "stroke-width": 1.5 }));
    });
  }

  // Query marker
  svg.appendChild(el("rect", { x: qx - 7, y: qy - 7, width: 14, height: 14, rx: 3, fill: "#2563eb", stroke: "#ffffff", "stroke-width": 2 }));
  svg.appendChild(el("text", { x: qx + 12, y: qy + 4, fill: "#1d4ed8", "font-size": 10.5, "font-weight": 700 }, "Query"));

  // Footer
  svg.appendChild(el("rect", { x: 24, y: 318, width: 632, height: 30, rx: 5, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("text", { x: 36, y: 337, fill: "#334155", "font-size": 11, "font-weight": 600 },
    mode === "none" ? "none: Top-K packs into 1–2 nearest centroids (redundant chunks)."
      : mode === "balanced" ? "balanced: Balances relevance with multi-centroid coverage (pool ≥ 250)."
      : "diverse: Maximizes unique topic breadth using diversityFactor."
  ));
}

function drawAgentDiagram(svg, step, userMode) {
  const isUserA = userMode !== "userB";
  svg.appendChild(el("text", { x: 24, y: 28, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    `2-USER SECURITY-TRIMMED PROMPT AGENT — ACTIVE SIM: ${isUserA ? "USER A (FULL ACCESS)" : "USER B (RESTRICTED)"}`
  ));

  box(svg, {
    x: 24, y: 112, w: 136, h: 110,
    title: isUserA ? "User A JWT" : "User B JWT",
    sub: isUserA ? "Admin / Full ACL" : "Standard / Trimmed",
    accent: isUserA ? "#15803d" : "#b45309",
    active: step >= 1,
  });

  box(svg, {
    x: 196, y: 112, w: 146, h: 110,
    title: "Prompt Agent",
    sub: "gpt-5.6-luna + MCP",
    accent: "#2563eb",
    active: step >= 1,
  });

  box(svg, {
    x: 374, y: 112, w: 150, h: 110,
    title: "Knowledge Base",
    sub: "x-ms-query-source-auth",
    accent: "#6d28d9",
    active: step >= 2,
  });

  box(svg, {
    x: 554, y: 74, w: 110, h: 80,
    title: "Public Docs",
    sub: "Visible to A & B",
    accent: "#15803d",
    active: step >= 3,
  });

  box(svg, {
    x: 554, y: 178, w: 110, h: 80,
    title: "Exec / HR Docs",
    sub: isUserA ? "Allowed (A)" : "Trimmed (B)",
    accent: isUserA ? "#15803d" : "#b91c1c",
    fill: isUserA ? "#ffffff" : "#fef2f2",
    active: step >= 3,
  });

  // Arrows
  svg.appendChild(el("line", { x1: 160, y1: 167, x2: 196, y2: 167, stroke: step >= 1 ? "#2563eb" : "#cbd5e1", "stroke-width": 2.2, "marker-end": step >= 1 ? "url(#arrow-cobalt)" : "url(#arrow-slate)" }));
  svg.appendChild(el("line", { x1: 342, y1: 167, x2: 378, y2: 167, stroke: step >= 2 ? "#6d28d9" : "#cbd5e1", "stroke-width": 2.2, "marker-end": step >= 2 ? "url(#arrow-violet)" : "url(#arrow-slate)" }));
  svg.appendChild(el("path", { d: "M 520 150 C 538 150, 538 114, 554 114", fill: "none", stroke: step >= 3 ? "#15803d" : "#cbd5e1", "stroke-width": 2.2, "marker-end": step >= 3 ? "url(#arrow-emerald)" : "url(#arrow-slate)" }));
  svg.appendChild(el("path", { d: "M 520 184 C 538 184, 538 218, 554 218", fill: "none", stroke: step >= 3 ? (isUserA ? "#15803d" : "#b91c1c") : "#cbd5e1", "stroke-width": 2.2, "stroke-dasharray": isUserA ? null : "5 4" }));

  svg.appendChild(el("rect", { x: 24, y: 298, width: 640, height: 38, rx: 6, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("text", { x: 38, y: 321, fill: "#334155", "font-size": 11, "font-weight": 600 },
    isUserA
      ? "User A receives citations from both Public & Exec/HR documents via live Entra token passthrough."
      : "User B's token trims Exec/HR documents at retrieval time before the LLM ever sees them."
  ));
}

function drawScalingDiagram(svg, step) {
  svg.appendChild(el("text", { x: 24, y: 28, fill: "#475569", "font-size": 11.5, "font-weight": 700 },
    "PROVISIONED (REPLICAS × PARTITIONS) VS SERVERLESS (PREVIEW)"
  ));

  // Chart axes
  svg.appendChild(el("rect", { x: 36, y: 52, width: 616, height: 222, rx: 6, fill: "#ffffff", stroke: "#e2e8f0" }));
  svg.appendChild(el("line", { x1: 66, y1: 244, x2: 632, y2: 244, stroke: "#94a3b8", "stroke-width": 1.2 }));
  svg.appendChild(el("line", { x1: 66, y1: 72, x2: 66, y2: 244, stroke: "#94a3b8", "stroke-width": 1.2 }));
  svg.appendChild(el("text", { x: 74, y: 86, fill: "#64748b", "font-size": 10, "font-weight": 600 }, "Compute / Billing"));
  svg.appendChild(el("text", { x: 560, y: 262, fill: "#64748b", "font-size": 10, "font-weight": 600 }, "Time (24h)"));

  // Storage baseline (always billed!)
  svg.appendChild(el("line", { x1: 66, y1: 228, x2: 632, y2: 228, stroke: "#b45309", "stroke-width": 2, "stroke-dasharray": "6 4" }));
  svg.appendChild(el("text", { x: 422, y: 222, fill: "#b45309", "font-size": 10, "font-weight": 700 }, "Storage GB/mo floor (always billed)"));

  // Provisioned flat ceiling
  if (step >= 1) {
    svg.appendChild(el("line", { x1: 66, y1: 112, x2: 632, y2: 112, stroke: "#2563eb", "stroke-width": 2.5 }));
    svg.appendChild(el("text", { x: 78, y: 104, fill: "#2563eb", "font-size": 11, "font-weight": 700 }, "Provisioned: Search Units (R × P) — fixed 24/7 capacity"));
  }

  // Serverless elastic burst + scale to 0 CU/h after ~10m idle
  if (step >= 2) {
    const curve = "M 66 228 L 130 228 C 155 228, 165 130, 195 130 C 225 130, 235 160, 265 160 C 290 160, 305 228, 330 228 L 430 228 C 455 228, 470 96, 505 96 C 540 96, 555 228, 585 228 L 632 228";
    svg.appendChild(el("path", { d: curve, fill: "none", stroke: "#15803d", "stroke-width": 3 }));
    svg.appendChild(el("text", { x: 438, y: 88, fill: "#15803d", "font-size": 11, "font-weight": 700 }, "Serverless (Preview): elastic CU/h"));
  }

  if (step >= 3) {
    svg.appendChild(el("rect", { x: 332, y: 184, width: 106, height: 32, rx: 4, fill: "#f0fdf4", stroke: "#15803d" }));
    svg.appendChild(el("text", { x: 385, y: 198, "text-anchor": "middle", fill: "#15803d", "font-size": 9.5, "font-weight": 700 }, "~10m idle →"));
    svg.appendChild(el("text", { x: 385, y: 211, "text-anchor": "middle", fill: "#15803d", "font-size": 9.5, "font-weight": 700 }, "0 CU/h compute"));
  }

  svg.appendChild(el("rect", { x: 24, y: 294, width: 632, height: 42, rx: 6, fill: "#fffbeb", stroke: "#fde68a" }));
  svg.appendChild(el("text", { x: 36, y: 319, fill: "#78350f", "font-size": 11, "font-weight": 600 },
    "Fact check: Serverless scales compute to 0 CU/h after ~10m idle, but storage (GB/mo) is still billed — never claim zero idle cost."
  ));
}
