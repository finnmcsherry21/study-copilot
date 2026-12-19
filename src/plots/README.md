# Plots

## Purpose

Turn a list of numbers into a line plot or a simple bar chart. The caller owns the canvas or SVG host. This folder does not edit the notebook page.

## Public interface

Import from `src/plots`.

- `linePlotPoints(values)` returns `{ x, y }` points, with `x` as the index
- `barChartBars(values, size?)` returns one bar per finite number
- `renderLinePlot(container, values, size?)` draws the line into the container and returns the points
- `renderBarChart(container, values, size?)` draws the bars into the container and returns the bars
- Empty and single-value lists are valid: an empty chart, or one point or one bar
- A line plot uses function-plot when the host is a real DOM node. Tests and incomplete hosts get SVG or canvas drawing instead

## Owner

bob, for SC-026. Product owner: Finn McSherry (@finnmcsherry21).

## Status

Helpers and container rendering only. Wiring into the co-pilot plotting mode waits for a later page task.

## Must not touch

- Do not import the shell, the checker, or the model client from this folder.
- Do not add another chart library. function-plot is the line plotter; bars are plain SVG or canvas.
- Do not edit `src/plot`, `src/shell`, `src/main.ts`, or `index.html`.
