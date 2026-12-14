# Study Copilot

An AI notebook for STEM students. You write on the page. A checker marks a mistake where it happens. When you ask what to do next, the reply shows up on that same page.

This repository is the scaffold: the folders, the rules for working together, and a checker that already judges a few algebra and units cases. It is not the finished app. Nothing here is deployed.

## Elevator pitch

ELEVATOR PITCH: AI Study Copilot for Handwritten Notes

An AI-powered note-taking app (GoodNotes / Notability style) where an AI agent lives inside your notebook page instead of a separate chat window. As you handwrite math or engineering work, it acts as a preventative checker: the moment you drop a minus sign, botch a multiplication, or write the wrong subscript, it draws a small circle around that exact spot and tells you to fix it before the error propagates. When you don't know the next step, you ask out loud — "hey, what's my next step?" — and it responds by voice, draws plots, writes equations, or adds text directly on the page next to your work, so you never switch apps or screens.

It also works as a tutor: ask for a quick lesson on derivatives or integrals and it writes examples on the page, then generates new quiz questions to test you. All behavior is customizable in settings — which checks are active, voice vs silent, text vs drawn annotations.

Positioning: engineering-first (free-body diagrams, circuits, statics, units) where general math-checking apps are crowded, but the same engine handles any subject. Architecture: a local app shell I build (canvas, annotation layer, voice, settings) calling a frontier model API for the reasoning brain, since local models can't deliver the instant, low-latency feel required.

Target user: STEM students, starting with mechanical engineering students who already have years of notes they want searchable and contextual. Business model: freemium — free core checking, paid for voice agent, quiz generation, and personal-notes retrieval.

## How the app is put together

You write on a page in the browser. The first browser that matters is iPad Safari. A native iPad app can come later.

When a line of work is finished, a small engine on the device checks it. That engine is ordinary math code (math.js), so a dropped minus sign can be circled quickly. A frontier model is the tutor: it explains, talks, and writes examples. It does not get to decide whether the step was valid. The key for that model stays in an environment variable on your machine. It is never saved in git.

Search over your old notes is a later paid feature. The plan is retrieval (find the relevant pages and show them to the model), which waits until the page itself works.

```mermaid
flowchart LR
  student[Student writes on the page]
  shell[App shell and canvas]
  checker[Checker on the device]
  marks[Annotation layer]
  voice[Voice agent]
  api[Model API client]
  model[Frontier model]

  student --> shell
  shell --> checker
  checker --> marks
  marks --> student
  student --> voice
  voice --> api
  api --> model
  model --> api
  api --> marks
```

The circle is supposed to show up within 300 milliseconds of the student finishing a stroke or a line. The explanation from the model can arrive after that, streamed. The budget is written out in [docs/LATENCY.md](docs/LATENCY.md).

## Run it on your computer

You need [Node.js 22](https://nodejs.org/) or newer. The download page has installers for macOS and Windows. On a Mac you can also install it with Homebrew if you already use that.

1. Clone this repository and open a terminal in the project folder.
2. Install the dependencies:

   ```bash
   npm install
   ```

3. Start the local page:

   ```bash
   npm run dev
   ```

4. Open the address Vite prints. It is usually [http://127.0.0.1:5173](http://127.0.0.1:5173). You should see a short status page. It includes two sample checks: a bad algebra step is flagged, and `10 N + 2 m` is flagged. Ink capture is not built yet, so the page will not draw your pencil.

Stop the dev server with Ctrl+C.

The default brain is a stub. It needs no API key. If you later point the client at a real model, copy `.env.example` to `.env` and put the key only in `.env`. Git is set to ignore that file.

## Run the tests

```bash
npm test
```

That runs every module's tests once and then exits. `npm run test:watch` keeps them running while you edit.

These commands match what GitHub Actions runs:

```bash
npm run lint
npm run typecheck
npm run build
```

Or all four, tests included:

```bash
npm run check
```

## For AI coding agents

Start with [AGENTS.md](AGENTS.md). That page is the reading order, the way to claim a task, and the rule that you edit only files your task lists. [AGENT_GUIDE.md](AGENT_GUIDE.md) has the module map. [WORK_QUEUE.md](WORK_QUEUE.md) and [DECISIONS.md](DECISIONS.md) are the source of truth for who is doing what and what is already settled. [docs/WORKFLOW.md](docs/WORKFLOW.md) is Finn's day-to-day loop.

Work lands through a pull request. `main` changes when that pull request is merged. One task per branch, tests stay green, and secrets stay out of the repo.

## What is in the repo

```
.
├── AGENTS.md               read this first
├── CLAUDE.md               points Claude at AGENTS.md
├── AGENT_GUIDE.md          module map and hard rules
├── DECISIONS.md            architecture log
├── WORK_QUEUE.md           who is doing what
├── docs/WORKFLOW.md        Finn's day-to-day loop
├── docs/LATENCY.md         300 ms budget
├── src/main.ts             browser entry, wiring only
├── src/shell/              page and strokes
├── src/annotations/        circles and text on the page
├── src/voice/              listen and speak
├── src/settings/           what is turned on
├── src/api/                frontier model client
├── src/checker/            algebra and units
├── tests/                  one suite per module
└── .github/                CI, backup, owners, templates
```

Each source folder has its own README with the public interface and the list of things that folder must leave alone.
