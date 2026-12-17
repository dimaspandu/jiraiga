import { cp, mkdir, readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = path.join(projectDirectory, "dist");
const publicDirectory = path.join(projectDirectory, "public");

await rm(outputDirectory, { recursive: true, force: true });
await mkdir(outputDirectory, { recursive: true });
await cp(path.join(projectDirectory, "index.html"), path.join(outputDirectory, "index.html"));
await cp(path.join(projectDirectory, "src"), path.join(outputDirectory, "src"), { recursive: true });

for (const entry of await readdir(publicDirectory)) {
  await cp(path.join(publicDirectory, entry), path.join(outputDirectory, entry), { recursive: true });
}

console.log("Built Jiraiga web into dist/ (native ES modules, no bundler).");
