# Bakery demo store

A catalogue store that sends orders to WhatsApp. No database, no payments, no monthly server.

- **Store:** Astro, built into plain HTML
- **Dashboard:** Pages CMS (fields are in `.pages.yml`)
- **Publishing:** GitHub Actions uploads the site to Cloudflare Pages

## Set it up

### 1. Put it on GitHub
Create a new **private** repository called `bakery-demo`, then run this inside this folder:

```bash
git init -b main
git add .
git commit -m "Bakery demo store"
git remote add origin https://github.com/YOUR-NAME/bakery-demo.git
git push -u origin main
```
Source: https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github

The first run in the Actions tab fails. That is expected, because Cloudflare is not connected yet.

### 2. Create the Cloudflare Pages project
Sign in with the **client** Cloudflare account (for practice, your second account):

```bash
npx wrangler login
npx wrangler pages project create bakery-demo --production-branch=main
```
Source: https://developers.cloudflare.com/workers/wrangler/commands/

Do not use "Connect to Git". One GitHub account should link to only one Cloudflare account:
https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/

### 3. Create the API token
In the same Cloudflare account, create a custom token with only **Account > Cloudflare Pages > Edit**, limited to that account. Copy the account ID too.
Source: https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/

### 4. Save them in the repository
GitHub repository > Settings > Secrets and variables > Actions:

| Type | Name | Value |
|---|---|---|
| Secret | `CLOUDFLARE_API_TOKEN` | the token |
| Secret | `CLOUDFLARE_ACCOUNT_ID` | the account ID |
| Variable | `CLOUDFLARE_PROJECT` | `bakery-demo` |

Source: https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets

Then open Actions > Deploy store > Run workflow.

### 5. Connect Pages CMS
Sign in at https://app.pagescms.org with GitHub, install the app for **this repository only**, and open it.
Invite the owner by email under Collaborators.
Source: https://pagescms.org/docs/configuration/collaborators/

## Run it on your computer
```bash
npm install
npm run dev
```
Source: https://docs.astro.build/en/reference/cli-reference/

## Before using it for a real client
- Change the WhatsApp number, shop details, prices and photos.
- Replace the sample reviews with real ones, or delete them.
- Add the FSSAI number.
- Set `"demo": false` in `src/data/settings.json`. This removes the demo strip and lets search engines list the site.
- Set the colours at the top of `src/styles/store.css`.
