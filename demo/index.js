import { loadPlugin } from "@donkeyclip/motorcortex";
import Player from "@donkeyclip/motorcortex-player";
import FlowchartPluginDef from "../dist/bundle.esm.js";

const McFlowchart = loadPlugin(FlowchartPluginDef);

async function main() {
  await FlowchartPluginDef.init();

  // Full graph rendered from the start — hidden nodes reserve layout space
  const initialDot = `digraph {
    rankdir=TB
    node [style=filled fillcolor="#eaf2f8" color="#2c3e50" fontcolor="#2c3e50" fontsize=14]
    edge [color="#7f8c8d"]
    A [label="Start" shape=ellipse]
    B [label="Decision" shape=diamond]
    C [label="Do something" shape=box]
    D [label="Do nothing" shape=box]
    A -> B
    B -> C [label="Yes"]
    B -> D [label="No"]
  }`;

  const flowchart = new McFlowchart.Clip(
    {
      dot: initialDot,
      nodeIds: ["A", "B", "C", "D"],
      hiddenNodeIds: ["B", "C", "D"],
    },
    {
      host: document.getElementById("clip"),
      containerParams: { width: "800px", height: "600px" },
    },
  );

  // ── Gradually reveal nodes ──────────────────────────────────────────────

  // A is visible from the start. Glow it.
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 1 } },
      { selector: "!#A", duration: 300 },
    ),
    200,
  );
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 0 } },
      { selector: "!#A", duration: 300 },
    ),
    600,
  );

  // Fade in B at 1.5s
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { opacity: 1 } },
      { selector: "!#B", duration: 500 },
    ),
    1500,
  );
  // Glow B
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 1 } },
      { selector: "!#B", duration: 300 },
    ),
    2100,
  );
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 0 } },
      { selector: "!#B", duration: 300 },
    ),
    2500,
  );

  // Fade in C at 3s
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { opacity: 1 } },
      { selector: "!#C", duration: 500 },
    ),
    3000,
  );
  // Fill C green
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { fill: "#27ae60" } },
      { selector: "!#C", duration: 400 },
    ),
    3600,
  );

  // Fade in D at 4.5s
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { opacity: 1 } },
      { selector: "!#D", duration: 500 },
    ),
    4500,
  );
  // Fill D red
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { fill: "#e74c3c" } },
      { selector: "!#D", duration: 400 },
    ),
    5100,
  );

  // ── At 6.5s: add E via addCustomEntity (graph expands) ─────────────────

  const expandedDot = `digraph {
    rankdir=TB
    node [style=filled fillcolor="#eaf2f8" color="#2c3e50" fontcolor="#2c3e50" fontsize=14]
    edge [color="#7f8c8d"]
    A [label="Start" shape=ellipse]
    B [label="Decision" shape=diamond]
    C [label="Do something" shape=box]
    D [label="Do nothing" shape=box]
    E [label="Done!" shape=ellipse]
    A -> B
    B -> C [label="Yes"]
    B -> D [label="No"]
    C -> E
    D -> E
  }`;

  flowchart.addCustomEntity(
    { dot: expandedDot, nodeIds: ["A", "B", "C", "D", "E"] },
    "step2",
    [],
    6500,
  );

  // Glow E after it appears
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 1 } },
      { selector: "!#E", duration: 300 },
    ),
    7200,
  );
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { glow: 0 } },
      { selector: "!#E", duration: 500 },
    ),
    7600,
  );

  // ── Player ──────────────────────────────────────────────────────────────

  const player = new Player({ clip: flowchart, timeFormat: "ms" });
  window.__clip = flowchart;
  window.__player = player;
}

main().catch(console.error);
