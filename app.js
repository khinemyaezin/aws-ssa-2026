const PROGRESS_KEY = "aws-saa-examcademy-progress";
const SAVED_KEY = "aws-saa-examcademy-saved";
const EXAM_HISTORY_KEY = "aws-saa-examcademy-exam-history";
const THEME_KEY = "aws-saa-examcademy-theme";
const EXAM_QUESTION_COUNT = 65;
const EXAM_DURATION_SECONDS = 130 * 60;

const dataset = window.__QUIZ_DATA__;
const allQuestions = dataset.questions;

const state = {
  mode: "browse", // browse | saved | learn | exam
  sort: "number", // number | random
  topic: "all",
  status: "all",
  perPage: 10,
  page: 1,
  learnIndex: 0,
  learnUnlearnedOnly: false,
  search: "",
  progress: loadJson(PROGRESS_KEY, {}),
  saved: new Set(loadJson(SAVED_KEY, [])),
  drafts: {},
  revealed: new Set(),
  shuffledOrder: shuffleIds(allQuestions.map((q) => q.number)),
  examOrder: [],
  examAnswers: {},
  examStarted: false,
  examSubmitted: false,
  examRemainingSeconds: EXAM_DURATION_SECONDS,
  examStartedAt: null,
  examElapsedSeconds: 0,
  examTimerId: null,
  examHistory: loadJson(EXAM_HISTORY_KEY, []),
  theme: loadTheme(),
};

const el = {
  sidebar: document.querySelector("#sidebar"),
  sidebarBackdrop: document.querySelector("#sidebarBackdrop"),
  menuToggle: document.querySelector("#menuToggle"),
  searchInput: document.querySelector("#searchInput"),
  navItems: document.querySelectorAll(".nav-item[data-mode]"),
  savedBadge: document.querySelector("#savedBadge"),
  answeredStat: document.querySelector("#answeredStat"),
  correctStat: document.querySelector("#correctStat"),
  accuracyStat: document.querySelector("#accuracyStat"),
  progressBarFill: document.querySelector("#progressBarFill"),
  resetProgress: document.querySelector("#resetProgress"),
  themeToggleBtn: document.querySelector("#themeToggleBtn"),
  mobileThemeToggle: document.querySelector("#mobileThemeToggle"),
  themeIcon: document.querySelector("#themeIcon"),
  themeLabel: document.querySelector("#themeLabel"),
  scrollTopBtn: document.querySelector("#scrollTopBtn"),
  modeLabel: document.querySelector("#modeLabel"),
  totalQuestionsCount: document.querySelector("#totalQuestionsCount"),
  examPanel: document.querySelector("#examPanel"),
  examProgressText: document.querySelector("#examProgressText"),
  examTimerBox: document.querySelector("#examTimerBox"),
  examTimer: document.querySelector("#examTimer"),
  startExamBtn: document.querySelector("#startExamBtn"),
  submitExamBtn: document.querySelector("#submitExamBtn"),
  examReport: document.querySelector("#examReport"),
  examResultBadge: document.querySelector("#examResultBadge"),
  examScoreTitle: document.querySelector("#examScoreTitle"),
  examScoreMeta: document.querySelector("#examScoreMeta"),
  examDomainBreakdown: document.querySelector("#examDomainBreakdown"),
  retakeExamBtn: document.querySelector("#retakeExamBtn"),
  learnPanel: document.querySelector("#learnPanel"),
  learnSectionTitle: document.querySelector("#learnSectionTitle"),
  learnProgressText: document.querySelector("#learnProgressText"),
  learnUnlearnedOnly: document.querySelector("#learnUnlearnedOnly"),
  learnSectionTabs: document.querySelector("#learnSectionTabs"),
  learnPrevBtn: document.querySelector("#learnPrevBtn"),
  learnNextBtn: document.querySelector("#learnNextBtn"),
  learnCounter: document.querySelector("#learnCounter"),
  learnJumpForm: document.querySelector("#learnJumpForm"),
  learnJumpInput: document.querySelector("#learnJumpInput"),
  examReadinessSection: document.querySelector("#examReadinessSection"),
  readinessScoreValue: document.querySelector("#readinessScoreValue"),
  readinessBadge: document.querySelector("#readinessBadge"),
  readinessSummaryText: document.querySelector("#readinessSummaryText"),
  readinessDomains: document.querySelector("#readinessDomains"),
  examHistoryList: document.querySelector("#examHistoryList"),
  clearHistoryBtn: document.querySelector("#clearHistoryBtn"),
  filterBar: document.querySelector("#filterBar"),
  sortSelect: document.querySelector("#sortSelect"),
  topicSelect: document.querySelector("#topicSelect"),
  statusSelect: document.querySelector("#statusSelect"),
  perPageSelect: document.querySelector("#perPageSelect"),
  resultsSummary: document.querySelector("#resultsSummary"),
  questionList: document.querySelector("#questionList"),
  paginationBar: document.querySelector("#paginationBar"),
  prevPageBtn: document.querySelector("#prevPageBtn"),
  nextPageBtn: document.querySelector("#nextPageBtn"),
  pageIndicator: document.querySelector("#pageIndicator"),
  pageJumpForm: document.querySelector("#pageJumpForm"),
  pageJumpInput: document.querySelector("#pageJumpInput"),
  cardTemplate: document.querySelector("#questionCardTemplate"),
};

