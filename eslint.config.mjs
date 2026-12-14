import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", ".next-strict/**", ".next-us/**", "node_modules/**", "playwright-report/**", "test-results/**", "next-env.d.ts", "design-archive/**"] },
  {
    // Dependency boundaries (FOLDER_STRUCTURE.md §4): shared UI and libraries must not import features or routes.
    files: ["src/components/ui/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": ["error", { patterns: ["@/features/*", "@/app/*"] }],
    },
  },
];

export default config;
