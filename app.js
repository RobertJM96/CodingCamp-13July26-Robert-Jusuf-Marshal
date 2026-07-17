/* ===========================
   MY DASHBOARD — app.js
   =========================== */

// ─── STATE ───────────────────────────────────────────────────────────────────
const state = {
  theme: localStorage.getItem('theme') || 'dark',
  username: localStorage.getItem('username') || 'Friend',
  tasks: JSON.parse(localStorage.getItem('tasks') || '[]'),
  links: JSON.parse(localStorage.getItem('links') || JSON.stringify(defaultLinks())),
  taskFilter: 'all',
  taskSort: 'manual',
  dragSrcIndex: null,
  widgets: JSON.parse(localStorage.getItem('widgets') || 'null') || [
    { id: 'clock', label: 'Clock', visible: true },
    { id: 'timer', label: 'Timer', visible: true },
    { id: 'quicklinks', label: 'Quick Links', visible: true },
    { id: 'tasks', label: 'Tasks', visible: true },
  ],
  widgetResizeMode: false,
  widgetSizes: JSON.parse(localStorage.getItem('widgetSizes') || 'null') || {
    clock: 1,
    timer: 1,
    quicklinks: 1,
    tasks: 1,
  },
  widgetPositions: JSON.parse(localStorage.getItem('widgetPositions') || 'null') || {
    clock: { x: 0, y: 0 },
    timer: { x: 440, y: 0 },
    quicklinks: { x: 0, y: 260 },
    tasks: { x: 440, y: 260 },
  },
  // Countdown
  cdTotal: 0,
  cdRemaining: 0,
  cdInterval: null,
  cdRunning: false,
  // Stopwatch
  swInterval: null,
  swRunning: false,
  swMs: 0,
  swLapStart: 0,
  swLaps: [],
  editingLinkIndex: null,
};

function defaultLinks() {
  return [
    { name: 'Google', url: 'https://google.com' },
    { name: 'YouTube', url: 'https://youtube.com' },
    { name: 'GitHub', url: 'https://github.com' },
    { name: 'Gmail', url: 'https://mail.google.com' },
  ];
}

// ─── INIT ────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(state.theme);
  updateGreeting();
  startClock();
  renderTasks();
  renderLinks();
  applyWidgetLayout();
  addWidgetResizeControls();
  applyWidgetSizes();
  bindEvents();
});

// ─── SAVE ─────────────────────────────────────────────────────────────────────
function save(key, value) {
  localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
}

// ─── THEME ───────────────────────────────────────────────────────────────────
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  state.theme = theme;
  save('theme', theme);
}

document.getElementById('theme-toggle').addEventListener('click', () => {
  applyTheme(state.theme === 'dark' ? 'light' : 'dark');
});

document.getElementById('widget-resize-toggle').addEventListener('click', () => {
  state.widgetResizeMode = !state.widgetResizeMode;
  const btn = document.getElementById('widget-resize-toggle');
  btn.classList.toggle('active', state.widgetResizeMode);
  btn.setAttribute('aria-pressed', String(state.widgetResizeMode));
  applyWidgetSizes();
});

// ─── WIDGET SIZE ────────────────────────────────────────────────────────────
function addWidgetResizeControls() {
  document.querySelectorAll('.widget').forEach((widget) => {
    if (widget.querySelector('.widget-resize-controls')) return;
    const controls = document.createElement('div');
    controls.className = 'widget-resize-controls hidden';
    controls.innerHTML = `
      <button class="widget-size-btn" data-action="decrease" title="Make smaller">−</button>
      <button class="widget-size-btn" data-action="increase" title="Make bigger">+</button>
    `;
    widget.appendChild(controls);
  });
}

