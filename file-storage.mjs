import { randomUUID } from "node:crypto";
import { mkdir, open, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const validPath = /^gallery\/(galeria|ambienti|certifikimet)(?:\/[a-f0-9-]{36}\.webp)?$/;

export function fileStorage(directory) {
  function resolveKey(key) {
    if (!validPath.test(key)) throw new Error("Invalid gallery path");
    return path.join(directory, key);
  }

  async function get(key) {
    try {
      const file = await readFile(resolveKey(key));
      const offset = file.readUInt32BE(0) + 4;
      return {
        body: file.subarray(offset),
        customMetadata: JSON.parse(file.toString("utf8", 4, offset)),
      };
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }

  return {
    get,
    async put(key, image, { customMetadata }) {
      const filename = resolveKey(key);
      await mkdir(path.dirname(filename), { recursive: true });
      const temporary = `${filename}.${randomUUID()}.tmp`;
      const metadata = Buffer.from(JSON.stringify(customMetadata), "utf8");
      const header = Buffer.alloc(4);
      header.writeUInt32BE(metadata.length);
      try {
        await writeFile(temporary, Buffer.concat([header, metadata, image]), { mode: 0o600, flag: "wx" });
        await rename(temporary, filename);
      } finally {
        await rm(temporary, { force: true });
      }
    },
    async list({ prefix, limit, cursor }) {
      let filenames;
      try {
        filenames = await readdir(resolveKey(prefix.slice(0, -1)));
      } catch (error) {
        if (error.code === "ENOENT") return { objects: [], truncated: false };
        throw error;
      }
      const keys = filenames.filter(name => /^[a-f0-9-]{36}\.webp$/.test(name) && (!cursor || name > cursor)).sort();
      const page = keys.slice(0, limit);
      const objects = await Promise.all(page.map(async name => {
        const key = prefix + name;
        const file = await open(resolveKey(key), "r");
        try {
          const header = Buffer.alloc(4);
          await file.read(header, 0, header.length, 0);
          const metadata = Buffer.alloc(header.readUInt32BE(0));
          await file.read(metadata, 0, metadata.length, header.length);
          return { key, customMetadata: JSON.parse(metadata.toString("utf8")) };
        } finally {
          await file.close();
        }
      }));
      return { objects: objects.filter(Boolean), truncated: keys.length > limit, cursor: page.at(-1) };
    },
  };
}
