// SPDX-License-Identifier: GPL-3.0-or-later
const $ = (s) => document.querySelector(s),
  esc = (s) =>
    String(s)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const titles = {
  school: "School details",
  welcome: "Homepage",
  benefits: "Highlights",
  programs: "Programs",
  activities: "Activities",
  gallery: "Gallery",
  family: "App & tours",
};
const labels = {
  name: "School name",
  tagline: "Tagline",
  firstLine: "Headline · first line",
  secondLine: "Second line",
  yellow: "Yellow words",
  thirdLine: "Third line",
  pink: "Pink words",
  footer: "Footer message",
  intro: "Introduction",
  image: "Image",
  playStore: "Google Play URL",
  appStore: "App Store URL",
  video: "Video URL",
  tourTitle: "Tour form title",
  meals: "Service 1",
  transport: "Service 2",
  security: "Service 3",
  updates: "Service 4",
  detail: "Program details",
  age: "Age range",
};
const hints = {
  video:
    "Optional direct HTTPS video link. Leave blank to show the animated bus ride.",
  playStore: "Optional. Leave both app links blank to use email inquiries.",
  appStore: "Optional HTTPS link.",
  image: "Choose a PNG, JPG or WebP up to 5 MB.",
};
const save = $("#save"),
  editor = $("#editor");
let data,
  version,
  current = "school",
  requests = [],
  dirty = false,
  pending = 0;
