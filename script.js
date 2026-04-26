const STORAGE_KEY = "subscription-budget-poc-v1";

const presets = {
  standard: {
    label: "標準バランス",
    weights: {
      "食費": 28,
      "交通費": 12,
      "日用品・雑費": 14,
      "娯楽・趣味": 14,
      "衣服・美容": 10,
      "医療・健康": 8,
      "自己投資・教育": 8,
      "貯金上乗せ": 16,
    },
  },
  foodHeavy: {
    label: "食費重視",
    weights: {
      "食費": 34,
      "交通費": 11,
      "日用品・雑費": 13,
      "娯楽・趣味": 10,
      "衣服・美容": 8,
      "医療・健康": 8,
      "自己投資・教育": 7,
      "貯金上乗せ": 9,
    },
  },
  savings: {
    label: "節約・貯蓄重視",
    weights: {
      "食費": 24,
      "交通費": 11,
      "日用品・雑費": 12,
      "娯楽・趣味": 8,
      "衣服・美容": 7,
      "医療・健康": 8,
      "自己投資・教育": 8,
      "貯金上乗せ": 22,
    },
  },
};

const defaultState = {
  month: getMonthOptions()[0]?.value ?? "",
  income: 300000,
  savings: 30000,
  preset: "standard",
  priorities: [
    { id: crypto.randomUUID(), name: "ChatGPT Plus", amount: 3000 },
    { id: crypto.randomUUID(), name: "Claude Pro", amount: 3000 },
    { id: crypto.randomUUID(), name: "Spotify Premium", amount: 980 },
  ],
  fixedCosts: [
    { id: crypto.randomUUID(), name: "家賃", amount: 80000 },
    { id: crypto.randomUUID(), name: "通信費", amount: 6000 },
    { id: crypto.randomUUID(), name: "電気・ガス・水道", amount: 10000 },
    { id: crypto.randomUUID(), name: "保険", amount: 8000 },
  ],
  categories: [
    { id: crypto.randomUUID(), name: "食費", note: "自炊と外食を含む", weight: 28, limit: 60000 },
    { id: crypto.randomUUID(), name: "交通費", note: "通勤、移動、ガソリン", weight: 12, limit: 25000 },
    { id: crypto.randomUUID(), name: "日用品・雑費", note: "消耗品、雑貨、細かな支出", weight: 14, limit: 22000 },
    { id: crypto.randomUUID(), name: "娯楽・趣味", note: "レジャー、趣味、交際を含む", weight: 14, limit: 32000 },
    { id: crypto.randomUUID(), name: "衣服・美容", note: "服、理美容、ケア用品", weight: 10, limit: 18000 },
    { id: crypto.randomUUID(), name: "医療・健康", note: "通院、薬、フィットネス", weight: 8, limit: 16000 },
    { id: crypto.randomUUID(), name: "自己投資・教育", note: "学習、書籍、講座", weight: 8, limit: 18000 },
    { id: crypto.randomUUID(), name: "貯金上乗せ", note: "余力があるときの追加積立", weight: 16, limit: 50000 },
  ],
  history: [
    { month: "2026-01", income: 300000, priorities: 6400, fixed: 102000, savings: 25000, free: 166600 },
    { month: "2026-02", income: 302000, priorities: 6500, fixed: 103000, savings: 25000, free: 167500 },
    { month: "2026-03", income: 305000, priorities: 6980, fixed: 104000, savings: 28000, free: 166020 },
  ],
};

let state = loadState();

const elements = {
  monthSelect: document.querySelector("#targetMonth"),
  incomeInput: document.querySelector("#incomeInput"),
  savingsInput: document.querySelector("#savingsInput"),
  presetSelect: document.querySelector("#presetSelect"),
  priorityList: document.querySelector("#priorityList"),
  fixedList: document.querySelector("#fixedList"),
  categoriesList: document.querySelector("#categoriesList"),
  addPriorityButton: document.querySelector("#addPriorityButton"),
  addFixedButton: document.querySelector("#addFixedButton"),
  discretionaryAmount: document.querySelector("#discretionaryAmount"),
  allocationMessage: document.querySelector("#allocationMessage"),
  priorityTotal: document.querySelector("#priorityTotal"),
  fixedTotal: document.querySelector("#fixedTotal"),
  savingsTotal: document.querySelector("#savingsTotal"),
  bufferRate: document.querySelector("#bufferRate"),
  metricBars: document.querySelector("#metricBars"),
  allocationTableBody: document.querySelector("#allocationTableBody"),
  historyChart: document.querySelector("#historyChart"),
  historyLegend: document.querySelector("#historyLegend"),
  saveSnapshotButton: document.querySelector("#saveSnapshotButton"),
  itemRowTemplate: document.querySelector("#itemRowTemplate"),
  categoryRowTemplate: document.querySelector("#categoryRowTemplate"),
};

