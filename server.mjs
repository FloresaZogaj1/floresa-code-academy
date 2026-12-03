import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import gallery from "./gallery-api.mjs";
import { fileStorage } from "./file-storage.mjs";

const root = path.dirname(fileURLToPath(import.meta.url));
const publicRoot = path.join(root, "public");
const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const site = new URL(process.env.SITE_URL || `http://localhost:${port}`);
const password = process.env.GALLERY_ADMIN_PASSWORD || "";
const galleryFolder = path.resolve(process.env.GALLERY_DATA_DIR || path.join(root, "data"));
const storage = fileStorage(galleryFolder);
const cookieName = "floresa_gallery_admin";
const sessionSeconds = 8 * 60 * 60;

if (password && password.length < 24) throw new Error("GALLERY_ADMIN_PASSWORD duhet të ketë së paku 24 karaktere.");
if (!["https:", "http:"].includes(site.protocol) || site.username || site.password || site.pathname !== "/" || site.search || site.hash) {
  throw new Error("SITE_URL duhet të jetë adresa bazë e faqes.");
}
if (site.protocol === "http:" && !["localhost", "127.0.0.1"].includes(site.hostname)) {
  throw new Error("Përdor HTTPS për adresën publike.");
}
if (galleryFolder === publicRoot || galleryFolder.startsWith(publicRoot + path.sep)) {
  throw new Error("GALLERY_DATA_DIR duhet të jetë jashtë dosjes public.");
}

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function equal(left, right) {
  const digest = input => createHash("sha256").update(input).digest();
  return timingSafeEqual(digest(left), digest(right));
}

function sessionSignature(expiration) {
  return createHmac("sha256", password).update(`floresa:${expiration}`).digest("base64url");
}

function isAdmin(request) {
  if (!password) return false;
  const cookie = (request.headers.cookie || "").split(";").map(value => value.trim())
    .find(value => value.startsWith(cookieName + "="));
  const [expiration, signature] = (cookie?.slice(cookieName.length + 1) || "").split(".");
  return Boolean(signature && /^\d+$/.test(expiration) && Number(expiration) > Date.now() &&
    equal(signature, sessionSignature(expiration)));
}

function adminLogin(request, response) {
  if (!password) {
    response.writeHead(503).end("Vendos GALLERY_ADMIN_PASSWORD në konfigurimin e serverit.");
    return;
  }
  if (!isAdmin(request)) {
    const authorization = request.headers.authorization || "";
    const credentials = authorization.startsWith("Basic ")
      ? Buffer.from(authorization.slice(6), "base64").toString("utf8") : "";
    if (!equal(credentials, `admin:${password}`)) {
      response.writeHead(401, { "WWW-Authenticate": 'Basic realm="Floresa Gallery", charset="UTF-8"' });
      response.end("Hyr si administrator i galerisë.");
      return;
    }
  }
  const expires = String(Date.now() + sessionSeconds * 1000);
  const secure = site.protocol === "https:" ? "; Secure" : "";
  response.writeHead(303, {
    Location: "/#galeria",
    "Set-Cookie": `${cookieName}=${expires}.${sessionSignature(expires)}; Path=/; Max-Age=${sessionSeconds}; HttpOnly; SameSite=Strict${secure}`,
  }).end();
}

async function serve(request, response) {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "no-referrer");
  if (!request.url?.startsWith("/") || request.url.startsWith("//")) return response.writeHead(400).end();
  const url = new URL(request.url, site);
  if (url.origin !== site.origin) return response.writeHead(400).end();
  if (url.pathname === "/admin" && request.method === "GET") {
    response.setHeader("Cache-Control", "no-store");
    return adminLogin(request, response);
  }
  if (url.pathname.startsWith("/api/galeria")) {
    const options = { method: request.method, headers: request.headers };
    if (request.method !== "GET" && request.method !== "HEAD") {
      options.body = Readable.toWeb(request);
      options.duplex = "half";
    }
    const result = await gallery.fetch(new Request(url, options), { BUCKET: storage, editable: isAdmin(request) });
    response.writeHead(result.status, Object.fromEntries(result.headers));
    if (result.body) await pipeline(Readable.fromWeb(result.body), response);
    else response.end();
    return;
  }
  if (request.method !== "GET" && request.method !== "HEAD") return response.writeHead(405).end();

  const relative = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!/^\/[-a-z0-9_./]+$/i.test(relative) || relative.split("/").some(part => part.startsWith("."))) {
    return response.writeHead(404).end("Faqja nuk u gjet.");
  }
  const filename = path.join(publicRoot, relative);
  const type = types[path.extname(relative)];
  const info = type ? await stat(filename).catch(error => {
    if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
    return null;
  }) : null;
  if (!info?.isFile()) return response.writeHead(404).end("Faqja nuk u gjet.");
  response.writeHead(200, { "Content-Type": type, "Content-Length": info.size, "Cache-Control": "no-cache" });
  if (request.method === "HEAD") response.end();
  else await pipeline(createReadStream(filename), response);
}

createServer((request, response) => {
  serve(request, response).catch(error => {
    if (response.headersSent) {
      response.destroy();
      return;
    }
    console.error(error.message);
    response.writeHead(500).end("Serveri nuk e përfundoi kërkesën.");
  });
}).listen(port, host, () => console.log(`Floresa Code Academy po punon në ${site.origin}`));
