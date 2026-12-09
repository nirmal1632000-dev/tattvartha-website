// Sync the Obsidian vault (on the Desktop) into ./content for Quartz.
// Usage: npm run sync        (or set VAULT_PATH to override the location)
import { cpSync, existsSync, rmSync, mkdirSync, copyFileSync } from "node:fs";
import { join, resolve } from "node:path";

const vault = process.env.VAULT_PATH ||
  "C:\\Users\\nirma\\OneDrive\\Desktop\\Tattvartha Sutra";
const contentDir = resolve("content");

if (!existsSync(vault)) {
  console.error(`Vault not found at: ${vault}`);
  console.error("Set VAULT_PATH to your vault folder and try again.");
  process.exit(1);
}

rmSync(contentDir, { recursive: true, force: true });
mkdirSync(contentDir, { recursive: true });

const skip = new Set([".obsidian", ".git", ".trash"]);
cpSync(vault, contentDir, {
  recursive: true,
  filter: (src) => {
    const parts = src.split(/[\\/]/);
    return !parts.some((p) => skip.has(p));
  },
});

// Quartz uses content/index.md as the homepage; the vault calls it Home.md.
const home = join(contentDir, "Home.md");
if (existsSync(home)) copyFileSync(home, join(contentDir, "index.md"));

console.log(`Synced vault -> ${contentDir}`);
