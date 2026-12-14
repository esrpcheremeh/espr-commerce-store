import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Icon registry (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 3; src/components/ui/icons.ts): older Lucide
// names are blocked, and arrows are blocked for navigation (Back/Next use chevrons).
const lucideRule = {
  name: "lucide-react",
  importNames: ["ArrowLeft", "ArrowRight", "CheckCircle2", "XCircle", "AlertTriangle", "AlertCircle", "HelpCircle", "MoreHorizontal", "BarChart3", "Loader2", "Home", "User"],
  message: "Use the icon registry (src/components/ui/icons.ts): chevrons for Back/Next and the current Lucide names (CircleCheck, CircleX, TriangleAlert, CircleAlert, CircleHelp, Ellipsis, ChartColumn, LoaderCircle, House, UserRound).",
};

// Brand colour tokens (HUG_CHOICE_DESIGN_CONSTITUTION.md, section 2): colours come from the tokens in
// src/styles/globals.css (Tailwind utilities) or src/config/design-tokens.ts, never raw hex or rgb() values.
const HEX = "#[0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F][0-9a-fA-F]";
const RGB = "rgba?[(]\\s*[0-9]";
const colourMessage = "Use a colour token (globals.css utility or src/config/design-tokens.ts), not a raw colour value.";
const colourRule = [
  "error",
  { selector: `Literal[value=/${HEX}/]`, message: colourMessage },
  { selector: `TemplateElement[value.raw=/${HEX}/]`, message: colourMessage },
  { selector: `Literal[value=/${RGB}/]`, message: colourMessage },
  { selector: `TemplateElement[value.raw=/${RGB}/]`, message: colourMessage },
];

const config = [
  ...nextVitals,
  ...nextTs,
  { ignores: [".next/**", ".next-strict/**", ".next-us/**", "node_modules/**", "playwright-report/**", "test-results/**", "next-env.d.ts", "design-archive/**"] },
  { files: ["src/**/*.{ts,tsx}"], rules: { "no-restricted-imports": ["error", { paths: [lucideRule] }] } },
  {
    files: ["src/**/*.{ts,tsx}"],
    // design-tokens.ts holds the values; the archived Ghana flag uses the flag's own colours.
    ignores: ["src/config/design-tokens.ts", "src/**/*.test.{ts,tsx}", "src/**/ghana-flag.tsx"],
    rules: { "no-restricted-syntax": colourRule },
  },
  {
    // Dependency boundaries (FOLDER_STRUCTURE.md §4): shared UI and libraries must not import features or routes.
    files: ["src/components/ui/**", "src/lib/**"],
    rules: {
      "no-restricted-imports": ["error", { paths: [lucideRule], patterns: ["@/features/*", "@/app/*"] }],
    },
  },
];

export default config;
