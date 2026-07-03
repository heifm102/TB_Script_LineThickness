/*
  Toon Boom Harmony 24 Script
  Name: Change Drawing Line Art Thickness UI V2
  Entry points:
  - runChangeDrawingLineThicknessUIV2
  - runResetSelectedDrawingLineThicknessToDefaultV2
  - runResetSelectedDrawingLineThicknessTimelineToDefaultV2
  - runAnimateSelectedDrawingLineThicknessIntervalV2
  - runLogSelectedDrawingLineThicknessAttributesV2
  Purpose: Change or reset selected Drawing/READ node Line Art thickness values
           on frames chosen in the script UI.
           V2 adds separate toolbar entry points to reset the whole timeline
           and animate thickness between two motion keyframes.
           Selected Groups/Subgroups are expanded recursively.
  Test first: Run in the Script Editor on a copy of the scene.

  Harmony 24 APIs used:
  - Dialog, LineEdit, CheckBox, MessageBox
  - selection.selectedNodes, selection.numberOfNodesSelected, selection.selectedNode
  - node.type, node.isGroup, node.subNodes, node.setTextAttr
  - node.linkedColumn, node.linkAttr, node.unlinkAttr
  - node.getAttr, node.getAttrList, node.getAllAttrKeywords
  - column.add, column.numberOf, column.getName, column.setEntry, column.setKeyFrame
  - scene.beginUndoRedoAccum, scene.endUndoRedoAccum, scene.cancelUndoRedoAccum
*/

var LINE_THICKNESS_MAX_FRAME_COUNT = 1000;
var LINE_THICKNESS_OUTSIDE_CLEAR_EXTRA_FRAMES = 24;

function runChangeDrawingLineThicknessUIV2() {
  MessageLog.trace("[LineArtThickness] Opening UI.");

  var selectedDrawings = collectSelectedDrawingNodes();
  if (selectedDrawings.length === 0) {
    MessageBox.information(
      "Selecione pelo menos um Drawing node (READ) ou um Group com Drawings no Node View e rode o script novamente."
    );
    return;
  }

  var settings = showLineThicknessDialog(selectedDrawings.length);
  if (!settings) {
    MessageLog.trace("[LineArtThickness] Cancelled in dialog.");
    return;
  }

  try {
    var result;
    if (settings.animateInterval) {
      result = animateDrawingLineThicknessInterval(selectedDrawings, settings);
      showMotionLineThicknessResult(result, settings);
    } else {
      result = changeDrawingLineThickness(selectedDrawings, settings);
      showLineThicknessResult(result, settings);
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] Error: " + err);
    MessageBox.information(
      "O script parou antes de terminar.\n\nConfira o MessageLog para detalhes."
    );
  }
}

function runResetSelectedDrawingLineThicknessToDefaultV2() {
  MessageLog.trace("[LineArtThickness] Running reset to defaults.");

  var selectedDrawings = collectSelectedDrawingNodes();
  if (selectedDrawings.length === 0) {
    MessageBox.information(
      "Selecione pelo menos um Drawing node (READ) ou um Group com Drawings no Node View e rode o reset novamente."
    );
    return;
  }

  try {
    var settings = getResetLineThicknessSettings();
    var result = changeDrawingLineThickness(selectedDrawings, settings);
    showLineThicknessResult(result, settings);
  } catch (err) {
    MessageLog.trace("[LineArtThickness] Reset error: " + err);
    MessageBox.information(
      "O reset parou antes de terminar.\n\nConfira o MessageLog para detalhes."
    );
  }
}

function runResetSelectedDrawingLineThicknessTimelineToDefaultV2() {
  MessageLog.trace("[LineArtThicknessV2] Running timeline reset to defaults.");

  var selectedDrawings = collectSelectedDrawingNodes();
  if (selectedDrawings.length === 0) {
    MessageBox.information(
      "Selecione pelo menos um Drawing node (READ) ou um Group com Drawings no Node View e rode o reset geral novamente."
    );
    return;
  }

  if (!showResetTimelineDefaultDialog(selectedDrawings.length)) {
    MessageLog.trace("[LineArtThicknessV2] Timeline reset cancelled.");
    return;
  }

  try {
    var result = resetDrawingLineThicknessTimelineToDefault(selectedDrawings);
    showResetTimelineDefaultResult(result);
  } catch (err) {
    MessageLog.trace("[LineArtThicknessV2] Timeline reset error: " + err);
    MessageBox.information(
      "O reset geral parou antes de terminar.\n\nConfira o MessageLog para detalhes."
    );
  }
}

function runAnimateSelectedDrawingLineThicknessIntervalV2() {
  MessageLog.trace("[LineArtThicknessV2] Opening motion keyframe UI.");

  var selectedDrawings = collectSelectedDrawingNodes();
  if (selectedDrawings.length === 0) {
    MessageBox.information(
      "Selecione pelo menos um Drawing node (READ) ou um Group com Drawings no Node View e rode a animacao novamente."
    );
    return;
  }

  var settings = showMotionLineThicknessDialog(selectedDrawings.length);
  if (!settings) {
    MessageLog.trace("[LineArtThicknessV2] Motion keyframe cancelled.");
    return;
  }

  try {
    var result = animateDrawingLineThicknessInterval(selectedDrawings, settings);
    showMotionLineThicknessResult(result, settings);
  } catch (err) {
    MessageLog.trace("[LineArtThicknessV2] Motion keyframe error: " + err);
    MessageBox.information(
      "A animacao da espessura parou antes de terminar.\n\nConfira o MessageLog para detalhes."
    );
  }
}

function runLogSelectedDrawingLineThicknessAttributesV2() {
  var selectedDrawings = collectSelectedDrawingNodes();
  if (selectedDrawings.length === 0) {
    MessageBox.information(
      "Selecione pelo menos um Drawing node (READ) ou um Group com Drawings no Node View e rode o diagnostico novamente."
    );
    return;
  }

  var frameNumber = getCurrentFrameNumber();
  var i;

  for (i = 0; i < selectedDrawings.length; i++) {
    logLineThicknessAttributes(selectedDrawings[i], frameNumber);
  }

  MessageBox.information(
    "Diagnostico finalizado.\n\nConfira o MessageLog para os atributos de Line Art."
  );
}

function showResetTimelineDefaultDialog(selectedCount) {
  var dialog = new Dialog();
  dialog.title = "Resetar Line Art Thickness";
  dialog.width = 440;
  dialog.okButtonText = "Resetar padrao";
  dialog.cancelButtonText = "Cancelar";

  var infoInput = new LineEdit();
  infoInput.label = "Acao";
  infoInput.text = "Resetar todos os frames de " + selectedCount + " Drawing node(s).";
  dialog.add(infoInput);

  var defaultInput = new LineEdit();
  defaultInput.label = "Padrao";
  defaultInput.text = "adjust=false, normal=true, mult=1, add=0";
  dialog.add(defaultInput);

  return dialog.exec();
}