function applyWidgetSizes() {
  const settingsOpen = state.widgetResizeMode;
  document.querySelectorAll('.widget').forEach((widget) => {
    const id = widget.dataset.widget;
    const scale = Number(state.widgetSizes[id] || 1);
    widget.style.setProperty('--widget-scale', scale.toFixed(2));
    widget.dataset.scale = scale.toFixed(2);
    widget.classList.toggle('widget-resized', scale !== 1);
    const controls = widget.querySelector('.widget-resize-controls');
    if (controls) {
      controls.classList.toggle('hidden', !settingsOpen);
    }
    widget.querySelectorAll('.widget-size-btn').forEach((btn) => {
      const isDecrease = btn.dataset.action === 'decrease';
      const minReached = scale <= 0.75;
      const maxReached = scale >= 1.35;
      btn.disabled = isDecrease ? minReached : maxReached;
    });
  });
}

function adjustWidgetSize(widgetId, action) {
  const current = Number(state.widgetSizes[widgetId] || 1);
  const next = action === 'increase'
    ? Math.min(1.35, Number((current + 0.1).toFixed(2)))
    : Math.max(0.75, Number((current - 0.1).toFixed(2)));

  state.widgetSizes[widgetId] = next;
  save('widgetSizes', state.widgetSizes);
  applyWidgetSizes();
  showNotification(`${widgetId.charAt(0).toUpperCase() + widgetId.slice(1)} size updated`);
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.widget-size-btn');
  if (!btn) return;
  const widget = btn.closest('.widget');
  if (!widget?.dataset.widget) return;
  adjustWidgetSize(widget.dataset.widget, btn.dataset.action);
});

// ─── GREETING & NAME ─────────────────────────────────────────────────────────
function updateGreeting() {
  const hour = new Date().getHours();
  let timeGreet = 'Good night';

  if (hour >= 5 && hour < 12) timeGreet = 'Good Morning';
  else if (hour >= 12 && hour < 17) timeGreet = 'Good Afternoon';
  else if (hour >= 17 && hour < 22) timeGreet = 'Good Evening';
  else timeGreet = 'Good Night';

  document.getElementById('greeting').innerHTML =
    `${timeGreet}, <span class="username-text" id="username-display">${escHtml(state.username)}</span> 👋`;
}

document.getElementById('edit-name-btn').addEventListener('click', () => {
  document.getElementById('name-input').value = state.username === 'Friend' ? '' : state.username;
  document.getElementById('name-modal').classList.add('active');
  setTimeout(() => document.getElementById('name-input').focus(), 100);
});

document.getElementById('save-name').addEventListener('click', () => {
  const val = document.getElementById('name-input').value.trim();
  state.username = val || 'Friend';
  save('username', state.username);
  updateGreeting();
  document.getElementById('name-modal').classList.remove('active');
  showNotification(`Hey ${state.username}! 👋`);
});

document.getElementById('cancel-name').addEventListener('click', () => {
  document.getElementById('name-modal').classList.remove('active');
});

document.getElementById('name-modal').addEventListener('click', (e) => {
  if (e.target === document.getElementById('name-modal'))
    document.getElementById('name-modal').classList.remove('active');
});

document.getElementById('name-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('save-name').click();
  if (e.key === 'Escape') document.getElementById('cancel-name').click();
});

// ─── CLOCK ───────────────────────────────────────────────────────────────────
function startClock() {
  function tick() {
    const now = new Date();
    const h = String(now.getHours()).padStart(2, '0');
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    document.getElementById('clock-time').textContent = `${h}:${m}:${s}`;

    const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    document.getElementById('clock-date').textContent =
      `${days[now.getDay()]}, ${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()}`;
  }
  tick();
  setInterval(tick, 1000);
}

// ─── TIMER (MODE TABS) ────────────────────────────────────────────────────────
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const mode = btn.dataset.mode;
    document.getElementById('countdown-panel').classList.toggle('hidden', mode !== 'countdown');
    document.getElementById('stopwatch-panel').classList.toggle('hidden', mode !== 'stopwatch');
  });
});

// ─── COUNTDOWN ───────────────────────────────────────────────────────────────
function getCountdownInput() {
  const h = parseInt(document.getElementById('cd-hours').value) || 0;
  const m = parseInt(document.getElementById('cd-minutes').value) || 0;
  const s = parseInt(document.getElementById('cd-seconds').value) || 0;
  return h * 3600 + m * 60 + s;
}

