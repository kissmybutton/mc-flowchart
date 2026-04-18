import { BrowserClip } from "@donkeyclip/motorcortex";
import { instance as vizInstance } from "@viz-js/viz";

let _viz = null;

/**
 * Load the Graphviz WASM engine. Must be called before creating any FlowchartClip.
 */
export function initViz() {
  if (_viz) return Promise.resolve(_viz);
  return vizInstance().then((viz) => {
    _viz = viz;
    return viz;
  });
}

/**
 * FlowchartClip displays Graphviz DOT graphs with animatable node entities.
 * Uses in-place SVG diffing: existing node <g> elements persist across steps
 * so MC Effects retain their state. New nodes are appended, removed nodes fade out.
 *
 * Attrs:
 *   dot      {string}    Initial DOT graph string
 *   nodeIds  {string[]}  Node IDs to register as entities
 */
export default class FlowchartClip extends BrowserClip {
  get html() {
    return `<div style="width:100%;height:100%;overflow:hidden;"></div>`;
  }

  onAfterRender() {
    const container = this.context.rootElement;
    const { offsetWidth, offsetHeight } = container;

    container.style.width = `${offsetWidth}px`;
    container.style.height = `${offsetHeight}px`;

    this._entityMap = {};
    this._layers = [];
    this._wrapper = container.querySelector("div");

    // ── MC context patches ────────────────────────────────────────────────

    const _origSetMCID = this.ownContext.setMCID;
    this.ownContext.setMCID = (el, mcid) => {
      if (el && typeof el.nodeType === "number") {
        _origSetMCID(el, mcid);
      }
    };

    const _origGetElements = this.ownContext.getElements;
    this.ownContext.getElements = (selector) => {
      const result = _origGetElements(selector);
      return Array.isArray(result) ? result.filter((el) => el != null) : result;
    };

    this.ownContext.showElement = (el) => this.showElement(el);
    this.ownContext.hideElement = (el) => this.hideElement(el);

    // ── Route initial DOT through addCustomEntity ───────────────────────

    if (this.attrs.dot && _viz) {
      this.addCustomEntity(
        {
          dot: this.attrs.dot,
          nodeIds: this.attrs.nodeIds || [],
          hiddenNodeIds: this.attrs.hiddenNodeIds || [],
        },
        "_initial",
        [],
        0,
      );
    }

    this.contextLoaded();
  }

  // ── SVG rendering ───────────────────────────────────────────────────────

  /**
   * Render DOT to a detached SVG element.
   */
  _createSvgElement(dot) {
    const svgEl = _viz.renderSVGElement(dot);
    svgEl.removeAttribute("width");
    svgEl.removeAttribute("height");
    svgEl.style.width = "100%";
    svgEl.style.height = "100%";
    svgEl.setAttribute("preserveAspectRatio", "xMidYMid meet");
    return svgEl;
  }

  /**
   * Get a Map of nodeId → <g> element from a graph container.
   */
  _getNodeMap(graphEl) {
    const map = new Map();
    for (const g of graphEl.querySelectorAll("g.node")) {
      const title = g.querySelector("title");
      if (title) map.set(title.textContent.trim(), g);
    }
    return map;
  }

  /**
   * Get a Map of edgeId → <g> element from a graph container.
   */
  _getEdgeMap(graphEl) {
    const map = new Map();
    for (const g of graphEl.querySelectorAll("g.edge")) {
      const title = g.querySelector("title");
      if (title) map.set(title.textContent.trim(), g);
    }
    return map;
  }