function showMotionLineThicknessDialog(selectedCount) {
  var defaults = getDefaultMotionLineThicknessSettings();
  var dialog = new Dialog();
  dialog.title = "Animar Line Art Thickness";
  dialog.width = 460;
  dialog.okButtonText = "Animar";
  dialog.cancelButtonText = "Cancelar";

  var startFrameInput = new LineEdit();
  startFrameInput.label = "Frame inicial";
  startFrameInput.text = String(defaults.startFrame);
  dialog.add(startFrameInput);

  var startValueInput = new LineEdit();
  startValueInput.label = "Espessura inicial";
  startValueInput.text = String(defaults.startValue);
  dialog.add(startValueInput);

  var endFrameInput = new LineEdit();
  endFrameInput.label = "Frame final";
  endFrameInput.text = String(defaults.endFrame);
  dialog.add(endFrameInput);

  var endValueInput = new LineEdit();
  endValueInput.label = "Espessura final";
  endValueInput.text = String(defaults.endValue);
  dialog.add(endValueInput);

  var resetOutsideInput = new CheckBox();
  resetOutsideInput.text = "Zerar fora do intervalo";
  resetOutsideInput.checked = defaults.resetOutsideInterval;
  dialog.add(resetOutsideInput);

  if (!dialog.exec()) {
    return null;
  }

  return parseMotionLineThicknessSettingsFromFields(
    selectedCount,
    startFrameInput.text,
    startValueInput.text,
    endFrameInput.text,
    endValueInput.text,
    resetOutsideInput.checked
  );
}

function parseMotionLineThicknessSettingsFromFields(
  selectedCount,
  startFrameText,
  startValueText,
  endFrameText,
  endValueText,
  resetOutsideInterval
) {
  var startFrame = parsePositiveFrameNumber(startFrameText);
  var endFrame = parsePositiveFrameNumber(endFrameText);
  var startValue = parseDecimal(startValueText);
  var endValue = parseDecimal(endValueText);

  if (isNaN(startFrame) || isNaN(endFrame)) {
    MessageBox.information(
      "Frames invalidos.\n\nUse numeros inteiros positivos, por exemplo: 1 e 24."
    );
    return null;
  }

  if (startFrame >= endFrame) {
    MessageBox.information(
      "O frame inicial precisa ser menor que o frame final."
    );
    return null;
  }

  if (isNaN(startValue) || isNaN(endValue)) {
    MessageBox.information(
      "Valores de espessura invalidos.\n\nUse numeros como 0, 1, 3.5 ou 7."
    );
    return null;
  }

  if (startValue === endValue) {
    MessageBox.information(
      "Use valores distintos para criar uma animacao visivel."
    );
    return null;
  }

  return {
    selectedCount: selectedCount,
    startFrame: startFrame,
    endFrame: endFrame,
    startValue: startValue,
    endValue: endValue,
    resetOutsideInterval: resetOutsideInterval,
    animateInterval: true
  };
}

function showLineThicknessDialog(selectedCount) {
  var defaults = getDefaultLineThicknessSettings();
  var motionDefaults = getDefaultMotionLineThicknessSettings();
  var dialog = new Dialog();
  dialog.title = "Line Art Thickness";
  dialog.width = 500;
  dialog.okButtonText = "Aplicar";
  dialog.cancelButtonText = "Cancelar";

  var valueInput = new LineEdit();
  valueInput.label = "Espessura";
  valueInput.text = String(defaults.thicknessValue);
  dialog.add(valueInput);

  var framesInput = new LineEdit();
  framesInput.label = "Frames";
  framesInput.text = defaults.frameSelectionText;
  dialog.add(framesInput);

  var resetInput = new CheckBox();
  resetInput.text = "Resetar para o padrao";
  resetInput.checked = defaults.resetToDefault;
  dialog.add(resetInput);

  var animateInput = new CheckBox();
  animateInput.text = "Animar intervalo";
  animateInput.checked = false;
  dialog.add(animateInput);

  var startFrameInput = new LineEdit();
  startFrameInput.label = "Frame inicial";
  startFrameInput.text = String(motionDefaults.startFrame);
  dialog.add(startFrameInput);

  var startValueInput = new LineEdit();
  startValueInput.label = "Espessura inicial";
  startValueInput.text = String(motionDefaults.startValue);
  dialog.add(startValueInput);

  var endFrameInput = new LineEdit();
  endFrameInput.label = "Frame final";
  endFrameInput.text = String(motionDefaults.endFrame);
  dialog.add(endFrameInput);

  var endValueInput = new LineEdit();
  endValueInput.label = "Espessura final";
  endValueInput.text = String(motionDefaults.endValue);
  dialog.add(endValueInput);

  var resetOutsideInput = new CheckBox();
  resetOutsideInput.text = "Zerar fora do intervalo";
  resetOutsideInput.checked = motionDefaults.resetOutsideInterval;
  dialog.add(resetOutsideInput);

  if (!dialog.exec()) {
    return null;
  }

  if (animateInput.checked && resetInput.checked) {
    MessageBox.information(
      "Escolha apenas uma acao.\n\nDesmarque 'Resetar para o padrao' para animar o intervalo."
    );
    return null;
  }

  if (animateInput.checked) {
    return parseMotionLineThicknessSettingsFromFields(
      selectedCount,
      startFrameInput.text,
      startValueInput.text,
      endFrameInput.text,
      endValueInput.text,
      resetOutsideInput.checked
    );
  }

  var parsedValue = defaults.thicknessValue;
  if (!resetInput.checked) {
    parsedValue = parseDecimal(valueInput.text);
  }

  if (!resetInput.checked && isNaN(parsedValue)) {
    MessageBox.information(
      "Valor invalido.\n\nUse um numero, por exemplo: 0, 0.5, 1, 1.5 ou 2."
    );
    return null;
  }

  var parsedFrames = parseFrameSelection(framesInput.text);
  if (!parsedFrames.ok) {
    MessageBox.information(parsedFrames.message);
    return null;
  }

  return {
    selectedCount: selectedCount,
    thicknessValue: parsedValue,
    resetToDefault: resetInput.checked,
    frameSelectionText: framesInput.text,
    frames: parsedFrames.frames,
    animateInterval: false
  };
}

