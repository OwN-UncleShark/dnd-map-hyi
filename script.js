const shell = document.querySelector(".shell");
const compactQuery = window.matchMedia("(max-width: 900px)");
const toggles = document.querySelectorAll(".tool-card, .toolbar-button");
const tourLayer = document.querySelector(".tour-layer");
const tourCard = document.querySelector(".tour-card");
const tourTitle = document.querySelector("#tour-title");
const tourCopy = document.querySelector(".tour-copy");
const tourProgress = document.querySelector(".tour-progress");
const tourPath = document.querySelector(".tour-connector__path");
const tourStartButton = document.querySelector("#tour-start");
const tourActions = document.querySelectorAll("[data-tour-action]");
const tourBackdrop = document.querySelector(".tour-backdrop");
const textureUploadInput = document.querySelector("#texture-upload");
const userTexturesSection = document.querySelector("#user-textures");
const textureGrid = document.querySelector("#texture-grid");
const stockGrid = document.querySelector("#stock-grid");
const canvasTitle = document.querySelector("#canvas-title");
const canvasDescription = document.querySelector("#canvas-description");
const mapGridShell = document.querySelector(".map-grid-shell");
const mapGrid = document.querySelector("#map-grid");
const wallOverlay = document.querySelector("#wall-overlay");
const clearMapButton = document.querySelector("#clear-map-button");
const fillFloorButton = document.querySelector("#fill-floor-button");
const gridSizeForm = document.querySelector("#grid-size-form");
const gridWidthInput = document.querySelector("#grid-width-input");
const gridHeightInput = document.querySelector("#grid-height-input");

const minGridSize = 5;
const maxGridSize = 80;
const appStorageKey = "dnd-map-forge-state-v1";
const gridCells = [];
const uploadedTextures = [];
const wallItems = [];

const tourSteps = [
  {
    selector: ".topbar-actions",
    title: "Главные действия",
    text: "Сверху собраны быстрые команды проекта: создать новую сцену, открыть шаблоны, запустить это обучение и экспортировать готовую карту.",
  },
  {
    selector: '[data-tour="toolkit"]',
    title: "Панель инструментов",
    text: "Слева выбирается режим работы. Здесь пользователь переключается между слоями, тайлами, кистями, объектами, светом и сетками.",
  },
  {
    selector: '[data-tour="toolbar"]',
    title: "Навигация по холсту",
    text: "Над рабочей областью находятся вспомогательные режимы: перемещение, масштабирование, линейка и снап для точного позиционирования.",
  },
  {
    selector: '[data-tour="canvas"]',
    title: "Рабочая зона карты",
    text: "Теперь это рабочий тайловый редактор: выберите текстуру и ставьте её по сетке кликом или протягиванием мыши.",
  },
  {
    selector: '[data-tour="assets"]',
    title: "Библиотека ассетов",
    text: "Справа доступны встроенные dungeon-тайлы и пользовательские текстуры. Любую выбранную текстуру можно сразу рисовать на карте.",
  },
  {
    selector: '[data-tour="export"]',
    title: "Завершение работы",
    text: "Экспорт пока не реализован, но редактор уже позволяет собирать карту из тайлов и быстро перекрашивать сетку.",
  },
];

let activeTourIndex = -1;
let activeTourTarget = null;
let tourRenderFrame = 0;
let activeAssetId = "";
let activeAssetSource = "stock";
let isPointerPainting = false;
let activePaintMode = "paint";
let gridColumns = 40;
let gridRows = 30;
let saveTimer = 0;
let isRestoringState = false;

