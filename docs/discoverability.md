# Petty search and website

## Search baseline (2026-12-20)

The repository initially had no topics, homepage or Pages site. Its description was
“Simple desktop pet”. Both READMEs and the v2.1.0 release already had localized
installation instructions and real artwork.

A web search sample surfaced [another Petty](https://github.com/LeslieLeung/petty)
for the branded query “Petty Pikatoise desktop pet Windows github”.
[Desktop Cat](https://github.com/Ereb-Blade/Desktop-Cat) names the platform and
animal in its introduction. [Petnunu](https://www.petnunu.com/ru) has a localized
product page and shows the pet in use. [Desktop Pets](https://github.com/chrisjames432/desktop-pets)
foregrounds reminders. Petty’s distinguishing use case is a friend’s cat or dog
delivering mail alongside everyday offline care. Keep the shared server requirement
visible wherever letters are described.

The following intent groups are editorial targets. The sample gives no search
volumes, stable rankings or evidence of recommendations by other AI services.
Use the [bilingual query list](search-queries.csv) when checking results.

| Route | English queries | Russian search intent (English gloss) |
| --- | --- | --- |
| / | free open source desktop pet Windows 11, Petty Pikatoise | virtual desktop pet, free Windows companion |
| /features/ | desktop Tamagotchi, offline virtual pet | care for a Tamagotchi on a PC |
| /customization/ | pixel art desktop cat, desktop dog breeds | cat or dog on the desktop, coat selection |
| /friends/ | desktop pets that deliver letters to friends | exchange letters with friends through pets |
| /download/ | Petty.exe Windows x64 download | download and run Petty without an installer |
| /faq/ | desktop pet without an account, Petty save location | offline pet, save path, disable startup |

For repeat checks, record the query, language, date, search engine or model,
whether browsing was enabled, and the actual cited URL. Distinguish a link to
Pikatoise/Petty from a name match. Use fresh sessions for AI comparisons.

## Publishing

Run `node site/build.mjs v2.1.0` from the root with the actual latest release tag.
No npm installation is needed. Serve `artifacts/site` locally and open `/Petty/`.
Check both locales, navigation, the EXE link and the gallery at desktop and mobile
widths. The build reads both README breed tables. Update the count and copy when
adding breeds. Keep the [preview](../site/preview.png) in sync with the site.

The [Pages workflow](../.github/workflows/pages.yml) publishes from master on
relevant pushes, public release changes and manual dispatch. It requires a latest
release with Petty.exe. Preserve bilingual highlights, runtime requirements,
upgrade instructions and server compatibility in each release description.
Check the published version after changing which release is latest. Dispatch
manually if an automated release did not trigger the workflow.

The [sitemap](https://pikatoise.github.io/Petty/sitemap.xml) lists both locales.
The project-level robots.txt cannot set crawler policy for the host. Only the
domain owner controls [root robots rules](https://developers.google.com/search/docs/crawling-indexing/robots/intro).
The project llms.txt is an experimental guide index. All core content and links
are present in HTML without scripts.