function updateCountdownDisplay(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  document.getElementById('countdown-display').textContent =
    `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
}

function updateCountdownProgress() {
  const pct = state.cdTotal > 0 ? (state.cdRemaining / state.cdTotal) * 100 : 100;
  document.getElementById('cd-progress').style.width = pct + '%';
}

document.getElementById('cd-start').addEventListener('click', () => {
  const total = getCountdownInput();
  if (total <= 0) { showNotification('Set a time first!'); return; }
  state.cdTotal = total;
  state.cdRemaining = total;
  updateCountdownDisplay(state.cdRemaining);
  updateCountdownProgress();
  startCountdown();
});

document.getElementById('cd-pause').addEventListener('click', () => {
  if (state.cdRunning) {
    clearInterval(state.cdInterval);
    state.cdRunning = false;
    document.getElementById('cd-pause').textContent = 'Resume';
    document.getElementById('cd-start').disabled = true;
  } else {
    startCountdown();
    document.getElementById('cd-pause').textContent = 'Pause';
  }
});

document.getElementById('cd-reset').addEventListener('click', () => {
  clearInterval(state.cdInterval);
  state.cdRunning = false;
  state.cdRemaining = 0;
  state.cdTotal = 0;
  updateCountdownDisplay(0);
  document.getElementById('cd-progress').style.width = '100%';
  document.getElementById('cd-start').disabled = false;
  document.getElementById('cd-pause').disabled = true;
  document.getElementById('cd-pause').textContent = 'Pause';
});

function startCountdown() {
  clearInterval(state.cdInterval);
  state.cdRunning = true;
  document.getElementById('cd-start').disabled = true;
  document.getElementById('cd-pause').disabled = false;
  document.getElementById('cd-pause').textContent = 'Pause';

  state.cdInterval = setInterval(() => {
    state.cdRemaining--;
    updateCountdownDisplay(state.cdRemaining);
    updateCountdownProgress();
    if (state.cdRemaining <= 0) {
      clearInterval(state.cdInterval);
      state.cdRunning = false;
      showNotification('⏰ Time\'s up!');
      document.getElementById('countdown-display').textContent = '00:00:00';
      document.getElementById('cd-progress').style.width = '0%';
      document.getElementById('cd-start').disabled = false;
      document.getElementById('cd-pause').disabled = true;
    }
  }, 1000);
}

// ─── STOPWATCH ────────────────────────────────────────────────────────────────
function formatSW(ms) {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const tenth = Math.floor((ms % 1000) / 100);
  return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}.${tenth}`;
}

document.getElementById('sw-start').addEventListener('click', () => {
  if (state.swRunning) return;
  state.swRunning = true;
  document.getElementById('sw-start').disabled = true;
  document.getElementById('sw-lap').disabled = false;
  const startTime = Date.now() - state.swMs;
  state.swLapStart = state.swLapStart || startTime;
  state.swInterval = setInterval(() => {
    state.swMs = Date.now() - startTime;
    document.getElementById('sw-display').textContent = formatSW(state.swMs);
  }, 100);
});

document.getElementById('sw-lap').addEventListener('click', () => {
  if (!state.swRunning) return;
  const lapTime = state.swMs - (state.swLaps.reduce((a, l) => a + l.ms, 0));
  state.swLaps.push({ total: state.swMs, ms: lapTime });
  renderLaps();
});

document.getElementById('sw-reset').addEventListener('click', () => {
  clearInterval(state.swInterval);
  state.swRunning = false;
  state.swMs = 0;
  state.swLaps = [];
  document.getElementById('sw-display').textContent = '00:00:00.0';
  document.getElementById('sw-start').disabled = false;
  document.getElementById('sw-lap').disabled = true;
  document.getElementById('lap-list').innerHTML = '';
});

function renderLaps() {
  const lapMs = state.swLaps.map(l => l.ms);
  const minMs = Math.min(...lapMs);
  const maxMs = Math.max(...lapMs);
  const list = document.getElementById('lap-list');
  list.innerHTML = state.swLaps.map((lap, i) => {
    let cls = '';
    if (state.swLaps.length > 1) {
      if (lap.ms === minMs) cls = 'fastest';
      else if (lap.ms === maxMs) cls = 'slowest';
    }
    return `<div class="lap-item ${cls}">
      <span>Lap ${i + 1}</span>
      <span>${formatSW(lap.ms)}</span>
      <span style="color:var(--text-3)">${formatSW(lap.total)}</span>
    </div>`;
  }).reverse().join('');
}

