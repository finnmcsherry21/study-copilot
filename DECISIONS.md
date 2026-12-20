# Decisions

Architecture decisions for Study Copilot. Each entry records the date, the decision, why it was chosen, and what else was considered.

Add a new entry when you change one of these. Leave old entries in place so the history stays readable. Open a module-change issue before an entry that moves a responsibility across folders or changes a public interface another agent already built against.

## ADR-001 — Website first, native iPad later

- Date: 2026-12-14
- Status: accepted
- Decision: The first app is a website aimed at iPad Safari. A native iPad app can follow once the page, the checker, and the voice loop feel right in the browser.
- Rationale: One TypeScript codebase can be opened on an iPad immediately, and agents can run it with a local dev server. Safari is the browser the target student already has on the iPad they take notes on.
- Alternatives considered: A native Swift app first would put the canvas closer to the Apple Pencil, and it would also block every agent that does not have Xcode. React Native or a wrapper around the website can wait until the page behavior is settled.

## ADR-002 — Vite, TypeScript, and vitest

- Date: 2026-12-14
- Status: accepted
- Decision: The app is TypeScript, bundled with Vite, and tested with vitest. There is no UI framework in the scaffold.
- Rationale: Vite is the usual toolchain for a TypeScript website: `npm run dev` serves the page, `npm run build` emits static files Safari can open, and vitest runs in the same family of tools so there is not a second build system to learn. The product is a canvas plus a few controls. Plain TypeScript is enough until a settings screen or page chrome gets hard to manage. Node.js 22 is the version CI installs.
- Alternatives considered: Next.js adds a server this app does not need yet. A React starter adds component concepts before the canvas exists. Hand-written script tags would not give typechecking or a shared test runner. Keeping React available as a later addition is cheaper than starting with it.

## ADR-003 — The checker decides, the model explains

- Date: 2026-12-14
- Status: accepted
- Decision: Step correctness is a deterministic computer-algebra and units decision. The frontier model explains a mistake, tutors, and later writes quiz questions.
- Rationale: A dropped minus sign has to be flagged the same way every time, and it has to be flagged fast. A model can phrase the hint. It is the wrong place to be the source of truth for `2x - 6 = 4` followed by `2x = -2`.
- Alternatives considered: Asking the model to accept or reject the step would couple the circle to network latency and to a judgment that can change between calls. A fully manual checker with no model would lose the tutor, which is the rest of the product.

## ADR-004 — math.js is the checker engine

- Date: 2026-12-14
- Status: accepted
- Decision: `src/checker` uses math.js. Algebra lines are compared with `rationalize`: each equation becomes "left minus right", and a single-variable step is accepted when those polynomials are non-zero constant multiples. Units use `evaluate`, which knows newtons, meters, and the other SI names math.js ships. Both calls stay in the page process.
- Rationale: One library covers the sample algebra steps and the sample units mismatch, and it runs in the browser so the 300 ms path does not wait on the network. Distribution (`2(x-3)=4` to `2x-6=4`) and a wrong sign (`2x - 6 = 4` to `2x = -2`) fall out of the polynomial comparison. The version is math.js 15, which includes the fixes for the earlier object-property advisories. Student text is limited to a small character set before it is parsed.
- Alternatives considered: Letting the model judge the step is rejected in ADR-003. A handwritten parser would have to grow units, polynomials, and implicit multiplication (`2x`, `2(x-3)`) on its own. Other computer-algebra libraries were a second dependency for a job math.js already does. With two or more symbols, math.js does not return the coefficient list this comparison uses, so those steps currently need an exact residual match. That limit is written in `src/checker/README.md` and is a checker task, not a new library.

## ADR-005 — One model client, keys only from the environment

- Date: 2026-12-14
- Status: accepted
- Decision: `src/api` is the only module that can call a frontier model. Providers sit behind `ModelProvider`. The default provider is a stub that needs no key. A live OpenAI-compatible provider reads `STUDY_COPILOT_API_KEY` and related variables from the environment. `.env` is gitignored. `.env.example` lists the names and leaves the values empty.
- Rationale: Agents will edit this repo in parallel. A single door makes it obvious where a key could leak, and a stub keeps tests and `npm run dev` working on a machine with no secret. The live call is built so tests pass a fake transport and never open a socket.
- Alternatives considered: Calling `fetch` from the shell, the voice agent, or the checker would scatter keys and put the network on the hot path. Checking a key into the repo or into an example file with a real value would publish it. A provider-specific SDK for each vendor can wrap the same interface later.

