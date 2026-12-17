import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.resolve(scriptDirectory, "..");
const args = process.argv.slice(2);
const argument = name => {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : undefined;
};
const rootDirectory = path.resolve(projectDirectory, argument("--directory") || ".");
const port = Number(argument("--port") || 5173);
const mimeTypes = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".ico": "image/x-icon"
};

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    const publicTarget = path.resolve(rootDirectory, "public", `.${pathname}`);
    let target = path.resolve(rootDirectory, `.${pathname}`);
    if (pathname.startsWith("/assets/") && publicTarget.startsWith(`${rootDirectory}${path.sep}`)) {
      try {
        await stat(publicTarget);
        target = publicTarget;
      } catch {
        // The production build already copies public assets to the root.
      }
    }
    if (target !== rootDirectory && !target.startsWith(`${rootDirectory}${path.sep}`)) {
      response.writeHead(403).end("Forbidden");
      return;
    }

    try {
      const info = await stat(target);
      if (info.isDirectory()) target = path.join(target, "index.html");
    } catch {
      if (!path.extname(pathname)) target = path.join(rootDirectory, "index.html");
    }

    const body = await readFile(target);
    response.writeHead(200, {
      "Content-Type": mimeTypes[path.extname(target).toLowerCase()] || "application/octet-stream",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    });
    response.end(body);
  } catch {
    response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    response.end("Not found");
  }
});

server.listen(port, "0.0.0.0", () => {
  console.log(`Jiraiga web is available at http://localhost:${port}`);
});
