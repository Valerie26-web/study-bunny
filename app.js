const STORAGE_KEY = "study-bunny-v1";

const SUBJECT_META = {
  science: {
    id: "science",
    emoji: "🔬",
    name: "Science",
    short: "Science",
    theme: "science",
    description: "UEC Junior syllabus",
  },
  history: {
    id: "history",
    emoji: "🏛️",
    name: "History",
    short: "History",
    theme: "history",
    description: "Editable chapter count",
  },
  math: {
    id: "math",
    emoji: "➗",
    name: "Mathematics",
    short: "Mathematics",
    theme: "math",
    description: "Editable chapter count",
  },
};

const SHOP_ITEMS = [
  { id: "carrot", emoji: "🥕", name: "Carrot", price: 5 },
  { id: "ribbon", emoji: "🎀", name: "Bunny Ribbon", price: 30 },
  { id: "hat", emoji: "🎩", name: "Bunny Hat", price: 50 },
  { id: "house", emoji: "🏠", name: "Bunny House", price: 100 },
  { id: "garden", emoji: "🌳", name: "Garden Decoration", price: 150 },
];

const BUNNY_STAGES = [
  { min: 1, max: 3, label: "Day 1 - 3", name: "Baby Bunny" },
  { min: 4, max: 7, label: "Day 4 - 7", name: "Young Bunny" },
  { min: 8, max: 14, label: "Day 8 - 14", name: "Growing Bunny" },
  { min: 15, max: 30, label: "Day 15 - 30", name: "Big Bunny" },
  { min: 31, max: Infinity, label: "30+ Days", name: "Special Bunny" },
];

const ui = {
  tab: "home",
  screen: "landing",
  subjectId: null,
  formId: null,
  modal: null,
};

let state = loadState();

bootstrap();
registerServiceWorker();

function bootstrap() {
  rolloverState(state);
  saveState();
  render();
  bindEvents();
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Keep app behavior unchanged if service worker registration fails.
    });
  });
}

function bindEvents() {
  document.addEventListener("click", handleClick);
  document.addEventListener("change", handleChange);
  document.addEventListener("submit", handleSubmit);
}

function handleClick(event) {
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) {
    return;
  }

  const { action } = actionTarget.dataset;

  if (action === "start") {
    state.onboarded = true;
    ui.screen = "main";
    ui.tab = "home";
    persistAndRender();
    return;
  }

  if (action === "nav") {
    ui.tab = actionTarget.dataset.tab;
    ui.screen = "main";
    ui.subjectId = null;
    ui.formId = null;
    persistAndRender();
    return;
  }

  if (action === "open-subject") {
    ui.tab = "learn";
    ui.screen = "subject";
    ui.subjectId = actionTarget.dataset.subject;
    ui.formId = null;
    persistAndRender();
    return;
  }

  if (action === "open-form") {
    ui.tab = "learn";
    ui.screen = "form";
    ui.subjectId = actionTarget.dataset.subject;
    ui.formId = actionTarget.dataset.form;
    persistAndRender();
    return;
  }

  if (action === "back") {
    const destination = actionTarget.dataset.destination;
    if (destination === "learn") {
      ui.tab = "learn";
      ui.screen = "main";
      ui.subjectId = null;
      ui.formId = null;
    } else if (destination === "subject") {
      ui.tab = "learn";
      ui.screen = "subject";
      ui.formId = null;
    } else {
      ui.tab = destination || "home";
      ui.screen = "main";
      ui.subjectId = null;
      ui.formId = null;
    }
    persistAndRender();
    return;
  }

  if (action === "toggle-chapter") {
    toggleChapter(
      actionTarget.dataset.subject,
      actionTarget.dataset.form,
      Number(actionTarget.dataset.index)
    );
    return;
  }

  if (action === "open-edit-chapters") {
    ui.modal = {
      type: "edit-chapters",
      subjectId: actionTarget.dataset.subject,
    };
    render();
    return;
  }

  if (action === "open-task-modal") {
    ui.modal = {
      type: "task-editor",
      taskId: actionTarget.dataset.taskId || null,
      subjectId: actionTarget.dataset.subject || "",
      formId: actionTarget.dataset.form || "",
      chapter: actionTarget.dataset.chapter || "",
    };
    render();
    return;
  }

  if (action === "close-modal") {
    ui.modal = null;
    render();
    return;
  }

  if (action === "toggle-task") {
    toggleTask(actionTarget.dataset.taskId);
    return;
  }

  if (action === "delete-task") {
    deleteTask(actionTarget.dataset.taskId);
    return;
  }

  if (action === "buy-item") {
    buyItem(actionTarget.dataset.itemId);
    return;
  }

  if (action === "use-item") {
    useShopItem(actionTarget.dataset.itemId);
  }
}

function handleSubmit(event) {
  const form = event.target;
  if (form.id === "edit-chapters-form") {
    event.preventDefault();
    submitChapterEdit(form);
    return;
  }

  if (form.id === "task-form") {
    event.preventDefault();
    submitTaskForm(form);
  }
}

function handleChange(event) {
  if (!ui.modal || ui.modal.type !== "task-editor") {
    return;
  }

  const target = event.target;
  if (target.id === "task-subject") {
    ui.modal.subjectId = target.value;
    ui.modal.formId = "f1";
    ui.modal.chapter = "1";
    render();
    return;
  }

  if (target.id === "task-form") {
    ui.modal.formId = target.value;
    ui.modal.chapter = "1";
    render();
  }
}

function persistAndRender() {
  rolloverState(state);
  saveState();
  render();
}

