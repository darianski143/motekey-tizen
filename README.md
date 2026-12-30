# motekey for Samsung TVs

**Hotkeys for your TV remote, on Tizen.** Press Disney+, get Stremio. Press Netflix, get the app you really use. No root needed.

motekey for Samsung TVs (Tizen), made and maintained by Darian ([@darianski143](https://github.com/darianski143)). Its screen comes from [motekey](https://github.com/razandtim/motekey) by Razvan Andrei Timofte, version `8791c67`, changed for Tizen since December 2026. GPL-3.0.

![motekey on a Samsung TV: four app buttons, laid out as on the remote](docs/screens/home.png)

> [!WARNING]
> **Experimental**, and tested on one TV only. You have to sign it for your own TV, which takes a computer and a free Samsung account. There is no ready-to-install download.

## What it does

- **Four buttons, your apps.** Netflix, Prime Video, Disney+ and SWEET.TV can each open any app on your TV.
- **Works while other apps are open**, and after normal standby.
- **Easy to undo.** Choose "TV default", or uninstall it.
- **Stays on the TV.** It never goes online: its service only talks to the TV itself.

## Good to know

- **You see the old app for a moment**, usually 0.4 to 2 seconds. Once in our tests it took 5. Tizen does not let an app catch these buttons, so motekey notices that the button's app has opened and opens yours over it.
- **It also happens from Samsung's menu.** motekey cannot tell the button from the menu, so use it for apps you do not watch.
- **The button's own app must be installed.** Without it the button only opens the store. You do not have to sign in to it.
- **Not every button lights up on the drawn remote.** The TV does not tell apps about 123, Home, power or the app buttons.
- **After you unplug the TV, open motekey once.** With a free Samsung certificate, the TV does not start the service by itself.

## Works with

| TV | Status |
|---|---|
| Q60D (QE50Q60DAUXXH, 2024) | The only tested TV. Disney+ and SWEET.TV work with this version. Netflix worked with an earlier test version. Prime Video not tried yet |
| QN90D (QE55QN90DATXXH, 2024) | Not installed yet. It reports Netflix correctly, which motekey depends on |
| Others | Unknown. It needs Tizen 7.0 or newer, because of the screen's code |

If your remote has other app buttons, add them to `BUTTONS` in [`app/native.js`](app/native.js), and the remote to `REMOTES` in [`app/screen.js`](app/screen.js).

## Install

See [docs/install.md](docs/install.md). Allow 30 to 45 minutes the first time.

## How it works

- [`app/service/buttons.js`](app/service/buttons.js) runs in the background. About three times a second it asks the TV's own API, on port 8001, whether a button's app is on screen. If it just appeared, it opens your app, and tries again up to three times if the old one stays.
- [`app/screen.js`](app/screen.js) is motekey's screen, with the Samsung remote added.
- [`app/native.js`](app/native.js) connects the screen to the TV: it lists the apps, keeps your choices and gives them to the service. On Android this part is Java.

Apps have two ids. On a Q60D, asking about Disney+ by its Tizen id always says "not visible", so motekey asks by store number first.

Test the service on a computer, with a pretend TV (Node.js 18 or newer):

```
node tests/service.test.js
```

To see the screen with sample apps, open `app/index.html` in a browser.

## Changes in motekey

The screen is a copy of version `8791c67` of [motekey's `screen/`](https://github.com/razandtim/motekey/tree/8791c67/screen). Changes made there do not arrive here by themselves.

There is no update check. A package is signed for one TV, so to update, download the new source and install it again. Your choices stay.

## Credits and license

- motekey, its name and its screen: Copyright (C) 2026 [Razvan Andrei Timofte](https://github.com/razandtim).
- The Tizen version: Copyright (C) 2026 Darian ([@darianski143](https://github.com/darianski143)).
- Font: [Outfit](https://github.com/Outfitio/Outfit-Fonts), under the [SIL Open Font License](app/Outfit-OFL.txt).

Free software under the [GNU General Public License v3.0](LICENSE). It comes with no warranty.

motekey is an independent project, not affiliated with Samsung or any brand mentioned here.
