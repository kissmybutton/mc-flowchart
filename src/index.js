import FlowchartClip, { initViz } from "./Incidents/FlowchartClip";
import Attr from "./Incidents/Attr";
import { name, version } from "../package.json";

// ─── Validation rules ─────────────────────────────────────────────────────────

const attrRules = {
  animatedAttrs: {
    type: "object",
    strict: false,
  },
};

const flowchartClipRules = {
  dot: {
    type: "string",
    optional: true,
  },
  nodeIds: {
    type: "array",
    optional: true,
    items: { type: "string" },
  },
  hiddenNodeIds: {
    type: "array",
    optional: true,
    items: { type: "string" },
  },
};

// ─── Plugin definition ────────────────────────────────────────────────────────

const plugin = {
  npm_name: name,
  version: version,
  incidents: [
    {
      exportable: Attr,
      name: "Attr",
      attributesValidationRules: attrRules,
    },
  ],
  Clip: {
    exportable: FlowchartClip,
    attributesValidationRules: flowchartClipRules,
  },
};

// Attach init to plugin so consumers call: await PluginDef.init()
plugin.init = initViz;

export default plugin;
