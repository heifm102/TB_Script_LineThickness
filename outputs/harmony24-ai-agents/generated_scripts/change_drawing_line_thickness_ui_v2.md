# Change Drawing Line Art Thickness UI V2

## What It Does

V2 keeps V1 saved and expands the workflow with a separate reset button for the whole timeline.

It can:

- apply Line Art thickness on selected frames;
- animate Line Art thickness between a start frame/value and an end frame/value;
- apply to selected Drawing/READ nodes or Drawings inside selected Groups/Subgroups;
- reset selected frames to default;
- reset the whole timeline to the original/default thickness.

There is still no second visualization window and no advanced UI.

## Toolbar Buttons

Main thickness button:

- Button name: `Line Art Thickness V2`
- Tooltip: `Change or animate selected Drawing/Group Line Art thickness`
- Function: `runChangeDrawingLineThicknessUIV2`

Reset whole timeline button:

- Button name: `Reset Line Art Thickness`
- Tooltip: `Reset selected Drawing/Group Line Art thickness on the whole timeline`
- Function: `runResetSelectedDrawingLineThicknessTimelineToDefaultV2`

Optional animate interval button:

- Button name: `Animate Line Art Thickness`
- Tooltip: `Animate selected Drawing/Group Line Art thickness between two frames`
- Function: `runAnimateSelectedDrawingLineThicknessIntervalV2`

Optional selected-frame reset button:

- Button name: `Reset Line Art Frame`
- Tooltip: `Reset selected Drawing/Group Line Art thickness on the chosen frames`
- Function: `runResetSelectedDrawingLineThicknessToDefaultV2`

## Main UI

The main UI has:

- `Espessura`
- `Frames`
- `Resetar para o padrao`
- `Animar intervalo`
- `Frame inicial`
- `Espessura inicial`
- `Frame final`
- `Espessura final`
- `Zerar fora do intervalo`

The `Frames` field accepts:

- `12`
- `1-12`
- `1, 5, 10-15`

When `Animar intervalo` is off, V2 uses `Espessura`, `Frames`, and `Resetar para o padrao`.

When `Animar intervalo` is on, V2 ignores `Espessura` and `Frames` and uses the start/end frame and start/end thickness values instead. Do not enable `Resetar para o padrao` and `Animar intervalo` at the same time.

## Motion Keyframe UI

The animation controls ask for:

- `Frame inicial`
- `Espessura inicial`
- `Frame final`
- `Espessura final`
- `Zerar fora do intervalo`

The start frame must be smaller than the end frame, and the two thickness values must be different.

The script writes the start and end values into the linked `addLineArtThickness` `BEZIER` column. It also requests timeline keyframes with `column.setKeyFrame` when Harmony exposes that API.

Important Harmony behavior: in testing, writing only the first and last value could make the second frame jump directly to the final value instead of interpolating. V2 now writes a linear in-between value on every frame inside the interval. For example, frame `1` to frame `13` writes frames `1, 2, 3...13`, so the visual thickness changes progressively even if Harmony treats the column as stepped.

These controls are now inside the main `runChangeDrawingLineThicknessUIV2` window. The separate `runAnimateSelectedDrawingLineThicknessIntervalV2` toolbar entry point is still available if you prefer a dedicated animation button.

If `Zerar fora do intervalo` is enabled, V2 now writes `0` on every frame before the start and on every frame after the end through the scene duration when Harmony exposes it. If the scene duration cannot be read, it clears an extra protection range after the final frame. This avoids old values left in a reused `addLineArtThickness` column from continuing after the interval.

Important: if the start frame is `2` and the start value is `1`, frame `1` remains at the outside value `0` when `Zerar fora do intervalo` is enabled. That means there will be a visible change from frame `1` to frame `2`. To avoid that first pop, use start value `0`, start on frame `1`, or turn off the outside reset when you want the previous thickness to continue into the animation.

## How Frame-Limited Changes Work

Frame-limited changes use a linked `BEZIER` function column on `addLineArtThickness`.

This is required because Harmony can treat `node.setTextAttr(..., "addLineArtThickness", frame, value)` as a constant value across the whole timeline.

For a range like `1-10`, V2 writes:

- chosen thickness on frames `1` through `10`;
- `0` on frame `11` so the value does not continue through the rest of the timeline.

## Whole Timeline Reset

The reset timeline button restores the selected Drawing nodes to:

- `adjustPencilThickness = false`
- `normalLineArtThickness = true`
- `multLineArtThickness = 1`
- `addLineArtThickness = 0`
- `minLineArtThickness = 0`
- `maxLineArtThickness = 0`

It also unlinks existing `addLineArtThickness` and `multLineArtThickness` columns from the selected Drawing nodes, so the animated thickness no longer affects later frames.

## Validation

- Uses Qt Script-compatible `var`/`function` syntax.
- Wraps scene changes in undo/redo accumulation.
- Creates/reuses `BEZIER` columns for selected-frame `addLineArtThickness`.
- Adds `runAnimateSelectedDrawingLineThicknessIntervalV2` for two-keyframe thickness animation.
- Bakes linear in-between values for interval animation to avoid a hold/step jump to the final value.
- Clears all outside-frame values when `Zerar fora do intervalo` is enabled, so reused columns do not keep old values after the interval.
- V2 keeps V1 untouched in `change_drawing_line_thickness_ui.js`.
- Still requires Harmony-side testing after installing the V2 toolbar buttons.