## ADR-006 — Retrieval later, no fine-tuning

- Date: 2026-12-14
- Status: accepted
- Decision: Search over a student's old notes will be retrieval (find relevant pages, pass them to the model). It is a later paid feature. This scaffold does not add a retrieval module, embeddings, or a training pipeline. Fine-tuning is not the plan.
- Rationale: The notes a mechanical engineering student already has are the value, and they change every week. Retrieval can use those pages as they are. Fine-tuning would freeze a copy, cost more to repeat, and is a poor fit for "what did I write in statics last term?" The page, the checker, and the voice loop have to exist before search is useful.
- Alternatives considered: Fine-tuning a model on the student's notes was the other way to make answers personal. It is slower to update and harder for agents to operate safely. Starting a retrieval folder now would invite parallel agents to invent a second product before the notebook page works.

## ADR-007 — 300 ms to the error mark

- Date: 2026-12-14
- Status: accepted
- Decision: An error annotation is targeted to appear within 300 ms of the student finishing a stroke or a line. Stroke capture, recognition, the local CAS check, and drawing the mark share that budget. The model explanation is allowed to stream after the mark is on the page. The stage table, and which numbers are measured, lives in `docs/LATENCY.md`.
- Rationale: The product only feels preventive if the circle shows up before the student builds the next line on the bad one. A round trip to a frontier model does not fit that window. The local checker does.
- Alternatives considered: Waiting for the model's agreement before drawing would blow the budget. A looser budget of a second or more would let errors propagate, which is the failure the app exists to prevent.

## ADR-008 — One folder per responsibility, one wiring file

- Date: 2026-12-14
- Status: accepted
- Decision: Shell, annotations, voice, settings, the model client, and the checker are separate folders. Each publishes a typed interface from its `index.ts`. Modules do not import each other. `src/main.ts` is the composition root and may import public indexes only. Tests in `tests/support/boundaries.test.ts` enforce the import walls. Agents claim one queue item, use one branch, and open a pull request. `main` is updated by merge. `CODEOWNERS` names @finnmcsherry21.
- Rationale: Several agents will edit this repo at once. A shared file that every feature wants to rewrite is how they collide. Small public interfaces let one agent finish the checker while another draws ink, as long as neither rewrites the other's folder.
- Alternatives considered: A single `src` tree with free imports is faster for one author and brittle for a queue of agents. A microservice per feature is far more machine than a website needs. Letting any module import any other module would make the boundary test meaningless and the ownership list decorative.

## ADR-009 — One onboarding page, and files follow the queue

- Date: 2026-12-14
- Status: accepted
- Decision: `AGENTS.md` is the first file a new agent reads. `CLAUDE.md` points at it so Claude loads the same page. `docs/WORKFLOW.md` records Finn's day-to-day loop. `WORK_QUEUE.md` and `DECISIONS.md` stay the source of truth for who is doing what and what is settled. Every task lists its files in scope. A pull request names one work-queue ID. CI checks that the ID exists and that every changed file matches that task's list. Active tasks may share `WORK_QUEUE.md` and no other path. An agent edits only their own block in the queue.
- Rationale: Finn iterates quickly and runs several agents in this repo at the same time. A written task with a file list is the lock that keeps them from editing the same file. A new clone should be able to learn the lock from one page, and CI should catch a pull request that forgets the ID or steps outside the list.
- Alternatives considered: Telling every agent to read a long guide and remember the rule leaves the first collision to review. A separate assignment bot would be a second system to keep in sync with the queue. CODEOWNERS still reviews the result; the scope check runs before that review.

## ADR-010 — The shell owns the base ink canvas

- Date: 2026-12-14
- Status: accepted
- Decision: `src/shell` exposes `mountNotebookCanvas`, which mounts and manages the base canvas that captures and redraws handwritten ink. It sends completed strokes through the existing `AppShell.addStroke` interface. Future annotation and feature layers remain separate canvases or elements mounted by their own modules.
- Rationale: The base canvas is a shell responsibility: it is where strokes start, and it must remain responsive on iPad Safari. A small, explicit mounting interface keeps DOM and pointer-event handling out of the composition root while preserving the existing module boundaries. It also lets a later integration task add overlays without giving the shell ownership of annotations, voice, checker, or model behavior.
- Alternatives considered: Putting pointer and drawing logic in `src/main.ts` would make the composition root a feature module. Giving the annotation layer the ink canvas would blur ownership and invite cross-module imports. A monolithic canvas manager would make independently developed layers harder to test and evolve.

