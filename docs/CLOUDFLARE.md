# Deploy LangFlow with Cloudflare Workers Builds

This repository is configured as an assets-only Cloudflare Worker. Workers Builds connects GitHub to the Worker and runs a build command followed by a deploy command on every production-branch push.

## Exact Cloudflare settings

| Dashboard field | Enter this |
| --- | --- |
| Worker name | `lknzmzd-langflow` |
| Git account | `lknzmzd` |
| Git repository | `LKNZMZD-LANGFLOW` |
| Production branch | `main` |
| Root directory | Repository root (leave blank) |
| Build command | `python3 build.py` |
| Deploy command | `npx wrangler deploy` |
| Preview command | `npx wrangler deploy` only if you want preview branches deployed as separate preview versions; otherwise leave Cloudflare's default preview command |
| Build output directory | Not a dashboard field for this Worker; `wrangler.jsonc` points to `./dist` |
| Framework preset | None / Other |
| Build variable | `LANGFLOW_ORIGIN=https://langflow.lknzmzd.com` |

No API key, D1 database, KV namespace or secret is required for this local-first release. Workers Builds can create its own deployment token when you connect the repository.

## Recommended domain

Use **`langflow.lknzmzd.com`** as the permanent public address. It matches the existing LKNZMZD subdomain naming pattern and is the production origin compiled into the website and Chrome extension.

1. In Cloudflare, open **Workers & Pages** and create a Worker from the GitHub repository `lknzmzd/LKNZMZD-LANGFLOW`.
2. Set the Worker name exactly to `lknzmzd-langflow`. It must match `name` in `wrangler.jsonc`.
3. Connect the GitHub repository and enter the exact settings above.
4. Save and deploy. Cloudflare first provides a `workers.dev` address. Check the build succeeds.
5. In the Worker, open **Settings → Domains & Routes → Add → Custom Domain** and enter `langflow.lknzmzd.com`. Cloudflare provisions the route and DNS for a zone managed in the same Cloudflare account. If the domain is not in this account or DNS cannot be provisioned, use the generated `workers.dev` address temporarily and update `LANGFLOW_ORIGIN` before distributing the Chrome ZIP.
6. Confirm `https://langflow.lknzmzd.com` opens over HTTPS. In **Settings → Build → Build variables and secrets**, set `LANGFLOW_ORIGIN` to exactly `https://langflow.lknzmzd.com` (no trailing slash), then trigger a new production build. The build variable is public configuration, not a secret.

Do not point the extension at a guessed `workers.dev` hostname. Use the actual address Cloudflare displays, or the custom domain above after it is active. The build embeds this origin in the extension's allowed website match and connection bridge. If the hostname changes later, rebuild and reinstall the extension.

## GitHub connection and automatic updates

1. Open [Cloudflare Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages).
2. Choose **Create application → GitHub** and authorize Cloudflare to access this repository only.
3. Select `lknzmzd/LKNZMZD-LANGFLOW`, configure the fields above and choose **Save and Deploy**.
4. Open **Settings → Build → Branch control** and verify `main` is the production branch. Enable Preview Builds if you want non-main branches to produce preview URLs.
5. Every push to `main` will run `python3 build.py` and then `npx wrangler deploy`. Inspect build logs in the Worker’s **Deployments → View build history**.

## Local build and manual deployment

Requires Python 3.10+ and Node.js 20+.

```bash
python3 build.py
python3 tests/package.py
node --test tests/*.test.js
npm install
npx wrangler login
npx wrangler deploy
```

The Wrangler configuration serves static files from `dist/`. There is no separate output-directory field in Workers Builds for this setup. The build also creates:
- `build/chrome/` — unpacked Chrome extension
- `dist/downloads/LangFlow-Chrome.zip` — installable ZIP
- `build/LangFlow-Cloudflare.zip` — complete static site archive

## First-use verification

1. Open the production domain and check the home, Cloudflare guide and Privacy pages.
2. Download and extract the Chrome ZIP. At `chrome://extensions`, enable Developer mode and choose **Load unpacked**.
3. Reload the website. Select **Connect extension → Continue to extension**. The extension opens its own approval tab. Verify the origin and choose **Allow connection**.
4. Save a word on the site, review it, and verify the extension popup's **Review offline** dashboard shows the same deck while connected.
5. Disconnect from the website or extension popup and verify the website returns to its separate local deck.
6. Test reading practice on an ordinary article. Only reviewed single-word matches are replaced. Hover to see the original and use **Restore page** to undo.

## Troubleshooting

| Problem | Check |
| --- | --- |
| Worker build says name mismatch | Cloudflare Worker name and `wrangler.jsonc` `name` must both be `lknzmzd-langflow`. |
| Worker build cannot find assets | Confirm build command `python3 build.py` completed and `wrangler.jsonc` points to `./dist`. |
| Connect button offers install even though extension is installed | Confirm the browser address exactly matches `LANGFLOW_ORIGIN`, reload the extension and refresh the website. v1.1 uses a privacy-safe installation probe before asking for access. |
| Extension says the site is not allowed | Check the origin embedded in `build/chrome/manifest.json` and `build/chrome/site.js`; rebuild after changing the build variable. |
| Custom domain does not activate | Check that `lknzmzd.com` is active in the same Cloudflare account and that the custom domain has finished provisioning. |
| Cards appear missing | Check the language, Chrome profile and whether the site is connected. The website and extension decks remain separate until connected. |

For a rollback, use the Worker’s deployment/version history to restore a known-good version. Revert the corresponding Git change before the next production push. Replacing the website does not automatically update an unpacked Chrome extension; download and reload the matching package.

## Official documentation

- [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/)
- [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)
- [Production and preview branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/)
- [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/)
- [Static Assets](https://developers.cloudflare.com/workers/static-assets/)
