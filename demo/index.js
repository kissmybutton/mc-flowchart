import { loadPlugin } from "@donkeyclip/motorcortex";
import Player from "@donkeyclip/motorcortex-player";
import FlowchartPluginDef from "../dist/bundle.esm.js";

const McFlowchart = loadPlugin(FlowchartPluginDef);

async function main() {
  await FlowchartPluginDef.init();

  // Step 1: A → B
  const step1Dot = `digraph {
    rankdir=TB
    node [style=filled fillcolor="#eaf2f8" color="#2c3e50" fontcolor="#2c3e50" fontsize=14]
    edge [color="#7f8c8d"]
    A [label="Start" shape=ellipse]
    B [label="Decision" shape=diamond]
    A -> B
  }`;

  const flowchart = new McFlowchart.Clip(
    { dot: step1Dot, nodeIds: ["A", "B"] },
    {
      host: document.getElementById("clip"),
      containerParams: { width: "800px", height: "600px" },
      duration: 6000,
    },
  );

  // 0–2s: Fill A red
  flowchart.addIncident(
    new McFlowchart.Attr(
      { animatedAttrs: { fill: "#e74c3c" } },
      { selector: "!#A", duration: 1000 },
    ),
    500,
  );

  // Step 2 at 2s: A → B → C / D
  const step2Dot = `digraph {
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

  flowchart.addCustomEntity(
    { dot: step2Dot, nodeIds: ["A", "B", "C", "D"] },
    "step2",
    [],
    2000,
  );

  // Step 3 at 4s: full graph with E
  const step3Dot = `digraph {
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
    { dot: step3Dot, nodeIds: ["A", "B", "C", "D", "E"] },
    "step3",
    [],
    4000,
  );

  new Player({ clip: flowchart, timeFormat: "ms" });
}

main().catch(console.error);