init();

function init() {
  applyTheme();
  populateTopics();
  bindEvents();
  render();
}

function populateTopics() {
  const domains = Object.keys(dataset.domains || {}).sort();
  domains.forEach((domain) => {
    const opt = document.createElement("option");
    opt.value = domain;
    opt.textContent = `${domain} (${dataset.domains[domain]})`;
    el.topicSelect.appendChild(opt);
  });
}

function bindEvents() {
  el.menuToggle.addEventListener("click", () => toggleSidebar(true));
  el.sidebarBackdrop.addEventListener("click", () => toggleSidebar(false));

  el.navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.mode = btn.dataset.mode;
      state.page = 1;
      toggleSidebar(false);
      render();
    });
  });

  el.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value.trim().toLowerCase();
    state.page = 1;
    render();
  });

  el.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    if (state.sort === "random") {
      state.shuffledOrder = shuffleIds(allQuestions.map((q) => q.number));
    }
    state.page = 1;
    render();
  });

  el.topicSelect.addEventListener("change", (e) => {
    state.topic = e.target.value;
    state.page = 1;
    state.learnIndex = 0;
    render();
  });

  el.learnUnlearnedOnly.addEventListener("change", (e) => {
    state.learnUnlearnedOnly = e.target.checked;
    state.learnIndex = 0;
    render();
  });

  el.learnPrevBtn.addEventListener("click", () => {
    if (state.learnIndex > 0) {
      state.learnIndex -= 1;
      render();
    }
  });

  el.learnNextBtn.addEventListener("click", () => {
    state.learnIndex += 1;
    render();
  });

  el.learnJumpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = Number(el.learnJumpInput.value);
    if (target >= 1) {
      state.learnIndex = target - 1;
      el.learnJumpInput.value = "";
      render();
    }
  });

  el.statusSelect.addEventListener("change", (e) => {
    state.status = e.target.value;
    state.page = 1;
    render();
  });

  el.perPageSelect.addEventListener("change", (e) => {
    state.perPage = e.target.value === "all" ? Infinity : Number(e.target.value);
    state.page = 1;
    render();
  });

  el.startExamBtn.addEventListener("click", () => startNewExam());
  el.retakeExamBtn.addEventListener("click", () => startNewExam());
  el.submitExamBtn.addEventListener("click", () => submitExam());
  el.clearHistoryBtn.addEventListener("click", () => {
    state.examHistory = [];
    saveJson(EXAM_HISTORY_KEY, state.examHistory);
    render();
  });

  const handleThemeToggle = () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    saveTheme(state.theme);
    applyTheme();
  };
  el.themeToggleBtn.addEventListener("click", handleThemeToggle);
  if (el.mobileThemeToggle) {
    el.mobileThemeToggle.addEventListener("click", handleThemeToggle);
  }

  el.prevPageBtn.addEventListener("click", () => {
    if (state.page > 1) {
      state.page -= 1;
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  el.nextPageBtn.addEventListener("click", () => {
    state.page += 1;
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  el.pageJumpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const target = Number(el.pageJumpInput.value);
    if (target >= 1) {
      state.page = target;
      el.pageJumpInput.value = "";
      render();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  });

  el.scrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    toggleSidebar(false);
  });

  el.resetProgress.addEventListener("click", () => {
    state.progress = {};
    state.drafts = {};
    state.revealed.clear();
    saveJson(PROGRESS_KEY, state.progress);
    render();
  });
}

function startNewExam() {
  stopExamTimer();
  state.examOrder = shuffleIds(allQuestions.map((q) => q.number)).slice(0, EXAM_QUESTION_COUNT);
  state.examAnswers = {};
  state.examStarted = true;
  state.examSubmitted = false;
  state.examRemainingSeconds = EXAM_DURATION_SECONDS;
  state.examStartedAt = Date.now();
  state.examElapsedSeconds = 0;
  state.page = 1;
  state.revealed.clear();

  state.examTimerId = setInterval(() => {
    if (state.examSubmitted) {
      stopExamTimer();
      return;
    }
    state.examRemainingSeconds = Math.max(0, state.examRemainingSeconds - 1);
    updateTimerDisplay();
    if (state.examRemainingSeconds === 0) {
      submitExam();
    }
  }, 1000);

  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function stopExamTimer() {
  if (state.examTimerId) {
    clearInterval(state.examTimerId);
    state.examTimerId = null;
  }
}

function submitExam() {
  if (state.examSubmitted) return;
  stopExamTimer();
  state.examSubmitted = true;
  state.examElapsedSeconds = EXAM_DURATION_SECONDS - state.examRemainingSeconds;

  const summary = evaluateExam();
  state.examHistory.unshift({
    id: Date.now(),
    date: new Date().toISOString(),
    correct: summary.correctCount,
    total: EXAM_QUESTION_COUNT,
    pct: summary.pct,
    scaled: summary.scaled,
    passed: summary.passed,
    elapsedSeconds: state.examElapsedSeconds,
    domains: summary.domainStats,
  });
  saveJson(EXAM_HISTORY_KEY, state.examHistory);

  state.page = 1;
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function evaluateExam() {
  const map = new Map(allQuestions.map((q) => [q.number, q]));
  const examQuestions = state.examOrder.map((num) => map.get(num)).filter(Boolean);
  let correctCount = 0;
  const domainStats = {};

  examQuestions.forEach((q) => {
    const d = q.domain || "General";
    if (!domainStats[d]) domainStats[d] = { correct: 0, total: 0 };
    domainStats[d].total += 1;

    const chosen = [...(state.examAnswers[q.number] || [])].sort();
    const expected = [...q.answers].sort();
    const ok =
      chosen.length === expected.length && chosen.every((v, i) => v === expected[i]);
    if (ok) {
      correctCount += 1;
      domainStats[d].correct += 1;
    }
  });

  const pct = Math.round((correctCount / EXAM_QUESTION_COUNT) * 100);
  const scaled = Math.round(100 + (correctCount / EXAM_QUESTION_COUNT) * 900);
  const passed = pct >= 72;
  return { correctCount, pct, scaled, passed, domainStats };
}

function updateTimerDisplay() {
  const mins = Math.floor(state.examRemainingSeconds / 60);
  const secs = state.examRemainingSeconds % 60;
  el.examTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  el.examTimerBox.classList.toggle(
    "is-warning",
    state.examRemainingSeconds <= 600 && state.examRemainingSeconds > 120
  );
  el.examTimerBox.classList.toggle("is-danger", state.examRemainingSeconds <= 120);
}

function toggleSidebar(open) {
  el.sidebar.classList.toggle("is-open", open);
  el.sidebarBackdrop.hidden = !open;
}

function getFilteredQuestions() {
  let pool;

  if (state.mode === "exam") {
    const map = new Map(allQuestions.map((q) => [q.number, q]));
    pool = state.examOrder.map((num) => map.get(num)).filter(Boolean);
    if (!state.search && state.topic === "all") {
      return pool;
    }
    return pool.filter((q) => {
      if (state.topic !== "all" && q.domain !== state.topic) return false;
      if (state.search && !matchesSearch(q, state.search)) return false;
      return true;
    });
  }

  if (state.sort === "random") {
    const map = new Map(allQuestions.map((q) => [q.number, q]));
    pool = state.shuffledOrder.map((num) => map.get(num)).filter(Boolean);
  } else {
    pool = [...allQuestions];
  }

  return pool.filter((q) => {
    const entry = state.progress[q.number];
    const isSaved = state.saved.has(q.number);

    if (state.mode === "saved" && !isSaved) return false;
    if (state.mode === "learn" && state.learnUnlearnedOnly && entry && entry.isCorrect) return false;

    if (state.topic !== "all" && q.domain !== state.topic) return false;

    if (state.status === "unanswered" && entry) return false;
    if (state.status === "answered" && !entry) return false;
    if (state.status === "correct" && (!entry || !entry.isCorrect)) return false;
    if (state.status === "incorrect" && (!entry || entry.isCorrect)) return false;
    if (state.status === "saved" && !isSaved) return false;

    if (state.search && !matchesSearch(q, state.search)) return false;

    return true;
  });
}

function matchesSearch(q, query) {
  const hay = [
    String(q.number),
    q.domain || "",
    q.question,
    ...q.options.map((o) => `${o.key} ${o.text}`),
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(query);
}

function render() {
  renderStats();

  const isExam = state.mode === "exam";
  const isLearn = state.mode === "learn";
  const modeNames = {
    browse: "Browse Mode",
    saved: "Saved Questions",
    learn: "Learn Mode (1-by-1 by Section)",
    exam: "Exam Mode (65 Questions · 130 Mins)",
  };
  el.modeLabel.textContent = modeNames[state.mode];
  el.examPanel.hidden = !isExam;
  el.learnPanel.hidden = !isLearn;
  el.filterBar.hidden = isExam || isLearn;

  if (isExam) {
    renderExamPanel();
    if (!state.examStarted) {
      el.resultsSummary.hidden = true;
      el.questionList.innerHTML = "";
      el.paginationBar.hidden = true;
      el.navItems.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.mode === state.mode);
      });
      el.totalQuestionsCount.textContent = String(EXAM_QUESTION_COUNT);
      return;
    }
  }
  el.resultsSummary.hidden = isLearn;

  el.navItems.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.mode === state.mode);
  });

  const filtered = getFilteredQuestions();
  const totalCount = filtered.length;
  el.totalQuestionsCount.textContent = isExam
    ? String(EXAM_QUESTION_COUNT)
    : allQuestions.length.toLocaleString();

  if (isLearn) {
    if (totalCount === 0) {
      state.learnIndex = 0;
    } else if (state.learnIndex >= totalCount) {
      state.learnIndex = totalCount - 1;
    } else if (state.learnIndex < 0) {
      state.learnIndex = 0;
    }
    renderLearnPanel(filtered);
    const currentItem = totalCount > 0 ? [filtered[state.learnIndex]] : [];
    renderQuestions(currentItem, state.learnIndex);
    el.paginationBar.hidden = true;
    return;
  }

  const perPage = state.perPage === Infinity ? Math.max(1, totalCount) : state.perPage;
  const totalPages = Math.max(1, Math.ceil(totalCount / perPage));
  if (state.page > totalPages) state.page = totalPages;

  const startIdx = (state.page - 1) * perPage;
  const pageItems = filtered.slice(startIdx, startIdx + perPage);

  if (totalCount === 0) {
    el.resultsSummary.textContent = "Showing 0 questions";
  } else {
    el.resultsSummary.textContent = `Showing ${startIdx + 1}–${startIdx + pageItems.length} of ${totalCount.toLocaleString()} questions`;
  }

  renderQuestions(pageItems, startIdx);
  renderPagination(totalPages, totalCount);
}