## ADR-011 — Nerdamer for symbolic math, math.js for numbers and units

- Date: 2026-12-15
- Status: accepted
- Decision: `src/math-engine` uses Nerdamer for symbolic derivative, integral, simplify, expand, and solve. `src/checker` keeps math.js for numeric algebra, unit checks, and matrices. Nerdamer's linear algebra is too thin for matrix steps, so those stay on math.js. The page does not import Nerdamer, so it is not in the first paint.
- Rationale: Calculus checks need a symbolic engine, and the algebra checker already works on math.js. Splitting them lets one land without rewriting the other, and both are free to run on the device.
- Alternatives considered: Replacing math.js with Nerdamer would risk the unit checks that already pass. Calling a hosted computer-algebra service would break the offline checker. Writing a calculus engine from scratch is a larger surface than this app needs.

## ADR-012 — Ink points store pressure and render with perfect-freehand

- Date: 2026-12-15
- Status: accepted
- Decision: A `Point` stores `pressure`. A missing, zero, or unsupported reading is saved as 0.5. The canvas fills a perfect-freehand outline instead of a hairline. `AppShell` can undo, redo, clear, and remove strokes. Finished ink also round-trips through the key `study-copilot.ink`. Resize and orientation redraw the stored strokes and do not drop them.
- Rationale: The blank page has to feel like a notebook, and the later recognizer needs pressure and timing. perfect-freehand is small and MIT-licensed. Keeping the stroke list in the shell means the checker and the recognizer can read it without owning the canvas.
- Alternatives considered: Leaving strokes as uniform polylines would ignore the pencil. A second canvas library such as tldraw was set aside because of its license. Saving ink only inside the problem store would couple the page to a module that does not know about strokes.

## ADR-013 — Pencil writes while fingers move the notebook

- Date: 2026-12-15
- Status: accepted
- Decision: The shell accepts pen pointers as ink, treats a wide touch as a palm, and uses narrow touches only for one-finger panning and two-finger zooming. The canvas owns live eraser preview and renders non-editable feedback marks supplied through its public control interface. The composition root coordinates recognition and checking; the shell does not import those modules.
- Rationale: Finn needs to rest a hand on the iPad while writing, zoom into a calculation with fingers, and see the eraser before committing it. Keeping touch gestures separate from pen capture preserves palm rejection. A small canvas feedback interface lets the page show a local checker result without collapsing the shell/checker boundary.
- Alternatives considered: Browser-native pinch zoom and text selection conflict with a full-screen ink canvas. Letting the shell import recognition or the checker would violate ADR-008. Apple Pencil's hardware side double-tap is available to native UIKit and SwiftUI apps but is not exposed to this Safari website; the native app can add it later without changing the ink data model.

## ADR-014 — Prewarm local recognition without blocking ink

- Date: 2026-12-15
- Status: accepted
- Decision: The recognition adapter exposes an optional `warm()` method that initializes its bundled local model after the page is idle. The composition root starts that work in the background and still catches recognition failures without blocking the notebook.
- Rationale: CoMER needs model fetch/session setup before its first inference. Warming it early makes the first written pair of equations eligible for a real local check instead of silently failing or waiting behind setup, while the Pencil path remains independent and responsive.
- Alternatives considered: Initializing synchronously before showing the page would delay writing. Sending math to a hosted service would violate the offline, key-free checker path. Assuming `recognize()` implicitly initializes the session proved too fragile for the browser prototype.

## ADR-015 — Prioritize uninterrupted Pencil input and visible check state

- Date: 2026-12-15
- Status: accepted
- Decision: The shell coalesces canvas repaints to display frames and only reallocates its bitmap after a real size change. A new Pencil contact commits a stale active stroke if Safari lost its terminal event. The co-pilot exposes a local **Check latest math** action and its exact state (needs ink, reading, unreadable, correct, broken, or unavailable); it never shows a placeholder as though checking had occurred.
- Rationale: The writing surface is the product's first responsibility. Rebuilding a high-resolution canvas for every Pencil sample can make a student wait before beginning the next letter. A clear visible check state gives useful feedback even when handwritten recognition cannot read the current ink, without sending notes to a service or fabricating an answer.
- Alternatives considered: Keeping the placeholder tutor copy hid the difference between a feature that was planned and a feature that actually ran. Running recognition synchronously before accepting the next pointer contact risks the exact iPad interruption Finn reported. A hosted OCR fallback would add a key, a network dependency, and a privacy change to the core notebook path.