init();

function init() {
  renderMonthOptions();
  renderPresetOptions();
  bindTopLevelEvents();
  render();
}

function bindTopLevelEvents() {
  elements.incomeInput.addEventListener("input", (event) => {
    state.income = numberValue(event.target.value);
    persistAndRender();
  });

  elements.savingsInput.addEventListener("input", (event) => {
    state.savings = numberValue(event.target.value);
    persistAndRender();
  });

  elements.monthSelect.addEventListener("change", (event) => {
    state.month = event.target.value;
    persistAndRender();
  });

  elements.presetSelect.addEventListener("change", (event) => {
    applyPreset(event.target.value);
    persistAndRender();
  });

  elements.addPriorityButton.addEventListener("click", () => {
    state.priorities.push({ id: crypto.randomUUID(), name: "新しい優先支出", amount: 0 });
    persistAndRender();
  });

  elements.addFixedButton.addEventListener("click", () => {
    state.fixedCosts.push({ id: crypto.randomUUID(), name: "新しい固定費", amount: 0 });
    persistAndRender();
  });

  elements.saveSnapshotButton.addEventListener("click", () => {
    const result = calculateBudget(state);
    const withoutCurrentMonth = state.history.filter((entry) => entry.month !== state.month);
    withoutCurrentMonth.push({
      month: state.month,
      income: state.income,
      priorities: result.priorityTotal,
      fixed: result.fixedTotal,
      savings: state.savings,
      free: result.discretionary,
    });
    state.history = withoutCurrentMonth.sort((a, b) => a.month.localeCompare(b.month));
    persistAndRender();
  });
}

function render() {
  elements.monthSelect.value = state.month;
  elements.incomeInput.value = state.income;
  elements.savingsInput.value = state.savings;
  elements.presetSelect.value = state.preset;

  renderItemList(elements.priorityList, state.priorities, "priorities");
  renderItemList(elements.fixedList, state.fixedCosts, "fixedCosts");
  renderCategories();

  const result = calculateBudget(state);

  elements.discretionaryAmount.textContent = formatCurrency(result.discretionary);
  elements.priorityTotal.textContent = formatCurrency(result.priorityTotal);
  elements.fixedTotal.textContent = formatCurrency(result.fixedTotal);
  elements.savingsTotal.textContent = formatCurrency(state.savings);
  elements.bufferRate.textContent = `${ratio(result.discretionary, state.income)}%`;
  elements.allocationMessage.textContent =
    result.discretionary >= 0
      ? "優先支出、固定費、先取り貯金を差し引いた後の残額です。"
      : `現在 ${formatCurrency(Math.abs(result.discretionary))} の予算超過です。優先度の低いカテゴリや上限を見直してください。`;

  renderMetrics(result);
  renderAllocationTable(result);
  renderHistoryChart();
}

function renderMonthOptions() {
  const options = getMonthOptions();
  elements.monthSelect.innerHTML = options
    .map((option) => `<option value="${option.value}">${option.label}</option>`)
    .join("");

  if (!options.some((option) => option.value === state.month)) {
    state.month = options[0].value;
  }
}

function renderPresetOptions() {
  elements.presetSelect.innerHTML = Object.entries(presets)
    .map(([key, preset]) => `<option value="${key}">${preset.label}</option>`)
    .join("");
}

function renderItemList(container, items, collectionKey) {
  container.innerHTML = "";

  items.forEach((item) => {
    const fragment = elements.itemRowTemplate.content.cloneNode(true);
    const row = fragment.querySelector(".item-row");
    const nameInput = fragment.querySelector(".item-name");
    const amountInput = fragment.querySelector(".item-amount");
    const removeButton = fragment.querySelector(".remove-button");

    nameInput.value = item.name;
    amountInput.value = item.amount;

    nameInput.addEventListener("input", (event) => {
      item.name = event.target.value;
      persistState();
    });

    amountInput.addEventListener("input", (event) => {
      item.amount = numberValue(event.target.value);
      persistAndRender();
    });

    removeButton.addEventListener("click", () => {
      state[collectionKey] = state[collectionKey].filter((entry) => entry.id !== item.id);
      persistAndRender();
    });

    container.appendChild(row);
  });
}