function loadState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      return createDefaultState();
    }
    return normalizeState(JSON.parse(saved));
  } catch (error) {
    return createDefaultState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function createDefaultState() {
  const today = getTodayKey();
  const yesterday = shiftDate(today, -1);

  return {
    onboarded: false,
    flowers: 86,
    streak: 7,
    lastDailyGoalDate: yesterday,
    lastOpenedDate: today,
    lastEncouragement: "",
    purchases: [],
    bunny: {
      equipped: {
        ribbon: false,
        hat: false,
        house: false,
        garden: false,
      },
      lastFedAt: "",
      mood: "",
    },
    subjects: {
      science: createSubject([14, 12, 21], [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5, 6]]),
      history: createSubject([12, 12, 12], [[1, 2, 3, 4], [1, 2, 3, 4], [1, 2, 3, 4]]),
      math: createSubject([14, 14, 14], [[1, 2, 3, 4, 5], [1, 2, 3, 4, 5], [1, 2, 3, 4, 5]]),
    },
    dailyPlans: {
      [today]: {
        goalClaimed: false,
        tasks: [
          createTask("science", "f2", 5, true, true),
          createTask("history", "f1", 3, false, false),
          createTask("math", "f3", 7, false, false),
        ],
      },
    },
  };
}

function normalizeState(savedState) {
  const base = createDefaultState();
  const next = {
    ...base,
    ...savedState,
    purchases: Array.isArray(savedState?.purchases) ? savedState.purchases : [],
    bunny: {
      equipped: {
        ...base.bunny.equipped,
        ...(savedState?.bunny?.equipped || {}),
      },
      lastFedAt: savedState?.bunny?.lastFedAt || "",
      mood: savedState?.bunny?.mood || "",
    },
    dailyPlans: typeof savedState?.dailyPlans === "object" && savedState.dailyPlans ? savedState.dailyPlans : {},
    subjects: {},
  };

  Object.keys(SUBJECT_META).forEach((subjectId) => {
    const fallback = base.subjects[subjectId];
    const source = savedState?.subjects?.[subjectId] || fallback;

    next.subjects[subjectId] = {
      forms: fallback.forms.map((fallbackForm, index) => {
        const sourceForm = source?.forms?.[index] || fallbackForm;
        const totalChapters = sanitizeChapterCount(sourceForm.totalChapters, fallbackForm.totalChapters);
        const chapters = Array.from({ length: totalChapters }, (_, chapterIndex) => {
          const sourceChapter = sourceForm?.chapters?.[chapterIndex];
          return {
            done: Boolean(sourceChapter?.done),
            rewarded: Boolean(sourceChapter?.rewarded),
          };
        });

        return {
          id: fallbackForm.id,
          label: fallbackForm.label,
          totalChapters,
          chapters,
        };
      }),
    };
  });

  Object.keys(next.dailyPlans).forEach((dateKey) => {
    const plan = next.dailyPlans[dateKey] || {};
    next.dailyPlans[dateKey] = {
      goalClaimed: Boolean(plan.goalClaimed),
      tasks: Array.isArray(plan.tasks)
        ? plan.tasks.map((task) => ({
            id: task.id || createId(),
            subjectId: task.subjectId || "science",
            formId: task.formId || "f1",
            chapter: Number(task.chapter) || 1,
            completed: Boolean(task.completed),
            rewardClaimed: Boolean(task.rewardClaimed),
          }))
        : [],
    };
  });

  return next;
}

function createSubject(counts, completedByForm) {
  return {
    forms: counts.map((count, index) => ({
      id: `f${index + 1}`,
      label: `Form ${index + 1}`,
      totalChapters: count,
      chapters: Array.from({ length: count }, (_, chapterIndex) => ({
        done: completedByForm[index].includes(chapterIndex + 1),
        rewarded: completedByForm[index].includes(chapterIndex + 1),
      })),
    })),
  };
}

function createTask(subjectId, formId, chapter, completed, rewardClaimed) {
  return {
    id: createId(),
    subjectId,
    formId,
    chapter,
    completed,
    rewardClaimed,
  };
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function shiftDate(dateKey, amount) {
  const date = new Date(`${dateKey}T00:00:00`);
  date.setDate(date.getDate() + amount);
  return date.toISOString().slice(0, 10);
}

function rolloverState(nextState) {
  const today = getTodayKey();
  const yesterday = shiftDate(today, -1);

  if (nextState.lastOpenedDate && nextState.lastOpenedDate < today && nextState.lastDailyGoalDate !== yesterday) {
    nextState.streak = 0;
    nextState.lastEncouragement = "Your bunny is waiting for you! 🐰";
  }

  if (!nextState.dailyPlans[today]) {
    nextState.dailyPlans[today] = {
      goalClaimed: false,
      tasks: [],
    };
  }

  nextState.lastOpenedDate = today;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) {
    return "Good morning! 👋";
  }
  if (hour < 18) {
    return "Good afternoon! 👋";
  }
  return "Good evening! 👋";
}

function sanitizeChapterCount(value, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }
  return Math.floor(parsed);
}

function getSubject(subjectId) {
  return state.subjects[subjectId];
}

function getForm(subjectId, formId) {
  return getSubject(subjectId).forms.find((form) => form.id === formId);
}

function getTodayPlan() {
  rolloverState(state);
  return state.dailyPlans[getTodayKey()];
}

function countCompletedChapters(chapters) {
  return chapters.filter((chapter) => chapter.done).length;
}

function getFormProgress(subjectId, formId) {
  const form = getForm(subjectId, formId);
  const completed = countCompletedChapters(form.chapters);
  const total = form.totalChapters;
  return {
    completed,
    total,
    remaining: Math.max(total - completed, 0),
    percentage: total ? Math.round((completed / total) * 100) : 0,
  };
}

function getSubjectProgress(subjectId) {
  const subject = getSubject(subjectId);
  const totals = subject.forms.reduce(
    (accumulator, form) => {
      accumulator.completed += countCompletedChapters(form.chapters);
      accumulator.total += form.totalChapters;
      return accumulator;
    },
    { completed: 0, total: 0 }
  );

  return {
    completed: totals.completed,
    total: totals.total,
    remaining: Math.max(totals.total - totals.completed, 0),
    percentage: totals.total ? Math.round((totals.completed / totals.total) * 100) : 0,
  };
}

