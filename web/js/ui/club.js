// The Video Club's screens: the sign-up pages (what the club is, what the Internet Archive is, the fine
// print to sign), the library card, a tape's box, and the rewind. Words and markup only; main.js wires
// them to the menu, the dialog and the player.

import { escapeHtml as esc, fmtDuration, hash32 } from "../util.js";
import { MAX_TAPES, LOAN_HOURS, BOX_DAYS, isRewound, dueText, filmTags } from "../library.js";
import { thumbUrl, detailsUrl } from "../archive.js";

const DAYS = LOAN_HOURS / 24;
const TAPES = MAX_TAPES === 2 ? "two" : String(MAX_TAPES);
const TAPE_RULE = TAPES.toUpperCase() + " TAPES · " + DAYS + " DAYS · BE KIND, REWIND";

// Spine colors for the shelf. A tape keeps its color (hashed from its key), so the row doesn't shift.
const SPINES = ["#9c2f2f", "#1f4e79", "#2f6b4f", "#6b3fa0", "#a56b12", "#7a3044", "#1d6a75", "#3e4654", "#8a4b2f", "#2c4a34"];

export function spineColor(key) {
  return SPINES[hash32(String(key || "tape")) % SPINES.length];
}

function spineLabel(title) {
  const t = String(title || "").replace(/\s+/g, " ").trim();
  return t.length > 22 ? t.slice(0, 21) + "…" : t;
}

function tagHtml(tags) {
  return (tags || [])
    .map(function (tag) {
      return '<div class="xlink">' + esc(tag.tag) + (tag.title ? " · " + esc(tag.title) : "") + "</div>";
    })
    .join("");
}

function list(items) {
  return (
    '<ul class="club-list">' +
    items
      .map(function (x) {
        return "<li>" + x + "</li>";
      })
      .join("") +
    "</ul>"
  );
}

// The sign-up, a page at a time (a TV dialog has no scroll bar). The last page has the signature line.
export const SIGNUP_PAGES = [
  {
    title: "📼 The NostalGem Video Club",
    html:
      "Remember the video store? Pick a tape off the shelf, take it home, watch it, rewind it, bring it back. " +
      "The Video Club works the same way, with feature films from the <b>Internet Archive</b>." +
      list([
        "A <b>library card</b> is free. You sign for it once, on the next pages.",
        "Check out up to <b>" + TAPES + " tapes</b> at a time, for <b>" + DAYS + " days</b> each.",
        "A tape you have out is yours to play, pause and pick up where you left off: Menu ▸ 📼 Video Club.",
        "When you're done, <b>◀◀ rewind</b> it and <b>⏏ return</b> it to make room for the next one.",
        "A tape still out when it's due goes back by itself. No late fees, ever.",
        "A whole series goes out as a <b>box set</b>: one at a time, for " + BOX_DAYS + " days, on top of your tapes. It plays the episodes in order and remembers where you got to.",
        "The same card borrows <b>books, comics, manga and magazines</b> in the 📚 Reading Room: up to three at a time, for two weeks.",
      ]),
  },
  {
    title: "🏛️ About the Internet Archive",
    html:
      list([
        "The <b>Internet Archive</b> (archive.org) is a non-profit library: millions of films, TV shows, radio programs and recordings, free for everyone, since 1996.",
        "Every tape and book here is one of its items, played or read straight from archive.org. NostalGem doesn't copy, store or sell anything.",
        "It runs on donations. If the Video Club brings you joy, consider giving to it at <b>archive.org/donate</b> (Menu ▸ 📜 Disclaimer &amp; donate has a QR code).",
      ]),
  },
  {
    title: "📜 The fine print",
    html:
      list([
        "Your card is part of this app and lives on this TV only. It is <b>not an archive.org account</b>, and checking out a tape or book here doesn't borrow anything from the Archive's own lending library (that takes a free archive.org account, on archive.org). Books the Archive only lends aren't on these shelves.",
        "What you watch comes from archive.org, and the Archive's <b>terms of use</b> apply (archive.org/about/terms). Its items come from many uploaders; their rights belong to their owners.",
        "Tapes and books are for the cardholder and household: personal, non-commercial use for learning and entertainment. NostalGem is free and isn't sold.",
        "Be kind, rewind.",
      ]) + '<div class="club-sign">Sign below with your name to agree and get your card.</div>',
    sign: true,
  },
];

// A barcode for the card number: bars from its digits (just for looks).
function barcode(number) {
  const digits = String(number).replace(/\D/g, "");
  let bars = "";
  for (let i = 0; i < digits.length; i++) {
    const n = Number(digits.charAt(i));
    bars += '<i style="width:' + (1 + (n % 3)) * 0.12 + "rem;margin-right:" + (1 + ((n * 7) % 3)) * 0.1 + 'rem"></i>';
  }
  return '<div class="club-barcode" aria-hidden="true">' + bars + "</div>";
}

