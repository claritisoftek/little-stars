// SPDX-License-Identifier: GPL-3.0-or-later
import { initial } from "./content.js";
const json = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const error = (msg, status = 400) => json({ error: msg }, status);
function valid(value, template, key = "") {
  if (Array.isArray(template))
    return (
      Array.isArray(value) &&
      value.length >= 1 &&
      value.length <= 20 &&
      (key === "gallery" || value.length === template.length) &&
      value.every((i) => valid(i, template[0]))
    );
  if (typeof template === "object")
    return (
      value &&
      typeof value === "object" &&
      Object.keys(template).length === Object.keys(value).length &&
      Object.keys(template).every((k) => valid(value[k], template[k], k))
    );
  if (
    typeof value !== "string" ||
    value.length > 900 ||
    (!value.trim() && template)
  )
    return false;
  if (key === "image")
    return /^\/(art\/[a-z]+\.webp|media\/[a-f0-9-]{36})$/.test(value);
  if (["video", "appStore", "playStore"].includes(key) && value)
    return /^https:\/\/[^\s]+$/.test(value) && URL.canParse(value);
  return key !== "email" || /^\S+@\S+\.\S+$/.test(value);
}
const imageTypes = ["image/webp", "image/png", "image/jpeg"];
export async function handle(request, env, asset) {
  try {
    const { pathname: path, origin } = new URL(request.url),
      method = request.method,
      db = env.DB;
    if (
      method !== "GET" &&
      (request.headers.get("x-school") !== "1" ||
        (request.headers.get("origin") &&
          request.headers.get("origin") !== origin))
    )
      return error("Invalid request", 403);
    if (path === "/api/content" && method === "GET") {
      const row = await db
        .prepare("SELECT version,body FROM content WHERE id=1")
        .first();
      return json(
        row
          ? { version: row.version, data: JSON.parse(row.body) }
          : { version: 0, data: initial },
      );
    }
    if (path === "/api/requests" && method === "POST") {
      if (Number(request.headers.get("content-length")) > 5000)
        return error("Request too long");
      const { kind, name, email, phone, program = "" } = await request.json();
      if (
        !["Enrollment", "Tour"].includes(kind) ||
        ![name, email, phone, program].every(
          (i) => typeof i === "string" && i.length < 180,
        ) ||
        !name.trim() ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        !/^[+()\d .-]{6,30}$/.test(phone) ||
        phone.replace(/\D/g, "").length < 6
      )
        return error("Please check your name, email and phone number.");
      await db
        .prepare("INSERT INTO requests VALUES (?,?,?,?,?,?,?, 'New')")
        .bind(
          crypto.randomUUID(),
          new Date().toISOString(),
          kind,
          name.trim(),
          email,
          phone,
          program,
        )
        .run();
      return json({ ok: true }, 201);
    }
    if (path.startsWith("/media/") && method === "GET") {
      const obj = await env.BUCKET.get(path.slice(7));
      return obj
        ? new Response(obj.body, {
            headers: {
              "Content-Type": obj.httpMetadata.contentType,
              "X-Content-Type-Options": "nosniff",
              "Cache-Control": "public,max-age=31536000,immutable",
            },
          })
        : error("Missing image", 404);
    }
    if (path.startsWith("/api/admin")) {
      const user = request.headers.get("oai-authenticated-user-email");
      if (!user || user.toLowerCase() !== env.ADMIN_EMAIL?.toLowerCase())
        return error(
          "Sign in with the site owner account to edit this school.",
          403,
        );
      if (path === "/api/admin/requests" && method === "GET")
        return json(
          (
            await db
              .prepare("SELECT * FROM requests ORDER BY created DESC")
              .all()
          ).results,
        );
      if (path === "/api/admin/requests" && method === "PATCH") {
        const { id, status } = await request.json();
        if (!["New", "Contacted", "Closed"].includes(status))
          return error("Invalid status");
        await db
          .prepare("UPDATE requests SET status=? WHERE id=?")
          .bind(status, id)
          .run();
        return json({ ok: true });
      }
      if (path === "/api/admin/content" && method === "PUT") {
        const { version, data } = await request.json();
        if (!valid(data, initial) || !Number.isInteger(version))
          return error("Check all fields and website links before saving.");
        const result = await db
          .prepare(
            "INSERT INTO content VALUES (1,1,?) ON CONFLICT(id) DO UPDATE SET version=content.version+1, body=excluded.body WHERE content.version=?",
          )
          .bind(JSON.stringify(data), version)
          .run();
        return result.meta.changes
          ? json({ version: version + 1 })
          : error(
              "A newer version was saved. Reload to see those changes.",
              409,
            );
      }
      if (path === "/api/admin/upload" && method === "POST") {
        const contentType = request.headers.get("content-type"),
          size = +request.headers.get("content-length");
        if (!imageTypes.includes(contentType) || size > 5000000)
          return error("Choose a PNG, JPG or WebP under 5 MB.");
        const bytes = await request.arrayBuffer(),
          id = crypto.randomUUID();
        if (!bytes.byteLength || bytes.byteLength > 5000000)
          return error("Image must be under 5 MB.");
        await env.BUCKET.put(id, bytes, { httpMetadata: { contentType } });
        return json({ url: "/media/" + id });
      }
    }
    if (method === "GET")
      return await asset(
        path === "/"
          ? "/index.html"
          : path === "/admin" || path === "/admin/"
            ? "/admin.html"
            : path,
      );
    return error("Not found", 404);
  } catch (e) {
    return e instanceof SyntaxError
      ? error("Invalid data")
      : error("Unable to complete this request. Please try again.", 500);
  }
}