function getOverallProgress() {
  return Object.keys(SUBJECT_META).reduce(
    (accumulator, subjectId) => {
      const progress = getSubjectProgress(subjectId);
      accumulator.completed += progress.completed;
      accumulator.total += progress.total;
      return accumulator;
    },
    { completed: 0, total: 0 }
  );
}

function getCurrentBunnyStage() {
  const streak = Math.max(state.streak, 1);
  return BUNNY_STAGES.find((stage) => streak >= stage.min && streak <= stage.max) || BUNNY_STAGES[BUNNY_STAGES.length - 1];
}

function render() {
  const app = document.getElementById("app");
  app.innerHTML = state.onboarded ? renderMainApp() : renderLandingScreen();

  const modalRoot = document.getElementById("modal-root");
  modalRoot.innerHTML = ui.modal ? renderModal() : "";
}

function renderLandingScreen() {
  return `
    <main class="screen hero">
      <div class="brand-mark">✿</div>
      <div class="hero-copy">
        <h1>Study <span class="accent">Bunny</span></h1>
        <div class="hero-bunny">${renderBunnySVG(getCurrentBunnyStage().name, true)}</div>
        <p class="subtitle">Track · Plan · Study</p>
        <p class="subtitle">Grow your Bunny one study day at a time.</p>
      </div>
      <div class="screen-stack">
        <button class="cta-button" data-action="start">Let's Start!</button>
        <p class="helper-text">Already have an account? <span class="linkish">Log in</span></p>
      </div>
    </main>
  `;
}

function renderMainApp() {
  return `
    ${renderCurrentScreen()}
    ${renderNavBar()}
  `;
}

function renderCurrentScreen() {
  if (ui.screen === "subject" && ui.subjectId) {
    return renderSubjectScreen(ui.subjectId);
  }

  if (ui.screen === "form" && ui.subjectId && ui.formId) {
    return renderFormScreen(ui.subjectId, ui.formId);
  }

  if (ui.tab === "learn") {
    return renderLearnScreen();
  }

  if (ui.tab === "plan") {
    return renderPlanScreen();
  }

  if (ui.tab === "bunny") {
    return renderBunnyScreen();
  }

  return renderHomeScreen();
}

function renderHomeScreen() {
  const todayPlan = getTodayPlan();
  const overall = getOverallProgress();

  return `
    <main class="screen">
      <div class="top-row">
        <div class="header-block">
          <h1 class="page-title">${getGreeting()}</h1>
          <p class="subtitle">Track your UEC Junior progress with your bunny.</p>
        </div>
        <button class="icon-button" data-action="nav" data-tab="bunny" aria-label="Open Bunny">🐰</button>
      </div>

      <section class="stats-grid">
        <div class="stat-card">
          <span class="stat-title">Day Streak</span>
          <strong class="stat-value">🔥 ${state.streak}</strong>
        </div>
        <div class="stat-card">
          <span class="stat-title">Flowers</span>
          <strong class="stat-value">🌸 ${state.flowers}</strong>
        </div>
      </section>

      <section class="screen-stack">
        <div class="section-heading">
          <h2 class="section-title">Overall Progress</h2>
          <span class="label">${overall.total ? Math.round((overall.completed / overall.total) * 100) : 0}% complete</span>
        </div>
        <div class="overview-grid">
          ${Object.keys(SUBJECT_META)
            .map((subjectId) => renderOverviewCard(subjectId))
            .join("")}
        </div>
      </section>

      <section class="screen-stack">
        <div class="section-heading">
          <h2 class="section-title">Today's Plan</h2>
          <button class="secondary-button" data-action="nav" data-tab="plan">Open Plan</button>
        </div>
        ${
          todayPlan.tasks.length
            ? todayPlan.tasks.map((task) => renderTaskCard(task, true)).join("")
            : `
              <div class="empty-card">
                <strong>No tasks yet</strong>
                <p class="helper-text">Add up to 3 study tasks for today.</p>
                <button class="cta-button" data-action="open-task-modal">Add Task</button>
              </div>
            `
        }
      </section>
    </main>
  `;
}

function renderOverviewCard(subjectId) {
  const meta = SUBJECT_META[subjectId];
  const progress = getSubjectProgress(subjectId);

  return `
    <button class="overview-card" data-action="open-subject" data-subject="${subjectId}">
      <div class="overview-header">
        <div class="overview-meta">
          <p class="overview-title">${meta.emoji} ${meta.name}</p>
          <p class="helper-text">${progress.completed} / ${progress.total} Chapters</p>
        </div>
        <span class="overview-icon">${subjectIcon(subjectId)}</span>
      </div>
      <div class="overview-body">
        <div class="progress-line">
          <div class="progress-fill ${meta.theme}" style="width: ${progress.percentage}%"></div>
        </div>
        <div class="progress-legend">
          <span>${progress.remaining} chapters remaining</span>
          <span>${progress.percentage}%</span>
        </div>
      </div>
    </button>
  `;
}

function renderLearnScreen() {
  return `
    <main class="screen">
      <div class="top-row">
        <div class="header-block">
          <h1 class="page-title">Learn</h1>
          <p class="subtitle">Track your UEC Junior syllabus</p>
        </div>
        <div class="brand-mark">🌸</div>
      </div>
      <section class="subject-list">
        ${Object.keys(SUBJECT_META)
          .map((subjectId) => renderLearnCard(subjectId))
          .join("")}
      </section>
    </main>
  `;
}

function renderLearnCard(subjectId) {
  const meta = SUBJECT_META[subjectId];
  const progress = getSubjectProgress(subjectId);

  return `
    <button class="subject-card clickable ${meta.theme}" data-action="open-subject" data-subject="${subjectId}">
      <div class="subject-topline">
        <div class="subject-meta">
          <h2 class="subject-name">${meta.emoji} ${meta.name}</h2>
          <p class="helper-text">${progress.total} Chapters</p>
        </div>
        <span class="subject-icon">${subjectIcon(subjectId)}</span>
      </div>
      <div class="progress-line">
        <div class="progress-fill ${meta.theme}" style="width: ${progress.percentage}%"></div>
      </div>
      <div class="progress-legend">
        <span>${progress.completed} completed</span>
        <span>${progress.percentage}%</span>
      </div>
    </button>
  `;
}

