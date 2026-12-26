// SPDX-License-Identifier: GPL-3.0-or-later
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import worker from "../dist/server/index.js";
import { database } from "./dev.mjs";
const storage = new Map();
const env = {
  DB: database(":memory:"),
  ADMIN_EMAIL: "owner@example.org",
  BUCKET: {
    put(k, body, { httpMetadata }) {
      storage.set(k, { body, httpMetadata });
    },
    get(k) {
      return storage.get(k);
    },
  },
};
const origin = "https://school.example.org";
function client(path, init = {}, owner = true) {
  const headers = new Headers(init.headers);
  if (owner) headers.set("oai-authenticated-user-email", env.ADMIN_EMAIL);
  return worker.fetch(new Request(origin + path, { ...init, headers }), env);
}
function write(method, data) {
  return {
    method,
    body: JSON.stringify(data),
    headers: { "x-school": "1", origin, "content-type": "application/json" },
  };
}
test("All published resources are present", async () => {
  for (const path of [
    "/",
    "/admin",
    "/style.css",
    "/admin.css",
    "/admin.js",
    "/site.js",
    "/fredoka.woff2",
    "/nunito.woff2",
    "/motion.js",
    "/art/monster.webp",
    "/art/star.webp",
    "/art/butterfly.webp",
    "/art/bear.webp",
  ]) {
    const r = await client(path);
    assert.equal(r.status, 200, path);
    assert.ok((await r.arrayBuffer()).byteLength > 300);
  }
  const { data } = await (await client("/api/content")).json();
  for (const [, path] of JSON.stringify(data).matchAll(/"image":"([^"]+)"/g))
    assert.equal((await client(path)).status, 200);
});
test("Owner access, origin checks and form validation", async () => {
  for (const path of [
    "/api/admin/requests",
    "/api/admin/content",
    "/api/admin/upload",
  ])
    assert.equal((await client(path, write("PUT", {}), false)).status, 403);
  assert.equal((await client("/api/admin/requests", {}, false)).status, 403);
  const init = write("POST", {});
  init.headers.origin = "https://external.example.com";
  assert.equal((await client("/api/requests", init)).status, 403);
  assert.equal(
    (await client("/api/requests", write("POST", {}), false)).status,
    400,
  );
});
test("Uploads, saved revisions and conflicts", async () => {
  const body = readFileSync("public/art/star.webp");
  const image = await client("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "image/webp", "x-school": "1" },
    body,
  });
  const { url } = await image.json();
  assert.deepEqual(Buffer.from(await (await client(url)).arrayBuffer()), body);
  const page = await (await client("/api/content")).json();
  page.data.gallery.push({ title: "Star", image: url });
  assert.equal(
    (await client("/api/admin/content", write("PUT", page))).status,
    200,
  );
  assert.equal(
    (await client("/api/admin/content", write("PUT", page))).status,
    409,
  );
  assert.deepEqual(
    (await (await client("/api/content")).json()).data,
    page.data,
  );
  page.data.welcome.video = "javascript:bad";
  assert.equal(
    (await client("/api/admin/content", write("PUT", page))).status,
    400,
  );
});
async function dom(path, name) {
  const f = await (await client(path)).text();
  const ctx = new JSDOM(f, { url: origin + path, runScripts: "outside-only" });
  const { window: w } = ctx;
  w.HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.open = false;
    this.onclose?.();
  };
  w.fetch = (p, i) => client(p, i, path === "/admin");
  w.scrollTo = () => {};
  w.document.fonts = { ready: Promise.resolve() };
  w.eval(readFileSync("public/" + name + ".js", "utf8"));
  await wait();
  return (selector) => w.document.querySelector(selector);
}
const wait = () => new Promise((r) => setTimeout(r, 30));
test("Program details, enrollment, gallery and tour", async () => {
  const $ = await dom("/", "site");
  assert.equal($("h1").textContent, "Where Little Minds Grow Big Dreams");
  $(".learn").click();
  assert.equal($("#inside h2").textContent, "Playgroup");
  $("#apply").click();
  assert.equal($("#inside select").value, "Playgroup");
  for (const loc of ["#inside", ".tour"]) {
    const f = $(loc + " form");
    for (const [k, v] of Object.entries({
      name: "Test Parent",
      email: "test@example.org",
      phone: "1234567890",
    }))
      f.elements[k].value = v;
    f.requestSubmit();
    await wait();
    assert.match(f.textContent, /Thank you/);
  }
  $(".close").click();
  await wait();
  $("[data-gallery]").click();
  $(".gallery-nav button:last-child").click();
  assert.equal($("#inside h2").textContent, "Creative afternoons");
  const rows = await (await client("/api/admin/requests")).json();
  assert.deepEqual(
    rows.map((x) => x.kind),
    ["Tour", "Enrollment"],
  );
});
test("Editor saves content, refreshes public view and updates request status", async () => {
  const $ = await dom("/admin", "admin");
  $("#welcome").click();
  const input = $('[data-field="intro"]');
  input.value = "Our new introduction";
  input.oninput();
  $("#save").click();
  await wait();
  assert.match($("#notice").textContent, /Changes saved/);
  const school = await dom("/", "site");
  assert.equal(school("#intro").textContent, input.value);
  $("#requests").click();
  await wait();
  const status = $(".request select");
  status.value = "Contacted";
  await status.onchange();
  const rows = await (await client("/api/admin/requests")).json();
  assert.equal(rows[0].status, "Contacted");
});