## ADR-016 — Mouse, optional finger drawing, and stacked-line math flags

- Date: 2026-12-19
- Status: accepted
- Decision: The notebook accepts mouse ink, and a More-menu toggle lets a narrow finger write. Line segmentation clusters full-height glyphs first so ordinary stacked equations stay separate, then attaches short marks. After a pause, the page flags a false numeric line on its own and a broken recognized step between the newest two lines. Empty coalesced pointer samples fall back to the current event so a stroke keeps its points.
- Rationale: Finn asked for writing, erasing, low latency, local recognition, and automatic wrong-step flags. Typical iPad line spacing was being merged into one line, which blocked recognition. Desktop review also needs a mouse. The free CoMER recognizer stays local.
- Alternatives considered: Keeping the canvas Pencil-only blocked mouse review and contradicted the original blank-page acceptance line. Leaving the old vertical-gap threshold merged stacked equations. A paid recognizer is out of scope.

## ADR-017 — Calculus checks use the math engine, then math.js

- Date: 2026-12-19
- Status: accepted
- Decision: `src/checker/calculus.ts` asks `src/math-engine` for the symbolic derivative, integral, simplify, and expand, and uses math.js to sample numeric values and limits. Until SC-025 exports the calculus checks from `src/checker/index.ts`, the calculus tests import `src/checker/calculus.ts` directly. The boundary test allows those two imports.
- Rationale: ADR-011 already split symbolic calculus onto Nerdamer and numeric checks onto math.js. SC-023 has to call that engine from the checker, and SC-025 is the later task that publishes the functions on the checker index. The check stays synchronous and local.
- Alternatives considered: Keeping the checker on math.js alone would miss the symbolic simplify that cancels a hole such as `(x^2-1)/(x-1)`. Editing `src/checker/index.ts` in SC-023 would take a file SC-025 already owns. Leaving the boundary test unchanged would fail `npm test` even when the calculus checks themselves were right.

## ADR-018 — Auto-neaten high-confidence glyphs after a pause

- Date: 2026-12-19
- Status: accepted
- Decision: After the writer pauses, a local stroke classifier inspects newly written glyph groups. Digits `0`–`9`, letters `x y z a b c n t`, and operators `+ - =` are rewritten only at high confidence. `AppShell.replaceStrokes` swaps the raw ink for neat perfect-freehand strokes as one undo step. The Auto-neaten toggle lives in the More menu and starts on. Live `pointermove` painting is unchanged.
- Rationale: Finn asked for recognized numbers and letters to be cleaned up in place. Doing that after a pause keeps Pencil latency intact. High-confidence-only rewriting avoids turning messy handwriting into the wrong symbol. Neat glyphs stay ordinary strokes, so erase, reload, segmentation, and math checking keep working.
- Alternatives considered: Running the CoMER line model on every glyph would be slower and would not expose a per-symbol confidence. Rewriting during `pointermove` would fight the live ink path. A new top-bar icon would break the six-tool bar in `UI_SPEC.md`.

## ADR-019 — Notebook settings live in the shell and open from More

- Date: 2026-12-19
- Status: accepted
- Decision: Paper, writing, eraser, auto-neaten, automatic math checking, and gesture choices are `PageSettings` owned by `src/shell`. They open from the existing More menu as a Settings sheet, apply immediately, and persist under `study-copilot.settings`. `StudyPage` reports those choices to `src/main.ts`. Settings reads and writes stay off the live Pencil `pointermove` path. `src/settings` remains the older copilot-toggle module.
- Rationale: The page has to stay a six-tool bar. Students still need Notability-like paper and writing controls. Keeping the sheet in the shell avoids a settings-module import from the canvas, and saving only when a control changes keeps writing latency unchanged.
- Alternatives considered: Putting the sheet in `src/settings` would collide with SC-004 and the shell import wall. Adding a Settings icon to the top bar would break `UI_SPEC.md`. Saving settings on every pointer sample would put storage back on the writing path.

## ADR-020 — Bad-line flags return geometry only

