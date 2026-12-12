# firefox-profile

[繁體中文](README.md)

Customization for Firefox Developer Edition: the browser UI, Firefox's own pages, preferences and an autoconfig script, all deployed from this repo.

## What it does

- `userChrome.css` lays out the browser UI: vertical tabs on a 32px grid, pinned tabs as circles, menus and panels over the system's acrylic, and the Library and Page Info windows over Mica.
- `userContent.css` styles Firefox's own pages: the new tab in Firefox's nova design (`browser.newtabpage.activity-stream.nova.enabled`), the fonts of about: pages, about:config, DevTools and view-source, and lets the window's Mica show through about: pages.
- `user.js` sets the preferences that Firefox applies at every startup.
- The autoconfig in `install/` adds attributes that the CSS needs but can't add itself, and adds a few things to Firefox (see [The autoconfig](#the-autoconfig)).

**This repo is the source of truth.** Edit files only here and deploy them with `task` to the profile named in `.env`. Don't edit the files in the profile folder directly, because the next deploy overwrites them.

`profile/` mirrors the Firefox profile folder. Deploy copies the files in it (`user.js`) and mirrors its folders (`chrome/`); it doesn't touch Firefox's other files in the profile folder, such as `prefs.js`. `profile/` may hold only `user.js` and `chrome/`. When it holds anything else, deploy refuses to run, and `.gitignore` ignores it, so that a `prefs.js`, `logins.json`, `key4.db` or another file with personal data that was put there by mistake neither overwrites the profile's file nor gets committed.

## Requirements