function getDefaultLineThicknessSettings() {
  var currentFrame = getCurrentFrameNumber();
  return {
    selectedCount: 0,
    thicknessValue: 1,
    resetToDefault: false,
    frameSelectionText: String(currentFrame),
    frames: [currentFrame]
  };
}

function getResetLineThicknessSettings() {
  var currentFrame = getCurrentFrameNumber();
  return {
    selectedCount: 0,
    thicknessValue: 0,
    resetToDefault: true,
    frameSelectionText: String(currentFrame),
    frames: [currentFrame]
  };
}

function getDefaultMotionLineThicknessSettings() {
  var currentFrame = getCurrentFrameNumber();
  return {
    selectedCount: 0,
    startFrame: currentFrame,
    endFrame: currentFrame + 12,
    startValue: 1,
    endValue: 7,
    resetOutsideInterval: true
  };
}

function changeDrawingLineThickness(drawingNodes, settings) {
  var scriptName = settings.resetToDefault ?
    "Reset Drawing Line Art Thickness" :
    "Change Drawing Line Art Thickness";
  var undoStarted = false;
  var result = {
    processed: [],
    skipped: [],
    warnings: []
  };

  try {
    if (typeof scene !== "undefined" && scene.beginUndoRedoAccum) {
      scene.beginUndoRedoAccum(scriptName);
      undoStarted = true;
    }

    var i;
    for (i = 0; i < drawingNodes.length; i++) {
      var drawingNode = drawingNodes[i];

      if (node.type(drawingNode) !== "READ") {
        result.skipped.push(drawingNode + " nao e Drawing/READ.");
        continue;
      }

      var processed = settings.resetToDefault ?
        resetLineThicknessToDefault(drawingNode, settings.frames) :
        applyLineThicknessToDrawing(drawingNode, settings);

      if (processed.applied) {
        result.processed.push(processed);
      } else {
        result.skipped.push(drawingNode + ": nao consegui aplicar a alteracao.");
      }

      appendWarnings(result.warnings, processed.warnings);
    }

    if (undoStarted) {
      scene.endUndoRedoAccum();
      undoStarted = false;
    }

    MessageLog.trace(
      "[LineArtThickness] Finished. Processed: " + result.processed.length
    );
    return result;
  } catch (err) {
    if (undoStarted && typeof scene !== "undefined" && scene.cancelUndoRedoAccum) {
      scene.cancelUndoRedoAccum();
      undoStarted = false;
    }
    throw err;
  }
}

function resetDrawingLineThicknessTimelineToDefault(drawingNodes) {
  var scriptName = "Reset Drawing Line Art Thickness Timeline";
  var frameNumber = getCurrentFrameNumber();
  var undoStarted = false;
  var result = {
    processed: [],
    skipped: [],
    warnings: []
  };

  try {
    if (typeof scene !== "undefined" && scene.beginUndoRedoAccum) {
      scene.beginUndoRedoAccum(scriptName);
      undoStarted = true;
    }

    var i;
    for (i = 0; i < drawingNodes.length; i++) {
      var drawingNode = drawingNodes[i];

      if (node.type(drawingNode) !== "READ") {
        result.skipped.push(drawingNode + " nao e Drawing/READ.");
        continue;
      }

      var processed = resetSingleDrawingLineThicknessTimelineToDefault(
        drawingNode,
        frameNumber
      );

      if (processed.applied) {
        result.processed.push(processed);
      } else {
        result.skipped.push(drawingNode + ": nao consegui resetar a timeline.");
      }

      appendWarnings(result.warnings, processed.warnings);
    }

    if (undoStarted) {
      scene.endUndoRedoAccum();
      undoStarted = false;
    }

    MessageLog.trace(
      "[LineArtThicknessV2] Timeline reset finished. Processed: " +
        result.processed.length
    );
    return result;
  } catch (err) {
    if (undoStarted && typeof scene !== "undefined" && scene.cancelUndoRedoAccum) {
      scene.cancelUndoRedoAccum();
      undoStarted = false;
    }
    throw err;
  }
}

function animateDrawingLineThicknessInterval(drawingNodes, settings) {
  var scriptName = "Animate Drawing Line Art Thickness";
  var undoStarted = false;
  var result = {
    processed: [],
    skipped: [],
    warnings: []
  };

  try {
    if (typeof scene !== "undefined" && scene.beginUndoRedoAccum) {
      scene.beginUndoRedoAccum(scriptName);
      undoStarted = true;
    }

    var i;
    for (i = 0; i < drawingNodes.length; i++) {
      var drawingNode = drawingNodes[i];

      if (node.type(drawingNode) !== "READ") {
        result.skipped.push(drawingNode + " nao e Drawing/READ.");
        continue;
      }

      var processed = animateSingleDrawingLineThicknessInterval(
        drawingNode,
        settings
      );

      if (processed.applied) {
        result.processed.push(processed);
      } else {
        result.skipped.push(drawingNode + ": nao consegui animar a espessura.");
      }

      appendWarnings(result.warnings, processed.warnings);
    }

    if (undoStarted) {
      scene.endUndoRedoAccum();
      undoStarted = false;
    }

    MessageLog.trace(
      "[LineArtThicknessV2] Motion keyframe finished. Processed: " +
        result.processed.length
    );
    return result;
  } catch (err) {
    if (undoStarted && typeof scene !== "undefined" && scene.cancelUndoRedoAccum) {
      scene.cancelUndoRedoAccum();
      undoStarted = false;
    }
    throw err;
  }
}

function animateSingleDrawingLineThicknessInterval(drawingNode, settings) {
  var result = makeProcessResult(
    drawingNode,
    [settings.startFrame, settings.endFrame]
  );

  prepareLineArtThicknessMode(drawingNode, settings.startFrame, result.warnings);
  writeTextAttrIfPossible(drawingNode, "multLineArtThickness", settings.startFrame, "1", result.warnings, false);

  var columnName = ensureNumberAttrColumn(
    drawingNode,
    "addLineArtThickness",
    result.warnings
  );

  if (columnName === "") {
    result.warnings.push(
      drawingNode + ": nao consegui preparar a coluna de addLineArtThickness."
    );
    return result;
  }

  result.columnName = columnName;

  if (settings.resetOutsideInterval) {
    result.outsideFrames = writeOutsideIntervalZeroFrames(
      columnName,
      settings.startFrame,
      settings.endFrame,
      result.warnings
    );
  }

  var motionWrite = writeLinearMotionColumnEntries(
    columnName,
    settings.startFrame,
    settings.startValue,
    settings.endFrame,
    settings.endValue
  );

  result.appliedFrames = motionWrite.appliedFrames;

  if (!motionWrite.startWritten) {
    result.warnings.push(
      drawingNode + ": nao consegui escrever o keyframe inicial."
    );
  }

  if (!motionWrite.endWritten) {
    result.warnings.push(
      drawingNode + ": nao consegui escrever o keyframe final."
    );
  }

  requestTimelineKeyFrame(columnName, settings.startFrame);
  requestTimelineKeyFrame(columnName, settings.endFrame);
  if (settings.resetOutsideInterval) {
    if (settings.startFrame > 1) {
      requestTimelineKeyFrame(columnName, settings.startFrame - 1);
    }
    requestTimelineKeyFrame(columnName, settings.endFrame + 1);
  }

  result.applied = motionWrite.startWritten && motionWrite.endWritten;

  MessageLog.trace(
    "[LineArtThicknessV2] " + drawingNode +
      " motionFrames=" + settings.startFrame + "-" + settings.endFrame +
      " values=" + settings.startValue + "->" + settings.endValue +
      " bakedFrames=" + result.appliedFrames.length +
      " outsideZeroFrames=" + framesToText(result.outsideFrames) +
      " column=" + columnName
  );

  return result;
}

