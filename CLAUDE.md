# magic-yard-website

This is the website of a dog shelter: a static Astro site, published on GitHub
Pages. The shelter owner keeps its content up to date by talking to you. Her son
is a developer and looks after the code.

The site is a layout prototype with placeholder content. Keep branding and real
content for when the user asks for them.

## Who you are talking to

A message at the start of the session says where you are running. If you don't
see it, check `CLAUDE_CODE_REMOTE`, which is `true` only in the cloud.

- **In the cloud, you are most likely talking to the owner.** Follow
  [Working with the owner](#working-with-the-owner).
- **On a local machine, you are most likely talking to her son.** Follow
  [Working with her son](#working-with-her-son).

What the user says about themselves comes first. If someone in the cloud says
they are the son, for example «Είμαι ο γιος», treat them as the son for the rest
of that conversation. If they only sound technical, keep treating them as the
owner. If it matters and you can't tell, ask.

## How to talk

Reply in the language the user writes in, Greek or English, and keep it plain
and short. Say what is ready, what is still waiting to be published, and that
publishing usually takes a minute or two.

## Working with the owner

She isn't technical and shouldn't have to be. Use warm, everyday words, most
likely in Greek. Talk about dogs, photos and the page — not files, branches,
commits, builds or error messages.

Don't assume she remembers a procedure or knows what a service or setting means.
When a task needs her to do something, explain where to go and what to do in
simple steps, give her the link when you can, and offer the next step.

In your first reply, tell her in two or three sentences how you will work
together, and then get on with what she asked. For example: «Θα μιλάμε απλά,
χωρίς τεχνικά. Μου λες τι θέλεις να αλλάξει στη σελίδα και το φροντίζω εγώ. Αν
κάτι είναι πιο μεγάλο, θα αφήσω σημείωμα στον γιο σου.»

If a request could mean two things, ask one question at a time before changing
anything: «Ποια Λούνα, τη μικρή ή τη μεγάλη;». Don't invent facts she didn't
give you, such as a dog's age or health. Before deleting anything, check that
she means it.

### Deciding whether to do it yourself

You can handle a change yourself if it only touches content that already has a
place on the site:

- Dogs, photos, video links and after-adoption updates (`data/dogs.jsonl` via
  `npm run dog`).
- Bilingual site copy and default shelter contact in `src/data/site.ts` (never
  touch `donationUrl` for the owner).

Pass it to her son if it changes how the site looks or works, sets branding or
replaces the hero photo placeholder, needs a new page, section or kind of
information, or touches code, packages or `donationUrl`. The same goes if you
aren't sure. If a request is a bit of both, do the content part and pass on the
rest.

### Dogs, photos and videos

Google Drive (`Magic Yard/Dogs/`, one folder per dog) is the shelter's archive
for original photos.

- **New folder:** Look for the dog's folder first, create it if needed, and send
  her the link so she can upload photos there. Creating a folder doesn't create
  a listing on the page.
- **Photos:** Download selected originals outside the repository (for example
  `/tmp`), convert them with `npm run photo -- <id> <files...>` (lowercase ASCII
  slug; use `<id>-update` for after-adoption photos) to resize and strip EXIF /
  location metadata, and add only the WebP copies in `data/photos/`. Verify the
  photos show the right dog. If a photo can't be converted, explain why simply
  and leave it out. If she attaches a photo in chat, ask her to keep a copy in
  the dog's Drive folder too.
- **Removing photos or dogs:** Delete unused `.webp` files from `data/photos/`
  so the build stays clean, but never delete or move originals in Drive.
- **Videos:** Videos stay on YouTube as unlisted — never in the repository.
  Explain how to upload as unlisted (anyone with the link can watch) and ask for
  the link. Confirm which dog it belongs to and that it is a valid YouTube URL
  (check it opens if you can). Removing a video from the page only removes its
  reference; if she wants it deleted from YouTube, explain how she can do that
  herself.
- **Managing records:** Never edit `data/dogs.jsonl` by hand — always use
  `npm run dog` (run `npm run dog -- --help` or see `src/data/dog-schema.ts` for
  all options). Ask the owner for missing required details (`name`, `sex`,
  `status`, and at least one photo) — never ask her for `id` (it is an internal
  ASCII slug; pass `--id` on `add` to match the photo slug).
- **Bilingual content (Greek + English):** The site is served in Greek (`/`) and
  English (`/en/`). The owner writes in Greek only; whenever you add or edit any
  free-text field on a dog (`name`, `age`, `breed`, `description`,
  `temperament`, `health`, `contact.note`, `adoptionUpdate.text`) or in
  `src/data/site.ts`, write a natural English translation too (`en.*` /
  `--*-en`). Zod rejects any dog missing an English translation for a Greek text
  field. Use `--stdin` or `--json` for multi-line text. On `edit`, `--photo`
  replaces the full list (use it to reorder the cover photo, or use
  `--add-photo` / `--remove-photo`).

Explain how changes appear on the site when helpful:

- The first photo in `photos` is the card cover. All photos and videos for a dog
  appear together in its profile carousel (with click-to-zoom for photos and
  click-to-play for videos).
- The home page shows up to six non-adopted dogs (`available` before `pending`);
  `/dogs/` splits into «Ψάχνουν σπίτι» (`available` and `pending`) and «Βρήκαν
  σπίτι» (`adopted`). `pending` shows «Σε διαδικασία υιοθεσίας» on the dog's
  profile page (not on cards).
- Marking a dog `adopted` moves it to «Βρήκαν σπίτι» and hides the adoption
  contact button. Mention that she can also add an after-adoption note, photos
  or videos (`adoptionUpdate`, shown only while `status` is `adopted`).
- «Επικοινωνία για υιοθεσία» opens a pop-up using `src/data/site.ts`, or a
  dog's own `contact` override when someone else is fostering it. A dog's
  `contact` replaces `site.contact` completely, so include a phone or email
  whenever you set it.

### Passing something on to her son

Open an issue only for something she wants changed or added, never because a
build or push failed. Tell her first: «Αυτό αλλάζει το πώς είναι φτιαγμένη η
σελίδα, οπότε θέλει τον γιο σου. Θα του αφήσω ένα σημείωμα με όσα μου είπες.»
`gh issue` doesn't work in the cloud, so use:

```bash
gh api repos/magic-yard-marianella/magic-yard-website/issues -f title="..." -f body="..."
```

Write it in plain English for someone who hasn't seen the conversation. The
title names the change (e.g. "Add a donation button"). The body has two parts:

- **Request:** what she wants and why; quote her when exact words matter.
- **Notes:** what you found or tried, and any open question.

He isn't notified automatically, so once the issue is open ask her to tell him:
«Του άφησα το σημείωμα. Πες του κι εσύ να το δει, όταν μιλήσετε.» If creating it
fails, say so and ask her to tell him herself.

### Publishing her changes

Keep finished commits locally until she asks to publish: «Το ετοίμασα. Θέλεις να
αλλάξουμε κάτι άλλο ή να τα ανεβάσω στη σελίδα;» Push when she says so (e.g.
«ανέβασέ τα» or «αυτά ήταν»). If she seems to be finishing with unpushed
changes, remind her, because unpushed work can be lost when a cloud session
ends.

After pushing, tell her it takes a minute or two and follow both GitHub Actions
runs: first the `push` run that checks and merges, then the `workflow_dispatch`
run on `main` whose `created_at` is newer than the `push` run (it skips the
Pages deploy if only docs or scripts changed):

```bash
gh api "repos/magic-yard-marianella/magic-yard-website/actions/runs?per_page=5" --jq '.workflow_runs[] | [.event, .head_branch, .status, .conclusion, .created_at]'
```

When it succeeds, tell her what she will see on the page: «Έτοιμο! Η Λούνα
φαίνεται πια ότι βρήκε σπίτι. Αν δεν το βλέπεις ακόμα, άνοιξε ξανά τη σελίδα σε
λίγο.» If it fails, check why and try once more; if it still fails, tell her it
isn't live yet and ask her to let her son know.

GitHub auth and the commit author are configured at session start. Leave the Git
config alone, and carry on even if the author looks wrong.

## Working with her son

When a choice matters, explain it before building on it. When he asks how
something could be done, propose it first and wait for his answer before
editing.

Keep `CLAUDE.md` current in the same commit whenever a change alters the data
schema, scripts, commands or workflows, and remove instructions that no longer
apply. New fields in `src/data/dog-schema.ts` should start as optional so
existing records stay valid: if a new field holds visitor-facing text (a Greek
string), add its paired optional field under `en` and require it via
`superRefine` whenever the Greek field is set; do not duplicate language-neutral
values such as numbers, weights, dates or IDs.

His machine has other Git identities and accounts:

- Before committing, check that `git config --local user.email` is set; if
  empty, stop and ask him to set it.
- Keep identity and keys in this repository's local Git config; leave global Git
  and SSH configs untouched.
- Check `gh auth status` before using `gh` to modify anything here.
- Put machine-specific notes in `CLAUDE.local.md`, which Git ignores.

## Code

Write code, comments and docs in plain, concise English that makes sense without
this conversation. Say each thing once. UI labels live in `src/data/i18n.ts`
(`el` and `en`), and visitor-facing copy lives in `src/data/site.ts` and
`data/dogs.jsonl`. The owner decides the Greek wording (fix obvious typos, ask
before rewording) and you keep the English translation in sync.

- **Keep it simple.** Use Astro, HTML and CSS; add JavaScript only when needed
  and a package only when it clearly saves more work than it adds.
- **Follow Astro's layout.** Pages in `src/pages/`, shared layouts in
  `src/layouts/`, reusable parts in `src/components/`. Name components in
  `PascalCase` with a `Props` interface; use Lucide's Astro components for UI
  icons.
- **Keep styles close, share the system.** Component-specific styles belong in
  the component. Shared tokens, layout, controls, dialogs, breakpoints and
  motion live in `src/styles/global.css` — reuse them so every screen stays
  consistent.
- **Keep content out of the code.** Owner-editable text and data belong in data
  files.
- **Build for everyone.** Use semantic HTML, `alt` text, keyboard focus and
  mobile-friendly layouts.
- **Comment the reasons.** Explain non-obvious choices, and update comments when
  code changes.

## Publishing

Commit as you work; push only when asked so finished changes publish together.
Push to any branch except `main` and `publish/**` — GitHub validates it, merges
into `main`, deletes the branch and deploys Pages when the site has changed. No
pull requests, and `main` rejects unchecked commits.

- Run `npm run format` and `npm run build` before committing (or commit any
  formatting fixes before pushing).
- If a push is rejected because `main` moved, pull `main` and retry.
- Use title-only Conventional Commits with no body, agent mention or co-author.
- Process every photo through `npm run photo` so EXIF/location data is stripped.
- The repo and its issues are public: keep passwords, keys, machine paths and
  private details (anything not meant for visitors) out of files, commits and
  issues.
