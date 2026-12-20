# Connect LangFlow to Cloudflare Pages

Use Cloudflare's GitHub integration to build the dashboard and Chrome download together. A push to the production branch triggers a new deployment once the connection is in place.

## First deployment

1. Open [Workers & Pages](https://dash.cloudflare.com/?to=/:account/workers-and-pages) in the intended account. Check for an existing LangFlow Pages project before creating one.
2. Select **Create application**, follow the **Pages** link, then select **Import an existing Git repository**.
3. Choose GitHub and give the Cloudflare GitHub app access to **lknzmzd/LKNZMZD-LANGFLOW** only. Select the repository and **Begin setup**.
4. Enter the build settings in the table below. Save and deploy. Open the production URL on the deployment screen.

| Setting | Value |
| --- | --- |
| Project name | `lknzmzd-langflow` if available |
| Production branch | `main` |
| Framework preset | None |
| Root directory | Leave blank for repository root |
| Build command | `python3 build.py` |
| Build output directory | `dist` |
| Python | Pages build image with Python 3.10 or later |
| Secrets | None |

## Make the Connect button work

The default build targets `https://lknzmzd-langflow.pages.dev`. This is a proposed hostname. Check the URL that Cloudflare actually assigns. Use only a domain you control.

If the hostname differs, set the Pages production build variable `LANGFLOW_ORIGIN` to the exact HTTPS origin, without a path or trailing slash, and redeploy. The build writes the same origin into the site's configuration, the packaged popup and the only content-script match. The variable is public. Do not put credentials in it. Preview deployments stay independent of the production extension.

To use a custom domain later, add it to the Pages project under **Custom domains**. Confirm the DNS changes and wait for HTTPS to become active. Set the build variable, deploy again and replace the old extension with the rebuilt package. A domain change creates a new local web deck. Export your old deck first.

## Verify the deployment

- Confirm the Pages production deployment is successful and its source commit matches GitHub main.
- Open the homepage, Cloudflare guide and Privacy links. Check that the guide displays the production origin. Check that the Chrome ZIP downloads.
- Choose **Connect extension**. Extract the ZIP and open `chrome://extensions` in desktop Chrome. Enable Developer mode, load the unpacked folder containing the manifest, then reload the homepage.
- Choose **Connect extension → Continue to extension**. Verify the origin in Chrome's approval tab. Choose **Allow connection**. The site should display **Connected**.
- Save **vereinbaren**, open Review and choose Good. Open the popup’s offline dashboard and confirm the same word appears in Vocabulary. Disconnect and confirm the independent web deck returns.
- To test reading practice, switch to English and save **das Wasser**. Rate it Good. Open an ordinary page with the word “water” inside a paragraph. Choose **Start on page** in the popup. Hover over the replacement and use **Restore page**.

## Operations

| Symptom | Action |
| --- | --- |
| Repository missing | Check the selected GitHub account and Cloudflare app’s repository access. |
| Build fails | Check the build log, repository root, exact command and Python version. |
| Blank site or missing ZIP | Check that the output folder is `dist`. Do not deploy the source folder. |
| Connect keeps showing installation | Match the configured origin to the address bar, update the unpacked package, reload the extension and refresh the tab. |
| Previous cards appear to be missing | Check the language, linked status, browser profile and website address. Web and extension decks remain separate. |
| On-device translation or speech unavailable | Use manual meanings or a supported language pack and installed local German voice. |

For a rollback, open the Pages project’s deployments list and use **Rollback to this deployment** on a known-good production build. Revert the corresponding Git change before the next release. Replacing the website does not update unpacked Chrome installations. Keep the unpacked folder path stable when updating to preserve the extension ID.

## References

[Pages Git integration](https://developers.cloudflare.com/pages/get-started/git-integration/) · [Build image](https://developers.cloudflare.com/pages/configuration/build-image/) · [Custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/) · [Rollbacks](https://developers.cloudflare.com/pages/configuration/rollbacks/) · [Chrome unpacked extensions](https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world#load-unpacked)
