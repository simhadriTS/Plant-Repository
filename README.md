# Simhadri Station Compendium

A static, password-protected copy of the station compendium for GitHub Pages.
The app page, the data and the attachments are encrypted (AES-256-GCM); a password opens them in the browser.

## Put it online

1. Create a repository. Use a **private** one if your GitHub plan offers Pages for private repositories.
2. Upload everything in this folder to the top level of the repository, keeping the folder structure.
   The website accepts 100 files per upload, so send `data/files` separately, in batches. GitHub Desktop has no such limit.
3. Settings > Pages > Build and deployment > **Deploy from a branch** > `main`, `/ (root)` > Save.
4. After a few minutes open `https://OWNER.github.io/REPOSITORY/` and sign in with the view or edit password.

A Pages site is public on the internet even when its repository is private, unless the organization
uses GitHub Enterprise Cloud with private publishing. The passwords are what protect the data, so use long
ones, and get the information-security clearance your organization requires before uploading.

## What each part does

| File | Purpose |
|---|---|
| `index.html` | Sign-in page |
| `sw.js` | Decrypts the app page and attachments on the device; keeps an offline copy |
| `github-runtime.js` | Data, editing, uploads and publishing |
| `ai-report.js` | Compiled report and Claude AI report in the search |
| `data/access.json` | Password-locked copies of the encryption key |
| `data/compendium.enc` | All records |
| `data/app/`, `data/files/` | App page and add-ons; attachments |
| `vendor/` | Fonts and the PDF, Excel and Word readers |

## Search reports

Every search compiles a report on the device: summary, key figures against norm and previous year, trend,
environment, matching tables, notes, gaps and sources. No key is needed.

**Write with Claude AI** sends the question and the matching extract to Claude and shows a written report.
It needs a Claude API key, entered in *AI settings* and never stored in this repository, or the address of a company
relay that accepts Messages API requests and adds the key itself. Figures that aren't in the station data are highlighted.

## Editing

The edit password allows adding, editing and uploading. Changes stay on that device until **Publish** is pressed.
Publishing needs a fine-grained GitHub token limited to this repository with *Contents: Read and write*.

## Refreshing from the station server

Export again from the server, run the site builder, and choose the current `data/access.json` so passwords
and open sessions keep working. Then replace `data/`. This overwrites anything edited only on the GitHub copy,
so edit in one place: the station server or here.

To change a password or withdraw access, build without the old `access.json` and replace all of `data/`.
Copies someone already downloaded, and older versions in the repository history, still open with the old password.