function resetSingleDrawingLineThicknessTimelineToDefault(drawingNode, frameNumber) {
  var result = makeProcessResult(drawingNode, [frameNumber]);
  var unlinkedColumns = [];

  unlinkAttrIfLinked(drawingNode, "addLineArtThickness", unlinkedColumns, result.warnings);
  unlinkAttrIfLinked(drawingNode, "multLineArtThickness", unlinkedColumns, result.warnings);

  writeTextAttrIfPossible(drawingNode, "readLineArt", frameNumber, "true", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "adjustPencilThickness", frameNumber, "false", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "normalLineArtThickness", frameNumber, "true", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "zoomIndependentLineArtThickness", frameNumber, "zoomIndependent", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "multLineArtThickness", frameNumber, "1", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "addLineArtThickness", frameNumber, "0", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "minLineArtThickness", frameNumber, "0", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "maxLineArtThickness", frameNumber, "0", result.warnings, false);

  result.applied = true;
  result.appliedFrames = ["todos"];
  result.columnName = unlinkedColumns.join(",");

  MessageLog.trace(
    "[LineArtThicknessV2] " + drawingNode +
      " reset timeline defaults; unlinkedColumns=" + result.columnName
  );

  return result;
}

function applyLineThicknessToDrawing(drawingNode, settings) {
  var result = makeProcessResult(drawingNode, settings.frames);

  prepareLineArtThicknessMode(drawingNode, settings.frames[0], result.warnings);
  writeTextAttrIfPossible(drawingNode, "multLineArtThickness", settings.frames[0], "1", result.warnings, false);

  var columnResult = writeNumberAttrOnSelectedFrames(
    drawingNode,
    "addLineArtThickness",
    settings.frames,
    settings.thicknessValue,
    0,
    result.warnings
  );

  result.columnName = columnResult.columnName;
  result.appliedFrames = columnResult.appliedFrames;
  result.applied = result.appliedFrames.length > 0;

  if (!columnResult.success) {
    result.warnings.push(
      drawingNode + ": nao consegui criar/escrever a coluna de addLineArtThickness."
    );
  }

  MessageLog.trace(
    "[LineArtThickness] " + drawingNode +
      " appliedFrames=" + framesToText(result.appliedFrames) +
      " addLineArtThickness=" + settings.thicknessValue +
      " column=" + result.columnName
  );

  return result;
}

function resetLineThicknessToDefault(drawingNode, frames) {
  var result = makeProcessResult(drawingNode, frames);

  writeTextAttrIfPossible(drawingNode, "readLineArt", frames[0], "true", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "adjustPencilThickness", frames[0], "false", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "normalLineArtThickness", frames[0], "true", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "zoomIndependentLineArtThickness", frames[0], "zoomIndependent", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "multLineArtThickness", frames[0], "1", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "minLineArtThickness", frames[0], "0", result.warnings, false);
  writeTextAttrIfPossible(drawingNode, "maxLineArtThickness", frames[0], "0", result.warnings, false);

  var columnResult = writeNumberAttrOnSelectedFrames(
    drawingNode,
    "addLineArtThickness",
    frames,
    0,
    0,
    result.warnings
  );

  result.columnName = columnResult.columnName;
  result.appliedFrames = columnResult.appliedFrames;
  result.applied = result.appliedFrames.length > 0;

  if (!columnResult.success) {
    result.warnings.push(
      drawingNode + ": nao consegui resetar a coluna de addLineArtThickness."
    );
  }

  MessageLog.trace(
    "[LineArtThickness] " + drawingNode +
      " reset appliedFrames=" + framesToText(result.appliedFrames) +
      " column=" + result.columnName
  );

  return result;
}

function makeProcessResult(drawingNode, frames) {
  return {
    drawingNode: drawingNode,
    frames: frames,
    appliedFrames: [],
    outsideFrames: [],
    columnName: "",
    applied: false,
    warnings: []
  };
}

function prepareLineArtThicknessMode(drawingNode, frameNumber, warnings) {
  writeTextAttrIfPossible(drawingNode, "readLineArt", frameNumber, "true", warnings, false);
  writeTextAttrIfPossible(drawingNode, "adjustPencilThickness", frameNumber, "true", warnings, false);
  writeTextAttrIfPossible(drawingNode, "normalLineArtThickness", frameNumber, "true", warnings, false);
  writeTextAttrIfPossible(drawingNode, "zoomIndependentLineArtThickness", frameNumber, "zoomIndependent", warnings, false);
}

function writeNumberAttrOnSelectedFrames(nodePath, attrName, frames, selectedValue, outsideValue, warnings) {
  var result = {
    success: false,
    columnName: "",
    appliedFrames: []
  };

  var columnName = ensureNumberAttrColumn(nodePath, attrName, warnings);
  if (columnName === "") {
    return result;
  }

  result.columnName = columnName;

  var ranges = framesToRanges(frames);
  var touchedOutsideFrames = {};
  var i;

  for (i = 0; i < ranges.length; i++) {
    var range = ranges[i];
    if (range.start > 1) {
      writeOutsideFrameIfNeeded(columnName, range.start - 1, outsideValue, touchedOutsideFrames);
    }
    writeOutsideFrameIfNeeded(columnName, range.end + 1, outsideValue, touchedOutsideFrames);
  }

  for (i = 0; i < frames.length; i++) {
    if (writeNumberColumnEntry(columnName, frames[i], selectedValue)) {
      result.appliedFrames.push(frames[i]);
    } else {
      warnings.push(
        nodePath + ": nao consegui escrever " + attrName +
          " no frame " + frames[i] + "."
      );
    }
  }

  result.success = result.appliedFrames.length > 0;
  return result;
}