function renderSubjectScreen(subjectId) {
  const meta = SUBJECT_META[subjectId];
  const subject = getSubject(subjectId);
  const overall = getSubjectProgress(subjectId);

  return `
    <main class="screen">
      <div class="top-row">
        <button class="icon-button" data-action="back" data-destination="learn" aria-label="Back">←</button>
        <div class="header-block" style="flex: 1;">
          <h1 class="page-title">${meta.emoji} ${meta.name}</h1>
          <p class="subtitle">Your progress by form</p>
        </div>
        <button class="icon-button" data-action="open-edit-chapters" data-subject="${subjectId}" aria-label="Edit chapters">⚙️</button>
      </div>

      <section class="screen-stack">
        ${subject.forms
          .map((form) => {
            const progress = getFormProgress(subjectId, form.id);
            return `
              <button class="form-card" data-action="open-form" data-subject="${subjectId}" data-form="${form.id}">
                <div class="row-between">
                  <strong>${form.label}</strong>
                  <span class="label">${progress.percentage}%</span>
                </div>
                <div class="progress-legend">
                  <span>${progress.completed} / ${progress.total} Completed</span>
                  <span>${progress.remaining} left</span>
                </div>
                <div class="progress-line">
                  <div class="progress-fill ${meta.theme}" style="width: ${progress.percentage}%"></div>
                </div>
              </button>
            `;
          })
          .join("")}
      </section>

      <section class="summary-card">
        <div class="overview-header">
          <div>
            <h2 class="section-title">${meta.name} Overall</h2>
            <p class="helper-text">${overall.completed} / ${overall.total} Completed</p>
          </div>
          <div class="hero-bunny" style="max-width: 84px;">${renderMiniBunny()}</div>
        </div>
        <div class="card-stack">
          <div class="progress-line">
            <div class="progress-fill ${meta.theme}" style="width: ${overall.percentage}%"></div>
          </div>
          <div class="progress-legend">
            <span>${overall.remaining} Chapters Remaining</span>
            <span>${overall.percentage}%</span>
          </div>
        </div>
      </section>
    </main>
  `;
}

function renderFormScreen(subjectId, formId) {
  const meta = SUBJECT_META[subjectId];
  const form = getForm(subjectId, formId);
  const progress = getFormProgress(subjectId, formId);

  return `
    <main class="screen">
      <div class="top-row">
        <button class="icon-button" data-action="back" data-destination="subject" aria-label="Back">←</button>
        <div class="header-block" style="flex: 1;">
          <h1 class="page-title">${meta.name} · ${form.label}</h1>
          <p class="subtitle">${progress.completed} / ${progress.total} Completed</p>
        </div>
        <span class="chip">${progress.percentage}%</span>
      </div>

      <section class="chapter-layout">
        <div class="card-stack">
          <div class="progress-line">
            <div class="progress-fill ${meta.theme}" style="width: ${progress.percentage}%"></div>
          </div>
          <div class="progress-legend">
            <span>${progress.remaining} chapters remaining</span>
            <span>${progress.percentage}%</span>
          </div>
        </div>

        <div class="section-heading">
          <h2 class="section-title">Chapters</h2>
          <button
            class="secondary-button"
            data-action="open-task-modal"
            data-subject="${subjectId}"
            data-form="${formId}"
          >
            Add to Plan
          </button>
        </div>

        <div class="chapter-grid">
          ${form.chapters
            .map(
              (chapter, index) => `
                <button
                  class="chapter-card ${chapter.done ? "done" : ""}"
                  data-action="toggle-chapter"
                  data-subject="${subjectId}"
                  data-form="${formId}"
                  data-index="${index}"
                >
                  <span class="chapter-index">${String(index + 1).padStart(2, "0")}</span>
                  <span class="chapter-status">${chapter.done ? "✓" : "○"}</span>
                </button>
              `
            )
            .join("")}
        </div>

        <div class="banner-card">
          <p class="helper-text">Tap a chapter card to toggle progress. Add any chapter to today's study plan from here.</p>
        </div>
      </section>
    </main>
  `;
}

function renderPlanScreen() {
  const todayPlan = getTodayPlan();
  const allDone = todayPlan.tasks.length > 0 && todayPlan.tasks.every((task) => task.completed);

  return `
    <main class="screen">
      <div class="top-row">
        <div class="header-block">
          <h1 class="page-title">Today's Plan</h1>
          <p class="subtitle">Up to 3 study tasks per day</p>
        </div>
        <button class="icon-button" data-action="open-task-modal" aria-label="Add task">＋</button>
      </div>

      <section class="plan-list">
        ${
          todayPlan.tasks.length
            ? todayPlan.tasks.map((task) => renderTaskCard(task, false)).join("")
            : `
              <div class="empty-card">
                <strong>Your plan is empty</strong>
                <p class="helper-text">Choose a subject, form, and chapter to study today.</p>
                <button class="cta-button" data-action="open-task-modal">Add Task</button>
              </div>
            `
        }
      </section>

      <section class="banner-card">
        <div class="row-between">
          <div>
            <h2 class="section-title">${allDone ? "Daily Goal Complete! 🎉" : "Complete all tasks"}</h2>
            <p class="helper-text">${allDone ? "+5 🌸 bonus already claimed for today." : "+5 🌸 Bonus when every task is done."}</p>
          </div>
          <div class="price-pill">🎁 +5</div>
        </div>
      </section>
    </main>
  `;
}