function renderLearnPanel(filtered) {
  el.learnSectionTitle.textContent =
    state.topic === "all" ? "All Sections" : state.topic;
  el.learnUnlearnedOnly.checked = state.learnUnlearnedOnly;

  const total = filtered.length;
  const pos = total > 0 ? state.learnIndex + 1 : 0;
  const masteredInPool = filtered.filter((q) => state.progress[q.number]?.isCorrect).length;
  el.learnProgressText.textContent = total
    ? `Question ${pos} of ${total.toLocaleString()} · Mastered: ${masteredInPool}/${total}`
    : "No questions in this section match the filter";
  el.learnCounter.textContent = `${pos} / ${total}`;
  el.learnPrevBtn.disabled = state.learnIndex <= 0 || total === 0;
  el.learnNextBtn.disabled = state.learnIndex >= total - 1 || total === 0;
  el.learnJumpInput.max = String(Math.max(1, total));

  el.learnSectionTabs.innerHTML = "";
  const tabs = [
    { key: "all", label: `All (${allQuestions.length})` },
    ...Object.keys(dataset.domains || {})
      .sort()
      .map((d) => ({ key: d, label: `${d.replace("Design ", "")} (${dataset.domains[d]})` })),
  ];

  tabs.forEach((t) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `learn-tab ${state.topic === t.key ? "active" : ""}`;
    btn.textContent = t.label;
    btn.addEventListener("click", () => {
      state.topic = t.key;
      el.topicSelect.value = t.key;
      state.learnIndex = 0;
      render();
    });
    el.learnSectionTabs.appendChild(btn);
  });
}

