# 004 - Line Art Thickness Interval Animation

## Status

Confirmed working by the user in Harmony 24.

## User Goal

Expand the Line Art thickness script so selected Drawing/READ nodes, including nodes inside selected Groups/Subgroups, can animate Line Art thickness between two frames.

The UI needed:

- `Animar intervalo`
- `Frame inicial`
- `Espessura inicial`
- `Frame final`
- `Espessura final`
- `Zerar fora do intervalo`

Example confirmed workflow:

- frame inicial: `2`
- espessura inicial: `1`
- frame final: `10`
- espessura final: `8`

## Important Runtime Findings

Do not rely on only two values in the `addLineArtThickness` column for motion.

In Harmony 24, writing only the start and end entries, such as frame `2 = 1` and frame `10 = 8`, can make the visual result jump to the final value too early instead of interpolating smoothly.

Also, when reusing an existing `addLineArtThickness` column, old values can remain after the requested interval. In the confirmed debugging case, the script wrote frames `2-10` correctly, but old column entries still affected frames `11-13`.

## Working Pattern

Use a linked `BEZIER` column on `addLineArtThickness`, but bake the motion by writing every frame inside the interval:

```javascript
function writeLinearMotionColumnEntries(columnName, startFrame, startValue, endFrame, endValue) {
  var frameSpan = endFrame - startFrame;
  var frameNumber;

  for (frameNumber = startFrame; frameNumber <= endFrame; frameNumber++) {
    var amount = (frameNumber - startFrame) / frameSpan;
    var value = startValue + ((endValue - startValue) * amount);
    value = Math.round(value * 10000) / 10000;
    column.setEntry(columnName, 1, frameNumber, String(value));
  }
}
```

For example, frame `2` to frame `10`, value `1` to `8`, should write:

- frame `2 = 1`
- frame `3 = 1.875`
- frame `4 = 2.75`
- frame `5 = 3.625`
- frame `6 = 4.5`
- frame `7 = 5.375`
- frame `8 = 6.25`
- frame `9 = 7.125`
- frame `10 = 8`

## Clearing Outside The Interval

When `Zerar fora do intervalo` is enabled, do not write only one zero before and one zero after the interval. That can leave old values in a reused column.

Instead, clear:

- every frame before `startFrame`;
- every frame after `endFrame` through the scene duration, when available;
- an extra safety range after `endFrame` if the scene duration cannot be read.

Example:

```javascript
for (frameNumber = 1; frameNumber < startFrame; frameNumber++) {
  column.setEntry(columnName, 1, frameNumber, "0");
}

for (frameNumber = endFrame + 1; frameNumber <= clearEndFrame; frameNumber++) {
  column.setEntry(columnName, 1, frameNumber, "0");
}
```

Use a fallback safety range such as `endFrame + 24` when Harmony does not expose the total frame count.

## Attribute Setup

Before writing the column values, prepare the Drawing/READ node:

```javascript
node.setTextAttr(drawingNode, "readLineArt", startFrame, "true");
node.setTextAttr(drawingNode, "adjustPencilThickness", startFrame, "true");
node.setTextAttr(drawingNode, "normalLineArtThickness", startFrame, "true");
node.setTextAttr(drawingNode, "zoomIndependentLineArtThickness", startFrame, "zoomIndependent");
node.setTextAttr(drawingNode, "multLineArtThickness", startFrame, "1");
```

Keep `normalLineArtThickness` as `true`.

## Timeline Keyframe Note

It is fine to request visual timeline keyframes with `column.setKeyFrame` on the start and end frames, but the reliable visual animation comes from baked per-frame `column.setEntry` values.

```javascript
column.setKeyFrame(columnName, startFrame);
column.setKeyFrame(columnName, endFrame);
```

Guard this with `typeof column.setKeyFrame === "function"` because not all script contexts expose the same overloads.

## Expected Behavior

With `Zerar fora do intervalo` enabled:

- frames before the interval use `0`;
- frames inside the interval use the baked linear ramp;
- frames after the interval return to `0`;
- old values in the reused column do not continue after the interval.

If start frame is `2` and start value is `1`, frame `1` will stay at `0`, so a visible change from frame `1` to `2` is expected. To avoid that first pop, start on frame `1`, use start value `0`, or disable `Zerar fora do intervalo`.

## Confirmed Script

The working script was saved as:

`outputs/harmony24-ai-agents/generated_scripts/change_drawing_line_thickness_ui_v2.js`

Important entry points:

```javascript
runChangeDrawingLineThicknessUIV2
runAnimateSelectedDrawingLineThicknessIntervalV2
```

## Validation Notes

- Use Qt Script-compatible JavaScript: `var` and `function`.
- Wrap scene changes in `scene.beginUndoRedoAccum(...)` and `scene.endUndoRedoAccum()`.
- Use selected-node workflows and recursively expand selected Groups/Subgroups.
- Use linked columns for `addLineArtThickness`; avoid relying on `node.setTextAttr` alone for frame-limited numeric thickness.
- Bake every frame inside animation intervals.
- Clear all outside-frame values when isolating an interval.
- `node --check` validates JavaScript syntax, but Harmony-side testing is required for column-link and visual timeline behavior.