async function api(path, method, body) {
  const res = await fetch("/api/" + path, {
    method,
    headers: {
      "X-School": "1",
      "Content-Type": body instanceof File ? body.type : "application/json",
    },
    body: body instanceof File ? body : JSON.stringify(body),
  });
  const payload = await res.json();
  if (!res.ok) throw Error(payload.error || "Could not save your changes.");
  return payload;
}
function message(t, err = false) {
  $("#notice").textContent = t;
  $("#notice").className = err ? "err" : "";
}
function update() {
  save.disabled = !dirty || !!pending;
}
function changed() {
  dirty = true;
  message("Unsaved changes");
  update();
}
window.onbeforeunload = (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
function field(k, v) {
  const label = labels[k] || k[0].toUpperCase() + k.slice(1),
    hint = hints[k] ? "<small>" + hints[k] + "</small>" : "";
  if (k === "image")
    return `<div class="preview full"><img src="${esc(v)}" alt=""><label>Replace image<input type="file" accept="image/png,image/jpeg,image/webp">${hint}</label></div>`;
  const big = ["intro", "detail", "description", "footer"].includes(k);
  return `<label class="${big || hints[k] ? "full" : ""}">${label}${big ? `<textarea data-field="${k}" maxlength="900">${esc(v)}</textarea>` : `<input data-field="${k}" type="${k === "email" ? "email" : hints[k] ? "url" : "text"}" value="${esc(v)}" maxlength="${hints[k] ? 900 : 160}">`}${hint}</label>`;
}
function section(key) {
  current = key;
  document
    .querySelectorAll("aside button")
    .forEach((b) => b.classList.toggle("active", b.id === key));
  $("h1").textContent = titles[key] || "Requests";
  save.hidden = key === "requests";
  message(dirty ? "Unsaved changes" : "");
  editor.replaceChildren();
  if (key === "requests") {
    inbox();
    return;
  }
  const rows = Array.isArray(data[key]) ? data[key] : [data[key]];
  rows.forEach((record, index) => {
    const el = document.createElement("section");
    el.className = "box";
    el.innerHTML =
      (key === "gallery" && rows.length > 1
        ? '<button class="delete">Remove</button>'
        : "") +
      (rows.length > 1 ? "<h3>" + esc(record.title) + "</h3>" : "") +
      '<div class="fields">' +
      Object.entries(record)
        .sort(([a], [b]) => Number(b === "image") - Number(a === "image"))
        .map(([k, v]) => field(k, v))
        .join("") +
      "</div>";
    el.querySelectorAll("[data-field]").forEach(
      (input) =>
        (input.oninput = () => {
          record[input.dataset.field] = input.value;
          changed();
        }),
    );
    const file = el.querySelector("[type=file]");
    if (file)
      file.onchange = async () => {
        const f = file.files[0];
        if (!f) return;
        if (f.size > 5000000) {
          message("Image is too large. Choose a file under 5 MB.", true);
          return;
        }
        pending++;
        update();
        file.disabled = true;
        message("Uploading…");
        try {
          record.image = (await api("admin/upload", "POST", f)).url;
          el.querySelector("img").src = record.image;
          changed();
        } catch (e) {
          message(e.message, true);
        } finally {
          pending--;
          file.disabled = false;
          update();
        }
      };
    const del = el.querySelector(".delete");
    if (del)
      del.onclick = () => {
        rows.splice(index, 1);
        section(key);
        changed();
      };
    editor.append(el);
  });
  if (key === "gallery" && rows.length < 20) {
    const add = document.createElement("button");
    add.textContent = "Add image";
    add.className = "btn blue";
    add.onclick = () => {
      rows.push({ title: "New photo", image: "/art/star.webp" });
      section(key);
      changed();
      editor.lastElementChild.scrollIntoView();
    };
    editor.append(add);
  }
}
function count() {
  $("#requests").textContent =
    "Requests (" + requests.filter((x) => x.status === "New").length + ")";
}
async function inbox() {
  try {
    requests = await api("admin/requests");
    count();
  } catch (e) {
    message(e.message, true);
    return;
  }
  if (current !== "requests") return;
  editor.innerHTML =
    '<select id="filter" aria-label="Request status"><option>All requests</option><option>New</option><option>Contacted</option><option>Closed</option></select><div id="list"></div>';
  function list() {
    const items = requests.filter(
      (r) =>
        $("#filter").selectedIndex === 0 || r.status === $("#filter").value,
    );
    $("#list").innerHTML =
      items
        .map(
          (r) =>
            `<section class="box request"><div><small>${esc(r.kind)} · ${new Date(r.created).toLocaleString()}</small><h3>${esc(r.name)}</h3>${esc(r.program)}<a href="mailto:${esc(r.email)}">${esc(r.email)}</a><a href="tel:${esc(r.phone)}">${esc(r.phone)}</a></div><select aria-label="Status for ${esc(r.name)}">${["New", "Contacted", "Closed"].map((s) => "<option " + (r.status === s ? "selected" : "") + ">" + s + "</option>").join("")}</select></section>`,
        )
        .join("") || '<div class="box">No requests here yet.</div>';
    document.querySelectorAll(".request select").forEach(
      (el, i) =>
        (el.onchange = async () => {
          const r = items[i];
          el.disabled = true;
          try {
            await api("admin/requests", "PATCH", {
              id: r.id,
              status: el.value,
            });
            r.status = el.value;
            count();
            if (current === "requests") list();
          } catch (e) {
            message(e.message, true);
            el.value = r.status;
            el.disabled = false;
          }
        }),
    );
  }
  $("#filter").onchange = list;
  list();
}
save.onclick = async () => {
  for (const [key, sectionData] of Object.entries(data)) {
    for (const row of Array.isArray(sectionData)
      ? sectionData
      : [sectionData]) {
      for (const [k, v] of Object.entries(row)) {
        if (
          (!hints[k] && !v.trim()) ||
          (k === "email" && !/^\S+@\S+\.\S+$/.test(v)) ||
          (hints[k] &&
            k !== "image" &&
            v &&
            (!v.startsWith("https://") || !URL.canParse(v)))
        ) {
          section(key);
          message("Please check " + (labels[k] || k) + " before saving.", true);
          return;
        }
      }
    }
  }
  const snapshot = JSON.stringify(data);
  pending++;
  update();
  message("Saving…");
  try {
    const result = await api("admin/content", "PUT", { data, version });
    version = result.version;
    dirty = snapshot !== JSON.stringify(data);
    message(
      dirty
        ? "Newer changes still need saving."
        : "Changes saved. Reload the website to see them.",
    );
  } catch (e) {
    message(e.message, true);
  } finally {
    pending--;
    update();
  }
};
async function start() {
  try {
    requests = await api("admin/requests");
    count();
    ({ data, version } = await api("content"));
    for (const [key, label] of Object.entries(titles)) {
      const b = document.createElement("button");
      b.textContent = label;
      b.id = key;
      b.onclick = () => {
        section(key);
        window.scrollTo(0, 0);
      };
      $("#sections").append(b);
    }
    $("#requests").onclick = () => {
      section("requests");
      window.scrollTo(0, 0);
    };
    section("school");
  } catch (e) {
    $("#panel").style.display = "block";
    $("aside").hidden = true;
    $(".tools").hidden = true;
    $("h1").textContent = "Owner access required";
    save.hidden = true;
    message(e.message, true);
    $("#notice").insertAdjacentHTML(
      "beforeend",
      ' <a href="/signin-with-chatgpt?return_to=/admin" target="_top">Sign in</a>',
    );
  }
}
start();