const stockAssets = [
  {
    id: "cobblestone",
    name: "Брусчатка",
    type: "Пол",
    layer: "floor",
    description: "Квадратный тайл пола для улиц, дворов и городских подземелий.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "#8b7f74",
      paths: [
        { d: "M8 12h24v16H8zM38 8h26v18H38zM70 10h22v16H70zM16 36h18v18H16zM42 34h20v18H42zM68 34h28v20H68zM8 62h26v18H8zM40 60h24v20H40zM72 64h20v16H72zM18 86h22v18H18zM46 86h18v18H46zM70 84h24v20H70z", fill: "#b8afa8", stroke: "#5e5148", strokeWidth: 2 },
      ],
    }),
  },
  {
    id: "stone-floor",
    name: "Каменный пол",
    type: "Пол",
    layer: "floor",
    description: "Неровные каменные плиты для коридоров, крипт и старых подземелий.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "#726b62",
      paths: [
        { d: "M6 14l20-8 18 8-8 18H14zM50 10l18-4 18 12-8 18H56l-8-10zM10 54l20-10 20 6-10 22H16zM56 48h24l12 18-10 20H54l-8-16zM30 76l18-8 18 10-8 20H34z", fill: "#9f968d", stroke: "#4e443d", strokeWidth: 2 },
      ],
    }),
  },
  {
    id: "brick-wall",
    name: "Прямая стена",
    type: "Стена",
    layer: "wall",
    description: "Каменная прямая стена, которая ставится по грани клетки и визуально перекрывает её край.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "transparent",
      viewBox: "0 0 96 24",
      width: 96,
      height: 24,
      radius: 0,
      paths: [
        { d: "M0 0h96v6H0z", fill: "#d8cfc4", stroke: "#5b4d45", strokeWidth: 1.6 },
        { d: "M0 6h96v10H0z", fill: "#998d84", stroke: "#5b4d45", strokeWidth: 1.6 },
        { d: "M0 16h96v8H0z", fill: "#6c6058", stroke: "#463a34", strokeWidth: 1.6 },
        { d: "M0 6h96", fill: "none", stroke: "#f1e7d8", strokeWidth: 1.2, opacity: 0.65 },
        { d: "M0 16h96", fill: "none", stroke: "#4a3d36", strokeWidth: 1.6, opacity: 0.9 },
        { d: "M0 2h12v4H0zM28 2h12v4H28zM56 2h12v4H56zM84 2h12v4H84z", fill: "#c8bdb2", stroke: "#5b4d45", strokeWidth: 1.1 },
        { d: "M0 10h14M18 10h14M36 10h14M54 10h14M72 10h14M84 10h12M12 6v10M32 6v10M50 6v10M68 6v10M86 6v10", fill: "none", stroke: "#6f625a", strokeWidth: 1.2, strokeLinecap: "round" },
        { d: "M0 8h96", fill: "none", stroke: "#f7f0e4", strokeWidth: 0.9, opacity: 0.5 },
      ],
    }),
  },
  {
    id: "wall-corner",
    name: "Угол стены",
    type: "Стена",
    layer: "wall",
    description: "Тонкий L-образный угол стены поверх пола.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "transparent",
      paths: [
        { d: "M0 0h100v18H0z", fill: "#d8cfc4", stroke: "#5b4d45", strokeWidth: 2 },
        { d: "M0 18h18v82H0z", fill: "#998d84", stroke: "#5b4d45", strokeWidth: 2 },
        { d: "M0 18h82v18H0z", fill: "#998d84", stroke: "#5b4d45", strokeWidth: 2 },
        { d: "M0 36h18v64H0z", fill: "#6c6058", stroke: "#463a34", strokeWidth: 2 },
        { d: "M18 18h64v18H18z", fill: "#6c6058", stroke: "#463a34", strokeWidth: 2 },
        { d: "M0 18h82", fill: "none", stroke: "#f1e7d8", strokeWidth: 2, opacity: 0.6 },
        { d: "M18 18v82", fill: "none", stroke: "#4a3d36", strokeWidth: 2.2, opacity: 0.85 },
        { d: "M0 36h18M0 62h18M26 26h18M52 26h18", fill: "none", stroke: "#6f625a", strokeWidth: 1.7, strokeLinecap: "round" },
      ],
    }),
  },
  {
    id: "diag-wall",
    name: "Диагональная стена",
    type: "Стена",
    layer: "wall",
    description: "Тонкая диагональная стена поверх пола.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "transparent",
      paths: [
        { d: "M8 78L76 10l12 12L20 90z", fill: "#a79c93", stroke: "#564a43", strokeWidth: 2 },
        { d: "M18 84L82 20", fill: "none", stroke: "#665851", strokeWidth: 1.5 },
      ],
    }),
  },
  {
    id: "inner-corner",
    name: "Внутренний угол",
    type: "Стена",
    layer: "wall",
    description: "Тонкий внутренний угол стены для ниш и вырезов.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "transparent",
      paths: [
        { d: "M6 16h58v14H6z", fill: "#a79c93", stroke: "#564a43", strokeWidth: 2 },
        { d: "M6 16h14v58H6z", fill: "#a79c93", stroke: "#564a43", strokeWidth: 2 },
        { d: "M50 30h14v44H50z", fill: "#a79c93", stroke: "#564a43", strokeWidth: 2 },
        { d: "M20 60h44v14H20z", fill: "#a79c93", stroke: "#564a43", strokeWidth: 2 },
      ],
    }),
  },
  {
    id: "stone-pillar",
    name: "Каменная колонна",
    type: "Опора",
    layer: "floor",
    description: "Опорная колонна для залов, храмов и больших подземных помещений.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "#847a72",
      paths: [
        { d: "M24 24h48v48H24z", fill: "#c6b7a4", stroke: "#5f5148", strokeWidth: 3 },
        { d: "M18 18h60v12H18zM18 66h60v12H18zM24 24l48 48M72 24L24 72", fill: "none", stroke: "#7b6a5e", strokeWidth: 2 },
      ],
    }),
  },
  {
    id: "stairs",
    name: "Лестница",
    type: "Переход",
    layer: "floor",
    description: "Стандартный тайл лестницы для смены уровня или входа в подземелье.",
    tileSize: "1x1",
    preview: createTileSvg({
      background: "#83776d",
      paths: [
        { d: "M16 78h64v10H16zM22 66h52v10H22zM28 54h40v10H28zM34 42h28v10H34zM40 30h16v10H40z", fill: "#d4c2ad", stroke: "#5f5147", strokeWidth: 2 },
      ],
    }),
  },
];

function syncLayoutState(event) {
  shell.classList.toggle("is-compact", event.matches);
}

function createTileSvg({ background, paths, viewBox = "0 0 96 96", width = 96, height = 96, radius = 14 }) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
      <rect width="${width}" height="${height}" rx="${radius}" fill="${background}" />
      ${paths
        .map(
          ({ d, fill, stroke, strokeWidth }) =>
            `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}" stroke-linejoin="round" stroke-linecap="round" />`
        )
        .join("")}
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createUploadAssetId(file) {
  return `upload:${file.name}:${file.size}:${file.lastModified}`;
}

function updateCanvasSelectionText(title, description) {
  canvasTitle.textContent = title;
  canvasDescription.textContent = description;
}

function getActiveAsset() {
  if (activeAssetSource === "stock") {
    return stockAssets.find((asset) => asset.id === activeAssetId) || null;
  }

  return uploadedTextures.find((texture) => texture.id === activeAssetId) || null;
}

function getAssetPreviewUrl(asset, source = activeAssetSource) {
  if (!asset) {
    return "";
  }

  return source === "stock" ? asset.preview : asset.url;
}

function getAssetLayer(asset) {
  if (!asset) {
    return "floor";
  }

  return asset.layer || "floor";
}

function getWallAssetById(assetId) {
  return stockAssets.find((asset) => asset.id === assetId && asset.layer === "wall") || null;
}

function createWallItemId(item) {
  if (item.kind === "brick-wall") {
    if (typeof item.row === "number" && typeof item.col === "number" && item.edge) {
      return `${item.kind}:${item.orientation}:${item.row}:${item.col}:${item.edge}`;
    }

    return `${item.kind}:${item.orientation}:${item.line}:${item.offset}`;
  }

  if (item.kind === "wall-corner" || item.kind === "inner-corner") {
    return `${item.kind}:${item.row}:${item.col}:${item.orientation}`;
  }

  return `${item.kind}:${item.row}:${item.col}:${item.orientation}`;
}

function getGridMetrics() {
  const rect = mapGrid.getBoundingClientRect();
  return {
    width: rect.width,
    height: rect.height,
    cellWidth: rect.width / gridColumns,
    cellHeight: rect.height / gridRows,
  };
}