function renderTaskCard(task, compact) {
  const meta = SUBJECT_META[task.subjectId];
  const formNumber = task.formId.replace("f", "F");
  return `
    <div class="task-card">
      <div class="task-main">
        <button class="checkbox ${task.completed ? "done" : ""}" data-action="toggle-task" data-task-id="${task.id}">
          ${task.completed ? "✓" : ""}
        </button>
        <div class="task-copy">
          <strong class="task-name">${meta.emoji} ${meta.name}</strong>
          <span class="helper-text">${formNumber} Chapter ${task.chapter}</span>
        </div>
        ${task.rewardClaimed ? '<span class="task-reward">+2 🌸</span>' : ""}
      </div>
      ${
        compact
          ? ""
          : `
            <div class="task-actions">
              <button
                class="mini-button"
                data-action="open-task-modal"
                data-task-id="${task.id}"
                data-subject="${task.subjectId}"
                data-form="${task.formId}"
                data-chapter="${task.chapter}"
              >
                Edit
              </button>
              <button class="mini-button" data-action="delete-task" data-task-id="${task.id}">Delete</button>
            </div>
          `
      }
    </div>
  `;
}

function renderBunnyScreen() {
  const stage = getCurrentBunnyStage();
  const activeItems = getActiveBunnyItems();

  return `
    <main class="screen">
      <div class="top-row">
        <div class="header-block">
          <h1 class="page-title">🐰 My Bunny</h1>
          <p class="subtitle">Your bunny grows with your streak</p>
        </div>
        <span class="chip">🌸 ${state.flowers}</span>
      </div>

      <section class="stats-grid">
        <div class="stat-card">
          <span class="stat-title">Day Streak</span>
          <strong class="stat-value">🔥 ${state.streak}</strong>
        </div>
        <div class="stat-card">
          <span class="stat-title">Flowers</span>
          <strong class="stat-value">🌸 ${state.flowers}</strong>
        </div>
      </section>

      <section class="card bunny-stage">
        ${renderBunnySVG(stage.name, false)}
        <h2 class="bunny-name">${stage.name}</h2>
        <p class="helper-text bunny-tip">${getBunnyMessage()}</p>
        ${
          activeItems.length
            ? `
              <div class="pill-row bunny-pills">
                ${activeItems.map((item) => `<span class="chip">${item}</span>`).join("")}
              </div>
            `
            : ""
        }
      </section>

      <section class="screen-stack">
        <div class="section-heading">
          <h2 class="section-title">Bunny Growth</h2>
          <span class="label">${stage.label}</span>
        </div>
        <div class="growth-list">
          ${BUNNY_STAGES.map((item) => renderGrowthCard(item, stage.name)).join("")}
        </div>
      </section>

      <section class="screen-stack">
        <div class="section-heading">
          <h2 class="section-title">Bunny Shop</h2>
          <span class="label">Spend flowers on simple decorations</span>
        </div>
        <div class="shop-list">
          ${SHOP_ITEMS.map((item) => renderShopCard(item)).join("")}
        </div>
      </section>
    </main>
  `;
}

function renderGrowthCard(item, activeName) {
  return `
    <div class="growth-card ${item.name === activeName ? "active" : ""}">
      <div class="growth-copy">
        <span class="label">${item.label}</span>
        <h3 class="growth-title">${item.name}</h3>
      </div>
      <span class="chip">${item.name === activeName ? "Now" : "Next"}</span>
    </div>
  `;
}

function renderShopCard(item) {
  const purchased = state.purchases.includes(item.id);
  const disabled = !purchased && state.flowers < item.price;
  const label = getShopActionLabel(item.id, purchased);
  const description = getShopDescription(item.id, purchased);

  return `
    <button
      class="shop-card"
      ${disabled ? "disabled" : ""}
      data-action="${purchased ? "use-item" : "buy-item"}"
      data-item-id="${item.id}"
    >
      <div class="shop-copy">
        <h3 class="shop-title">${item.emoji} ${item.name}</h3>
        <p class="helper-text">${description}</p>
      </div>
      <span class="price-pill ${purchased ? "purchased-pill" : ""}">${purchased ? label : `${item.price} 🌸`}</span>
    </button>
  `;
}

function renderModal() {
  if (ui.modal.type === "edit-chapters") {
    return renderEditChaptersModal(ui.modal.subjectId);
  }

  if (ui.modal.type === "task-editor") {
    return renderTaskModal();
  }

  return "";
}

