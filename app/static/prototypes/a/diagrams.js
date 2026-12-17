/* ==========================================================================
   Foundry IQ — Direction A: Kinetic Editorial Canvas Diagrams
   HiDPI crisp vector rendering, paused on Frame 0 until Step -> is clicked.
   ========================================================================== */

(function () {
  "use strict";

  const COLORS = {
    ink: "#0f172a",
    secondary: "#475569",
    muted: "#64748b",
    line: "#cbd5e1",
    hairline: "#e2e8f0",
    surface: "#ffffff",
    subtle: "#f4f6f9",
    cobalt: "#2563eb",
    cobaltSoft: "#eff6ff",
    cobaltBorder: "#93c5fd",
    violet: "#6d28d9",
    violetSoft: "#f5f3ff",
    violetBorder: "#c4b5fd",
    emerald: "#15803d",
    emeraldSoft: "#f0fdf4",
    emeraldBorder: "#86efac",
    amber: "#b45309",
    amberSoft: "#fffbeb",
    amberBorder: "#fcd34d",
    crimson: "#dc2626",
    crimsonSoft: "#fef2f2",
    crimsonBorder: "#fca5a5",
  };

  const FONT_SANS = '"Inter", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO = '"JetBrains Mono", "SF Mono", ui-monospace, monospace';

  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawCard(ctx, x, y, w, h, opts) {
    const o = opts || {};
    roundRect(ctx, x, y, w, h, o.r || 4);
    ctx.fillStyle = o.fill || COLORS.surface;
    ctx.fill();
    ctx.lineWidth = o.lineWidth || 1.25;
    ctx.strokeStyle = o.stroke || COLORS.line;
    ctx.stroke();
  }

  function drawBadge(ctx, x, y, text, fg, bg, border) {
    ctx.save();
    ctx.font = `700 10.5px ${FONT_MONO}`;
    const padX = 7;
    const tw = ctx.measureText(text).width;
    const w = tw + padX * 2;
    const h = 20;
    roundRect(ctx, x, y, w, h, 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(text, x + padX, y + h / 2 + 0.5);
    ctx.restore();
    return w;
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, dashed, progress) {
    const p = progress === undefined ? 1 : Math.max(0, Math.min(1, progress));
    if (p <= 0.01) return;
    const cx = x1 + (x2 - x1) * p;
    const cy = y1 + (y2 - y1) * p;
    ctx.save();
    ctx.strokeStyle = color || COLORS.line;
    ctx.fillStyle = color || COLORS.line;
    ctx.lineWidth = 1.75;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    if (p > 0.85) {
      const ang = Math.atan2(y2 - y1, x2 - x1);
      const head = 7;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - head * Math.cos(ang - 0.42), cy - head * Math.sin(ang - 0.42));
      ctx.lineTo(cx - head * Math.cos(ang + 0.42), cy - head * Math.sin(ang + 0.42));
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawText(ctx, text, x, y, opts) {
    const o = opts || {};
    ctx.save();
    ctx.font = o.font || `500 12px ${FONT_SANS}`;
    ctx.fillStyle = o.color || COLORS.ink;
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.baseline || "alphabetic";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  function easeOutCubic(t) {
    return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
  }

  /* ------------------------------------------------------------------------
     Diagram Specifications & Frame Captions
     ------------------------------------------------------------------------ */
  const DIAGRAM_META = {
    skills: {
      maxFrame: 3,
      captions: [
        "Frame 0 (Paused): Raw Contoso policy document enters the Azure AI Search indexer pipeline.",
        "Frame 1: SplitSkill slices the document into overlapping 2,000-character chunks (200-char overlap preserves boundary context).",
        "Frame 2: AzureOpenAIEmbeddingSkill (text-embedding-3-large) projects each chunk into a 3,072-dim float32 vector stream.",
        "Frame 3: IndexProjections fans out 1 parent document into N searchable child rows (chunk_id, parent_id, text_vector).",
      ],
      factNote: "Skillset: contoso-policies-skillset · Index: contoso-policies-skills",
    },
    vectors: {
      maxFrame: 3,
      modes: {
        knn: {
          label: "Exhaustive kNN",
          captions: [
            "Frame 0 (Paused): Exhaustive kNN stores raw float32 vectors on disk with no graph approximation.",
            "Frame 1: Query vector streams linearly across every stored document vector (O(N) full scan).",
            "Frame 2: Exact cosine similarity is computed for every candidate — zero approximation error.",
            "Frame 3: Exact Top-K baseline (100% Recall@K) used to benchmark HNSW and quantized indexes.",
          ],
          factNote: "Index: vec-exact-knn · 100% exact baseline",
        },
        hnsw: {
          label: "HNSW 3D Layers",
          captions: [
            "Frame 0 (Paused): HNSW organizes vectors into hierarchical navigable small-world layers (m=4, efC=400, efS=500).",
            "Frame 1: Entry point lands on sparse Layer 2 express highway and takes long-range greedy hops.",
            "Frame 2: Search descends to Layer 1 mid-density graph, narrowing toward the local neighborhood.",
            "Frame 3: Final local traversal on dense Layer 0 yields approximate Top-K in sub-linear O(log N) time.",
          ],
          factNote: "Index: vec-hnsw-float32 · m=4, efConstruction=400, efSearch=500",
        },
        quant: {
          label: "Scalar & Binary Quantization",
          captions: [
            "Frame 0 (Paused): Uncompressed float32 vectors occupy 100% baseline RAM (3,072 dims × 4 bytes = 12 KB/vec).",
            "Frame 1: Scalar int8 shrinks raw vectors up to 4× (~2.8× with HNSW overhead); Binary 1-bit shrinks ~28×.",
            "Frame 2: Oversampling (e.g. 4×) fetches a wider quantized candidate pool from RAM to protect recall.",
            "Frame 3: Full-precision float32 vectors are read from disk to rescore only the oversampled candidates.",
          ],
          factNote: "Scalar: ~2.8× w/ HNSW · Binary: ~28× smaller + oversampling rescore",
        },
        hybrid: {
          label: "Hybrid BM25 + RRF + L2",
          captions: [
            "Frame 0 (Paused): User query enters both lexical (BM25) and semantic (Vector) retrieval lanes in parallel.",
            "Frame 1: BM25 scores exact term matches while HNSW scores dense semantic proximity independently.",
            "Frame 2: Reciprocal Rank Fusion (RRF, k=60) merges ranked lists via 1 / (60 + rank) without score normalization.",
            "Frame 3: L2 Semantic Cross-Encoder reranks top fused candidates for highest precision on natural language.",
          ],
          factNote: "RRF formula: sum(1 / (60 + rank_i)) -> L2 Cross-Encoder",
        },
      },
    },
    kb: {
      maxFrame: 3,
      captions: [
        "Frame 0 (Paused): Agentic Knowledge Base (contoso-enterprise-kb) sits above multiple enterprise Knowledge Sources.",
        "Frame 1: Query Planner (low reasoning effort in australiaeast) decomposes the question into parallel subqueries.",
        "Frame 2: Fan-out executes across Search Index (contoso-policies-ks) & Remote SharePoint (freshness follows M365).",
        "Frame 3: Retriever 1 merges grounded extractive citations — cutting blended latency from 5.09s (medium) to 0.76s (auto).",
      ],
      factNote: "PREVIEW · Standard Knowledge Retrieval plan · SharePoint freshness follows M365",
    },
    entity: {
      maxFrame: 4,
      captions: [
        "Frame 0 (Paused): Unified connected Entity Graph (Department → Policy → ProgramOrRule → Role / Location).",
        "Frame 1: Anchor resolution pins the starting entity node from the GQL MATCH clause.",
        "Frame 2: Hop 1 traverses typed edges (ownsPolicy, definesRule) with relationship pills.",
        "Frame 3: Hop 2 fans out to appliesToRole and appliesInLocation leaf constraints.",
        "Frame 4: Provenance payload attaches evidence according to selected mode (none | ids | hydrate).",
      ],
      factNote: "PREVIEW · GQL over Azure AI Search Graph Index",
    },
    topic: {
      maxFrame: 3,
      captions: [
        "Frame 0 (Paused): Vector query targets an index backed by learned topic centroids (contoso-topics).",
        "Frame 1: Engine oversamples a wide candidate pool (minDiversityPoolSize = 250) instead of stopping at top-k.",
        "Frame 2: Candidates map to centroid buckets; a relevance drop-off gate prunes off-topic tail hits.",
        "Frame 3: Diversified Top-K balances relevance & breadth — compare none vs balanced vs diverse (factor 0.6).",
      ],
      factNote: "PREVIEW · topicGraph: none | balanced | diverse",
    },
    agent: {
      maxFrame: 3,
      captions: [
        "Frame 0 (Paused): Single unified Foundry Prompt Agent pipeline — toggle User A vs User B to observe ACL trimming.",
        "Frame 1: Agent invokes Knowledge Base via MCP tool, forwarding per-user Entra JWT in x-ms-query-source-authorization.",
        "Frame 2: Pre-LLM SharePoint ACL filter evaluates user permissions BEFORE chunks reach the language model.",
        "Frame 3: Only authorized passages enter the LLM context window; restricted documents are never seen or leaked.",
      ],
      factNote: "PREVIEW · Pre-LLM ACL trimming · SharePoint ACL freshness follows M365",
    },
    scaling: {
      maxFrame: 3,
      captions: [
        "Frame 0 (Paused): Provisioned Search Units = Replicas × Partitions (left) vs Serverless elastic CU/h (right).",
        "Frame 1: Partitions shard index storage (P1, P2…); Replicas duplicate every partition for QPS and HA.",
        "Frame 2: SLA tiers: 1 Replica = No SLA · 2 Replicas = 99.9% Read SLA · 3 Replicas = 99.9% Read + Write SLA.",
        "Frame 3: Serverless bursts CU/h on demand and scales compute to 0 CU/h after ~10m idle (storage GB/mo still billed).",
      ],
      factNote: "Serverless: 0 CU/h after ~10m idle · storage GB/mo still billed",
    },
  };

  /* ------------------------------------------------------------------------
     Default Entity Graph Data (replaced by live /api/graph/overview when ready)
     ------------------------------------------------------------------------ */
  const DEFAULT_GRAPH = {
    nodes: [
      { id: "Human Resources", type: "Department" },
      { id: "Remote Work Policy", type: "Policy" },
      { id: "Parental Leave Policy", type: "Policy" },
      { id: "Hybrid 3-Day Rule", type: "ProgramOrRule" },
      { id: "Work From Abroad 30d", type: "ProgramOrRule" },
      { id: "Paid Family Leave 16w", type: "ProgramOrRule" },
      { id: "Full-Time Employees", type: "Role" },
      { id: "People Managers", type: "Role" },
      { id: "Australia East", type: "Location" },
      { id: "Global Offices", type: "Location" },
    ],
    edges: [
      { source: "Human Resources", predicate: "ownsPolicy", target: "Remote Work Policy" },
      { source: "Human Resources", predicate: "ownsPolicy", target: "Parental Leave Policy" },
      { source: "Remote Work Policy", predicate: "definesRule", target: "Hybrid 3-Day Rule" },
      { source: "Remote Work Policy", predicate: "definesRule", target: "Work From Abroad 30d" },
      { source: "Parental Leave Policy", predicate: "definesRule", target: "Paid Family Leave 16w" },
      { source: "Hybrid 3-Day Rule", predicate: "appliesToRole", target: "Full-Time Employees" },
      { source: "Work From Abroad 30d", predicate: "appliesToRole", target: "People Managers" },
      { source: "Paid Family Leave 16w", predicate: "appliesToRole", target: "Full-Time Employees" },
      { source: "Hybrid 3-Day Rule", predicate: "appliesInLocation", target: "Australia East" },
      { source: "Work From Abroad 30d", predicate: "appliesInLocation", target: "Global Offices" },
    ],
  };

  /* ------------------------------------------------------------------------
     DiagramController
     ------------------------------------------------------------------------ */
  class DiagramController {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.chapter = "skills";
      this.frame = 0;
      this.animProgress = 1;
      this.animStart = 0;
      this.rafId = null;

      // Sub-modes
      this.vectorMode = "knn";
      this.provenanceMode = "hydrate";
      this.agentUser = "userA";
      this.replicas = 3;
      this.partitions = 2;

      // Live data hooks
      this.liveGraph = null;
      this.liveVectorStats = null;

      this._bindResize();
    }

    _bindResize() {
      const resize = () => this.render();
      window.addEventListener("resize", resize);
    }

    setLiveGraph(data) {
      if (data && Array.isArray(data.nodes) && data.nodes.length > 0) {
        this.liveGraph = data;
        if (this.chapter === "entity") this.render();
      }
    }

    setLiveVectorStats(data) {
      if (data && Array.isArray(data.indexes)) {
        this.liveVectorStats = data.indexes;
        if (this.chapter === "vectors") this.render();
      }
    }

    setChapter(chapter) {
      this.chapter = chapter;
      this.frame = 0;
      this.animProgress = 1;
      this.stopLoop();
      this.render();
    }

    getMaxFrame() {
      const meta = DIAGRAM_META[this.chapter];
      return meta ? meta.maxFrame : 3;
    }

    getCaption() {
      const meta = DIAGRAM_META[this.chapter];
      if (!meta) return { text: "", fact: "" };
      if (this.chapter === "vectors") {
        const m = meta.modes[this.vectorMode] || meta.modes.knn;
        return { text: m.captions[this.frame] || "", fact: m.factNote };
      }
      return { text: meta.captions[this.frame] || "", fact: meta.factNote || "" };
    }

    step() {
      const max = this.getMaxFrame();
      if (this.frame < max) {
        this.frame += 1;
      } else {
        this.frame = 0;
      }
      this.triggerAnim();
    }

    reset() {
      this.frame = 0;
      this.animProgress = 1;
      this.stopLoop();
      this.render();
    }

    triggerAnim() {
      this.animStart = performance.now();
      this.animProgress = 0;
      this.stopLoop();
      const tick = (now) => {
        const elapsed = now - this.animStart;
        this.animProgress = Math.min(1, elapsed / 520);
        this.render();
        if (this.animProgress < 1) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(tick);
    }

    stopLoop() {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
    }

    render() {
      const rect = this.canvas.parentElement.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width));
      const h = Math.max(320, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (this.canvas.width !== Math.floor(w * dpr) || this.canvas.height !== Math.floor(h * dpr)) {
        this.canvas.width = Math.floor(w * dpr);
        this.canvas.height = Math.floor(h * dpr);
      }

      const ctx = this.ctx;
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const p = easeOutCubic(this.animProgress);

      switch (this.chapter) {
        case "skills":
          this._drawSkills(ctx, w, h, this.frame, p);
          break;
        case "vectors":
          this._drawVectors(ctx, w, h, this.frame, p);
          break;
        case "kb":
          this._drawKB(ctx, w, h, this.frame, p);
          break;
        case "entity":
          this._drawEntityGraph(ctx, w, h, this.frame, p);
          break;
        case "topic":
          this._drawTopicGraph(ctx, w, h, this.frame, p);
          break;
        case "agent":
          this._drawAgent(ctx, w, h, this.frame, p);
          break;
        case "scaling":
          this._drawScaling(ctx, w, h, this.frame, p);
          break;
        default:
          break;
      }

      ctx.restore();
    }

    /* ----------------------------------------------------------------------
       1. SKILLS PIPELINE
       ---------------------------------------------------------------------- */
    _drawSkills(ctx, w, h, frame, p) {
      const pad = 28;
      const colGap = 24;
      const colW = (w - pad * 2 - colGap * 3) / 4;
      const topY = 42;
      const boxH = h - 78;

      const cols = [
        { x: pad, title: "01. Source Blob", sub: "PDF / Markdown" },
        { x: pad + colW + colGap, title: "02. SplitSkill", sub: "2000 chars · 200 overlap" },
        { x: pad + (colW + colGap) * 2, title: "03. Embeddings", sub: "text-embedding-3-large" },
        { x: pad + (colW + colGap) * 3, title: "04. IndexProjections", sub: "1-to-Many Child Rows" },
      ];

      cols.forEach((c, idx) => {
        const active = frame >= idx;
        const isCurrent = frame === idx;
        drawCard(ctx, c.x, topY, colW, boxH, {
          fill: active ? COLORS.surface : "#f8fafc",
          stroke: isCurrent ? COLORS.cobalt : active ? COLORS.line : COLORS.hairline,
          lineWidth: isCurrent ? 2 : 1.25,
        });
        drawText(ctx, c.title, c.x + 14, topY + 24, {
          font: `700 13px ${FONT_SANS}`,
          color: active ? COLORS.ink : COLORS.muted,
        });
        drawText(ctx, c.sub, c.x + 14, topY + 41, {
          font: `500 10.5px ${FONT_MONO}`,
          color: isCurrent ? COLORS.cobalt : COLORS.muted,
        });
      });

      // Stage 0: Document
      const c0 = cols[0];
      const docX = c0.x + 16;
      const docY = topY + 62;
      const docW = colW - 32;
      const docH = Math.min(220, boxH - 86);
      drawCard(ctx, docX, docY, docW, docH, {
        fill: COLORS.cobaltSoft,
        stroke: COLORS.cobaltBorder,
      });
      drawText(ctx, "contoso-remote-work.md", docX + 10, docY + 22, {
        font: `700 11px ${FONT_MONO}`,
        color: COLORS.cobalt,
      });
      const lineCount = Math.floor((docH - 54) / 14);
      for (let i = 0; i < lineCount; i++) {
        const ly = docY + 38 + i * 14;
        const lw = (docW - 24) * (i % 3 === 2 ? 0.68 : 0.94);
        ctx.fillStyle = frame >= 1 && i >= 3 && i <= 5 ? "rgba(180,83,9,0.28)" : "#cbd5e1";
        ctx.fillRect(docX + 10, ly, lw, 6);
      }
      if (frame === 0) {
        drawBadge(ctx, docX + 10, docY + docH - 28, "PAUSED · CLICK STEP →", COLORS.cobalt, "#ffffff", COLORS.cobaltBorder);
      } else {
        drawBadge(ctx, docX + 10, docY + docH - 28, "PARENT DOC · 1 FILE", COLORS.emerald, COLORS.emeraldSoft, COLORS.emeraldBorder);
      }

      // Stage 1: Overlapping Chunks
      if (frame >= 1) {
        const aP = frame === 1 ? p : 1;
        drawArrow(ctx, cols[0].x + colW + 2, topY + boxH / 2, cols[1].x - 2, topY + boxH / 2, COLORS.cobalt, false, aP);
        const c1 = cols[1];
        const chW = colW - 28;
        const chH = Math.min(62, (boxH - 104) / 3);
        const labels = ["Chunk #0  [0..2000]", "Chunk #1  [1800..3800]", "Chunk #2  [3600..5400]"];
        for (let i = 0; i < 3; i++) {
          const itemP = frame === 1 ? easeOutCubic(Math.min(1, p * 1.4 - i * 0.16)) : 1;
          if (itemP <= 0) continue;
          const cy = topY + 62 + i * (chH + 14) + (1 - itemP) * 14;
          ctx.save();
          ctx.globalAlpha = itemP;
          drawCard(ctx, c1.x + 14, cy, chW, chH, {
            fill: COLORS.surface,
            stroke: COLORS.cobalt,
          });
          drawText(ctx, labels[i], c1.x + 24, cy + 22, {
            font: `700 10.5px ${FONT_MONO}`,
            color: COLORS.ink,
          });
          ctx.fillStyle = "#e2e8f0";
          ctx.fillRect(c1.x + 24, cy + 32, chW - 20, 6);
          ctx.fillRect(c1.x + 24, cy + 43, (chW - 20) * 0.72, 6);
          if (i < 2) {
            // Overlap band indicator
            roundRect(ctx, c1.x + 24, cy + chH - 5, chW - 20, 10, 2);
            ctx.fillStyle = COLORS.amberSoft;
            ctx.fill();
            ctx.strokeStyle = COLORS.amberBorder;
            ctx.lineWidth = 1;
            ctx.stroke();
            drawText(ctx, "200-char overlap", c1.x + 30, cy + chH + 3, {
              font: `700 8.5px ${FONT_MONO}`,
              color: COLORS.amber,
            });
          }
          ctx.restore();
        }
      }

      // Stage 2: Embedding float32 streams
      if (frame >= 2) {
        const aP = frame === 2 ? p : 1;
        drawArrow(ctx, cols[1].x + colW + 2, topY + boxH / 2, cols[2].x - 2, topY + boxH / 2, COLORS.violet, false, aP);
        const c2 = cols[2];
        const chH = Math.min(62, (boxH - 104) / 3);
        const vecSamples = [
          "[0.021, -0.114, 0.382, …]",
          "[-0.088, 0.245, 0.019, …]",
          "[0.174, 0.031, -0.291, …]",
        ];
        for (let i = 0; i < 3; i++) {
          const itemP = frame === 2 ? easeOutCubic(Math.min(1, p * 1.4 - i * 0.16)) : 1;
          if (itemP <= 0) continue;
          const cy = topY + 62 + i * (chH + 14);
          ctx.save();
          ctx.globalAlpha = itemP;
          drawCard(ctx, c2.x + 14, cy, colW - 28, chH, {
            fill: COLORS.violetSoft,
            stroke: COLORS.violetBorder,
          });
          drawText(ctx, `float32[3072] · vec_${i}`, c2.x + 22, cy + 20, {
            font: `700 10px ${FONT_MONO}`,
            color: COLORS.violet,
          });
          // Sparkline bars
          const barCount = 18;
          const barAreaW = colW - 48;
          const bw = Math.max(3, barAreaW / barCount - 2);
          for (let b = 0; b < barCount; b++) {
            const val = Math.abs(Math.sin((i + 1) * 2.1 + b * 0.72));
            const bh = Math.max(4, val * 18 * itemP);
            ctx.fillStyle = b % 3 === 0 ? COLORS.cobalt : COLORS.violet;
            ctx.fillRect(c2.x + 22 + b * (bw + 2), cy + 44 - bh, bw, bh);
          }
          drawText(ctx, vecSamples[i], c2.x + 22, cy + 56, {
            font: `500 9px ${FONT_MONO}`,
            color: COLORS.secondary,
          });
          ctx.restore();
        }
      }

      // Stage 3: IndexProjections 1-to-Many
      if (frame >= 3) {
        const aP = frame === 3 ? p : 1;
        drawArrow(ctx, cols[2].x + colW + 2, topY + boxH / 2, cols[3].x - 2, topY + boxH / 2, COLORS.emerald, false, aP);
        const c3 = cols[3];
        const chH = Math.min(62, (boxH - 104) / 3);
        for (let i = 0; i < 3; i++) {
          const itemP = frame === 3 ? easeOutCubic(Math.min(1, p * 1.4 - i * 0.16)) : 1;
          if (itemP <= 0) continue;
          const cy = topY + 62 + i * (chH + 14);
          ctx.save();
          ctx.globalAlpha = itemP;
          drawCard(ctx, c3.x + 14, cy, colW - 28, chH, {
            fill: COLORS.emeraldSoft,
            stroke: COLORS.emeraldBorder,
          });
          drawText(ctx, `chunk_id: doc01_c${i}`, c3.x + 22, cy + 20, {
            font: `700 10px ${FONT_MONO}`,
            color: COLORS.emerald,
          });
          drawText(ctx, "parent_id: doc01 · title", c3.x + 22, cy + 36, {
            font: `500 9.5px ${FONT_MONO}`,
            color: COLORS.secondary,
          });
          drawText(ctx, "text_vector: float32[3072]", c3.x + 22, cy + 51, {
            font: `600 9.5px ${FONT_MONO}`,
            color: COLORS.cobalt,
          });
          ctx.restore();
        }
      }
    }

    /* ----------------------------------------------------------------------
       2. VECTOR SEARCH & QUANTIZATION (4 MODES)
       ---------------------------------------------------------------------- */
    _drawVectors(ctx, w, h, frame, p) {
      if (this.vectorMode === "knn") this._drawVectorKnn(ctx, w, h, frame, p);
      else if (this.vectorMode === "hnsw") this._drawVectorHnsw(ctx, w, h, frame, p);
      else if (this.vectorMode === "quant") this._drawVectorQuant(ctx, w, h, frame, p);
      else this._drawVectorHybrid(ctx, w, h, frame, p);
    }

    _drawVectorKnn(ctx, w, h, frame, p) {
      const pad = 32;
      drawText(ctx, "EXHAUSTIVE kNN — DISK-STREAMED EXACT COSINE SCAN", pad, 34, {
        font: `700 12px ${FONT_MONO}`,
        color: COLORS.cobalt,
      });

      // Query box left
      const qx = pad;
      const qy = h / 2 - 48;
      drawCard(ctx, qx, qy, 175, 96, { fill: COLORS.cobaltSoft, stroke: COLORS.cobalt, lineWidth: 1.75 });
      drawText(ctx, "Query Vector", qx + 14, qy + 26, { font: `700 13px ${FONT_SANS}`, color: COLORS.ink });
      drawText(ctx, "float32[3072]", qx + 14, qy + 46, { font: `600 11px ${FONT_MONO}`, color: COLORS.cobalt });
      drawText(ctx, "exhaustive: true", qx + 14, qy + 68, { font: `500 10.5px ${FONT_MONO}`, color: COLORS.secondary });

      // Disk blocks center
      const gridX = qx + 215;
      const gridW = Math.max(240, w - gridX - 220);
      const gridY = 62;
      const gridH = h - 104;
      drawCard(ctx, gridX, gridY, gridW, gridH, { fill: COLORS.subtle, stroke: COLORS.line });
      drawText(ctx, "Stored Float32 Disk Blocks (Every Vector Scanned — O(N))", gridX + 14, gridY + 24, {
        font: `700 11px ${FONT_MONO}`,
        color: COLORS.secondary,
      });

      const cols = 8;
      const rows = 4;
      const total = cols * rows;
      const cellGap = 8;
      const cw = (gridW - 28 - cellGap * (cols - 1)) / cols;
      const ch = (gridH - 64 - cellGap * (rows - 1)) / rows;

      const scanCount = frame === 0 ? 0 : frame === 1 ? Math.floor(total * (0.25 + 0.75 * p)) : total;
      const winners = new Set([5, 13, 21, 27]);

      for (let idx = 0; idx < total; idx++) {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        const cx = gridX + 14 + c * (cw + cellGap);
        const cy = gridY + 40 + r * (ch + cellGap);
        const scanned = idx < scanCount;
        const isWinner = frame >= 2 && winners.has(idx);
        drawCard(ctx, cx, cy, cw, ch, {
          fill: isWinner ? COLORS.emeraldSoft : scanned ? COLORS.cobaltSoft : COLORS.surface,
          stroke: isWinner ? COLORS.emerald : scanned ? COLORS.cobaltBorder : COLORS.hairline,
          lineWidth: isWinner ? 2 : 1,
        });
        drawText(ctx, `v${idx + 1}`, cx + cw / 2, cy + ch / 2 + 4, {
          font: `600 10px ${FONT_MONO}`,
          color: isWinner ? COLORS.emerald : scanned ? COLORS.cobalt : COLORS.muted,
          align: "center",
        });
      }

      if (frame >= 1) {
        drawArrow(ctx, qx + 177, h / 2, gridX - 4, h / 2, COLORS.cobalt, false, frame === 1 ? p : 1);
      }

      // Exact Top-K right
      const rx = gridX + gridW + 24;
      const rw = Math.max(150, w - rx - pad);
      drawCard(ctx, rx, gridY, rw, gridH, {
        fill: frame >= 3 ? COLORS.emeraldSoft : COLORS.surface,
        stroke: frame >= 3 ? COLORS.emerald : COLORS.hairline,
        lineWidth: frame >= 3 ? 1.8 : 1.25,
      });
      drawText(ctx, "Exact Top-K", rx + 14, gridY + 26, { font: `700 13px ${FONT_SANS}`, color: COLORS.ink });
      drawText(ctx, "Recall@K = 100%", rx + 14, gridY + 44, {
        font: `700 11px ${FONT_MONO}`,
        color: frame >= 3 ? COLORS.emerald : COLORS.muted,
      });
      if (frame >= 3) {
        drawArrow(ctx, gridX + gridW + 2, h / 2, rx - 2, h / 2, COLORS.emerald, false, p);
        const topHits = [
          { id: "v6", sc: "0.9412" },
          { id: "v14", sc: "0.9184" },
          { id: "v22", sc: "0.8970" },
          { id: "v28", sc: "0.8745" },
        ];
        topHits.forEach((hit, i) => {
          const hy = gridY + 66 + i * 44;
          if (hy + 36 > gridY + gridH - 8) return;
          drawCard(ctx, rx + 12, hy, rw - 24, 36, { fill: COLORS.surface, stroke: COLORS.emeraldBorder });
          drawText(ctx, `#${i + 1} ${hit.id}`, rx + 22, hy + 22, { font: `700 11px ${FONT_MONO}`, color: COLORS.ink });
          drawText(ctx, hit.sc, rx + rw - 22, hy + 22, { font: `600 10.5px ${FONT_MONO}`, color: COLORS.emerald, align: "right" });
        });
      }
    }

    _drawVectorHnsw(ctx, w, h, frame, p) {
      const pad = 32;
      drawText(ctx, "HNSW 3D LAYERED GRAPH — m=4 · efConstruction=400 · efSearch=500", pad, 34, {
        font: `700 12px ${FONT_MONO}`,
        color: COLORS.violet,
      });

      const layers = [
        { name: "Layer 2 (Express Highway)", y: 78, h: 78, color: COLORS.violet, nodes: [0.16, 0.52, 0.84] },
        { name: "Layer 1 (Mid-Range)", y: 180, h: 84, color: COLORS.cobalt, nodes: [0.14, 0.34, 0.52, 0.69, 0.84] },
        { name: "Layer 0 (Dense All-Vectors)", y: 290, h: 96, color: COLORS.emerald, nodes: [0.10, 0.22, 0.34, 0.45, 0.55, 0.64, 0.72, 0.82, 0.90] },
      ];

      const planeX = pad + 30;
      const planeW = w - pad * 2 - 60;
      const skew = 22;

      layers.forEach((L, li) => {
        const ly = Math.min(L.y, h - 108 + (li - 2) * 20);
        // Isometric parallelogram
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(planeX + skew, ly);
        ctx.lineTo(planeX + planeW, ly);
        ctx.lineTo(planeX + planeW - skew, ly + L.h);
        ctx.lineTo(planeX, ly + L.h);
        ctx.closePath();
        ctx.fillStyle = frame === li + 1 ? "#f8fafc" : "#ffffff";
        ctx.fill();
        ctx.strokeStyle = frame >= li + 1 ? L.color : COLORS.line;
        ctx.lineWidth = frame === li + 1 ? 2 : 1.25;
        ctx.stroke();
        ctx.restore();

        drawText(ctx, L.name, planeX + skew + 12, ly + 20, {
          font: `700 11px ${FONT_MONO}`,
          color: frame >= li + 1 ? L.color : COLORS.muted,
        });

        // Base graph edges & nodes
        const pts = L.nodes.map((nx, ni) => ({
          x: planeX + skew + nx * (planeW - skew * 2),
          y: ly + L.h * 0.58 + (ni % 2 === 0 ? -7 : 8),
        }));

        ctx.save();
        ctx.strokeStyle = COLORS.hairline;
        ctx.lineWidth = 1.25;
        for (let i = 0; i < pts.length - 1; i++) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
          ctx.stroke();
        }
        ctx.restore();

        pts.forEach((pt, ni) => {
          const isTarget = li === 2 && ni === 6;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isTarget && frame >= 3 ? 8 : 5.5, 0, Math.PI * 2);
          ctx.fillStyle = isTarget && frame >= 3 ? COLORS.emerald : frame >= li + 1 ? L.color : "#cbd5e1";
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });

        L._pts = pts;
      });

      // Animated greedy hop path
      if (frame >= 1) {
        const l2 = layers[0]._pts;
        drawArrow(ctx, l2[0].x, l2[0].y, l2[1].x, l2[1].y, COLORS.violet, false, frame === 1 ? p : 1);
        drawBadge(ctx, l2[0].x - 24, l2[0].y - 32, "ENTRY", COLORS.violet, COLORS.violetSoft, COLORS.violetBorder);
      }
      if (frame >= 2) {
        const l2 = layers[0]._pts;
        const l1 = layers[1]._pts;
        drawArrow(ctx, l2[1].x, l2[1].y + 6, l1[2].x, l1[2].y - 6, COLORS.cobalt, true, frame === 2 ? p : 1);
        drawArrow(ctx, l1[2].x, l1[2].y, l1[3].x, l1[3].y, COLORS.cobalt, false, frame === 2 ? p : 1);
      }
      if (frame >= 3) {
        const l1 = layers[1]._pts;
        const l0 = layers[2]._pts;
        drawArrow(ctx, l1[3].x, l1[3].y + 6, l0[5].x, l0[5].y - 6, COLORS.emerald, true, p);
        drawArrow(ctx, l0[5].x, l0[5].y, l0[6].x, l0[6].y, COLORS.emerald, false, p);
        drawBadge(ctx, l0[6].x - 36, l0[6].y + 12, "TOP-K HIT", COLORS.emerald, COLORS.emeraldSoft, COLORS.emeraldBorder);
      }
    }

    _drawVectorQuant(ctx, w, h, frame, p) {
      const pad = 32;
      drawText(ctx, "SCALAR (int8) & BINARY (1-bit) QUANTIZATION + OVERSAMPLING DISK RESCORE", pad, 34, {
        font: `700 12px ${FONT_MONO}`,
        color: COLORS.amber,
      });

      const leftW = Math.floor((w - pad * 2 - 28) * 0.56);
      const rightX = pad + leftW + 28;
      const rightW = w - rightX - pad;

      // Compression Bars (Left)
      drawCard(ctx, pad, 54, leftW, h - 86, { fill: COLORS.surface, stroke: COLORS.line });
      drawText(ctx, "RAM Footprint per 3,072-dim Vector Index", pad + 16, 80, {
        font: `700 13px ${FONT_SANS}`,
        color: COLORS.ink,
      });

      const bars = [
        { label: "Float32 Baseline", pct: 1.0, note: "100% RAM · 4 bytes/dim", color: COLORS.secondary, minFrame: 0 },
        { label: "Scalar int8", pct: 0.36, note: "up to 4× raw (~2.8× w/ HNSW)", color: COLORS.cobalt, minFrame: 1 },
        { label: "Binary 1-bit", pct: 0.04, note: "~28× smaller (3.6% of float32)", color: COLORS.emerald, minFrame: 1 },
      ];

      bars.forEach((b, i) => {
        const by = 108 + i * 74;
        const active = frame >= b.minFrame;
        const anim = frame === b.minFrame ? p : active ? 1 : 0.12;
        drawText(ctx, b.label, pad + 16, by, { font: `700 12px ${FONT_SANS}`, color: COLORS.ink });
        drawText(ctx, b.note, pad + leftW - 16, by, { font: `600 10.5px ${FONT_MONO}`, color: b.color, align: "right" });

        const trackW = leftW - 32;
        roundRect(ctx, pad + 16, by + 10, trackW, 24, 3);
        ctx.fillStyle = COLORS.subtle;
        ctx.fill();
        ctx.strokeStyle = COLORS.hairline;
        ctx.stroke();

        const fillW = Math.max(14, trackW * b.pct * anim);
        roundRect(ctx, pad + 16, by + 10, fillW, 24, 3);
        ctx.fillStyle = active ? b.color : "#cbd5e1";
        ctx.fill();
      });

      // Right Panel: Oversampling + Disk Rescore Pipeline
      drawCard(ctx, rightX, 54, rightW, h - 86, { fill: COLORS.subtle, stroke: COLORS.line });
      drawText(ctx, "Recall Recovery Pipeline", rightX + 16, 80, { font: `700 13px ${FONT_SANS}`, color: COLORS.ink });

      const steps = [
        { title: "1. Fast RAM Search (Binary 1-bit)", desc: "Ultra-fast Hamming distance in compressed HNSW", minF: 1, col: COLORS.cobalt },
        { title: "2. Oversampling (4× k candidates)", desc: "Fetch top 20 candidates instead of k=5", minF: 2, col: COLORS.amber },
        { title: "3. Full-Precision Disk Rescore", desc: "Re-rank oversampled set with exact float32", minF: 3, col: COLORS.emerald },
      ];

      steps.forEach((st, i) => {
        const sy = 104 + i * 78;
        const active = frame >= st.minF;
        const isCur = frame === st.minF;
        drawCard(ctx, rightX + 16, sy, rightW - 32, 60, {
          fill: active ? COLORS.surface : "#f8fafc",
          stroke: isCur ? st.col : active ? COLORS.line : COLORS.hairline,
          lineWidth: isCur ? 2 : 1.2,
        });
        drawText(ctx, st.title, rightX + 28, sy + 24, {
          font: `700 11.5px ${FONT_SANS}`,
          color: active ? st.col : COLORS.muted,
        });
        drawText(ctx, st.desc, rightX + 28, sy + 44, {
          font: `500 10.5px ${FONT_SANS}`,
          color: active ? COLORS.secondary : COLORS.muted,
        });
        if (i < 2 && frame >= st.minF + 1) {
          drawArrow(ctx, rightX + rightW / 2, sy + 62, rightX + rightW / 2, sy + 76, st.col, false, 1);
        }
      });
    }

    _drawVectorHybrid(ctx, w, h, frame, p) {
      const pad = 28;
      drawText(ctx, "HYBRID RETRIEVAL — BM25 + VECTOR → RRF (k=60) → L2 CROSS-ENCODER", pad, 34, {
        font: `700 12px ${FONT_MONO}`,
        color: COLORS.cobalt,
      });

      const colW = (w - pad * 2 - 72) / 4;
      const midY = h / 2 + 12;

      // Col 1: Query
      drawCard(ctx, pad, midY - 46, colW, 92, { fill: COLORS.cobaltSoft, stroke: COLORS.cobalt, lineWidth: 1.75 });
      drawText(ctx, "User Query", pad + 14, midY - 18, { font: `700 13px ${FONT_SANS}`, color: COLORS.ink });
      drawText(ctx, '"parental leave eligibility"', pad + 14, midY + 4, { font: `500 10.5px ${FONT_MONO}`, color: COLORS.cobalt });
      drawText(ctx, "Dual-lane dispatch", pad + 14, midY + 26, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });

      // Col 2: BM25 & Vector
      const c2x = pad + colW + 24;
      const laneH = 98;
      drawCard(ctx, c2x, midY - laneH - 12, colW, laneH, {
        fill: frame >= 1 ? COLORS.surface : "#f8fafc",
        stroke: frame === 1 ? COLORS.amber : frame > 1 ? COLORS.line : COLORS.hairline,
        lineWidth: frame === 1 ? 2 : 1.25,
      });
      drawText(ctx, "BM25 Lexical", c2x + 14, midY - laneH + 14, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 1 ? COLORS.amber : COLORS.muted });
      drawText(ctx, "Exact keywords & acronyms", c2x + 14, midY - laneH + 34, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });
      drawText(ctx, "#1 Doc B · #2 Doc A · #3 Doc D", c2x + 14, midY - laneH + 62, { font: `600 10px ${FONT_MONO}`, color: COLORS.ink });

      drawCard(ctx, c2x, midY + 14, colW, laneH, {
        fill: frame >= 1 ? COLORS.surface : "#f8fafc",
        stroke: frame === 1 ? COLORS.cobalt : frame > 1 ? COLORS.line : COLORS.hairline,
        lineWidth: frame === 1 ? 2 : 1.25,
      });
      drawText(ctx, "Vector HNSW", c2x + 14, midY + 40, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 1 ? COLORS.cobalt : COLORS.muted });
      drawText(ctx, "Dense semantic meaning", c2x + 14, midY + 60, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });
      drawText(ctx, "#1 Doc A · #2 Doc C · #3 Doc B", c2x + 14, midY + 88, { font: `600 10px ${FONT_MONO}`, color: COLORS.ink });

      if (frame >= 1) {
        drawArrow(ctx, pad + colW + 2, midY - 12, c2x - 2, midY - 56, COLORS.amber, false, frame === 1 ? p : 1);
        drawArrow(ctx, pad + colW + 2, midY + 12, c2x - 2, midY + 56, COLORS.cobalt, false, frame === 1 ? p : 1);
      }

      // Col 3: RRF k=60
      const c3x = c2x + colW + 24;
      drawCard(ctx, c3x, midY - 68, colW, 136, {
        fill: frame >= 2 ? COLORS.violetSoft : "#f8fafc",
        stroke: frame === 2 ? COLORS.violet : frame > 2 ? COLORS.violetBorder : COLORS.hairline,
        lineWidth: frame === 2 ? 2 : 1.25,
      });
      drawText(ctx, "RRF Fusion (k=60)", c3x + 14, midY - 40, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 2 ? COLORS.violet : COLORS.muted });
      drawText(ctx, "score = Σ 1 / (60 + rank)", c3x + 14, midY - 18, { font: `600 10px ${FONT_MONO}`, color: COLORS.violet });
      drawText(ctx, "1. Doc A  (0.0325)", c3x + 14, midY + 12, { font: `600 10.5px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "2. Doc B  (0.0323)", c3x + 14, midY + 32, { font: `600 10.5px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "3. Doc C  (0.0161)", c3x + 14, midY + 52, { font: `600 10.5px ${FONT_MONO}`, color: COLORS.secondary });

      if (frame >= 2) {
        drawArrow(ctx, c2x + colW + 2, midY - 56, c3x - 2, midY - 16, COLORS.violet, false, frame === 2 ? p : 1);
        drawArrow(ctx, c2x + colW + 2, midY + 56, c3x - 2, midY + 16, COLORS.violet, false, frame === 2 ? p : 1);
      }

      // Col 4: L2 Semantic Cross-Encoder
      const c4x = c3x + colW + 24;
      drawCard(ctx, c4x, midY - 68, colW, 136, {
        fill: frame >= 3 ? COLORS.emeraldSoft : "#f8fafc",
        stroke: frame === 3 ? COLORS.emerald : COLORS.hairline,
        lineWidth: frame === 3 ? 2 : 1.25,
      });
      drawText(ctx, "L2 Cross-Encoder", c4x + 14, midY - 40, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 3 ? COLORS.emerald : COLORS.muted });
      drawText(ctx, "Deep query-doc attention", c4x + 14, midY - 18, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });
      drawText(ctx, "Reranker Score: 3.42 / 4.0", c4x + 14, midY + 14, { font: `700 10.5px ${FONT_MONO}`, color: COLORS.emerald });
      drawText(ctx, "Grounded Top-K Ready", c4x + 14, midY + 42, { font: `600 11px ${FONT_SANS}`, color: COLORS.ink });

      if (frame >= 3) {
        drawArrow(ctx, c3x + colW + 2, midY, c4x - 2, midY, COLORS.emerald, false, p);
      }
    }

    /* ----------------------------------------------------------------------
       3. KNOWLEDGE BASES & SHAREPOINT [PREVIEW]
       ---------------------------------------------------------------------- */
    _drawKB(ctx, w, h, frame, p) {
      const pad = 28;
      // Top Retriever 1 benchmark banner
      drawCard(ctx, pad, 16, w - pad * 2, 42, { fill: COLORS.emeraldSoft, stroke: COLORS.emeraldBorder });
      drawText(ctx, "RETRIEVER 1 BENCHMARK", pad + 14, 41, { font: `700 10.5px ${FONT_MONO}`, color: COLORS.emerald });
      drawText(ctx, "5.09s (medium) → 0.76s (blended auto) · Standard Knowledge Retrieval plan · australiaeast uses low reasoning effort", pad + 184, 41, {
        font: `600 11.5px ${FONT_SANS}`,
        color: COLORS.ink,
      });

      const topY = 76;
      const stageH = h - 166;
      const colW = (w - pad * 2 - 72) / 4;

      // 1. User Question
      drawCard(ctx, pad, topY + stageH / 2 - 48, colW, 96, { fill: COLORS.cobaltSoft, stroke: COLORS.cobalt, lineWidth: 1.75 });
      drawText(ctx, "Enterprise Question", pad + 14, topY + stageH / 2 - 20, { font: `700 12.5px ${FONT_SANS}`, color: COLORS.ink });
      drawText(ctx, '"Compare remote work', pad + 14, topY + stageH / 2 + 2, { font: `500 10.5px ${FONT_MONO}`, color: COLORS.cobalt });
      drawText(ctx, 'policy & SharePoint notes"', pad + 14, topY + stageH / 2 + 18, { font: `500 10.5px ${FONT_MONO}`, color: COLORS.cobalt });

      // 2. Query Planner
      const c2x = pad + colW + 24;
      drawCard(ctx, c2x, topY + stageH / 2 - 58, colW, 116, {
        fill: frame >= 1 ? COLORS.violetSoft : "#f8fafc",
        stroke: frame === 1 ? COLORS.violet : frame > 1 ? COLORS.violetBorder : COLORS.hairline,
        lineWidth: frame === 1 ? 2 : 1.25,
      });
      drawText(ctx, "KB Query Planner", c2x + 14, topY + stageH / 2 - 30, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 1 ? COLORS.violet : COLORS.muted });
      drawText(ctx, "contoso-enterprise-kb", c2x + 14, topY + stageH / 2 - 12, { font: `600 10px ${FONT_MONO}`, color: COLORS.violet });
      drawText(ctx, "Effort: low (australiaeast)", c2x + 14, topY + stageH / 2 + 12, { font: `600 10.5px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "Subquery decomposition", c2x + 14, topY + stageH / 2 + 32, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });

      if (frame >= 1) {
        drawArrow(ctx, pad + colW + 2, topY + stageH / 2, c2x - 2, topY + stageH / 2, COLORS.violet, false, frame === 1 ? p : 1);
      }

      // 3. Parallel Fan-Out Sources
      const c3x = c2x + colW + 24;
      const srcH = Math.min(88, (stageH - 16) / 2);
      const s1y = topY + stageH / 2 - srcH - 8;
      const s2y = topY + stageH / 2 + 8;

      drawCard(ctx, c3x, s1y, colW, srcH, {
        fill: frame >= 2 ? COLORS.surface : "#f8fafc",
        stroke: frame === 2 ? COLORS.cobalt : frame > 2 ? COLORS.cobaltBorder : COLORS.hairline,
        lineWidth: frame === 2 ? 2 : 1.25,
      });
      drawText(ctx, "Search Index KS", c3x + 12, s1y + 24, { font: `700 12px ${FONT_SANS}`, color: frame >= 2 ? COLORS.cobalt : COLORS.muted });
      drawText(ctx, "contoso-policies-ks", c3x + 12, s1y + 42, { font: `600 10px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "Indexed chunks & vectors", c3x + 12, s1y + 62, { font: `500 10px ${FONT_SANS}`, color: COLORS.secondary });

      drawCard(ctx, c3x, s2y, colW, srcH, {
        fill: frame >= 2 ? COLORS.amberSoft : "#f8fafc",
        stroke: frame === 2 ? COLORS.amber : frame > 2 ? COLORS.amberBorder : COLORS.hairline,
        lineWidth: frame === 2 ? 2 : 1.25,
      });
      drawText(ctx, "Remote SharePoint KS", c3x + 12, s2y + 24, { font: `700 12px ${FONT_SANS}`, color: frame >= 2 ? COLORS.amber : COLORS.muted });
      drawText(ctx, "contoso-sharepoint-remote-ks", c3x + 12, s2y + 42, { font: `600 9.5px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "Freshness follows M365", c3x + 12, s2y + 62, { font: `600 10px ${FONT_SANS}`, color: COLORS.amber });

      if (frame >= 2) {
        drawArrow(ctx, c2x + colW + 2, topY + stageH / 2 - 14, c3x - 2, s1y + srcH / 2, COLORS.cobalt, false, frame === 2 ? p : 1);
        drawArrow(ctx, c2x + colW + 2, topY + stageH / 2 + 14, c3x - 2, s2y + srcH / 2, COLORS.amber, false, frame === 2 ? p : 1);
      }

      // 4. Extractive Merge
      const c4x = c3x + colW + 24;
      drawCard(ctx, c4x, topY + stageH / 2 - 58, colW, 116, {
        fill: frame >= 3 ? COLORS.emeraldSoft : "#f8fafc",
        stroke: frame === 3 ? COLORS.emerald : COLORS.hairline,
        lineWidth: frame === 3 ? 2 : 1.25,
      });
      drawText(ctx, "Grounded Merge", c4x + 14, topY + stageH / 2 - 30, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 3 ? COLORS.emerald : COLORS.muted });
      drawText(ctx, "Extractive Data + Refs", c4x + 14, topY + stageH / 2 - 10, { font: `600 10px ${FONT_MONO}`, color: COLORS.emerald });
      drawText(ctx, "Activity log + source", c4x + 14, topY + stageH / 2 + 14, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });
      drawText(ctx, "citations returned", c4x + 14, topY + stageH / 2 + 30, { font: `500 10.5px ${FONT_SANS}`, color: COLORS.secondary });

      if (frame >= 3) {
        drawArrow(ctx, c3x + colW + 2, s1y + srcH / 2, c4x - 2, topY + stageH / 2 - 14, COLORS.emerald, false, p);
        drawArrow(ctx, c3x + colW + 2, s2y + srcH / 2, c4x - 2, topY + stageH / 2 + 14, COLORS.emerald, false, p);
      }

      // Bottom Ecosystem Strip (incl. Fabric IQ / Ontology)
      const ecoY = h - 68;
      drawCard(ctx, pad, ecoY, w - pad * 2, 50, { fill: COLORS.subtle, stroke: COLORS.hairline });
      drawText(ctx, "KNOWLEDGE SOURCES ECOSYSTEM", pad + 14, ecoY + 29, { font: `700 10px ${FONT_MONO}`, color: COLORS.muted });
      const sources = [
        { name: "Azure AI Search", fg: COLORS.cobalt, bg: COLORS.cobaltSoft, bd: COLORS.cobaltBorder },
        { name: "Remote SharePoint", fg: COLORS.amber, bg: COLORS.amberSoft, bd: COLORS.amberBorder },
        { name: "Azure Blob", fg: COLORS.secondary, bg: COLORS.surface, bd: COLORS.line },
        { name: "OneLake", fg: COLORS.secondary, bg: COLORS.surface, bd: COLORS.line },
        { name: "Web", fg: COLORS.secondary, bg: COLORS.surface, bd: COLORS.line },
        { name: "Fabric IQ / Ontology", fg: COLORS.violet, bg: COLORS.violetSoft, bd: COLORS.violetBorder },
      ];
      let sx = pad + 216;
      sources.forEach((s) => {
        if (sx + 110 > w - pad) return;
        const bw = drawBadge(ctx, sx, ecoY + 15, s.name, s.fg, s.bg, s.bd);
        sx += bw + 8;
      });
    }

    /* ----------------------------------------------------------------------
       4. ENTITY GRAPH & GQL [PREVIEW]
       ---------------------------------------------------------------------- */
    _drawEntityGraph(ctx, w, h, frame, p) {
      const pad = 24;
      const graphData = this.liveGraph && this.liveGraph.nodes.length >= 4 ? this.liveGraph : DEFAULT_GRAPH;

      // Bucket nodes by ontology layer
      const layerOrder = ["Department", "Policy", "ProgramOrRule", "Role", "Location"];
      const layerColors = {
        Department: { fg: COLORS.cobalt, bg: COLORS.cobaltSoft, bd: COLORS.cobaltBorder },
        Policy: { fg: COLORS.violet, bg: COLORS.violetSoft, bd: COLORS.violetBorder },
        ProgramOrRule: { fg: COLORS.amber, bg: COLORS.amberSoft, bd: COLORS.amberBorder },
        Role: { fg: COLORS.emerald, bg: COLORS.emeraldSoft, bd: COLORS.emeraldBorder },
        Location: { fg: COLORS.secondary, bg: COLORS.subtle, bd: COLORS.line },
      };

      // Pick a unified connected subset by following real edges across hops
      const nodeById = {};
      graphData.nodes.forEach((n) => {
        nodeById[n.id] = n;
      });
      const byType = { Department: [], Policy: [], ProgramOrRule: [], Role: [], Location: [] };
      const added = new Set();
      const addNode = (id, expectedType, cap) => {
        const n = nodeById[id];
        if (!n || added.has(id)) return false;
        const t = expectedType || n.type;
        if (!byType[t] || byType[t].length >= cap) return false;
        added.add(id);
        byType[t].push(n);
        return true;
      };

      // Prioritize Rules that connect to Role or Location, then trace back to Policy & Department
      const ruleToLeaf = graphData.edges.filter(
        (e) => e.predicate === "appliesToRole" || e.predicate === "appliesInLocation"
      );
      const polToRule = graphData.edges.filter((e) => e.predicate === "definesRule");
      const deptToPol = graphData.edges.filter((e) => e.predicate === "ownsPolicy");

      const ruleLeafCount = {};
      ruleToLeaf.forEach((e) => {
        ruleLeafCount[e.source] = (ruleLeafCount[e.source] || 0) + 1;
      });

      // Pick up to 3 policies whose rules have leaf connections
      const rankedPolRules = polToRule
        .slice()
        .sort((a, b) => (ruleLeafCount[b.target] || 0) - (ruleLeafCount[a.target] || 0));

      rankedPolRules.forEach((e) => {
        if (byType.ProgramOrRule.length >= 3) return;
        const dp = deptToPol.find((d) => d.target === e.source);
        if (dp) addNode(dp.source, "Department", 3);
        addNode(e.source, "Policy", 3);
        addNode(e.target, "ProgramOrRule", 3);
      });

      // Attach Role & Location leaves connected to the selected ProgramOrRule nodes
      const chosenRules = new Set(byType.ProgramOrRule.map((n) => n.id));
      ruleToLeaf.forEach((e) => {
        if (!chosenRules.has(e.source)) return;
        if (e.predicate === "appliesToRole") addNode(e.target, "Role", 3);
        if (e.predicate === "appliesInLocation") addNode(e.target, "Location", 3);
      });

      // Fill any empty layer from graphData as fallback
      graphData.nodes.forEach((n) => {
        if (byType[n.type] && byType[n.type].length === 0) {
          addNode(n.id, n.type, 2);
        }
      });

      const graphH = h - (frame >= 4 ? 104 : 46);
      const colXs = [
        pad + 78,
        pad + (w - pad * 2) * 0.30,
        pad + (w - pad * 2) * 0.56,
        pad + (w - pad * 2) * 0.84,
      ];

      // Position nodes in 4 columns (Role + Location share col 3)
      const pos = {};
      const cols = [
        { types: ["Department"], x: colXs[0], minF: 1 },
        { types: ["Policy"], x: colXs[1], minF: 2 },
        { types: ["ProgramOrRule"], x: colXs[2], minF: 2 },
        { types: ["Role", "Location"], x: colXs[3], minF: 3 },
      ];

      cols.forEach((col, ci) => {
        const items = [];
        col.types.forEach((t) => items.push(...byType[t]));
        const count = Math.max(1, items.length);
        const usableH = graphH - 54;
        items.forEach((n, idx) => {
          const ny = 48 + (usableH / (count + 1)) * (idx + 1);
          pos[n.id] = { x: col.x, y: ny, node: n, colIdx: ci, minF: col.minF };
        });
      });

      // Column headers
      const headers = ["ANCHOR · Department", "HOP 1 · Policy", "HOP 1/2 · Rule", "HOP 2 · Role / Location"];
      cols.forEach((col, ci) => {
        drawText(ctx, headers[ci], col.x, 26, {
          font: `700 10px ${FONT_MONO}`,
          color: frame >= col.minF ? COLORS.cobalt : COLORS.muted,
          align: "center",
        });
      });

      // Draw edges with relationship pills
      const edges = graphData.edges.filter((e) => pos[e.source] && pos[e.target]);
      edges.forEach((e) => {
        const a = pos[e.source];
        const b = pos[e.target];
        const hopReq = b.colIdx <= 1 ? 2 : b.colIdx === 2 ? 2 : 3;
        const active = frame >= hopReq;
        const edgeP = frame === hopReq ? p : active ? 1 : 1;

        ctx.save();
        ctx.strokeStyle = active ? COLORS.cobalt : COLORS.hairline;
        ctx.lineWidth = active ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(a.x + 62, a.y);
        const ex = a.x + 62 + (b.x - 62 - (a.x + 62)) * edgeP;
        const ey = a.y + (b.y - a.y) * edgeP;
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.restore();

        if (active && edgeP > 0.7) {
          const mx = (a.x + 62 + b.x - 62) / 2;
          const my = (a.y + b.y) / 2;
          ctx.save();
          ctx.font = `600 8.5px ${FONT_MONO}`;
          const tw = ctx.measureText(e.predicate).width + 8;
          roundRect(ctx, mx - tw / 2, my - 8, tw, 16, 2);
          ctx.fillStyle = "#ffffff";
          ctx.fill();
          ctx.strokeStyle = COLORS.cobaltBorder;
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = COLORS.cobalt;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(e.predicate, mx, my + 0.5);
          ctx.restore();
        }
      });

      // Draw nodes
      Object.values(pos).forEach(({ x, y, node, minF }) => {
        const sty = layerColors[node.type] || layerColors.Location;
        const active = frame >= minF;
        const nw = 128;
        const nh = 34;
        drawCard(ctx, x - nw / 2, y - nh / 2, nw, nh, {
          fill: active ? sty.bg : "#f8fafc",
          stroke: active ? sty.fg : COLORS.hairline,
          lineWidth: frame === minF ? 2 : 1.25,
        });
        const label = node.id.length > 18 ? node.id.slice(0, 17) + "…" : node.id;
        drawText(ctx, label, x, y + 4, {
          font: `600 10.5px ${FONT_SANS}`,
          color: active ? COLORS.ink : COLORS.muted,
          align: "center",
        });
      });

      // Frame 4: Provenance Strip (none | ids | hydrate)
      if (frame >= 4) {
        const py = h - 78;
        drawCard(ctx, pad, py, w - pad * 2, 62, {
          fill: COLORS.violetSoft,
          stroke: COLORS.violetBorder,
        });
        drawBadge(ctx, pad + 12, py + 10, `PROVENANCE: ${this.provenanceMode.toUpperCase()}`, COLORS.violet, "#ffffff", COLORS.violetBorder);
        const provDesc =
          this.provenanceMode === "none"
            ? "Graph rows only — smallest payload, zero document lookups."
            : this.provenanceMode === "ids"
              ? "Returns source document UIDs alongside each GQL row for caller-controlled citation."
              : "Hydrates full snippet, snippet_parent_id & blob_url inline (maxEvidencePerRow: 3).";
        drawText(ctx, provDesc, pad + 12, py + 48, {
          font: `500 11.5px ${FONT_SANS}`,
          color: COLORS.ink,
        });
      }
    }

    /* ----------------------------------------------------------------------
       5. TOPIC GRAPH [PREVIEW]
       ---------------------------------------------------------------------- */
    _drawTopicGraph(ctx, w, h, frame, p) {
      const pad = 28;
      drawText(ctx, "TOPIC GRAPH DIVERSIFICATION — OVERSAMPLED POOL → CENTROID BUCKETS → TOP-K", pad, 32, {
        font: `700 11.5px ${FONT_MONO}`,
        color: COLORS.violet,
      });

      const colW = (w - pad * 2 - 48) / 3;
      const topY = 50;
      const boxH = h - 74;

      const topics = [
        { name: "Remote Work", color: COLORS.cobalt },
        { name: "Parental Leave", color: COLORS.violet },
        { name: "Expense Policy", color: COLORS.emerald },
        { name: "Security & IT", color: COLORS.amber },
      ];

      // Col 1: Oversampled Candidate Pool (250)
      drawCard(ctx, pad, topY, colW, boxH, {
        fill: COLORS.surface,
        stroke: frame === 1 ? COLORS.cobalt : COLORS.line,
        lineWidth: frame === 1 ? 2 : 1.25,
      });
      drawText(ctx, "1. Oversampled Pool", pad + 14, topY + 24, { font: `700 12.5px ${FONT_SANS}`, color: COLORS.ink });
      drawText(ctx, "minDiversityPoolSize = 250", pad + 14, topY + 42, { font: `600 10px ${FONT_MONO}`, color: COLORS.cobalt });

      // Scatter dots
      const dotAreaY = topY + 60;
      const dotAreaH = boxH - 80;
      for (let i = 0; i < 48; i++) {
        const tIdx = i < 22 ? 0 : i < 32 ? 1 : i < 40 ? 2 : 3;
        const dx = pad + 22 + ((i * 53) % Math.max(40, Math.floor(colW - 44)));
        const dy = dotAreaY + ((i * 37) % Math.max(40, Math.floor(dotAreaH - 12)));
        const show = frame === 0 ? i < 6 : frame === 1 ? i < Math.floor(48 * p) : true;
        if (!show) continue;
        ctx.beginPath();
        ctx.arc(dx, dy, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = topics[tIdx].color;
        ctx.globalAlpha = frame >= 1 ? 0.85 : 0.35;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Col 2: Centroid Buckets & Drop-off Gate
      const c2x = pad + colW + 24;
      drawCard(ctx, c2x, topY, colW, boxH, {
        fill: frame >= 2 ? COLORS.surface : "#f8fafc",
        stroke: frame === 2 ? COLORS.amber : COLORS.line,
        lineWidth: frame === 2 ? 2 : 1.25,
      });
      drawText(ctx, "2. Centroid Buckets & Gate", c2x + 14, topY + 24, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 2 ? COLORS.ink : COLORS.muted });
      drawText(ctx, "Prunes low-relevance tail", c2x + 14, topY + 42, { font: `600 10px ${FONT_MONO}`, color: COLORS.amber });

      if (frame >= 2) {
        drawArrow(ctx, pad + colW + 2, topY + boxH / 2, c2x - 2, topY + boxH / 2, COLORS.amber, false, frame === 2 ? p : 1);
        const counts = [0.88, 0.62, 0.50, 0.34];
        topics.forEach((t, i) => {
          const by = topY + 66 + i * 56;
          if (by + 40 > topY + boxH - 10) return;
          drawText(ctx, t.name, c2x + 16, by, { font: `600 11px ${FONT_SANS}`, color: COLORS.ink });
          const bw = (colW - 36) * counts[i] * (frame === 2 ? p : 1);
          roundRect(ctx, c2x + 16, by + 8, bw, 18, 2);
          ctx.fillStyle = t.color;
          ctx.fill();
        });
        // Drop-off threshold line
        const gateX = c2x + 16 + (colW - 36) * 0.42;
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = COLORS.crimson;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(gateX, topY + 56);
        ctx.lineTo(gateX, topY + boxH - 16);
        ctx.stroke();
        ctx.restore();
        drawText(ctx, "drop-off gate", gateX + 4, topY + boxH - 18, { font: `700 9.5px ${FONT_MONO}`, color: COLORS.crimson });
      }

      // Col 3: Diversified Top-K Theme Bar
      const c3x = c2x + colW + 24;
      drawCard(ctx, c3x, topY, colW, boxH, {
        fill: frame >= 3 ? COLORS.emeraldSoft : "#f8fafc",
        stroke: frame === 3 ? COLORS.emerald : COLORS.line,
        lineWidth: frame === 3 ? 2 : 1.25,
      });
      drawText(ctx, "3. Top-K Theme Diversity", c3x + 14, topY + 24, { font: `700 12.5px ${FONT_SANS}`, color: frame >= 3 ? COLORS.ink : COLORS.muted });
      drawText(ctx, "none vs balanced vs diverse", c3x + 14, topY + 42, { font: `600 10px ${FONT_MONO}`, color: COLORS.emerald });

      if (frame >= 3) {
        drawArrow(ctx, c2x + colW + 2, topY + boxH / 2, c3x - 2, topY + boxH / 2, COLORS.emerald, false, p);
        const modes = [
          { label: "none (1 topic)", segs: [0, 0, 0, 0, 0, 1] },
          { label: "balanced (3 topics)", segs: [0, 0, 1, 1, 2, 0] },
          { label: "diverse (4 topics · 0.6)", segs: [0, 1, 2, 3, 0, 2] },
        ];
        modes.forEach((m, mi) => {
          const my = topY + 72 + mi * 72;
          if (my + 44 > topY + boxH - 8) return;
          drawText(ctx, m.label, c3x + 16, my, { font: `700 11px ${FONT_MONO}`, color: COLORS.ink });
          const segW = (colW - 32 - 15) / 6;
          m.segs.forEach((tIdx, si) => {
            roundRect(ctx, c3x + 16 + si * (segW + 3), my + 10, segW, 24, 2);
            ctx.fillStyle = topics[tIdx].color;
            ctx.fill();
          });
        });
      }
    }

    /* ----------------------------------------------------------------------
       6. 2-USER SECURITY-TRIMMED AGENT [PREVIEW]
       ---------------------------------------------------------------------- */
    _drawAgent(ctx, w, h, frame, p) {
      const pad = 26;
      const isUserA = this.agentUser === "userA";
      const accent = isUserA ? COLORS.emerald : COLORS.crimson;
      const soft = isUserA ? COLORS.emeraldSoft : COLORS.crimsonSoft;
      const border = isUserA ? COLORS.emeraldBorder : COLORS.crimsonBorder;

      drawText(
        ctx,
        isUserA
          ? "ACTIVE PERSONA: USER A (AUTHORIZED · EXEC + HR SHAREPOINT ACL)"
          : "ACTIVE PERSONA: USER B (RESTRICTED · STANDARD EMPLOYEE ACL)",
        pad,
        32,
        { font: `700 11.5px ${FONT_MONO}`, color: accent }
      );

      const stages = [
        { title: "Prompt Agent", sub: "Foundry Responses API", x: 0 },
        { title: "MCP Tool Call", sub: "x-ms-query-source-auth", x: 1 },
        { title: "Pre-LLM ACL Filter", sub: "SharePoint Permissions", x: 2 },
        { title: "Grounded Answer", sub: "Only Allowed Context", x: 3 },
      ];
      const gap = 22;
      const colW = (w - pad * 2 - gap * 3) / 4;
      const topY = 54;
      const boxH = h - 102;

      stages.forEach((s, i) => {
        const sx = pad + i * (colW + gap);
        const active = frame >= i;
        const isCur = frame === i;
        drawCard(ctx, sx, topY, colW, boxH, {
          fill: i === 2 && active ? soft : active ? COLORS.surface : "#f8fafc",
          stroke: isCur ? accent : active ? COLORS.line : COLORS.hairline,
          lineWidth: isCur ? 2 : 1.25,
        });
        drawText(ctx, `0${i + 1}. ${s.title}`, sx + 12, topY + 24, { font: `700 12px ${FONT_SANS}`, color: active ? COLORS.ink : COLORS.muted });
        drawText(ctx, s.sub, sx + 12, topY + 41, { font: `600 9.5px ${FONT_MONO}`, color: active ? accent : COLORS.muted });

        if (i > 0 && frame >= i) {
          drawArrow(ctx, sx - gap + 2, topY + boxH / 2, sx - 2, topY + boxH / 2, accent, false, frame === i ? p : 1);
        }
      });

      // Box 0: User token
      drawCard(ctx, pad + 12, topY + 66, colW - 24, 96, { fill: soft, stroke: border });
      drawText(ctx, isUserA ? "User A Token" : "User B Token", pad + 22, topY + 90, { font: `700 12px ${FONT_SANS}`, color: accent });
      drawText(ctx, isUserA ? "upn: admin@contoso" : "upn: analyst@contoso", pad + 22, topY + 110, { font: `600 10px ${FONT_MONO}`, color: COLORS.ink });
      drawText(ctx, "scope: search.azure.com", pad + 22, topY + 130, { font: `500 9.5px ${FONT_MONO}`, color: COLORS.secondary });

      // Box 1: MCP Header
      if (frame >= 1) {
        const x1 = pad + colW + gap;
        drawCard(ctx, x1 + 12, topY + 66, colW - 24, 110, { fill: COLORS.cobaltSoft, stroke: COLORS.cobaltBorder });
        drawText(ctx, "structured_inputs:", x1 + 22, topY + 90, { font: `700 10px ${FONT_MONO}`, color: COLORS.cobalt });
        drawText(ctx, "search_auth_token:", x1 + 22, topY + 110, { font: `600 10px ${FONT_MONO}`, color: COLORS.ink });
        drawText(ctx, isUserA ? "<userA-entra-jwt>" : "<userB-entra-jwt>", x1 + 22, topY + 128, { font: `700 10px ${FONT_MONO}`, color: accent });
        drawText(ctx, "Forwarded per-request", x1 + 22, topY + 152, { font: `500 10px ${FONT_SANS}`, color: COLORS.secondary });
      }

      // Box 2: Pre-LLM SharePoint ACL Trimming
      if (frame >= 2) {
        const x2 = pad + (colW + gap) * 2;
        const docs = [
          { name: "Public Remote Policy", ok: true },
          { name: "Exec Comp & Bonus Memo", ok: isUserA },
          { name: "M&A Board Confidential", ok: isUserA },
        ];
        docs.forEach((d, di) => {
          const dy = topY + 64 + di * 56;
          drawCard(ctx, x2 + 12, dy, colW - 24, 46, {
            fill: d.ok ? COLORS.emeraldSoft : COLORS.crimsonSoft,
            stroke: d.ok ? COLORS.emeraldBorder : COLORS.crimsonBorder,
          });
          drawText(ctx, d.name, x2 + 20, dy + 19, { font: `600 10.5px ${FONT_SANS}`, color: COLORS.ink });
          drawText(ctx, d.ok ? "ALLOWED → PASSES TO LLM" : "DENIED · TRIMMED PRE-LLM", x2 + 20, dy + 36, {
            font: `700 9px ${FONT_MONO}`,
            color: d.ok ? COLORS.emerald : COLORS.crimson,
          });
        });
      }

      // Box 3: Grounded Answer
      if (frame >= 3) {
        const x3 = pad + (colW + gap) * 3;
        drawCard(ctx, x3 + 12, topY + 66, colW - 24, 146, { fill: COLORS.surface, stroke: accent, lineWidth: 1.5 });
        drawText(ctx, isUserA ? "Full Cited Answer" : "Trimmed Safe Answer", x3 + 22, topY + 90, { font: `700 12px ${FONT_SANS}`, color: accent });
        drawText(ctx, isUserA ? "Cites Policy + Exec Memo" : "Cites Public Policy only", x3 + 22, topY + 114, { font: `600 10.5px ${FONT_SANS}`, color: COLORS.ink });
        drawText(ctx, isUserA ? "3 / 3 sources visible" : "1 / 3 sources visible", x3 + 22, topY + 136, { font: `700 10.5px ${FONT_MONO}`, color: accent });
        drawText(ctx, "Zero confidential leakage", x3 + 22, topY + 166, { font: `500 10px ${FONT_SANS}`, color: COLORS.secondary });
      }

      drawText(ctx, "Note: Remote SharePoint ACL freshness follows M365 propagation (not immediate).", pad, h - 18, {
        font: `500 10.5px ${FONT_MONO}`,
        color: COLORS.amber,
      });
    }

    /* ----------------------------------------------------------------------
       7. SCALING & SERVERLESS
       ---------------------------------------------------------------------- */
    _drawScaling(ctx, w, h, frame, p) {
      const pad = 28;
      const splitX = Math.floor(w * 0.52);

      // Left: Replicas x Partitions Grid
      const leftW = splitX - pad - 14;
      drawCard(ctx, pad, 24, leftW, h - 48, { fill: COLORS.surface, stroke: COLORS.line });
      const su = this.replicas * this.partitions;
      const sla =
        this.replicas >= 3
          ? { text: "3R · 99.9% READ + WRITE SLA", fg: COLORS.emerald, bg: COLORS.emeraldSoft, bd: COLORS.emeraldBorder }
          : this.replicas === 2
            ? { text: "2R · 99.9% READ SLA", fg: COLORS.cobalt, bg: COLORS.cobaltSoft, bd: COLORS.cobaltBorder }
            : { text: "1R · NO HA SLA", fg: COLORS.crimson, bg: COLORS.crimsonSoft, bd: COLORS.crimsonBorder };

      drawText(ctx, `PROVISIONED: ${this.replicas} Replicas × ${this.partitions} Partitions = ${su} SU`, pad + 16, 48, {
        font: `700 11.5px ${FONT_MONO}`,
        color: COLORS.ink,
      });
      drawBadge(ctx, pad + 16, 58, sla.text, sla.fg, sla.bg, sla.bd);

      const gridTop = 94;
      const gridH = h - gridTop - 44;
      const gridW = leftW - 32;
      const cellGap = 10;
      const cw = (gridW - cellGap * (this.partitions - 1)) / this.partitions;
      const ch = Math.min(72, (gridH - cellGap * (this.replicas - 1)) / this.replicas);

      for (let r = 0; r < this.replicas; r++) {
        for (let c = 0; c < this.partitions; c++) {
          const cx = pad + 16 + c * (cw + cellGap);
          const cy = gridTop + r * (ch + cellGap);
          const lit = frame >= 1;
          drawCard(ctx, cx, cy, cw, ch, {
            fill: lit ? COLORS.cobaltSoft : COLORS.subtle,
            stroke: lit ? COLORS.cobaltBorder : COLORS.hairline,
            lineWidth: 1.4,
          });
          drawText(ctx, `Copy of P${c + 1}`, cx + cw / 2, cy + ch / 2 - 4, {
            font: `700 11.5px ${FONT_MONO}`,
            color: lit ? COLORS.cobalt : COLORS.muted,
            align: "center",
          });
          drawText(ctx, `Replica ${r + 1}`, cx + cw / 2, cy + ch / 2 + 13, {
            font: `500 10px ${FONT_SANS}`,
            color: COLORS.secondary,
            align: "center",
          });
        }
      }

      // Right: Serverless CU/h Curve
      const rx = splitX + 14;
      const rw = w - rx - pad;
      drawCard(ctx, rx, 24, rw, h - 48, {
        fill: COLORS.surface,
        stroke: frame >= 3 ? COLORS.violet : COLORS.line,
        lineWidth: frame >= 3 ? 1.8 : 1.25,
      });
      drawText(ctx, "SERVERLESS ELASTIC COMPUTE (CU/h)", rx + 16, 48, {
        font: `700 11.5px ${FONT_MONO}`,
        color: COLORS.violet,
      });
      drawText(ctx, "0 CU/h after ~10m idle · storage GB/mo still billed", rx + 16, 66, {
        font: `600 10.5px ${FONT_SANS}`,
        color: COLORS.amber,
      });

      const chartX = rx + 42;
      const chartY = 92;
      const chartW = rw - 62;
      const chartH = h - 178;

      // Axes
      ctx.strokeStyle = COLORS.line;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(chartX, chartY);
      ctx.lineTo(chartX, chartY + chartH);
      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.stroke();

      drawText(ctx, "CU/h", chartX - 8, chartY + 8, { font: `600 9.5px ${FONT_MONO}`, color: COLORS.muted, align: "right" });
      drawText(ctx, "0", chartX - 8, chartY + chartH + 3, { font: `600 9.5px ${FONT_MONO}`, color: COLORS.muted, align: "right" });
      drawText(ctx, "Traffic Burst", chartX + chartW * 0.25, chartY + chartH + 18, { font: `600 10px ${FONT_SANS}`, color: COLORS.secondary, align: "center" });
      drawText(ctx, "~10m Idle → 0 CU/h", chartX + chartW * 0.78, chartY + chartH + 18, { font: `700 10px ${FONT_MONO}`, color: COLORS.emerald, align: "center" });

      // Curve
      const pts = [
        [0.00, 0.96],
        [0.10, 0.94],
        [0.20, 0.18],
        [0.36, 0.26],
        [0.50, 0.56],
        [0.64, 0.92],
        [0.74, 0.98],
        [1.00, 0.98],
      ];

      const curveProgress = frame < 3 ? 0.35 : p;
      const maxX = chartX + chartW * curveProgress;

      ctx.save();
      ctx.beginPath();
      ctx.rect(chartX, chartY - 4, Math.max(4, maxX - chartX), chartH + 8);
      ctx.clip();

      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const px = chartX + pt[0] * chartW;
        const py = chartY + pt[1] * chartH;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = COLORS.violet;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.lineTo(chartX + chartW, chartY + chartH);
      ctx.lineTo(chartX, chartY + chartH);
      ctx.closePath();
      ctx.fillStyle = "rgba(109, 40, 217, 0.10)";
      ctx.fill();
      ctx.restore();

      // Storage baseline strip
      const baseY = chartY + chartH + 30;
      drawCard(ctx, rx + 16, baseY, rw - 32, 26, { fill: COLORS.amberSoft, stroke: COLORS.amberBorder });
      drawText(ctx, "Storage GB/mo billed continuously (even at 0 CU/h compute)", rx + 26, baseY + 17, {
        font: `600 10px ${FONT_MONO}`,
        color: COLORS.amber,
      });
    }
  }

  window.FoundryDiagrams = {
    DiagramController,
    DIAGRAM_META,
  };
})();
