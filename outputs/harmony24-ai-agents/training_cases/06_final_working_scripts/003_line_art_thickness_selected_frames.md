# 003 - Line Art Thickness On Selected Frames

## Status

Confirmed working by the user in Harmony 24.

## User Goal

Create a simple Harmony 24 UI script that changes the Line Art thickness of selected Drawing/READ nodes, including Drawing nodes inside selected Groups/Subgroups.

The user also needed:

- a simple `Espessura` input;
- a `Frames` input accepting values such as `1`, `1-10`, and `1, 5, 10-15`;
- reset to default;
- no second preview window;
- no confusing advanced UI.

## Important Runtime Finding

Writing `addLineArtThickness` with `node.setTextAttr(nodePath, "addLineArtThickness", frameNumber, value)` can behave like a constant node value. In the confirmed test, choosing frames `1-10` still affected the whole timeline.

For selected-frame edits, do not rely on `node.setTextAttr` alone for `addLineArtThickness`.

## Working Pattern

Use a linked Harmony function column for the numeric Line Art thickness value:

1. Check whether `addLineArtThickness` already has a linked column:

```javascript
var columnName = node.linkedColumn(drawingNode, "addLineArtThickness");
```

2. If no column exists, create one:

```javascript
column.add(columnName, "BEZIER");
node.linkAttr(drawingNode, "addLineArtThickness", columnName);
```

3. Write the chosen thickness with `column.setEntry`:

```javascript
column.setEntry(columnName, 1, frameNumber, numberToText(thicknessValue));
```

4. To stop the value from continuing through the rest of the timeline, write the default outside each selected range:

```javascript
column.setEntry(columnName, 1, rangeStart - 1, "0");
column.setEntry(columnName, 1, rangeEnd + 1, "0");
```

Skip `rangeStart - 1` when the range starts at frame `1`.

## Attribute Setup

Prepare the Drawing/READ node so Line Art thickness mode is active:

```javascript
node.setTextAttr(drawingNode, "readLineArt", frameNumber, "true");
node.setTextAttr(drawingNode, "adjustPencilThickness", frameNumber, "true");
node.setTextAttr(drawingNode, "normalLineArtThickness", frameNumber, "true");
node.setTextAttr(drawingNode, "zoomIndependentLineArtThickness", frameNumber, "zoomIndependent");
node.setTextAttr(drawingNode, "multLineArtThickness", frameNumber, "1");
```

Keep `normalLineArtThickness` set to `true`. The user specifically reported that it must remain true.

## Reset Pattern

Reset should write:

```javascript
node.setTextAttr(drawingNode, "adjustPencilThickness", frameNumber, "false");
node.setTextAttr(drawingNode, "normalLineArtThickness", frameNumber, "true");
node.setTextAttr(drawingNode, "multLineArtThickness", frameNumber, "1");
column.setEntry(addLineArtThicknessColumn, 1, frameNumber, "0");
```

For selected-frame reset, write `0` to the linked `addLineArtThickness` column on the selected frames.

## Selection Pattern

Support both direct Drawing selection and Group/Subgroup selection:

- collect selected node paths with `selection.selectedNodes()` when available;
- fall back to `selection.numberOfNodesSelected()` and `selection.selectedNode(index)`;
- accept nodes where `node.type(nodePath) === "READ"`;
- recursively expand Groups/Subgroups with `node.subNodes(groupPath)`;
- detect Groups with `node.isGroup(nodePath)` when available, or `node.type(nodePath) === "GROUP"`.

## Confirmed Script

The working script was saved as:

`outputs/harmony24-ai-agents/generated_scripts/change_drawing_line_thickness_ui.js`

Important entry point:

```javascript
runChangeDrawingLineThicknessUI
```

## Validation Notes

- Use Qt Script-compatible JavaScript: `var` and `function`.
- Wrap scene changes in `scene.beginUndoRedoAccum(...)` and `scene.endUndoRedoAccum()`.
- Keep the UI small: `Espessura`, `Frames`, and `Resetar para o padrao`.
- Avoid a second visualization window for this workflow.
- `node --check` can validate JavaScript syntax, but Harmony-side testing is required for column-link behavior.
