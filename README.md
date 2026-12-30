# Ingredients of belonging

The VALE's online test about what makes people feel they belong in volunteer communities.

- `public/` is the website. `public/index.html` is built from `tools/prototype.html`: edit that, then run `python3 tools/build.py`.
- `api/` holds the server functions on Vercel. They check answers, save them, and pass on averages.
- `google-sheet-script.gs` goes into the Google Sheet (Extensions > Apps Script). Setup steps are at the top of the file.

## Settings in Vercel (Environment Variables)
| Name | What it is |
|---|---|
| `SHEET_URL` | The web app address of the Sheet's script, ending in `/exec` |
| `SHEET_KEY` | The key from Project Settings > Script properties. Secret |
| `SLACK_WEBHOOK_URL` | Optional. Sends feedback to Slack. Secret |

This repo is public. Never put answers, keys or webhook addresses in it.

If something doesn't save, open `/api/health` on the site. It says what to fix.

## Testing
`npm test` checks the saving. `node test/dev-server.js` runs the site on your computer with a stand-in Sheet.

If you change the questions or answer options on the page, change `lib/fields.js` too, or tests will be refused.

## To do
- Compare visitors with other people instead of the workshop groups. `/api/averages` gives the counts once there are 30 usable tests, but the results page doesn't use them yet.
