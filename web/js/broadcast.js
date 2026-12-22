// Local stations use the same tuner and wall clock as the public dial. Only the native
// picker can supply persistent paths. A browser station owns temporary object URLs.
import { chKey, chLabel, hash32, fmtRuntime } from "./util.js";

export function localNumber(channels) {
  const used = new Set(channels.map(chKey));
  for (let n = 300; n < 400; n++) if (!used.has(String(n))) return n;
  return null;
}

export function accepts(name, audio) {
  return audio ? /\.(mp3|m4a|wav|ogg|aac|opus|flac)$/i.test(name) : /\.(mp4|m4v|mov|webm)$/i.test(name);
}

export function ordered(tracks, shuffle, seed) {
  const byName = function (a, b) {
    return a.path.localeCompare(b.path, "en", { numeric: true, sensitivity: "base" }) || (a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  };
  return tracks.slice().sort(function (a, b) {
    return (shuffle && hash32(seed + a.path) - hash32(seed + b.path)) || byName(a, b);
  });
}

export function station(source, url) {
  const slug = "home-" + source.id;
  return {
    slug: slug, local: true, epoch: source.epoch, offset: 0, number: source.number, name: source.name,
    kind: source.audio ? "audio" : "video", icon: source.audio ? "📻" : "📺",
    color: source.audio ? "#fdbb78" : "#72dafa", tagline: "Home Broadcast • Local media",
    items: source.tracks.map(function (track) {
      const leaf = track.path.split(/[\\/]/).pop();
      return {
        id: slug + "-" + hash32(track.path), f: "media", local: true,
        t: leaf.replace(/\.[^.]+$/, "").replace(/_/g, " ").trim() || leaf,
        d: track.duration, u: track.url || url(track.path),
      };
    }),
  };
}

export function probe(url, audio) {
  return new Promise(function (resolve) {
    const media = document.createElement(audio ? "audio" : "video");
    const timer = setTimeout(function () { finish(0); }, 8000);
    function finish(seconds) {
      clearTimeout(timer);
      media.onloadedmetadata = media.onerror = null;
      media.removeAttribute("src");
      media.load();
      resolve(Number.isFinite(seconds) && seconds >= 1 ? seconds : 0);
    }
    media.preload = "metadata";
    media.muted = true;
    media.onloadedmetadata = function () { finish(!audio && !media.videoWidth ? 0 : media.duration); };
    media.onerror = function () { finish(0); };
    media.src = url;
  });
}

export async function measure(tracks, audio, read, active, progress) {
  let next = 0, count = 0;
  async function worker() {
    while (active() && next < tracks.length) {
      const track = tracks[next++];
      track.duration = await read(track.url, audio);
      count++;
      if (active()) progress(count, tracks.length);
    }
  }
  await Promise.all([worker(), worker(), worker()]);
  return tracks.filter(function (track) { return track.duration >= 1 && Number.isFinite(track.duration); });
}

function release(tracks) {
  tracks.forEach(function (t) {
    if (t.url && t.url.indexOf("blob:") === 0) URL.revokeObjectURL(t.url);
  });
}

export function homeBroadcast(d) {
  const core = d.core;
  const menu = d.menu, dialog = d.dialog;
  let stations = [];
  function url(path) { return core.convertFileSrc(path); }
  async function restore() {
    if (!core) return;
    try {
      const sources = await core.invoke("stations");
      stations = sources.map(function (s) { return station(s, url); });
    } catch (e) { d.toast("Could not open the local library. Your files are unchanged.", 6000); }
  }
  function channels() { return stations.filter(function (ch) { return ch.items.length; }); }
  function pick(audio, old, folder) {
    if (core) {
      startScan(audio, old, null);
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.multiple = true;
    if (folder) input.webkitdirectory = true;
    else input.accept = audio ? ".mp3,.wav,.aac,.m4a,.ogg,.opus,.flac" : ".mp4,.m4v,.mov,.webm";
    input.onchange = function () {
      const files = Array.from(input.files || []).filter(function (f) { return accepts(f.name, audio); });
      if (!files.length || files.length > 500) return d.toast("Select 1–500 matching files.", 5000);
      startScan(audio, null, files);
    };
    input.click();
  }
  async function startScan(audio, old, files) {
    const number = old ? old.number : localNumber(d.all().concat(stations));
    if (!number) return d.toast("All local channel numbers are in use.");
    menu.close();
    let active = true;
    const cancel = { label: "Cancel", action: function (box) { box.close(); } };
    dialog.open({
      title: "Home Broadcast", html: "Checking local media • CH " + number,
      onClose: function () { active = false; }, buttons: [cancel],
    });
    let tracks = [], ticket, source;
    try {
      if (core) {
        const result = await core.invoke("scan", { audio: audio, id: old ? old.slug.slice(5) : null });
        if (!active) return;
        if (!result) { dialog.close(); return; }
        ticket = result[0];
        source = result[1];
        tracks = source.tracks.map(function (t, i) { return { path: t.path, index: i, url: url(t.path) }; });
      } else {
        const folder = (files[0].webkitRelativePath || "").split("/")[0];
        source = { id: Date.now().toString(36) + "-" + Math.random().toString(36).slice(2), audio: audio,
          name: folder || (audio ? "My radio" : "My TV") };
        files.forEach(function (f) { tracks.push({ path: f.webkitRelativePath || f.name, url: URL.createObjectURL(f) }); });
      }
      const good = await measure(tracks, audio, probe, function () { return active; }, function (n, total) {
        dialog.status(n + " / " + total + " checked");
      });
      if (!active) { release(tracks); return; }
      if (!good.length) throw new Error("No playable files found. Try MP4 video or MP3 audio.");
      release(tracks.filter(function (t) { return !t.duration; }));
      const skipped = tracks.length - good.length;
      source.number = number;
      dialog.close();
      let keep = false;
      function publish(shuffle) {
        return async function (box) {
          const name = box.value();
          if (!name || name.length > 48) return box.status("Enter a station name up to 48 characters.");
          box.busy = true;
          source.name = name;
          source.epoch = Date.now();
          source.tracks = ordered(good, shuffle, source.id);
          const ch = station(source, url);
          try {
            if (core) await core.invoke("commit_station", {
              ticket: ticket, number: number, name: name, epoch: source.epoch,
              picks: source.tracks.map(function (t) { return { index: t.index, duration: t.duration }; }),
            });
          } catch (err) {
            box.busy = false;
            box.status("Unable to save this station. Try again or cancel.");
            return;
          }
          keep = true;
          stations = stations.filter(function (c) { return c !== old; }).concat([ch]);
          if (box.spec === config) box.close();
          d.replace(old, ch);
          d.toast("CH " + number + " · " + name + " is on the air", 4500);
        };
      }
      const config = {
        title: "Name your station • CH " + number,
        html: good.length + " programs · " + fmtRuntime(good.reduce(function (n, t) { return n + t.duration; }, 0)) +
          (skipped ? " · " + skipped + " skipped" : "") +
          "<br>Choose filename order or a fixed shuffle. Paired remotes can see station and program titles.",
        input: { value: source.name.slice(0, 48), placeholder: "Station name" },
        onClose: function () { if (!keep) release(good); },
        buttons: [{ label: "In order", action: publish(false) }, { label: "Shuffle", action: publish(true) }, cancel],
      };
      dialog.open(config);
    } catch (e) {
      release(tracks);
      if (active) dialog.status(String(e.message || e));
    }
  }
  function forget(ch) {
    menu.close();
    dialog.open({
      title: "Remove CH " + chLabel(ch) + "?",
      html: "Only the station is removed. Your media files stay where they are.",
      buttons: [
        { label: "Keep", action: function (box) { box.close(); } },
        { label: "Remove", action: async function (box) {
          box.busy = true;
          try {
            if (core) await core.invoke("forget_station", { id: ch.slug.slice(5) });
          } catch (e) { box.busy = false; box.status("Unable to remove the station."); return; }
          stations = stations.filter(function (c) { return c !== ch; });
          if (box.spec && box.spec.buttons === buttons) box.close();
          d.replace(ch, null);
          release(ch.items.map(function (it) { return { url: it.u }; }));
        } },
      ],
    });
    const buttons = dialog.spec.buttons;
  }
  function manage(ch) {
    menu.push({ title: "CH " + chLabel(ch) + " · " + ch.name, wide: true, place: "home",
      sub: ch.items.length ? ch.items.length + " programs on the broadcast clock" : "Folder offline or empty. Reconnect and rescan.",
      items: function () {
        const out = [];
        if (ch.items.length) out.push({ label: "Tune in live", ok: function () { d.tune(ch); return "close"; } });
        if (core) out.push({ label: "Rescan folder", value: "Name & order", ok: function () { pick(ch.kind === "audio", ch); } });
        out.push({ label: "Remove station", ok: function () { forget(ch); } });
        if (ch.items.length) out.push({ head: true, label: "Play from the start" });
        ch.items.forEach(function (item) {
          out.push({ label: item.t, value: fmtRuntime(item.d), ok: function () { d.play(ch, item); return "close"; } });
        });
        return out;
      },
    });
  }
  function page() {
    return {
      title: "Home Broadcast", wide: true, place: "home",
      sub: core ? "Saved on this PC • Up to 500 files per station" : "This tab only • Your media stays on this device",
      items: function () {
        const list = [];
        function add(audio, folder) {
          list.push({ label: (audio ? "Radio" : "TV") + (folder ? " from a folder" : " from files"),
            value: audio ? "MP3 · WAV · more" : "MP4 · WebM · more", ok: function () { pick(audio, null, folder); } });
        }
        if (!core) { add(false, false); add(true, false); }
        if (core || "webkitdirectory" in document.createElement("input")) { add(false, true); add(true, true); }
        if (stations.length) list.push({ head: true, label: "My stations" });
        stations.slice().sort(function (a, b) { return a.number - b.number; }).forEach(function (ch) {
          list.push({ label: "CH " + chLabel(ch) + "  " + ch.name, sub: true, swatch: ch.color,
            value: ch.items.length ? ch.items.length + " programs" : "Offline", ok: function () { manage(ch); } });
        });
        return list;
      },
    };
  }
  return { restore: restore, channels: channels, page: page };
}
