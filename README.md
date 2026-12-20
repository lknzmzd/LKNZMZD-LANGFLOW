# LKNZMZD LangFlow

Learn everyday German from a page you are already reading. Save an unfamiliar word, rehearse it, then start a reading session that swaps familiar translations back into German.

![An illustrated Berlin skyline with the Brandenburg Gate and a yellow tram](web/berlin.svg)

[Cloudflare setup](docs/CLOUDFLARE.md) · [Project issues](https://github.com/lknzmzd/LKNZMZD-LANGFLOW/issues)

## Version 1.0.0

- Learn 92 German entries across seven everyday topics. Choose Azerbaijani (default), English or Turkish for meanings, with lookup in both directions. Each entry has two original German examples.
- Select a word on an ordinary webpage and click the Chrome toolbar icon. Type a custom translation or request Chrome’s on-device translation where supported. The first use may require a language pack. Pronunciation needs a local German voice.
- Save words to language-specific decks, export a CSV, set a daily goal and practice due cards. Again schedules a retry in ten minutes. Good advances one step and Easy advances two through 1, 3, 7, 14, 30 and 60 days.
- Enable reading practice for an open article. Correctly reviewed, unambiguous single words replace up to four occurrences each, capped at 30 total. Hover to see the original. Use Restore page or reload. This is a word-level memory aid. It does not inflect German or translate whole sentences.

## Build and try it locally

Use Python 3.10+ and Node.js 20+ for tests. The production build only needs Python's standard library. No package install, API keys or database are required.

```sh
LANGFLOW_ORIGIN=http://localhost:8788 python3 build.py
python3 -m http.server 8788 --bind 127.0.0.1 --directory dist
```

Open [the local dashboard](http://localhost:8788) in Chrome. At `chrome://extensions`, enable Developer mode, select **Load unpacked** and choose `build/chrome`. Reload the dashboard. Choose **Connect extension**, then **Continue to extension** and check the website in the approval tab before allowing access. Select **Connected** to disconnect.

The popup's **Review offline** button opens a packaged dashboard even without a web deployment. **Open website** uses the exact address configured at build time.

## Production

Follow the [GitHub to Cloudflare Pages guide](docs/CLOUDFLARE.md). The default build target is `https://lknzmzd-langflow.pages.dev`. Verify ownership and the actual production origin before distributing the Chrome package. Set `LANGFLOW_ORIGIN` to override the default and rebuild. Never use a preview address as your production origin.

```sh
python3 build.py
python3 tests/package.py
node --test tests/*.test.js
```

| Build output | Purpose |
| --- | --- |
| `dist/` | Cloudflare Pages output, including the guide, privacy page and extension download |
| `build/chrome/` | Load this directory in desktop Chrome |
| `dist/downloads/LangFlow-Chrome.zip` | Unpack before installing |
| `build/LangFlow-Cloudflare.zip` | Static distribution, with index.html at the archive root |

## Storage and permissions

The web app stores its own deck in local storage. After explicit pairing it switches to the active Chrome profile’s extension deck. Disconnect to return to the web deck. The two decks remain separate, with no automatic merge or cross-device service. Export each language before clearing data. The CSV is a readable export and cannot be reimported here.

The popup uses `activeTab` and `scripting` for selections and opt-in reading sessions, and `storage` for vocabulary. The bridge runs only on the built-in dashboard host, validates the origin and top frame, and requires approval in an extension page before exposing any saved data. Once approved, the site can edit or delete cards. Disconnect from the popup to revoke access. No remote scripts are loaded. The content of an article stays in that tab.

The extension is distributed here for unpacked installation. Chrome Web Store publication and hosted accounts are outside this release.