function renderExamPanel() {
  renderReadinessAndHistory();

  if (!state.examStarted) {
    el.examProgressText.textContent =
      "Ready to start a freshly shuffled 65-question exam (72% passing score).";
    el.examTimerBox.hidden = true;
    el.startExamBtn.hidden = false;
    el.submitExamBtn.hidden = true;
    el.examReport.hidden = true;
    return;
  }

  const answeredCount = Object.keys(state.examAnswers).filter(
    (k) => (state.examAnswers[k] || []).length > 0
  ).length;
  el.examProgressText.textContent = `Answered: ${answeredCount} / ${EXAM_QUESTION_COUNT}`;
  el.examTimerBox.hidden = false;
  el.submitExamBtn.hidden = state.examSubmitted;
  el.startExamBtn.hidden = true;
  updateTimerDisplay();

  if (!state.examSubmitted) {
    el.examReport.hidden = true;
    return;
  }

  el.examReport.hidden = false;
  const { correctCount, pct, scaled, passed, domainStats } = evaluateExam();

  el.examResultBadge.textContent = passed ? "PASS" : "FAIL";
  el.examResultBadge.className = `exam-result-badge ${passed ? "is-pass" : "is-fail"}`;
  el.examScoreTitle.textContent = `Score: ${correctCount} / ${EXAM_QUESTION_COUNT} (${pct}%) · Scaled ~${scaled} / 1000`;

  const elapsedMins = Math.floor(state.examElapsedSeconds / 60);
  const elapsedSecs = state.examElapsedSeconds % 60;
  el.examScoreMeta.textContent = `Time taken: ${elapsedMins}m ${elapsedSecs}s · Passing score: 72% (720/1000)`;

  el.examDomainBreakdown.innerHTML = "";
  Object.keys(domainStats)
    .sort()
    .forEach((domain) => {
      const s = domainStats[domain];
      const div = document.createElement("div");
      div.className = "exam-domain-item";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = domain;
      const valStrong = document.createElement("strong");
      valStrong.textContent = `${s.correct} / ${s.total}`;
      div.append(nameSpan, valStrong);
      el.examDomainBreakdown.appendChild(div);
    });
}

