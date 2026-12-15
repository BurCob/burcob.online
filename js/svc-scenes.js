/* burcob · живі сцени на сторінках послуг. GSAP — той самий чанк, що й на головній. */
import { b as gsap } from "./chunks/chunk-LV27MEBS.js";
import { mountEngine } from "./svc-scene/engine.js?v=180";

const V = new URL(import.meta.url).search;
const hosts = [...document.querySelectorAll("[data-svc-scene]")];
const items = [];

async function mountOne(item) {
  const m = item.mod;
  item.api = m.def ? mountEngine(item.host, m.def, gsap) : m.mount(item.host, gsap);
}

(async () => {
  for (const host of hosts) {
    const slug = host.getAttribute("data-svc-scene");
    if (!/^[a-z]+$/.test(slug)) continue;
    try {
      const mod = await import("./svc-scene/" + (document.documentElement.lang === "en" ? "en/" : "") + slug + ".js" + V);
      const item = { host, mod, api: null };
      items.push(item);
      await mountOne(item);
    } catch (e) {
      host.closest(".sp-scene") && (host.closest(".sp-scene").hidden = true);
    }
  }
  window.__svcs = items[0] && items[0].api;
})();

// тумблер «анімація вимк.» → перебудувати (статичний кадр або знову рух)
let off = document.documentElement.classList.contains("anim-off");
new MutationObserver(() => {
  const now = document.documentElement.classList.contains("anim-off");
  if (now === off) return;
  off = now;
  items.forEach((it) => { it.api && it.api.destroy(); mountOne(it); window.__svcs = items[0].api; });
}).observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
