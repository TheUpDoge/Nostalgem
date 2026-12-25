// Picture filters, like an emulator's video filters: black and white, Sin City color-pop, color tints,
// VHS, Game Boy, 8-bit, night vision, thermal, ASCII and more.
//
// They're CSS and SVG filters, drawn by the browser on top of the picture, so they work the same on
// Archive programs and on YouTube's player. Nothing reads the video's pixels: the Archive and YouTube
// don't allow that for a page like this one, and SVG filters don't need it.
//
// A look is { id, name, group } plus one of:
//   css     a CSS filter list ("grayscale(1) contrast(1.2)")
//   svg     true: an SVG filter, #ng-look-<id>, made by looksSvg()
//   canvas  "pixel" | "8bit" | "gameboy" | "ascii" | "glass": drawn by fxcanvas.js instead. These were
//           far too slow as SVG filters; there the video is drawn small onto a canvas and the graphics chip
//           scales it up. ascii: "green" | "color" | "matrix" | "666"; rain: Matrix rain on top.
// and optionally overlay: an extra layer drawn over the picture (scanline roll, grain), see app.css.
//
// YouTube's player is another site's page inside ours, and browsers won't run SVG filters over another
// site's page. So an SVG look also has yt: a CSS-only version for YouTube channels. The Sin City looks
// can't keep one color with CSS alone, so YouTube gets their hard black and white; ASCII on YouTube is
// the picture seen through a mask of characters (ytMask).

const LUM = ".2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  .2126 .7152 .0722 0 0  0 0 0 1 0";

