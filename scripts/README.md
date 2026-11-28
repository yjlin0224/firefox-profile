# scripts

Almost everything here runs through `task` (see the repo's `Taskfile.yaml`); the script names below are what the tasks run. `host/dump-pixels.ps1` is run directly (see [Screen captures](#screen-captures)).

## Layout

| Path | What |
| --- | --- |
| `deploy.mjs`, `watch.mjs`, `diff.mjs`, `reload.mjs` | Deploy the repo's `profile/` to the profile in `.env` and reload it live |
| `rdp-eval.mjs`, `find-port.mjs` | Run JavaScript in the profile's Firefox, and find its Browser Toolbox port |
| `ring-generate.mjs` | Write the generated regions of `selected-tab-border.css` |
| `mods-check.mjs`, `mods-update.mjs`, `mods.json` | Check and update the vendored third-party mods |
| `wallpaper-open.mjs` | Open a saved wallpaper by number, or all of them in a folder |
| `wallpaper-position.mjs` | List the new tab's saved wallpapers, or set the position of one |
| `about-preferences.mjs` | Write `reference/about-preferences.{defaults,current}.js` |
| `autoconfig.mjs` | Install, check or remove the autoconfig in the Firefox install folder |
| `userjs-check.mjs` | Check `user.js` offline and against the running Firefox |
| `lib/` | Code that the scripts share |
| `browser/` | Scripts that run **inside Firefox** (in the parent process, with chrome privileges) |
| `host/` | Scripts that run on Windows, outside Firefox |
| `out/` | Their output (images, logs), which isn't committed |

`ring-generate.mjs` writes the parts of `profile/chrome/selected-tab-border.css` between `/* generated: … */` and `/* end generated: … */`: the conic stops of the selected tab's turning border, their places on a stadium (the rounded shape of a long tab) and on a circle, each point moved along the ring, and their `@property` registrations. The rest of that file is written by hand.

`mods.json` gives each vendored mod in `profile/chrome/UserChromes/` its upstream file and the commit that its copy comes from. `mods-check` lists the upstream commits since then and flags copies that were edited here, without changing anything; `mods-update` downloads the latest version and records its commit. Both use GitHub's API, and `GITHUB_TOKEN`, or else the GitHub CLI's token, lifts the limit of 60 requests an hour.

`wallpaper-open.mjs` copies the wallpapers to `out/wallpapers/` with the extension that their bytes call for, because the library's files have none. `wallpaper-position.mjs` sets a position by renaming the file, so Firefox must be closed: Firefox sets the position pref from the file name whenever a wallpaper is applied and at every startup.

`about-preferences.mjs` lists about:preferences page by page, each setting with the prefs it writes and their default and current values, plus the dialogs that settings buttons open, where those hold prefs. `browser/about-preferences.js` reads the page structure.

`autoconfig.mjs` compares the repo's `install/` (the autoconfig) with the Firefox install folder (`FIREFOX_INSTALL_DIR`, or else Developer Edition's default folder):

- `check` only compares and warns; `task check` runs it too.
- `install` and `remove` copy `install/`'s files there or delete them, as administrator, which shows a UAC prompt.
- Both work from the last commit only, and refuse to run while `install/` or `host/autoconfig.ps1` has uncommitted changes.
- They print the files' SHA-256 first, then wait for a key in a terminal; without a terminal they stop unless they're given `--yes`.
- The elevated PowerShell gets the text of `host/autoconfig.ps1` inline from the commit, and gets the files through a payload file, which it uses only if the payload's SHA-256 matches. A script or file changed after the hashes are printed therefore doesn't run or land with administrator rights.
- The elevated PowerShell's errors come back through `out/autoconfig.log`.

`lib/` holds `.env` and the paths (`config.mjs`), the RDP client and the port finder (`rdp.mjs`), the sources of the third-party mods (`mods.mjs`), deploy (`sync.mjs`), live reload (`reload.mjs`, `apply.mjs`) and the new tab's wallpaper library (`wallpapers.mjs`). `browser/` holds the measurements, `click-setup.js` and `reload.js`. `host/` holds the real screen captures, the pixel dumps, the real mouse clicks and the elevated copy of the autoconfig.

## Talking to Firefox

The scripts run JavaScript in Firefox over the Remote Debugging Protocol (RDP) of the Browser Toolbox.