function writeOutsideFrameIfNeeded(columnName, frameNumber, outsideValue, touched) {
  var key = String(frameNumber);
  if (touched[key]) {
    return;
  }

  touched[key] = true;
  writeNumberColumnEntry(columnName, frameNumber, outsideValue);
}

function writeOutsideIntervalZeroFrames(columnName, startFrame, endFrame, warnings) {
  var clearedFrames = [];
  var timelineEndFrame = getTimelineEndFrame(endFrame);
  var clearEndFrame = timelineEndFrame;
  var minimumClearEndFrame = endFrame + LINE_THICKNESS_OUTSIDE_CLEAR_EXTRA_FRAMES;
  var frameNumber;

  if (clearEndFrame < minimumClearEndFrame) {
    clearEndFrame = minimumClearEndFrame;
  }

  if (clearEndFrame > LINE_THICKNESS_MAX_FRAME_COUNT) {
    clearEndFrame = LINE_THICKNESS_MAX_FRAME_COUNT;
  }

  for (frameNumber = 1; frameNumber < startFrame; frameNumber++) {
    if (writeNumberColumnEntry(columnName, frameNumber, 0)) {
      clearedFrames.push(frameNumber);
    } else {
      warnings.push(
        "Nao consegui zerar " + columnName +
          " antes do intervalo no frame " + frameNumber + "."
      );
    }
  }

  for (frameNumber = endFrame + 1; frameNumber <= clearEndFrame; frameNumber++) {
    if (writeNumberColumnEntry(columnName, frameNumber, 0)) {
      clearedFrames.push(frameNumber);
    } else {
      warnings.push(
        "Nao consegui zerar " + columnName +
          " depois do intervalo no frame " + frameNumber + "."
      );
    }
  }

  MessageLog.trace(
    "[LineArtThicknessV2] Cleared outside interval on " + columnName +
      " before frame " + startFrame +
      " and after frame " + endFrame +
      " through frame " + clearEndFrame
  );

  return clearedFrames;
}

function ensureNumberAttrColumn(nodePath, attrName, warnings) {
  var columnName = safeLinkedColumn(nodePath, attrName);

  if (columnName !== "") {
    return columnName;
  }

  columnName = makeUniqueColumnName(
    sanitizeName(node.getName(nodePath), "Drawing") + "_" +
      sanitizeName(attrName, "LineArt") + "_FRAMES"
  );

  try {
    var addResult = column.add(columnName, "BEZIER");
    if (addResult === false) {
      warnings.push("Nao consegui criar a coluna " + columnName + ".");
      return "";
    }
  } catch (err1) {
    MessageLog.trace("[LineArtThickness] column.add failed: " + err1);
    warnings.push("Nao consegui criar a coluna " + columnName + ".");
    return "";
  }

  try {
    var linkResult = node.linkAttr(nodePath, attrName, columnName);
    if (linkResult === false) {
      warnings.push("Nao consegui ligar " + attrName + " na coluna " + columnName + ".");
      return "";
    }
  } catch (err2) {
    MessageLog.trace("[LineArtThickness] node.linkAttr failed: " + err2);
    warnings.push("Nao consegui ligar " + attrName + " na coluna " + columnName + ".");
    return "";
  }

  if (safeLinkedColumn(nodePath, attrName) === "") {
    warnings.push("Harmony nao confirmou a ligacao da coluna " + columnName + ".");
    return "";
  }

  MessageLog.trace(
    "[LineArtThickness] Linked " + attrName + " to column " +
      columnName + " on " + nodePath
  );

  return columnName;
}

function writeNumberColumnEntry(columnName, frameNumber, value) {
  try {
    var setResult = column.setEntry(columnName, 1, frameNumber, numberToText(value));
    if (setResult !== false) {
      MessageLog.trace(
        "[LineArtThickness] Set column " + columnName +
          " frame " + frameNumber + " = " + numberToText(value)
      );
      return true;
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] column.setEntry failed: " + err);
  }

  return false;
}

function writeLinearMotionColumnEntries(columnName, startFrame, startValue, endFrame, endValue) {
  var result = {
    appliedFrames: [],
    startWritten: false,
    endWritten: false
  };
  var frameSpan = endFrame - startFrame;
  var frameNumber;

  for (frameNumber = startFrame; frameNumber <= endFrame; frameNumber++) {
    var amount = (frameNumber - startFrame) / frameSpan;
    var value = startValue + ((endValue - startValue) * amount);
    value = roundMotionValue(value);

    if (writeNumberColumnEntry(columnName, frameNumber, value)) {
      result.appliedFrames.push(frameNumber);
      if (frameNumber === startFrame) {
        result.startWritten = true;
      }
      if (frameNumber === endFrame) {
        result.endWritten = true;
      }
    }
  }

  MessageLog.trace(
    "[LineArtThicknessV2] Baked linear motion on " + columnName +
      " frames " + startFrame + "-" + endFrame +
      " values " + startValue + "->" + endValue
  );

  return result;
}

function roundMotionValue(value) {
  return Math.round(numberOrZero(value) * 10000) / 10000;
}

function requestTimelineKeyFrame(columnName, frameNumber) {
  var requested = false;

  if (columnName === "") {
    return false;
  }

  try {
    if (typeof column.setKeyFrame === "function") {
      var keyResult = column.setKeyFrame(columnName, frameNumber);
      if (keyResult !== false) {
        requested = true;
        MessageLog.trace(
          "[LineArtThicknessV2] Requested keyframe on " +
            columnName + " frame " + frameNumber
        );
      }
    }
  } catch (err1) {
    MessageLog.trace(
      "[LineArtThicknessV2] setKeyFrame(column, frame) failed: " + err1
    );
  }

  try {
    if (typeof column.setKeyFrame === "function") {
      var keyResult2 = column.setKeyFrame(columnName, 1, frameNumber);
      if (keyResult2 !== false) {
        requested = true;
        MessageLog.trace(
          "[LineArtThicknessV2] Requested keyframe on " +
            columnName + " subcolumn 1 frame " + frameNumber
        );
      }
    }
  } catch (err2) {
    MessageLog.trace(
      "[LineArtThicknessV2] setKeyFrame(column, subcolumn, frame) failed: " + err2
    );
  }

  return requested;
}