function renderEditChaptersModal(subjectId) {
  const meta = SUBJECT_META[subjectId];
  const subject = getSubject(subjectId);
  return `
    <div class="modal-backdrop">
      <div class="modal">
        <div class="top-row">
          <div class="header-block">
            <h3>Edit Chapters</h3>
            <p class="subtitle">Update the number of chapters for ${meta.name}</p>
          </div>
          <button class="icon-button" data-action="close-modal" aria-label="Close">✕</button>
        </div>
        <form id="edit-chapters-form" class="modal-stack" data-subject="${subjectId}">
          ${subject.forms
            .map(
              (form) => `
                <div class="field">
                  <label for="${subjectId}-${form.id}">${form.label}</label>
                  <input id="${subjectId}-${form.id}" name="${form.id}" type="number" min="0" value="${form.totalChapters}" />
                </div>
              `
            )
            .join("")}
          <div class="modal-actions">
            <button type="button" class="ghost-button" data-action="close-modal">Cancel</button>
            <button type="submit" class="cta-button">Save Changes</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderTaskModal() {
  const todayPlan = getTodayPlan();
  const editingTask = todayPlan.tasks.find((task) => task.id === ui.modal.taskId);
  const selectedSubject = ui.modal.subjectId || editingTask?.subjectId || "science";
  const selectedForm = ui.modal.formId || editingTask?.formId || "f1";
  const selectedChapter = ui.modal.chapter || String(editingTask?.chapter || 1);
  const chapterOptions = getForm(selectedSubject, selectedForm).chapters.length;
  const noChapters = chapterOptions === 0;

  return `
    <div class="modal-backdrop">
      <div class="modal">
        <div class="top-row">
          <div class="header-block">
            <h3>${editingTask ? "Edit Task" : "Add Task"}</h3>
            <p class="subtitle">Connect your plan with your chapter tracker</p>
          </div>
          <button class="icon-button" data-action="close-modal" aria-label="Close">✕</button>
        </div>
        <form id="task-form" class="modal-stack" data-task-id="${editingTask?.id || ""}">
          <div class="field">
            <label for="task-subject">Subject</label>
            <select id="task-subject" name="subjectId">
              ${Object.keys(SUBJECT_META)
                .map(
                  (subjectId) => `
                    <option value="${subjectId}" ${subjectId === selectedSubject ? "selected" : ""}>
                      ${SUBJECT_META[subjectId].emoji} ${SUBJECT_META[subjectId].name}
                    </option>
                  `
                )
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="task-form">Form</label>
            <select id="task-form" name="formId">
              ${["f1", "f2", "f3"]
                .map(
                  (formId, index) => `
                    <option value="${formId}" ${formId === selectedForm ? "selected" : ""}>
                      Form ${index + 1}
                    </option>
                  `
                )
                .join("")}
            </select>
          </div>
          <div class="field">
            <label for="task-chapter">Chapter</label>
            <select id="task-chapter" name="chapter">
              ${Array.from({ length: chapterOptions }, (_, index) => index + 1)
                .map(
                  (value) => `
                    <option value="${value}" ${String(value) === String(selectedChapter) ? "selected" : ""}>
                      Chapter ${value}
                    </option>
                  `
                )
                .join("")}
            </select>
          </div>
          <p class="helper-text">
            ${
              noChapters
                ? "Set at least 1 chapter in this form before adding it to your plan."
                : "Task limit: 3 per day."
            }
          </p>
          <div class="modal-actions">
            <button type="button" class="ghost-button" data-action="close-modal">Cancel</button>
            <button type="submit" class="cta-button" ${noChapters ? "disabled" : ""}>
              ${editingTask ? "Save Task" : "Add to Plan"}
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderNavBar() {
  const items = [
    { id: "home", emoji: "🏠", label: "Home" },
    { id: "learn", emoji: "📚", label: "Learn" },
    { id: "plan", emoji: "📅", label: "Plan" },
    { id: "bunny", emoji: "🐰", label: "Bunny" },
  ];

  return `
    <nav class="nav-bar" aria-label="Bottom navigation">
      ${items
        .map(
          (item) => `
            <button class="nav-item ${ui.tab === item.id ? "active" : ""}" data-action="nav" data-tab="${item.id}">
              <span class="nav-icon">${item.emoji}</span>
              <span>${item.label}</span>
            </button>
          `
        )
        .join("")}
    </nav>
  `;
}

function subjectIcon(subjectId) {
  if (subjectId === "science") {
    return "⚗️";
  }
  if (subjectId === "history") {
    return "🏛️";
  }
  return "🧮";
}

function toggleChapter(subjectId, formId, index) {
  const chapter = getForm(subjectId, formId).chapters[index];
  chapter.done = !chapter.done;

  if (chapter.done && !chapter.rewarded) {
    chapter.rewarded = true;
    state.flowers += 5;
    showToast("Chapter complete! +5 🌸");
  } else if (!chapter.done) {
    showToast("Chapter unchecked.");
  }

  persistAndRender();
}

function submitChapterEdit(formElement) {
  const subjectId = formElement.dataset.subject;
  const subject = getSubject(subjectId);
  const nextCounts = subject.forms.map((existingForm) =>
    sanitizeChapterCount(new FormData(formElement).get(existingForm.id), existingForm.totalChapters)
  );

  const shouldWarn = subject.forms.some((existingForm, formIndex) => {
    const nextCount = nextCounts[formIndex];
    if (nextCount >= existingForm.totalChapters) {
      return false;
    }
    return existingForm.chapters.slice(nextCount).some((chapter) => chapter.done || chapter.rewarded);
  });

  if (
    shouldWarn &&
    !window.confirm(
      "Are you sure?\n\nReducing the number of chapters may hide some existing chapter records from your progress."
    )
  ) {
    return;
  }

  subject.forms.forEach((existingForm, index) => {
    const nextCount = nextCounts[index];
    if (nextCount > existingForm.totalChapters) {
      const added = Array.from({ length: nextCount - existingForm.totalChapters }, () => ({
        done: false,
        rewarded: false,
      }));
      existingForm.chapters = existingForm.chapters.concat(added);
    } else if (nextCount < existingForm.totalChapters) {
      existingForm.chapters = existingForm.chapters.slice(0, nextCount);
    }

    existingForm.totalChapters = nextCount;
  });

  Object.values(state.dailyPlans).forEach((plan) => {
    plan.tasks = plan.tasks.filter((task) => {
      if (task.subjectId !== subjectId) {
        return true;
      }
      const limit = getForm(subjectId, task.formId).totalChapters;
      return task.chapter <= limit;
    });
  });

  ui.modal = null;
  showToast("Chapter counts updated.");
  persistAndRender();
}

function submitTaskForm(formElement) {
  const todayPlan = getTodayPlan();
  const formData = new FormData(formElement);
  const editingTaskId = formElement.dataset.taskId;
  const nextTask = {
    id: editingTaskId || createId(),
    subjectId: String(formData.get("subjectId")),
    formId: String(formData.get("formId")),
    chapter: Number(formData.get("chapter")),
    completed: false,
    rewardClaimed: false,
  };

  const chapterCount = getForm(nextTask.subjectId, nextTask.formId).totalChapters;
  if (chapterCount === 0) {
    showToast("Set your chapter count before adding this task.");
    return;
  }

  if (nextTask.chapter > chapterCount) {
    showToast("That chapter does not exist in the selected form yet.");
    return;
  }

  if (editingTaskId) {
    const existingTask = todayPlan.tasks.find((task) => task.id === editingTaskId);
    if (existingTask) {
      existingTask.subjectId = nextTask.subjectId;
      existingTask.formId = nextTask.formId;
      existingTask.chapter = nextTask.chapter;
    }
    showToast("Task updated.");
  } else {
    if (todayPlan.tasks.length >= 3) {
      showToast("You can only keep 3 tasks in today's plan.");
      return;
    }
    todayPlan.tasks.push(nextTask);
    showToast("Task added to today's plan.");
  }

  ui.modal = null;
  persistAndRender();
}

function toggleTask(taskId) {
  const todayPlan = getTodayPlan();
  const task = todayPlan.tasks.find((entry) => entry.id === taskId);
  if (!task) {
    return;
  }

  task.completed = !task.completed;

  if (task.completed) {
    if (!task.rewardClaimed) {
      task.rewardClaimed = true;
      state.flowers += 2;
      showToast("Task complete! +2 🌸");
    }

    const linkedChapter = getForm(task.subjectId, task.formId).chapters[task.chapter - 1];
    if (linkedChapter && !linkedChapter.done) {
      linkedChapter.done = true;
      if (!linkedChapter.rewarded) {
        linkedChapter.rewarded = true;
        state.flowers += 5;
        showToast("Task complete! Chapter checked and +5 🌸 earned.");
      }
    }

    if (todayPlan.tasks.length > 0 && todayPlan.tasks.every((entry) => entry.completed) && !todayPlan.goalClaimed) {
      todayPlan.goalClaimed = true;
      state.flowers += 5;
      updateStreak();
      showToast("Daily Goal Complete! +5 🌸");
    }
  } else {
    showToast("Task marked as not completed.");
  }

  persistAndRender();
}

function updateStreak() {
  const today = getTodayKey();
  const yesterday = shiftDate(today, -1);

  if (state.lastDailyGoalDate === today) {
    return;
  }

  if (state.lastDailyGoalDate === yesterday) {
    state.streak += 1;
  } else {
    state.streak = 1;
  }

  state.lastDailyGoalDate = today;
  state.lastEncouragement = "";
}

function deleteTask(taskId) {
  const todayPlan = getTodayPlan();
  todayPlan.tasks = todayPlan.tasks.filter((task) => task.id !== taskId);
  showToast("Task removed.");
  persistAndRender();
}

function buyItem(itemId) {
  const item = SHOP_ITEMS.find((entry) => entry.id === itemId);
  if (!item || state.purchases.includes(itemId)) {
    return;
  }

  if (state.flowers < item.price) {
    showToast("Not enough flowers yet.");
    return;
  }

  state.flowers -= item.price;
  state.purchases.push(itemId);
  if (itemId === "carrot") {
    feedBunny();
    showToast(`${item.name} unlocked. Your bunny had a snack!`);
  } else {
    state.bunny.equipped[itemId] = true;
    state.bunny.mood = `${item.name} is now on your bunny.`;
    showToast(`${item.name} added and applied to your bunny.`);
  }
  persistAndRender();
}

function useShopItem(itemId) {
  if (!state.purchases.includes(itemId)) {
    return;
  }

  if (itemId === "carrot") {
    feedBunny();
    showToast("Yum! Your bunny enjoyed a carrot.");
    persistAndRender();
    return;
  }

  const isEquipped = Boolean(state.bunny.equipped[itemId]);
  state.bunny.equipped[itemId] = !isEquipped;
  state.bunny.mood = !isEquipped ? `${getShopItemName(itemId)} equipped.` : `${getShopItemName(itemId)} removed for now.`;
  showToast(!isEquipped ? `${getShopItemName(itemId)} applied to your bunny.` : `${getShopItemName(itemId)} removed.`);
  persistAndRender();
}

function feedBunny() {
  state.bunny.lastFedAt = new Date().toISOString();
  state.bunny.mood = "Yum! Your bunny is happily munching a carrot.";
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.remove("hidden");

  window.clearTimeout(showToast.timeoutId);
  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.add("hidden");
  }, 2200);
}