// ─── QUICK LINKS ─────────────────────────────────────────────────────────────
function getFavicon(url) {
  try {
    const domain = new URL(url).hostname;
    return `https://www.google.com/s2/favicons?sz=64&domain=${domain}`;
  } catch {
    return '';
  }
}

function renderLinks() {
  const grid = document.getElementById('links-grid');
  if (state.links.length === 0) {
    grid.innerHTML = `<p class="empty-state" style="grid-column:1/-1">No links yet. Add one!</p>`;
    return;
  }
  grid.innerHTML = state.links.map((link, i) => `
    <a class="link-card" href="${escAttr(link.url)}" target="_blank" rel="noopener noreferrer">
      <img class="link-favicon" src="${getFavicon(link.url)}" alt="" onerror="this.style.display='none'" />
      <span>${escHtml(link.name)}</span>
      <button class="delete-link" data-index="${i}" title="Remove" onclick="event.preventDefault();deleteLink(${i})">✕</button>
    </a>
  `).join('');
}

document.getElementById('add-link-btn').addEventListener('click', () => {
  state.editingLinkIndex = null;
  document.getElementById('link-name').value = '';
  document.getElementById('link-url').value = '';
  document.getElementById('link-form').classList.remove('hidden');
  document.getElementById('link-name').focus();
});

document.getElementById('save-link').addEventListener('click', () => {
  const name = document.getElementById('link-name').value.trim();
  const url = document.getElementById('link-url').value.trim();
  if (!name || !url) { showNotification('Fill in both fields.'); return; }
  const fullUrl = url.startsWith('http') ? url : 'https://' + url;
  state.links.push({ name, url: fullUrl });
  save('links', state.links);
  renderLinks();
  document.getElementById('link-form').classList.add('hidden');
  showNotification(`"${name}" added!`);
});

document.getElementById('cancel-link').addEventListener('click', () => {
  document.getElementById('link-form').classList.add('hidden');
});

document.getElementById('link-url').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') document.getElementById('save-link').click();
});

window.deleteLink = function(i) {
  const name = state.links[i].name;
  state.links.splice(i, 1);
  save('links', state.links);
  renderLinks();
  showNotification(`"${name}" removed.`);
};

// ─── TASKS ────────────────────────────────────────────────────────────────────
function renderTasks() {
  const list = document.getElementById('task-list');
  let tasks = [...state.tasks];

  // Filter
  if (state.taskFilter === 'pending') tasks = tasks.filter(t => !t.done);
  if (state.taskFilter === 'done') tasks = tasks.filter(t => t.done);

  // Sort
  const sortMap = {
    'priority-high': (a, b) => priorityVal(b.priority) - priorityVal(a.priority),
    'priority-low':  (a, b) => priorityVal(a.priority) - priorityVal(b.priority),
    'az':            (a, b) => a.text.localeCompare(b.text),
    'za':            (a, b) => b.text.localeCompare(a.text),
    'date-new':      (a, b) => b.id - a.id,
    'date-old':      (a, b) => a.id - b.id,
    'pending':       (a, b) => Number(a.done) - Number(b.done),
    'done':          (a, b) => Number(b.done) - Number(a.done),
  };
  if (sortMap[state.taskSort]) tasks.sort(sortMap[state.taskSort]);

  if (tasks.length === 0) {
    list.innerHTML = `<li class="empty-state">${state.taskFilter === 'all' ? 'No tasks yet. Add one above!' : 'Nothing here.'}</li>`;
  } else {
    list.innerHTML = tasks.map(task => `
      <li class="task-item ${task.done ? 'done' : ''}"
          data-id="${task.id}"
          draggable="${state.taskSort === 'manual' ? 'true' : 'false'}">
        ${state.taskSort === 'manual' ? '<span class="drag-handle" title="Drag to reorder">⠿</span>' : ''}
        <input type="checkbox" class="task-checkbox" ${task.done ? 'checked' : ''} onchange="toggleTask(${task.id})" />
        <span class="task-text">${escHtml(task.text)}</span>
        <span class="priority-badge ${task.priority}">${task.priority}</span>
        <button class="delete-task" onclick="deleteTask(${task.id})" title="Delete">✕</button>
      </li>
    `).join('');
    if (state.taskSort === 'manual') bindDragDrop();
  }

  updateTaskStats();
}