function getGridGap() {
  const styles = window.getComputedStyle(mapGrid);
  const columnGap = Number.parseFloat(styles.columnGap || styles.gap || "0") || 0;
  const rowGap = Number.parseFloat(styles.rowGap || styles.gap || "0") || 0;
  return { columnGap, rowGap };
}

function getGridShellInnerWidth() {
  if (!mapGridShell) {
    return mapGrid.getBoundingClientRect().width || 0;
  }

  const shellStyles = window.getComputedStyle(mapGridShell);
  const horizontalPadding =
    (Number.parseFloat(shellStyles.paddingLeft || "0") || 0) +
    (Number.parseFloat(shellStyles.paddingRight || "0") || 0);

  return Math.max(0, mapGridShell.clientWidth - horizontalPadding);
}

function updateGridDimensions() {
  const availableWidth = getGridShellInnerWidth();
  const cellSize = gridColumns > 0 ? availableWidth / gridColumns : 0;

  mapGrid.style.setProperty("--grid-cell-size", `${cellSize}px`);
  mapGrid.style.gridTemplateColumns = `repeat(${gridColumns}, var(--grid-cell-size))`;
  mapGrid.style.gridTemplateRows = `repeat(${gridRows}, var(--grid-cell-size))`;
  mapGrid.style.width = `${availableWidth}px`;
  mapGrid.style.height = `${gridRows * cellSize}px`;
}

