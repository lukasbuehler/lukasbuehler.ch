// Serves byte ranges for videos. Workers static assets always answer a Range
// request with the whole file (200), which breaks seeking and can stop Safari
// from playing an MP4 at all. wrangler.jsonc routes only /videos/* here; every
// other path goes straight to the static assets.

const RANGE = /^bytes=(\d*)-(\d*)$/;

/** Parses a single-range header against a file size. Returns null if unusable. */
export function parseRange(header, size) {
  const match = RANGE.exec(header.trim());
  if (!match || (match[1] === "" && match[2] === "")) return null;
  let start;
  let end;
  if (match[1] === "") {
    // Suffix range: the last N bytes.
    const suffix = Number(match[2]);
    if (suffix === 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(match[1]);
    end = match[2] === "" ? size - 1 : Math.min(Number(match[2]), size - 1);
  }
  if (start >= size || start > end) return null;
  return { start, end };
}

export default {
  async fetch(request, env) {
    const asset = await env.ASSETS.fetch(request);
    const range = request.headers.get("Range");
    const ifRange = request.headers.get("If-Range");
    const usable =
      range &&
      asset.status === 200 &&
      request.method === "GET" &&
      (!ifRange || ifRange === asset.headers.get("ETag"));

    if (!usable) {
      const response = new Response(asset.body, asset);
      if (asset.status === 200) response.headers.set("Accept-Ranges", "bytes");
      return response;
    }

    const body = await asset.arrayBuffer();
    const size = body.byteLength;
    const headers = new Headers(asset.headers);
    headers.set("Accept-Ranges", "bytes");
    const bytes = parseRange(range, size);
    if (!bytes) {
      headers.set("Content-Range", `bytes */${size}`);
      headers.delete("Content-Length");
      return new Response(null, { status: 416, headers });
    }
    const { start, end } = bytes;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
    headers.set("Content-Length", String(end - start + 1));
    return new Response(body.slice(start, end + 1), { status: 206, headers });
  },
};