function renderMiniBunny() {
  return `
    <svg viewBox="0 0 120 120" role="img" aria-label="Mini bunny">
      <ellipse cx="36" cy="24" rx="10" ry="26" fill="#fff2f5" stroke="#eeb8c9" stroke-width="3"></ellipse>
      <ellipse cx="84" cy="24" rx="10" ry="26" fill="#fff2f5" stroke="#eeb8c9" stroke-width="3"></ellipse>
      <ellipse cx="60" cy="68" rx="34" ry="28" fill="#ffffff" stroke="#eeb8c9" stroke-width="3"></ellipse>
      <circle cx="48" cy="62" r="3.5" fill="#5b4348"></circle>
      <circle cx="72" cy="62" r="3.5" fill="#5b4348"></circle>
      <path d="M56 74 Q60 78 64 74" fill="none" stroke="#5b4348" stroke-width="3" stroke-linecap="round"></path>
      <circle cx="60" cy="70" r="4" fill="#f7a3b6"></circle>
    </svg>
  `;
}

function renderBunnySVG(stageName, sitting) {
  const scale = sitting ? 1 : Math.min(1.25, 0.85 + state.streak * 0.02);
  const crown = stageName === "Special Bunny";
  const bow = stageName === "Young Bunny" || stageName === "Growing Bunny" || stageName === "Big Bunny" || stageName === "Special Bunny";
  const flower = Boolean(state.bunny.equipped.garden);
  const ribbon = Boolean(state.bunny.equipped.ribbon);
  const hat = Boolean(state.bunny.equipped.hat);
  const house = Boolean(state.bunny.equipped.house);
  const carrotVisible = hasRecentCarrotFeed();

  return `
    <svg viewBox="0 0 320 280" role="img" aria-label="${stageName}">
      <g transform="translate(160 150) scale(${scale}) translate(-160 -150)">
        ${flower ? '<path d="M28 248 C70 218, 112 218, 148 250" fill="none" stroke="#b7ddb6" stroke-width="10" stroke-linecap="round"></path>' : ""}
        <ellipse cx="116" cy="66" rx="24" ry="62" fill="#fff3f7" stroke="#eeb8c9" stroke-width="5"></ellipse>
        <ellipse cx="203" cy="66" rx="24" ry="62" fill="#fff3f7" stroke="#eeb8c9" stroke-width="5"></ellipse>
        <ellipse cx="116" cy="72" rx="10" ry="36" fill="#fdd6e0"></ellipse>
        <ellipse cx="203" cy="72" rx="10" ry="36" fill="#fdd6e0"></ellipse>
        <ellipse cx="160" cy="172" rx="82" ry="70" fill="#ffffff" stroke="#eeb8c9" stroke-width="5"></ellipse>
        <ellipse cx="160" cy="150" rx="64" ry="56" fill="#fffdfd"></ellipse>
        <ellipse cx="128" cy="155" rx="7" ry="8" fill="#5b4348"></ellipse>
        <ellipse cx="193" cy="155" rx="7" ry="8" fill="#5b4348"></ellipse>
        <ellipse cx="160" cy="170" rx="8" ry="7" fill="#f7a3b6"></ellipse>
        <path d="M145 182 Q160 194 175 182" fill="none" stroke="#5b4348" stroke-width="5" stroke-linecap="round"></path>
        <circle cx="119" cy="173" r="8" fill="#ffd8e4"></circle>
        <circle cx="201" cy="173" r="8" fill="#ffd8e4"></circle>
        <ellipse cx="106" cy="232" rx="28" ry="18" fill="#ffffff" stroke="#eeb8c9" stroke-width="5"></ellipse>
        <ellipse cx="214" cy="232" rx="28" ry="18" fill="#ffffff" stroke="#eeb8c9" stroke-width="5"></ellipse>
        <ellipse cx="160" cy="226" rx="28" ry="18" fill="#fff8fb" stroke="#eeb8c9" stroke-width="5"></ellipse>
        ${ribbon || bow ? '<path d="M126 112 C112 92, 132 92, 145 108 C152 98, 170 98, 165 116 C160 129, 140 126, 126 112" fill="#f48ea9"></path>' : ""}
        ${hat ? '<path d="M116 112 H204 L188 91 H132 Z" fill="#7691cf"></path><rect x="126" y="85" width="68" height="10" rx="5" fill="#5979c4"></rect>' : ""}
        ${crown ? '<path d="M120 100 L136 70 L160 96 L184 70 L200 100 Z" fill="#ffd86d" stroke="#e6b94e" stroke-width="4"></path>' : ""}
        ${carrotVisible ? '<path d="M222 176 C238 157, 259 159, 264 171 C252 186, 236 189, 222 176" fill="#f4a353"></path><path d="M261 171 C273 160, 280 165, 277 178" fill="none" stroke="#78b97f" stroke-width="5" stroke-linecap="round"></path>' : ""}
        ${house ? '<path d="M232 252 L278 214 L316 252 Z" fill="#ffcfca" stroke="#e6a0a7" stroke-width="4"></path><rect x="244" y="252" width="58" height="26" rx="6" fill="#fff6e8" stroke="#e6a0a7" stroke-width="4"></rect>' : ""}
      </g>
      ${flower ? '<circle cx="42" cy="228" r="10" fill="#ffd9ea"></circle><circle cx="42" cy="228" r="4" fill="#ffe894"></circle><path d="M42 238 V268" stroke="#86c98f" stroke-width="4" stroke-linecap="round"></path>' : ""}
      ${flower ? '<circle cx="76" cy="240" r="8" fill="#ffd9ea"></circle><circle cx="76" cy="240" r="3" fill="#ffe894"></circle><path d="M76 248 V268" stroke="#86c98f" stroke-width="4" stroke-linecap="round"></path>' : ""}
    </svg>
  `;
}

