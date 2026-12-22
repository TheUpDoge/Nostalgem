// Cabinet, menu, guide and tuning sound travel together. Picture filters, shape
// and audio preferences remain independent so changing decades is reversible.
export const ERAS = [
  { id: "original", name: "Original", mark: "NG", color: "#ff71ce", model: "NostalGem", detail: "The original full-screen set", frequency: 3200, speed: 1 },
  { id: "walnut", name: "1970s · Walnut", mark: "74", color: "#f4b964", model: "Color Deluxe", detail: "Woodgrain, rotary tuning and warm brass", frequency: 1250, speed: 1.15 },
  { id: "silver", name: "1980s · Hi-Fi", mark: "86", color: "#8beffe", model: "Stereo Vision", detail: "Brushed aluminum and a green VFD", frequency: 2450, speed: 0.95 },
  { id: "cable", name: "1990s · Cable", mark: "94", color: "#ffe546", model: "Cable 94", detail: "Blue listings grid and a red LED readout", frequency: 4100, speed: 0.7 },
  { id: "orbit", name: "2000s · Satellite", mark: "02", color: "#93ddff", model: "Orbit Digital", detail: "Silver receiver and a widescreen blue guide", frequency: 5400, speed: 0.4 },
  { id: "neon", name: "Neon Nights", mark: "FM", color: "#ff67bc", model: "Neon Nights", detail: "Hot pink, ice blue and violet glass", frequency: 3600, speed: 0.8 },
  { id: "sodium", name: "Sodium", mark: "AM", color: "#ffb64a", model: "Sodium Line", detail: "Amber phosphor and black steel", frequency: 950, speed: 1 },
];

export function eraById(id) {
  return ERAS.find(function (e) { return e.id === id; }) || ERAS[0];
}

export function installSet(tv, settings, effects, action) {
  const cabinet = tv.querySelector(".cabinet");
  const display = cabinet.querySelector(".dial-number");
  const model = cabinet.querySelector(".set-model");
  function apply() {
    const era = eraById(settings.era);
    const framed = era.id !== "original" && settings.cabinet !== false;
    tv.setAttribute("data-era", era.id);
    tv.classList.toggle("framed", framed);
    cabinet.hidden = !framed;
    model.textContent = era.model;
    effects.frequency = era.frequency;
    effects.speed = era.speed;
  }
  cabinet.addEventListener("click", function (event) {
    event.stopPropagation();
    const key = event.target.closest("[data-set]");
    if (key) action(key.getAttribute("data-set"));
  });
  apply();
  return {
    apply: apply,
    tune: function (label, number) {
      display.textContent = label;
      cabinet.style.setProperty("--rotation", (number * 30 % 360) + "deg");
    },
  };
}

export function eraPage(settings, change) {
  return {
    title: "Television eras",
    place: "eras",
    sub: function () { return eraById(settings.era).detail; },
    items: function () {
      const list = ERAS.map(function (e) {
        return {
          label: e.name, swatch: e.color,
          value: eraById(settings.era) === e ? "✓ On" : e.mark,
          ok: function () { settings.era = e.id; change(); },
        };
      });
      if (eraById(settings.era).id !== "original") {
        const toggle = function () { settings.cabinet = settings.cabinet === false; change(); };
        list.push({
          label: "Cabinet", cycle: true,
          value: settings.cabinet === false ? "Off" : "On",
          left: toggle, right: toggle, ok: toggle,
        });
      }
      list.push({ label: "Watch TV", value: "▶", ok: function () { return "close"; } });
      return list;
    },
  };
}
