# Review decisions

A review file holds the numbered findings of a code review, for the maintainer to decide on. Put it in `.scratch/<feature>/reports/<ticket>-review.md`. A file is the only place the maintainer can tick a box: a chat reply can't be edited.

## Format

```markdown
# 05b review: your decisions

Put one mark in each box, then tell the agent you are done:

- `[x]` approve the proposed fix
- `[?]` question (write it after `Q:` under the item)
- `[ ]` not interested

## Spec

- [ ] **1. The idle poll throws.** Fix: make the poll fields optional and add a mapping test.

## Standards

- [ ] **2. Store methods repeat one error pattern.** Fix: add a wrapper.
```

- Keep the numbers and the Spec and Standards sections of the review.
- Write each item as the problem and the proposed fix, in one or two lines.

## Steps

1. Write the file with every box empty. Tell the maintainer, then stop.
2. When the maintainer says they are done, act on each `[x]` item. Leave each `[ ]` item alone.
3. Answer each `[?]` item on an `A:` line under its `Q:` line. Act on it only if the question says to.
4. Under each `[x]` item, add one outcome line:
   - `Done.` when you made the proposed fix.
   - `Changed: <what differs>` when you made a different fix.
   - `Dropped: <reason>` when you made no fix.
5. Run `bin/review-status <file>`. The step is done when it prints nothing. The Stop hook runs it on each changed file in `reports/`.
6. When instructed to (ideally: after a `code-review` session has been acted on, i.e. issues found and fixes implemented), put the decisions in the pull request write-up. See "Pull request write-up" in `docs/writing-style.md`.

The pull request then holds the record, so the maintainer can delete the file. Older files answer on a `Decision:` line, which `bin/review-status` also accepts.
