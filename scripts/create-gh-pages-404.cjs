const fs = require("node:fs");
const path = require("node:path");

const dist = path.resolve(__dirname, "..", "dist");
const indexPath = path.join(dist, "index.html");
const notFoundPath = path.join(dist, "404.html");

fs.copyFileSync(indexPath, notFoundPath);
console.log("Created dist/404.html for GitHub Pages SPA routing.");
