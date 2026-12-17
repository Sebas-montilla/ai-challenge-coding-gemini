import fs from "node:fs";
import path from "node:path";

const ROOT_DIR = process.cwd();
const SRC_DIR = path.join(ROOT_DIR, "src");

const KEBAB_CASE_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const LIB_SUFFIX_RULES = {
  hooks: [/\.hook\.tsx?$/, /\.hook\.test\.tsx?$/],
  utils: [/\.util\.ts$/, /\.util\.test\.ts$/],
  services: [/\.service\.ts$/, /\.service\.test\.ts$/],
  actions: [/\.action\.ts$/],
  schemas: [/\.schema\.ts$/],
  types: [/\.types\.ts$/],
  constants: [/\.constants\.ts$/],
  config: [/\.config\.ts$/],
  stores: [/\.store\.ts$/],
  providers: [/\.provider\.tsx$/],
  db: [/\.ts$/],
};

function walkFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function toPosix(p) {
  return p.split(path.sep).join("/");
}

function resolveImportTarget(fromFileAbs, specifier) {
  let candidateBase = null;
  if (specifier.startsWith("@/")) {
    candidateBase = path.join(SRC_DIR, specifier.slice(2));
  } else if (specifier.startsWith(".")) {
    candidateBase = path.resolve(path.dirname(fromFileAbs), specifier);
  } else {
    return null;
  }

  const probes = [
    candidateBase,
    `${candidateBase}.ts`,
    `${candidateBase}.tsx`,
    path.join(candidateBase, "index.ts"),
    path.join(candidateBase, "index.tsx"),
  ];

  for (const probe of probes) {
    if (fs.existsSync(probe) && fs.statSync(probe).isFile()) {
      return toPosix(path.relative(ROOT_DIR, probe));
    }
  }

  return toPosix(path.relative(ROOT_DIR, candidateBase));
}

function extractSpecifiers(content) {
  const specifiers = [];
  const regex =
    /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?["']([^"']+)["']/g;
  let match;
  while ((match = regex.exec(content)) !== null) {
    if (match[1]) specifiers.push(match[1]);
  }
  return specifiers;
}

function checkDirectoryStructure(violations) {
  const allDirs = [];
  function collectDirs(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const fullPath = path.join(dir, entry.name);
      allDirs.push(fullPath);
      collectDirs(fullPath);
    }
  }
  collectDirs(SRC_DIR);

  for (const dir of allDirs) {
    const relDir = toPosix(path.relative(ROOT_DIR, dir));
    const folderName = path.basename(dir);

    // Next.js route groups (group), dynamic segments [id], and private folders are valid in src/app
    const isAppRouteSegment =
      relDir.startsWith("src/app/") &&
      (/^\[.+\]$/.test(folderName) || /^\(.+\)$/.test(folderName));

    if (!isAppRouteSegment && folderName !== "app" && folderName !== "src") {
      if (!KEBAB_CASE_REGEX.test(folderName)) {
        violations.push(`Folder name must be kebab-case: ${relDir}`);
      }
    }

    // Rule: No flat files directly inside any lib/ directory
    if (folderName === "lib") {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isFile()) {
          violations.push(
            `lib/ subfolder rule violated — flat file not allowed directly in lib/: ${relDir}/${entry.name}`
          );
        }
      }
    }

    // Rule: Component folder rule (except common/components/ui)
    const parentName = path.basename(path.dirname(dir));
    if (
      parentName === "components" &&
      relDir !== "src/common/components/ui"
    ) {
      const rootFile = path.join(dir, `${folderName}.tsx`);
      if (!fs.existsSync(rootFile)) {
        violations.push(
          `Component folder rule violated — missing matching root file ${relDir}/${folderName}.tsx`
        );
      }
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (!entry.isFile()) continue;
        if (entry.name === "index.ts" || entry.name === `${folderName}.tsx`) {
          continue;
        }
        if (!entry.name.startsWith(`${folderName}-`)) {
          violations.push(
            `Component folder rule violated — sub-component "${relDir}/${entry.name}" must be prefixed with "${folderName}-"`
          );
        }
      }
    }
  }
}

