# EPHPHATHA — site + design prototype (prot2, prot1)

`prot2` ("Forêt & terracotta") is the live site, deployed at https://ephphatha.africa/ from `dist/prot2/`.
`prot1` ("Nuit & or") is the alternative direction kept for comparison: still `noindex`, titled `[PROTOTYPE] …`.
Both were made from "EPHPHATHA Redesign Directions" (`34700/EPHPHATHA Redesign Directions.pdf`), filled with
the content of https://ephphatha.africa.

| Page | Direction | Look | Address |
|---|---|---|---|
| `prot2` | 3, "Forêt & terracotta" | warm cream, forest green, terracotta; Plus Jakarta Sans + Inter Tight | https://ephphatha.africa/ (live) |
| `prot1` | 2, "Nuit & or" | near-black, gold, ivory text; Plus Jakarta Sans + Manrope | prototype only, not published |

## What is interactive

Mobile menu, service detail sheets, language chips (available / coming soon), FAQ accordion, free-trial booking
dialog ("Réserver maintenant", opened from the hero, the services, the language panel and the "Commencez votre
parcours" card; also used for "notify me" and proposal requests). Layouts checked at 320, 360, 390, 768, 1024 and
1440 px.

**Analytics.** PostHog US cloud is enabled: the project API key (`phc_…`) lives in `src/shared/analytics.mjs`
(`POSTHOG_KEY`, `POSTHOG_HOST`). Empty the key to disable it — nothing is injected and the pages stay fully
offline. While enabled, the only external host allowed anywhere (build guards,
publish checks, QA) is `*.posthog.com`. Tracked events: automatic pageview, `layer_open` (menu / service sheet /
trial dialog), `form_success` (simulated form kind + mode) and `whatsapp_click` (area only — never form data).

**Nothing is ever sent** by the forms (except PostHog analytics when enabled). Forms validate, wait a moment,
then show a summary and a prefilled WhatsApp link that the visitor opens themselves. The pages contain no other
network call. `prot2` is the indexable live site; `prot1` stays `noindex`, titled `[PROTOTYPE] …`.

## Languages (prot2 only)

`prot2` follows the device: every visit starts in the phone/browser language (fr, en or pt; any other language -> English).
There is no language button on the page. `?lang=en` / `?lang=pt` / `?lang=fr` forces a language (testing, sharing; kept for the
tab). `prot1` is French only.
The page stays written in French: `src/shared/i18n.js` swaps the displayed texts using the dictionary built by
`content/i18n.mjs` (keys = the French texts, so the build fails if a text of `content.mjs` has no translation).
To correct a wording, edit its line in `content/i18n.mjs` and rebuild. EN/PT are a first draft, to be read by a native speaker.
Elements whose text mixes markup (`<span>`, `<strong>`) are translated as one sentence with `data-i18n-block`.

## Layout

```
content/    texts and data shared by both pages (content.mjs), French typography helper (typo.mjs)
src/shared/ base.css (reset, layers, accordion, reveal) + common.js (all behaviour, driven by data-* attributes)
src/prot1/  page.mjs (markup) + style.css (skin)
src/prot2/  page.mjs + style.css
assets/     self-hosted fonts (woff2 + licences), images (webp), icons, og/ share images (1200x630)
scripts/    build.mjs, publish.mjs, og.mjs, lib/cdp.mjs (small headless-Chrome driver)
tests/      qa.mjs (browser QA) and contrast.mjs (WCAG AA audit), both run on dist/ or on the published pages
dist/       build output (git-ignored)
```

Each page is one `index.html` with its CSS and JS inlined, plus `assets/`. All paths are relative, so `prot2`
can be uploaded as-is to the web root (or any subfolder).

## Commands (Node 22+, no dependency to install)

```
node scripts/build.mjs [prot1|prot2]   # build into dist/ (fails on: external resource other than PostHog,
                                       #   root-relative path, CSS url() outside assets/; prot2 must stay
                                       #   indexable with og:url on ephphatha.africa, prot1 must stay
                                       #   noindex + "[PROTOTYPE]" title)
node scripts/og.mjs                    # regenerate assets/og/prot1.jpg and prot2.jpg (needs Chrome)
node tests/qa.mjs [prot1|prot2]        # browser QA of dist/ (135 checks): no overflow at 320 to 1440 px, menu / sheets /
                                       #   dialogs by keyboard and focus return, accordions, language chips, both forms
                                       #   valid and invalid, no console error, no request leaving the page, no-JS fallback
node tests/contrast.mjs [prot1|prot2]  # WCAG AA contrast of every text colour pair in every state (menu, sheets, dialogs)
node scripts/publish.mjs               # build + final checks + copy into ../../ephphatha-preview/prot1 and prot2
node scripts/publish.mjs --publish     # same, then commit and push the preview repo (live in about a minute)
```

Set `CHROME_PATH` if Chrome is not in a standard location. Set `QA_BASE=https://mjg-tech.github.io/ephphatha-preview/`
to run `tests/qa.mjs` against the published pages instead of `dist/`.

## Changing things

- Wording, services, FAQ, language list, contact details: `content/content.mjs` (both pages follow).
- One page's look: its `style.css`; one page's structure: its `page.mjs`.
- Behaviour (forms, sheets, accordions): `src/shared/common.js`. Elements opt in with `data-*` attributes.
- After any change: build, look at it, run `tests/qa.mjs` and `tests/contrast.mjs`, add a line to `../CHANGELOG.md`,
  commit, then publish.
- `../scripts/build_preview.py` (the root preview) must keep `prot1` and `prot2` in its `KEEP` set, or a rebuild of
  the root would delete them.
