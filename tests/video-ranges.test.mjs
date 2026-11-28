import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { parseRange } from "../worker/index.js";

const file = new Uint8Array(100).map((_, i) => i);
const env = {
  ASSETS: {
    fetch: async () =>
      new Response(file, {
        headers: { "Content-Type": "video/mp4", ETag: '"v1"' },
      }),
  },
};
const get = (headers = {}, method = "GET") =>
  worker.fetch(
    new Request("https://lukasbuehler.ch/videos/clip.mp4", { method, headers }),
    env,
  );

test("parseRange handles open, closed, suffix and invalid ranges", () => {
  assert.deepEqual(parseRange("bytes=0-1", 100), { start: 0, end: 1 });
  assert.deepEqual(parseRange("bytes=90-", 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange("bytes=-10", 100), { start: 90, end: 99 });
  assert.deepEqual(parseRange("bytes=50-500", 100), { start: 50, end: 99 });
  assert.equal(parseRange("bytes=100-", 100), null);
  assert.equal(parseRange("bytes=5-2", 100), null);
  assert.equal(parseRange("bytes=0-1,5-6", 100), null);
  assert.equal(parseRange("items=0-1", 100), null);
});

test("video requests with a Range header get 206 and the right bytes", async () => {
  const response = await get({ Range: "bytes=10-19" });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get("Content-Range"), "bytes 10-19/100");
  assert.equal(response.headers.get("Content-Length"), "10");
  assert.equal(response.headers.get("Content-Type"), "video/mp4");
  assert.deepEqual(
    [...new Uint8Array(await response.arrayBuffer())],
    [...file.slice(10, 20)],
  );
});

test("requests without a usable range get the whole file and advertise ranges", async () => {
  for (const response of [
    await get(),
    await get({ Range: "bytes=0-1", "If-Range": '"old"' }),
  ]) {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Accept-Ranges"), "bytes");
    assert.equal((await response.arrayBuffer()).byteLength, 100);
  }
});

test("unsatisfiable ranges get 416 with the file size", async () => {
  const response = await get({ Range: "bytes=200-" });
  assert.equal(response.status, 416);
  assert.equal(response.headers.get("Content-Range"), "bytes */100");
});
