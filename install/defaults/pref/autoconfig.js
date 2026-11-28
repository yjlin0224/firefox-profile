// Firefox's autoconfig: it makes Firefox run firefox.cfg (next to firefox.exe) at every
// startup. This file comes from this repo's install/, and `task autoconfig:install` copies it
// to the install folder's defaults/pref/.
pref("general.config.filename", "firefox.cfg");
// The .cfg is plain text; by default Firefox expects its bytes to be shifted by 13.
pref("general.config.obscure_value", 0);
// The .cfg runs with chrome privileges, because it needs Services and the windows. Developer
// Edition (the aurora update channel) runs it that way by default (checked in 159 without this
// line); release and beta builds run it in a sandbox unless this pref is false. Firefox reads
// the pref only from the default branch, so it has to be set here, not in the .cfg or in
// user.js.
// Firefox: nsReadConfig.cpp (sandboxEnabled comes from MOZ_UPDATE_CHANNEL, then this pref).
pref("general.config.sandbox_enabled", false);
