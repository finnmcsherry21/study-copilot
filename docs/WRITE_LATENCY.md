# Writing-path measurements

This record separates a repeatable browser interaction test from physical iPad timing. It never labels desktop test data as Apple Pencil latency.

```mermaid
xychart-beta
  title "Input-path storage writes per three rapid strokes"
  x-axis ["SC-051", "SC-052"]
  y-axis "writes before the next stroke" 0 --> 3
  bar [3, 0]
```

- **SC-051:** the page serialized its saved ink after each finished stroke.
- **SC-052:** persistence is coalesced for 500 ms after writing pauses; the page-close event flushes the newest ink.

The automated interaction test confirms that three immediate finished strokes cause zero synchronous storage writes and one later durable save. A second interaction test confirms live Pencil moves paint without clearing the stored page. If a browser reports an empty coalesced-event list, the current pointer sample is kept so the stroke does not collapse to a dot. Physical iPad Pencil-to-paint timing must be captured on the target iPad before claiming a millisecond result.

Auto-neatening waits until writing has paused. It never runs on `pointermove`, so the live Pencil fast path stays the same as SC-053.

Notebook settings persist only when a Settings control changes. Paper redraws happen on the normal frame path after a setting change or a finished stroke, never while the Pencil is moving.