function monthYear(ms) {
  const d = new Date(ms);
  const m = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()];
  return m + " " + d.getFullYear();
}

// The library card itself: a plastic membership card in the same sunset colors as the tape sleeves.
export function cardHtml(card) {
  return (
    '<div class="club-card">' +
    '<div class="club-card-top"><span class="club-logo">NOSTAL<b>GEM</b></span><span class="club-kind">VIDEO CLUB · LIBRARY CARD</span></div>' +
    '<div class="club-chip" aria-hidden="true"></div>' +
    '<div class="club-card-name">' +
    esc(card.name) +
    "</div>" +
    '<div class="club-card-row"><span class="club-card-num">' +
    esc(card.number) +
    "</span><span>MEMBER SINCE " +
    monthYear(card.issued) +
    "</span></div>" +
    barcode(card.number) +
    '<div class="club-card-foot">' +
    TAPE_RULE +
    "</div>" +
    '<div class="club-card-note">NOT AN ARCHIVE.ORG ACCOUNT</div>' +
    "</div>"
  );
}

// The neon over the door. Loan numbers come from the same constants the checkout uses.
export function storefrontHtml() {
  return '<div class="place-sign place-sign-club"><div class="place-neon">VIDEO CLUB</div><div class="place-rule">' + esc(TAPE_RULE) + "</div></div>";
}

// A short row of tape spines, so a shelf reads as a shelf. films: the store's { key, item }. Decorative:
// the list under it is what a remote actually moves through.
export function spineRowHtml(films, kicker) {
  const list = films || [];
  const shown = list.slice(0, 14);
  let spines = "";
  shown.forEach(function (f) {
    const title = f && f.item ? f.item.t : "";
    const key = f && (f.key || (f.item && f.item.id)) || title;
    spines += '<i style="--spine:' + spineColor(key) + '"><span>' + esc(spineLabel(title)) + "</span></i>";
  });
  const more = list.length - shown.length;
  return (
    '<div class="place-block">' +
    (kicker ? '<div class="place-kicker">' + esc(kicker) + "</div>" : "") +
    '<div class="spine-row tapes" aria-hidden="true">' +
    spines +
    (more > 0 ? '<b class="spine-more">+' + more + "</b>" : "") +
    "</div></div>"
  );
}

// Where a tape stands: "at 0:42:10 · due back in 2 days", "rewound · due back in 5 hr".
export function tapeState(loan, now) {
  const where = isRewound(loan) ? "rewound" : loan.pos >= loan.d - 30 ? "at the end" : "at " + fmtDuration(loan.pos);
  return where + " · " + dueText(loan.due - now);
}

