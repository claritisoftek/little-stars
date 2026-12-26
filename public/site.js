// SPDX-License-Identifier: GPL-3.0-or-later
const $ = (s) => document.querySelector(s),
  all = (s) => document.querySelectorAll(s);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const html = (s, v) => ($(s).innerHTML = v);
const arrow = '<svg><use href="#arrow"/></svg>';
const modal = $("#modal"),
  inside = $("#inside");
let clean = () => {},
  data;
function show(contents, wide = false) {
  clean();
  clean = () => {};
  modal.classList.toggle("wide", wide);
  inside.innerHTML = contents;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
$(".close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
modal.onclose = () => {
  clean();
  clean = () => {};
  inside.replaceChildren();
};
$("#menu").onclick = () =>
  $("#menu").setAttribute("aria-expanded", $("#nav").classList.toggle("open"));
$("#nav").onclick = () => {
  $("#nav").classList.remove("open");
  $("#menu").setAttribute("aria-expanded", "false");
};
function form(kind, program = "") {
  return `<form data-kind="${kind}"><input aria-label="Your name" autocomplete="name" name="name" placeholder="Your Name" required maxlength="120"><input type="email" name="email" aria-label="Your email" autocomplete="email" placeholder="Your Email" required maxlength="150"><input type="tel" name="phone" aria-label="Your phone" autocomplete="tel" placeholder="Your Phone" required maxlength="30">${kind === "Enrollment" ? `<select name="program" aria-label="Program" required><option value="">Choose a program</option>${data.programs.map((p) => `<option ${program === p.title ? "selected" : ""}>${esc(p.title)}</option>`).join("")}<option>Help me choose</option></select>` : ""}<div class="msg" role="alert"></div><button class="btn blue">${kind === "Tour" ? "Book Now" : "Request Enrollment"} ${arrow}</button></form>`;
}
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const el = e.target,
    kind = el.dataset.kind,
    btn = el.querySelector("button");
  btn.disabled = true;
  try {
    const res = await fetch("/api/requests", {
      method: "POST",
      headers: { "content-type": "application/json", "x-school": "1" },
      body: JSON.stringify({ kind, ...Object.fromEntries(new FormData(el)) }),
    });
    if (!res.ok) throw new Error((await res.json()).error);
    el.innerHTML = `<div role="status"><h3>Thank you!</h3><p>We received your ${kind.toLowerCase()} request. Our team will be in touch to confirm the details.</p></div>`;
  } catch (err) {
    el.querySelector(".msg").textContent = err.message;
    btn.disabled = false;
  }
});
function enroll(program) {
  show(
    `<h2>Enroll Now</h2><p>Share your details so we can help with admissions.</p>${form("Enrollment", program)}`,
  );
}
function details(i) {
  const p = data.programs[i];
  show(
    `<img src="${esc(p.image)}" alt=""><h2>${esc(p.title)}</h2><strong>${esc(p.age)}</strong><p>${esc(p.detail)}</p><button class="btn yellow" id="apply">Enroll Now ${arrow}</button>`,
  );
  $("#apply").onclick = () => enroll(p.title);
}
function slides(items, i = 0) {
  const p = items[i];
  show(
    `<img src="${esc(p.image)}" alt="${esc(p.title)}"><h2>${esc(p.title)}</h2>${p.description ? "<p>" + esc(p.description) + "</p>" : ""}${items.length > 1 ? `<div class="gallery-nav"><button>‹ Previous</button><span>${i + 1} / ${items.length}</span><button>Next ›</button></div>` : ""}`,
    true,
  );
  const step = (n) => slides(items, (i + items.length + n) % items.length);
  all(".gallery-nav button").forEach(
    (b, k) => (b.onclick = () => step(k ? 1 : -1)),
  );
  const keys = (e) => {
    if (e.key === "ArrowRight") step(1);
    if (e.key === "ArrowLeft") step(-1);
  };
  document.addEventListener("keydown", keys);
  clean = () => document.removeEventListener("keydown", keys);
}
function draw() {
  const { school: s, welcome: w, family: f } = data;
  document.title = s.name + " | " + s.tagline;
  all("[data-name]").forEach((e) => (e.textContent = s.name));
  all("[data-tag]").forEach((e) => (e.textContent = s.tagline));
  html(
    "h1",
    `<span>${esc(w.firstLine)}</span> <span>${esc(w.secondLine)} <em>${esc(w.yellow)}</em></span> <span>${esc(w.thirdLine)} <i>${esc(w.pink)}</i></span>`,
  );
  $("#intro").textContent = w.intro;
  $("#garden").src = w.image;
  html(
    ".features",
    data.benefits
      .map(
        (b, i) =>
          `<article><svg viewBox="0 0 86 75"><use href="#${["blocks", "safe", "teachers", "heart"][i]}"/></svg><h3>${esc(b.title)}</h3><p>${esc(b.description)}</p></article>`,
      )
      .join(""),
  );
  html(
    ".programs",
    data.programs
      .map(
        (p) =>
          `<article><img src="${esc(p.image)}" alt=""><h3>${esc(p.title)}</h3><span>( ${esc(p.age)} )</span><p>${esc(p.description)}</p><button class="learn" aria-label="Learn more about ${esc(p.title)}">Learn More ${arrow}</button></article>`,
      )
      .join(""),
  );
  html(
    ".activities",
    data.activities
      .map(
        (a) =>
          `<button><img src="${esc(a.image)}" alt="">${esc(a.title)}</button>`,
      )
      .join(""),
  );
  html(
    ".app",
    `<h2>${esc(f.title)}<br><i>${esc(f.highlight)}</i></h2><p>${esc(f.description)}</p>${f.playStore ? '<a class="btn blue" href="' + esc(f.playStore) + '">Google Play</a> ' : ""}${f.appStore ? '<a class="btn blue" href="' + esc(f.appStore) + '">App Store</a>' : ""}${!f.playStore && !f.appStore ? '<a class="btn blue" href="mailto:' + esc(s.email) + '?subject=Parent%20app%20access">Ask About the App</a>' : ""}`,
  );
  html(
    ".tour",
    `<img src="/art/star.webp" alt=""><h2>${esc(f.tourTitle)}</h2>${form("Tour")}`,
  );
  html(
    ".amenities",
    [f.meals, f.transport, f.security, f.updates]
      .map(
        (a, i) =>
          `<div><span>${["🍎", "🚌", "📹", "🔔"][i]}</span>${esc(a)}</div>`,
      )
      .join(""),
  );
  $("#footerCopy").textContent = s.footer;
  html(
    "#info",
    `<h3>Contact Us</h3><a href="tel:${esc(s.phone)}">${esc(s.phone)}</a><a href="mailto:${esc(s.email)}">${esc(s.email)}</a><p>${esc(s.address)}</p>`,
  );
  $(".copyright").textContent =
    "© " +
    new Date().getFullYear() +
    " " +
    s.name +
    " " +
    s.tagline +
    ". All rights reserved.";
  all("[data-enroll]").forEach((el) => (el.onclick = () => enroll()));
  all("[data-gallery]").forEach(
    (el) => (el.onclick = () => slides(data.gallery)),
  );
  all(".learn").forEach((el, i) => (el.onclick = () => details(i)));
  all(".activities button").forEach(
    (el, i) => (el.onclick = () => slides(data.activities, i)),
  );
  $("#viewAll").onclick = () => slides(data.activities);
  const motion = import("/motion.js");
  motion.then((m) => m.stars($(".starfield"))).catch(() => {});
  $("#watch").onclick = async () => {
    if (w.video) {
      show(
        `<div class="film"><video autoplay controls playsinline src="${esc(w.video)}"></video></div>`,
        true,
      );
      return;
    }
    show(
      '<div class="film"></div><div class="controls"><button>Pause</button><input type="range" min="0" max="24" step=".05" value="0" aria-label="Playback"><span>0:24</span></div>',
      true,
    );
    const host = $(".film");
    try {
      const m = await motion;
      if (host.isConnected) clean = m.movie(host, $(".controls"));
    } catch {
      slides(data.gallery);
    }
  };
  const fit = () => {
    for (const el of all("h1 span")) {
      el.style.fontSize = "";
      if (el.scrollWidth > el.clientWidth)
        el.style.fontSize = el.clientWidth / el.scrollWidth + "em";
    }
  };
  document.fonts.ready.then(fit);
  window.addEventListener("resize", fit);
  if (
    ["#programs", "#about", "#contact", "#activities"].includes(location.hash)
  )
    $(location.hash).scrollIntoView();
}
fetch("/api/content")
  .then((r) => r.json())
  .then((payload) => {
    data = payload.data;
    draw();
  })
  .catch(() => {
    $("#intro").textContent = "Please reload to see the school information.";
  });
