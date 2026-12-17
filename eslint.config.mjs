import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const DOMAINS = ["billing", "usage-metering", "tenants"];

const domainBoundaryConfigs = DOMAINS.map((domain) => {
  const otherDomains = DOMAINS.filter((candidate) => candidate !== domain);

  const restrictedPatterns = [
    ...otherDomains.flatMap((other) => [
      {
        group: [`@/modules/${other}/*`, `@/modules/${other}/**`],
        message: `Domain boundary violation: "${domain}" must not import internal files from "${other}". Import only from the public barrel "@/modules/${other}" or shared types in "@/common/".`,
      },
      {
        group: [
          `../${other}/*`,
          `../${other}/**`,
          `../../${other}/*`,
          `../../${other}/**`,
          `../../../${other}/*`,
          `../../../${other}/**`,
          `../../../../${other}/*`,
          `../../../../${other}/**`,
        ],
        message: `Domain boundary violation: "${domain}" must not use relative imports to reach into "${other}".`,
      },
    ]),
    {
      group: ["../modules/**", "../../modules/**", "../../../modules/**"],
      message: `Domain boundary violation: "${domain}" must not escape its module directory via relative imports.`,
    },
    {
      group: ["@/app", "@/app/*"],
      message: `Domain boundary violation: "${domain}" must not depend on App Router files in "@/app".`,
    },
  ];

  return {
    files: [`src/modules/${domain}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: restrictedPatterns,
        },
      ],
    },
  };
});

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  ...domainBoundaryConfigs,
  {
    files: ["src/app/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/modules/*/*", "@/modules/*/**", "../modules/**", "../../modules/**", "../../../modules/**"],
              message:
                "Thin App Router rule: files in src/app/ must only import from a domain's public barrel (@/modules/<domain>) or @/common/.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/common/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/modules",
                "@/modules/**",
                "@/app",
                "@/app/**",
                "../modules/**",
                "../../modules/**",
                "../../../modules/**",
                "../app/**",
                "../../app/**",
                "../../../app/**",
              ],
              message:
                "Common layer independence rule: src/common/ must never depend on src/modules/ or src/app/.",
            },
          ],
        },
      ],
    },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "scripts/**",
  ]),
]);

export default eslintConfig;