function hasRecentCarrotFeed() {
  if (!state.bunny.lastFedAt) {
    return false;
  }

  const elapsed = Date.now() - new Date(state.bunny.lastFedAt).getTime();
  return elapsed < 1000 * 60 * 20;
}

function getBunnyMessage() {
  if (state.bunny.mood) {
    return state.bunny.mood;
  }

  return state.lastEncouragement || "Keep studying to help your bunny grow!";
}

function getActiveBunnyItems() {
  const labels = [];

  if (state.bunny.equipped.ribbon) {
    labels.push("🎀 Ribbon On");
  }
  if (state.bunny.equipped.hat) {
    labels.push("🎩 Hat On");
  }
  if (state.bunny.equipped.house) {
    labels.push("🏠 House Placed");
  }
  if (state.bunny.equipped.garden) {
    labels.push("🌳 Garden Ready");
  }
  if (hasRecentCarrotFeed()) {
    labels.push("🥕 Snack Time");
  }

  return labels;
}

function getShopItemName(itemId) {
  return SHOP_ITEMS.find((item) => item.id === itemId)?.name || "Item";
}

function getShopActionLabel(itemId, purchased) {
  if (!purchased) {
    return "";
  }

  if (itemId === "carrot") {
    return "Feed";
  }

  if (state.bunny.equipped[itemId]) {
    if (itemId === "house" || itemId === "garden") {
      return "Remove";
    }
    return "Take Off";
  }

  if (itemId === "house" || itemId === "garden") {
    return "Place";
  }

  return "Wear";
}

function getShopDescription(itemId, purchased) {
  if (!purchased) {
    if (itemId === "carrot") {
      return "Unlock a snack action for your bunny";
    }
    return "Buy and use it on your bunny";
  }

  if (itemId === "carrot") {
    return "Tap to feed your bunny now";
  }

  if (state.bunny.equipped[itemId]) {
    return itemId === "house" || itemId === "garden"
      ? "Currently placed around your bunny"
      : "Currently on your bunny";
  }

  return itemId === "house" || itemId === "garden"
    ? "Owned. Tap to place it again"
    : "Owned. Tap to put it on";
}
