import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// Arquitectura por capas (RNF-05 y rúbrica "Calidad técnica"):
// presentación (app, components) -> negocio (services, domain) -> datos (repositories).
const restrict = (patterns, message) => ({
  "no-restricted-imports": [
    "error",
    { patterns: [{ group: patterns, message }] },
  ],
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: restrict(
      ["**/repositories/**", "**/lib/supabase/**", "@supabase/*"],
      "Presentación no accede a datos: use un servicio de src/services.",
    ),
  },
  {
    files: ["src/domain/**/*.ts"],
    rules: restrict(
      [
        "**/app/**",
        "**/components/**",
        "**/services/**",
        "**/repositories/**",
        "**/lib/**",
        "@supabase/*",
        "next",
        "next/*",
        "react",
        "react-dom",
      ],
      "El dominio es lógica pura: sin framework, base de datos ni otras capas.",
    ),
  },
  {
    files: ["src/services/**/*.ts"],
    rules: restrict(
      ["**/app/**", "**/components/**"],
      "La lógica de negocio no depende de la presentación.",
    ),
  },
  {
    files: ["src/repositories/**/*.ts"],
    rules: restrict(
      ["**/app/**", "**/components/**", "**/services/**"],
      "La capa de datos no depende de capas superiores.",
    ),
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    ".claude/**",
    "graphify-out/**",
    "coverage/**",
    "playwright-report/**",
    "test-results/**",
  ]),
]);

export default eslintConfig;