function getCellBounds(row, col) {
  if (typeof row !== "number" || typeof col !== "number") {
    return null;
  }

  const index = row * gridColumns + col;
  const cell = gridCells[index];
  if (!cell) {
    return null;
  }

  const gridRect = mapGrid.getBoundingClientRect();
  const cellRect = cell.getBoundingClientRect();

  return {
    left: cellRect.left - gridRect.left,
    top: cellRect.top - gridRect.top,
    width: cellRect.width,
    height: cellRect.height,
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function normalizeWallItem(item) {
  if (!item?.kind) {
    return null;
  }

  if (item.kind !== "brick-wall" || (typeof item.row === "number" && typeof item.col === "number" && item.edge)) {
    return item;
  }

  if (item.orientation === "h") {
    return {
      kind: item.kind,
      orientation: "h",
      row: clamp(item.line, 0, Math.max(gridRows - 1, 0)),
      col: clamp(item.offset, 0, Math.max(gridColumns - 1, 0)),
      edge: item.line >= gridRows ? "bottom" : "top",
    };
  }

  return {
    kind: item.kind,
    orientation: "v",
    row: clamp(item.offset, 0, Math.max(gridRows - 1, 0)),
    col: clamp(item.line, 0, Math.max(gridColumns - 1, 0)),
    edge: item.line >= gridColumns ? "right" : "left",
  };
}

function clearWalls() {
  wallItems.length = 0;
  renderWalls();
}

function findWallItemIndex(predicate) {
  return wallItems.findIndex(predicate);
}

function removeWallAtPlacement(placement) {
  if (!placement) {
    return false;
  }

  const index = findWallItemIndex((item) => {
    if (item.kind !== placement.kind) {
      return false;
    }

    if (item.kind === "brick-wall") {
      if (typeof item.row === "number" && typeof placement.row === "number") {
        return (
          item.orientation === placement.orientation &&
          item.row === placement.row &&
          item.col === placement.col &&
          item.edge === placement.edge
        );
      }

      return (
        item.orientation === placement.orientation &&
        item.line === placement.line &&
        item.offset === placement.offset
      );
    }

    return item.row === placement.row && item.col === placement.col && item.orientation === placement.orientation;
  });

  if (index === -1) {
    return false;
  }

  wallItems.splice(index, 1);
  renderWalls();
  scheduleStateSave();
  return true;
}

function upsertWallItem(placement) {
  if (!placement) {
    return;
  }

  const existingIndex = findWallItemIndex((item) => {
    if (item.kind !== placement.kind) {
      return false;
    }

    if (item.kind === "brick-wall") {
      if (typeof item.row === "number" && typeof placement.row === "number") {
        return (
          item.orientation === placement.orientation &&
          item.row === placement.row &&
          item.col === placement.col &&
          item.edge === placement.edge
        );
      }

      return (
        item.orientation === placement.orientation &&
        item.line === placement.line &&
        item.offset === placement.offset
      );
    }

    return item.row === placement.row && item.col === placement.col && item.orientation === placement.orientation;
  });

  if (existingIndex >= 0) {
    wallItems[existingIndex] = placement;
  } else {
    wallItems.push(placement);
  }

  renderWalls();
  scheduleStateSave();
}

function getCornerOrientation(localX, localY) {
  const isLeft = localX < 0.5;
  const isTop = localY < 0.5;

  if (isTop && isLeft) {
    return "tl";
  }

  if (isTop && !isLeft) {
    return "tr";
  }

  if (!isTop && isLeft) {
    return "bl";
  }

  return "br";
}

function getCornerPlacementOrientation(localX, localY, threshold = 0.2) {
  if (localX <= threshold && localY <= threshold) {
    return "tl";
  }

  if (localX >= 1 - threshold && localY <= threshold) {
    return "tr";
  }

  if (localX <= threshold && localY >= 1 - threshold) {
    return "bl";
  }

  if (localX >= 1 - threshold && localY >= 1 - threshold) {
    return "br";
  }

  return null;
}

function getNearestEdge(localX, localY) {
  const distances = [
    { edge: "top", value: localY },
    { edge: "right", value: 1 - localX },
    { edge: "bottom", value: 1 - localY },
    { edge: "left", value: localX },
  ];

  distances.sort((a, b) => a.value - b.value);
  return distances[0].edge;
}

function createWallPlacement(asset, row, col, localX, localY) {
  if (!asset || asset.layer !== "wall") {
    return null;
  }

  if (asset.id === "brick-wall") {
    const edge = getNearestEdge(localX, localY);
    if (edge === "top") {
      return { kind: asset.id, orientation: "h", row, col, edge };
    }

    if (edge === "bottom") {
      return { kind: asset.id, orientation: "h", row, col, edge };
    }

    if (edge === "left") {
      return { kind: asset.id, orientation: "v", row, col, edge };
    }

    return { kind: asset.id, orientation: "v", row, col, edge };
  }

  if (asset.id === "wall-corner") {
    const orientation = getCornerPlacementOrientation(localX, localY);
    if (!orientation) {
      return null;
    }

    return {
      kind: asset.id,
      row,
      col,
      orientation,
    };
  }

  if (asset.id === "inner-corner") {
    return {
      kind: asset.id,
      row,
      col,
      orientation: getCornerOrientation(localX, localY),
    };
  }

  return {
    kind: asset.id,
    row,
    col,
    orientation: localX > localY ? "slash" : "backslash",
  };
}

function createWallSegmentElement(item, metrics) {
  const asset = getWallAssetById(item.kind);
  if (!asset) {
    return null;
  }

  const segment = document.createElement("div");
  segment.className = "wall-segment";
  const assetCropScale = "108% 108%";

  const thickness = Math.max(8, Math.min(metrics.cellWidth, metrics.cellHeight) * 0.22);
  const straightHeight = Math.min(metrics.cellHeight, thickness);
  const straightWidth = Math.min(metrics.cellWidth, thickness);
  const { columnGap, rowGap } = getGridGap();

  if (item.kind === "brick-wall") {
    const sprite = document.createElement("div");
    sprite.className = "wall-segment__sprite";
    sprite.style.backgroundImage = `url("${asset.preview}")`;
    sprite.style.backgroundSize = assetCropScale;

    if (typeof item.row === "number" && typeof item.col === "number" && item.edge) {
      const cellBounds = getCellBounds(item.row, item.col);
      if (!cellBounds) {
        return null;
      }

      if (item.orientation === "h") {
        segment.classList.add("wall-segment--straight-h");
        const leftInset = item.col > 0 ? columnGap : 0;
        const rightInset = item.col < gridColumns - 1 ? columnGap : 0;
        segment.style.left = `${cellBounds.left - leftInset}px`;
        segment.style.top = `${cellBounds.top + (item.edge === "bottom" ? cellBounds.height - straightHeight : 0)}px`;
        segment.style.width = `${cellBounds.width + leftInset + rightInset}px`;
        segment.style.height = `${straightHeight}px`;
        sprite.style.inset = "0";
      } else {
        segment.classList.add("wall-segment--straight-v");
        segment.style.left = `${cellBounds.left + (item.edge === "right" ? cellBounds.width - straightWidth : 0)}px`;
        const topInset = item.row > 0 ? rowGap : 0;
        const bottomInset = item.row < gridRows - 1 ? rowGap : 0;
        segment.style.top = `${cellBounds.top - topInset}px`;
        segment.style.width = `${straightWidth}px`;
        segment.style.height = `${cellBounds.height + topInset + bottomInset}px`;
        sprite.style.width = `${cellBounds.height + topInset + bottomInset}px`;
        sprite.style.height = `${straightWidth}px`;
        sprite.style.left = `${(straightWidth - (cellBounds.height + topInset + bottomInset)) / 2}px`;
        sprite.style.top = `${((cellBounds.height + topInset + bottomInset) - straightWidth) / 2}px`;
        sprite.style.transform = "rotate(90deg)";
      }

      segment.appendChild(sprite);
      segment.dataset.wallId = createWallItemId(item);
      return segment;
    }

    if (item.orientation === "h") {
      segment.classList.add("wall-segment--straight-h");
      segment.style.left = `${item.offset * metrics.cellWidth}px`;
      segment.style.top = `${item.line * metrics.cellHeight - straightHeight / 2}px`;
      segment.style.width = `${metrics.cellWidth}px`;
      segment.style.height = `${straightHeight}px`;
      sprite.style.inset = "0";
    } else {
      segment.classList.add("wall-segment--straight-v");
      segment.style.left = `${item.line * metrics.cellWidth - straightWidth / 2}px`;
      segment.style.top = `${item.offset * metrics.cellHeight}px`;
      segment.style.width = `${straightWidth}px`;
      segment.style.height = `${metrics.cellHeight}px`;
      sprite.style.width = `${metrics.cellHeight}px`;
      sprite.style.height = `${straightWidth}px`;
      sprite.style.left = `${(straightWidth - metrics.cellHeight) / 2}px`;
      sprite.style.top = `${(metrics.cellHeight - straightWidth) / 2}px`;
      sprite.style.transform = "rotate(90deg)";
    }

    segment.appendChild(sprite);
    segment.dataset.wallId = createWallItemId(item);
    return segment;
  }

  segment.style.backgroundImage = `url("${asset.preview}")`;
  segment.style.backgroundSize = assetCropScale;

  if (item.kind === "diag-wall") {
    segment.style.backgroundImage = `url("${asset.preview}")`;
    const cellBounds = getCellBounds(item.row, item.col);
    if (!cellBounds) {
      return null;
    }

    segment.classList.add("wall-segment--diag");
    segment.style.left = `${cellBounds.left}px`;
    segment.style.top = `${cellBounds.top}px`;
    segment.style.width = `${cellBounds.width}px`;
    segment.style.height = `${cellBounds.height}px`;
    if (item.orientation === "slash") {
      segment.style.transform = "scaleX(-1)";
    }
    segment.dataset.wallId = createWallItemId(item);
    return segment;
  }

  const cellBounds = getCellBounds(item.row, item.col);
  if (!cellBounds) {
    return null;
  }

  segment.style.backgroundImage = `url("${asset.preview}")`;
  segment.classList.add(item.kind === "wall-corner" ? "wall-segment--corner" : "wall-segment--inner");

  if (item.kind === "wall-corner") {
    const cornerSize = Math.min(cellBounds.width, cellBounds.height) * 0.1;
    const cornerPositions = {
      tl: { left: cellBounds.left, top: cellBounds.top },
      tr: { left: cellBounds.left + cellBounds.width - cornerSize, top: cellBounds.top },
      bl: { left: cellBounds.left, top: cellBounds.top + cellBounds.height - cornerSize },
      br: { left: cellBounds.left + cellBounds.width - cornerSize, top: cellBounds.top + cellBounds.height - cornerSize },
    };
    const cornerPosition = cornerPositions[item.orientation] || cornerPositions.tl;

    segment.style.left = `${cornerPosition.left}px`;
    segment.style.top = `${cornerPosition.top}px`;
    segment.style.width = `${cornerSize}px`;
    segment.style.height = `${cornerSize}px`;
  } else {
    segment.style.left = `${cellBounds.left}px`;
    segment.style.top = `${cellBounds.top}px`;
    segment.style.width = `${cellBounds.width}px`;
    segment.style.height = `${cellBounds.height}px`;
  }

  const cornerTransforms = {
    tl: "",
    tr: "scaleX(-1)",
    bl: "scaleY(-1)",
    br: "scale(-1, -1)",
  };

  segment.style.transform = cornerTransforms[item.orientation] || "";
  segment.dataset.wallId = createWallItemId(item);
  return segment;
}

function renderWalls() {
  wallOverlay.replaceChildren();
  const metrics = getGridMetrics();

  wallItems.forEach((item) => {
    const segment = createWallSegmentElement(item, metrics);
    if (segment) {
      wallOverlay.appendChild(segment);
    }
  });
}

function scheduleStateSave() {
  if (isRestoringState) {
    return;
  }

  if (saveTimer) {
    window.clearTimeout(saveTimer);
  }

  saveTimer = window.setTimeout(() => {
    saveTimer = 0;
    saveAppState();
  }, 120);
}

function syncSelectionState() {
  document.querySelectorAll(".stock-card, .texture-card").forEach((card) => {
    const isActive =
      card.dataset.assetId === activeAssetId && card.dataset.assetSource === activeAssetSource;
    card.classList.toggle("is-active", isActive);
    card.setAttribute("aria-pressed", String(isActive));
  });
}

function applyAssetToCell(cell, asset, source = activeAssetSource) {
  if (!cell || !asset) {
    return;
  }

  const layer = getAssetLayer(asset);
  if (layer === "wall") {
    return;
  }

  cell.dataset.floorAssetId = source === "stock" ? asset.id : asset.id;
  cell.dataset.floorAssetSource = source;
  cell.style.setProperty("--floor-image", `url("${getAssetPreviewUrl(asset, source)}")`);
  cell.classList.add("is-filled");
  scheduleStateSave();
}

function clearCell(cell) {
  cell.dataset.floorAssetId = "";
  cell.dataset.floorAssetSource = "";
  cell.style.removeProperty("--floor-image");
  cell.classList.remove("is-filled");
  scheduleStateSave();
}

function clearCellFloor(cell) {
  cell.dataset.floorAssetId = "";
  cell.dataset.floorAssetSource = "";
  cell.style.removeProperty("--floor-image");
  cell.classList.remove("is-filled");
  scheduleStateSave();
}

function paintCell(cell, event) {
  if (!cell) {
    return;
  }

  const row = Number(cell.dataset.row);
  const col = Number(cell.dataset.col);
  const rect = cell.getBoundingClientRect();
  const localX = rect.width ? (event.clientX - rect.left) / rect.width : 0.5;
  const localY = rect.height ? (event.clientY - rect.top) / rect.height : 0.5;
  const asset = getActiveAsset();
  const layer = getAssetLayer(asset);

  if (activePaintMode === "erase") {
    if (layer === "wall") {
      const erasePlacement = createWallPlacement(asset, row, col, localX, localY);
      if (removeWallAtPlacement(erasePlacement)) {
        return;
      }
    }

    clearCellFloor(cell);
    return;
  }

  if (!asset) {
    return;
  }

  if (layer === "wall") {
    upsertWallItem(createWallPlacement(asset, row, col, localX, localY));
    return;
  }

  applyAssetToCell(cell, asset, activeAssetSource);
}

function handleCellPointerDown(event) {
  event.preventDefault();
  isPointerPainting = true;
  activePaintMode = event.button === 2 ? "erase" : "paint";
  paintCell(event.currentTarget, event);
}

function handleCellPointerEnter(event) {
  if (!isPointerPainting) {
    return;
  }

  paintCell(event.currentTarget, event);
}

function serializeGridState() {
  const cells = [];

  gridCells.forEach((cell) => {
    cells.push({
      row: Number(cell.dataset.row),
      col: Number(cell.dataset.col),
      floorAssetId: cell.dataset.floorAssetId || "",
      floorAssetSource: cell.dataset.floorAssetSource || "",
    });
  });

  return {
    columns: gridColumns,
    rows: gridRows,
    cells,
  };
}

function serializeWallState() {
  return wallItems.map((item) => ({ ...item }));
}

function getAssetForPlacement(assetId, assetSource) {
  if (!assetId || !assetSource) {
    return null;
  }

  if (assetSource === "stock") {
    return stockAssets.find((asset) => asset.id === assetId) || null;
  }

  return uploadedTextures.find((texture) => texture.id === assetId) || null;
}

function restoreGridState(savedState) {
  if (!savedState) {
    return;
  }

  savedState.cells.forEach((savedCell) => {
    if (savedCell.row >= gridRows || savedCell.col >= gridColumns) {
      return;
    }

    const index = savedCell.row * gridColumns + savedCell.col;
    const cell = gridCells[index];
    if (!cell) {
      return;
    }

    const floorAsset = getAssetForPlacement(savedCell.floorAssetId, savedCell.floorAssetSource);

    if (floorAsset) {
      applyAssetToCell(cell, floorAsset, savedCell.floorAssetSource);
    }
  });
}

function restoreWallState(savedWalls) {
  wallItems.length = 0;
  if (Array.isArray(savedWalls)) {
    savedWalls.forEach((item) => {
      const normalizedItem = normalizeWallItem(item);
      if (!normalizedItem) {
        return;
      }

      wallItems.push(normalizedItem);
    });
  }

  renderWalls();
}

function serializeUploadedTextures() {
  return uploadedTextures.map((texture) => ({
    id: texture.id,
    url: texture.url,
    file: {
      name: texture.file.name,
      size: texture.file.size,
      type: texture.file.type,
      lastModified: texture.file.lastModified,
    },
  }));
}

function exportAppState() {
  return {
    version: 1,
    gridColumns,
    gridRows,
    activeAssetId,
    activeAssetSource,
    grid: serializeGridState(),
    walls: serializeWallState(),
    uploadedTextures: serializeUploadedTextures(),
  };
}

function saveAppState() {
  try {
    window.localStorage.setItem(appStorageKey, JSON.stringify(exportAppState()));
  } catch (_error) {
    // Ignore storage quota and privacy mode issues.
  }
}

function loadSavedAppState() {
  try {
    const rawState = window.localStorage.getItem(appStorageKey);
    if (!rawState) {
      return null;
    }

    return JSON.parse(rawState);
  } catch (_error) {
    return null;
  }
}

function restoreUploadedTextures(savedTextures) {
  if (!Array.isArray(savedTextures)) {
    return;
  }

  uploadedTextures.length = 0;
  savedTextures.forEach((texture) => {
    if (!texture?.id || !texture?.url || !texture?.file?.name) {
      return;
    }

    uploadedTextures.push({
      id: texture.id,
      url: texture.url,
      file: {
        name: texture.file.name,
        size: texture.file.size || 0,
        type: texture.file.type || "image/png",
        lastModified: texture.file.lastModified || 0,
      },
    });
  });
}

function updateGridInputs() {
  gridWidthInput.value = String(gridColumns);
  gridHeightInput.value = String(gridRows);
}

function createStoredTextureRecord(file, dataUrl) {
  return {
    id: createUploadAssetId(file),
    url: dataUrl,
    file: {
      name: file.name,
      size: file.size,
      type: file.type,
      lastModified: file.lastModified,
    },
  };
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(String(reader.result)));
    reader.addEventListener("error", () => reject(reader.error));
    reader.readAsDataURL(file);
  });
}

