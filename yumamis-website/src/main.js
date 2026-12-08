// Mobile menu
const menuBtn = document.querySelector(".menu-btn");
const nav = document.getElementById("nav");
if (menuBtn && nav) {
  menuBtn.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
    document.body.style.overflow = open ? "hidden" : "";
  });
}

// Click tracking (WhatsApp, phone, email, booking). Sent to GA4 when it is configured.
const track = (event, detail) => {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...detail });
  if (typeof window.gtag === "function") window.gtag("event", event, detail);
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-track]");
  if (el) track(el.dataset.track, { event_category: "lead", event_label: el.dataset.label || location.pathname, page_path: location.pathname });
});

// Filters (blog categories, work gallery)
const filters = document.querySelector(".filters");
if (filters) {
  filters.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const cat = b.dataset.cat;
    document.querySelectorAll(".posts .post, .works .work").forEach((f) => { f.hidden = cat !== "all" && f.dataset.cat !== cat; });
  });
}

// Lightbox for work photos
const box = document.querySelector("dialog.lightbox");
if (box) {
  const img = box.querySelector("img");
  const cap = box.querySelector("p");
  document.querySelectorAll("[data-full]").forEach((b) => b.addEventListener("click", () => {
    img.src = b.dataset.full; img.alt = b.dataset.alt; cap.textContent = b.dataset.alt;
    box.showModal();
  }));
  box.querySelector(".x").addEventListener("click", () => box.close());
  box.addEventListener("click", (e) => { if (e.target === box) box.close(); });
}

// YouTube videos load only when played (keeps pages fast)
document.querySelectorAll(".yt").forEach((y) => y.querySelector("button").addEventListener("click", () => {
  y.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${y.dataset.yt}?autoplay=1" title="Video" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
}));

// Booking and contact forms → WhatsApp (or email) with the details filled in
const params = new URLSearchParams(location.search);
document.querySelectorAll("form[data-wa]").forEach((form) => {
  const pre = (name, value) => {
    const el = form.elements[name];
    if (!el || !value) return;
    const opt = [...el.options].find((o) => o.text.toLowerCase() === value.toLowerCase());
    if (opt) el.value = opt.value || opt.text;
  };
  pre("service", params.get("service"));
  pre("area", params.get("area"));
  const date = form.elements.date;
  if (date) date.min = new Date().toISOString().slice(0, 10);

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const via = e.submitter && e.submitter.value === "email" ? "email" : "whatsapp";
    const f = new FormData(form);
    const v = (k) => String(f.get(k) || "").trim();
    const err = form.querySelector(".err");
    if (!v("name") || !v("phone") || !v("service") || !v("area")) {
      err.textContent = "Please enter your name, phone number, service and area.";
      return;
    }
    err.textContent = "";
    const lines = [
      "Hello Yumamis, I would like to book a service.",
      "",
      `Name: ${v("name")}`,
      `Phone: ${v("phone")}`,
      `Service: ${v("service")}`,
      `Area: ${v("area")}`,
      v("address") && `Estate / street: ${v("address")}`,
      v("property") && `Property: ${v("property")}`,
      v("rooms") && `Size: ${v("rooms")}`,
      v("date") && `Preferred date: ${new Date(v("date") + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}`,
      v("time") && `Preferred time: ${v("time")}`,
      v("details") && `Details: ${v("details")}`,
      "",
      via === "whatsapp" ? "(I can send photos of the space in this chat.)" : "",
    ].filter((l) => l !== false && l !== undefined);
    track(via === "whatsapp" ? "generate_lead" : "generate_lead_email", { form: form.id, service: v("service"), area: v("area") });
    const text = lines.join("\n");
    window.location.href = via === "whatsapp"
      ? `https://wa.me/${form.dataset.wa}?text=${encodeURIComponent(text)}`
      : `mailto:${form.dataset.email}?subject=${encodeURIComponent(`Booking request: ${v("service")} in ${v("area")}`)}&body=${encodeURIComponent(text)}`;
  });
});
