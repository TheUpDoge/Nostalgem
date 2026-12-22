// Only the bundled desktop window gets these two controls.
export function desktopControls(api, toast) {
  if (!api || !api.window) return [];
  const win = api.window.getCurrentWindow();
  function toggle(label, read, write) {
    let on = false;
    let busy = false;
    return {
      label: label,
      value: function () { return busy ? "…" : on ? "On" : "Off"; },
      ok: function () {
        if (busy) return;
        busy = true;
        read().then(function (current) {
          return write(!current).then(function () { on = !current; });
        }).catch(function () {
          toast("Could not change " + label);
        }).then(function () { busy = false; });
      },
    };
  }
  return [
    toggle("Always on top", function () { return win.isAlwaysOnTop(); }, function (on) { return win.setAlwaysOnTop(on); }),
    toggle("Desktop fullscreen", function () { return win.isFullscreen(); }, function (on) { return win.setFullscreen(on); }),
  ];
}