function buildMapGrid(savedState = null) {
  updateGridDimensions();
  mapGrid.replaceChildren();
  gridCells.length = 0;

  for (let row = 0; row < gridRows; row += 1) {
    for (let col = 0; col < gridColumns; col += 1) {
      const cell = document.createElement("button");
      cell.className = "map-cell";
      cell.type = "button";
      cell.dataset.row = String(row);
      cell.dataset.col = String(col);
      cell.dataset.floorAssetId = "";
      cell.dataset.floorAssetSource = "";
      cell.setAttribute("aria-label", `Клетка ${col + 1}, ${row + 1}`);
      cell.addEventListener("pointerdown", handleCellPointerDown);
      cell.addEventListener("pointerenter", handleCellPointerEnter);
      cell.addEventListener("contextmenu", (event) => event.preventDefault());
      gridCells.push(cell);
      mapGrid.appendChild(cell);
    }
  }

  restoreGridState(savedState);
  renderWalls();
}

function clearMap() {
  gridCells.forEach((cell) => clearCell(cell));
  clearWalls();
  scheduleStateSave();
}

function fillMapWithActiveAsset() {
  const asset = getActiveAsset();
  if (!asset || getAssetLayer(asset) === "wall") {
    return;
  }

  gridCells.forEach((cell) => applyAssetToCell(cell, asset, activeAssetSource));
}