function renderReadinessAndHistory() {
  const domainTotals = {};
  Object.keys(dataset.domains || {}).forEach((d) => {
    domainTotals[d] = { correct: 0, attempted: 0 };
  });

  allQuestions.forEach((q) => {
    const entry = state.progress[q.number];
    if (entry) {
      const d = q.domain || "General";
      if (!domainTotals[d]) domainTotals[d] = { correct: 0, attempted: 0 };
      domainTotals[d].attempted += 1;
      if (entry.isCorrect) domainTotals[d].correct += 1;
    }
  });

  state.examHistory.forEach((attempt) => {
    Object.entries(attempt.domains || {}).forEach(([d, stats]) => {
      if (!domainTotals[d]) domainTotals[d] = { correct: 0, attempted: 0 };
      domainTotals[d].attempted += stats.total || 0;
      domainTotals[d].correct += stats.correct || 0;
    });
  });

  const practiceEntries = Object.values(state.progress);
  const practiceAnswered = practiceEntries.length;
  const practiceAcc = practiceAnswered
    ? (practiceEntries.filter((e) => e.isCorrect).length / practiceAnswered) * 100
    : 0;
  const coveragePct = Math.min(100, (practiceAnswered / allQuestions.length) * 100);

  const examAvgPct = state.examHistory.length
    ? state.examHistory.reduce((sum, a) => sum + a.pct, 0) / state.examHistory.length
    : null;
  const passCount = state.examHistory.filter((a) => a.passed).length;

  let readiness = 0;
  if (examAvgPct !== null && practiceAnswered > 0) {
    readiness = Math.round(examAvgPct * 0.6 + practiceAcc * 0.25 + coveragePct * 0.15);
  } else if (examAvgPct !== null) {
    readiness = Math.round(examAvgPct * 0.85 + Math.min(15, state.examHistory.length * 5));
  } else if (practiceAnswered > 0) {
    readiness = Math.round(practiceAcc * 0.65 + coveragePct * 0.35);
  }
  readiness = Math.max(0, Math.min(100, readiness));

  let statusLabel = "Not Ready";
  let badgeClass = "";
  if (readiness >= 75 && passCount >= 1) {
    statusLabel = "Exam Ready";
    badgeClass = "is-ready";
  } else if (readiness >= 65) {
    statusLabel = "Almost Ready";
    badgeClass = "is-building";
  } else if (readiness >= 40) {
    statusLabel = "Building";
    badgeClass = "is-building";
  }

  el.readinessScoreValue.textContent = `${readiness}%`;
  el.readinessBadge.textContent = statusLabel;
  el.readinessBadge.className = `readiness-badge ${badgeClass}`.trim();

  const examText = state.examHistory.length
    ? `${state.examHistory.length} exam(s) · Avg ${Math.round(examAvgPct)}% · ${passCount} passed`
    : "No completed mock exams yet";
  el.readinessSummaryText.textContent = `${examText} · Practice coverage ${practiceAnswered}/${allQuestions.length}`;

  el.readinessDomains.innerHTML = "";
  Object.keys(domainTotals)
    .sort()
    .forEach((d) => {
      const s = domainTotals[d];
      const pct = s.attempted ? Math.round((s.correct / s.attempted) * 100) : 0;
      const div = document.createElement("div");
      div.className = "exam-domain-item";
      const nameSpan = document.createElement("span");
      nameSpan.textContent = d;
      const valStrong = document.createElement("strong");
      valStrong.textContent = s.attempted ? `${pct}% (${s.correct}/${s.attempted})` : "No data";
      div.append(nameSpan, valStrong);
      el.readinessDomains.appendChild(div);
    });

  el.clearHistoryBtn.hidden = state.examHistory.length === 0;
  el.examHistoryList.innerHTML = "";
  if (state.examHistory.length === 0) {
    const empty = document.createElement("div");
    empty.className = "history-empty";
    empty.textContent = "Complete a 65-question mock exam to see your attempt history here.";
    el.examHistoryList.appendChild(empty);
    return;
  }

  state.examHistory.forEach((attempt, idx) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const left = document.createElement("div");
    left.className = "history-item-left";

    const badge = document.createElement("span");
    badge.className = `exam-result-badge ${attempt.passed ? "is-pass" : "is-fail"}`;
    badge.textContent = attempt.passed ? "PASS" : "FAIL";

    const score = document.createElement("strong");
    score.textContent = `#${state.examHistory.length - idx} · ${attempt.correct}/${attempt.total} (${attempt.pct}%) · ~${attempt.scaled}/1000`;

    left.append(badge, score);

    const mins = Math.floor((attempt.elapsedSeconds || 0) / 60);
    const secs = (attempt.elapsedSeconds || 0) % 60;
    const dateStr = new Date(attempt.date).toLocaleString();
    const meta = document.createElement("span");
    meta.className = "history-item-meta";
    meta.textContent = `${dateStr} · ${mins}m ${secs}s`;

    row.append(left, meta);
    el.examHistoryList.appendChild(row);
  });
}

