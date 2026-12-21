# magic-yard-website

The website of a dog shelter, built with [Astro](https://astro.build) and
published at https://magic-yard-marianella.github.io/magic-yard-website/.

## Development

Use Node.js 22.23.4 or later.

```bash
npm ci           # install the packages
npm run dev      # local server at localhost:4321
npm run build    # run the checks and build the site into dist/
npm run format   # format the code
```

`npm run photo -- <name> <file>` makes a smaller copy of a photo in
`data/photos/`, without its location data.

## Publishing

Push a branch to publish it. GitHub merges it with `main`, runs the build and,
if that passes, publishes the result and deletes the branch. If it fails, `main`
stays as it was and an issue is opened.

GitHub doesn't let the workflow merge changes to `.github/workflows/`. Once the
branch has passed its checks, run `git push origin HEAD:main` and delete it.

The rules for `main` are in [ruleset-main.json](.github/ruleset-main.json), and
the instructions for Claude are in [CLAUDE.md](CLAUDE.md).

If the repository has a `NOTIFY_URL` secret, failures and new issues are also
sent there as plain text, for example to an [ntfy](https://ntfy.sh) topic.