function main() {
  const violations = [];
  const allFiles = walkFiles(SRC_DIR).filter((file) => /\.(ts|tsx)$/.test(file));

  checkDirectoryStructure(violations);

  for (const fileAbs of allFiles) {
    const relPath = toPosix(path.relative(ROOT_DIR, fileAbs));
    const fileName = path.basename(fileAbs);
    const parentDir = path.basename(path.dirname(fileAbs));
    const grandParentDir = path.basename(path.dirname(path.dirname(fileAbs)));

    // Validate typed suffixes inside lib/<category>/
    const isCommonConstantsBarrel =
      relPath === "src/common/lib/constants/index.ts" ||
      /^src\/common\/lib\/constants\/[^/]+\/index\.ts$/.test(relPath);

    if (
      !isCommonConstantsBarrel &&
      grandParentDir === "lib" &&
      Object.hasOwn(LIB_SUFFIX_RULES, parentDir)
    ) {
      const patterns = LIB_SUFFIX_RULES[parentDir];
      if (!patterns.some((re) => re.test(fileName))) {
        violations.push(
          `Invalid file suffix in ${parentDir}/: "${relPath}"`
        );
      }
    }

    // Validate common/lib/constants/[module]/index.ts & common/lib/constants/index.ts
    if (
      relPath.startsWith("src/common/lib/constants/") &&
      fileName !== "index.ts" &&
      !/\.constants\.ts$/.test(fileName)
    ) {
      violations.push(
        `Invalid file in common/lib/constants: "${relPath}"`
      );
    }

    // Validate import boundaries
    const content = fs.readFileSync(fileAbs, "utf8");
    const specifiers = extractSpecifiers(content);

    for (const specifier of specifiers) {
      const target = resolveImportTarget(fileAbs, specifier);
      if (!target) continue;

      // 1. Domain Isolation
      const sourceModuleMatch = relPath.match(/^src\/modules\/([^/]+)\//);
      if (sourceModuleMatch) {
        const sourceModule = sourceModuleMatch[1];
        const targetModuleMatch = target.match(/^src\/modules\/([^/]+)\/(.+)$/);
        if (targetModuleMatch) {
          const targetModule = targetModuleMatch[1];
          const targetSubpath = targetModuleMatch[2];
          if (targetModule !== sourceModule && targetSubpath !== "index.ts") {
            violations.push(
              `Domain boundary violation in ${relPath}: imports "${target}" (internal file of "${targetModule}")`
            );
          }
        }
        if (target.startsWith("src/app/")) {
          violations.push(
            `Domain boundary violation in ${relPath}: module must not import App Router file "${target}"`
          );
        }
      }

      // 2. Thin App Router Rule
      if (relPath.startsWith("src/app/")) {
        const targetModuleMatch = target.match(/^src\/modules\/([^/]+)\/(.+)$/);
        if (targetModuleMatch && targetModuleMatch[2] !== "index.ts") {
          violations.push(
            `Thin App Router violation in ${relPath}: imports internal module file "${target}" instead of public barrel "src/modules/${targetModuleMatch[1]}/index.ts"`
          );
        }
      }

      // 3. Common Layer Independence
      if (relPath.startsWith("src/common/")) {
        if (target.startsWith("src/modules/") || target.startsWith("src/app/")) {
          violations.push(
            `Common independence violation in ${relPath}: common layer must not import "${target}"`
          );
        }
      }
    }
  }

  if (violations.length > 0) {
    console.error(`Boundary verification failed with ${violations.length} violation(s):`);
    for (const v of violations) {
      console.error(`  - ${v}`);
    }
    process.exit(1);
  }

  console.log(
    `Boundary & Screaming Architecture check passed (${allFiles.length} source files verified, 0 violations).`
  );
}

main();
