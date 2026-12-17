/* ==========================================================================
   canvases.js — Precision interactive HTML5 Canvas visualizations
   1. SkillsConveyor       (Section 2: 5-stage animated ingestion conveyor)
   2. VectorSpaceSim       (Section 3: 2D kNN vs HNSW vs Binary 1-bit + Rescore)
   3. KbSplitterCanvas     (Section 4: Animated agentic query splitter)
   4. EntityGraphCanvas    (Section 5: Force-directed 117-node live Entity Graph)
   5. TopicDiversitySim    (Section 6: Interactive diversity-gate simulator)
   6. AclPipelineViz       (Section 7: Dual-lane Entra ACL pass/block pipeline)
   7. ScalingCurveCanvas   (Section 8: Dedicated vs Serverless CU/h curve)
   ========================================================================== */
(function () {
  "use strict";

  function setupHiDpi(canvas, cssHeight) {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(300, Math.floor(rect.width || canvas.parentElement.clientWidth || 760));
    const h = cssHeight || Number(canvas.getAttribute("height")) || 240;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* ------------------------------------------------------------------------
     1. Skills Pipeline Animated Conveyor Belt
     ------------------------------------------------------------------------ */
  class SkillsConveyor {
    constructor(canvas, descEl) {
      this.canvas = canvas;
      this.descEl = descEl;
      this.stage = 0;
      this.progress = 0;
      this.playing = false;
      this.rafId = null;
      this.stages = [
        { code: "01", title: "Blob Source", sub: "PDF / DOCX / MD", color: "#475569", desc: "Stage 1 of 5: Source policy documents read from Azure Blob Storage container." },
        { code: "02", title: "Document Crack", sub: "Text + Metadata", color: "#1d4ed8", desc: "Stage 2 of 5: Indexer cracks binary documents into normalized text streams." },
        { code: "03", title: "SplitSkill", sub: "Overlapping Chunks", color: "#6d28d9", desc: "Stage 3 of 5: SplitSkill segments long policies into bounded context windows." },
        { code: "04", title: "EmbeddingSkill", sub: "3072-d Vectors", color: "#b45309", desc: "Stage 4 of 5: Azure OpenAI text-embedding-3-large encodes each chunk." },
        { code: "05", title: "Index Projection", sub: "Searchable Rows", color: "#15803d", desc: "Stage 5 of 5: Index projections fan out 1 doc → N searchable chunk rows." },
      ];
      this.draw();
    }

    step() {
      this.stage = (this.stage + 1) % this.stages.length;
      this.progress = 0;
      this.updateDesc();
      this.draw();
    }

    reset() {
      this.playing = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.stage = 0;
      this.progress = 0;
      this.updateDesc();
      this.draw();
    }

    togglePlay(btn) {
      this.playing = !this.playing;
      if (btn) btn.textContent = this.playing ? "Pause" : "Auto-Play";
      if (this.playing) this._loop();
    }

    _loop() {
      if (!this.playing) return;
      this.progress += 0.018;
      if (this.progress >= 1) {
        this.progress = 0;
        this.stage = (this.stage + 1) % this.stages.length;
        this.updateDesc();
      }
      this.draw();
      this.rafId = requestAnimationFrame(() => this._loop());
    }

    updateDesc() {
      if (this.descEl) this.descEl.textContent = this.stages[this.stage].desc;
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 210);
      ctx.clearRect(0, 0, w, h);

      // Conveyor belt track
      const padX = 24;
      const beltY = 126;
      ctx.fillStyle = "#e2e8f0";
      roundRect(ctx, padX, beltY, w - padX * 2, 16, 8);
      ctx.fill();

      // Animated rollers
      const rollerOffset = ((this.stage + this.progress) * 40) % 28;
      ctx.fillStyle = "#94a3b8";
      for (let x = padX + 12 + rollerOffset; x < w - padX - 12; x += 28) {
        ctx.beginPath();
        ctx.arc(x, beltY + 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      const n = this.stages.length;
      const slotW = (w - padX * 2) / n;

      this.stages.forEach((st, i) => {
        const cx = padX + slotW * i + slotW / 2;
        const boxW = Math.min(148, slotW - 16);
        const boxH = 74;
        const bx = cx - boxW / 2;
        const by = 28;
        const isActive = i === this.stage;
        const isDone = i < this.stage;

        // Connector arrow
        if (i < n - 1) {
          ctx.strokeStyle = isDone ? "#15803d" : "#cbd5e1";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(bx + boxW + 2, by + boxH / 2);
          ctx.lineTo(bx + slotW - 2, by + boxH / 2);
          ctx.stroke();
        }

        // Box
        ctx.fillStyle = isActive ? "#ffffff" : isDone ? "#f0fdf4" : "#f8fafc";
        ctx.strokeStyle = isActive ? st.color : isDone ? "#86efac" : "#cbd5e1";
        ctx.lineWidth = isActive ? 2.2 : 1.2;
        roundRect(ctx, bx, by, boxW, boxH, 5);
        ctx.fill();
        ctx.stroke();

        // Top stripe
        ctx.fillStyle = isActive ? st.color : isDone ? "#15803d" : "#cbd5e1";
        ctx.fillRect(bx + 1, by + 1, boxW - 2, 4);

        // Text
        ctx.fillStyle = "#64748b";
        ctx.font = "700 10px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(st.code, bx + 9, by + 20);

        ctx.fillStyle = "#0f172a";
        ctx.font = "700 12.5px -apple-system, sans-serif";
        ctx.fillText(st.title, bx + 9, by + 39);

        ctx.fillStyle = "#475569";
        ctx.font = "11px ui-monospace, monospace";
        ctx.fillText(st.sub, bx + 9, by + 58);

        // Drop line to conveyor
        ctx.strokeStyle = isActive ? st.color : "#cbd5e1";
        ctx.lineWidth = isActive ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(cx, by + boxH);
        ctx.lineTo(cx, beltY);
        ctx.stroke();
      });

      // Moving document packet on conveyor
      const curCx = padX + slotW * this.stage + slotW / 2;
      const nextCx = padX + slotW * Math.min(n - 1, this.stage + 1) + slotW / 2;
      const px = this.playing ? curCx + (nextCx - curCx) * this.progress : curCx;
      const stColor = this.stages[this.stage].color;

      ctx.fillStyle = stColor;
      roundRect(ctx, px - 26, beltY - 12, 52, 22, 4);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "700 10px ui-monospace, monospace";
      ctx.textAlign = "center";
      const packetLabels = ["DOC", "TXT", "CHK×8", "VEC", "ROW"];
      ctx.fillText(packetLabels[this.stage], px, beltY + 3);

      // Footer metric bar
      ctx.fillStyle = "#475569";
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(`Active Stage: ${this.stages[this.stage].code} ${this.stages[this.stage].title}   |   Pipeline: contoso-policies-skillset`, padX, h - 18);
    }
  }

  /* ------------------------------------------------------------------------
     2. 2D Vector Embedding, 3D Stacked HNSW Layers & Quantization Simulator
     ------------------------------------------------------------------------ */
  function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
  }

  class VectorSpaceSim {
    constructor(canvas, readouts) {
      this.canvas = canvas;
      this.readouts = readouts;
      this.mode = "knn"; // knn | hnsw | binary
      this.stepIdx = 0;
      this.playing = false;
      this.timer = null;
      this.k = 5;
      this.oversampling = 4;
      this.query = { x: 0.81, y: 0.60 };
      this.points = this._generatePoints();
      this.hnsw3d = this._buildHnsw3D();
      this._bindPointer();
      this.recompute();
    }

    _generatePoints() {
      // Deterministic PRNG for reproducible clustered document vectors
      let seed = 4219;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      const centers = [
        { x: 0.22, y: 0.28, cluster: "HR Leave" },
        { x: 0.72, y: 0.26, cluster: "Remote Work" },
        { x: 0.28, y: 0.74, cluster: "Security" },
        { x: 0.75, y: 0.72, cluster: "Travel & Expense" },
        { x: 0.50, y: 0.50, cluster: "Core Policy" },
      ];
      const pts = [];
      for (let i = 0; i < 110; i++) {
        const c = centers[i % centers.length];
        const angle = rand() * Math.PI * 2;
        const radius = 0.04 + rand() * 0.14;
        const x = Math.min(0.94, Math.max(0.06, c.x + Math.cos(angle) * radius));
        const y = Math.min(0.92, Math.max(0.08, c.y + Math.sin(angle) * radius));
        pts.push({
          id: i,
          x,
          y,
          cluster: c.cluster,
          // 4-bit quadrant signature for binary quantization demo
          bx: x >= 0.5 ? 1 : 0,
          by: y >= 0.5 ? 1 : 0,
          bx2: (x * 2) % 1 >= 0.5 ? 1 : 0,
          by2: (y * 2) % 1 >= 0.5 ? 1 : 0,
        });
      }
      return pts;
    }

    _buildHnsw3D() {
      // Build 32 well-distributed Layer 0 nodes, 12 Layer 1 subset, 5 Layer 2 express subset.
      // Same node IDs share exact (u, v) coordinates across layers so drop-pillars align vertically!
      const nodes = [
        // 5 Express hubs (present in Layer 2, Layer 1, and Layer 0)
        { id: 0, u: 0.14, v: 0.22, maxLayer: 2 },
        { id: 1, u: 0.46, v: 0.18, maxLayer: 2 },
        { id: 2, u: 0.82, v: 0.28, maxLayer: 2 },
        { id: 3, u: 0.24, v: 0.78, maxLayer: 2 },
        { id: 4, u: 0.66, v: 0.74, maxLayer: 2 },
        // 7 Regional hubs (present in Layer 1 and Layer 0 -> total 12 on Layer 1)
        { id: 5, u: 0.30, v: 0.38, maxLayer: 1 },
        { id: 6, u: 0.60, v: 0.36, maxLayer: 1 },
        { id: 7, u: 0.86, v: 0.58, maxLayer: 1 },
        { id: 8, u: 0.48, v: 0.56, maxLayer: 1 },
        { id: 9, u: 0.14, v: 0.54, maxLayer: 1 },
        { id: 10, u: 0.42, v: 0.84, maxLayer: 1 },
        { id: 11, u: 0.78, v: 0.84, maxLayer: 1 },
        // 20 Dense base nodes (Layer 0 only -> total 32 on Layer 0)
        { id: 12, u: 0.08, v: 0.12, maxLayer: 0 },
        { id: 13, u: 0.28, v: 0.14, maxLayer: 0 },
        { id: 14, u: 0.64, v: 0.14, maxLayer: 0 },
        { id: 15, u: 0.90, v: 0.16, maxLayer: 0 },
        { id: 16, u: 0.20, v: 0.38, maxLayer: 0 },
        { id: 17, u: 0.40, v: 0.30, maxLayer: 0 },
        { id: 18, u: 0.72, v: 0.42, maxLayer: 0 },
        { id: 19, u: 0.91, v: 0.40, maxLayer: 0 },
        { id: 20, u: 0.34, v: 0.56, maxLayer: 0 },
        { id: 21, u: 0.58, v: 0.52, maxLayer: 0 },
        { id: 22, u: 0.74, v: 0.60, maxLayer: 0 },
        { id: 23, u: 0.68, v: 0.66, maxLayer: 0 },
        { id: 24, u: 0.82, v: 0.68, maxLayer: 0 },
        { id: 25, u: 0.12, v: 0.72, maxLayer: 0 },
        { id: 26, u: 0.34, v: 0.70, maxLayer: 0 },
        { id: 27, u: 0.54, v: 0.72, maxLayer: 0 },
        { id: 28, u: 0.16, v: 0.88, maxLayer: 0 },
        { id: 29, u: 0.56, v: 0.88, maxLayer: 0 },
        { id: 30, u: 0.70, v: 0.88, maxLayer: 0 },
        { id: 31, u: 0.90, v: 0.82, maxLayer: 0 },
      ];

      const buildLayerEdges = (layerIdx, kNbr) => {
        const layerNodes = nodes.filter((n) => n.maxLayer >= layerIdx);
        const edgeSet = new Set();
        const edges = [];
        for (const a of layerNodes) {
          const dists = layerNodes
            .filter((b) => b.id !== a.id)
            .map((b) => ({ id: b.id, d: Math.hypot(a.u - b.u, a.v - b.v) }))
            .sort((x, y) => x.d - y.d);
          for (let i = 0; i < Math.min(kNbr, dists.length); i++) {
            const bId = dists[i].id;
            const key = a.id < bId ? `${a.id}-${bId}` : `${bId}-${a.id}`;
            if (!edgeSet.has(key)) {
              edgeSet.add(key);
              edges.push([a.id, bId]);
            }
          }
        }
        return edges;
      };

      const layers = [
        { idx: 0, name: "Layer 0 · Dense Base", sub: "32 nodes · all vectors", color: "#15803d", tint: "rgba(240, 253, 244, 0.88)", edges: buildLayerEdges(0, 4) },
        { idx: 1, name: "Layer 1 · Regional", sub: "12 nodes · medium hops", color: "#1d4ed8", tint: "rgba(239, 246, 255, 0.86)", edges: buildLayerEdges(1, 3) },
        { idx: 2, name: "Layer 2 · Express", sub: "5 nodes · long-range jumps", color: "#6d28d9", tint: "rgba(245, 243, 255, 0.86)", edges: buildLayerEdges(2, 2) },
      ];

      return { nodes, layers };
    }

    _computeHnsw3DTrace() {
      const { nodes, layers } = this.hnsw3d;
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const distQ = (id) => {
        const n = byId.get(id);
        return Math.hypot(n.u - this.query.x, n.v - this.query.y);
      };

      // Pick the Layer 2 node furthest from query ★ as entry point so the viewer sees clear multi-layer hops!
      const l2Nodes = nodes.filter((n) => n.maxLayer >= 2);
      l2Nodes.sort((a, b) => distQ(b.id) - distQ(a.id));
      let cur = l2Nodes[0].id;

      const steps = [
        {
          kind: "entry",
          layer: 2,
          from: cur,
          to: cur,
          label: "Entry at Layer 2 (Express)",
        },
      ];

      const visitedAll = new Set([cur]);
      const getAdj = (layerIdx) => {
        const adj = new Map();
        layers[layerIdx].edges.forEach(([a, b]) => {
          if (!adj.has(a)) adj.set(a, []);
          if (!adj.has(b)) adj.set(b, []);
          adj.get(a).push(b);
          adj.get(b).push(a);
        });
        return adj;
      };

      // Greedy descent from Layer 2 -> Layer 1 -> Layer 0
      for (let layerIdx = 2; layerIdx >= 0; layerIdx--) {
        const adj = getAdj(layerIdx);
        let improved = true;
        let guard = 0;
        while (improved && guard < 6) {
          improved = false;
          guard++;
          const nbrs = adj.get(cur) || [];
          let best = cur;
          let bestD = distQ(cur);
          for (const nb of nbrs) {
            visitedAll.add(nb);
            const d = distQ(nb);
            if (d < bestD - 1e-6) {
              bestD = d;
              best = nb;
            }
          }
          if (best !== cur) {
            const hopNames = ["Layer 0 local hop", "Layer 1 regional hop", "Layer 2 express jump"];
            steps.push({
              kind: "hop",
              layer: layerIdx,
              from: cur,
              to: best,
              label: hopNames[layerIdx],
            });
            cur = best;
            improved = true;
          }
        }

        if (layerIdx > 0) {
          steps.push({
            kind: "drop",
            fromLayer: layerIdx,
            toLayer: layerIdx - 1,
            layer: layerIdx - 1,
            from: cur,
            to: cur,
            label: `Drop pillar: Layer ${layerIdx} ↓ Layer ${layerIdx - 1}`,
          });
        }
      }

      // Final convergence step: lock top-K nearest neighbors on Layer 0
      const nearest = [...nodes]
        .sort((a, b) => distQ(a.id) - distQ(b.id))
        .slice(0, Math.min(this.k, 5))
        .map((n) => n.id);

      steps.push({
        kind: "converge",
        layer: 0,
        from: cur,
        to: nearest[0],
        nearest,
        label: `Converged: Top-${nearest.length} nearest on Layer 0`,
      });

      this.hnswTrace = steps;
      this.hnswVisitedCount = visitedAll.size;
      this.hnswNearest = nearest;
    }

    _isoMetrics(w) {
      const leftMargin = w > 720 ? 226 : 14;
      const stageW = Math.max(260, w - leftMargin - 28);
      const cx = leftMargin + stageW * 0.5;
      const halfW = Math.min(310, stageW * 0.43);
      const halfH = 56;
      const layerY = { 2: 96, 1: 230, 0: 364 };
      return { leftMargin, cx, halfW, halfH, layerY };
    }

    _project3D(u, v, layerIdx, w) {
      const { cx, halfW, halfH, layerY } = this._isoMetrics(w);
      const cy = layerY[layerIdx];
      const sx = cx + (u - 0.5) * halfW * 1.55 - (v - 0.5) * halfW * 0.48;
      const sy = cy + (u - 0.5) * halfH * 0.34 + (v - 0.5) * halfH * 1.32;
      return { x: sx, y: sy };
    }

    _unprojectLayer0(sx, sy, w) {
      const { cx, halfW, halfH, layerY } = this._isoMetrics(w);
      // Pick closest slice to click Y so clicking any layer moves ★ intuitively
      let bestLayer = 0;
      let minDy = Infinity;
      [0, 1, 2].forEach((l) => {
        const d = Math.abs(sy - layerY[l]);
        if (d < minDy) {
          minDy = d;
          bestLayer = l;
        }
      });
      const dx = sx - cx;
      const dy = sy - layerY[bestLayer];
      const a = halfW * 1.55;
      const b = -halfW * 0.48;
      const c = halfH * 0.34;
      const d = halfH * 1.32;
      const det = a * d - b * c;
      const du = (d * dx - b * dy) / det;
      const dv = (-c * dx + a * dy) / det;
      return {
        x: Math.min(0.92, Math.max(0.08, 0.5 + du)),
        y: Math.min(0.92, Math.max(0.08, 0.5 + dv)),
      };
    }

    _bindPointer() {
      this.canvas.addEventListener("click", (ev) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = ev.clientX - rect.left;
        const sy = ev.clientY - rect.top;
        if (this.mode === "hnsw") {
          this.query = this._unprojectLayer0(sx, sy, rect.width);
        } else {
          const x = sx / rect.width;
          const y = sy / rect.height;
          this.query = {
            x: Math.min(0.94, Math.max(0.06, x)),
            y: Math.min(0.92, Math.max(0.08, y)),
          };
        }
        this.recompute();
      });
    }

    setMode(mode) {
      this.mode = mode;
      this.stepIdx = 0; // Always start paused on Frame 0
      this.stop();
      this.recompute();
    }

    step() {
      const maxSteps =
        this.mode === "knn"
          ? 3
          : this.mode === "hnsw"
          ? this.hnswTrace.length
          : 4;
      if (this.stepIdx >= maxSteps) {
        this.stepIdx = 0;
      } else {
        this.stepIdx += 1;
      }
      this.draw();
      this._updateReadouts();
    }

    reset() {
      this.stop();
      this.stepIdx = 0;
      this.recompute();
    }

    togglePlay(btn) {
      if (this.playing) {
        this.stop(btn);
      } else {
        this.playing = true;
        if (btn) btn.textContent = "Pause";
        this.step();
        this.timer = setInterval(() => this.step(), 950);
      }
    }

    stop(btn) {
      this.playing = false;
      if (this.timer) clearInterval(this.timer);
      this.timer = null;
      if (btn) btn.textContent = "Animate";
    }

    recompute() {
      // Exact kNN baseline
      const scored = this.points.map((p) => ({
        p,
        dist: Math.hypot(p.x - this.query.x, p.y - this.query.y),
      }));
      scored.sort((a, b) => a.dist - b.dist);
      this.exactTop = scored.slice(0, this.k).map((s) => s.p.id);

      // 3D Stacked HNSW trace
      this._computeHnsw3DTrace();

      // Binary 1-bit quantization candidates + disk rescore
      const qbx = this.query.x >= 0.5 ? 1 : 0;
      const qby = this.query.y >= 0.5 ? 1 : 0;
      const qbx2 = (this.query.x * 2) % 1 >= 0.5 ? 1 : 0;
      const qby2 = (this.query.y * 2) % 1 >= 0.5 ? 1 : 0;
      const binScored = this.points.map((p) => {
        const hamming =
          (p.bx !== qbx ? 2 : 0) +
          (p.by !== qby ? 2 : 0) +
          (p.bx2 !== qbx2 ? 1 : 0) +
          (p.by2 !== qby2 ? 1 : 0) +
          Math.hypot(p.x - this.query.x, p.y - this.query.y) * 1.4;
        return { p, hamming, exact: Math.hypot(p.x - this.query.x, p.y - this.query.y) };
      });
      binScored.sort((a, b) => a.hamming - b.hamming);
      const poolSize = Math.min(this.points.length, this.k * this.oversampling);
      this.binaryPool = binScored.slice(0, poolSize).map((s) => s.p.id);
      const rescored = binScored.slice(0, poolSize).sort((a, b) => a.exact - b.exact);
      this.binaryTop = rescored.slice(0, this.k).map((s) => s.p.id);

      this.draw();
      this._updateReadouts();
    }

    _updateReadouts() {
      const r = this.readouts;
      if (!r) return;
      if (this.mode === "knn") {
        const ops = this.stepIdx === 0 ? 0 : this.stepIdx === 1 ? 55 : this.points.length;
        if (r.params) r.params.textContent = "exhaustiveKnn";
        r.ops.textContent = `${ops} / ${this.points.length} (O(N))`;
        r.ram.textContent = "12,288 B (float32)";
        r.recall.textContent = "100.0%";
        r.stage.textContent = ["Frame 0: Ready", "Scanning half…", "Full scan complete", "Exact Top-5 locked"][this.stepIdx] || "Exact Top-5";
        if (r.hint) r.hint.textContent = "Click anywhere in the canvas to reposition the query vector Q. Exhaustive kNN compares against every vector.";
      } else if (this.mode === "hnsw") {
        const activeSteps = this.hnswTrace.slice(0, this.stepIdx);
        const hopCount = activeSteps.filter((s) => s.kind === "hop" || s.kind === "entry").length;
        const totalNodes = this.hnsw3d.nodes.length;
        if (r.params) r.params.textContent = "m=4 · efC=400 · efS=500";
        r.ops.textContent =
          this.stepIdx === 0
            ? `0 hops vs ${totalNodes} scan`
            : `${hopCount} hops vs ${totalNodes} scan (O(log N))`;
        r.ram.textContent = "12,288 B + graph";
        r.recall.textContent = "~98.4%";
        if (this.stepIdx === 0) {
          r.stage.textContent = "Frame 0: 3-Layer HNSW Overview";
        } else {
          const curStep = this.hnswTrace[this.stepIdx - 1];
          r.stage.textContent = `Step ${this.stepIdx}/${this.hnswTrace.length}: ${curStep.label}`;
        }
        if (r.hint) r.hint.textContent = "Click any layer plane to reposition query ★. Use Step → to descend Layer 2 (Express) → Layer 1 (Regional) → Layer 0 (Dense).";
      } else {
        const overlap = this.binaryTop.filter((id) => this.exactTop.includes(id)).length;
        const recall = ((overlap / this.k) * 100).toFixed(1);
        if (r.params) r.params.textContent = `1-bit · ${this.oversampling}× oversample`;
        r.ops.textContent = `${this.binaryPool.length} Hamming → ${this.k} float32`;
        r.ram.textContent = "384 B (1-bit ~32×)";
        r.recall.textContent = `${recall}%`;
        r.stage.textContent = ["Frame 0: Ready", "1-bit grid quantize", `Oversample ${this.oversampling}×k`, "Disk float32 rescore", "Top-5 locked"][this.stepIdx] || "Rescored";
        if (r.hint) r.hint.textContent = "Click anywhere in the canvas to reposition Q. Binary 1-bit scans Hamming quadrants then rescores top candidates from disk.";
      }
    }

    _drawHnsw3D() {
      const { ctx, w, h } = setupHiDpi(this.canvas, 468);
      ctx.clearRect(0, 0, w, h);

      const { nodes, layers } = this.hnsw3d;
      const byId = new Map(nodes.map((n) => [n.id, n]));
      const { leftMargin, layerY } = this._isoMetrics(w);
      const activeSteps = this.hnswTrace.slice(0, this.stepIdx);
      const activeLayer =
        this.stepIdx === 0 ? null : activeSteps[activeSteps.length - 1].layer;

      // Determine visited edges, drop pillars, and numbered hop badges
      const activeEdgeKeys = new Set();
      const activeDrops = [];
      const hopBadges = new Map(); // key: `${layer}-${nodeId}` -> badgeNumber
      let hopSeq = 0;

      activeSteps.forEach((st) => {
        if (st.kind === "entry") {
          hopSeq += 1;
          hopBadges.set(`${st.layer}-${st.to}`, hopSeq);
        } else if (st.kind === "hop") {
          hopSeq += 1;
          const ek = st.from < st.to ? `${st.layer}:${st.from}-${st.to}` : `${st.layer}:${st.to}-${st.from}`;
          activeEdgeKeys.add(ek);
          hopBadges.set(`${st.layer}-${st.to}`, hopSeq);
        } else if (st.kind === "drop") {
          activeDrops.push(st);
          hopBadges.set(`${st.toLayer}-${st.to}`, hopSeq);
        }
      });

      const isConverged =
        this.stepIdx > 0 && activeSteps[activeSteps.length - 1].kind === "converge";
      const currentHead =
        this.stepIdx > 0 ? activeSteps[activeSteps.length - 1] : null;

      // 1. Draw vertical query ★ projection axis connecting all 3 planes (behind top planes)
      const q2 = this._project3D(this.query.x, this.query.y, 2, w);
      const q0 = this._project3D(this.query.x, this.query.y, 0, w);
      ctx.save();
      ctx.strokeStyle = "rgba(220, 38, 38, 0.28)";
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(q2.x, q2.y);
      ctx.lineTo(q0.x, q0.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // 2. Draw planes bottom-up (Layer 0 -> Layer 1 -> Layer 2) for natural 3D depth stacking
      for (let layerIdx = 0; layerIdx <= 2; layerIdx++) {
        const layer = layers[layerIdx];
        const isLayerFocused = activeLayer === layerIdx;
        const p00 = this._project3D(0, 0, layerIdx, w);
        const p10 = this._project3D(1, 0, layerIdx, w);
        const p11 = this._project3D(1, 1, layerIdx, w);
        const p01 = this._project3D(0, 1, layerIdx, w);

        // 3D slab edge thickness (front two edges)
        const slabDepth = 6;
        ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
        ctx.beginPath();
        ctx.moveTo(p01.x, p01.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p11.x, p11.y + slabDepth);
        ctx.lineTo(p01.x, p01.y + slabDepth);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = "rgba(100, 116, 139, 0.18)";
        ctx.beginPath();
        ctx.moveTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p11.x, p11.y + slabDepth);
        ctx.lineTo(p10.x, p10.y + slabDepth);
        ctx.closePath();
        ctx.fill();

        // Translucent parallelogram plane
        ctx.beginPath();
        ctx.moveTo(p00.x, p00.y);
        ctx.lineTo(p10.x, p10.y);
        ctx.lineTo(p11.x, p11.y);
        ctx.lineTo(p01.x, p01.y);
        ctx.closePath();
        ctx.fillStyle = layer.tint;
        ctx.fill();
        ctx.strokeStyle = isLayerFocused ? layer.color : "#cbd5e1";
        ctx.lineWidth = isLayerFocused ? 2.2 : 1.2;
        ctx.stroke();

        // Subtle 4x4 isometric grid lines
        ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
        ctx.lineWidth = 0.9;
        for (let g = 0.25; g < 1; g += 0.25) {
          const a = this._project3D(g, 0, layerIdx, w);
          const b = this._project3D(g, 1, layerIdx, w);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();

          const c = this._project3D(0, g, layerIdx, w);
          const d = this._project3D(1, g, layerIdx, w);
          ctx.beginPath();
          ctx.moveTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.stroke();
        }

        // Left-hand Layer Callout Card (when viewport > 720px)
        if (leftMargin > 100) {
          const cy = layerY[layerIdx];
          const bx = 16;
          const by = cy - 30;
          const bw = 194;
          const bh = 60;
          ctx.fillStyle = isLayerFocused ? "#ffffff" : "rgba(255,255,255,0.88)";
          ctx.strokeStyle = isLayerFocused ? layer.color : "#dce2ec";
          ctx.lineWidth = isLayerFocused ? 2 : 1;
          roundRect(ctx, bx, by, bw, bh, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = layer.color;
          ctx.fillRect(bx + 1, by + 1, 4, bh - 2);

          ctx.fillStyle = layer.color;
          ctx.font = "700 11.5px -apple-system, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(layer.name, bx + 12, by + 23);
          ctx.fillStyle = "#475569";
          ctx.font = "10.5px ui-monospace, monospace";
          ctx.fillText(layer.sub, bx + 12, by + 42);

          // Leader tick from callout card to plane left corner
          ctx.strokeStyle = isLayerFocused ? layer.color : "#cbd5e1";
          ctx.lineWidth = isLayerFocused ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(bx + bw, cy);
          ctx.lineTo(p01.x - 4, cy);
          ctx.stroke();
        }

        // Unvisited edges (dimmed when traversal is active)
        const dimEdges = this.stepIdx > 0;
        layer.edges.forEach(([aId, bId]) => {
          const ek = aId < bId ? `${layerIdx}:${aId}-${bId}` : `${layerIdx}:${bId}-${aId}`;
          if (activeEdgeKeys.has(ek)) return;
          const na = byId.get(aId);
          const nb = byId.get(bId);
          const pa = this._project3D(na.u, na.v, layerIdx, w);
          const pb = this._project3D(nb.u, nb.v, layerIdx, w);
          ctx.strokeStyle = dimEdges ? "rgba(148, 163, 184, 0.22)" : "rgba(100, 116, 139, 0.34)";
          ctx.lineWidth = layerIdx === 2 ? 1.3 : 1;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        });

        // Active hop edges on this layer (glowing + unmistakable)
        activeSteps.forEach((st) => {
          if (st.kind !== "hop" || st.layer !== layerIdx) return;
          const na = byId.get(st.from);
          const nb = byId.get(st.to);
          const pa = this._project3D(na.u, na.v, layerIdx, w);
          const pb = this._project3D(nb.u, nb.v, layerIdx, w);

          // Soft glow underlink
          ctx.strokeStyle = layerIdx === 2 ? "rgba(109,40,217,0.28)" : layerIdx === 1 ? "rgba(29,78,216,0.28)" : "rgba(21,128,61,0.28)";
          ctx.lineWidth = 7;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();

          // Crisp core link
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = 2.8;
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();

          // Direction arrowhead midpoint
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          const ang = Math.atan2(pb.y - pa.y, pb.x - pa.x);
          ctx.fillStyle = layer.color;
          ctx.beginPath();
          ctx.moveTo(mx + Math.cos(ang) * 6, my + Math.sin(ang) * 6);
          ctx.lineTo(mx + Math.cos(ang + 2.5) * 6, my + Math.sin(ang + 2.5) * 6);
          ctx.lineTo(mx + Math.cos(ang - 2.5) * 6, my + Math.sin(ang - 2.5) * 6);
          ctx.closePath();
          ctx.fill();
        });

        // Subtle structural alignment guides for Express hubs on Frame 0
        if (this.stepIdx === 0 && layerIdx > 0) {
          nodes
            .filter((n) => n.maxLayer >= layerIdx)
            .forEach((n) => {
              const pTop = this._project3D(n.u, n.v, layerIdx, w);
              const pBot = this._project3D(n.u, n.v, layerIdx - 1, w);
              ctx.save();
              ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
              ctx.setLineDash([2, 4]);
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(pTop.x, pTop.y);
              ctx.lineTo(pBot.x, pBot.y);
              ctx.stroke();
              ctx.restore();
            });
        }

        // Convergence halo on Layer 0 when converged
        if (layerIdx === 0 && isConverged) {
          const qp = this._project3D(this.query.x, this.query.y, 0, w);
          ctx.beginPath();
          ctx.ellipse(qp.x, qp.y, 58, 28, 0, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(21, 128, 61, 0.12)";
          ctx.fill();
          ctx.strokeStyle = "#15803d";
          ctx.setLineDash([4, 3]);
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Nodes on this layer
        const layerNodes = nodes.filter((n) => n.maxLayer >= layerIdx);
        layerNodes.forEach((n) => {
          const p = this._project3D(n.u, n.v, layerIdx, w);
          const badgeNum = hopBadges.get(`${layerIdx}-${n.id}`);
          const isNearest = layerIdx === 0 && isConverged && this.hnswNearest.includes(n.id);
          const isHead = currentHead && currentHead.layer === layerIdx && currentHead.to === n.id;
          const isEntryPreview = this.stepIdx === 0 && layerIdx === 2 && n.id === this.hnswTrace[0].to;

          if (isHead || isEntryPreview) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(109, 40, 217, 0.18)";
            ctx.fill();
          }

          const r = badgeNum != null ? 8.5 : isNearest ? 6.5 : layerIdx === 2 ? 5.5 : 4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);

          if (badgeNum != null) {
            ctx.fillStyle = layer.color;
          } else if (isNearest) {
            ctx.fillStyle = "#15803d";
          } else if (isEntryPreview) {
            ctx.fillStyle = "#6d28d9";
          } else {
            ctx.fillStyle = dimEdges ? "#cbd5e1" : layerIdx === 2 ? "#7c3aed" : layerIdx === 1 ? "#60a5fa" : "#64748b";
          }
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.stroke();

          if (badgeNum != null) {
            ctx.fillStyle = "#ffffff";
            ctx.font = "700 9.5px ui-monospace, monospace";
            ctx.textAlign = "center";
            ctx.fillText(String(badgeNum), p.x, p.y + 3.3);
          } else if (isEntryPreview) {
            ctx.fillStyle = "#6d28d9";
            ctx.font = "700 10px ui-monospace, monospace";
            ctx.textAlign = "left";
            ctx.fillText("ENTRY", p.x + 11, p.y + 3);
          }
        });

        // Query Star ★ projected onto this layer plane
        const qp = this._project3D(this.query.x, this.query.y, layerIdx, w);
        ctx.save();
        drawStar(ctx, qp.x, qp.y, 5, 9, 4.2);
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.4;
        ctx.stroke();
        const qLabel = layerIdx === 0 ? "★ Query Q" : "★ Q";
        ctx.font = "700 10px ui-monospace, monospace";
        const qw = ctx.measureText(qLabel).width;
        ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
        ctx.fillRect(qp.x + 10, qp.y - 7, qw + 4, 13);
        ctx.fillStyle = "#b91c1c";
        ctx.textAlign = "left";
        ctx.fillText(qLabel, qp.x + 12, qp.y + 3);
        ctx.restore();
      }

      // 3. Draw active VERTICAL DASHED DROP-PILLARS on top so they unmistakably bridge layers!
      activeDrops.forEach((drop) => {
        const nd = byId.get(drop.to);
        const pFrom = this._project3D(nd.u, nd.v, drop.fromLayer, w);
        const pTo = this._project3D(nd.u, nd.v, drop.toLayer, w);
        const col = drop.fromLayer === 2 ? "#6d28d9" : "#1d4ed8";

        ctx.save();
        // Luminous vertical shaft halo
        ctx.strokeStyle = drop.fromLayer === 2 ? "rgba(109, 40, 217, 0.22)" : "rgba(29, 78, 216, 0.22)";
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(pFrom.x, pFrom.y + 8);
        ctx.lineTo(pTo.x, pTo.y - 8);
        ctx.stroke();

        // Crisp vertical dashed drop-pillar
        ctx.strokeStyle = col;
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(pFrom.x, pFrom.y + 8);
        ctx.lineTo(pTo.x, pTo.y - 10);
        ctx.stroke();
        ctx.setLineDash([]);

        // Downward drop chevron ▼
        const midY = (pFrom.y + pTo.y) * 0.5;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.moveTo(pTo.x, midY + 7);
        ctx.lineTo(pTo.x - 5.5, midY - 3);
        ctx.lineTo(pTo.x + 5.5, midY - 3);
        ctx.closePath();
        ctx.fill();

        // Pill label beside drop-pillar
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        roundRect(ctx, pTo.x + 9, midY - 10, 66, 18, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.font = "700 9.5px ui-monospace, monospace";
        ctx.textAlign = "left";
        ctx.fillText(`DROP L${drop.fromLayer}→L${drop.toLayer}`, pTo.x + 13, midY + 2.5);
        ctx.restore();
      });

      // Footer legend bar
      ctx.fillStyle = "#475569";
      ctx.font = "11px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.fillText(
        "★ Projected Query Q   |   ①②③ Active HNSW Hop Path   |   ┆▼ Vertical Drop-Pillar (Same Vector Across Layers)",
        16,
        h - 12
      );
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      if (this.mode === "hnsw") {
        this._drawHnsw3D();
        return;
      }

      const { ctx, w, h } = setupHiDpi(this.canvas, 340);
      ctx.clearRect(0, 0, w, h);

      // Subtle coordinate grid
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let gx = 0.25; gx < 1; gx += 0.25) {
        ctx.beginPath();
        ctx.moveTo(gx * w, 0);
        ctx.lineTo(gx * w, h);
        ctx.stroke();
      }
      for (let gy = 0.25; gy < 1; gy += 0.25) {
        ctx.beginPath();
        ctx.moveTo(0, gy * h);
        ctx.lineTo(w, gy * h);
        ctx.stroke();
      }

      // Binary quantization hypercube overlay
      if (this.mode === "binary") {
        ctx.strokeStyle = "rgba(180, 83, 9, 0.45)";
        ctx.setLineDash([5, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(w * 0.5, 0);
        ctx.lineTo(w * 0.5, h);
        ctx.moveTo(0, h * 0.5);
        ctx.lineTo(w, h * 0.5);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = "rgba(180, 83, 9, 0.7)";
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillText("BIN [0,0]", 10, 18);
        ctx.fillText("BIN [1,0]", w * 0.5 + 10, 18);
        ctx.fillText("BIN [0,1]", 10, h * 0.5 + 18);
        ctx.fillText("BIN [1,1]", w * 0.5 + 10, h * 0.5 + 18);
      }

      const qx = this.query.x * w;
      const qy = this.query.y * h;

      // Mode-specific rays / oversampling halo
      if (this.mode === "knn" && this.stepIdx > 0) {
        const limit = this.stepIdx === 1 ? Math.floor(this.points.length / 2) : this.points.length;
        ctx.strokeStyle = "rgba(29, 78, 216, 0.16)";
        ctx.lineWidth = 1;
        for (let i = 0; i < limit; i++) {
          const p = this.points[i];
          ctx.beginPath();
          ctx.moveTo(qx, qy);
          ctx.lineTo(p.x * w, p.y * h);
          ctx.stroke();
        }
      }

      if (this.mode === "binary" && this.stepIdx >= 2) {
        ctx.strokeStyle = "rgba(180, 83, 9, 0.35)";
        ctx.lineWidth = 1.2;
        this.binaryPool.forEach((id) => {
          const p = this.points[id];
          ctx.beginPath();
          ctx.moveTo(qx, qy);
          ctx.lineTo(p.x * w, p.y * h);
          ctx.stroke();
        });
      }

      // Draw document vectors
      const activeTop =
        this.mode === "binary"
          ? this.stepIdx >= 3
            ? this.binaryTop
            : []
          : this.stepIdx >= 2
          ? this.exactTop
          : [];

      this.points.forEach((p) => {
        const px = p.x * w;
        const py = p.y * h;
        const isTop = activeTop.includes(p.id);
        const isPool = this.mode === "binary" && this.stepIdx >= 2 && this.binaryPool.includes(p.id);

        ctx.beginPath();
        ctx.arc(px, py, isTop ? 6 : isPool ? 4.5 : 3.2, 0, Math.PI * 2);
        if (isTop) {
          ctx.fillStyle = "#15803d";
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        } else if (isPool) {
          ctx.fillStyle = "#f59e0b";
          ctx.fill();
        } else {
          ctx.fillStyle = "#64748b";
          ctx.fill();
        }
      });

      // Draw Query vector Q
      ctx.beginPath();
      ctx.arc(qx, qy, 11, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(29, 78, 216, 0.16)";
      ctx.fill();

      ctx.beginPath();
      ctx.arc(qx, qy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = "#1d4ed8";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.font = "700 11px ui-monospace, monospace";
      ctx.fillText("Q (query)", qx + 12, qy + 4);
    }
  }

  /* ------------------------------------------------------------------------
     3. Knowledge Base Animated Query Splitter
     ------------------------------------------------------------------------ */
  class KbSplitterCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.stepIdx = 0;
      this.draw();
    }

    step() {
      this.stepIdx = (this.stepIdx + 1) % 4;
      this.draw();
    }

    reset() {
      this.stepIdx = 0;
      this.draw();
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 190);
      ctx.clearRect(0, 0, w, h);

      const cols = [
        { x: 24, w: 145, label: "User Prompt", sub: "Compound question", color: "#0f172a" },
        { x: w * 0.28, w: 155, label: "Retriever 1 Planner", sub: "effort: low (gpt-5-mini)", color: "#1d4ed8" },
        { x: w * 0.56, w: 175, label: "Parallel Sub-Queries", sub: "Search KS + SharePoint", color: "#6d28d9" },
        { x: w - 165, w: 142, label: "Fused Citations", sub: "Grounded synthesis", color: "#15803d" },
      ];

      // Draw edges
      for (let i = 0; i < cols.length - 1; i++) {
        const a = cols[i];
        const b = cols[i + 1];
        const active = this.stepIdx > i;
        ctx.strokeStyle = active ? b.color : "#cbd5e1";
        ctx.lineWidth = active ? 2.4 : 1.4;
        if (i === 1) {
          // Split into 2 parallel branches
          [52, 128].forEach((ty) => {
            ctx.beginPath();
            ctx.moveTo(a.x + a.w, 90);
            ctx.bezierCurveTo(a.x + a.w + 30, 90, b.x - 30, ty, b.x, ty);
            ctx.stroke();
          });
        } else if (i === 2) {
          [52, 128].forEach((sy) => {
            ctx.beginPath();
            ctx.moveTo(a.x + a.w, sy);
            ctx.bezierCurveTo(a.x + a.w + 30, sy, b.x - 30, 90, b.x, 90);
            ctx.stroke();
          });
        } else {
          ctx.beginPath();
          ctx.moveTo(a.x + a.w, 90);
          ctx.lineTo(b.x, 90);
          ctx.stroke();
        }
      }

      // Draw nodes
      cols.forEach((c, idx) => {
        const active = idx <= this.stepIdx;
        if (idx === 2) {
          const branches = [
            { y: 26, t: "Search Index KS", s: "contoso-policies-ks" },
            { y: 102, t: "Remote SharePoint KS", s: "x-ms-query-source-auth" },
          ];
          branches.forEach((br) => {
            ctx.fillStyle = active ? "#f5f3ff" : "#ffffff";
            ctx.strokeStyle = active ? "#6d28d9" : "#cbd5e1";
            ctx.lineWidth = active ? 2 : 1.2;
            roundRect(ctx, c.x, br.y, c.w, 54, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#0f172a";
            ctx.font = "700 12px -apple-system, sans-serif";
            ctx.fillText(br.t, c.x + 10, br.y + 23);
            ctx.fillStyle = "#475569";
            ctx.font = "10.5px ui-monospace, monospace";
            ctx.fillText(br.s, c.x + 10, br.y + 41);
          });
        } else {
          const y = 56;
          ctx.fillStyle = active ? "#ffffff" : "#f8fafc";
          ctx.strokeStyle = active ? c.color : "#cbd5e1";
          ctx.lineWidth = active ? 2 : 1.2;
          roundRect(ctx, c.x, y, c.w, 68, 5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = active ? c.color : "#64748b";
          ctx.font = "700 12.5px -apple-system, sans-serif";
          ctx.fillText(c.label, c.x + 10, y + 28);
          ctx.fillStyle = "#475569";
          ctx.font = "10.5px ui-monospace, monospace";
          ctx.fillText(c.sub, c.x + 10, y + 48);
        }
      });

      ctx.fillStyle = "#64748b";
      ctx.font = "11px ui-monospace, monospace";
      const captions = [
        "Step 0: Prompt enters Knowledge Base endpoint",
        "Step 1: Retriever 1 decomposes intent into sub-queries",
        "Step 2: Parallel fan-out to Search Index + Remote SharePoint (M365 ACL token forwarded)",
        "Step 3: Fused extractive passages + inline references returned",
      ];
      ctx.fillText(captions[this.stepIdx], 24, h - 12);
    }
  }

  /* ------------------------------------------------------------------------
     4. Real Interactive Force-Directed Entity Graph (117 nodes, 109 edges)
     ------------------------------------------------------------------------ */
  const CLASS_COLORS = {
    Department: "#1d4ed8",
    Policy: "#6d28d9",
    ProgramOrRule: "#15803d",
    Role: "#b45309",
    Location: "#dc2626",
  };

  class EntityGraphCanvas {
    constructor(canvas, tooltipEl, onSelectNode) {
      this.canvas = canvas;
      this.tooltipEl = tooltipEl;
      this.onSelectNode = onSelectNode;
      this.nodes = [];
      this.edges = [];
      this.hiddenTypes = new Set();
      this.highlightedIds = new Set();
      this.selectedId = null;
      this.hoverId = null;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;
      this.dragging = false;
      this.lastPointer = { x: 0, y: 0 };
      this._bindEvents();
    }

    setData(rawNodes, rawEdges) {
      const typeAnchors = {
        Department: { x: -240, y: -130 },
        Policy: { x: -70, y: -10 },
        ProgramOrRule: { x: 110, y: 10 },
        Role: { x: 260, y: -120 },
        Location: { x: 250, y: 140 },
      };

      const degreeMap = new Map();
      rawEdges.forEach((e) => {
        degreeMap.set(e.source, (degreeMap.get(e.source) || 0) + 1);
        degreeMap.set(e.target, (degreeMap.get(e.target) || 0) + 1);
      });

      this.nodes = rawNodes.map((n, idx) => {
        const anchor = typeAnchors[n.type] || { x: 0, y: 0 };
        const angle = (idx * 2.39996) % (Math.PI * 2);
        const rad = 28 + (idx % 9) * 15;
        return {
          ...n,
          degree: degreeMap.get(n.id) || 1,
          x: anchor.x + Math.cos(angle) * rad,
          y: anchor.y + Math.sin(angle) * rad,
          vx: 0,
          vy: 0,
          ax: anchor.x,
          ay: anchor.y,
        };
      });

      const nodeById = new Map(this.nodes.map((n) => [n.id, n]));
      this.edges = rawEdges
        .filter((e) => nodeById.has(e.source) && nodeById.has(e.target))
        .map((e) => ({ ...e, s: nodeById.get(e.source), t: nodeById.get(e.target) }));

      this._runForceLayout(120);
      this.fitView();
    }

    _runForceLayout(iterations) {
      const nodes = this.nodes;
      const edges = this.edges;
      const n = nodes.length;
      for (let iter = 0; iter < iterations; iter++) {
        // Gentle repulsion
        for (let i = 0; i < n; i++) {
          const a = nodes[i];
          for (let j = i + 1; j < n; j++) {
            const b = nodes[j];
            let dx = a.x - b.x;
            let dy = a.y - b.y;
            let d2 = dx * dx + dy * dy + 24;
            if (d2 > 36000) continue;
            const f = 860 / d2;
            const d = Math.sqrt(d2);
            const fx = (dx / d) * f;
            const fy = (dy / d) * f;
            a.vx += fx;
            a.vy += fy;
            b.vx -= fx;
            b.vy -= fy;
          }
        }
        // Spring edges
        for (let i = 0; i < edges.length; i++) {
          const e = edges[i];
          const dx = e.t.x - e.s.x;
          const dy = e.t.y - e.s.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          const desired = 104;
          const f = (d - desired) * 0.025;
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          e.s.vx += fx;
          e.s.vy += fy;
          e.t.vx -= fx;
          e.t.vy -= fy;
        }
        // Class cluster gravity + damping
        for (let i = 0; i < n; i++) {
          const nd = nodes[i];
          nd.vx += (nd.ax - nd.x) * 0.012;
          nd.vy += (nd.ay - nd.y) * 0.012;
          nd.vx *= 0.82;
          nd.vy *= 0.82;
          nd.x += nd.vx;
          nd.y += nd.vy;
        }
      }
    }

    fitView() {
      if (!this.canvas || !this.nodes.length) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width || 720;
      const h = 440;
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      this.nodes.forEach((n) => {
        if (n.x < minX) minX = n.x;
        if (n.x > maxX) maxX = n.x;
        if (n.y < minY) minY = n.y;
        if (n.y > maxY) maxY = n.y;
      });
      const spanX = Math.max(120, maxX - minX + 100);
      const spanY = Math.max(120, maxY - minY + 100);
      this.scale = Math.min(w / spanX, h / spanY, 1.35);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      this.offsetX = w / 2 - cx * this.scale;
      this.offsetY = h / 2 - cy * this.scale;
      this.draw();
    }

    zoom(factor) {
      const rect = this.canvas.getBoundingClientRect();
      const cx = (rect.width || 720) / 2;
      const cy = 220;
      const newScale = Math.min(3.5, Math.max(0.35, this.scale * factor));
      const ratio = newScale / this.scale;
      this.offsetX = cx - (cx - this.offsetX) * ratio;
      this.offsetY = cy - (cy - this.offsetY) * ratio;
      this.scale = newScale;
      this.draw();
    }

    toggleType(type) {
      if (this.hiddenTypes.has(type)) this.hiddenTypes.delete(type);
      else this.hiddenTypes.add(type);
      this.draw();
    }

    highlightByStrings(values) {
      this.highlightedIds.clear();
      const lowerSet = new Set(values.map((v) => String(v || "").toLowerCase()).filter(Boolean));
      this.nodes.forEach((n) => {
        if (lowerSet.has(n.id.toLowerCase()) || lowerSet.has(n.label.toLowerCase())) {
          this.highlightedIds.add(n.id);
        }
      });
      this.draw();
      return this.highlightedIds.size;
    }

    clearHighlight() {
      this.highlightedIds.clear();
      this.selectedId = null;
      this.draw();
    }

    _screenToWorld(sx, sy) {
      return {
        x: (sx - this.offsetX) / this.scale,
        y: (sy - this.offsetY) / this.scale,
      };
    }

    _hitTest(sx, sy) {
      const wpt = this._screenToWorld(sx, sy);
      let best = null;
      let bestD = 14 / this.scale;
      for (const n of this.nodes) {
        if (this.hiddenTypes.has(n.type)) continue;
        const d = Math.hypot(n.x - wpt.x, n.y - wpt.y);
        if (d < bestD) {
          bestD = d;
          best = n;
        }
      }
      return best;
    }

    _bindEvents() {
      this.canvas.addEventListener("mousedown", (ev) => {
        this.dragging = true;
        this.dragMoved = false;
        this.lastPointer = { x: ev.clientX, y: ev.clientY };
      });

      window.addEventListener("mouseup", () => {
        this.dragging = false;
      });

      this.canvas.addEventListener("mousemove", (ev) => {
        const rect = this.canvas.getBoundingClientRect();
        const sx = ev.clientX - rect.left;
        const sy = ev.clientY - rect.top;

        if (this.dragging) {
          const dx = ev.clientX - this.lastPointer.x;
          const dy = ev.clientY - this.lastPointer.y;
          if (Math.abs(dx) + Math.abs(dy) > 2) this.dragMoved = true;
          this.offsetX += dx;
          this.offsetY += dy;
          this.lastPointer = { x: ev.clientX, y: ev.clientY };
          this.draw();
          return;
        }

        const hit = this._hitTest(sx, sy);
        const newHover = hit ? hit.id : null;
        if (newHover !== this.hoverId) {
          this.hoverId = newHover;
          this.canvas.style.cursor = hit ? "pointer" : "grab";
          this.draw();
        }
        if (hit && this.tooltipEl) {
          this.tooltipEl.hidden = false;
          this.tooltipEl.style.left = `${Math.min(rect.width - 210, sx + 14)}px`;
          this.tooltipEl.style.top = `${Math.max(8, sy - 14)}px`;
          this.tooltipEl.textContent = `${hit.label} (${hit.type} · ${hit.degree} edges)`;
        } else if (this.tooltipEl) {
          this.tooltipEl.hidden = true;
        }
      });

      this.canvas.addEventListener("mouseleave", () => {
        this.hoverId = null;
        if (this.tooltipEl) this.tooltipEl.hidden = true;
        this.draw();
      });

      this.canvas.addEventListener("click", (ev) => {
        if (this.dragMoved) return;
        const rect = this.canvas.getBoundingClientRect();
        const hit = this._hitTest(ev.clientX - rect.left, ev.clientY - rect.top);
        if (hit) {
          this.selectedId = hit.id;
          this.draw();
          if (this.onSelectNode) {
            const connected = this.edges.filter((e) => e.source === hit.id || e.target === hit.id);
            this.onSelectNode(hit, connected);
          }
        }
      });

      this.canvas.addEventListener(
        "wheel",
        (ev) => {
          ev.preventDefault();
          this.zoom(ev.deltaY < 0 ? 1.12 : 0.89);
        },
        { passive: false }
      );
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 440);
      ctx.clearRect(0, 0, w, h);

      if (!this.nodes.length) {
        ctx.fillStyle = "#64748b";
        ctx.font = "13px -apple-system, sans-serif";
        ctx.fillText("Loading live Entity Graph from /api/graph/overview…", 20, 36);
        return;
      }

      const focusId = this.hoverId || this.selectedId;
      const hasHighlight = this.highlightedIds.size > 0;
      const neighborIds = new Set();
      if (focusId) {
        neighborIds.add(focusId);
        this.edges.forEach((e) => {
          if (e.source === focusId) neighborIds.add(e.target);
          if (e.target === focusId) neighborIds.add(e.source);
        });
      }

      ctx.save();
      ctx.translate(this.offsetX, this.offsetY);
      ctx.scale(this.scale, this.scale);

      // Edges
      this.edges.forEach((e) => {
        if (this.hiddenTypes.has(e.s.type) || this.hiddenTypes.has(e.t.type)) return;
        const isHlEdge =
          (hasHighlight && this.highlightedIds.has(e.source) && this.highlightedIds.has(e.target)) ||
          (focusId && (e.source === focusId || e.target === focusId));

        ctx.strokeStyle = isHlEdge
          ? "#1d4ed8"
          : hasHighlight || focusId
          ? "rgba(148, 163, 184, 0.18)"
          : "rgba(148, 163, 184, 0.45)";
        ctx.lineWidth = isHlEdge ? 2.1 / this.scale : 1 / this.scale;
        ctx.beginPath();
        ctx.moveTo(e.s.x, e.s.y);
        ctx.lineTo(e.t.x, e.t.y);
        ctx.stroke();
      });

      // Nodes
      const labelQueue = [];
      this.nodes.forEach((n) => {
        if (this.hiddenTypes.has(n.type)) return;
        const isHl = this.highlightedIds.has(n.id);
        const isFocus = n.id === focusId;
        const isNbr = neighborIds.has(n.id);
        const dimmed = (hasHighlight && !isHl && !isFocus) || (focusId && !isNbr);

        const r = Math.min(11, 4.2 + Math.sqrt(n.degree) * 1.6);
        const color = CLASS_COLORS[n.type] || "#475569";

        if (isHl || isFocus) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, r + 5 / this.scale, 0, Math.PI * 2);
          ctx.fillStyle = "rgba(29, 78, 216, 0.22)";
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fillStyle = dimmed ? "rgba(148, 163, 184, 0.35)" : color;
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2 / this.scale;
        ctx.stroke();

        if (isFocus || isHl || isNbr || (!hasHighlight && (n.degree >= 5 || this.scale > 1.35))) {
          labelQueue.push({
            n,
            r,
            dimmed,
            priority: isFocus ? 3 : isHl ? 2 : isNbr ? 1 : 0,
          });
        }
      });

      // Collision-free crisp labels on top
      labelQueue.sort((a, b) => b.priority - a.priority || b.n.degree - a.n.degree);
      const placedBoxes = [];
      const fontSize = Math.max(9.5, 10.5 / this.scale);
      for (const item of labelQueue) {
        const { n, r, dimmed, priority } = item;
        const text = n.label.length > 24 ? `${n.label.slice(0, 22)}…` : n.label;
        ctx.font = `${priority >= 2 ? "700" : "500"} ${fontSize}px -apple-system, sans-serif`;
        const tw = ctx.measureText(text).width;
        const padX = 3 / this.scale;
        const padY = 2 / this.scale;
        const lx = n.x + r + 4 / this.scale;
        const ly = n.y - fontSize * 0.55;
        const box = { x1: lx - padX, y1: ly - padY, x2: lx + tw + padX, y2: ly + fontSize + padY };

        const overlaps =
          priority < 3 &&
          placedBoxes.some(
            (b) => !(box.x2 < b.x1 || box.x1 > b.x2 || box.y2 < b.y1 || box.y1 > b.y2)
          );
        if (overlaps) continue;
        placedBoxes.push(box);

        ctx.fillStyle = dimmed ? "rgba(247, 248, 250, 0.72)" : "rgba(255, 255, 255, 0.9)";
        ctx.fillRect(box.x1, box.y1, box.x2 - box.x1, box.y2 - box.y1);
        ctx.fillStyle = dimmed ? "rgba(100, 116, 139, 0.55)" : "#0f172a";
        ctx.fillText(text, lx, n.y + fontSize * 0.32);
      }

      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------------
     5. Topic Graph Diversity-Gate Simulator
     ------------------------------------------------------------------------ */
  class TopicDiversitySim {
    constructor(canvas, uniqueEl) {
      this.canvas = canvas;
      this.uniqueEl = uniqueEl;
      this.k = 6;
      this.diversityFactor = 0.6;
      this.clusters = [
        { name: "Leave & PTO", color: "#1d4ed8", count: 8 },
        { name: "Remote Work", color: "#6d28d9", count: 5 },
        { name: "Security", color: "#15803d", count: 5 },
        { name: "Travel", color: "#b45309", count: 4 },
        { name: "Compensation", color: "#dc2626", count: 4 },
        { name: "Onboarding", color: "#0891b2", count: 4 },
      ];
      this.draw();
    }

    update(k, df) {
      this.k = k;
      this.diversityFactor = df;
      this.draw();
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 210);
      ctx.clearRect(0, 0, w, h);

      const cols = this.clusters.length;
      const colW = (w - 32) / cols;

      // Decide how many picks come from each cluster based on diversityFactor
      const maxUnique = Math.min(cols, Math.max(1, Math.round(1 + this.diversityFactor * (cols - 1))));
      const picks = new Array(cols).fill(0);
      let rem = this.k;
      if (this.diversityFactor < 0.2) {
        picks[0] = Math.min(this.clusters[0].count, rem);
        rem -= picks[0];
        if (rem > 0) picks[1] = rem;
      } else {
        for (let i = 0; i < maxUnique && rem > 0; i++) {
          picks[i] += 1;
          rem -= 1;
        }
        let idx = 0;
        while (rem > 0) {
          if (picks[idx] < this.clusters[idx].count) {
            picks[idx] += 1;
            rem -= 1;
          }
          idx = (idx + 1) % maxUnique;
        }
      }

      const uniqueCount = picks.filter((p) => p > 0).length;
      if (this.uniqueEl) this.uniqueEl.textContent = `${uniqueCount} / ${cols} topics`;

      this.clusters.forEach((cl, i) => {
        const x = 16 + i * colW + 6;
        const bw = colW - 12;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = picks[i] > 0 ? cl.color : "#dce2ec";
        ctx.lineWidth = picks[i] > 0 ? 1.8 : 1;
        roundRect(ctx, x, 18, bw, 152, 5);
        ctx.fill();
        ctx.stroke();

        // Header
        ctx.fillStyle = cl.color;
        ctx.fillRect(x + 1, 19, bw - 2, 4);
        ctx.fillStyle = "#0f172a";
        ctx.font = "700 11.5px -apple-system, sans-serif";
        ctx.fillText(cl.name, x + 8, 39);

        // Candidate dots
        for (let d = 0; d < cl.count; d++) {
          const dx = x + 16 + (d % 4) * 20;
          const dy = 64 + Math.floor(d / 4) * 26;
          const picked = d < picks[i];
          ctx.beginPath();
          ctx.arc(dx, dy, picked ? 6.5 : 4.5, 0, Math.PI * 2);
          ctx.fillStyle = picked ? cl.color : "#cbd5e1";
          ctx.fill();
          if (picked) {
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }

        ctx.fillStyle = picks[i] > 0 ? cl.color : "#94a3b8";
        ctx.font = "700 11px ui-monospace, monospace";
        ctx.fillText(`Selected: ${picks[i]}`, x + 8, 158);
      });

      ctx.fillStyle = "#475569";
      ctx.font = "11px ui-monospace, monospace";
      ctx.fillText(
        `diversityFactor=${this.diversityFactor.toFixed(2)}  |  k=${this.k}  |  Gate enforces topic breadth across candidate pool`,
        16,
        h - 14
      );
    }
  }

  /* ------------------------------------------------------------------------
     6. Animated Dual-Lane ACL Pass / Block Pipeline
     ------------------------------------------------------------------------ */
  class AclPipelineViz {
    constructor(canvas) {
      this.canvas = canvas;
      this.state = {
        userA: { signedIn: false, status: "idle" },
        userB: { signedIn: false, status: "idle" },
      };
      this.pulse = 0;
      this.draw();
    }

    setState(userA, userB) {
      this.state.userA = { ...this.state.userA, ...userA };
      this.state.userB = { ...this.state.userB, ...userB };
      this.draw();
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 175);
      ctx.clearRect(0, 0, w, h);

      const lanes = [
        { label: "User A", y: 46, st: this.state.userA },
        { label: "User B", y: 122, st: this.state.userB },
      ];

      const x0 = 24;
      const x1 = w * 0.28;
      const x2 = w * 0.56;
      const x3 = w - 165;

      lanes.forEach((lane) => {
        const isSigned = lane.st.signedIn;
        const result = lane.st.status; // idle | racing | pass | trimmed
        const lineCol =
          result === "pass" ? "#15803d" : result === "trimmed" ? "#dc2626" : isSigned ? "#1d4ed8" : "#cbd5e1";

        ctx.strokeStyle = lineCol;
        ctx.lineWidth = isSigned ? 2.2 : 1.4;
        ctx.beginPath();
        ctx.moveTo(x0 + 120, lane.y);
        ctx.lineTo(x3, lane.y);
        ctx.stroke();

        // Node 1: Entra JWT
        this._box(ctx, x0, lane.y - 20, 128, 40, lane.label, isSigned ? "Entra JWT Ready" : "Signed Out", isSigned ? "#1d4ed8" : "#94a3b8");
        // Node 2: Foundry Agent
        this._box(ctx, x1, lane.y - 20, 148, 40, "Prompt Agent", "search_auth_token", isSigned ? "#6d28d9" : "#94a3b8");
        // Node 3: ACL Gate
        const gateCol = result === "pass" ? "#15803d" : result === "trimmed" ? "#dc2626" : "#b45309";
        const gateSub = result === "pass" ? "ACL PASS" : result === "trimmed" ? "ACL TRIMMED" : "Search/M365 Gate";
        this._box(ctx, x2, lane.y - 20, 146, 40, "ACL Filter", gateSub, isSigned ? gateCol : "#94a3b8");
        // Node 4: Output
        const outSub = result === "pass" ? "Grounded Answer" : result === "trimmed" ? "Restricted Omitted" : "Awaiting Race";
        this._box(ctx, x3, lane.y - 20, 140, 40, "Response", outSub, result === "pass" ? "#15803d" : result === "trimmed" ? "#dc2626" : "#94a3b8");
      });
    }

    _box(ctx, x, y, w, h, title, sub, color) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      roundRect(ctx, x, y, w, h, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#0f172a";
      ctx.font = "700 11.5px -apple-system, sans-serif";
      ctx.fillText(title, x + 9, y + 16);
      ctx.fillStyle = color;
      ctx.font = "600 10px ui-monospace, monospace";
      ctx.fillText(sub, x + 9, y + 31);
    }
  }

  /* ------------------------------------------------------------------------
     7. Scaling & Serverless CU/h Demand Curve
     ------------------------------------------------------------------------ */
  class ScalingCurveCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.activeHrs = 6;
      this.peakCu = 4;
      this.draw();
    }

    update(activeHrs, peakCu) {
      this.activeHrs = activeHrs;
      this.peakCu = peakCu;
      this.draw();
    }

    draw() {
      if (!this.canvas || this.canvas.offsetParent === null) return;
      const { ctx, w, h } = setupHiDpi(this.canvas, 200);
      ctx.clearRect(0, 0, w, h);

      const padL = 42;
      const padR = 16;
      const padT = 18;
      const padB = 28;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxY = Math.max(8, this.peakCu + 2);

      // Axes
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padL, padT);
      ctx.lineTo(padL, padT + plotH);
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.stroke();

      // Dedicated flat line (provisioned 24h)
      const dedY = padT + plotH * (1 - this.peakCu / maxY);
      ctx.strokeStyle = "#1d4ed8";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(padL, dedY);
      ctx.lineTo(padL + plotW, dedY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Serverless elastic curve (scales to 0 CU/h after ~10m idle)
      const startH = 9;
      const endH = Math.min(23, startH + this.activeHrs);
      ctx.beginPath();
      for (let hr = 0; hr <= 24; hr += 0.25) {
        const x = padL + (hr / 24) * plotW;
        let cu = 0;
        if (hr >= startH && hr <= endH) {
          const mid = (startH + endH) / 2;
          const dist = Math.abs(hr - mid) / Math.max(0.5, (endH - startH) / 2);
          cu = this.peakCu * (0.45 + 0.55 * Math.cos(dist * Math.PI * 0.5));
        }
        const y = padT + plotH * (1 - cu / maxY);
        if (hr === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = "#15803d";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Fill under serverless curve
      ctx.lineTo(padL + plotW, padT + plotH);
      ctx.lineTo(padL, padT + plotH);
      ctx.closePath();
      ctx.fillStyle = "rgba(21, 128, 61, 0.14)";
      ctx.fill();

      // Labels
      ctx.fillStyle = "#64748b";
      ctx.font = "10.5px ui-monospace, monospace";
      ctx.fillText("00:00", padL, h - 10);
      ctx.fillText("12:00", padL + plotW * 0.48, h - 10);
      ctx.fillText("24:00", padL + plotW - 34, h - 10);
      ctx.fillText(`${this.peakCu} CU`, 4, dedY + 4);
      ctx.fillText("0 CU", 8, padT + plotH + 3);

      // Legend
      ctx.fillStyle = "#1d4ed8";
      ctx.fillText("── Dedicated (24h flat)", padL + 8, padT + 10);
      ctx.fillStyle = "#15803d";
      ctx.fillText("▬ Serverless (0 CU/h idle ~10m; storage still billed)", padL + 175, padT + 10);
    }
  }

  window.LabCanvases = {
    CLASS_COLORS,
    SkillsConveyor,
    VectorSpaceSim,
    KbSplitterCanvas,
    EntityGraphCanvas,
    TopicDiversitySim,
    AclPipelineViz,
    ScalingCurveCanvas,
  };
})();