function writeTextAttrIfPossible(nodePath, attrName, frameNumber, value, warnings, recordWarning) {
  try {
    var setResult = node.setTextAttr(nodePath, attrName, frameNumber, String(value));
    if (setResult !== false) {
      MessageLog.trace(
        "[LineArtThickness] Set " + attrName +
          "=" + value + " on " + nodePath + " frame " + frameNumber
      );
      return true;
    }
  } catch (err) {
    MessageLog.trace(
      "[LineArtThickness] setTextAttr failed for " + attrName + ": " + err
    );
  }

  if (recordWarning !== false) {
    warnings.push(
      nodePath + ": nao consegui escrever " + attrName +
        " no frame " + frameNumber + "."
    );
  }
  return false;
}

function collectSelectedDrawingNodes() {
  var selected = [];
  var seen = {};
  var selectedNodes = getSelectedNodePaths();
  var i;

  for (i = 0; i < selectedNodes.length; i++) {
    appendDrawingNodesFromNode(selectedNodes[i], selected, seen);
  }

  MessageLog.trace(
    "[LineArtThickness] Selected Drawing/READ nodes collected: " + selected.length
  );
  return selected;
}

function getSelectedNodePaths() {
  var selectedNodes = [];
  var i;

  try {
    if (typeof selection.selectedNodes === "function") {
      selectedNodes = selection.selectedNodes();
      if (selectedNodes && selectedNodes.length > 0) {
        return selectedNodes;
      }
    }
  } catch (err1) {
    MessageLog.trace("[LineArtThickness] selection.selectedNodes failed: " + err1);
  }

  try {
    var total = selection.numberOfNodesSelected();
    for (i = 0; i < total; i++) {
      selectedNodes.push(selection.selectedNode(i));
    }
  } catch (err2) {
    MessageLog.trace("[LineArtThickness] selection.selectedNode fallback failed: " + err2);
  }

  return selectedNodes;
}

function appendDrawingNodesFromNode(nodePath, result, seen) {
  if (!nodePath || nodePath === "") {
    return;
  }

  if (seen[nodePath]) {
    return;
  }

  if (node.type(nodePath) === "READ") {
    result.push(nodePath);
    seen[nodePath] = true;
    return;
  }

  if (isGroupNode(nodePath)) {
    appendDrawingNodesFromGroup(nodePath, result, seen);
  }
}

function appendDrawingNodesFromGroup(groupPath, result, seen) {
  var subNodes = [];
  var i;

  try {
    subNodes = node.subNodes(groupPath);
  } catch (err) {
    MessageLog.trace("[LineArtThickness] node.subNodes failed for " + groupPath + ": " + err);
    return;
  }

  MessageLog.trace(
    "[LineArtThickness] Expanding group " + groupPath +
      " with " + subNodes.length + " child nodes."
  );

  for (i = 0; i < subNodes.length; i++) {
    appendDrawingNodesFromNode(subNodes[i], result, seen);
  }
}

function isGroupNode(nodePath) {
  try {
    if (typeof node.isGroup === "function") {
      return node.isGroup(nodePath);
    }
  } catch (ignore1) {
  }

  try {
    return node.type(nodePath) === "GROUP";
  } catch (ignore2) {
  }

  return false;
}

function showLineThicknessResult(result, settings) {
  var message = "Processados " + result.processed.length + " Drawing node(s).";
  var i;

  message += "\n\nFrames: " + framesToText(settings.frames);

  if (settings.resetToDefault) {
    message += "\n\nReset aplicado para o padrao.";
  } else if (result.processed.length > 0) {
    message += "\n\nEspessura aplicada: " + settings.thicknessValue;
  }

  if (result.warnings.length > 0) {
    message += "\n\nAvisos no MessageLog: " + result.warnings.length;
    for (i = 0; i < result.warnings.length; i++) {
      MessageLog.trace("[LineArtThickness] Warning: " + result.warnings[i]);
    }
  }

  if (result.skipped.length > 0) {
    message += "\n\nIgnorados: " + result.skipped.length;
    for (i = 0; i < result.skipped.length; i++) {
      MessageLog.trace("[LineArtThickness] Skipped: " + result.skipped[i]);
    }
  }

  MessageBox.information(message);
}

function showResetTimelineDefaultResult(result) {
  var message = "Reset geral aplicado em " +
    result.processed.length + " Drawing node(s).";
  var i;

  message += "\n\nTodos os frames voltam para o padrao:";
  message += "\nadjust=false, normal=true, mult=1, add=0.";

  if (result.warnings.length > 0) {
    message += "\n\nAvisos no MessageLog: " + result.warnings.length;
    for (i = 0; i < result.warnings.length; i++) {
      MessageLog.trace("[LineArtThicknessV2] Warning: " + result.warnings[i]);
    }
  }

  if (result.skipped.length > 0) {
    message += "\n\nIgnorados: " + result.skipped.length;
    for (i = 0; i < result.skipped.length; i++) {
      MessageLog.trace("[LineArtThicknessV2] Skipped: " + result.skipped[i]);
    }
  }

  MessageBox.information(message);
}

function showMotionLineThicknessResult(result, settings) {
  var message = "Animacao aplicada em " +
    result.processed.length + " Drawing node(s).";
  var i;

  message += "\n\nIntervalo: " + settings.startFrame + " ate " + settings.endFrame;
  message += "\nValores: " + settings.startValue + " para " + settings.endValue;
  message += "\nInterpolacao: valores gravados em todos os frames do intervalo.";

  if (settings.resetOutsideInterval) {
    message += "\nFora do intervalo: 0.";
  }

  if (result.warnings.length > 0) {
    message += "\n\nAvisos no MessageLog: " + result.warnings.length;
    for (i = 0; i < result.warnings.length; i++) {
      MessageLog.trace("[LineArtThicknessV2] Warning: " + result.warnings[i]);
    }
  }

  if (result.skipped.length > 0) {
    message += "\n\nIgnorados: " + result.skipped.length;
    for (i = 0; i < result.skipped.length; i++) {
      MessageLog.trace("[LineArtThicknessV2] Skipped: " + result.skipped[i]);
    }
  }

  MessageBox.information(message);
}

function logLineThicknessAttributes(nodePath, frameNumber) {
  MessageLog.trace("[LineArtThickness] Attribute scan for " + nodePath);

  var flatAttrs = getFlatAttributeList(nodePath, frameNumber);
  var logged = {};
  var found = 0;
  var i;

  for (i = 0; i < flatAttrs.length; i++) {
    var info = describeAttribute(flatAttrs[i], frameNumber);
    if (shouldLogLineThicknessAttr(info.keyword, info.name)) {
      if (!logged[info.keyword]) {
        logAttributeInfo(info);
        logged[info.keyword] = true;
        found++;
      }
    }
  }

  var keywords = getAllAttrKeywords(nodePath);
  for (i = 0; i < keywords.length; i++) {
    if (shouldLogLineThicknessAttr(keywords[i], "") && !logged[keywords[i]]) {
      var attr = getExistingAttr(nodePath, frameNumber, keywords[i]);
      if (attr) {
        info = describeAttribute(attr, frameNumber);
        logAttributeInfo(info);
        logged[keywords[i]] = true;
        found++;
      }
    }
  }

  MessageLog.trace("[LineArtThickness] Scan matches found: " + found);
}

