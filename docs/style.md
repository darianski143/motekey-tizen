# Style rules

These keep motekey for Tizen looking and sounding like [motekey](https://github.com/razandtim/motekey). Read them before you change the screen, the README or the logo.

## Name and logo

- Write **motekey** in lowercase, also at the start of a sentence. The full name is **motekey for Tizen**.
- Use `assets/motekey-tizen-logo.svg` on light backgrounds and `assets/motekey-tizen-logo-dark.svg` on dark ones.
- Do not stretch, recolour or redraw the logo, and keep the order of its dots.
- Do not use Samsung's or Tizen's own logo. Their names in plain text are fine.

## Colours and font

| | |
|---|---|
| Background, navy | `#14213D` |
| Yellow, for what needs attention | `#FFD166` |
| The logo's dots, in order | `#FF6B6B` `#FFD166` `#06D6A0` `#4CC9F0` `#B388FF` `#FF9F43` |
| Font | Outfit, SemiBold (600) for titles |

## The screen

- The drawn remote must match the real one: same buttons, same places, same proportions.
- The app buttons on the screen are laid out as on the remote.
- Each app shows its own icon, taken from the TV. Without one, show its first letter.
- "TV default" always brings back what the button did before.
- Everything works with the arrows, OK and Back. Nothing needs a mouse.
- Keep the first start and the "Welcome to motekey" animation as they are.

## Words

- English, short and simple, so that someone who does not code understands it.
- Say what the person sees and what to do next.
- Say honestly what was tested, on which TV, and what was not.
- No em dashes and no exclamation marks. The one exception is the "Careful!" warning.

## README

- Keep this order: logo, one line, links, picture, what it does, good to know, works with, install, problems, privacy, how it works, license, credits.
- Put long or technical parts in a folded section.
- Pictures come from the real screen, with sample apps only. Never show an account, an address or a TV's id.
- When a picture changes, give it a new file name. Browsers may keep showing the old one.

## Versions and releases

- Number them `0.1.0`, `0.2.0` and so on. A test version is `0.2.0-beta.1`, and is marked as a pre-release.
- Release notes: at most four short points about what changes for the person using it.

## Never publish

Certificates (`.p12`), passwords, the TV's id (DUID), its serial number, or home network addresses. Check pictures for them too.

## License and credit

- Everything stays under GPL-3.0, with the `LICENSE` file.
- Keep the notes at the top of the files that come from motekey, and Razvan Andrei Timofte in Credits.