  /**
   * Apply a new DOT graph via in-place diffing.
   * - Existing nodes: update geometry, preserve the <g> wrapper (Effects stay)
   * - New nodes: append with fade-in
   * - Removed nodes: remove
   * - Edges: replace entirely
   * - ViewBox + graph transform: update
   */
  _applyDotDiff(newSvgEl) {
    const currentGraph = this._svgEl.querySelector("g.graph");
    const newGraph = newSvgEl.querySelector("g.graph");
    if (!currentGraph || !newGraph) return;

    // Update viewBox
    const newViewBox = newSvgEl.getAttribute("viewBox");
    if (newViewBox) this._svgEl.setAttribute("viewBox", newViewBox);

    // Update graph root transform
    const newTransform = newGraph.getAttribute("transform");
    if (newTransform) currentGraph.setAttribute("transform", newTransform);

    // Update background polygon (first polygon child of g.graph)
    const oldBg = currentGraph.querySelector(":scope > polygon");
    const newBg = newGraph.querySelector(":scope > polygon");
    if (oldBg && newBg) {
      oldBg.setAttribute("points", newBg.getAttribute("points") || "");
      if (newBg.getAttribute("fill"))
        oldBg.setAttribute("fill", newBg.getAttribute("fill"));
      if (newBg.getAttribute("stroke"))
        oldBg.setAttribute("stroke", newBg.getAttribute("stroke"));
    }

    // ── Diff nodes ──────────────────────────────────────────────────────

    const oldNodes = this._getNodeMap(currentGraph);
    const newNodes = this._getNodeMap(newGraph);

    // Update existing nodes — replace inner content but keep the <g> wrapper
    for (const [id, newG] of newNodes) {
      const oldG = oldNodes.get(id);
      if (oldG) {
        // Preserve the <g> element, update its children (shape + text geometry)
        // But skip fill attribute on shapes — Effects may have changed it
        this._updateNodeGeometry(oldG, newG);
        oldNodes.delete(id);
      } else {
        // New node — clone and append
        const cloned = newG.cloneNode(true);
        currentGraph.appendChild(cloned);
      }
    }

    // Remove nodes that no longer exist
    for (const [, oldG] of oldNodes) {
      oldG.remove();
    }

    // ── Replace edges ───────────────────────────────────────────────────

    const oldEdges = currentGraph.querySelectorAll("g.edge");
    for (const e of oldEdges) e.remove();

    for (const e of newGraph.querySelectorAll("g.edge")) {
      currentGraph.appendChild(e.cloneNode(true));
    }

    // Also copy the graph title if present
    const oldTitle = currentGraph.querySelector(":scope > title");
    const newTitle = newGraph.querySelector(":scope > title");
    if (oldTitle && newTitle) {
      oldTitle.textContent = newTitle.textContent;
    }
  }

  /**
   * Update a node's geometry (shape coordinates, text position) in place.
   * Preserves fill on shapes that might have been modified by Effects.
   */
  _updateNodeGeometry(oldG, newG) {
    // Update the <g> id attribute (Graphviz assigns node1, node2, etc.)
    const newId = newG.getAttribute("id");
    if (newId) oldG.setAttribute("id", newId);

    // Get old and new shapes
    const oldShape = oldG.querySelector("ellipse, polygon, rect, circle, path");
    const newShape = newG.querySelector("ellipse, polygon, rect, circle, path");

    if (oldShape && newShape) {
      if (oldShape.tagName === newShape.tagName) {
        // Same shape type — update geometry attributes, preserve fill
        const preserveAttrs = new Set(["fill", "style"]);
        for (const attr of newShape.attributes) {
          if (!preserveAttrs.has(attr.name)) {
            oldShape.setAttribute(attr.name, attr.value);
          }
        }
      } else {
        // Shape type changed — replace, but copy old fill
        const oldFill = oldShape.getAttribute("fill");
        oldShape.replaceWith(newShape.cloneNode(true));
        if (oldFill) {
          const replaced = oldG.querySelector(
            "ellipse, polygon, rect, circle, path",
          );
          if (replaced) replaced.setAttribute("fill", oldFill);
        }
      }
    }

    // Update text elements (position may change)
    const oldTexts = oldG.querySelectorAll("text");
    const newTexts = newG.querySelectorAll("text");
    for (let i = 0; i < newTexts.length; i++) {
      if (oldTexts[i]) {
        // Update position attributes
        for (const attr of newTexts[i].attributes) {
          oldTexts[i].setAttribute(attr.name, attr.value);
        }
      } else {
        // New text element
        oldG.appendChild(newTexts[i].cloneNode(true));
      }
    }
  }