function shouldLogLineThicknessAttr(keyword, attrName) {
  var normalized = normalizeText(keyword + " " + attrName);

  return normalized.indexOf("line") >= 0 ||
    normalized.indexOf("art") >= 0 ||
    normalized.indexOf("thick") >= 0 ||
    normalized.indexOf("pencil") >= 0 ||
    normalized.indexOf("stroke") >= 0 ||
    normalized.indexOf("width") >= 0;
}

function logAttributeInfo(info) {
  MessageLog.trace(
    "[LineArtThickness] " + info.keyword +
      " name=" + info.name +
      " type=" + info.typeName +
      " value=" + info.value
  );
}

function describeAttribute(attr, frameNumber) {
  return {
    keyword: safeAttrKeyword(attr),
    name: safeAttrName(attr),
    typeName: safeAttrTypeName(attr),
    value: safeAttrValue(attr, frameNumber)
  };
}

function getFlatAttributeList(nodePath, frameNumber) {
  var result = [];
  var topAttributes = [];

  try {
    if (typeof node.getAttrList === "function") {
      topAttributes = node.getAttrList(nodePath, frameNumber, "");
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] getAttrList failed: " + err);
    return result;
  }

  var i;
  for (i = 0; i < topAttributes.length; i++) {
    appendAttributeAndSubAttributes(topAttributes[i], result);
  }

  return result;
}

function appendAttributeAndSubAttributes(attr, result) {
  if (!attr) {
    return;
  }

  if (safeAttrKeyword(attr) !== "" || safeAttrName(attr) !== "") {
    result.push(attr);
  }

  var subAttributes = [];
  try {
    if (typeof attr.getSubAttributes === "function") {
      subAttributes = attr.getSubAttributes();
    }
  } catch (ignore) {
    subAttributes = [];
  }

  var i;
  for (i = 0; i < subAttributes.length; i++) {
    appendAttributeAndSubAttributes(subAttributes[i], result);
  }
}

function getAllAttrKeywords(nodePath) {
  try {
    if (typeof node.getAllAttrKeywords === "function") {
      return node.getAllAttrKeywords(nodePath);
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] getAllAttrKeywords failed: " + err);
  }

  return [];
}

function getExistingAttr(nodePath, frameNumber, attrName) {
  var attr;

  try {
    attr = node.getAttr(nodePath, frameNumber, attrName);
  } catch (err) {
    return null;
  }

  if (!attr) {
    return null;
  }

  if (safeAttrKeyword(attr) === "" && safeAttrTypeName(attr) === "") {
    return null;
  }

  return attr;
}

function safeAttrKeyword(attr) {
  var value = "";

  try {
    if (attr && typeof attr.fullKeyword === "function") {
      value = attr.fullKeyword();
    }
  } catch (ignore1) {
    value = "";
  }

  if (value !== "") {
    return value;
  }

  try {
    if (attr && typeof attr.keyword === "function") {
      value = attr.keyword();
    }
  } catch (ignore2) {
    value = "";
  }

  return value;
}

function safeAttrName(attr) {
  try {
    if (attr && typeof attr.name === "function") {
      return attr.name();
    }
  } catch (ignore) {
  }

  return "";
}

function safeAttrTypeName(attr) {
  try {
    if (attr && typeof attr.typeName === "function") {
      return attr.typeName();
    }
  } catch (ignore) {
  }

  return "";
}

function safeAttrValue(attr, frameNumber) {
  var typeName = safeAttrTypeName(attr);

  try {
    if (typeName === "BOOL" && typeof attr.boolValueAt === "function") {
      return String(attr.boolValueAt(frameNumber));
    }
  } catch (ignore1) {
  }

  try {
    if (typeName === "BOOL" && typeof attr.boolValue === "function") {
      return String(attr.boolValue());
    }
  } catch (ignore2) {
  }

  try {
    if (typeName === "INT" && typeof attr.intValueAt === "function") {
      return String(attr.intValueAt(frameNumber));
    }
  } catch (ignore3) {
  }

  try {
    if (typeof attr.doubleValueAt === "function") {
      return String(attr.doubleValueAt(frameNumber));
    }
  } catch (ignore4) {
  }

  try {
    if (typeof attr.textValueAt === "function") {
      return String(attr.textValueAt(frameNumber));
    }
  } catch (ignore5) {
  }

  try {
    if (typeof attr.textValue === "function") {
      return String(attr.textValue());
    }
  } catch (ignore6) {
  }

  return "";
}

function appendWarnings(target, source) {
  var i;
  for (i = 0; i < source.length; i++) {
    target.push(source[i]);
  }
}

function safeLinkedColumn(nodePath, attrName) {
  try {
    if (typeof node.linkedColumn === "function") {
      return node.linkedColumn(nodePath, attrName);
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] linkedColumn failed: " + err);
  }

  return "";
}

function unlinkAttrIfLinked(nodePath, attrName, unlinkedColumns, warnings) {
  var columnName = safeLinkedColumn(nodePath, attrName);

  if (columnName === "") {
    return true;
  }

  try {
    if (typeof node.unlinkAttr === "function") {
      var unlinkResult = node.unlinkAttr(nodePath, attrName);
      if (unlinkResult !== false) {
        unlinkedColumns.push(columnName);
        MessageLog.trace(
          "[LineArtThicknessV2] Unlinked " + attrName +
            " from column " + columnName + " on " + nodePath
        );
        return true;
      }
    }
  } catch (err) {
    MessageLog.trace("[LineArtThicknessV2] unlinkAttr failed: " + err);
  }

  warnings.push(
    nodePath + ": nao consegui desligar a coluna " +
      columnName + " de " + attrName + "."
  );
  return false;
}

function makeUniqueColumnName(baseName) {
  return makeUniqueName(baseName, function(candidate) {
    return columnExists(candidate);
  });
}

function columnExists(columnName) {
  try {
    var count = column.numberOf();
    var i;

    for (i = 0; i < count; i++) {
      if (column.getName(i) === columnName) {
        return true;
      }
    }
  } catch (err) {
    MessageLog.trace("[LineArtThickness] columnExists failed: " + err);
  }

  return false;
}

