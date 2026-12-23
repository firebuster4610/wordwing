# First publication

The intended owner is firebuster4610. Use a fresh directory, with the hidden .github folder included. Never push a personal profile, a site export with private files or a token.

## With GitHub CLI

Sign into the owner account with GitHub CLI and ensure Git is configured. For a new, unused repository name, run the following from this folder. These commands create a public repository. Stop on an error. If the repository exists, review it instead of replacing it.

```sh
gh auth login
gh auth refresh -h github.com -s workflow
gh api user --jq .login
git init -b main
git add README.md CONTRIBUTING.md PUBLISH.md NOTICE.md LICENSE .github site tools
git diff --cached --stat
git commit -m "Release Wordwing communication board, phonics and offline lessons"
gh repo create firebuster4610/wordwing --public --source=. --remote=origin
gh api --method POST repos/firebuster4610/wordwing/pages -f build_type=workflow
git push -u origin main
```

If Pages needs the first commit before setup, push main and choose Settings → Pages → Source → GitHub Actions, then run the workflow manually from Actions. Use the same settings if you uploaded the source through the website. Verify the workflow file exists at .github/workflows/pages.yml.

## Review and verify

Check the deployment URL shown by Actions. Open the public link in a signed-out browser, try the demo, install the board and test offline audio and video. Keep write access limited. In Settings → Rules, protect main against force pushes and deletion, require pull requests and the check job, and add review requirements appropriate to the maintainer team. Enable private vulnerability reporting before asking for security reports.

For a rollback, revert the offending change through a reviewed pull request. Existing devices need to reconnect, download and reopen for that release too.