function resizeGrid(nextColumns, nextRows) {
  const normalizedColumns = Math.max(minGridSize, Math.min(maxGridSize, nextColumns));
  const normalizedRows = Math.max(minGridSize, Math.min(maxGridSize, nextRows));
  const savedState = serializeGridState();
  const savedWalls = serializeWallState();

  gridColumns = normalizedColumns;
  gridRows = normalizedRows;
  buildMapGrid(savedState);
  restoreWallState(savedWalls.filter((item) => {
    if (item.kind === "brick-wall") {
      if (typeof item.row === "number" && typeof item.col === "number") {
        return item.row < gridRows && item.col < gridColumns;
      }

      if (item.orientation === "h") {
        return item.line <= gridRows && item.offset < gridColumns;
      }

      return item.line <= gridColumns && item.offset < gridRows;
    }

    return item.row < gridRows && item.col < gridColumns;
  }));
  updateGridInputs();
  scheduleStateSave();
}

function handleGridSizeSubmit(event) {
  event.preventDefault();

  const nextColumns = Number.parseInt(gridWidthInput.value, 10);
  const nextRows = Number.parseInt(gridHeightInput.value, 10);
  if (Number.isNaN(nextColumns) || Number.isNaN(nextRows)) {
    updateGridInputs();
    return;
  }

  resizeGrid(nextColumns, nextRows);
}

function createTextureCard(texture) {
  const button = document.createElement("button");
  button.className = "texture-card";
  button.type = "button";
  button.dataset.assetId = texture.id;
  button.dataset.assetSource = "upload";
  button.setAttribute("aria-pressed", "false");

  const preview = document.createElement("div");
  preview.className = "texture-card__preview";

  const image = document.createElement("img");
  image.className = "texture-card__image";
  image.src = texture.url;
  image.alt = texture.file.name;
  preview.appendChild(image);

  const meta = document.createElement("div");
  meta.className = "texture-card__meta";

  const name = document.createElement("p");
  name.className = "texture-card__name";
  name.textContent = texture.file.name;

  const details = document.createElement("p");
  details.className = "texture-card__details";
  const sizeKb = Math.max(1, Math.round(texture.file.size / 1024));
  details.textContent = `${sizeKb} KB · Пользовательская`;

  meta.append(name, details);
  button.append(preview, meta);
  button.addEventListener("click", () => {
    activeAssetSource = "upload";
    activeAssetId = texture.id;
    updateCanvasSelectionText(
      texture.file.name,
      "Пользовательская текстура выбрана. Рисуйте ею по сетке так же, как встроенными тайлами."
    );
    syncSelectionState();
    scheduleStateSave();
  });

  return button;
}

