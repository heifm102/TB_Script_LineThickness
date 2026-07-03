# Change Drawing Line Art Thickness UI

## What It Does

Changes the Line Art thickness controls of selected Harmony 24 Drawing nodes (`READ` nodes) on the frames chosen in the script interface. You can select one Drawing node, many Drawing nodes, or a Group/Subgroup that contains Drawing nodes.

This cleaned version keeps the workflow simple:

- choose a thickness value;
- choose the frames where the change should be applied;
- or reset selected drawings to the default Line Art thickness values;
- apply the same operation to every Drawing/READ node found inside selected Groups/Subgroups.

There is no second visualization window or advanced interface in this version.

Important: frame-limited changes need a Harmony function column. The script creates or reuses one internal `BEZIER` column linked to `addLineArtThickness`; otherwise Harmony treats the value as constant and it affects the whole timeline.

The `Frames` field accepts:

- `12` for one frame;
- `1-12` for a continuous range;
- `1, 5, 10-15` for separated frames and ranges together.

For each selected range, the script writes the chosen value on the selected frames and writes `0` just outside the range. For example, `1-10` writes the chosen value on frames 1 through 10 and writes `0` on frame 11 so the value does not continue through the rest of the timeline.

## Entry Points

- `runChangeDrawingLineThicknessUI`
  Main UI entry point for Script Editor or a Scripting toolbar button.
- `runResetSelectedDrawingLineThicknessToDefault`
  Resets selected Drawing/READ nodes to default Line Art thickness values.
- `runLogSelectedDrawingLineThicknessAttributes`
  Diagnostic scanner. Select a Drawing/READ node or Group and run this if the script cannot find the Line Art attributes. It logs line/thickness/pencil-related attributes to the MessageLog.

## Intended Toolbar Setup

- Button name: `Line Art Thickness`
- Tooltip: `Change selected Drawing/Group Line Art thickness`
- Function: `runChangeDrawingLineThicknessUI`

## What The Apply Button Writes

When applying a value, the script prepares these Drawing/READ attributes:

- `readLineArt = true`
- `adjustPencilThickness = true`
- `normalLineArtThickness = true`
- `zoomIndependentLineArtThickness = zoomIndependent`
- `multLineArtThickness = 1`
- `addLineArtThickness = <your value>` through a linked `BEZIER` function column on the chosen frames

The main animated value is `addLineArtThickness`. The other attributes are still attempted so the Drawing node stays in the expected Line Art thickness mode, but the selected-frame change is controlled by the linked column.

## What Reset Writes

When resetting, the script writes `addLineArtThickness = 0` through the linked column on every chosen frame and prepares these values:

- `readLineArt = true`
- `adjustPencilThickness = false`
- `normalLineArtThickness = true`
- `zoomIndependentLineArtThickness = zoomIndependent`
- `multLineArtThickness = 1`
- `addLineArtThickness = 0` through the linked column on the chosen frames
- `minLineArtThickness = 0`
- `maxLineArtThickness = 0`

This changes the Drawing node Line Art rendering controls. It does not permanently rewrite the vector geometry inside the `.tvg` file.

## Validation

- Uses Qt Script-compatible `var`/`function` syntax.
- Wraps scene changes in undo/redo accumulation.
- Parses frame selections from the UI, including single frames, ranges, and comma-separated lists.
- Creates/reuses a `BEZIER` function column for `addLineArtThickness` so selected-frame edits do not become a constant whole-timeline value.
- Validates selected nodes and requires Drawing/READ nodes or Groups containing Drawing/READ nodes.
- Includes MessageLog traces, user-facing errors, and a diagnostic entry point.
- Still requires Harmony-side testing with Script Editor `Verify`, then a visual check in Camera View.
