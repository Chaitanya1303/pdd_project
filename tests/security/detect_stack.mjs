import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");

/**
 * Automatically detect backend frameworks, languages, databases, and API styles in the repository.
 */
export function detectBackendStack(rootDir = REPO_ROOT) {
  const detected = {
    languages: new Set(),
    frameworks: new Set(),
    runtimes: new Set(),
    packageManagers: new Set(),
    databases: new Set(),
    orms: new Set(),
    apiStyles: new Set(),
    authMechanisms: new Set(),
    backendDirs: [],
  };

  const candidates = [
    { dir: "GlowTics/server", pkg: "GlowTics/server/package.json" },
    { dir: "glowtics-ai-coach", pkg: "glowtics-ai-coach/package.json" },
    { dir: ".", pkg: "package.json" },
  ];

  for (const c of candidates) {
    const pkgPath = path.join(rootDir, c.pkg);
    if (!fs.existsSync(pkgPath)) continue;
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
    const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };

    detected.languages.add(fs.existsSync(path.join(rootDir, c.dir, "tsconfig.json")) ? "TypeScript" : "JavaScript (Node.js)");
    detected.runtimes.add(`Node.js ${process.version}`);
    detected.packageManagers.add(fs.existsSync(path.join(rootDir, c.dir, "package-lock.json")) ? "npm" : "npm/bun");

    if (deps.express) {
      detected.frameworks.add(`Express.js (${deps.express})`);
      detected.apiStyles.add("REST API");
      detected.backendDirs.push(c.dir);
    }
    if (deps["@nestjs/core"]) detected.frameworks.add("NestJS");
    if (deps["@tanstack/react-start"] || deps.nitro) {
      detected.frameworks.add("TanStack Start / Nitro SSR");
      detected.apiStyles.add("Server Functions / HTTP");
      detected.backendDirs.push(c.dir);
    }
    if (deps.graphql || deps["apollo-server"]) detected.apiStyles.add("GraphQL");
    if (deps.mongoose || deps.mongodb) {
      detected.databases.add("MongoDB");
      detected.orms.add(`Mongoose ODM (${deps.mongoose || "detected"})`);
    }
    if (deps.pg || deps.sequelize) detected.databases.add("PostgreSQL");
    if (deps.prisma) detected.orms.add("Prisma");
    if (deps.typeorm) detected.orms.add("TypeORM");
    if (deps.jsonwebtoken) detected.authMechanisms.add(`JWT (${deps.jsonwebtoken})`);
    if (deps.bcryptjs || deps.bcrypt) detected.authMechanisms.add("bcrypt Password Hashing");
  }

  // Generic polyglot file checks (Spring Boot, Django, Flask, FastAPI, Laravel, ASP.NET, Go, Rails)
  const checkMarkers = [
    ["pom.xml", "Java", "Spring Boot / Maven"],
    ["build.gradle", "Java/Kotlin", "Spring Boot / Gradle"],
    ["requirements.txt", "Python", "Django / Flask / FastAPI"],
    ["pyproject.toml", "Python", "Python Backend"],
    ["composer.json", "PHP", "Laravel"],
    ["go.mod", "Go", "Go HTTP / Gin"],
    ["Gemfile", "Ruby", "Ruby on Rails"],
  ];
  for (const [file, lang, fw] of checkMarkers) {
    if (fs.existsSync(path.join(rootDir, file))) {
      detected.languages.add(lang);
      detected.frameworks.add(fw);
    }
  }

  return {
    languages: [...detected.languages],
    frameworks: [...detected.frameworks],
    runtimes: [...detected.runtimes],
    packageManagers: [...detected.packageManagers],
    databases: [...detected.databases],
    orms: [...detected.orms],
    apiStyles: [...detected.apiStyles],
    authMechanisms: [...detected.authMechanisms],
    backendDirs: [...new Set(detected.backendDirs)],
  };
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("detect_stack.mjs")) {
  const stack = detectBackendStack();
  console.log(JSON.stringify(stack, null, 2));
}
