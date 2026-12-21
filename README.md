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

Original photos live in Google Drive under `Magic Yard/Dogs/`, one folder per
dog. `npm run photo -- <name> <file> [more photos...]` makes smaller WebP copies
in `data/photos/`, without their location data. It supports JPEG, PNG, HEIC,
HEIF, WebP, GIF, TIFF, AVIF and BMP. For animated images it uses the first frame.

## Publishing

Push a branch to publish it. GitHub merges it with `main`, runs the build and,
if that passes, publishes the result and deletes the branch. If it fails, `main`
stays as it was.

GitHub doesn't let the workflow merge changes to `.github/workflows/`. Once the
branch has passed its checks, run `git push origin HEAD:main` and delete it.

The rules for `main` are in [ruleset-main.json](.github/ruleset-main.json), and
the instructions for Claude are in [CLAUDE.md](CLAUDE.md).