function renderStats() {
  const entries = Object.values(state.progress);
  const answered = entries.length;
  const correct = entries.filter((e) => e.isCorrect).length;
  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;

  el.answeredStat.textContent = `${answered.toLocaleString()} / ${allQuestions.length.toLocaleString()}`;
  el.correctStat.textContent = String(correct);
  el.accuracyStat.textContent = `${accuracy}%`;
  el.progressBarFill.style.width = `${Math.round((answered / allQuestions.length) * 100)}%`;
  el.savedBadge.textContent = String(state.saved.size);
}

function renderQuestions(items, startIdx) {
  el.questionList.innerHTML = "";
  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No questions match your current filters.";
    el.questionList.appendChild(empty);
    return;
  }

  const frag = document.createDocumentFragment();
  items.forEach((q, idx) => {
    frag.appendChild(buildQuestionCard(q, startIdx + idx + 1));
  });
  el.questionList.appendChild(frag);
}

function buildQuestionCard(q, displayPos) {
  const node = el.cardTemplate.content.firstElementChild.cloneNode(true);
  const isExam = state.mode === "exam";
  const isSaved = state.saved.has(q.number);
  const isRevealed = state.revealed.has(q.number);

  let entry = state.progress[q.number];
  let draft = state.drafts[q.number] || [];

  if (isExam) {
    const chosen = state.examAnswers[q.number] || [];
    if (state.examSubmitted) {
      const sortedChosen = [...chosen].sort();
      const sortedExpected = [...q.answers].sort();
      const isCorrect =
        sortedChosen.length === sortedExpected.length &&
        sortedChosen.every((v, i) => v === sortedExpected[i]);
      entry = { selected: sortedChosen, isCorrect };
    } else {
      entry = null;
      draft = chosen;
    }
  }

  const numEl = node.querySelector(".q-number");
  const statusIcon = node.querySelector(".q-status-icon");
  const domainBtn = node.querySelector(".q-domain-btn");
  const starBtn = node.querySelector(".q-star-btn");
  const bodyEl = node.querySelector(".q-body");
  const optionsEl = node.querySelector(".q-options");
  const multiBar = node.querySelector(".q-multi-bar");
  const clearBtn = node.querySelector(".q-clear-btn");
  const confirmBtn = node.querySelector(".q-confirm-btn");
  const footerEl = node.querySelector(".q-footer");
  const toggleBtn = node.querySelector(".q-toggle-answer");
  const toggleText = node.querySelector(".toggle-text");
  const feedbackEl = node.querySelector(".q-feedback");
  const answerBox = node.querySelector(".q-answer-box");
  const answerKeys = node.querySelector(".q-answer-keys");

  numEl.textContent = isExam
    ? `Exam Q${displayPos} (#${q.number})`
    : `Question ${q.number}`;
  domainBtn.textContent = q.domain || "AWS SAA-C03";
  domainBtn.addEventListener("click", () => {
    state.topic = q.domain;
    el.topicSelect.value = q.domain;
    state.page = 1;
    render();
  });

  if (entry) {
    statusIcon.hidden = false;
    statusIcon.textContent = entry.isCorrect ? "✓" : "✕";
    statusIcon.classList.add(entry.isCorrect ? "is-correct" : "is-wrong");
  }

  starBtn.classList.toggle("is-saved", isSaved);
  starBtn.addEventListener("click", () => {
    if (state.saved.has(q.number)) state.saved.delete(q.number);
    else state.saved.add(q.number);
    saveJson(SAVED_KEY, Array.from(state.saved));
    render();
  });

  q.question.split(/\n{2,}/).forEach((para) => {
    const p = document.createElement("p");
    p.textContent = para;
    bodyEl.appendChild(p);
  });

  q.options.forEach((opt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "q-option";

    const keySpan = document.createElement("span");
    keySpan.className = "q-option-key";
    keySpan.textContent = opt.key;

    const textSpan = document.createElement("span");
    textSpan.className = "q-option-text";
    textSpan.textContent = opt.text;

    btn.append(keySpan, textSpan);

    const isAnswer = q.answers.includes(opt.key);
    const isChosen = entry ? entry.selected.includes(opt.key) : draft.includes(opt.key);

    if (entry) {
      if (isAnswer) btn.classList.add("is-correct");
      else if (isChosen) btn.classList.add("is-wrong");
    } else if (!isExam && isRevealed && isAnswer) {
      btn.classList.add("is-revealed");
    } else if (isChosen) {
      btn.classList.add("is-selected");
    }

    btn.addEventListener("click", () => {
      if (isExam) {
        if (state.examSubmitted) return;
        if (q.isMultiAnswer) {
          const current = new Set(state.examAnswers[q.number] || []);
          if (current.has(opt.key)) current.delete(opt.key);
          else current.add(opt.key);
          state.examAnswers[q.number] = Array.from(current).sort();
        } else {
          state.examAnswers[q.number] = [opt.key];
        }
        render();
        return;
      }

      if (q.isMultiAnswer) {
        const current = new Set(state.drafts[q.number] || (entry ? entry.selected : []));
        if (current.has(opt.key)) current.delete(opt.key);
        else current.add(opt.key);
        state.drafts[q.number] = Array.from(current).sort();
        delete state.progress[q.number];
        saveJson(PROGRESS_KEY, state.progress);
        render();
      } else {
        const selected = [opt.key];
        const isCorrect = q.answers.length === 1 && q.answers[0] === opt.key;
        state.progress[q.number] = { selected, isCorrect };
        saveJson(PROGRESS_KEY, state.progress);
        if (state.mode === "learn" && isCorrect) {
          playCorrectSound();
        }
        render();
      }
    });

    optionsEl.appendChild(btn);
  });

  if (!isExam && q.isMultiAnswer && !entry) {
    multiBar.hidden = false;
    node.querySelector(".q-multi-hint").textContent =
      `Select ${q.answers.length} options (${draft.length} selected)`;
    confirmBtn.disabled = draft.length === 0;
    clearBtn.addEventListener("click", () => {
      delete state.drafts[q.number];
      render();
    });
    confirmBtn.addEventListener("click", () => {
      const selected = [...(state.drafts[q.number] || [])].sort();
      const expected = [...q.answers].sort();
      const isCorrect =
        selected.length === expected.length &&
        selected.every((v, idx) => v === expected[idx]);
      state.progress[q.number] = { selected, isCorrect };
      delete state.drafts[q.number];
      saveJson(PROGRESS_KEY, state.progress);
      if (state.mode === "learn" && isCorrect) {
        playCorrectSound();
      }
      render();
    });
  }

  if (isExam) {
    multiBar.remove();
    toggleBtn.remove();
    answerBox.remove();
    footerEl.hidden = !state.examSubmitted;
  } else {
    footerEl.hidden = false;
    toggleBtn.hidden = false;
    toggleText.textContent = isRevealed ? "HIDE ANSWER" : "SHOW ANSWER";
    toggleBtn.addEventListener("click", () => {
      if (state.revealed.has(q.number)) state.revealed.delete(q.number);
      else state.revealed.add(q.number);
      render();
    });
  }

  if (entry) {
    feedbackEl.hidden = false;
    feedbackEl.textContent = entry.isCorrect
      ? "Correct!"
      : `Incorrect · Answer: ${q.answers.join(", ")}`;
    feedbackEl.classList.add(entry.isCorrect ? "is-correct" : "is-wrong");
  }

  if (!isExam && isRevealed) {
    answerBox.hidden = false;
    answerKeys.textContent = q.answers.join(", ");
  }

  return node;
}

