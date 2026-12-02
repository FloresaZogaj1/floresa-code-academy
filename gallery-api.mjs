const sections = new Set(["galeria", "ambienti", "certifikimet"]);
const maxBytes = 2 * 1024 * 1024;
const photoPath = /^\/api\/galeria\/foto\/(galeria|ambienti|certifikimet)\/([a-f0-9-]{36})\.webp$/;
const responseHeaders = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };

function reply(body, status = 200) {
  return Response.json(body, { status, headers: responseHeaders });
}

function encodeMetadata(text) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(text)));
}

function decodeMetadata(text) {
  return new TextDecoder().decode(Uint8Array.from(atob(text || ""), char => char.charCodeAt(0)));
}

async function listPhotos(bucket, section, cursor) {
  const page = await bucket.list({
    prefix: `gallery/${section}/`,
    include: ["customMetadata"],
    limit: 48,
    cursor: cursor || undefined,
  });
  return {
    photos: page.objects.map(object => ({
      src: `/api/galeria/foto/${object.key.slice("gallery/".length)}`,
      caption: decodeMetadata(object.customMetadata?.caption),
      result: decodeMetadata(object.customMetadata?.result),
    })),
    next: page.truncated ? page.cursor : null,
  };
}

async function addPhoto(request, env, url, section) {
  if (request.headers.get("Origin") !== url.origin || !env.editable) {
    return reply({ error: "Vetëm administratori mund të shtojë foto." }, 403);
  }
  if (request.headers.get("Content-Type") !== "image/webp") {
    return reply({ error: "Formati i fotografisë nuk u pranua." }, 415);
  }

  const length = Number(request.headers.get("Content-Length"));
  if (length > maxBytes) return reply({ error: "Fotografia është shumë e madhe." }, 413);
  const reader = request.body?.getReader();
  if (!reader) return reply({ error: "Zgjidh një fotografi." }, 400);
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maxBytes) {
      await reader.cancel();
      return reply({ error: "Fotografia është shumë e madhe." }, 413);
    }
    chunks.push(value);
  }

  const image = new Uint8Array(size);
  let position = 0;
  for (const chunk of chunks) {
    image.set(chunk, position);
    position += chunk.length;
  }
  const decoder = new TextDecoder();
  if (size < 16 || decoder.decode(image.subarray(0, 4)) !== "RIFF" ||
      decoder.decode(image.subarray(8, 12)) !== "WEBP") {
    return reply({ error: "Fotografia nuk u lexua." }, 400);
  }

  const caption = (url.searchParams.get("caption") || "").trim().slice(0, 90);
  const result = section === "ambienti" ? "" : (url.searchParams.get("result") || "").trim().slice(0, 220);
  const id = url.searchParams.get("id") || "";
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id)) {
    return reply({ error: "Zgjidhe fotografinë përsëri." }, 400);
  }
  const src = `${section}/${id}.webp`;
  await env.BUCKET.put(`gallery/${src}`, image, {
    httpMetadata: { contentType: "image/webp" },
    customMetadata: { caption: encodeMetadata(caption), result: encodeMetadata(result) },
  });
  return reply({ src: `/api/galeria/foto/${src}`, caption, result }, 201);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path === "/api/galeria/akses" && request.method === "GET") {
        return reply({ editable: env.editable });
      }
      if (path === "/api/galeria") {
        const section = url.searchParams.get("section");
        if (!sections.has(section)) return reply({ error: "Zgjidh seksionin." }, 400);
        if (request.method === "GET") return reply(await listPhotos(env.BUCKET, section, url.searchParams.get("cursor")));
        if (request.method === "POST") return await addPhoto(request, env, url, section);
        return reply({ error: "Metoda nuk mbështetet." }, 405);
      }
      const photo = path.match(photoPath);
      if (photo && request.method === "GET") {
        const object = await env.BUCKET.get(`gallery/${photo[1]}/${photo[2]}.webp`);
        if (object) return new Response(object.body, {
          headers: { ...responseHeaders, "Content-Type": "image/webp", "Cache-Control": "private, max-age=86400" },
        });
      }
      return new Response("Faqja nuk u gjet.", { status: 404, headers: responseHeaders });
    } catch {
      return reply({ error: "Galeria nuk u ngarkua. Provo përsëri." }, 500);
    }
  },
};
