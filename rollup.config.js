import { createRequire } from "module";
import babel from "@rollup/plugin-babel";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import resolve from "@rollup/plugin-node-resolve";
import terser from "@rollup/plugin-terser";
const pkg = createRequire(import.meta.url)("./package.json");

export default [
  {
    input: "src/index.js",
    external: ["@donkeyclip/motorcortex"],
    output: [
      { file: pkg.main, format: "cjs", inlineDynamicImports: true },
      { file: pkg.module, format: "es", inlineDynamicImports: true },
    ],
    plugins: [
      resolve({ browser: true, preferBuiltins: false }),
      babel({
        plugins: [
          "@babel/plugin-syntax-jsx",
          [
            "@babel/plugin-transform-react-jsx",
            {
              pragma: "JSX",
            },
          ],
        ],
        extensions: [".js", ".jsx"],
      }),
      commonjs(),
      json(),
    ],
  },
  {
    input: "src/index.js",
    external: ["@donkeyclip/motorcortex"],
    output: [
      {
        globals: {
          "@donkeyclip/motorcortex": "MotorCortex",
        },
        name: pkg.name,
        file: pkg.browser,
        format: "umd",
        inlineDynamicImports: true,
      },
    ],
    plugins: [
      json(),
      resolve({
        browser: true,
        preferBuiltins: false,
        mainFields: ["module", "main", "browser"],
      }),
      babel({
        plugins: [
          "@babel/plugin-syntax-jsx",
          [
            "@babel/plugin-transform-react-jsx",
            {
              pragma: "JSX",
            },
          ],
        ],
        extensions: [".js", ".jsx"],
      }),
      commonjs(),
      terser(),
    ],
  },
];