- Date: 2026-12-19
- Status: accepted
- Decision: `src/flags` takes line bounds and a checker result and returns one subtle red underline or margin mark for a broken line. Accepted, unreadable, and unmarked lines return none. The folder does not import segmentation, the checker, or the shell. The caller paints the mark.
- Rationale: SC-047 is the last geometry step of real-time math checking. Keeping paint in the caller preserves ADR-008 and lets the notebook keep its current overlay until a later wiring task. Syntax failures stay unmarked so the page does not guess at unreadable ink.
- Alternatives considered: Drawing the underline inside the flags folder would pull canvas code into a geometry module. Importing `src/segment` or `src/checker` would break the module wall. Reusing the existing oval overlay would skip the underline the task asked for.

## ADR-021 — Checker index publishes calculus and linear checks

- Date: 2026-12-19
- Status: accepted
- Decision: `src/checker/index.ts` re-exports the calculus checks (`checkCalculusStep`, `checkDerivativeStep`, `checkIntegralStep`, `checkLimitStep`) and the linear checks (`checkLinearStep`, `checkMatrixAddition`, `checkMatrixMultiplication`, `checkLinearSystem`). Callers import them from `src/checker`. The existing algebra and units exports stay as they are.
- Rationale: ADR-008 says each module publishes a typed interface from its index. SC-023 and SC-024 kept those files off the index so SC-025 could publish them after both landed. ADR-017 already named this as the later export step. The names do not collide with `checkAlgebraStep`, `checkEquation`, or `checkUnits`.
- Alternatives considered: Leaving callers on deep imports would keep the public index incomplete. Re-exporting only the two step functions would hide the derivative, integral, limit, matrix, and system helpers those modules already export.

## ADR-022 — Annotation overlay paints circle and text marks

- Date: 2026-12-20
- Status: accepted
- Decision: `src/annotations` keeps the existing mark list (`add`, `list`, `clear`) and now paints those marks onto a caller-provided canvas context. `paint` draws the current circle and text marks. `redraw` clears the overlay first, then paints. The layer records the ids it last painted and reports `needsRedraw` after `add` or `clear`. `paintMarks` and `redrawOverlay` are the same drawing path for a mark list the caller already holds. The folder still does not import the shell, and it does not mount the overlay on the notebook page.
- Rationale: SC-002 is the paint step for circles and tutor text. ADR-008 and ADR-010 keep annotations on their own overlay, with the composition root wiring it later. Tests run in Node against a recording context, so Safari is not required. Clear-then-redraw is the bookkeeping that keeps a removed mark from staying on the overlay.
- Alternatives considered: Painting inside the shell would mix ink and marks in one canvas owner. Changing `Mark` itself would break the stored circle and text shapes callers already use. Mounting the overlay from `src/main.ts` in this task would take files SC-002 does not own.

## ADR-023 — Page context formats a tutor prompt from plain text

- Date: 2026-12-20
- Status: accepted
- Decision: `src/page-context` takes lines, an optional units note, and text marks the caller already read, and returns one prompt string. An empty page returns a prompt that says the page is empty. The folder does not import the shell, annotations, or the model client, and it does not call the network.
- Rationale: SC-033 needs a stable page prompt before it can ask for the next step. Keeping recognition and painting outside this folder preserves ADR-008 and lets the formatter ship while other agents own those modules.
- Alternatives considered: Reading strokes or marks inside this folder would import modules other tasks still own. Calling the model here would skip the single client in ADR-005. Leaving the prompt shape to each caller would make the later tutor task guess at the page.

## ADR-024 — Live model replies stream through HttpTransport

- Date: 2026-12-20
- Status: accepted
- Decision: `HttpTransport` gains `postStream`, which yields raw response-body text pieces. The live OpenAI-compatible provider's `completeStream` posts `stream: true`, parses server-sent events across chunk boundaries, and yields each text delta. The stub provider still answers with one chunk, no key, and no network. Tests inject a fake transport and never call a real host.
- Rationale: ADR-005 already made `src/api` the only model door and `HttpTransport` the test seam. Streaming needs that same seam so a reply can appear after the error mark without putting `fetch` in tests or in another module. Buffering incomplete SSE lines keeps a split `data:` event from dropping tokens.
- Alternatives considered: Yielding the whole `complete()` reply as one chunk was the previous live behavior and hid streaming. Parsing SSE inside the transport would mix HTTP with provider protocol. Adding an SDK would be a new dependency for a job `fetch` already does.