  // ── Entity registration ─────────────────────────────────────────────────

  _registerNodes(nodeIds, hiddenNodeIds = []) {
    const hiddenSet = new Set(hiddenNodeIds);

    for (const nodeId of nodeIds) {
      const nodeEl = this._findNodeElement(
        this._svgEl || this._wrapper,
        nodeId,
      );
      if (!nodeEl) continue;

      const isHidden = hiddenSet.has(nodeId);

      if (this._entityMap[nodeId]) {
        this._entityMap[nodeId].svgElement = nodeEl;
      } else {
        const entity = {
          id: nodeId,
          svgElement: nodeEl,
          _originalFill: this._getNodeFill(nodeEl),
          _originalOpacity: isHidden ? "0" : "1",
          _glow: 0,
          _isFlowchartEntity: true,
        };
        this._entityMap[nodeId] = entity;
        this.setCustomEntity(nodeId, entity, ["nodes"]);
      }

      // Apply initial hidden state
      if (isHidden) {
        nodeEl.style.opacity = "0";
      }
    }
  }

  _findNodeElement(container, nodeId) {
    const titles = container.querySelectorAll("g.node > title");
    for (const title of titles) {
      if (title.textContent.trim() === nodeId) {
        return title.parentElement;
      }
    }
    return null;
  }

  _getNodeFill(nodeEl) {
    const shape = nodeEl.querySelector("ellipse, polygon, rect, circle, path");
    return shape?.getAttribute("fill") || "#eaf2f8";
  }

  // ── MC addCustomEntity API ──────────────────────────────────────────────

  renderCustomEntity(definition) {
    if (!definition || typeof definition !== "object") return null;
    if (definition._isFlowchartLayer) return definition;
    if (definition._isFlowchartEntity) return definition;

    if (definition.dot && _viz) {
      const svgEl = this._createSvgElement(definition.dot);

      // First render: inject into DOM directly
      if (!this._svgEl) {
        this._wrapper.appendChild(svgEl);
        this._svgEl = svgEl;
      }

      // Register node entities so addIncident can resolve selectors
      this._registerNodes(
        definition.nodeIds || [],
        definition.hiddenNodeIds || [],
      );

      const layer = {
        _isFlowchartLayer: true,
        svgEl,
        dot: definition.dot,
        nodeIds: definition.nodeIds || [],
      };
      this._layers.push(layer);
      return layer;
    }

    return null;
  }

  showElement(element) {
    if (!element) return;

    if (element._isFlowchartLayer) {
      if (element.svgEl === this._svgEl) {
        // Initial layer — already in DOM
        this._svgEl.style.display = "";
        this._activeLayer = element;
        return;
      }
      // Apply diff: update existing SVG in place
      this._applyDotDiff(element.svgEl);
      this._registerNodes(element.nodeIds);
      this._activeLayer = element;
      return;
    }

    if (element._isFlowchartEntity) {
      const el = element.svgElement;
      if (el && el.style) {
        el.style.display = "";
        el.style.opacity = element._originalOpacity ?? "1";
      }
    }
  }

  hideElement(element) {
    if (!element) return;

    if (element._isFlowchartLayer) {
      // Only diff backward if this layer is currently active.
      // During init, MC hides all layers — skip those (they were never shown).
      if (this._activeLayer !== element) return;
      const idx = this._layers.indexOf(element);
      if (idx > 0) {
        const prevLayer = this._layers[idx - 1];
        const prevSvg = this._createSvgElement(prevLayer.dot);
        this._applyDotDiff(prevSvg);
        this._registerNodes(prevLayer.nodeIds);
        this._activeLayer = prevLayer;
      }
      return;
    }

    if (element._isFlowchartEntity) {
      const el = element.svgElement;
      if (el && el.style) {
        el.style.display = "none";
        el.style.opacity = "0";
      }
    }
  }
}