function createStockCard(asset) {
  const button = document.createElement("button");
  button.className = "stock-card";
  button.type = "button";
  button.dataset.assetId = asset.id;
  button.dataset.assetSource = "stock";
  button.setAttribute("aria-pressed", "false");

  const preview = document.createElement("div");
  preview.className = "stock-card__preview";

  const image = document.createElement("img");
  image.className = "stock-card__image";
  image.src = asset.preview;
  image.alt = asset.name;
  preview.appendChild(image);

  const meta = document.createElement("div");
  meta.className = "stock-card__meta";

  const topRow = document.createElement("div");
  topRow.className = "stock-card__topline";

  const type = document.createElement("span");
  type.className = "stock-card__type";
  type.textContent = asset.type;

  const size = document.createElement("span");
  size.className = "stock-card__size";
  size.textContent = asset.tileSize;

  topRow.append(type, size);

  const name = document.createElement("p");
  name.className = "stock-card__name";
  name.textContent = asset.name;

  const description = document.createElement("p");
  description.className = "stock-card__description";
  description.textContent = asset.description;

  meta.append(topRow, name, description);
  button.append(preview, meta);
  button.addEventListener("click", () => {
    activeAssetSource = "stock";
    activeAssetId = asset.id;
    updateCanvasSelectionText(asset.name, asset.description);
    syncSelectionState();
    scheduleStateSave();
  });

  return button;
}

function renderStockAssets() {
  stockGrid.replaceChildren();
  stockAssets.forEach((asset) => {
    stockGrid.appendChild(createStockCard(asset));
  });
}

function renderUploadedTextures() {
  textureGrid.replaceChildren();

  uploadedTextures.forEach((texture) => {
    textureGrid.appendChild(createTextureCard(texture));
  });

  userTexturesSection.hidden = uploadedTextures.length === 0;
  syncSelectionState();
}

async function handleTextureUpload(event) {
  const files = Array.from(event.target.files || []).filter((file) => file.type.startsWith("image/"));
  if (!files.length) {
    return;
  }

  const newTextures = await Promise.all(files.map(async (file) => {
    const textureId = createUploadAssetId(file);
    const alreadyAdded = uploadedTextures.some((texture) => texture.id === textureId);
    if (alreadyAdded) {
      return null;
    }

    const dataUrl = await readFileAsDataUrl(file);
    return createStoredTextureRecord(file, dataUrl);
  }));

  newTextures.filter(Boolean).forEach((texture) => {
    uploadedTextures.push(texture);
  });

  renderUploadedTextures();
  scheduleStateSave();
  event.target.value = "";
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function rectsOverlap(first, second) {
  return !(
    first.right <= second.left ||
    first.left >= second.right ||
    first.bottom <= second.top ||
    first.top >= second.bottom
  );
}

function getPlacementScore(candidate, targetRect, viewportWidth, viewportHeight, margin) {
  const candidateRect = {
    left: candidate.left,
    top: candidate.top,
    right: candidate.left + candidate.width,
    bottom: candidate.top + candidate.height,
  };
  const viewportRect = {
    left: margin,
    top: margin,
    right: viewportWidth - margin,
    bottom: viewportHeight - margin,
  };

  const visibleWidth = Math.max(
    0,
    Math.min(candidateRect.right, viewportRect.right) - Math.max(candidateRect.left, viewportRect.left)
  );
  const visibleHeight = Math.max(
    0,
    Math.min(candidateRect.bottom, viewportRect.bottom) - Math.max(candidateRect.top, viewportRect.top)
  );
  const visibleArea = visibleWidth * visibleHeight;
  const totalArea = candidate.width * candidate.height;
  const overflowPenalty = totalArea - visibleArea;
  const overlapPenalty = rectsOverlap(candidateRect, targetRect) ? totalArea * 2 : 0;
  const distancePenalty =
    Math.abs(candidate.centerX - (targetRect.left + targetRect.width / 2)) +
    Math.abs(candidate.centerY - (targetRect.top + targetRect.height / 2));

  return overflowPenalty + overlapPenalty + distancePenalty;
}

function placeTourCard(targetRect) {
  const gap = 28;
  const margin = 16;
  const cardRect = tourCard.getBoundingClientRect();
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const width = cardRect.width;
  const height = cardRect.height;

  const placements = [
    {
      side: "right",
      left: targetRect.right + gap,
      top: clamp(targetRect.top + (targetRect.height - height) / 2, margin, viewportHeight - height - margin),
    },
    {
      side: "left",
      left: targetRect.left - width - gap,
      top: clamp(targetRect.top + (targetRect.height - height) / 2, margin, viewportHeight - height - margin),
    },
    {
      side: "bottom",
      left: clamp(targetRect.left + (targetRect.width - width) / 2, margin, viewportWidth - width - margin),
      top: targetRect.bottom + gap,
    },
    {
      side: "top",
      left: clamp(targetRect.left + (targetRect.width - width) / 2, margin, viewportWidth - width - margin),
      top: targetRect.top - height - gap,
    },
  ].map((candidate) => ({
    ...candidate,
    width,
    height,
    centerX: candidate.left + width / 2,
    centerY: candidate.top + height / 2,
  }));

  const bestPlacement = placements.reduce((best, candidate) => {
    const candidateScore = getPlacementScore(candidate, targetRect, viewportWidth, viewportHeight, margin);
    if (!best || candidateScore < best.score) {
      return { ...candidate, score: candidateScore };
    }
    return best;
  }, null);

  const finalLeft = clamp(bestPlacement.left, margin, viewportWidth - width - margin);
  const finalTop = clamp(bestPlacement.top, margin, viewportHeight - height - margin);

  tourCard.dataset.side = bestPlacement.side;
  tourCard.style.left = `${finalLeft + scrollX}px`;
  tourCard.style.top = `${finalTop + scrollY}px`;
}

function drawConnector(targetRect) {
  const cardRect = tourCard.getBoundingClientRect();
  const pageWidth = Math.max(
    document.documentElement.scrollWidth,
    document.documentElement.clientWidth
  );
  const pageHeight = Math.max(
    document.documentElement.scrollHeight,
    document.documentElement.clientHeight
  );
  const startX = (cardRect.left > targetRect.right ? cardRect.left : cardRect.right) + window.scrollX;
  const startY = cardRect.top + cardRect.height / 2 + window.scrollY;
  const endX = targetRect.left + targetRect.width / 2 + window.scrollX;
  const endY = targetRect.top + targetRect.height / 2 + window.scrollY;
  const curve = Math.max(40, Math.abs(endX - startX) * 0.35);

  tourPath.ownerSVGElement.setAttribute("viewBox", `0 0 ${pageWidth} ${pageHeight}`);
  tourPath.setAttribute(
    "d",
    `M ${startX} ${startY} C ${startX + (startX < endX ? curve : -curve)} ${startY}, ${endX + (startX < endX ? -curve : curve)} ${endY}, ${endX} ${endY}`
  );
}

function renderTourStep() {
  const step = tourSteps[activeTourIndex];
  const target = document.querySelector(step.selector);
  if (!target) {
    return;
  }

  activeTourTarget?.classList.remove("tour-target");
  activeTourTarget = target;
  activeTourTarget.classList.add("tour-target");

  target.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });

  tourTitle.textContent = step.title;
  tourCopy.textContent = step.text;
  tourProgress.textContent = `${activeTourIndex + 1} / ${tourSteps.length}`;
  scheduleTourRender();

  document.querySelector('[data-tour-action="prev"]').disabled = activeTourIndex === 0;
  document.querySelector('[data-tour-action="next"]').textContent =
    activeTourIndex === tourSteps.length - 1 ? "Завершить" : "Далее";
}

