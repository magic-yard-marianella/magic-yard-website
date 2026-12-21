# magic-yard-website

The website of a dog shelter, built with [Astro](https://astro.build) and
published at https://magic-yard-marianella.github.io/magic-yard-website/.

## Development

Use Node.js 22.23.4 or later.

```bash
npm ci           # install the packages
npm run dev      # local server at localhost:4321
npm run build    # validate dog data, type-check and build into dist/
npm run dog -- validate  # inspect or edit data/dogs.jsonl via scripts/dogs.mjs
npm run format   # format the code
```

Original photos live in Google Drive under `Magic Yard/Dogs/`, one folder per
dog. `npm run photo -- <name> <file> [more photos...]` makes smaller WebP copies
in `data/photos/`, without their location data. It supports JPEG, PNG, HEIC,
HEIF, WebP, GIF, TIFF, AVIF and BMP. For animated images it uses the first frame.

## Publishing

Push a branch to publish it. GitHub merges it with `main`, runs the build and,
if that passes, updates `main` and deletes the branch. Pages is published only
when the site has changed since its last successful deployment. Documentation
and maintenance scripts alone don't trigger a new deployment. If the build
fails, `main` stays as it was.

Changes to site files, content, dependencies or build configuration trigger a
deployment. In the GitHub Actions run, the `plan` job explains when a deployment
is skipped.

Run the Publish workflow on `main` with the `force` input to redeploy manually.

GitHub doesn't let the workflow merge changes to `.github/workflows/`. Once the
branch has passed its checks, run `git push origin HEAD:main` and delete it.

The rules for `main` are in [ruleset-main.json](.github/ruleset-main.json), and
the instructions for Claude are in [CLAUDE.md](CLAUDE.md).