function priorityVal(p) {
  return p === 'high' ? 3 : p === 'normal' ? 2 : 1;
}

function updateTaskStats() {
  const total = state.tasks.length;
  const done = state.tasks.filter(t => t.done).length;
  document.getElementById('task-count').textContent = `${total} task${total !== 1 ? 's' : ''}`;
  document.getElementById('task-done-count').textContent = `${done} done`;
  const pct = total > 0 ? (done / total) * 100 : 0;
  document.getElementById('task-progress-fill').style.width = pct + '%';
}

document.getElementById('add-task-btn').addEventListener('click', addTask);
document.getElementById('new-task-input').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addTask();
});

function addTask() {
  const input = document.getElementById('new-task-input');
  const text = input.value.trim();
  if (!text) { showNotification('Write something first!'); input.focus(); return; }
  const priority = document.getElementById('new-task-priority').value;
  state.tasks.unshift({ id: Date.now(), text, priority, done: false });
  save('tasks', state.tasks);
  input.value = '';
  renderTasks();
}

window.toggleTask = function(id) {
  const t = state.tasks.find(t => t.id === id);
  if (t) { t.done = !t.done; save('tasks', state.tasks); renderTasks(); }
};

window.deleteTask = function(id) {
  state.tasks = state.tasks.filter(t => t.id !== id);
  save('tasks', state.tasks);
  renderTasks();
};

document.getElementById('clear-done-btn').addEventListener('click', () => {
  const before = state.tasks.length;
  state.tasks = state.tasks.filter(t => !t.done);
  save('tasks', state.tasks);
  renderTasks();
  const removed = before - state.tasks.length;
  if (removed > 0) showNotification(`Cleared ${removed} completed task${removed !== 1 ? 's' : ''}.`);
});

// Sort select
document.getElementById('sort-tasks').addEventListener('change', (e) => {
  state.taskSort = e.target.value;
  renderTasks();
});

// Filter buttons
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.taskFilter = btn.dataset.filter;
    renderTasks();
  });
});

// ─── DRAG & DROP (manual sort) ────────────────────────────────────────────────
function bindDragDrop() {
  const items = document.querySelectorAll('.task-item[draggable="true"]');
  items.forEach(item => {
    item.addEventListener('dragstart', (e) => {
      state.dragSrcIndex = getTaskIndexById(parseInt(item.dataset.id));
      item.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move';
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('dragging');
      document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
    });
    item.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      document.querySelectorAll('.task-item').forEach(el => el.classList.remove('drag-over'));
      item.classList.add('drag-over');
    });
    item.addEventListener('drop', (e) => {
      e.preventDefault();
      const targetIndex = getTaskIndexById(parseInt(item.dataset.id));
      if (state.dragSrcIndex === null || state.dragSrcIndex === targetIndex) return;
      const moved = state.tasks.splice(state.dragSrcIndex, 1)[0];
      state.tasks.splice(targetIndex, 0, moved);
      state.dragSrcIndex = null;
      save('tasks', state.tasks);
      renderTasks();
    });
  });
}

function getTaskIndexById(id) {
  return state.tasks.findIndex(t => t.id === id);
}

// ─── WIDGET SETTINGS ───────────────────────────────────────────────────────
let widgetDragState = null;
let widgetDragListenersBound = false;

function getWidgetPosition(widgetId, index = 0) {
  const saved = state.widgetPositions?.[widgetId];
  if (saved && typeof saved.x === 'number' && typeof saved.y === 'number') return saved;
  const col = index % 2;
  const row = Math.floor(index / 2);
  const offsetX = col * 460;
  const offsetY = row * 280;
  return { x: offsetX, y: offsetY };
}