function scheduleTourRender() {
  if (activeTourIndex < 0 || !activeTourTarget) {
    return;
  }

  if (tourRenderFrame) {
    window.cancelAnimationFrame(tourRenderFrame);
  }

  tourRenderFrame = window.requestAnimationFrame(() => {
    tourRenderFrame = 0;
    const targetRect = activeTourTarget.getBoundingClientRect();
    placeTourCard(targetRect);
    drawConnector(targetRect);
  });
}

function closeTour() {
  if (tourRenderFrame) {
    window.cancelAnimationFrame(tourRenderFrame);
    tourRenderFrame = 0;
  }

  activeTourTarget?.classList.remove("tour-target");
  activeTourTarget = null;
  activeTourIndex = -1;
  document.body.classList.remove("tour-active");
  tourLayer.hidden = true;
  tourLayer.setAttribute("aria-hidden", "true");
}

function openTour(startIndex = 0) {
  activeTourIndex = startIndex;
  document.body.classList.add("tour-active");
  tourLayer.hidden = false;
  tourLayer.setAttribute("aria-hidden", "false");
  renderTourStep();

  try {
    window.localStorage.setItem("dnd-map-forge-tour-seen", "true");
  } catch (_error) {
    // Ignore storage issues and keep the tour functional.
  }
}

function stepTour(direction) {
  if (direction > 0 && activeTourIndex === tourSteps.length - 1) {
    closeTour();
    return;
  }

  activeTourIndex += direction;
  activeTourIndex = Math.max(0, Math.min(activeTourIndex, tourSteps.length - 1));
  renderTourStep();
}

syncLayoutState(compactQuery);
compactQuery.addEventListener("change", syncLayoutState);

toggles.forEach((button) => {
  button.addEventListener("click", () => {
    const group = button.classList.contains("tool-card")
      ? document.querySelectorAll(".tool-card")
      : document.querySelectorAll(".toolbar-button");

    group.forEach((item) => item.classList.remove("is-active"));
    button.classList.add("is-active");
  });
});

tourStartButton.addEventListener("click", () => openTour(0));

tourActions.forEach((button) => {
  button.addEventListener("click", () => {
    const action = button.dataset.tourAction;
    if (action === "close") {
      closeTour();
      return;
    }

    if (action === "prev") {
      stepTour(-1);
      return;
    }

    stepTour(1);
  });
});

tourBackdrop.addEventListener("click", closeTour);

window.addEventListener("resize", () => {
  updateGridDimensions();
  if (activeTourIndex >= 0) {
    scheduleTourRender();
  }

  renderWalls();
});

window.addEventListener("scroll", () => {
  if (activeTourIndex >= 0) {
    scheduleTourRender();
  }
}, { passive: true });

window.addEventListener("keydown", (event) => {
  if (activeTourIndex < 0) {
    return;
  }

  if (event.key === "Escape") {
    closeTour();
  }

  if (event.key === "ArrowRight" || event.key === "Enter") {
    stepTour(1);
  }

  if (event.key === "ArrowLeft") {
    stepTour(-1);
  }
});

window.addEventListener("pointerup", () => {
  isPointerPainting = false;
  activePaintMode = "paint";
});

window.addEventListener("pointercancel", () => {
  isPointerPainting = false;
  activePaintMode = "paint";
});

try {
  if (!window.localStorage.getItem("dnd-map-forge-tour-seen")) {
    window.addEventListener("load", () => {
      window.setTimeout(() => openTour(0), 500);
    }, { once: true });
  }
} catch (_error) {
  window.addEventListener("load", () => {
    window.setTimeout(() => openTour(0), 500);
  }, { once: true });
}

const savedAppState = loadSavedAppState();

if (savedAppState?.gridColumns) {
  gridColumns = Math.max(minGridSize, Math.min(maxGridSize, savedAppState.gridColumns));
}

if (savedAppState?.gridRows) {
  gridRows = Math.max(minGridSize, Math.min(maxGridSize, savedAppState.gridRows));
}

restoreUploadedTextures(savedAppState?.uploadedTextures);
renderStockAssets();
renderUploadedTextures();
isRestoringState = true;
buildMapGrid(savedAppState?.grid || null);
restoreWallState(savedAppState?.walls);
isRestoringState = false;

activeAssetId = savedAppState?.activeAssetId || stockAssets[0].id;
activeAssetSource = savedAppState?.activeAssetSource || "stock";

if (!getActiveAsset()) {
  activeAssetId = stockAssets[0].id;
  activeAssetSource = "stock";
}

const initialAsset = getActiveAsset() || stockAssets[0];
if (activeAssetSource === "upload") {
  updateCanvasSelectionText(
    initialAsset.file.name,
    "Пользовательская текстура выбрана. Рисуйте ею по сетке так же, как встроенными тайлами."
  );
} else {
  updateCanvasSelectionText(initialAsset.name, initialAsset.description);
}

syncSelectionState();
updateGridInputs();

if (!savedAppState?.grid) {
  fillMapWithActiveAsset();
}

textureUploadInput.addEventListener("change", handleTextureUpload);
clearMapButton.addEventListener("click", clearMap);
fillFloorButton.addEventListener("click", fillMapWithActiveAsset);
gridSizeForm.addEventListener("submit", handleGridSizeSubmit);