function renderPagination(totalPages, totalCount) {
  if (totalCount === 0 || state.perPage === Infinity) {
    el.paginationBar.hidden = true;
    return;
  }
  el.paginationBar.hidden = false;
  el.pageIndicator.textContent = `Page ${state.page} of ${totalPages}`;
  el.prevPageBtn.disabled = state.page <= 1;
  el.nextPageBtn.disabled = state.page >= totalPages;
  el.pageJumpInput.max = String(totalPages);
}

function shuffleIds(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function loadTheme() {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore
  }
}

function applyTheme() {
  const isDark = state.theme === "dark";
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  if (el.themeIcon) el.themeIcon.textContent = isDark ? "☀️" : "🌙";
  if (el.themeLabel) el.themeLabel.textContent = isDark ? "Light mode" : "Dark mode";
  if (el.mobileThemeToggle) el.mobileThemeToggle.textContent = isDark ? "☀️" : "🌙";
}

function playCorrectSound() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!playCorrectSound.ctx) {
      playCorrectSound.ctx = new AudioCtx();
    }
    const ctx = playCorrectSound.ctx;
    if (ctx.state === "suspended") {
      ctx.resume();
    }
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 -> E5 -> G5
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.001, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.24);
    });
  } catch {
    // ignore Web Audio errors on restricted browsers
  }
}
