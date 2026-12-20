# LKNZMZD LangFlow

Learn everyday German from a page you are already reading. Save unfamiliar words, review them on a schedule, and optionally replace familiar translations with German while reading.

## Version 1.1.0

- 92 German entries across seven everyday topics, with Azerbaijani, English and Turkish meanings and two example sentences per entry.
- Website dashboard, local vocabulary, reverse lookup, daily goals, review queue, CSV export and local German speech.
- Chrome MV3 popup for selected-word lookup, custom translations and opt-in reading practice.
- Privacy-safe website pairing: the website can detect an installed extension without reading its vocabulary. It must be explicitly approved in a dedicated extension tab before the deck is shared.
- Cloudflare Workers Static Assets configuration, GitHub Workers Builds deployment guide and automated GitHub Actions tests.

## Cloudflare deployment

Use **Cloudflare Workers Builds** (not Pages) for this repository.

| Setting | Value |
| --- | --- |
| Worker name | `lknzmzd-langflow` |
| Repository | `lknzmzd/LKNZMZD-LANGFLOW` |
| Production branch | `main` |
| Build command | `python3 build.py` |
| Deploy command | `npx wrangler deploy` |
| Domain | `langflow.lknzmzd.com` |
| Static assets directory | `./dist` in `wrangler.jsonc` |

See [docs/CLOUDFLARE.md](docs/CLOUDFLARE.md) for the full setup, domain activation and connection verification. The Cloudflare Worker name must match `name` in `wrangler.jsonc`.

## Build and test locally

Python 3.10+ and Node.js 20+ are required. The static build uses Python's standard library.

```bash
python3 build.py
python3 tests/package.py
node --test tests/*.test.js
```

To preview the site locally, build for localhost and serve `dist/`:

```bash
LANGFLOW_ORIGIN=http://localhost:8788 python3 build.py
python3 -m http.server 8788 --bind 127.0.0.1 --directory dist
```

For the Chrome extension, open `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose `build/chrome/`. Use the same production origin for the extension and deployed site.

## Generated packages

- `dist/`: Cloudflare static assets and downloadable Chrome package.
- `build/chrome/`: unpacked Chrome extension.
- `dist/downloads/LangFlow-Chrome.zip`: Chrome extension ZIP.
- `build/LangFlow-Cloudflare.zip`: complete static website ZIP.

## Privacy and limitations

All vocabulary and progress remain in local browser storage or Chrome extension storage. There is no account system, remote database, analytics or AI backend in this version. Chrome's on-device Translator may require language packs. Speech requires a local German voice. Reading practice only replaces reviewed single-word matches in selected article text; it does not inflect German or translate whole sentences. The website receives access to the extension deck only after the user approves the pairing request.
