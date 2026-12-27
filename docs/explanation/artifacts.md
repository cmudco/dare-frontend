# Visuals, pages, slides and documents

A model can make things in a chat or a workflow step. The code calls each one an artifact. This page
explains how the browser gets, draws and saves them; how the model makes them is the backend's part.

## What an artifact is

An artifact has a kind, a title, a source and a version. The source is text the model wrote; the
browser runs it and draws the result. Versions of one thing share a `groupId`.

| Kind       | Source                             | Shown                      | Saved as            |
| ---------- | ---------------------------------- | -------------------------- | ------------------- |
| `visual`   | JavaScript that calls the toolkit  | In the reply               | Picture             |
| `page`     | HTML, with the toolkit at hand     | In the panel               | Picture             |
| `slides`   | JavaScript for PptxGenJS           | In the panel, as a preview | PowerPoint, picture |
| `document` | JavaScript for docx                | In the panel, as a preview | Word, picture       |
| Older ones | JSON, Mermaid, SVG, HTML, React, … | In the panel, by `legacy/` | As before           |

[`kinds.ts`](../../src/components/Artifacts/kinds.ts) has one row per kind: label, icon, and how it
is shown, edited and saved. A new kind is a new row. A tab that was open before the server learned a
kind shows a plain card for it and asks for a reload.

## From the server to the screen

- The event `artifact_saved` and the REST list have the same shape, `Artifact`. Both go into
  `artifactSlice`, one entity map for chats and workflows.
- `splitReply` cuts a reply's text at the `position` of each visual, and `MessageBody` puts the
  visual there. Everything else becomes an `ArtifactCard` that opens the `ArtifactPanel`.
- The first time a new version runs, `artifact_report` tells the server whether it worked. The model
  waits for that answer for a few seconds and can correct itself. Shared chats and reloads report
  nothing.
- The Make menu lists what `GET /api/skills/` returns. The choice goes with one message, as `skill`.

## The locked frame

`LockedFrame` runs a source in a sandboxed iframe with its own policy: no network, no storage and no
access to the page around it. The two talk through the messages in `frameProtocol.ts`. The frame
reports whether the source ran, its height, and the bytes of a file or a picture; the page sends the
theme and asks for a picture.

A visual in a chat starts when it comes near the view, so a long chat does not run all of them at
once. One made just now starts right away, because the model waits for its report. The browser does
not share the frame's scripts between frames: each one asks the server again.

Blocks of `html`, `svg`, `jsx` and `tsx` that a model writes into its reply, and artifacts of the
older kinds, are shown by the viewers in `src/components/Artifacts/legacy/`. Some of them load
parts from the network, which the locked frame does not allow.

## The toolkit

`src/frame/` is what runs inside the frame. The model gives words and data; the toolkit decides
sizes, places and colors, and follows the theme. All it imports from the app is the types of
`frameProtocol.ts`.

| Part        | Gives the source                                |
| ----------- | ----------------------------------------------- |
| `core/`     | `bars()`, the styles of a page, pictures, theme |
| `charts/`   | `chart()` and `lines()`, on ECharts             |
| `flow/`     | `flow()`: boxes and arrows, laid out by elkjs   |
| `slides/`   | A PptxGenJS deck and its preview                |
| `document/` | A docx document and its preview                 |

`frameDocument` loads only the parts that a source uses.

In `lines()` each name stands at the end of its line. If one does not fit there or would stand too
far from its line, all names stand above the chart and every line gets a look of its own. A file
takes its title from the title of the frame's document.

### How it is built

Each folder with an `index.ts` becomes one script in `public/frame/<hash>/`. The hash covers
`src/frame/` and `package-lock.json`, so a folder never changes. `npm run dev` and
`npm run app:build` build it when it is missing; git ignores it. While `dev` runs, a change in
`src/frame/` shows after a restart of the dev server.

### How it is checked

```bash
node --test scripts/test-frame-*.mjs   # layout, options and colors, without a browser
npm run check:frame                    # draws in a real browser and looks for flaws
```

`check:frame` needs a Chromium once: `npx playwright-core install chromium-headless-shell`. To use
one you have, set `FRAME_CHECKS_BROWSER` to its executable. It draws every source in
`scripts/frame-checks/sources/`, in light and dark and at two widths, and fails when text is cut off
or covered, or when an arrow, a box or a label is not where it belongs. When a model writes
something that is drawn badly, add its source there.
