import fs from "node:fs";
import http from "node:http";
import path from "node:path";

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function parseArgs(argv) {
  let rootDir = path.resolve("glowtics-ai-coach/dist/client");
  let basePath = "/";
  let port = 4173;
  let host = "127.0.0.1";

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    const next = argv[i + 1];
    if (arg === "--dir" && next) {
      rootDir = path.resolve(next);
      i += 1;
    } else if (arg === "--base" && next) {
      basePath = next.startsWith("/") ? next : `/${next}`;
      if (!basePath.endsWith("/")) basePath += "/";
      i += 1;
    } else if (arg === "--port" && next) {
      port = Number.parseInt(next, 10);
      i += 1;
    } else if (arg === "--host" && next) {
      host = next;
      i += 1;
    }
  }
  return { rootDir, basePath, port, host };
}

const { rootDir, basePath, port, host } = parseArgs(process.argv.slice(2));
const resolvedRoot = path.resolve(rootDir);

const server = http.createServer((req, res) => {
  const reqUrl = new URL(req.url || "/", `http://${host}:${port}`);
  let pathname = decodeURIComponent(reqUrl.pathname);

  if (basePath !== "/") {
    if (pathname === basePath.slice(0, -1)) {
      res.writeHead(302, { Location: basePath });
      res.end();
      return;
    }
    if (!pathname.startsWith(basePath)) {
      res.writeHead(404);
      res.end("Not Found");
      return;
    }
    pathname = pathname.slice(basePath.length - 1);
  }

  const relPath = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const candidate = path.resolve(resolvedRoot, relPath);
  let targetFile = candidate;

  if (!candidate.startsWith(resolvedRoot) || !fs.existsSync(candidate) || fs.statSync(candidate).isDirectory()) {
    const indexInDir = path.join(candidate, "index.html");
    if (candidate.startsWith(resolvedRoot) && fs.existsSync(indexInDir)) {
      targetFile = indexInDir;
    } else {
      const fallback404 = path.join(resolvedRoot, "404.html");
      targetFile = fs.existsSync(fallback404) ? fallback404 : path.join(resolvedRoot, "index.html");
    }
  }

  const ext = path.extname(targetFile).toLowerCase();
  res.writeHead(200, { "Content-Type": MIME_TYPES[ext] || "application/octet-stream" });
  fs.createReadStream(targetFile).pipe(res);
});

server.listen(port, host, () => {
  console.log(`[PreviewServer] Serving ${resolvedRoot} at http://${host}:${port}${basePath}`);
});
