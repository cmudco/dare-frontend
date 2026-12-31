<!-- Read .github/CONTRIBUTING.md first. Write "none" in any section that does not apply. -->

## What

<!-- One paragraph. -->

## Why

<!-- The problem this solves. -->

Issue: #

<!-- Not "Closes": the issue stays open until QA has tested it. -->

## How

<!-- The approach, and any decision that is not obvious. -->

## Testing

<!-- What you ran, and what you checked by hand. -->

## Screenshots

<!-- Required for any visible change. Show each relevant state: light and dark, empty and populated, loading and error. -->

## QA guide

<!-- For testers, not reviewers: numbered steps in the app, no code. Write "none" and why if there is nothing to see. -->

1. **Do this.**
   - **Expect:**

## Checklist

- [ ] Branched from `dev` and targets `dev`
- [ ] `npm run app:build` passes
- [ ] `npm run lint` passes
- [ ] `npx prettier --check <changed files>` passes
- [ ] Tried in a real browser against a running backend, in light and dark mode
- [ ] The user manual in `docs/user-guide/` matches any visible change
- [ ] New or changed environment variables are in `.env.example` and
      `docs/reference/configuration.md`
- [ ] `AGENTS.md` or a skill in `.agents/skills/` is updated, if a command or trap changed
- [ ] PRs in other repos are linked, with the deploy order
- [ ] The issue links this PR and has the same QA guide

## AI assistance

<!-- Did an AI coding agent write part of this? Name it, and say what you verified by hand. -->