1. `user.js` sets `devtools.chrome.enabled` and `devtools.debugger.remote-enabled` to `true`.
2. Open the Browser Toolbox (Ctrl+Shift+Alt+I) in the profile's Firefox. Its server port changes every time, so the scripts find it by asking every port that Firefox listens on for its profile folder (`lib/rdp.mjs`). To use a fixed port, set `FIREFOX_RDP_PORT` in `.env`, or add `PORT=1234` to a task.
3. Each new connection asks for confirmation unless `devtools.debugger.prompt-connection` is `false`. Turning it off lets any local program take over the browser while the toolbox is open, so turn it back on and close the toolbox when you're done. While Firefox asks for confirmation, the scripts time out with a hint.

`task eval -- <script or expression>` runs code in the parent process. `--tab <url substring>` runs it in that tab, with page privileges, and `--pid <os pid>` runs it in a content process with chrome privileges, where the pid is `browser.browsingContext.currentWindowGlobal.domProcess.osPid` and `browser` is the tab's `<browser>` element. In a content process, `BrowsingContext` and `InspectorUtils` aren't globals, so take them from `Cu.getGlobalForObject(Services)`. `__OUT_DIR__` in a script becomes the absolute path of `out/`.

## Live reload

`task watch` deploys on every save in `profile/` and reloads what changed:

- `userChrome.css` and the sheets it imports are parsed again from disk in the parent process (`browser/reload.js`), and then a temporary user sheet is registered and removed again, which makes Firefox restyle the windows.
- Every process keeps its own parsed copy of `userContent.css`, so the new text is sent to the parent process and to every content process (the new tab page, DevTools, web pages and others).
- `user.js` is read only at startup, so restart Firefox.

Added, changed and removed rules all take effect without restarting Firefox.

## Measurements that change nothing

Run them with `task eval -- <name>.js`.

| Script | Checks |
| --- | --- |
| `toolbar-ruler.js` | An image of the toolbar with every gap between button backgrounds labeled, in `out/toolbar-ruler.png` |
| `pinned-ruler.js` | An image of the toolbar over the pinned tabs, with alignment guides, in `out/pinned-ruler.png` |
| `pinned-verify.js` | The pinned circles: size, x positions against the toolbar icons, gaps, and the top against the page area |
| `tabs-rows.js` | Every background in the tab strip from top to bottom, its clickable area and the gaps |
| `hit-test.js` | Where the click target switches between two neighboring tabs, by Firefox's own hit testing, in every window |
| `window-mode.js` | The window's geometry and the toolbar's offsets in windowed and maximized windows |
| `split-panes2.js` | The pages of a split view: margins, gap and glow (a split view must be selected) |

`tabs-rows.js` scrolls the tab list to the top and the bottom, then back.

## Measurements that change state for a while

Each of these puts the state back when it's done.

| Script | Does |
| --- | --- |
| `bottom-verify.js` | Collapses and expands the sidebar again, and checks the bottom buttons in both states |
| `density-test.js` | Switches `browser.uidensity` to compact and touch, measures, and switches back |
| `hover-mode-audit.js` | In expand-on-hover mode, fakes the pointer over the sidebar (MousePosTracker) to measure the expanded state, with images |
| `split-test.js` | Opens two `about:blank` tabs as a split view, measures it expanded and collapsed, and closes them |
| `overflow-repro.js` | Switches to always-show and toggles the sidebar repeatedly, checking that the 7th bottom button never turns into "more tools" |
| `about-preferences.js` | Reads the panes, groups and settings of about:preferences with the prefs each writes, for `task prefs:dump`; it opens a temporary background tab, opens and cancels the dialogs listed in its `DIALOG_BUTTONS` there, then closes the tab |

## Real mouse clicks

`task click-test` runs two scripts. `browser/click-setup.js` picks two neighboring tabs and writes the physical screen points across their boundary to `out/click-points.json`. `host/click-test.py` then really clicks each point (with Windows' `SetCursorPos` and `mouse_event`) and asks Firefox which tab got selected. Don't touch the mouse while it runs; afterwards it puts the cursor and the selected tab back.

## Screen captures

Firefox's own snapshots (`drawSnapshot`) miss popups, the window frame and the Mica backdrop, and don't draw `backdrop-filter`. `task capture -- <cssX> <cssY> <cssW> <cssH> <devicePixelRatio> <out.png>` grabs the real screen. The CSS coordinates are screen coordinates, such as `mozInnerScreenX + x`, and the task captures whatever window is on top there. `powershell -File host/dump-pixels.ps1 <png> <originX> <originY>`, run from `scripts/`, prints the luminance of every pixel, for reading exact edges.