// A tape's box: the Archive's picture, title, year and length, what it's about, and where you stand.
export function tapeBoxHtml(film, loan, desc, now, note) {
  const it = film.item;
  const meta = [it.y ? String(it.y) : "", fmtDuration(it.d), film.ch ? "from " + film.ch.name : ""]
    .filter(function (x) {
      return !!x;
    })
    .join(" · ");
  const about = String(desc || "").replace(/\s+/g, " ").trim();
  const color = spineColor(film.key || it.id);
  return (
    '<div class="club-box' +
    (loan ? " out" : "") +
    '">' +
    '<div class="club-sleeve" style="--spine:' +
    color +
    '"><div class="club-spine"><span>' +
    esc(spineLabel(it.t)) +
    '</span></div><div class="club-art"><img alt="" src="' +
    esc(thumbUrl(it.id)) +
    '" loading="lazy"><span class="club-sticker">BE KIND REWIND</span><span class="club-vhs">VHS</span></div></div>' +
    '<div class="club-box-text">' +
    '<div class="club-box-title">' +
    esc(it.t) +
    "</div>" +
    '<div class="club-box-meta">' +
    esc(meta) +
    "</div>" +
    (about ? '<div class="club-box-about">' + esc(about.length > 260 ? about.slice(0, 257) + "…" : about) + "</div>" : "") +
    '<div class="club-box-state">' +
    esc(loan ? "📼 You have this tape · " + tapeState(loan, now) + (note ? " · " + note : "") : note || "On the shelf") +
    "</div>" +
    tagHtml(filmTags(it.id)) +
    '<div class="club-box-link">' +
    esc(detailsUrl(it.id).replace(/^https?:\/\//, "")) +
    "</div>" +
    "</div></div>"
  );
}

// The rewind: tape reels spinning backwards and the counter running down to 0:00:00.
export function rewindHtml(title, seconds) {
  return (
    '<div class="rw-box">' +
    '<div class="rw-label blink">◀◀ REWIND</div>' +
    '<div class="rw-tape"><i class="rw-reel"></i><i class="rw-reel"></i></div>' +
    '<div class="rw-counter">' +
    counter(seconds) +
    "</div>" +
    '<div class="rw-title">' +
    esc(title) +
    "</div>" +
    "</div>"
  );
}

// A VCR's tape counter: 1:23:45 → "1:23:45", 65 → "0:01:05".
export function counter(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h + ":" + (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
}

// The whirr of a tape rewinding: a motor note climbing as the tape speeds up, and a clunk at the end.
let audio = null;
export function whirr(ms) {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audio) audio = new AC();
    if (audio.state === "suspended") audio.resume();
    const t = audio.currentTime;
    const end = t + ms / 1000;
    const out = audio.createGain();
    out.gain.setValueAtTime(0.0001, t);
    out.gain.exponentialRampToValueAtTime(0.05, t + 0.15);
    out.gain.setValueAtTime(0.05, end - 0.08);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(audio.destination);
    const motor = audio.createOscillator();
    motor.type = "sawtooth";
    motor.frequency.setValueAtTime(70, t);
    motor.frequency.exponentialRampToValueAtTime(260, end);
    const f = audio.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 900;
    motor.connect(f);
    f.connect(out);
    motor.start(t);
    motor.stop(end);
    const clunk = audio.createOscillator();
    const cg = audio.createGain();
    clunk.type = "square";
    clunk.frequency.setValueAtTime(110, end);
    clunk.frequency.exponentialRampToValueAtTime(40, end + 0.09);
    cg.gain.setValueAtTime(0.08, end);
    cg.gain.exponentialRampToValueAtTime(0.0001, end + 0.12);
    clunk.connect(cg);
    cg.connect(audio.destination);
    clunk.start(end);
    clunk.stop(end + 0.13);
  } catch (e) {
    /* no sound: the picture still rewinds */
  }
}

// ---------- box sets ----------
// An episode's own name, without the show's: "My Hero - Bum for a Day" -> "Bum for a Day".
export function episodeTitle(ep, show) {
  const t = String(ep.e || ep.t || "").replace(/\s*\((?:19|20)\d\d\)\s*/g, " ").trim();
  const low = t.toLowerCase();
  const name = String(show || "").toLowerCase();
  if (name && low.indexOf(name) === 0) {
    const rest = t.slice(name.length).replace(/^['"]?\s*[-–—:·]?\s*/, "").trim();
    if (rest) return rest;
  }
  return t || "Episode";
}

// Where a box set stands: "episode 3 of 13 at 12:40 · due back in 6 days", "finished · due back in 2 days".
export function boxState(box, now) {
  const n = box.eps.length;
  const where = box.done ? "finished" : "episode " + (box.ep + 1) + " of " + n + (box.pos > 2 ? " at " + fmtDuration(box.pos) : "");
  return where + " · " + dueText(box.due - now);
}

// A box set: a slipcase, not a tape box. The show's name across the front, a row of numbered spines
// (the episodes, the watched ones ticked off and the next one lit), and the episodes around where the
// viewer is.
export function boxSetHtml(series, box, now, note) {
  const color = spineColor(series.key);
  const n = series.eps.length;
  const at = box ? (box.done ? n : box.ep) : -1;
  const SHOWN = 24;
  let spines = "";
  for (let i = 0; i < Math.min(n, SHOWN); i++) {
    spines += '<i class="' + (i < at ? "seen" : i === at ? "now" : "") + '">' + (i + 1) + "</i>";
  }
  if (n > SHOWN) spines += '<i class="more">+' + (n - SHOWN) + "</i>";
  const from = Math.max(0, Math.min(n - 5, (at < 0 ? 0 : at) - 1));
  const rows = series.eps
    .slice(from, from + 5)
    .map(function (ep, k) {
      const i = from + k;
      const mark = i < at ? "✓" : i === at ? "▶" : "·";
      return '<li class="' + (i < at ? "seen" : i === at ? "now" : "") + '"><b>' + mark + " " + (i + 1) + ".</b> " + esc(episodeTitle(ep, series.show)) + ' <span>' + fmtDuration(ep.d) + "</span></li>";
    })
    .join("");
  const state = box ? "📦 You have this box set · " + boxState(box, now) : note || "On the shelf · " + BOX_DAYS + "-day loan";
  return (
    '<div class="boxset' +
    (box ? " out" : "") +
    '" style="--case:' +
    color +
    '">' +
    '<div class="bs-case"><div class="bs-front"><span class="bs-kicker">THE BOX SET</span><span class="bs-title">' +
    esc(series.show) +
    '</span><span class="bs-count">' +
    n +
    (n === 1 ? " EPISODE" : " EPISODES") +
    '</span></div><div class="bs-spines" aria-hidden="true">' +
    spines +
    "</div></div>" +
    '<div class="bs-text">' +
    '<div class="club-box-title">' +
    esc(series.show) +
    "</div>" +
    '<div class="club-box-meta">' +
    esc(n + " episodes" + (series.ch ? " · from " + series.ch.name : "")) +
    "</div>" +
    '<ol class="bs-eps">' +
    rows +
    "</ol>" +
    '<div class="club-box-state">' +
    esc(state) +
    "</div></div></div>"
  );
}
