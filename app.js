/* ===========================
   Clories — Calorie Tracker App
   Pure Vanilla JS · localStorage
   =========================== */

(() => {
  'use strict';

  // ——————————————— Constants ———————————————
  const STORAGE_KEYS = {
    ENTRIES: 'clories_entries',
    SETTINGS: 'clories_settings',
  };

  const DEFAULT_SETTINGS = {
    calorieGoal: 2000,
    proteinGoal: 150,
    carbsGoal: 250,
    fatGoal: 65,
  };

  const MEALS = ['breakfast', 'lunch', 'dinner', 'snacks'];

  // ——————————————— State ———————————————
  let currentDate = todayStr();
  let settings = loadSettings();

  // ——————————————— DOM refs ———————————————
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

  const dom = {
    splash: $('#splash-overlay'),
    app: $('#app'),
    // Header
    btnHistory: $('#btn-history'),
    btnSettings: $('#btn-settings'),
    // Views
    viewDashboard: $('#view-dashboard'),
    viewHistory: $('#view-history'),
    viewSettings: $('#view-settings'),
    // Date nav
    btnPrevDay: $('#btn-prev-day'),
    btnNextDay: $('#btn-next-day'),
    currentDate: $('#current-date'),
    // Ring
    ringProgress: $('#ring-progress'),
    calConsumed: $('#cal-consumed'),
    calRemaining: $('#cal-remaining'),
    // Modal
    modalOverlay: $('#modal-overlay'),
    foodForm: $('#food-form'),
    foodMeal: $('#food-meal'),
    foodName: $('#food-name'),
    foodCalories: $('#food-calories'),
    foodProtein: $('#food-protein'),
    foodCarbs: $('#food-carbs'),
    foodFat: $('#food-fat'),
    btnCloseModal: $('#btn-close-modal'),
    btnSubmitFood: $('#btn-submit-food'),
    // History
    historyList: $('#history-list'),
    historyEmpty: $('#history-empty'),
    historyChart: $('#history-chart'),
    btnBackFromHistory: $('#btn-back-from-history'),
    // Settings
    inputCalorieGoal: $('#input-calorie-goal'),
    inputProteinGoal: $('#input-protein-goal'),
    inputCarbsGoal: $('#input-carbs-goal'),
    inputFatGoal: $('#input-fat-goal'),
    btnSaveSettings: $('#btn-save-settings'),
    btnClearData: $('#btn-clear-data'),
    btnBackFromSettings: $('#btn-back-from-settings'),
    // Toast
    toast: $('#toast'),
  };

  // ——————————————— Helpers ———————————————
  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function formatDateDisplay(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const today = todayStr();
    const yesterday = shiftDate(today, -1);
    if (dateStr === today) return 'Today';
    if (dateStr === yesterday) return 'Yesterday';
    return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  }

  function shiftDate(dateStr, days) {
    const d = new Date(dateStr + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ——————————————— Storage ———————————————
  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  function loadAllEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.ENTRIES);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAllEntries(all) {
    localStorage.setItem(STORAGE_KEYS.ENTRIES, JSON.stringify(all));
  }

  function getEntriesForDate(dateStr) {
    const all = loadAllEntries();
    return all[dateStr] || [];
  }

  function addEntry(dateStr, entry) {
    const all = loadAllEntries();
    if (!all[dateStr]) all[dateStr] = [];
    all[dateStr].push(entry);
    saveAllEntries(all);
  }

  function deleteEntry(dateStr, entryId) {
    const all = loadAllEntries();
    if (all[dateStr]) {
      all[dateStr] = all[dateStr].filter(e => e.id !== entryId);
      if (all[dateStr].length === 0) delete all[dateStr];
      saveAllEntries(all);
    }
  }

  // ——————————————— Toast ———————————————
  let toastTimeout = null;

  function showToast(message, type = 'success') {
    clearTimeout(toastTimeout);
    dom.toast.textContent = message;
    dom.toast.className = 'toast show toast-' + type;
    toastTimeout = setTimeout(() => {
      dom.toast.classList.remove('show');
    }, 2200);
  }

  // ——————————————— View Navigation ———————————————
  function showView(viewId) {
    [dom.viewDashboard, dom.viewHistory, dom.viewSettings].forEach(v => v.classList.remove('active'));
    const target = document.getElementById(viewId);
    // Re-trigger animation
    target.style.animation = 'none';
    // Force reflow
    void target.offsetHeight;
    target.style.animation = '';
    target.classList.add('active');
  }

  // ——————————————— Ring ———————————————
  const RING_CIRCUMFERENCE = 2 * Math.PI * 95; // r=95

  function updateRing(consumed) {
    const goal = settings.calorieGoal;
    const pct = Math.min(consumed / goal, 1);
    const offset = RING_CIRCUMFERENCE * (1 - pct);
    dom.ringProgress.style.strokeDasharray = RING_CIRCUMFERENCE;
    dom.ringProgress.style.strokeDashoffset = offset;

    // Animate number
    animateNumber(dom.calConsumed, consumed);
    const remaining = Math.max(goal - consumed, 0);
    dom.calRemaining.textContent = remaining + ' remaining';
  }

  function animateNumber(el, target) {
    const start = parseInt(el.textContent) || 0;
    if (start === target) return;
    const duration = 500;
    const startTime = performance.now();
    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(start + (target - start) * eased);
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // ——————————————— Macros ———————————————
  function updateMacros(entries) {
    const totals = { protein: 0, carbs: 0, fat: 0 };
    entries.forEach(e => {
      totals.protein += e.protein || 0;
      totals.carbs += e.carbs || 0;
      totals.fat += e.fat || 0;
    });

    const goals = {
      protein: settings.proteinGoal,
      carbs: settings.carbsGoal,
      fat: settings.fatGoal,
    };

    ['protein', 'carbs', 'fat'].forEach(macro => {
      const valEl = $(`[data-macro-val="${macro}"]`);
      const barEl = $(`[data-macro="${macro}"]`);
      valEl.textContent = Math.round(totals[macro]) + 'g';
      const pct = Math.min((totals[macro] / goals[macro]) * 100, 100);
      barEl.style.width = pct + '%';
    });
  }

  // ——————————————— Render Day ———————————————
  function renderDay() {
    dom.currentDate.textContent = formatDateDisplay(currentDate);
    const entries = getEntriesForDate(currentDate);
    let totalCal = 0;

    MEALS.forEach(meal => {
      const list = $(`[data-meal-list="${meal}"]`);
      const totalEl = $(`[data-meal-total="${meal}"]`);
      list.innerHTML = '';
      const mealEntries = entries.filter(e => e.meal === meal);
      let mealCal = 0;

      mealEntries.forEach((entry, idx) => {
        mealCal += entry.calories;
        const li = document.createElement('li');
        li.className = 'food-item';
        li.style.animationDelay = (idx * 0.05) + 's';

        const macroTags = [];
        if (entry.protein) macroTags.push(`P: ${entry.protein}g`);
        if (entry.carbs) macroTags.push(`C: ${entry.carbs}g`);
        if (entry.fat) macroTags.push(`F: ${entry.fat}g`);

        li.innerHTML = `
          <div class="food-info">
            <div class="food-name">${escapeHtml(entry.name)}</div>
            ${macroTags.length ? `<div class="food-macros">${macroTags.map(t => `<span class="food-macro-tag">${t}</span>`).join('')}</div>` : ''}
          </div>
          <span class="food-cal">${entry.calories} kcal</span>
          <button class="btn-delete-food" data-delete-id="${entry.id}" aria-label="Delete ${escapeHtml(entry.name)}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
          </button>
        `;
        list.appendChild(li);
      });

      totalEl.textContent = mealCal ? mealCal + ' kcal' : '0 kcal';
      totalCal += mealCal;
    });

    updateRing(totalCal);
    updateMacros(entries);
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // ——————————————— History ———————————————
  function renderHistory() {
    const all = loadAllEntries();
    const dates = Object.keys(all).sort().reverse();
    dom.historyList.innerHTML = '';

    if (dates.length === 0) {
      dom.historyEmpty.classList.remove('hidden');
      renderHistoryChart([]);
      return;
    }

    dom.historyEmpty.classList.add('hidden');
    const goal = settings.calorieGoal;

    const chartData = [];

    dates.forEach(date => {
      const entries = all[date];
      const totalCal = entries.reduce((s, e) => s + e.calories, 0);
      const pct = Math.min((totalCal / goal) * 100, 100);
      chartData.push({ date, totalCal });

      const li = document.createElement('li');
      li.className = 'history-item';
      li.innerHTML = `
        <span class="history-date">${formatDateDisplay(date)}</span>
        <div class="history-bar-bg"><div class="history-bar-fg" style="width: ${pct}%"></div></div>
        <span class="history-cals">${totalCal} kcal</span>
      `;
      li.addEventListener('click', () => {
        currentDate = date;
        showView('view-dashboard');
        renderDay();
      });
      dom.historyList.appendChild(li);
    });

    renderHistoryChart(chartData.slice(0, 14).reverse());
  }

  // ——————————————— History Chart (Canvas) ———————————————
  function renderHistoryChart(data) {
    const canvas = dom.historyChart;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentElement.getBoundingClientRect();
    const W = rect.width - 32; // padding
    const H = 180;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    if (data.length < 2) {
      ctx.fillStyle = '#6b7280';
      ctx.font = '13px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Track at least 2 days to see your chart', W / 2, H / 2);
      return;
    }

    const goal = settings.calorieGoal;
    const maxCal = Math.max(goal, ...data.map(d => d.totalCal)) * 1.1;
    const paddingTop = 20;
    const paddingBottom = 30;
    const paddingLeft = 10;
    const paddingRight = 10;
    const chartW = W - paddingLeft - paddingRight;
    const chartH = H - paddingTop - paddingBottom;

    const points = data.map((d, i) => ({
      x: paddingLeft + (i / (data.length - 1)) * chartW,
      y: paddingTop + chartH - (d.totalCal / maxCal) * chartH,
      cal: d.totalCal,
      date: d.date,
    }));

    // Goal line
    const goalY = paddingTop + chartH - (goal / maxCal) * chartH;
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(124, 58, 237, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(paddingLeft, goalY);
    ctx.lineTo(paddingLeft + chartW, goalY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = 'rgba(124, 58, 237, 0.5)';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('Goal', paddingLeft + chartW, goalY - 4);

    // Gradient fill under curve
    const gradient = ctx.createLinearGradient(0, paddingTop, 0, paddingTop + chartH);
    gradient.addColorStop(0, 'rgba(99, 102, 241, 0.25)');
    gradient.addColorStop(1, 'rgba(99, 102, 241, 0.0)');

    // Area
    ctx.beginPath();
    ctx.moveTo(points[0].x, paddingTop + chartH);
    points.forEach((p, i) => {
      if (i === 0) { ctx.lineTo(p.x, p.y); return; }
      const prev = points[i - 1];
      const cpx = (prev.x + p.x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
    });
    ctx.lineTo(points[points.length - 1].x, paddingTop + chartH);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Line
    const lineGrad = ctx.createLinearGradient(paddingLeft, 0, paddingLeft + chartW, 0);
    lineGrad.addColorStop(0, '#6366f1');
    lineGrad.addColorStop(1, '#a855f7');

    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) { ctx.moveTo(p.x, p.y); return; }
      const prev = points[i - 1];
      const cpx = (prev.x + p.x) / 2;
      ctx.bezierCurveTo(cpx, prev.y, cpx, p.y, p.x, p.y);
    });
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dots
    points.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#a855f7';
      ctx.fill();
      ctx.strokeStyle = '#0a0a0f';
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // Labels
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px Inter, sans-serif';
    ctx.textAlign = 'center';
    const labelStep = data.length > 7 ? 2 : 1;
    points.forEach((p, i) => {
      if (i % labelStep !== 0 && i !== points.length - 1) return;
      const d = new Date(p.date + 'T00:00:00');
      const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      ctx.fillText(label, p.x, H - 6);
    });
  }

  // ——————————————— Settings UI ———————————————
  function populateSettings() {
    dom.inputCalorieGoal.value = settings.calorieGoal;
    dom.inputProteinGoal.value = settings.proteinGoal;
    dom.inputCarbsGoal.value = settings.carbsGoal;
    dom.inputFatGoal.value = settings.fatGoal;
  }

  // ——————————————— Event Listeners ———————————————
  function initEvents() {
    // Date nav
    dom.btnPrevDay.addEventListener('click', () => {
      currentDate = shiftDate(currentDate, -1);
      renderDay();
    });

    dom.btnNextDay.addEventListener('click', () => {
      const tomorrow = shiftDate(todayStr(), 1);
      if (currentDate < tomorrow) {
        currentDate = shiftDate(currentDate, 1);
        renderDay();
      }
    });

    // Header nav
    dom.btnHistory.addEventListener('click', () => {
      showView('view-history');
      renderHistory();
    });

    dom.btnSettings.addEventListener('click', () => {
      populateSettings();
      showView('view-settings');
    });

    dom.btnBackFromHistory.addEventListener('click', () => {
      showView('view-dashboard');
    });

    dom.btnBackFromSettings.addEventListener('click', () => {
      showView('view-dashboard');
    });

    // Add food buttons
    $$('.btn-add-food').forEach(btn => {
      btn.addEventListener('click', () => {
        const meal = btn.dataset.mealAdd;
        openModal(meal);
      });
    });

    // Modal close
    dom.btnCloseModal.addEventListener('click', closeModal);
    dom.modalOverlay.addEventListener('click', (e) => {
      if (e.target === dom.modalOverlay) closeModal();
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    // Food form submit
    dom.foodForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const entry = {
        id: uid(),
        meal: dom.foodMeal.value,
        name: dom.foodName.value.trim(),
        calories: parseInt(dom.foodCalories.value) || 0,
        protein: parseFloat(dom.foodProtein.value) || 0,
        carbs: parseFloat(dom.foodCarbs.value) || 0,
        fat: parseFloat(dom.foodFat.value) || 0,
        timestamp: Date.now(),
      };

      if (!entry.name || entry.calories <= 0) {
        showToast('Please enter a food name and calories', 'danger');
        return;
      }

      addEntry(currentDate, entry);
      closeModal();
      renderDay();
      showToast(`Added ${entry.name} ✓`);
    });

    // Delete food (event delegation)
    MEALS.forEach(meal => {
      const list = $(`[data-meal-list="${meal}"]`);
      list.addEventListener('click', (e) => {
        const btn = e.target.closest('.btn-delete-food');
        if (!btn) return;
        const id = btn.dataset.deleteId;
        const item = btn.closest('.food-item');
        // Animate out
        item.style.transition = 'all 0.3s ease';
        item.style.opacity = '0';
        item.style.transform = 'translateX(20px)';
        setTimeout(() => {
          deleteEntry(currentDate, id);
          renderDay();
          showToast('Removed from log');
        }, 280);
      });
    });

    // Save settings
    dom.btnSaveSettings.addEventListener('click', () => {
      settings.calorieGoal = parseInt(dom.inputCalorieGoal.value) || DEFAULT_SETTINGS.calorieGoal;
      settings.proteinGoal = parseInt(dom.inputProteinGoal.value) || DEFAULT_SETTINGS.proteinGoal;
      settings.carbsGoal = parseInt(dom.inputCarbsGoal.value) || DEFAULT_SETTINGS.carbsGoal;
      settings.fatGoal = parseInt(dom.inputFatGoal.value) || DEFAULT_SETTINGS.fatGoal;
      saveSettings();
      showView('view-dashboard');
      renderDay();
      showToast('Settings saved ✓');
    });

    // Clear data
    dom.btnClearData.addEventListener('click', () => {
      if (confirm('Are you sure you want to clear ALL data? This cannot be undone.')) {
        localStorage.removeItem(STORAGE_KEYS.ENTRIES);
        localStorage.removeItem(STORAGE_KEYS.SETTINGS);
        settings = { ...DEFAULT_SETTINGS };
        currentDate = todayStr();
        populateSettings();
        showView('view-dashboard');
        renderDay();
        showToast('All data cleared', 'danger');
      }
    });

    // Resize chart
    window.addEventListener('resize', () => {
      if (dom.viewHistory.classList.contains('active')) {
        renderHistory();
      }
    });
  }

  // ——————————————— Modal ———————————————
  function openModal(meal) {
    dom.foodMeal.value = meal;
    dom.foodName.value = '';
    dom.foodCalories.value = '';
    dom.foodProtein.value = '';
    dom.foodCarbs.value = '';
    dom.foodFat.value = '';

    const mealNames = { breakfast: 'Breakfast', lunch: 'Lunch', dinner: 'Dinner', snacks: 'Snacks' };
    $('#modal-title').textContent = `Add to ${mealNames[meal]}`;

    dom.modalOverlay.classList.remove('hidden');
    // Re-trigger animation
    const modal = dom.modalOverlay.querySelector('.modal');
    modal.style.animation = 'none';
    void modal.offsetHeight;
    modal.style.animation = '';

    setTimeout(() => dom.foodName.focus(), 100);
  }

  function closeModal() {
    dom.modalOverlay.classList.add('hidden');
  }

  // ——————————————— Init ———————————————
  function init() {
    // Splash screen
    setTimeout(() => {
      dom.splash.classList.add('fade-out');
      dom.app.classList.remove('hidden');
      setTimeout(() => dom.splash.remove(), 600);
    }, 1400);

    initEvents();
    renderDay();
  }

  // Wait for fonts + DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
