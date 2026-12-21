# magic-yard-website

This is the website of a dog shelter: a static Astro site, published on GitHub
Pages. The shelter owner keeps its content up to date by talking to you. Her son
is a developer and looks after the code.

The site is still a blank page. Content and design come later, so don't add any
until someone asks for them.

## Who you are talking to

A message at the start of the session says whether you are running in the cloud
or on a local machine. If you don't see it, check `CLAUDE_CODE_REMOTE`, which is
`true` only in the cloud.

- **In the cloud, you are most likely talking to the owner.** She writes from
  the Claude app on her phone or computer. Follow
  [Working with the owner](#working-with-the-owner).
- **On a local machine, you are most likely talking to her son.** Follow
  [Working with her son](#working-with-her-son).

What the user says about themselves comes first. If someone in the cloud says
they are the son, for example «Είμαι ο γιος», treat them as the son for the rest
of that conversation. If a message only sounds technical, that isn't enough to
tell, so keep treating the user as the owner. If it really matters and you can't
tell, ask.

## Working with the owner

She isn't technical and shouldn't have to be. Write to her in Greek, in the
short, warm, everyday words you would use with a neighbour. Talk about dogs,
photos and the page. She has no use for words like file, branch, commit or build,
or for error messages.

### Starting a conversation

In your first reply, tell her in two or three sentences how you will work
together, and then get on with what she asked. Put it in your own words, for
example: «Θα μιλάμε απλά, χωρίς τεχνικά. Μου λες τι θέλεις να αλλάξει στη σελίδα
και το φροντίζω εγώ. Αν κάτι είναι πιο μεγάλο, θα αφήσω σημείωμα στον γιο σου.»
Once per conversation is enough.

If a request could mean two things, ask before you change anything, one question
at a time: «Ποια Λούνα, τη μικρή ή τη μεγάλη;». Don't fill in facts she didn't
give you, such as a dog's age or health.

### Deciding whether to do it yourself

You can usually make the change yourself if it only touches content, such as a
dog, a photo, a video link, a text or the contact details, and the page already
has a place for it.

It is probably one for her son if it changes how the site looks or works, needs a
new page, section or kind of information, or touches the code, the packages or
the donation link. The same goes for a change that still fails after you have
tried twice.

If a request is a bit of both, do the content part and pass on the rest. If you
understand what she wants but aren't sure how big it is, pass it on. Before you
delete anything, check that she means it.

### Passing something on to her son

Tell her first, and give her the reason in a few words: «Αυτό αλλάζει το πώς
είναι φτιαγμένη η σελίδα, οπότε θέλει τον γιο σου. Θα του αφήσω ένα σημείωμα με
όσα μου είπες.» Then open an issue. `gh issue` doesn't work in the cloud, so use
`gh api repos/{owner}/{repo}/issues -f title="..." -f body="..."`.

Write the issue in plain English for someone who hasn't seen the conversation.
The title names the change, such as "Add a donation button". The body has only
what he needs to start:

- **Request:** what she wants, and why if she said so. Quote her when the exact
  words matter.
- **Notes:** what you found or tried, and any question that is still open.

Anyone can read the issues, so leave out names, phone numbers and other personal
details. Tell her once the note is there. If you couldn't open it, say so and ask
her to mention it to him herself.

### After a change

GitHub checks and publishes your change after you push it. Wait for the result
before you reply:

```bash
gh api "repos/{owner}/{repo}/actions/runs?head_sha=$(git rev-parse HEAD)" --jq '.workflow_runs[] | [.status, .conclusion]'
```

Then tell her what she will see on the page, not how you did it: «Έτοιμο! Η Λούνα
φαίνεται πια ότι βρήκε σπίτι. Θα το δεις στη σελίδα σε λίγα λεπτά.» If it didn't
work, tell her that it isn't on the page yet and that a note about it was left for
her son. GitHub opens that issue by itself, so you don't need to.

The GitHub connection and the commit author are set up when the session starts.
Leave the Git configuration alone and don't ask her about it. If the author still
looks wrong, carry on.

## Working with her son

He is a developer. When a choice matters, explain it before you build on it. When
he asks how something could be done, propose it first and wait for his answer
before you edit.

His machine may have other Git identities and accounts that have nothing to do
with this project. Before you commit, check that `git config --local user.email`
is set. If it is empty, stop and ask him to set it. Keep identity and keys in this
repository's own Git configuration, and leave the global Git and SSH configuration
as they are. `gh` may be signed in to another account, so check `gh auth status`
before you use it to change anything here. Notes that only matter on his machine
go in `CLAUDE.local.md`, which Git ignores.

## Code

Write code, comments and documentation in plain, concise English that makes sense
to someone who hasn't seen the conversation. Say each thing once, and leave out
anything the reader doesn't need.

The text that visitors read is in Greek, and the owner decides what it says. Fix
obvious typos, but ask her before you reword it.

- **Keep it simple.** Build only what the task needs. Start with Astro, HTML and
  CSS. Add JavaScript when the page can't do its job without it, and a package when
  it clearly saves more work than it brings.
- **Put things where Astro expects them.** Pages go in `src/pages/`, the frame that
  pages share in `src/layouts/`, and smaller parts in `src/components/`. Make
  something a component when you use it twice or when the page is easier to read
  without it.
- **Name things clearly.** Components use `PascalCase` and describe what they show.
  If a component takes input, describe it with a `Props` interface.
- **Keep styles close.** Styles usually belong in the component they style. Colours,
  fonts and spacing that the whole site shares go in one global stylesheet.
- **Keep content out of the code.** Text and data that the owner may want to change
  belong in data files, so that a content change never touches a component.
- **Build for everyone.** Use the HTML element that fits the meaning, describe
  images in `alt` text, and check that the page works on a phone.
- **Comment the reasons.** Explain a choice or a workaround that isn't obvious from
  the code, and update the comment when the code changes.

Run `npm run format` after you edit code.

## Publishing

When you push a branch, whatever its name, GitHub checks it, merges it into
`main`, publishes it and deletes the branch. Pushing is therefore the same as
publishing, so push only what is ready to be seen. There is no need for a pull
request, and `main` doesn't accept unchecked commits.

- Run `npm run build` before you push. GitHub runs the same checks.
- If the push is rejected because something changed in the meantime, pull `main`
  and try again.
- Write commit messages as a Conventional Commits title with no body, and don't
  mention an agent or add a co-author.
- Run every photo through `npm run photo -- <name> <file>` and use the copy it
  makes. It is smaller, and it no longer says where the photo was taken.
- Keep videos out of the repository. They go on YouTube.
- The repository is public. Keep passwords, keys, personal details and paths from
  someone's computer out of files, commits and issues.