function applyWidgetLayout() {
  const grid = document.querySelector('.main-grid');
  if (!grid) return;

  const nodes = Array.from(grid.querySelectorAll('.widget'));
  const nodeMap = new Map(nodes.map(node => [node.dataset.widget, node]));
  const fragment = document.createDocumentFragment();

  state.widgets.forEach((widget, index) => {
    const node = nodeMap.get(widget.id);
    if (!node) return;
    node.classList.toggle('hidden', !widget.visible);
    node.setAttribute('draggable', 'false');
    node.style.position = 'absolute';
    node.style.left = `${(state.widgetPositions?.[widget.id] || getWidgetPosition(widget.id, index)).x}px`;
    node.style.top = `${(state.widgetPositions?.[widget.id] || getWidgetPosition(widget.id, index)).y}px`;
    node.style.zIndex = widget.visible ? '1' : '0';
    node.classList.remove('dragging');
    fragment.appendChild(node);
  });

  grid.replaceChildren(fragment);
  bindWidgetDragDrop();
}

function bindWidgetDragDrop() {
  if (widgetDragListenersBound) return;
  widgetDragListenersBound = true;

  document.addEventListener('pointermove', (e) => {
    if (!widgetDragState) return;
    const grid = document.querySelector('.main-grid');
    if (!grid) return;
    const rect = grid.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left - widgetDragState.offsetX);
    const y = Math.max(0, e.clientY - rect.top - widgetDragState.offsetY);
    const widget = grid.querySelector(`.widget[data-widget="${widgetDragState.id}"]`);
    if (!widget) return;
    widget.style.left = `${x}px`;
    widget.style.top = `${y}px`;
    widget.classList.add('dragging');
  });

  document.addEventListener('pointerup', () => {
    if (!widgetDragState) return;
    const grid = document.querySelector('.main-grid');
    if (!grid) return;
    const widget = grid.querySelector(`.widget[data-widget="${widgetDragState.id}"]`);
    if (widget) {
      state.widgetPositions[widgetDragState.id] = {
        x: parseFloat(widget.style.left) || 0,
        y: parseFloat(widget.style.top) || 0,
      };
      widget.classList.remove('dragging');
      widget.style.zIndex = '1';
      save('widgetPositions', state.widgetPositions);
    }
    widgetDragState = null;
  });

  document.querySelectorAll('.main-grid .widget').forEach((widget) => {
    widget.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, select, textarea, a')) return;
      const grid = widget.closest('.main-grid');
      if (!grid) return;
      const rect = widget.getBoundingClientRect();
      const gridRect = grid.getBoundingClientRect();
      widgetDragState = {
        id: widget.dataset.widget,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
      };
      widget.classList.add('dragging');
      widget.style.zIndex = '100';
      widget.style.left = `${Math.max(0, rect.left - gridRect.left - widgetDragState.offsetX)}px`;
      widget.style.top = `${Math.max(0, rect.top - gridRect.top - widgetDragState.offsetY)}px`;
      e.preventDefault();
    });
  });
}

function saveWidgetLayout() {
  save('widgets', state.widgets);
  save('widgetPositions', state.widgetPositions);
  applyWidgetLayout();
}

// ─── NOTIFICATION ─────────────────────────────────────────────────────────────
let notifTimeout;
function showNotification(msg) {
  const el = document.getElementById('notification');
  document.getElementById('notification-text').textContent = msg;
  el.classList.add('show');
  clearTimeout(notifTimeout);
  notifTimeout = setTimeout(() => el.classList.remove('show'), 2800);
}

// ─── UTILS ────────────────────────────────────────────────────────────────────
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function escAttr(str) {
  return String(str).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

// ─── BIND REMAINING EVENTS ────────────────────────────────────────────────────
function bindEvents() {
  // Keyboard shortcut: Escape closes modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.getElementById('name-modal').classList.remove('active');
      document.getElementById('link-form').classList.add('hidden');
    }
  });
}