function renderCategories() {
  elements.categoriesList.innerHTML = "";

  state.categories.forEach((category) => {
    const fragment = elements.categoryRowTemplate.content.cloneNode(true);
    const name = fragment.querySelector(".category-name");
    const note = fragment.querySelector(".category-note");
    const weightInput = fragment.querySelector(".category-weight");
    const weightValue = fragment.querySelector(".weight-value");
    const limitInput = fragment.querySelector(".category-limit");

    name.textContent = category.name;
    note.textContent = category.note;
    weightInput.value = category.weight;
    weightValue.textContent = category.weight;
    limitInput.value = category.limit;

    weightInput.addEventListener("input", (event) => {
      category.weight = numberValue(event.target.value);
      weightValue.textContent = category.weight;
      persistAndRender();
    });

    limitInput.addEventListener("input", (event) => {
      category.limit = numberValue(event.target.value);
      persistAndRender();
    });

    elements.categoriesList.appendChild(fragment);
  });
}

function renderMetrics(result) {
  const metrics = [
    { label: "固定費率", value: ratio(result.fixedTotal, state.income) },
    { label: "優先支出率", value: ratio(result.priorityTotal, state.income) },
    { label: "貯金率", value: ratio(state.savings, state.income) },
    { label: "自由予算率", value: ratio(result.discretionary, state.income) },
  ];

  elements.metricBars.innerHTML = metrics
    .map(
      (metric) => `
        <div class="metric-row">
          <p>${metric.label}</p>
          <div class="track"><div class="fill" style="width:${Math.max(0, Math.min(metric.value, 100))}%"></div></div>
          <strong>${metric.value}%</strong>
        </div>
      `
    )
    .join("");
}

function renderAllocationTable(result) {
  elements.allocationTableBody.innerHTML = result.categories
    .map((category) => {
      const ratioValue = ratio(category.allocated, Math.max(result.discretionary, 1));
      const limitUsage = category.limit > 0 ? category.allocated / category.limit : 0;
      const statusClass = limitUsage > 1 ? "over" : limitUsage > 0.85 ? "near" : "ok";
      const statusText = limitUsage > 1 ? "上限超過" : limitUsage > 0.85 ? "上限接近" : "余裕あり";

      return `
        <tr>
          <td>${category.name}</td>
          <td>${formatCurrency(category.allocated)}</td>
          <td>${formatCurrency(category.limit)}</td>
          <td><span class="ratio-chip">${ratioValue}%</span></td>
          <td><span class="status-chip ${statusClass}">${statusText}</span></td>
          <td class="memo">${category.memo}</td>
        </tr>
      `;
    })
    .join("");
}

function renderHistoryChart() {
  const history = [...state.history].sort((a, b) => a.month.localeCompare(b.month));
  if (!history.some((entry) => entry.month === state.month)) {
    const result = calculateBudget(state);
    history.push({
      month: state.month,
      income: state.income,
      priorities: result.priorityTotal,
      fixed: result.fixedTotal,
      savings: state.savings,
      free: result.discretionary,
    });
  }

  const width = 640;
  const height = 220;
  const padding = { top: 24, right: 24, bottom: 34, left: 38 };
  const values = history.flatMap((entry) => [entry.fixed, entry.priorities, Math.max(entry.free, 0)]);
  const maxValue = Math.max(...values, 1);
  const innerWidth = width - padding.left - padding.right;
  const innerHeight = height - padding.top - padding.bottom;

  const x = (index) =>
    padding.left + (history.length === 1 ? innerWidth / 2 : (innerWidth / (history.length - 1)) * index);
  const y = (value) => padding.top + innerHeight - (value / maxValue) * innerHeight;

  const freePath = history.map((entry, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(Math.max(entry.free, 0))}`).join(" ");
  const fixedPath = history.map((entry, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(entry.fixed)}`).join(" ");
  const priorityPath = history.map((entry, index) => `${index === 0 ? "M" : "L"} ${x(index)} ${y(entry.priorities)}`).join(" ");

  const axis = `
    <line x1="${padding.left}" y1="${padding.top}" x2="${padding.left}" y2="${height - padding.bottom}" stroke="rgba(94, 118, 72, 0.25)" />
    <line x1="${padding.left}" y1="${height - padding.bottom}" x2="${width - padding.right}" y2="${height - padding.bottom}" stroke="rgba(94, 118, 72, 0.25)" />
  `;

  const ticks = history
    .map(
      (entry, index) => `
        <text x="${x(index)}" y="${height - 12}" text-anchor="middle" fill="#66745c" font-size="12">${entry.month.slice(5)}月</text>
      `
    )
    .join("");

  const points = history
    .map(
      (entry, index) => `
        <circle cx="${x(index)}" cy="${y(Math.max(entry.free, 0))}" r="4" fill="#4f9a42" />
        <circle cx="${x(index)}" cy="${y(entry.fixed)}" r="4" fill="#7d8f63" />
        <circle cx="${x(index)}" cy="${y(entry.priorities)}" r="4" fill="#d4a144" />
      `
    )
    .join("");

  elements.historyChart.innerHTML = `
    ${axis}
    <path d="${fixedPath}" fill="none" stroke="#7d8f63" stroke-width="3" stroke-linecap="round" />
    <path d="${priorityPath}" fill="none" stroke="#d4a144" stroke-width="3" stroke-linecap="round" />
    <path d="${freePath}" fill="none" stroke="#4f9a42" stroke-width="4" stroke-linecap="round" />
    ${points}
    ${ticks}
  `;

  elements.historyLegend.innerHTML = `
    <span class="free">自由予算</span>
    <span class="fixed">固定費</span>
    <span class="priority">優先支出</span>
  `;
}