function makeUniqueName(baseName, existsFunction) {
  var cleanBase = sanitizeName(baseName, "Item");
  var candidate = cleanBase;
  var index = 1;

  while (existsFunction(candidate)) {
    candidate = cleanBase + "_" + pad2(index);
    index++;
    if (index > 999) {
      throw "Could not generate a unique name from: " + cleanBase;
    }
  }

  return candidate;
}

function sanitizeName(rawName, fallbackName) {
  var value = trimText(String(rawName));
  value = value.replace(/[\/\\]/g, "_");
  value = value.replace(/[^A-Za-z0-9_-]+/g, "_");
  value = value.replace(/_+/g, "_");
  value = value.replace(/^_+/, "");
  value = value.replace(/_+$/, "");

  if (value === "") {
    value = fallbackName;
  }

  return value;
}

function framesToRanges(frames) {
  var ranges = [];
  if (!frames || frames.length === 0) {
    return ranges;
  }

  var startFrame = frames[0];
  var endFrame = frames[0];
  var i;

  for (i = 1; i < frames.length; i++) {
    if (frames[i] === endFrame + 1) {
      endFrame = frames[i];
    } else {
      ranges.push({
        start: startFrame,
        end: endFrame
      });
      startFrame = frames[i];
      endFrame = frames[i];
    }
  }

  ranges.push({
    start: startFrame,
    end: endFrame
  });

  return ranges;
}

function getCurrentFrameNumber() {
  try {
    if (typeof frame !== "undefined" && typeof frame.current === "function") {
      return frame.current();
    }
  } catch (ignore) {
  }

  return 1;
}

function getTimelineEndFrame(minimumEndFrame) {
  var bestFrame = numberOrZero(minimumEndFrame);
  var value;
  var frameApi = null;
  var sceneApi = null;

  if (typeof frame !== "undefined") {
    frameApi = frame;
  }

  if (typeof scene !== "undefined") {
    sceneApi = scene;
  }

  value = callNumberFunctionIfAvailable(frameApi, "numberOf");
  if (value > bestFrame) {
    bestFrame = value;
  }

  value = callNumberFunctionIfAvailable(frameApi, "numberOfFrames");
  if (value > bestFrame) {
    bestFrame = value;
  }

  value = callNumberFunctionIfAvailable(frameApi, "getNumberOf");
  if (value > bestFrame) {
    bestFrame = value;
  }

  value = callNumberFunctionIfAvailable(sceneApi, "numberOfFrames");
  if (value > bestFrame) {
    bestFrame = value;
  }

  value = callNumberFunctionIfAvailable(sceneApi, "getStopFrame");
  if (value > bestFrame) {
    bestFrame = value;
  }

  value = callNumberFunctionIfAvailable(sceneApi, "stopFrame");
  if (value > bestFrame) {
    bestFrame = value;
  }

  return Math.max(1, Math.floor(bestFrame));
}

function callNumberFunctionIfAvailable(owner, functionName) {
  try {
    if (typeof owner !== "undefined" &&
        owner &&
        typeof owner[functionName] === "function") {
      var value = Number(owner[functionName]());
      if (!isNaN(value) && value > 0) {
        return value;
      }
    }
  } catch (ignore) {
  }

  return 0;
}

function parseDecimal(value) {
  var normalized = trimText(String(value)).replace(",", ".");
  return Number(normalized);
}

function parseFrameSelection(value) {
  var text = trimText(String(value));
  if (text === "") {
    return {
      ok: false,
      frames: [],
      message: "Escolha pelo menos um frame.\n\nExemplos: 1, 1-12 ou 1, 5, 10-15."
    };
  }

  var normalized = text.replace(/\s*-\s*/g, "-");
  var parts = normalized.split(/[,\s;]+/);
  var seen = {};
  var frames = [];
  var i;

  for (i = 0; i < parts.length; i++) {
    var part = trimText(parts[i]);
    if (part === "") {
      continue;
    }

    var dashIndex = part.indexOf("-");
    if (dashIndex >= 0) {
      var rangeParts = part.split("-");
      if (rangeParts.length !== 2) {
        return makeFrameParseError(part);
      }

      var startFrame = parsePositiveFrameNumber(rangeParts[0]);
      var endFrame = parsePositiveFrameNumber(rangeParts[1]);
      if (isNaN(startFrame) || isNaN(endFrame) || startFrame > endFrame) {
        return makeFrameParseError(part);
      }

      var frameNumber;
      for (frameNumber = startFrame; frameNumber <= endFrame; frameNumber++) {
        appendUniqueFrame(frames, seen, frameNumber);
        if (frames.length > LINE_THICKNESS_MAX_FRAME_COUNT) {
          return {
            ok: false,
            frames: [],
            message: "Selecao de frames muito grande.\n\nUse no maximo " + LINE_THICKNESS_MAX_FRAME_COUNT + " frames por vez."
          };
        }
      }
    } else {
      var singleFrame = parsePositiveFrameNumber(part);
      if (isNaN(singleFrame)) {
        return makeFrameParseError(part);
      }
      appendUniqueFrame(frames, seen, singleFrame);
    }
  }

  frames.sort(compareNumbers);

  if (frames.length === 0) {
    return {
      ok: false,
      frames: [],
      message: "Escolha pelo menos um frame.\n\nExemplos: 1, 1-12 ou 1, 5, 10-15."
    };
  }

  return {
    ok: true,
    frames: frames,
    message: ""
  };
}

function makeFrameParseError(value) {
  return {
    ok: false,
    frames: [],
    message: "Frames invalidos: " + value + "\n\nUse exemplos como: 1, 1-12 ou 1, 5, 10-15."
  };
}

function parsePositiveFrameNumber(value) {
  var text = trimText(String(value));
  if (!/^[0-9]+$/.test(text)) {
    return NaN;
  }

  var numberValue = parseInt(text, 10);
  if (numberValue < 1) {
    return NaN;
  }

  return numberValue;
}

function appendUniqueFrame(frames, seen, frameNumber) {
  var key = String(frameNumber);
  if (!seen[key]) {
    seen[key] = true;
    frames.push(frameNumber);
  }
}

function compareNumbers(a, b) {
  return a - b;
}

function framesToText(frames) {
  if (!frames || frames.length === 0) {
    return "";
  }

  return frames.join(", ");
}

function numberOrZero(value) {
  var numberValue = Number(value);
  if (isNaN(numberValue)) {
    return 0;
  }
  return numberValue;
}

function numberToText(value) {
  return String(numberOrZero(value));
}

function normalizeText(value) {
  return String(value).toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function trimText(value) {
  return String(value).replace(/^\s+/, "").replace(/\s+$/, "");
}

function pad2(value) {
  if (value < 10) {
    return "0" + value;
  }
  return String(value);
}
