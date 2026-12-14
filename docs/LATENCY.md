# Latency budget

An error mark should be visible within **300 ms** of the student finishing a stroke or a line. That is the moment the circle has to beat the next line of work. The model may explain the mistake after the circle is already drawn, and that explanation may stream.

The stage targets below add up to 162 ms. The remaining headroom is for the iPad, for a busier page, and for the handoff between stages. Targets are ceilings for that stage, not a promise that every machine is this fast today.

| Stage | Target | Owner | Measured or target |
| --- | --- | --- | --- |
| Stroke capture | 16 ms | shell | Target. The shell stores points and a timestamp. It does not time the pointer yet. SC-001 is the ink task. |
| Recognition (ink to symbols) | 80 ms | none yet | Target. There is no recognizer in this scaffold. Adding a folder for it needs a `DECISIONS.md` entry. |
| CAS and units check | 50 ms | checker | Measured. After one warm-up call, `tests/checker/latency.test.ts` requires the average of 20 algebra checks to finish in under 50 ms. The check is local math.js. It does not touch the network. |
| Draw the mark | 16 ms | annotations | Target. The layer stores circles and text. It does not paint pixels yet. SC-002 is the paint task. |
| Circle visible | 300 ms | shell + annotations, fed by the checker | Target for the whole path. |
| Model explanation | after the circle | api | Out of the 300 ms path on purpose. It can stream. |

## What is measured today

The CAS row is the one number the suite enforces. A cold first call loads the math.js parser, so the test warms up once and then times the steady calls. That matches a page that is already open.

On the scaffold machine (Node.js 22, vitest), the warmed-up average for `checkAlgebraStep('2x - 6 = 4', '2x = -2')` was **5.9 ms** across 20 calls. That is one local measurement, not a CI service-level agreement. The test fails above 50 ms so a slow shared runner still has room, while the product target for this stage stays 50 ms.

Re-measure when recognition or canvas painting lands, and write the new number in this table in the same pull request. Say whether you measured it on a laptop or in CI. Do not lower the 300 ms product target without a new decision entry.

## What has to stay true

- The checker functions stay synchronous. A `fetch` inside `src/checker` would put the circle behind the network.
- Settings may turn a check off. They must not move a check onto the model.
- Voice playback and quiz generation are outside this budget.