export const LOOKS = [
  { id: "off", name: "Off", group: "Original" },

  { id: "bw", name: "Black & white", group: "Classic", css: "grayscale(1) contrast(1.15)" },
  { id: "noir", name: "Hard noir", group: "Classic", css: "grayscale(1) contrast(1.7) brightness(0.92)" },
  { id: "sepia", name: "Sepia", group: "Classic", css: "sepia(0.9) contrast(1.08) brightness(0.96)" },
  { id: "faded", name: "Faded film", group: "Classic", css: "sepia(0.25) saturate(0.7) contrast(0.88) brightness(1.06)" },
  { id: "techni", name: "Technicolor", group: "Classic", css: "saturate(1.9) contrast(1.15)" },
  // Color for black-and-white films: each shade of gray gets the color it most often is — cool shadows,
  // skin in the middle, warm light — the way 1980s TV colorized old movies.
  { id: "colorize", name: "Colorized", group: "Classic", svg: true, yt: "sepia(0.55) saturate(1.7) hue-rotate(-12deg) contrast(1.05)" },
  { id: "colorize-80s", name: "Colorized · 80s TV", group: "Classic", svg: true, yt: "sepia(0.7) saturate(2.4) hue-rotate(-18deg) contrast(1.1)" },
  { id: "twostrip", name: "Two-strip color", group: "Classic", svg: true, yt: "sepia(0.6) saturate(2) hue-rotate(-25deg) contrast(1.1)" },

  { id: "pop-red", name: "Sin City · red", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },
  { id: "pop-blue", name: "Sin City · blue", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },
  { id: "pop-green", name: "Sin City · green", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },
  { id: "pop-yellow", name: "Sin City · yellow", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },
  { id: "pop-purple", name: "Sin City · purple", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },
  { id: "pop-cyan", name: "Sin City · cyan", group: "Sin City", svg: true, yt: "grayscale(1) contrast(1.6) brightness(0.95)" },

  { id: "tint-red", name: "Red", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(-50deg) saturate(5) contrast(1.1)" },
  { id: "tint-blue", name: "Blue", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(180deg) saturate(4)" },
  { id: "tint-green", name: "Green phosphor", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(4)" },
  { id: "tint-yellow", name: "Yellow", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(15deg) saturate(5)" },
  { id: "tint-purple", name: "Purple", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(230deg) saturate(3.5)" },
  { id: "tint-amber", name: "Amber monitor", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(-10deg) saturate(3.5)" },
  { id: "tint-cyan", name: "Cyan", group: "Tints", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(140deg) saturate(4)" },

  { id: "vhs", name: "VHS tape", group: "Retro & emulator", svg: true, yt: "saturate(1.4) contrast(1.08) brightness(1.04) blur(0.7px)", overlay: "vhs" },
  { id: "gameboy", name: "Game Boy", group: "Retro & emulator", canvas: "gameboy", yt: "grayscale(1) sepia(1) hue-rotate(45deg) saturate(2.2) contrast(1.4) brightness(0.9)", ytOverlay: "pixgrid" },
  { id: "8bit", name: "8-bit", group: "Retro & emulator", canvas: "8bit", yt: "saturate(1.8) contrast(1.35)", ytOverlay: "pixgrid" },
  { id: "pixel", name: "Low-res pixels", group: "Retro & emulator", canvas: "pixel", yt: "contrast(1.1)", ytOverlay: "pixgrid" },
  { id: "ascii", name: "ASCII", group: "Retro & emulator", canvas: "ascii", ascii: "green", yt: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(5) contrast(1.6) brightness(1.25)", ytMask: true },
  { id: "ascii-color", name: "ASCII · color", group: "Retro & emulator", canvas: "ascii", ascii: "color", yt: "saturate(1.6) contrast(1.5) brightness(1.25)", ytMask: true },
  { id: "ascii-matrix", name: "ASCII · Matrix rain", group: "Retro & emulator", canvas: "ascii", ascii: "matrix", rain: true, yt: "grayscale(1) sepia(1) hue-rotate(70deg) saturate(6) contrast(1.7) brightness(1.1)", ytMask: true },

  { id: "vapor", name: "Vaporwave", group: "Wild", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(260deg) saturate(3.5) contrast(1.15)" },
  { id: "outrun", name: "Outrun sunset", group: "Wild", svg: true, yt: "sepia(0.5) hue-rotate(-35deg) saturate(2.5) contrast(1.2)" },
  { id: "thermal", name: "Thermal camera", group: "Wild", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(-30deg) saturate(6) contrast(1.35) brightness(1.1)" },
  { id: "nightvision", name: "Night vision", group: "Wild", svg: true, yt: "grayscale(1) sepia(1) hue-rotate(75deg) saturate(5) brightness(1.35) contrast(1.15)", overlay: "grain" },
  { id: "dream", name: "Dreamy glow", group: "Wild", svg: true, yt: "saturate(1.4) brightness(1.08) contrast(0.92) blur(0.8px)" },
  { id: "negative", name: "Negative", group: "Wild", css: "invert(1)" },

  // Channel 666's and channel 111's own looks, for any channel.
  { id: "ascii-666", name: "ASCII · 666", group: "Heaven & hell", canvas: "ascii", ascii: "666", yt: "grayscale(1) sepia(1) hue-rotate(-50deg) saturate(6) contrast(1.7) brightness(0.95)", ytMask: true },
  { id: "glass", name: "Stained glass", group: "Heaven & hell", canvas: "glass", yt: "saturate(2.2) contrast(1.25) brightness(1.08)" },
];

export function lookById(id) {
  for (let i = 0; i < LOOKS.length; i++) if (LOOKS[i].id === id) return LOOKS[i];
  return LOOKS[0];
}

// The look after (dir 1) or before (dir -1) this one, wrapping around.
export function nextLook(id, dir) {
  let i = 0;
  for (let k = 0; k < LOOKS.length; k++) if (LOOKS[k].id === id) i = k;
  return LOOKS[(i + (dir || 1) + LOOKS.length) % LOOKS.length];
}

// The CSS filter value for a look; "" for Off and for the canvas looks (they draw their own picture).
export function lookCss(look) {
  if (!look || look.id === "off" || look.canvas) return "";
  if (look.css) return look.css;
  return "url(#ng-look-" + look.id + ")";
}

// Looks that can go on top of another (Menu ▸ Mix with): the color ones. ASCII mixed with Vaporwave
// draws vaporwave characters; Game Boy mixed with Hard noir, a grayscale Game Boy.
export function mixable(look) {
  return !!look && look.id !== "off" && !look.canvas && !look.overlay;
}

// The same look for YouTube's player: CSS filter functions only.
export function lookYtCss(look) {
  if (!look || look.id === "off") return "";
  return look.yt || look.css || "";
}

// ASCII on YouTube: a tile of characters to see the picture through. Returns { url, size } for CSS.
export function asciiMask(height) {
  const cell = Math.max(8, Math.round(Math.max(240, height || 720) / 64));
  const rows = ["@#%*+=", "-:.@%#", "*+=-:.", "#@*%=+"];
  let text = "";
  rows.forEach(function (row, r) {
    for (let c = 0; c < row.length; c++) {
      text +=
        "<text x='" +
        (c * cell + cell / 2) +
        "' y='" +
        (r * cell + cell * 0.54) +
        "' dominant-baseline='middle' text-anchor='middle'>" +
        row.charAt(c) +
        "</text>";
    }
  });
  const w = cell * rows[0].length;
  const h = cell * rows.length;
  const svg =
    "<svg xmlns='http://www.w3.org/2000/svg' width='" +
    w +
    "' height='" +
    h +
    "' font-family='monospace' font-weight='700' font-size='" +
    Math.round(cell * 1.1) +
    "' fill='#fff'>" +
    text +
    "</svg>";
  return { url: 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")', size: w + "px " + h + "px" };
}

// ---------- the SVG filters ----------

function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
function num(v) {
  return String(Math.round(v * 1000) / 1000);
}

// Maps brightness onto a palette, dark to light: tints, vaporwave, thermal. discrete: hard steps.
function paletteFuncs(stops, discrete) {
  const cols = stops.map(rgb);
  const type = discrete ? "discrete" : "table";
  const ch = function (c, i) {
    return (
      "<feFunc" +
      c +
      ' type="' +
      type +
      '" tableValues="' +
      cols
        .map(function (x) {
          return num(x[i]);
        })
        .join(" ") +
      '"/>'
    );
  };
  return "<feComponentTransfer>" + ch("R", 0) + ch("G", 1) + ch("B", 2) + "</feComponentTransfer>";
}

function filter(id, body) {
  return '<filter id="ng-look-' + id + '" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">' + body + "</filter>";
}

function gradientMap(id, stops, before) {
  return filter(id, '<feColorMatrix type="matrix" values="' + LUM + '"/>' + (before || "") + paletteFuncs(stops));
}

// Sin City: black and white with hard contrast, and one color left in. Each color is a window of hues
// (degrees on the color wheel: red 0, yellow 60, green 120, cyan 180, blue 240, purple 300), and its two
// masks are its two edges. A mask is an alpha row (r g b a offset) that is zero on the gray axis and
// along its edge's hue, and grows toward the window's middle and with how colorful the pixel is. A pixel
// keeps its color by both masks at once (the two alphas multiply), so a color fades out softly toward
// either edge, and a muted one is kept weaker but still kept, instead of falling off a cliff.
//   [low edge, middle, high edge]
export const POP_WINDOWS = {
  red: [-26, 0, 22], // orange (30) is out
  blue: [196, 232, 268],
  green: [76, 112, 160], // yellowish foliage in; lime (90) is green
  yellow: [32, 50, 76], // golden and muted yellows and sand in late light; orange (30) and lime (90) out
  purple: [252, 284, 328], // violet in
  cyan: [158, 182, 204],
};
const POP_GAIN = 6; // how fast a mask fills as the color gets stronger
const POP_FLOOR = 0.08; // below this much color, a pixel stays gray (grain, compression)

// The most colorful sRGB color of a hue: the color wheel's hexagon.
function hueColor(h) {
  const x = (((h % 360) + 360) % 360) / 60;
  const f = x - Math.floor(x);
  return [[1, f, 0], [1 - f, 1, 0], [0, 1, f], [0, 1 - f, 1], [f, 0, 1], [1, 0, 1 - f]][Math.floor(x) % 6];
}
// The alpha row that is zero along the gray axis and the edge's hue, and 1 at the middle hue at full color.
function popMask(edge, middle) {
  const e = hueColor(edge);
  // Across the plane through gray (1,1,1) and the edge color: (1,1,1) x e.
  const w = [e[2] - e[1], e[0] - e[2], e[1] - e[0]];
  const m = hueColor(middle);
  const k = POP_GAIN / (w[0] * m[0] + w[1] * m[1] + w[2] * m[2]);
  const n = function (v) {
    return String(Math.round(v * 1000) / 1000);
  };
  return [n(w[0] * k), n(w[1] * k), n(w[2] * k), "0", n(-POP_FLOOR * POP_GAIN)].join(" ");
}
const POP = {};
Object.keys(POP_WINDOWS).forEach(function (c) {
  const w = POP_WINDOWS[c];
  POP[c] = [popMask(w[0], w[1]), popMask(w[2], w[1])];
});
export { POP };

// How much of a color a Sin City look keeps at one pixel (r, g, b from 0 to 1): 0 is gray, 1 is all of it.
// The same sum the filter does, for the tests.
export function popStrength(color, rgb) {
  const a = function (row) {
    const v = row.split(" ").map(Number);
    return Math.max(0, Math.min(1, v[0] * rgb[0] + v[1] * rgb[1] + v[2] * rgb[2] + v[4]));
  };
  return POP[color] ? a(POP[color][0]) * a(POP[color][1]) : 0;
}
const POP_ORDER = ["red", "blue", "green", "yellow", "purple", "cyan"];

// The Sin City color a look keeps ("red" for pop-red), or "".
export function popColor(look) {
  const m = look && /^pop-([a-z]+)$/.exec(look.id);
  return m && POP[m[1]] ? m[1] : "";
}

// Two Sin City looks together keep both colors (one filter for the pair, ng-look-pop-red-blue): run one
// after the other, the second would turn the first one's color gray.
function popId(colors) {
  return (
    "pop-" +
    colors
      .slice()
      .sort(function (a, b) {
        return POP_ORDER.indexOf(a) - POP_ORDER.indexOf(b);
      })
      .join("-")
  );
}

function popFilter(colors) {
  // Saturate the source in the first edge matrix (SVG saturate 1.8). The second
  // edge contributes only alpha. One composite multiplies the two masks.
  const saturated = "1.6296 -.572 -.0576 0 0  -.1704 1.228 -.0576 0 0  -.1704 -.572 1.7424 0 0  ";
  const alphaOnly = "0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  ";
  const mask = function (rgb, row, name) {
    return '<feColorMatrix in="SourceGraphic" type="matrix" values="' + rgb + row + '" result="' + name + '"/>';
  };
  let keep = "";
  let merge = '<feMergeNode in="noir"/>';
  colors.forEach(function (color, i) {
    const m = POP[color];
    const k = "k" + i;
    keep +=
      mask(saturated, m[0], k + "a") +
      mask(alphaOnly, m[1], k + "b") +
      '<feComposite in="' + k + 'a" in2="' + k + 'b" operator="in" result="' + k + '"/>';
    merge += '<feMergeNode in="' + k + '"/>';
  });
  // Luminance × 1.5 − 0.22 in one pass, shared by both colors.
  const noir = ".3189 1.0728 .1083 0 -.22  ";
  return filter(
    popId(colors),
    '<feColorMatrix in="SourceGraphic" type="matrix" values="' + noir.repeat(3) + '0 0 0 1 0" result="noir"/>' +
      keep +
      "<feMerge>" +
      merge +
      "</feMerge>"
  );
}

// The CSS filter for a look with another mixed on top (mix may be null). Two Sin City looks share one
// filter that keeps both colors.
export function comboCss(look, mix) {
  const a = popColor(look);
  const b = popColor(mix);
  if (a && b && a !== b) return "url(#ng-look-" + popId([a, b]) + ")";
  return [lookCss(look), mix ? lookCss(mix) : ""]
    .filter(function (x) {
      return !!x;
    })
    .join(" ");
}

// The canvas looks' color steps, run while the small picture is drawn (fxcanvas.js, ctx.filter):
// Game Boy's four greens, 8-bit's posterized colors, and ASCII's brightness bands (alpha = 1 where a
// cell's brightness falls in band k of ASCII_BANDS + 1; band 0 stays blank).
export const ASCII_BANDS = 6;
function bandFilter(k) {
  const table = [];
  for (let j = 0; j <= ASCII_BANDS; j++) table.push(j === k ? 1 : 0);
  return (
    '<filter id="ng-band-' +
    k +
    '" color-interpolation-filters="sRGB">' +
    '<feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .2126 .7152 .0722 0 0"/>' +
    '<feComponentTransfer><feFuncA type="gamma" amplitude="1" exponent="0.75" offset="0"/></feComponentTransfer>' +
    '<feComponentTransfer><feFuncA type="discrete" tableValues="' +
    table.join(" ") +
    '"/></feComponentTransfer></filter>'
  );
}

// opts.height: the picture's height in CSS pixels, so the pixel and ASCII cells scale with the screen.
export function looksSvg(opts) {
  void opts;
  const defs = [];
  // Every Sin City color alone, and every pair of them.
  POP_ORDER.forEach(function (a, i) {
    defs.push(popFilter([a]));
    for (let j = i + 1; j < POP_ORDER.length; j++) defs.push(popFilter([a, POP_ORDER[j]]));
  });
  defs.push(
    gradientMap("colorize", ["#0b0f17", "#23303f", "#4f5a4c", "#9a7660", "#d2a487", "#ead2b8", "#fbf6ec"]),
    gradientMap("colorize-80s", ["#0a0a1a", "#1d2f5c", "#3d6b4a", "#b06a4e", "#e7a07c", "#f6d9b0", "#fffaf0"]),
    gradientMap("twostrip", ["#080a0b", "#123c3b", "#2f6b66", "#c0623f", "#f0a47e", "#fde6d0"]),
    gradientMap("tint-red", ["#0a0000", "#6e0000", "#ff2a2a", "#ffe0e0"]),
    gradientMap("tint-blue", ["#00040f", "#0b2f7a", "#3ea0ff", "#e0f1ff"]),
    gradientMap("tint-green", ["#000800", "#0a5c14", "#4dff6a", "#d8ffd8"]),
    gradientMap("tint-yellow", ["#0a0800", "#6b5a00", "#ffe600", "#fffbe0"]),
    gradientMap("tint-purple", ["#07000f", "#3d0a6b", "#b967ff", "#f3e6ff"]),
    gradientMap("tint-amber", ["#0a0400", "#7a3f00", "#ffb000", "#fff1c9"]),
    gradientMap("tint-cyan", ["#000a0c", "#004f5c", "#05d9e8", "#e0fdff"]),
    gradientMap("vapor", ["#14001f", "#5a00a8", "#ff2ec4", "#ff9de2", "#7ff9ff"]),
    gradientMap("outrun", ["#090019", "#3d0080", "#ff2a6d", "#ff8c42", "#ffe066"]),
    gradientMap("thermal", ["#000010", "#2a0a6e", "#a3007a", "#ff3d00", "#ffb300", "#fffbe0"]),
    gradientMap(
      "nightvision",
      ["#000a00", "#0b4d12", "#32ff5a", "#e6ffe6"],
      '<feComponentTransfer><feFuncR type="gamma" amplitude="1.12" exponent="0.8" offset="0"/><feFuncG type="gamma" amplitude="1.12" exponent="0.8" offset="0"/><feFuncB type="gamma" amplitude="1.12" exponent="0.8" offset="0"/></feComponentTransfer>'
    ),
    filter(
      "vhs",
      '<feColorMatrix in="SourceGraphic" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/>' +
        '<feOffset in="r" dx="3" result="r2"/>' +
        '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="g"/>' +
        '<feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="b"/>' +
        '<feOffset in="b" dx="-3" result="b2"/>' +
        '<feBlend in="r2" in2="g" mode="screen" result="rg"/>' +
        '<feBlend in="rg" in2="b2" mode="screen"/>' +
        '<feGaussianBlur stdDeviation="1.2 0.3"/>' +
        '<feColorMatrix type="saturate" values="1.35"/>' +
        '<feComponentTransfer><feFuncR type="linear" slope="0.9" intercept="0.06"/><feFuncG type="linear" slope="0.9" intercept="0.05"/><feFuncB type="linear" slope="0.9" intercept="0.07"/></feComponentTransfer>'
    ),
    '<filter id="ng-pal-gameboy" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="' +
      LUM +
      '"/>' +
      paletteFuncs(["#0f380f", "#306230", "#8bac0f", "#9bbc0f"], true) +
      "</filter>",
    '<filter id="ng-pal-8bit" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="1.35"/>' +
      '<feComponentTransfer><feFuncR type="discrete" tableValues="0 0.33 0.67 1"/><feFuncG type="discrete" tableValues="0 0.33 0.67 1"/><feFuncB type="discrete" tableValues="0 0.5 1"/></feComponentTransfer></filter>',
    filter(
      "dream",
      '<feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur"/>' +
        '<feBlend in="SourceGraphic" in2="blur" mode="screen" result="glow"/>' +
        '<feColorMatrix in="glow" type="saturate" values="1.3"/>' +
        '<feComponentTransfer><feFuncR type="linear" slope="0.95" intercept="0.02"/><feFuncG type="linear" slope="0.9" intercept="0.02"/><feFuncB type="linear" slope="1" intercept="0.05"/></feComponentTransfer>'
    )
  );
  for (let k = 1; k <= ASCII_BANDS; k++) defs.push(bandFilter(k));
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden"><defs>' +
    defs.join("") +
    "</defs></svg>"
  );
}