function applyPreset(presetKey) {
  state.preset = presetKey;
  const selected = presets[presetKey];
  if (!selected) return;

  state.categories = state.categories.map((category) => ({
    ...category,
    weight: selected.weights[category.name] ?? category.weight,
  }));
}

function calculateBudget(currentState) {
  const priorityTotal = sumAmounts(currentState.priorities);
  const fixedTotal = sumAmounts(currentState.fixedCosts);
  const discretionary = currentState.income - priorityTotal - fixedTotal - currentState.savings;

  const categories = allocateByWeight(currentState.categories, discretionary);

  return {
    priorityTotal,
    fixedTotal,
    discretionary,
    categories,
  };
}

function allocateByWeight(categories, discretionary) {
  if (discretionary <= 0) {
    return categories.map((category) => ({
      ...category,
      allocated: 0,
      memo: "残額が不足しているため、配分前に固定費か優先支出の見直しが必要です。",
    }));
  }

  const working = categories.map((category) => ({
    ...category,
    allocated: 0,
    remainingWeight: category.weight,
  }));

  let remainingBudget = discretionary;
  let unlocked = working.filter((category) => category.limit > 0);

  while (remainingBudget > 0 && unlocked.length > 0) {
    const totalWeight = unlocked.reduce((sum, category) => sum + category.remainingWeight, 0);
    if (totalWeight <= 0) break;

    let distributedThisRound = 0;

    unlocked.forEach((category) => {
      const share = (remainingBudget * category.remainingWeight) / totalWeight;
      const capacity = Math.max(category.limit - category.allocated, 0);
      const allocation = Math.min(share, capacity);
      category.allocated += allocation;
      distributedThisRound += allocation;
    });

    remainingBudget -= distributedThisRound;
    unlocked = unlocked.filter((category) => category.allocated < category.limit - 1);

    if (distributedThisRound < 1) break;
  }

  if (remainingBudget > 0) {
    const fallback = working.find((category) => category.name === "貯金上乗せ") || working[0];
    fallback.allocated += remainingBudget;
  }

  return working.map((category) => {
    const usage = category.limit > 0 ? category.allocated / category.limit : 0;
    const memo =
      usage > 1
        ? "上限を超過しています。上限を引き上げるか、他カテゴリの比重を下げてください。"
        : usage > 0.85
          ? "上限に近い配分です。実績を見ながら月中で調整する前提です。"
          : "現在の上限内で収まる想定です。";

    return {
      ...category,
      allocated: Math.round(category.allocated),
      memo,
    };
  });
}

function persistAndRender() {
  persistState();
  render();
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(defaultState),
      ...parsed,
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function sumAmounts(items) {
  return items.reduce((sum, item) => sum + numberValue(item.amount), 0);
}

function numberValue(value) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : 0;
}

function ratio(value, base) {
  if (!base || base <= 0) return 0;
  return Math.round((value / base) * 1000) / 10;
}

function formatCurrency(value) {
  return `${Math.round(value).toLocaleString("ja-JP")}円`;
}

function getMonthOptions() {
  const now = new Date();
  const options = [];

  for (let offset = -2; offset <= 3; offset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    options.push({
      value: `${year}-${month}`,
      label: `${year}年${Number(month)}月`,
    });
  }

  return options;
}