- Windows 11 and Firefox Developer Edition. Everything is tuned for the version given in [Tested version](#tested-version).
- [Task](https://taskfile.dev) (`winget install Task.Task`) and Node.js.
- Python 3, only for the click test (`task click-test`).

## Installation

1. Copy `.env.template` to `.env` and fill in `FIREFOX_PROFILE` with the name of the profile folder, for example `profiles.dev-edition-default`. It's the last part of the path shown in about:support under Profile Folder.
2. Run `task deploy`, then restart Firefox so that `user.js` takes effect. Among other prefs, it sets `toolkit.legacyUserProfileCustomizations.stylesheets`, which makes Firefox load the CSS files.
3. Run `task autoconfig:install`, which asks for administrator rights, and restart Firefox again. When Firefox isn't installed in the default `%ProgramFiles%\Firefox Developer Edition`, set `FIREFOX_INSTALL_DIR` in `.env`.

## Usage

1. Open the Browser Toolbox in Firefox (Ctrl+Shift+Alt+I). Live reload and the measurements both use its RDP connection, and the scripts detect its port.
2. Run `task watch`. Each time a file in `profile/` is saved, it's deployed and applied at once, without restarting Firefox. `user.js` is the exception: it needs a restart.
3. When you're done, check with `task diff` that the profile matches the repo and that `task check` passes, then commit.

Any task that connects to Firefox can take `PORT=1234` to use a specific port, for example `task watch PORT=1234`.

### Tasks

| Task | Purpose |
| --- | --- |
| `task deploy` | Deploy `profile/` and reload the changed styles in Firefox |
| `task watch` | Deploy and reload on every save |
| `task diff` | List what deploy would change, without changing anything |
| `task reload` | Reload the styles already deployed to the profile |
| `task port` | Show the Browser Toolbox's RDP port |
| `task eval -- <script or expression>` | Run JavaScript in Firefox, for example `task eval -- toolbar-ruler.js` |
| `task capture -- …` | Capture the real screen (arguments in `scripts/README.md`) |
| `task click-test` | Test the tabs' click areas with real mouse clicks |
| `task wallpaper:position` | List the new tab's wallpaper library |
| `task wallpaper:position -- <position> [number]` | Set a wallpaper's position |
| `task wallpaper:open -- [number]` | Open a wallpaper, or the whole library, in a viewer |
| `task prefs:dump` | Write the settings pages and their prefs to `reference/` |
| `task mods:check` | Check the third-party mods for upstream updates |
| `task mods:update` | Download the latest versions of the third-party mods |
| `task ring:generate -- [colors]` | Generate the formulas of the selected tab's animated border in `selected-tab-border.css` |
| `task fmt`, `task fmt:check` | Format or check the scripts, JSON and YAML with Prettier |
| `task userjs:check` | Check `user.js` |
| `task autoconfig:install` | Install the autoconfig into the Firefox install folder |
| `task autoconfig:check` | Compare the installed autoconfig with `install/` |
| `task autoconfig:remove` | Remove the autoconfig from the Firefox install folder |
| `task check` | Run `fmt:check`, `userjs:check` and `autoconfig:check` before a commit |

The wallpaper tasks work on the new tab's uploaded wallpapers:

- `task wallpaper:position` lists the library: each wallpaper's number, its position and which one is applied.
- `task wallpaper:position -- <position> [number]` sets a wallpaper's position, one of 9 such as `left` or `topright`; without a number it sets the applied wallpaper's position. The position is part of the wallpaper's file name, and Firefox resets the pref `browser.newtabpage.activity-stream.newtabWallpapers.customWallpaper.position` from the file name whenever a wallpaper is applied and at every startup, so the task renames the file. Close Firefox first.
- `task wallpaper:open -- [number]` opens that wallpaper in the default image viewer. Without a number it copies the whole library to `scripts/out/wallpapers/` and opens the folder, so that the thumbnails show which number is which. The wallpaper files have no extension, so the task copies them with an extension and opens the copies; it doesn't change the original files.

`task prefs:dump` reads about:preferences in a temporary background tab, which it closes afterwards, and lists the prefs of each page, heading and setting in the order of the sidebar. Dialogs that buttons open and that hold prefs (fonts, colors, proxy, clear data, sync engines, the defaults for site permissions) are listed under their buttons; the task opens each dialog in the temporary tab, reads it and cancels it, so nothing is saved. It writes two files in `reference/`, with the default values and with the current values, which have the same number of lines and can be compared directly. The current values are marked when they're changed, set in `user.js` or locked. Run it again after a Firefox update, and `git diff reference/` shows what changed on the settings pages.

`task mods:check` checks the third-party mods (styles by other authors, in `profile/chrome/UserChromes/`) for updates without changing any files. It lists the upstream commits that changed each file after the version here, with their dates and subjects, and marks the files that were edited here. It queries the GitHub API, which allows 60 requests an hour without a login; to raise the limit, set `GITHUB_TOKEN` in `.env`, or log in to the GitHub CLI with `gh auth login`. `task mods:update` downloads the latest upstream version of each mod and records its commit in `scripts/mods.json`. Files that were edited here are skipped unless you add `-- --force`. Review the changes with `git diff` before you deploy them.

`task ring:generate -- [colors]` writes the parts of `selected-tab-border.css` marked as generated: the gradient stops of the selected tab's border, a gradient that turns around the tab, and the formulas that move them along the border, one set for each stop. The number of colors is the number of colors in the transition, 9 by default. You only need the task to change that number, or after changing the generator.

`task fmt` and `task fmt:check` format or check the scripts (including `install/firefox.cfg`), JSON and YAML with Prettier, whose version is pinned in the Taskfile and whose options are in `.prettierrc.yaml`. CSS, `user.js` and Markdown are left out.

`task userjs:check` checks the syntax of `user.js`, duplicates and spacing (add `-- --fix` to fix the spacing), and while Firefox is running it compares the file with the actual settings (add `-- --offline` to skip that). It doesn't check the order, because `user.js` is grouped by hand.

### The autoconfig

`install/defaults/pref/autoconfig.js` makes Firefox run `install/firefox.cfg` at every startup. `task deploy` doesn't deploy them; `task autoconfig:install` installs them. The script does the following:

- It gives the Library and Page Info windows `windowsmica`, and gives tabs that show an about: page `transparent` unless `firefox-profile.transparent-about-pages` is `false`, so that the CSS rules that depend on those attributes apply.
- It adds Page Info back to the page's context menu. Firefox removed it from there; Ctrl+I and the Tools menu still open it.
- It adds Open Developer Tools, View Page Source and Page Info to the tab context menu, for the tab that was right-clicked.
- It gives the private window's new tab the wallpaper uploaded for the normal new tab. It reads the file name from the new tab's preferences and follows them when they change.
- It limits the automatic backups of Settings > Backup to one per `browser.backup.scheduled.minimum-time-between-backups-seconds` (one day by default). Otherwise Firefox makes a new backup 10 seconds after any data removal, such as clearing cookies or deleting history or bookmarks (see [Mozilla bug 2084241](https://bugzilla.mozilla.org/show_bug.cgi?id=2084241)).

`task autoconfig:install` copies `install/` to the same paths in the Firefox install folder. That folder is under `Program Files`, so a UAC prompt asks for administrator rights; the autoconfig takes effect after Firefox restarts.

- The task installs the last commit, not the working tree, and refuses to run while `install/` or `scripts/host/autoconfig.ps1` has uncommitted changes.
- Before the UAC prompt it prints the commit and each file's SHA-256 and waits for a key (Ctrl+C cancels). The UAC prompt only shows "Windows PowerShell" and not what will be installed, so check the printed values first.
- Waiting for a key needs a terminal. In a tool that shows the output only after the command ends, such as the `!` prefix of Claude Code, the task stops; run it in a terminal, or add `-- --yes` to skip the key.
- The script that runs with administrator rights is passed in from the commit, and the files to install are checked against their hashes, so content changed after the check can't be installed. Errors are printed in the terminal.
- Firefox updates don't delete the two files, because an update only deletes the files on its own list (`precomplete`). Install the autoconfig again after reinstalling Firefox or moving it to another folder.

`task autoconfig:check` compares the autoconfig in the install folder with `install/` without changing any files; when the autoconfig is missing or different, it only warns. `task autoconfig:remove` deletes the files that `install/` has from the install folder, with the same administrator rights and from the last commit only; Firefox is back to its original state after a restart.

### Security notes

- Live reload needs `devtools.debugger.prompt-connection = false`; otherwise Firefox asks you to allow every connection. While it's off and the Browser Toolbox is open, any local program can control the browser, so set it back to `true` and close the Browser Toolbox when you're done. `user.js` pins it to `true`, so if you forget, a restart of Firefox restores it; after a restart in the middle of your work, you have to turn it off again in about:config.
- `install/firefox.cfg` runs at every startup with Firefox's highest privileges and outside the sandbox, so it can do anything: read cookies, saved passwords and all tabs. That's why it's written only in this file and doesn't read or run any other file. Any program can write to the profile and to this repo with normal user rights. If the script loaded a file from there, any program could take over the whole browser. The script itself is in the install folder, which needs administrator rights to change. Keep to this when you change it, and keep it short enough to be read line by line. To turn off the transparency of about: pages, set `firefox-profile.transparent-about-pages` to `false` in about:config; to turn off everything, run `task autoconfig:remove`.

## Configuration

`.env` holds the local settings; `.env.template` describes each of them.

| Variable | Purpose |
| --- | --- |
| `FIREFOX_PROFILE` | The name of the profile folder to deploy to |
| `FIREFOX_PROFILES_DIR` | The folder that holds the profiles, if it isn't the default |
| `FIREFOX_INSTALL_DIR` | The Firefox install folder, if it isn't the default |
| `GITHUB_TOKEN` | A GitHub token for `mods:check` and `mods:update` |
| `FIREFOX_RDP_PORT` | A fixed RDP port for the Browser Toolbox, instead of detecting it |

## Development

### Layout

| Path | Content |
| --- | --- |
| `profile/chrome/userChrome.css` | The browser UI; it starts with TUNED FOR, DESIGN SPEC and WHEN A FIREFOX UPDATE BREAKS SOMETHING |
| `profile/chrome/selected-tab-border.css` | The turning gradient border of the selected tab and of the Firefox View button while Firefox View is open, imported at the top of `userChrome.css` |
| `profile/chrome/userContent.css` | Web content: the new tab (nova), fonts of about: pages, about:config, DevTools and view-source; it starts with the same three sections |
| `profile/chrome/UserChromes/` | Third-party mods imported by `userChrome.css`; `scripts/mods.json` lists their sources and upstream commits |
| `profile/user.js` | Preferences applied at every startup |
| `install/` | The autoconfig for the Firefox install folder (see [The autoconfig](#the-autoconfig)) |
| `reference/` | The settings pages and their prefs, written by `task prefs:dump` |
| `scripts/` | Deploy, live reload and measurements; see [`scripts/README.md`](scripts/README.md) |
| `Taskfile.yaml` | The entry point for every command |

`selected-tab-border.css` has no header of its own; its environment and design spec are at the top of `userChrome.css`. `reference/about-preferences.defaults.js` holds each setting of about:preferences with its prefs and default values, and `reference/about-preferences.current.js` holds the same lines with the current values; the current file has personal settings, so it isn't committed and is listed in `.gitignore`. Neither file is deployed.

### Tested version

Everything is tuned for Firefox Developer Edition 159 on Windows 11. The full environment used for tuning (scaling, theme, sidebar settings and so on) is in the TUNED FOR at the top of `userChrome.css` and `userContent.css`, and the top of `reference/about-preferences.defaults.js` records the exact version and build ID it was generated from.

After Firefox updates to a new major version:

1. Open the Browser Toolbox, compare the browser with the design specs at the top of both CSS files using the measurements in `scripts/`, and fix what moved, as described under "WHEN A FIREFOX UPDATE BREAKS SOMETHING" at the top of each file.
2. Run `task userjs:check` to find prefs with the wrong type, prefs that no longer exist and prefs that now equal the default.
3. Run `task prefs:dump`, then `git diff reference/` to see which settings were added, removed or changed on the settings pages.
4. Check that the autoconfig still works: Firefox starts without a "failed to read the configuration file" message, and the Library window and pages such as about:preferences show the Mica. If it doesn't work, fix it against the Firefox files named in the comments of `install/firefox.cfg`.
5. Run `task mods:check`. Third-party mods are often fixed for new Firefox versions; when there are updates, download them with `task mods:update` and review the changes.
6. Change the version in this section, on the second line of `user.js` and in the TUNED FOR of both CSS files to the new version.
