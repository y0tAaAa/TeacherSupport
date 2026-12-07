const STORAGE_KEY = 'TeacherSupportStudioStandalone_v1';
const MODEL_MODE_KEY = 'TeacherSupportStudioStandalone_modelMode';
const MODEL_PRESET_KEY = 'TeacherSupportStudioStandalone_modelPreset';
const LESSON_LANGUAGE_KEY = 'TeacherSupportStudioStandalone_lessonLanguage';
const MODEL_PROVIDER_KEY = 'TeacherSupportStudioStandalone_modelProvider';
const MODEL_BASE_URL_KEY = 'TeacherSupportStudioStandalone_modelBaseUrl';
const MODEL_API_KEY = 'TeacherSupportStudioStandalone_modelApiKey';
const HARNESS_API_BASE = '/api/llm';
const MAX_SESSIONS = 100;
localStorage.removeItem(MODEL_API_KEY);

const lessonTemplates = {
  English: [
    { title: 'Warm-up', text: 'Activate vocabulary and recall the lesson goal.' },
    { title: 'Guided practice', text: 'Work through two examples with hints and correction.' },
    { title: 'Independent task', text: 'Student solves a short task with minimal help.' },
    { title: 'Exit ticket', text: 'One quick question plus a homework suggestion.' }
  ],
  Math: [
    { title: 'Warm-up', text: 'Activate the key formula or idea through a short recall.' },
    { title: 'Guided practice', text: 'Work through two examples with hints and correction.' },
    { title: 'Independent task', text: 'Student solves a short task with minimal help.' },
    { title: 'Exit ticket', text: 'One quick problem plus a homework suggestion.' }
  ]
};

const lessonTemplatesSk = {
  English: [
    { title: 'Rozohriatie', text: 'Aktivuj slovnú zásobu a pripomeň cieľ hodiny.' },
    { title: 'Riadené precvičenie', text: 'Prejdi dve ukážky s nápovedou a opravou.' },
    { title: 'Samostatná úloha', text: 'Žiak rieši krátku úlohu s minimálnou pomocou.' },
    { title: 'Exit ticket', text: 'Jedna rýchla otázka a návrh domácej úlohy.' }
  ],
  Math: [
    { title: 'Rozohriatie', text: 'Aktivuj kľúčový vzorec alebo myšlienku cez krátke pripomenutie.' },
    { title: 'Riadené precvičenie', text: 'Prejdi dve ukážky s nápovedou a opravou.' },
    { title: 'Samostatná úloha', text: 'Žiak rieši krátku úlohu s minimálnou pomocou.' },
    { title: 'Exit ticket', text: 'Jeden rýchly príklad a návrh domácej úlohy.' }
  ]
};

const modelPresetCatalog = {
  'qwen2.5-0.5b-instruct': { label: 'Qwen2.5-0.5B-Instruct', note: 'Najľahší testovací preset pre rýchle lokálne overenie.' },
  'qwen2.5-1.5b-instruct': { label: 'Qwen2.5-1.5B-Instruct', note: 'Stále ľahký, vhodný pre skúšobný backend.' },
  'qwen2.5-3b-instruct': { label: 'Qwen2.5-3B-Instruct', note: 'Odporúčaný open test preset pre rýchly pilot.' },
  'qwen2.5-7b-instruct': { label: 'Qwen2.5-7B-Instruct', note: 'Silnejší open test preset, kvalita je vyššia, nároky väčšie.' },
  'Qwen/Qwen2.5-Coder-7B-Instruct': { label: 'Qwen2.5-Coder-7B (HuggingFace)', note: 'Runs via HuggingFace Inference API — free tier, needs HF token.' },
  'Qwen/Qwen2.5-Coder-32B-Instruct': { label: 'Qwen2.5-Coder-32B (HuggingFace)', note: 'Larger and stronger — HuggingFace Inference API, may require PRO tier.' }
};

// HuggingFace retired api-inference.huggingface.co; the unified router takes
// the model id in the request body instead of the URL path, so both presets
// point at the same endpoint.
const hfPresets = {
  'Qwen/Qwen2.5-Coder-7B-Instruct': 'https://router.huggingface.co/v1/chat/completions',
  'Qwen/Qwen2.5-Coder-32B-Instruct': 'https://router.huggingface.co/v1/chat/completions'
};

const subjectThemes = {
  English: {
    className: 'english',
    tag: 'Language',
    title: 'English lesson flow',
    desc: 'Vocabulary, grammar, and speaking are emphasized with short, classroom-ready tasks.',
    items: ['Grammar focus', 'Speaking', 'Vocabulary', 'Exit check']
  },
  Math: {
    className: 'math',
    tag: 'Numbers',
    title: 'Math lesson flow',
    desc: 'This view favors formulas, worked examples, and clear step-by-step practice.',
    items: ['Formula recall', 'Worked example', 'Practice', 'Quick check']
  }
};

const subjectLessonCatalog = {
  English: {
    topicLabel: 'Topic',
    levelLabel: 'CEFR level',
    topics: ['Present Simple', 'Past Simple', 'Question forms', 'Vocabulary review', 'Reading practice', 'Speaking fluency'],
    levels: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    defaultTopic: 'Present Simple',
    defaultGoal: 'Practice core concept and build confidence'
  },
  Math: {
    topicLabel: 'Math topic',
    levelLabel: 'Math strand',
    topics: ['Number sense', 'Fractions', 'Algebra basics', 'Linear equations', 'Geometry', 'Statistics'],
    levels: ['Foundations', 'Fractions', 'Algebra', 'Geometry', 'Functions', 'Statistics'],
    defaultTopic: 'Linear equations',
    defaultGoal: 'Solve a core task step by step'
  }
};

const defaultChecklist = {
  pre: [
    { id: 'pre-1', text: 'Student is ready and has materials', type: 'checkbox', required: true },
    { id: 'pre-2', text: 'Focus level', type: 'score', required: true },
    { id: 'pre-3', text: 'Topic difficulty', type: 'score', required: false }
  ],
  post: [
    { id: 'post-1', text: 'Lesson goal achieved', type: 'choice', required: true },
    { id: 'post-2', text: 'Understanding', type: 'score', required: true },
    { id: 'post-3', text: 'Motivation after lesson', type: 'score', required: false }
  ]
};

const checklistChoiceOptions = [
  { value: 'yes', label: 'Yes' },
  { value: 'partly', label: 'Partly' },
  { value: 'no', label: 'No' }
];

// The system prompt (fixed teaching methodology) lives in REAL_MODEL_PROMPT.md,
// not here. It is fetched at runtime so the app, dataset_generator.py, and the
// documentation can never drift apart — see loadRealModelPrompt() below.
const REAL_MODEL_PROMPT_FALLBACK = `You are an education planning assistant for teachers and tutors.
Return strict JSON only: {"title","summary","blocks":[{"title","minutes","description"}],"checklistInterpretation":{"pre","post"},"adaptation":{"summary","bullets"},"riskFlags","teacherNote"}.
(Fallback prompt — REAL_MODEL_PROMPT.md could not be loaded. Serve the app from local_test_host.py or another HTTP server so the fixed methodology loads correctly.)`;

let realModelPromptCache = null;
let realModelPromptLoadPromise = null;

function extractPromptSection(markdown) {
  const startMarker = '<!-- PROMPT:BEGIN -->';
  const endMarker = '<!-- PROMPT:END -->';
  const start = markdown.indexOf(startMarker);
  const end = markdown.indexOf(endMarker);
  if (start === -1 || end === -1 || end <= start) return markdown.trim();
  return markdown.slice(start + startMarker.length, end).trim();
}

async function loadRealModelPrompt() {
  if (realModelPromptCache) return realModelPromptCache;
  if (!realModelPromptLoadPromise) {
    realModelPromptLoadPromise = fetch('REAL_MODEL_PROMPT.md')
      .then(response => {
        if (!response.ok) throw new Error(`status ${response.status}`);
        return response.text();
      })
      .then(text => extractPromptSection(text))
      .catch(error => {
        console.warn('Could not load REAL_MODEL_PROMPT.md — using fallback prompt.', error);
        return REAL_MODEL_PROMPT_FALLBACK;
      });
  }
  realModelPromptCache = await realModelPromptLoadPromise;
  return realModelPromptCache;
}

const app = {
  state: loadState(),
  activeStudentId: null,
  activeLessonId: null,
  activeTab: 'today',
  editLessonMode: false,
  currentModelOutput: null,
  modelMode: localStorage.getItem(MODEL_MODE_KEY) || 'mock',
  modelPreset: localStorage.getItem(MODEL_PRESET_KEY) || 'qwen2.5-3b-instruct',
  lessonLanguage: localStorage.getItem(LESSON_LANGUAGE_KEY) || 'EN',
  modelProvider: localStorage.getItem(MODEL_PROVIDER_KEY) || 'openai-compatible',
  modelBaseUrl: localStorage.getItem(MODEL_BASE_URL_KEY) || '',
  modelApiKey: ''
};

function uid(prefix) {
  return `${prefix}_${Date.now().toString(16)}_${Math.random().toString(16).slice(2, 8)}`;
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return defaultState();
    return normalizeState(parsed);
  } catch (error) {
    return defaultState();
  }
}

function defaultState() {
  const id = uid('stu');
  return normalizeState({
    version: 1,
    selectedStudentId: id,
    students: [
      {
        id,
        name: 'Demo Student',
        subject: 'English',
        notes: 'Responds well to short tasks and visual prompts.',
        checklistTemplate: defaultChecklist,
        createdAt: new Date().toISOString()
      }
    ],
    lessons: [],
    schedule: [],
    homework: [],
    teacher: { name: 'Teacher', role: 'Tutor' }
  });
}

function normalizeState(state) {
  state.version = 1;
  state.teacher = state.teacher || { name: 'Teacher', role: 'Tutor' };
  // Stable pseudonymous ids for the harness logs and token budgets.
  if (!state.teacher.id) state.teacher.id = uid('tch');
  if (typeof state.teacher.schoolId !== 'string') state.teacher.schoolId = '';
  state.students = Array.isArray(state.students) ? state.students : [];
  state.lessons = Array.isArray(state.lessons) ? state.lessons : [];
  state.schedule = Array.isArray(state.schedule) ? state.schedule.map(item => ({
    id: item.id || uid('sched'),
    studentId: item.studentId || null,
    student: item.student || '',
    subject: item.subject === 'Math' ? 'Math' : 'English',
    level: item.level || '—',
    start: /^\d{2}:\d{2}$/.test(item.start) ? item.start : '09:00',
    len: Number.isFinite(Number(item.len)) ? Number(item.len) : 60,
    days: Array.isArray(item.days) ? item.days.filter(d => Number.isInteger(d) && d >= 0 && d <= 6) : [],
    from: item.from || '2000-01-01',
    status: item.status && typeof item.status === 'object' ? item.status : {}
  })) : [];
  state.homework = Array.isArray(state.homework) ? state.homework.map(item => ({
    id: item.id || uid('hw'),
    studentId: item.studentId || null,
    student: item.student || '',
    task: item.task || '',
    due: item.due || '',
    done: Boolean(item.done)
  })) : [];

  state.modules = Array.isArray(state.modules) ? state.modules.map(item => ({
    id: item.id || uid('mod'),
    studentId: item.studentId || null,
    student: item.student || '',
    title: item.title || '',
    flag: item.flag || '',
    firstAttempt: item.firstAttempt !== false,
    status: item.status === 'reviewed' ? 'reviewed' : 'pending'
  })) : [];
  const focusState = state.focus && typeof state.focus === 'object' ? state.focus : {};
  state.focus = {
    sessions: Number.isFinite(Number(focusState.sessions)) ? Math.max(0, Number(focusState.sessions)) : 0,
    scene: focusState.scene === 'dusk' ? 'dusk' : 'night',
    volume: Number.isFinite(Number(focusState.volume)) ? clamp(Number(focusState.volume), 0, 100) : 55,
    day: typeof focusState.day === 'string' ? focusState.day : '',
    checked: focusState.checked && typeof focusState.checked === 'object' ? focusState.checked : {}
  };

  if (!state.students.length) {
    const id = uid('stu');
    state.students.push({
      id,
      name: 'Demo Student',
      subject: 'English',
      notes: '',
      checklistTemplate: defaultChecklist,
      createdAt: new Date().toISOString()
    });
    state.selectedStudentId = id;
  }

  state.students = state.students.map(student => ({
    ...student,
    checklistTemplate: sanitizeChecklist(student.checklistTemplate)
  }));

  if (!state.selectedStudentId || !state.students.some(student => student.id === state.selectedStudentId)) {
    state.selectedStudentId = state.students[0].id;
  }

  return state;
}

function sanitizeChecklist(checklist) {
  const base = checklist || defaultChecklist;
  return {
    pre: Array.isArray(base.pre) ? base.pre.map(normalizeQuestion) : defaultChecklist.pre,
    post: Array.isArray(base.post) ? base.post.map(normalizeQuestion) : defaultChecklist.post
  };
}

function normalizeQuestion(question, index = 0) {
  const type = ['checkbox', 'score', 'choice'].includes(question.type) ? question.type : 'score';
  return {
    id: question.id || `q_${index}`,
    text: question.text || 'Question',
    type,
    required: Boolean(question.required),
    options: type === 'choice' ? normalizeChecklistChoiceOptions(question.options) : undefined
  };
}

function normalizeChecklistChoiceOptions(options) {
  if (!Array.isArray(options) || !options.length) return checklistChoiceOptions;
  const normalized = options
    .map(option => ({
      value: String(option?.value || '').trim(),
      label: String(option?.label || option?.value || '').trim()
    }))
    .filter(option => option.value && option.label);
  return normalized.length ? normalized : checklistChoiceOptions;
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(app.state));
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function numericAverage(values) {
  const valid = values.filter(value => Number.isFinite(Number(value))).map(value => Number(value));
  if (!valid.length) return 0;
  return valid.reduce((sum, value) => sum + value, 0) / valid.length;
}

function collectEmotionAverage(plan) {
  const values = Array.isArray(plan) ? plan.map(block => Number(block.emotion || 0)) : [];
  return numericAverage(values);
}

function answerValueToScore(value) {
  if (value === true) return 10;
  if (value === false) return 0;
  if (value === null || value === undefined || value === '') return null;
  if (Number.isFinite(Number(value))) return clamp(Number(value), 0, 10);
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  if (!normalized) return null;
  if (['yes', 'true', 'done', 'ok'].includes(normalized)) return 10;
  if (['partly', 'partial', 'somewhat', 'maybe'].includes(normalized)) return 5;
  if (['no', 'false', 'none'].includes(normalized)) return 0;
  return null;
}

function analyzeChecklistAnswers(answers) {
  const totalCount = Array.isArray(answers) ? answers.length : 0;
  if (!totalCount) {
    return {
      totalCount: 0,
      filledCount: 0,
      filledScore: 0,
      positiveCheckboxScore: 0,
      numericAverage: 0
    };
  }

  const filledCount = answers.filter(answer => answer.value !== '' && answer.value !== null && answer.value !== undefined).length;
  const positiveCheckboxCount = answers.filter(answer => answer.value === true || answer.value === 'yes').length;
  const numericValues = answers.map(answer => answerValueToScore(answer.value)).filter(value => Number.isFinite(value));

  return {
    totalCount,
    filledCount,
    filledScore: (filledCount / totalCount) * 10,
    positiveCheckboxScore: (positiveCheckboxCount / totalCount) * 10,
    numericAverage: numericValues.length ? numericAverage(numericValues) : 0
  };
}

function checklistCompletionScore(answers) {
  return analyzeChecklistAnswers(answers).filledScore;
}

// Readiness state per REAL_MODEL_PROMPT.md §3: below / ready / above / unknown,
// derived from focus-level and topic-difficulty questions in the PRE checklist.
// Matched by question *text* against the template, not by hardcoded id — a
// teacher can rename, reorder, or delete default items via the checklist
// editor (renderChecklistEditor), so id-based lookup would silently misread
// or lose the signal after any customisation. No match → 'unknown', never a
// guessed state. Keep these thresholds identical to the ones in
// REAL_MODEL_PROMPT.md — if you change one, change both.
function findChecklistScoreByPattern(preAnswers, preTemplate, pattern) {
  const questions = Array.isArray(preTemplate) ? preTemplate : [];
  const answers = Array.isArray(preAnswers) ? preAnswers : [];
  const question = questions.find(q => pattern.test(q?.text || ''));
  if (!question) return null;
  const answer = answers.find(a => a?.id === question.id);
  if (!answer) return null;
  return answerValueToScore(answer.value);
}

function computeReadinessState(preAnswers, preTemplate) {
  const focus = findChecklistScoreByPattern(preAnswers, preTemplate, /focus/i);
  const difficulty = findChecklistScoreByPattern(preAnswers, preTemplate, /difficult/i);
  if (!Number.isFinite(focus)) return 'unknown';
  const difficultyOrNeutral = Number.isFinite(difficulty) ? difficulty : 5;
  if (focus < 5 || difficultyOrNeutral >= 7) return 'below';
  if (focus >= 7 && difficultyOrNeutral <= 3) return 'above';
  return 'ready';
}

const readinessCopy = {
  below: 'prerequisites for today’s topic may not be held yet — re-teach the prerequisite with scaffolding before the planned topic',
  ready: 'prerequisites are held and today’s topic is new — run the standard lesson skeleton',
  above: 'the topic is partially mastered already — remove scaffolding and move to independent practice and extension',
  unknown: 'readiness is unknown (focus level was not filled in) — do not assume, ask before the next session'
};

function deriveSessionInsights({ output, plan, preAnswers, postAnswers, input, student }) {
  const preStats = analyzeChecklistAnswers(preAnswers);
  const postStats = analyzeChecklistAnswers(postAnswers);
  const readinessState = computeReadinessState(preAnswers, student?.checklistTemplate?.pre);
  const preText = `Readiness: ${readinessState} — ${readinessCopy[readinessState]}.`;
  const postText = `Post-checklist suggests ${postStats.numericAverage >= 7 ? 'the goal was largely met' : 'the next lesson should slow down a little'}.`;
  const postScore = postStats.numericAverage;
  const preScore = preStats.numericAverage;
  const emotionAvg = collectEmotionAverage(plan);
  const sessionScore = Math.round(clamp((postScore * 0.5) + (preScore * 0.15) + (postStats.filledScore * 0.2) + ((5 + emotionAvg * 1.5) * 0.15), 0, 10));

  const riskFlags = [
    postScore < 6 ? 'Revisit the core concept before moving on.' : null,
    readinessState === 'below' ? 'Readiness is below prerequisites — do not advance to the planned topic next time.' : null,
    emotionAvg < -0.5 ? 'Several lesson blocks look demanding; add a simpler scaffold next time.' : null,
    preStats.filledScore < 6 ? 'Pre-lesson readiness is uneven.' : null,
    postStats.filledScore < 10 ? 'Some post-checklist answers are still incomplete.' : null
  ].filter(Boolean);

  const adaptation = {
    summary: postScore >= 7
      ? 'Next lesson can increase challenge slightly and reuse the strongest activity type.'
      : 'Next lesson should repeat the core idea with a shorter guided section and one clearer check.',
    bullets: [
      postScore >= 7 ? 'Add one stretch task.' : 'Reduce the cognitive load in the guided block.',
      postStats.filledScore >= 7 ? 'Keep the same lesson structure.' : 'Insert one extra comprehension check.',
      postAnswers.some(answer => answer.value === 'no' || answer.value === false)
        ? 'Treat the lesson goal as not fully achieved and slow the next lesson down.'
        : 'Use the current lesson pacing as the default next-step baseline.',
      student.notes ? `Respect the student note: ${student.notes}` : 'Use the student profile notes more explicitly.'
    ]
  };

  const teacherNote = `Focus next time on ${input.topic || input.subject} and keep the pace aligned with the checklist feedback.`;

  return {
    checklistInterpretation: {
      pre: preText,
      post: postText
    },
    adaptation,
    riskFlags,
    teacherNote,
    sessionScore
  };
}

function $(id) {
  return document.getElementById(id);
}

function setActiveTab(tabName) {
  app.activeTab = tabName;
  document.querySelectorAll('.tab').forEach(button => {
    button.classList.toggle('active', button.dataset.tab === tabName);
  });
  document.querySelectorAll('.panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === tabName);
  });
}

function activeStudent() {
  return app.state.students.find(student => student.id === app.activeStudentId) || app.state.students[0];
}

function activeChecklist() {
  return activeStudent()?.checklistTemplate || defaultChecklist;
}

function updateMetrics() {
  const lessons = app.state.lessons;
  const scores = lessons.map(lesson => Number(lesson.sessionScore ?? lesson.score ?? 0)).filter(score => Number.isFinite(score));
  const avgScore = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0;
  const elStudents = $('metricStudents');
  const elLessons = $('metricLessons');
  const elAvg = $('metricAvgScore');
  const elModel = $('metricModel');
  if (elStudents) elStudents.textContent = String(app.state.students.length);
  if (elLessons) elLessons.textContent = String(lessons.length);
  if (elAvg) elAvg.textContent = `${avgScore}/10`;
  if (!elModel) return;
  if (app.modelMode === 'harness') {
    $('metricModel').textContent = 'Harness';
  } else if (app.modelMode === 'real') {
    $('metricModel').textContent = 'Real';
  } else if (app.modelMode === 'test') {
    $('metricModel').textContent = 'Test';
  } else {
    $('metricModel').textContent = 'Mock';
  }
}

function renderStudentList(filter = '') {
  const wrap = $('studentList');
  const query = filter.trim().toLowerCase();
  const students = app.state.students.filter(student => {
    const text = `${student.name} ${student.subject} ${student.notes}`.toLowerCase();
    return !query || text.includes(query);
  });

  wrap.innerHTML = '';
  if (!students.length) {
    wrap.innerHTML = '<div class="muted">No students found.</div>';
    return;
  }

  students.forEach(student => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'list-item';
    item.innerHTML = `
      <div class="dot"></div>
      <div>
        <strong>${escapeHtml(student.name)}</strong>
        <span>${escapeHtml(student.subject || '—')} · ${escapeHtml(student.notes || 'No notes')}</span>
      </div>
      <div class="list-pill">${student.id === app.activeStudentId ? 'Active' : 'Open'}</div>
    `;
    item.addEventListener('click', () => selectStudent(student.id));
    wrap.appendChild(item);
  });
}

function selectStudent(studentId) {
  app.activeStudentId = studentId;
  app.state.selectedStudentId = studentId;
  const student = activeStudent();
  updateChatContextBar();
  $('studentName').value = student.name || '';
  $('studentSubject').value = student.subject || 'English';
  $('studentNotes').value = student.notes || '';
  $('studentChecklistJson').value = JSON.stringify(student.checklistTemplate || defaultChecklist, null, 2);
  $('lessonStudentLabel').textContent = student.name || 'Student';
  renderChecklistEditor();
  renderLesson();
  renderHistory();
  renderAnalytics();
  renderDashboard();
  saveState();
  renderStudentList($('studentSearch').value || '');
}

function addStudent() {
  const newId = uid('stu');
  const student = {
    id: newId,
    name: 'New student',
    subject: 'English',
    notes: '',
    checklistTemplate: defaultChecklist,
    createdAt: new Date().toISOString()
  };
  app.state.students.unshift(student);
  app.activeStudentId = newId;
  app.state.selectedStudentId = newId;
  saveState();
  syncStudentForm();
  renderStudentList();
  renderLesson();
  renderAnalytics();
  renderDashboard();
  updateMetrics();
}

function syncStudentForm() {
  const student = activeStudent();
  $('studentName').value = student.name || '';
  $('studentSubject').value = student.subject || 'English';
  $('studentNotes').value = student.notes || '';
  $('studentChecklistJson').value = JSON.stringify(student.checklistTemplate || defaultChecklist, null, 2);
  renderChecklistEditor();
  $('lessonStudentLabel').textContent = student.name || 'Student';
}

function saveStudent() {
  const student = activeStudent();
  student.name = $('studentName').value.trim() || 'Unnamed student';
  student.subject = $('studentSubject').value;
  student.notes = $('studentNotes').value.trim();
  // If the visual editor is present, prefer its structured data (editor updates student.checklistTemplate directly).
  if (document.getElementById('checklistEditor')) {
    student.checklistTemplate = sanitizeChecklist(student.checklistTemplate || defaultChecklist);
    $('studentChecklistJson').value = JSON.stringify(student.checklistTemplate, null, 2);
  } else {
    try {
      const parsed = JSON.parse($('studentChecklistJson').value);
      student.checklistTemplate = sanitizeChecklist(parsed);
    } catch (error) {
      alert(`Checklist JSON is invalid: ${error.message}`);
      return;
    }
  }
  saveState();
  renderStudentList($('studentSearch').value || '');
  renderLesson();
  renderHistory();
  renderAnalytics();
  renderDashboard();
  updateMetrics();
}

function resetStudentChecklist() {
  const student = activeStudent();
  student.checklistTemplate = defaultChecklist;
  $('studentChecklistJson').value = JSON.stringify(defaultChecklist, null, 2);
  renderChecklistEditor();
  saveState();
  renderLesson();
  renderDashboard();
}

function lessonDuration() {
  return Number($('lessonDuration').value || 45);
}

function updateDurationLabel() {
  $('lessonDurationLabel').textContent = `${lessonDuration()} min`;
}

function currentLessonInput() {
  return {
    subject: $('lessonSubject').value,
    topic: $('lessonTopic').value.trim(),
    goal: $('lessonGoal').value.trim(),
    level: $('lessonLevel').value,
    language: $('lessonLanguage').value || app.lessonLanguage || 'EN',
    duration: lessonDuration(),
    notes: $('lessonNotes').value.trim()
  };
}

function buildLessonBlocks(subject, language = 'EN') {
  const templates = language === 'SK' ? lessonTemplatesSk : lessonTemplates;
  return templates[subject] || templates.English;
}

function buildModelContext(input, student) {
  return {
    teacher: app.state.teacher,
    student: {
      id: student.id,
      name: student.name,
      subject: student.subject,
      notes: student.notes,
      checklistTemplate: student.checklistTemplate,
      lessonCount: app.state.lessons.filter(lesson => lesson.studentId === student.id).length
    },
    lesson: input,
    checklistTemplate: student.checklistTemplate,
    history: app.state.lessons.filter(lesson => lesson.studentId === student.id).slice(0, 5).map(lesson => ({
      topic: lesson.input?.topic,
      subject: lesson.input?.subject,
      score: lesson.sessionScore,
      language: lesson.input?.language,
      createdAt: lesson.createdAt
    })),
    modelPreset: app.modelPreset,
    modelLanguage: input.language || 'EN'
  };
}

function resolveModelEndpoint() {
  const base = (app.modelBaseUrl || '').trim();
  if (!base) return '';
  const normalized = base.replace('http://localhost:8000', 'http://127.0.0.1:8000').replace('https://localhost:8000', 'https://127.0.0.1:8000');
  if (normalized.includes('/chat/completions')) return normalized;
  if (normalized.includes('router.huggingface.co') && !normalized.endsWith('/chat/completions')) {
    return normalized.replace(/\/$/, '') + '/v1/chat/completions';
  }
  return normalized.replace(/\/$/, '') + '/chat/completions';
}

function updateModelUiFromState() {
  const provider = $('modelProvider');
  const baseUrl = $('modelBaseUrl');
  const apiKey = $('modelApiKey');
  const preset = $('modelPreset');
  const language = $('lessonLanguage');
  if (provider) provider.value = app.modelProvider;
  if (baseUrl) baseUrl.value = (app.modelBaseUrl || '').replace('http://localhost:8000', 'http://127.0.0.1:8000');
  if (apiKey) apiKey.value = app.modelApiKey;
  if (preset) preset.value = app.modelPreset;
  if (language) language.value = app.lessonLanguage;
  // show/hide advanced model settings depending on mode
  const adv = document.getElementById('advancedModelSettings');
  if (adv) adv.style.display = app.modelMode === 'real' ? '' : 'none';
  // update simple model buttons active state
  const mockBtn = document.getElementById('btnModelMock');
  const testBtn = document.getElementById('btnModelTest');
  const realBtn = document.getElementById('btnModelReal');
  const harnessBtn = document.getElementById('btnModelHarness');
  if (harnessBtn) harnessBtn.classList.toggle('tab-active', app.modelMode === 'harness');
  const harnessBox = document.getElementById('harnessSettings');
  if (harnessBox) harnessBox.style.display = app.modelMode === 'harness' ? '' : 'none';
  const school = $('harnessSchoolId');
  if (school) school.value = app.state.teacher.schoolId || '';
  if (mockBtn) mockBtn.classList.toggle('tab-active', app.modelMode === 'mock');
  if (testBtn) testBtn.classList.toggle('tab-active', app.modelMode === 'test');
  if (realBtn) realBtn.classList.toggle('tab-active', app.modelMode === 'real');
}

function toggleChecklistJsonVisibility() {
  const wrap = document.getElementById('studentChecklistJsonWrap');
  const btn = document.getElementById('btnToggleChecklistJson');
  if (!wrap || !btn) return;
  const visible = wrap.style.display !== 'none';
  wrap.style.display = visible ? 'none' : '';
  btn.textContent = visible ? 'Show advanced JSON' : 'Hide advanced JSON';
}

function setSimpleModelMode(mode) {
  if (!['mock', 'test', 'real', 'harness'].includes(mode)) return;
  app.modelMode = mode;
  localStorage.setItem(MODEL_MODE_KEY, mode);
  updateModelUiFromState();
  toggleModelMode(mode);
}

function applySubjectTheme(subject) {
  const theme = subjectThemes[subject] || subjectThemes.English;
  document.body.dataset.subjectTheme = theme.className;
  document.body.classList.remove('subject-theme-body', 'english', 'math');
  document.body.classList.add('subject-theme-body', theme.className);
  const focus = $('subjectFocus');
  if (!focus) return;
  focus.className = `subject-focus ${theme.className}`;
  focus.innerHTML = `
    <div class="sf-top">
      <div class="sf-title">${escapeHtml(theme.title)}</div>
      <div class="sf-tag">${escapeHtml(theme.tag)}</div>
    </div>
    <div class="sf-desc">${escapeHtml(theme.desc)}</div>
    <div class="sf-list">${theme.items.map(item => `<span>${escapeHtml(item)}</span>`).join('')}</div>
  `;
}

function getSubjectLessonConfig(subject) {
  return subjectLessonCatalog[subject] || subjectLessonCatalog.English;
}

function fillSelectOptions(select, values, selectedValue) {
  if (!select) return;
  const current = selectedValue ?? select.value;
  select.innerHTML = values.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join('');
  if (values.includes(current)) {
    select.value = current;
  } else if (values.length) {
    select.value = values[0];
  }
}

function applySubjectLessonCatalog(subject) {
  const config = getSubjectLessonConfig(subject);
  const topicSelect = $('lessonTopic');
  const levelSelect = $('lessonLevel');
  const topicLabel = $('lessonTopicLabel');
  const levelLabel = $('lessonLevelLabel');
  if (topicLabel) topicLabel.textContent = config.topicLabel;
  if (levelLabel) levelLabel.textContent = config.levelLabel;
  fillSelectOptions(topicSelect, config.topics, topicSelect?.value || config.defaultTopic);
  fillSelectOptions(levelSelect, config.levels, levelSelect?.value || config.levels[0]);
  if (topicSelect && !topicSelect.value) topicSelect.value = config.defaultTopic;
  if (levelSelect && !levelSelect.value) levelSelect.value = config.levels[0];
}

// ── LLM harness client ─────────────────────────────────────────────────────
// In harness mode the browser never talks to the model provider. It calls the
// local server (local_test_host.py), which holds the API key, picks the model
// from harness.config.json, enforces token budgets and logs every generation
// and the teacher's correction as training data.
function harnessHeaders() {
  const teacher = app.state.teacher || {};
  return {
    'Content-Type': 'application/json',
    'X-Teacher-Id': teacher.id || 'anonymous',
    ...(teacher.schoolId ? { 'X-School-Id': teacher.schoolId } : {})
  };
}

function knownPersonalNames() {
  return [
    ...app.state.students.map(s => s.name),
    app.state.teacher?.name
  ].filter(name => typeof name === 'string' && name.trim().length >= 2);
}

async function harnessPost(path, body) {
  const response = await fetch(`${HARNESS_API_BASE}/${path}`, {
    method: 'POST',
    headers: harnessHeaders(),
    body: JSON.stringify(body)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || `Harness request failed: ${response.status}`);
    error.status = response.status;
    throw error;
  }
  return data;
}

async function refreshHarnessStatus() {
  const box = $('harnessStatus');
  if (!box) return;
  try {
    const response = await fetch(`${HARNESS_API_BASE}/config`, { headers: harnessHeaders() });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const info = await response.json();
    const tasks = Object.entries(info.tasks || {}).map(([task, t]) =>
      `<div class="detail-line">${escapeHtml(task)}: <strong>${escapeHtml(t.provider)}/${escapeHtml(t.model)}</strong>${t.has_key ? '' : ' — API key missing on the server'}</div>`
    ).join('');
    const usage = info.usage?.teacher;
    const usageLine = usage
      ? `<div class="detail-line">Tokens today: ${usage.daily.used}${usage.daily.limit ? ' / ' + usage.daily.limit : ''} · this month: ${usage.monthly.used}${usage.monthly.limit ? ' / ' + usage.monthly.limit : ''}</div>`
      : '';
    box.innerHTML = tasks + `<div class="detail-line">Prompt version: ${escapeHtml(info.prompt_version || '—')}</div>` + usageLine;
  } catch (error) {
    box.innerHTML = '<div class="detail-line">Harness server not reachable. Start it with <code>python local_test_host.py</code> and open the app from it.</div>';
  }
}

function saveHarnessSettings() {
  app.state.teacher.schoolId = ($('harnessSchoolId')?.value || '').trim();
  saveState();
  refreshHarnessStatus();
  setValidationMessage('Harness settings saved.', 'ok');
}

async function sendHarnessFeedback(session) {
  if (!session.generationId) return;
  try {
    await harnessPost('feedback', {
      generation_id: session.generationId,
      final_output: {
        blocks: session.plan.map(step => ({ title: step.title, minutes: step.minutes, description: step.description }))
      },
      signals: {
        sessionScore: session.sessionScore,
        preAnswers: session.preAnswers,
        postAnswers: session.postAnswers,
        blockDifficulty: session.plan.map(step => step.emotion)
      },
      redact: knownPersonalNames()
    });
  } catch (error) {
    console.warn('Could not send the correction to the harness', error);
  }
}

async function requestLessonFromModel(input, student) {
  if (app.modelMode === 'harness') {
    const result = await harnessPost('generate', { task: 'lesson_plan', input: buildModelContext(input, student) });
    app.currentGenerationId = result.generation_id;
    return result.output || null;
  }
  const endpoint = resolveModelEndpoint();
  if (!endpoint) return null;

  const systemPrompt = await loadRealModelPrompt();
  const payload = buildModelContext(input, student);
  const body = {
    model: app.modelPreset,
    messages: [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: JSON.stringify(payload, null, 2) }
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' }
  };

  const isHuggingFace = endpoint.includes('router.huggingface.co');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(app.modelApiKey ? { 'Authorization': `Bearer ${app.modelApiKey}` } : {}),
      ...(isHuggingFace ? { 'X-Wait-For-Model': 'true' } : {})
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Model request failed: ${response.status}${errText ? ' — ' + errText.slice(0, 120) : ''}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content || data?.output_text || '';
  if (!content) return null;

  try {
    return typeof content === 'string' ? JSON.parse(content) : content;
  } catch (error) {
    return null;
  }
}

function applyGeneratedModelOutput(output, input, student) {
  const blocks = Array.isArray(output?.blocks) && output.blocks.length
    ? output.blocks
    : buildLessonBlocks(input.subject, input.language).map((block, index) => ({
        title: block.title,
        minutes: allocateDurations(input.duration, 4)[index] || 5,
        description: block.text
      }));

  const plan = blocks.map((block, index) => ({
    index: index + 1,
    title: block.title || `Step ${index + 1}`,
    minutes: Number(block.minutes || 10),
    description: block.description || block.text || '',
    emotion: 0
  }));

  $('lessonMeta').innerHTML = `
    <strong>${escapeHtml(input.subject)}</strong> · ${escapeHtml(input.level)} · ${input.duration} min · ${escapeHtml(input.language || 'EN')}
    <br>${input.language === 'SK' ? 'Téma' : 'Topic'}: ${escapeHtml(input.topic || '—')} · ${input.language === 'SK' ? 'Žiak' : 'Student'}: ${escapeHtml(student.name || 'Student')}
  `;
  renderTimeline(plan);
  renderChecklists(student.checklistTemplate);
  renderEmotionMap(plan);
  app.currentPlan = plan;
  app.currentModelOutput = output;
  renderAdaptationBlock(output);
  // show risk flags and teacher note in validation box if present
  const box = $('validationBox');
  if (Array.isArray(output?.riskFlags) && output.riskFlags.length) {
    box.className = 'validation-box error';
    box.innerHTML = 'Risk flags: ' + output.riskFlags.map(r => escapeHtml(r)).join(' · ');
  } else if (output?.teacherNote) {
    box.className = 'validation-box ok';
    box.textContent = output.teacherNote;
  }
  if (!output?.riskFlags?.length && !output?.teacherNote) {
    setValidationMessage(`${output?.title || 'Model'} response applied.`, 'ok');
  }
}

async function generateLessonPlan() {
  const input = currentLessonInput();
  app.lessonLanguage = input.language || 'EN';
  localStorage.setItem(LESSON_LANGUAGE_KEY, app.lessonLanguage);
  const student = activeStudent();
  applySubjectTheme(input.subject);

  app.currentGenerationId = null;
  if (app.modelMode === 'test' || app.modelMode === 'real' || app.modelMode === 'harness') {
    try {
      const output = await requestLessonFromModel(input, student);
      if (output) {
        app.currentModelOutput = output;
        applyGeneratedModelOutput(output, input, student);
        return;
      }
    } catch (error) {
      console.warn('Model generation failed, falling back to templates', error);
      app.currentGenerationId = null;
      const reason = error.status === 429 ? 'Token budget exhausted' : 'Model request failed';
      setValidationMessage(`${reason}, falling back to local templates.`, 'error');
    }
  }

  const blocks = buildLessonBlocks(input.subject, app.lessonLanguage);
  const durationSteps = allocateDurations(input.duration, blocks.length);

  const plan = blocks.map((block, index) => ({
    index: index + 1,
    title: block.title,
    minutes: durationSteps[index],
    description: enrichBlockText(block.text, input, student),
    emotion: 0
  }));

  $('lessonMeta').innerHTML = `
    <strong>${escapeHtml(input.subject)}</strong> · ${escapeHtml(input.level)} · ${input.duration} min · ${escapeHtml(app.lessonLanguage)}
    <br>${app.lessonLanguage === 'SK' ? 'Téma' : 'Topic'}: ${escapeHtml(input.topic || '—')} · ${app.lessonLanguage === 'SK' ? 'Žiak' : 'Student'}: ${escapeHtml(student.name || 'Student')}
  `;

  renderTimeline(plan);
  renderChecklists(student.checklistTemplate);
  renderEmotionMap(plan);
  app.currentPlan = plan;
  app.currentModelOutput = null;
  renderAdaptationBlock(null);
  setValidationMessage('Plan generated. Fill the required checklist fields before saving.', 'ok');
}

function renderLesson() {
  return generateLessonPlan();
}

function enrichBlockText(baseText, input, student) {
  const extras = [];
  if (input.goal) extras.push(`Goal: ${input.goal}.`);
  if (student.notes) extras.push(`Student note: ${student.notes}.`);
  if (input.notes) extras.push(`Teacher note: ${input.notes}.`);
  return `${baseText} ${extras.join(' ')}`.trim();
}

function allocateDurations(totalMinutes, stepCount) {
  const safeTotal = Math.max(stepCount * 5, Math.round(totalMinutes / 5) * 5);
  const durations = Array(stepCount).fill(5);
  let remaining = safeTotal - durations.reduce((sum, value) => sum + value, 0);
  const order = stepCount === 4 ? [1, 2, 0, 3] : Array.from({ length: stepCount }, (_, index) => index);
  let pointer = 0;
  while (remaining > 0) {
    durations[order[pointer % order.length]] += 5;
    remaining -= 5;
    pointer += 1;
  }
  return durations;
}

function renderTimeline(plan) {
  const wrap = $('lessonTimeline');
  wrap.innerHTML = '';
  plan.forEach((block, index) => {
    const row = document.createElement('div');
    row.className = 'timeline-step';
    row.dataset.index = String(index);
    row.dataset.emotion = String(block.emotion ?? 0);
    row.innerHTML = `
      <div class="timeline-no">${escapeHtml(String(block.minutes))}</div>
      <div>
        <h4 contenteditable="true" spellcheck="false">${escapeHtml(block.title)}</h4>
        <p contenteditable="true" spellcheck="false">${escapeHtml(block.description)}</p>
        <div class="timeline-controls">
          <label>Engagement</label>
          <select data-emotion-select>
            <option value="2">😄 great</option>
            <option value="1">🙂 good</option>
            <option value="0" selected>😐 neutral</option>
            <option value="-1">😕 hard</option>
            <option value="-2">😣 very hard</option>
          </select>
        </div>
      </div>
    `;
    const minutesEl = row.querySelector('.timeline-no');
    if (minutesEl) minutesEl.dataset.minutes = String(block.minutes || 0);
    const select = row.querySelector('[data-emotion-select]');
    select.value = String(block.emotion ?? 0);
    select.addEventListener('change', () => {
      row.dataset.emotion = select.value;
      block.emotion = Number(select.value);
      renderEmotionMap(plan);
    });
    row.querySelector('h4').addEventListener('input', () => {
      block.title = row.querySelector('h4').innerText.trim();
    });
    row.querySelector('p').addEventListener('input', () => {
      block.description = row.querySelector('p').innerText.trim();
    });
    wrap.appendChild(row);
  });
}

function renderChecklists(template) {
  const preContainer = $('preChecklist');
  const postContainer = $('postChecklist');
  preContainer.innerHTML = '';
  postContainer.innerHTML = '';
  const preFragment = renderChecklistBlock(template.pre, 'pre');
  const postFragment = renderChecklistBlock(template.post, 'post');
  if (preFragment) preContainer.appendChild(preFragment);
  if (postFragment) postContainer.appendChild(postFragment);

  // Bind score range displays for any dynamically created ranges
  [preContainer, postContainer].forEach(container => {
    if (!container) return;
    container.querySelectorAll('input[type="range"]').forEach(input => {
      const display = input.parentElement.querySelector('[data-score-value]');
      if (display) display.textContent = String(input.value);
      input.addEventListener('input', () => {
        if (display) display.textContent = String(input.value);
      });
    });
  });
}

function renderChecklistBlock(questions, prefix) {
  const frag = document.createDocumentFragment();
  questions.forEach(question => {
    const required = question.required ? true : false;
    const wrap = document.createElement('div');
    wrap.className = 'check-item';
    if (question.type === 'checkbox') {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.dataset.checkId = question.id;
      input.dataset.required = required ? '1' : '0';
      label.appendChild(input);
      label.insertAdjacentHTML('beforeend', ' ' + escapeHtml(question.text) + (required ? ' <span class="required">*</span>' : ''));
      wrap.appendChild(label);
    } else if (question.type === 'choice') {
      const label = document.createElement('label');
      label.innerHTML = `${escapeHtml(question.text)} ${required ? '<span class="required">*</span>' : ''}`;
      const row = document.createElement('div');
      row.className = 'check-item-row';
      const input = document.createElement('select');
      input.dataset.checkId = question.id;
      input.dataset.required = required ? '1' : '0';
      input.innerHTML = ['<option value="">Choose…</option>']
        .concat((question.options || checklistChoiceOptions).map(option => `<option value="${escapeHtml(option.value)}">${escapeHtml(option.label)}</option>`))
        .join('');
      row.appendChild(input);
      wrap.appendChild(label);
      wrap.appendChild(row);
    } else {
      const label = document.createElement('label');
      label.innerHTML = `${escapeHtml(question.text)} ${required ? '<span class="required">*</span>' : ''}`;
      const row = document.createElement('div');
      row.className = 'check-item-row';
      const input = document.createElement('input');
      input.type = 'range';
      input.min = 0;
      input.max = 10;
      input.step = 1;
      input.value = 5;
      input.dataset.checkId = question.id;
      input.dataset.required = required ? '1' : '0';
      const strong = document.createElement('strong');
      strong.setAttribute('data-score-value', '');
      strong.textContent = String(input.value);
      row.appendChild(input);
      row.appendChild(strong);
      wrap.appendChild(label);
      wrap.appendChild(row);
    }
    frag.appendChild(wrap);
  });
  return frag;
}

function renderEmotionMap(plan) {
  const wrap = $('emotionMap');
  wrap.innerHTML = plan.map(block => {
    const mood = emotionToMood(block.emotion ?? 0);
    const color = moodColor(block.emotion ?? 0);
    return `
      <div class="emotion-cell" style="background:${color}">
        <div class="emotion-emoji">${mood.emoji}</div>
        <div class="emotion-name">${escapeHtml(block.title)}</div>
      </div>
    `;
  }).join('');
}

// Checklist editor functions
function renderChecklistEditor() {
  const editor = document.getElementById('checklistEditor');
  if (!editor) return;
  const student = activeStudent();
  const preList = $('checklistPreList');
  const postList = $('checklistPostList');
  if (!preList || !postList) return;
  preList.innerHTML = '';
  postList.innerHTML = '';
  const tpl = sanitizeChecklist(student.checklistTemplate || defaultChecklist);
  student.checklistTemplate = tpl;

  tpl.pre.forEach(item => {
    const row = document.createElement('div');
    row.className = 'checklist-row';
    row.innerHTML = `<div class="checklist-text">${escapeHtml(item.text)} ${item.required ? '<span class="required">*</span>' : ''} <small class="muted">${escapeHtml(item.type)}</small></div><div><button data-remove-id="${escapeHtml(item.id)}" data-remove-section="pre" class="secondary small">Remove</button></div>`;
    preList.appendChild(row);
  });
  tpl.post.forEach(item => {
    const row = document.createElement('div');
    row.className = 'checklist-row';
    row.innerHTML = `<div class="checklist-text">${escapeHtml(item.text)} ${item.required ? '<span class="required">*</span>' : ''} <small class="muted">${escapeHtml(item.type)}</small></div><div><button data-remove-id="${escapeHtml(item.id)}" data-remove-section="post" class="secondary small">Remove</button></div>`;
    postList.appendChild(row);
  });

  // bind remove buttons
  editor.querySelectorAll('button[data-remove-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-remove-id');
      const section = btn.getAttribute('data-remove-section');
      removeChecklistItem(section, id);
    });
  });

  // bind add button
  const addBtn = document.getElementById('btnAddChecklistItem');
  if (addBtn && !addBtn.dataset.bound) {
    addBtn.addEventListener('click', addChecklistItemFromEditor);
    addBtn.dataset.bound = '1';
  }
}

function addChecklistItemFromEditor() {
  const section = $('checklistSection').value || 'pre';
  const type = $('checklistType').value || 'checkbox';
  const text = $('checklistText').value.trim() || 'Question';
  const required = !!$('checklistRequired').checked;
  const student = activeStudent();
  const id = uid('q');
  const item = {
    id,
    text,
    type: ['checkbox', 'score', 'choice'].includes(type) ? type : 'score',
    required,
    options: type === 'choice' ? checklistChoiceOptions : undefined
  };
  student.checklistTemplate = student.checklistTemplate || { pre: [], post: [] };
  student.checklistTemplate[section] = student.checklistTemplate[section] || [];
  student.checklistTemplate[section].push(item);
  student.checklistTemplate = sanitizeChecklist(student.checklistTemplate);
  saveState();
  $('checklistText').value = '';
  updateChecklistJsonFromEditor();
  renderChecklistEditor();
  setValidationMessage('Checklist item added.', 'ok');
}

function removeChecklistItem(section, id) {
  const student = activeStudent();
  if (!student.checklistTemplate || !Array.isArray(student.checklistTemplate[section])) return;
  student.checklistTemplate[section] = student.checklistTemplate[section].filter(it => it.id !== id);
  student.checklistTemplate = sanitizeChecklist(student.checklistTemplate);
  saveState();
  updateChecklistJsonFromEditor();
  renderChecklistEditor();
  setValidationMessage('Checklist item removed.', 'ok');
}

function updateChecklistJsonFromEditor() {
  const student = activeStudent();
  $('studentChecklistJson').value = JSON.stringify(student.checklistTemplate || defaultChecklist, null, 2);
}

// Adaptation block rendering
function renderAdaptationBlock(source) {
  const summary = $('adaptationSummary');
  const bullets = $('adaptationBullets');
  if (!summary || !bullets) return;
  const adapt = source?.adaptation || source?.adaptation?.summary ? source.adaptation : null;
  if (source && source.adaptation) {
    summary.textContent = source.adaptation.summary || '—';
    bullets.innerHTML = Array.isArray(source.adaptation.bullets) ? `<ul>${source.adaptation.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : '';
    return;
  }
  // if passed a lesson session
  if (source && source.adaptation && typeof source.adaptation === 'object') {
    summary.textContent = source.adaptation.summary || '—';
    bullets.innerHTML = Array.isArray(source.adaptation.bullets) ? `<ul>${source.adaptation.bullets.map(b => `<li>${escapeHtml(b)}</li>`).join('')}</ul>` : '';
    return;
  }
  // fallback
  summary.textContent = 'No adaptation suggestions yet. Generate or save a lesson to see recommendations.';
  bullets.innerHTML = '';
}

function emotionToMood(value) {
  const score = Number(value || 0);
  if (score >= 2) return { emoji: '😄', label: 'great' };
  if (score === 1) return { emoji: '🙂', label: 'good' };
  if (score === 0) return { emoji: '😐', label: 'neutral' };
  if (score === -1) return { emoji: '😕', label: 'hard' };
  return { emoji: '😣', label: 'very hard' };
}

function moodColor(value) {
  const score = Number(value || 0);
  if (score >= 2) return '#dcfce7';
  if (score === 1) return '#dbeafe';
  if (score === 0) return '#f3f4f6';
  if (score === -1) return '#fee2e2';
  return '#fecaca';
}

function collectChecklistAnswers(prefix) {
  const block = prefix === 'pre' ? $('preChecklist') : $('postChecklist');
  const answers = [];
  const questions = activeChecklist()[prefix];
  questions.forEach(question => {
    const input = block.querySelector(`[data-check-id="${CSS.escape(question.id)}"]`);
    if (!input) return;
    if (question.type === 'checkbox') {
      answers.push({ id: question.id, value: input.checked });
    } else if (question.type === 'choice') {
      answers.push({ id: question.id, value: input.value });
    } else {
      answers.push({ id: question.id, value: Number(input.value) });
    }
  });
  return answers;
}

function validateBeforeSave() {
  clearValidation();
  const errors = [];
  if (!app.activeStudentId) {
    errors.push('Select a student first.');
  }
  const studentName = $('studentName').value.trim();
  if (!studentName) {
    errors.push('Student name is required.');
    $('studentName').classList.add('invalid');
  }

  const questionBlocks = [
    { prefix: 'pre', container: $('preChecklist') },
    { prefix: 'post', container: $('postChecklist') }
  ];

  questionBlocks.forEach(({ prefix, container }) => {
    activeChecklist()[prefix].forEach(question => {
      if (!question.required) return;
      const input = container.querySelector(`[data-check-id="${CSS.escape(question.id)}"]`);
      if (!input) return;
      if (question.type === 'checkbox' && !input.checked) {
        errors.push(`${prefix.toUpperCase()}: ${question.text}`);
        input.classList.add('invalid');
      }
      if (question.type === 'choice' && !String(input.value || '').trim()) {
        errors.push(`${prefix.toUpperCase()}: ${question.text}`);
        input.classList.add('invalid');
      }
      if (question.type === 'score' && String(input.value) === '') {
        errors.push(`${prefix.toUpperCase()}: ${question.text}`);
        input.classList.add('invalid');
      }
    });
  });

  if (errors.length) {
    setValidationMessage(`Please fill required fields:\n• ${errors.slice(0, 4).join('\n• ')}`, 'error');
    return false;
  }

  setValidationMessage('Ready to save. Required fields are complete.', 'ok');
  return true;
}

function clearValidation() {
  document.querySelectorAll('.invalid').forEach(element => element.classList.remove('invalid'));
}

function setValidationMessage(message, kind = 'ok') {
  const box = $('validationBox');
  box.className = `validation-box ${kind}`;
  box.textContent = message;
}

function saveLesson() {
  if (!validateBeforeSave()) return;

  const student = activeStudent();
  const input = currentLessonInput();
  const plan = Array.from($('lessonTimeline').querySelectorAll('.timeline-step')).map((row, index) => ({
    index: index + 1,
    title: row.querySelector('h4').innerText.trim(),
    description: row.querySelector('p').innerText.trim(),
    minutes: Number(row.querySelector('.timeline-no').dataset.minutes || row.querySelector('.timeline-no').innerText || 0),
    emotion: Number(row.dataset.emotion || 0)
  }));
  const preAnswers = collectChecklistAnswers('pre');
  const postAnswers = collectChecklistAnswers('post');
  const insights = deriveSessionInsights({
    output: app.currentModelOutput,
    plan,
    preAnswers,
    postAnswers,
    input,
    student
  });
  const session = {
    id: uid('sess'),
    createdAt: new Date().toISOString(),
    studentId: student.id,
    studentName: student.name,
    input,
    plan,
    preAnswers,
    postAnswers,
    sessionScore: insights.sessionScore,
    modelMode: app.modelMode,
    modelPreset: app.modelPreset,
    generationId: app.currentGenerationId || null,
    checklistInterpretation: insights.checklistInterpretation,
    adaptation: insights.adaptation,
    riskFlags: insights.riskFlags,
    teacherNote: insights.teacherNote
  };

  app.state.lessons.unshift(session);
  app.state.lessons = app.state.lessons.slice(0, MAX_SESSIONS);
  // The plan the teacher saved (after editing the timeline) is the correction
  // of the model output: the most valuable training signal we get.
  sendHarnessFeedback(session);
  app.currentGenerationId = null;
  app.activeLessonId = session.id;
  saveState();
  renderHistory();
  renderAnalytics();
  updateMetrics();
  setValidationMessage('Lesson saved to history.', 'ok');
  // Show adaptation from saved session under the lesson plan area
  renderAdaptationBlock(session);
  // Switch to history so the user sees the saved session
  setActiveTab('history');
}

function renderHistory() {
  const wrap = $('historyList');
  const detail = $('historyDetail');
  const lessons = app.state.lessons.filter(lesson => lesson.studentId === app.activeStudentId);
  wrap.innerHTML = '';

  if (!lessons.length) {
    wrap.innerHTML = '<div class="muted">No saved lessons yet.</div>';
    detail.innerHTML = '<div class="muted">Select a student and save a lesson to see history.</div>';
    return;
  }

  lessons.forEach(lesson => {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'list-item';
    item.innerHTML = `
      <div class="dot"></div>
      <div>
        <strong>${escapeHtml(lesson.input.topic || lesson.input.subject)}</strong>
        <span>${new Date(lesson.createdAt).toLocaleString()} · Score ${lesson.sessionScore}/10</span>
      </div>
      <div class="list-pill">Open</div>
    `;
    item.addEventListener('click', () => showHistoryDetail(lesson.id));
    wrap.appendChild(item);
  });

  const selected = app.activeLessonId ? lessons.find(lesson => lesson.id === app.activeLessonId) : lessons[0];
  if (selected) showHistoryDetail(selected.id);
}

function showHistoryDetail(lessonId) {
  app.activeLessonId = lessonId;
  const lesson = app.state.lessons.find(item => item.id === lessonId);
  if (!lesson) return;
  const adaptationBullets = Array.isArray(lesson.adaptation?.bullets) ? lesson.adaptation.bullets : [];
  const riskFlags = Array.isArray(lesson.riskFlags) ? lesson.riskFlags : [];
  const detail = $('historyDetail');
  const adaptationSummary = lesson.adaptation?.summary || buildAdaptationNote(lesson);
  detail.innerHTML = `
    <div class="detail-line"><strong>${escapeHtml(lesson.input.subject)}</strong> · ${escapeHtml(lesson.input.level)} · ${lesson.input.duration} min</div>
    <div class="detail-line"><strong>Topic:</strong> ${escapeHtml(lesson.input.topic || '—')}</div>
    <div class="detail-line"><strong>Goal:</strong> ${escapeHtml(lesson.input.goal || '—')}</div>
    <div class="detail-line"><strong>Score:</strong> ${lesson.sessionScore}/10</div>
    <div class="detail-line"><strong>Language:</strong> ${escapeHtml(lesson.input?.language || app.lessonLanguage || 'EN')}</div>
    <div class="detail-line"><strong>Model mode:</strong> ${escapeHtml(lesson.modelMode || 'mock')}</div>
    <div class="detail-line"><strong>Model preset:</strong> ${escapeHtml(lesson.modelPreset || '—')}</div>
    <div class="detail-line"><strong>Checklist interpretation:</strong> ${escapeHtml(lesson.checklistInterpretation?.pre || '—')} ${escapeHtml(lesson.checklistInterpretation?.post ? `• ${lesson.checklistInterpretation.post}` : '')}</div>
    <div class="detail-line"><strong>Next lesson:</strong> ${escapeHtml(adaptationSummary || '—')}</div>
    ${adaptationBullets.length ? `<div class="detail-line"><strong>Recommendations:</strong><ul>${adaptationBullets.map(bullet => `<li>${escapeHtml(bullet)}</li>`).join('')}</ul></div>` : ''}
    ${riskFlags.length ? `<div class="detail-line"><strong>Risk flags:</strong><ul>${riskFlags.map(flag => `<li>${escapeHtml(flag)}</li>`).join('')}</ul></div>` : ''}
    <div class="detail-line"><strong>Teacher note:</strong> ${escapeHtml(lesson.teacherNote || '—')}</div>
  `;
}

function renderAnalytics() {
  const lessons = app.state.lessons.filter(lesson => lesson.studentId === app.activeStudentId);
  const scores = lessons.map(lesson => Number(lesson.sessionScore || 0));
  const avg = scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0;
  const max = scores.length ? Math.max(...scores) : 0;
  const min = scores.length ? Math.min(...scores) : 0;
  $('analyticsStats').innerHTML = `
    <div class="stat-card"><div class="v">${lessons.length}</div><div class="l">Lessons for this student</div></div>
    <div class="stat-card"><div class="v">${avg}/10</div><div class="l">Average score</div></div>
    <div class="stat-card"><div class="v">${min}/10</div><div class="l">Lowest score</div></div>
    <div class="stat-card"><div class="v">${max}/10</div><div class="l">Highest score</div></div>
  `;
  renderSparkline($('analyticsSparkline'), scores);
  renderSparkline($('dashboardSparkline'), scores);
  renderHealthSummary(lessons);
}

function renderHealthSummary(lessons) {
  const box = $('healthSummary');
  if (!box) return;
  if (!lessons.length) {
    box.innerHTML = '<div class="muted">No history yet. Save a lesson to see checklist health.</div>';
    return;
  }
  const last = lessons[0];
  box.innerHTML = `
    <div class="mini-item"><strong>Last score: ${last.sessionScore}/10</strong><span>${new Date(last.createdAt).toLocaleString()}</span></div>
    <div class="mini-item"><strong>Checklist filled</strong><span>Pre: ${last.preAnswers.length} answers, Post: ${last.postAnswers.length} answers</span></div>
    <div class="mini-item"><strong>Model mode</strong><span>${escapeHtml(last.modelMode || 'mock')}</span></div>
  `;
}

function renderSparkline(container, values) {
  if (!container) return;
  if (!values.length) {
    container.innerHTML = '<div class="muted">No data yet.</div>';
    return;
  }
  const width = Math.max(220, values.length * 40);
  const height = 120;
  const min = Math.min(...values, 0);
  const max = Math.max(...values, 10);
  const scaleX = values.length === 1 ? 0 : width / (values.length - 1);
  const points = values.map((value, index) => {
    const x = Math.round(index * scaleX);
    const y = Math.round(height - ((value - min) / ((max - min) || 1)) * (height - 12) - 6);
    return `${x},${y}`;
  }).join(' ');
  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" class="sparkline-svg">
      <polyline points="${points}" fill="none" stroke="#E8433D" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"></polyline>
    </svg>
  `;
}

function renderDashboard() {
  const box = $('currentStudentSummary');
  if (!box) return;
  const student = activeStudent();
  box.innerHTML = `
    <div class="detail-line"><strong>Name:</strong> ${escapeHtml(student.name || '—')}</div>
    <div class="detail-line"><strong>Subject:</strong> ${escapeHtml(student.subject || '—')}</div>
    <div class="detail-line"><strong>Notes:</strong> ${escapeHtml(student.notes || '—')}</div>
    <div class="detail-line"><strong>Checklist:</strong> ${student.checklistTemplate?.pre?.length || 0} pre / ${student.checklistTemplate?.post?.length || 0} post items</div>
  `;
}

function copyLessonPlan() {
  const text = buildPlainTextPlan();
  (async () => {
    try {
      await navigator.clipboard.writeText(text);
      setValidationMessage('Plan copied to clipboard.', 'ok');
    } catch (err) {
      setValidationMessage('Copy failed: use manual copy.', 'error');
    }
  })();
}

function buildPlainTextPlan() {
  const student = activeStudent();
  const input = currentLessonInput();
  const rows = [`Lesson for ${student.name}`, `${input.subject} · ${input.level} · ${input.duration} min`, `Language: ${input.language}`, `Topic: ${input.topic}`, `Goal: ${input.goal}`, ''];
  Array.from($('lessonTimeline').querySelectorAll('.timeline-step')).forEach((row, index) => {
    rows.push(`${index + 1}. ${row.querySelector('h4').innerText.trim()} (${row.querySelector('.timeline-no').innerText} min)`);
    rows.push(`   ${row.querySelector('p').innerText.trim()}`);
  });
  return rows.join('\n');
}

// Build adaptation note from session if model didn't provide one
function buildAdaptationNote(lesson) {
  if (!lesson) return 'No data yet.';
  const post = Array.isArray(lesson.postAnswers) ? lesson.postAnswers : [];
  const pre = Array.isArray(lesson.preAnswers) ? lesson.preAnswers : [];
  const emotions = Array.isArray(lesson.plan) ? lesson.plan.map(b => Number(b.emotion || 0)) : [];

  const numeric = arr => arr.map(a => answerValueToScore(a.value)).filter(value => Number.isFinite(value));
  const postNums = numeric(post);
  const preNums = numeric(pre);
  const avg = arr => (arr.length ? arr.reduce((s, v) => s + v, 0) / arr.length : null);
  const avgPost = avg(postNums);
  const avgPre = avg(preNums);
  const avgEmotion = emotions.length ? emotions.reduce((s, v) => s + v, 0) / emotions.length : null;

  const notes = [];
  if (avgPost !== null) {
    if (avgPost >= 8) notes.push('Post-lesson understanding was high — increase challenge next time.');
    else if (avgPost >= 6) notes.push('Understanding is adequate — keep similar structure.');
    else notes.push('Low post score — simplify the topic or slow the pace next lesson.');
  }
  if (avgPre !== null && avgPost !== null) {
    const delta = avgPost - avgPre;
    if (delta > 1) notes.push('Learning gain observed — good progression.');
    else if (delta < -1) notes.push('Engagement dropped — topic may have been too difficult.');
  }
  if (avgEmotion !== null) {
    if (avgEmotion < -0.5) notes.push('Emotion map shows struggle — add more scaffolding and encouragement.');
    else if (avgEmotion > 1) notes.push('Student was positively engaged — consider adding stretch tasks.');
  }
  if (!notes.length) return 'Not enough data to generate adaptation advice.';
  return notes.join(' ');
}

function printPlan() {
  window.print();
}

function toggleModelMode(mode) {
  app.modelMode = mode;
  localStorage.setItem(MODEL_MODE_KEY, mode);
  if (mode === 'harness') refreshHarnessStatus();
  if (mode === 'test' && !app.modelBaseUrl) {
    app.modelBaseUrl = 'http://127.0.0.1:8000/v1/chat/completions';
    localStorage.setItem(MODEL_BASE_URL_KEY, app.modelBaseUrl);
    const baseUrlField = $('modelBaseUrl');
    if (baseUrlField) baseUrlField.value = app.modelBaseUrl;
  }
  updateMetrics();
  const preset = modelPresetCatalog[app.modelPreset] || modelPresetCatalog['qwen2.5-3b-instruct'];
  $('modelNotes').innerHTML = mode === 'harness'
    ? '<div class="detail-line">Harness mode: the server picks the model from harness.config.json, keeps the API key, enforces token budgets and logs each plan and your edits for later evaluation and fine-tuning.</div><div class="detail-line">Student and teacher names are replaced with placeholders before anything is sent or logged.</div>'
    : mode === 'real'
    ? '<div class="detail-line">Real mode enabled. The app will call your backend API and expect JSON lesson plans.</div><div class="detail-line">Use the prompt on this tab as the system prompt.</div>'
    : mode === 'test'
      ? `<div class="detail-line">Test mode is active with <strong>${escapeHtml(preset.label)}</strong>.</div><div class="detail-line">${escapeHtml(preset.note)}</div>`
      : '<div class="detail-line">Mock mode is active. The app uses local templates and deterministic lesson generation.</div>';
}

function setTestModelPreset(presetKey) {
  if (!modelPresetCatalog[presetKey]) return;
  app.modelPreset = presetKey;
  localStorage.setItem(MODEL_PRESET_KEY, presetKey);
  if (app.modelMode === 'test') {
    toggleModelMode('test');
  } else {
    updateMetrics();
  }
}

function useHuggingFace() {
  const preset = $('modelPreset')?.value || 'Qwen/Qwen2.5-Coder-7B-Instruct';
  const hfUrl = hfPresets[preset] || hfPresets['Qwen/Qwen2.5-Coder-7B-Instruct'];
  app.modelPreset = preset;
  app.modelBaseUrl = hfUrl;
  app.modelProvider = 'huggingface';
  localStorage.setItem(MODEL_PRESET_KEY, preset);
  localStorage.setItem(MODEL_BASE_URL_KEY, hfUrl);
  localStorage.setItem(MODEL_PROVIDER_KEY, 'huggingface');
  if ($('modelBaseUrl')) $('modelBaseUrl').value = hfUrl;
  if ($('modelProvider')) $('modelProvider').value = 'huggingface';
  if ($('modelPreset')) $('modelPreset').value = preset;
  setSimpleModelMode('real');
  setValidationMessage('HuggingFace endpoint set. Enter your HF token in the API key field and click Save config.', 'ok');
}

function saveModelConfig() {
  app.modelProvider = $('modelProvider')?.value || 'openai-compatible';
  app.modelBaseUrl = ($('modelBaseUrl')?.value || '').trim();
  app.modelApiKey = ($('modelApiKey')?.value || '').trim();
  localStorage.setItem(MODEL_PROVIDER_KEY, app.modelProvider);
  localStorage.setItem(MODEL_BASE_URL_KEY, app.modelBaseUrl);
  localStorage.removeItem(MODEL_API_KEY);
  setValidationMessage('Model config saved.', 'ok');
}

function fillDemoData() {
  if (!confirm('Load demo students and lesson history?')) return;
  const first = activeStudent();
  const secondId = uid('stu');
  app.state.students = [
    first,
    {
      id: secondId,
      name: 'Anna M.',
      subject: 'Math',
      notes: 'Needs a slower pace and more practice.',
      checklistTemplate: {
        pre: defaultChecklist.pre,
        post: defaultChecklist.post
      },
      createdAt: new Date().toISOString()
    }
  ].map(student => ({ ...student, checklistTemplate: sanitizeChecklist(student.checklistTemplate) }));
  app.activeStudentId = first.id;
  app.state.selectedStudentId = first.id;
  app.state.lessons = [
    {
      id: uid('sess'),
      createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      studentId: first.id,
      studentName: first.name,
      input: { subject: 'English', topic: 'Present Simple', goal: 'Practice core concept', level: 'A2', duration: 45, notes: 'Demo note' },
      plan: [],
      preAnswers: [{ id: 'pre-1', value: true }, { id: 'pre-2', value: 6 }],
      postAnswers: [{ id: 'post-1', value: true }, { id: 'post-2', value: 7 }],
      sessionScore: 7,
      modelMode: 'mock'
    },
    {
      id: uid('sess'),
      createdAt: new Date(Date.now() - 86400000).toISOString(),
      studentId: first.id,
      studentName: first.name,
      input: { subject: 'English', topic: 'Past Simple', goal: 'Use past tense in short answers', level: 'A2', duration: 45, notes: 'Demo note' },
      plan: [],
      preAnswers: [{ id: 'pre-1', value: true }, { id: 'pre-2', value: 7 }],
      postAnswers: [{ id: 'post-1', value: true }, { id: 'post-2', value: 8 }],
      sessionScore: 8,
      modelMode: 'mock'
    }
  ];
  const todayDow = new Date().getDay();
  const otherDow = (todayDow + 2) % 7;
  // Demo lessons start a few hours from now so "today" always has an upcoming one.
  const demoStart = ahead => `${String(Math.min(new Date().getHours() + ahead, 22)).padStart(2, '0')}:00`;
  app.state.schedule = [
    { id: uid('sched'), studentId: first.id, student: first.name, subject: 'English', level: 'A2', start: demoStart(1), len: 45, days: [todayDow, otherDow], from: '2000-01-01', status: {} },
    { id: uid('sched'), studentId: secondId, student: 'Anna M.', subject: 'Math', level: 'Grade 7', start: demoStart(3), len: 60, days: [todayDow], from: '2000-01-01', status: {} }
  ];
  const soon = n => new Date(Date.now() + 86400000 * n).toISOString().slice(0, 10);
  app.state.homework = [
    { id: uid('hw'), studentId: first.id, student: first.name, task: 'Present Simple, worksheet 2', due: soon(-1), done: false },
    { id: uid('hw'), studentId: secondId, student: 'Anna M.', task: 'Fractions, problems 5-10', due: soon(0), done: false },
    { id: uid('hw'), studentId: first.id, student: first.name, task: 'Read one short story', due: soon(2), done: false }
  ];
  app.state.modules = [
    { id: uid('mod'), studentId: first.id, student: first.name, title: 'Past Simple · эссе', flag: 'Эссе глянуть', firstAttempt: true, status: 'pending' },
    { id: uid('mod'), studentId: secondId, student: 'Anna M.', title: 'Дроби · тест', flag: 'AI уверен · 11/12', firstAttempt: true, status: 'pending' },
    { id: uid('mod'), studentId: secondId, student: 'Anna M.', title: 'Уравнения · задачи', flag: 'Задача 6 под вопросом', firstAttempt: true, status: 'pending' }
  ];
  saveState();
  syncStudentForm();
  renderStudentList();
  renderLesson();
  renderHistory();
  renderAnalytics();
  renderDashboard();
  updateMetrics();
  renderToday();
}

function resetApp() {
  if (!confirm('Reset all local app data?')) return;
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(MODEL_MODE_KEY);
  localStorage.removeItem(MODEL_PRESET_KEY);
  localStorage.removeItem(LESSON_LANGUAGE_KEY);
  localStorage.removeItem(MODEL_PROVIDER_KEY);
  localStorage.removeItem(MODEL_BASE_URL_KEY);
  localStorage.removeItem(MODEL_API_KEY);
  app.state = defaultState();
  app.activeStudentId = app.state.selectedStudentId;
  app.activeLessonId = null;
  app.modelMode = 'mock';
  app.modelPreset = 'qwen2.5-3b-instruct';
  app.lessonLanguage = 'EN';
  app.modelProvider = 'openai-compatible';
  app.modelBaseUrl = '';
  app.modelApiKey = '';
  syncStudentForm();
  syncSubjectLessonFields($('lessonSubject')?.value || 'English');
  renderStudentList();
  renderLesson();
  renderHistory();
  renderAnalytics();
  renderDashboard();
  updateMetrics();
  renderToday();
  setValidationMessage('App reset complete.', 'ok');
}

function syncSubjectLessonFields(subject, { preserveValues = false } = {}) {
  const config = getSubjectLessonConfig(subject);
  applySubjectTheme(subject);
  applySubjectLessonCatalog(subject);
  if (!preserveValues) {
    const topic = $('lessonTopic');
    const goal = $('lessonGoal');
    const level = $('lessonLevel');
    if (topic) topic.value = config.defaultTopic;
    if (goal) goal.value = config.defaultGoal;
    if (level) level.value = config.levels[0];
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function bindEvents() {
  document.querySelectorAll('.tab').forEach(button => {
    button.addEventListener('click', () => setActiveTab(button.dataset.tab));
  });
  bindTodayEvents();

  $('studentSearch').addEventListener('input', event => renderStudentList(event.target.value));
  $('btnAddStudent').addEventListener('click', addStudent);
  $('btnSaveStudent').addEventListener('click', saveStudent);
  $('btnResetChecklist').addEventListener('click', resetStudentChecklist);

  $('lessonDuration').addEventListener('input', updateDurationLabel);
  $('btnGenerateLesson').addEventListener('click', generateLessonPlan);
  $('btnQuickLesson').addEventListener('click', generateLessonPlan);
  $('btnQuickLesson').addEventListener('click', () => { generateLessonPlan(); setActiveTab('lesson'); });
  $('btnCopyPlan').addEventListener('click', copyLessonPlan);
  $('btnPrintPlan').addEventListener('click', printPlan);
  $('btnSaveLesson').addEventListener('click', saveLesson);
  $('btnDemoData').addEventListener('click', () => confirmInline('btnDemoData', fillDemoData));
  $('btnReset').addEventListener('click', () => confirmInline('btnReset', resetApp));

  $('btnCopyPrompt').addEventListener('click', () => {
    loadRealModelPrompt().then(prompt => {
      navigator.clipboard?.writeText(prompt).then(() => {
        setValidationMessage('Prompt copied.', 'ok');
      });
    });
  });
  $('btnUseTestModel').addEventListener('click', () => toggleModelMode('test'));
  $('btnSaveModelConfig').addEventListener('click', saveModelConfig);
  $('btnUseMock').addEventListener('click', () => toggleModelMode('mock'));
  const btnExport = document.getElementById('btnExport');
  if (btnExport) btnExport.addEventListener('click', exportAllData);
  const btnImport = document.getElementById('btnImport');
  if (btnImport) btnImport.addEventListener('click', importAllData);
  const btnToggleJson = document.getElementById('btnToggleChecklistJson');
  if (btnToggleJson) btnToggleJson.addEventListener('click', toggleChecklistJsonVisibility);
  const btnModelMock = document.getElementById('btnModelMock');
  const btnModelTest = document.getElementById('btnModelTest');
  const btnModelReal = document.getElementById('btnModelReal');
  if (btnModelMock) btnModelMock.addEventListener('click', () => setSimpleModelMode('mock'));
  if (btnModelTest) btnModelTest.addEventListener('click', () => setSimpleModelMode('test'));
  if (btnModelReal) btnModelReal.addEventListener('click', () => setSimpleModelMode('real'));
  const btnModelHarness = document.getElementById('btnModelHarness');
  if (btnModelHarness) btnModelHarness.addEventListener('click', () => setSimpleModelMode('harness'));
  const btnSaveHarness = document.getElementById('btnSaveHarnessSettings');
  if (btnSaveHarness) btnSaveHarness.addEventListener('click', saveHarnessSettings);
  const btnUseHuggingFace = document.getElementById('btnUseHuggingFace');
  if (btnUseHuggingFace) btnUseHuggingFace.addEventListener('click', useHuggingFace);

  $('lessonSubject').addEventListener('change', () => {
    syncSubjectLessonFields($('lessonSubject').value);
    renderLesson();
  });
  $('lessonLanguage').addEventListener('change', () => {
    app.lessonLanguage = $('lessonLanguage').value || 'EN';
    localStorage.setItem(LESSON_LANGUAGE_KEY, app.lessonLanguage);
    renderLesson();
    renderDashboard();
  });
  $('lessonTopic').addEventListener('change', renderLesson);
  $('lessonLevel').addEventListener('change', renderLesson);
  $('lessonGoal').addEventListener('input', renderLesson);
  $('lessonNotes').addEventListener('input', renderLesson);
  $('studentName').addEventListener('input', () => {
    $('lessonStudentLabel').textContent = $('studentName').value.trim() || 'Student';
  });
  const btnChatSend = $('btnChatSend');
  if (btnChatSend) btnChatSend.addEventListener('click', sendChatMessage);
  const chatInput = $('chatInput');
  if (chatInput) {
    chatInput.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
    });
    chatInput.addEventListener('input', () => {
      chatInput.style.height = 'auto';
      chatInput.style.height = Math.min(chatInput.scrollHeight, 120) + 'px';
    });
  }
  const btnClearChat = $('btnClearChat');
  if (btnClearChat) btnClearChat.addEventListener('click', clearChat);

  $('modelPreset').addEventListener('change', () => setTestModelPreset($('modelPreset').value));
  $('modelProvider').addEventListener('change', () => saveModelConfig());
  $('modelBaseUrl').addEventListener('change', () => saveModelConfig());
  $('modelApiKey').addEventListener('change', () => saveModelConfig());

  loadRealModelPrompt().then(prompt => {
    const promptField = document.getElementById('realModelPrompt');
    if (promptField) promptField.value = prompt;
  });
  updateModelUiFromState();
  applySubjectTheme($('lessonSubject')?.value || 'English');
  $('modelNotes').innerHTML = '<div class="detail-line">Mock mode is active. The app uses local lesson templates.</div><div class="detail-line">Switch to real mode only when your backend returns lesson JSON with blocks, adaptation and risk flags.</div>';
  $('modelNotes').innerHTML = '<div class="detail-line">Mock mode is active. The app uses local lesson templates.</div><div class="detail-line">Switch to real mode only when your backend returns lesson JSON with blocks, checklist interpretation, adaptation, risk flags, and a teacher note.</div>';
}

function init() {
  app.activeStudentId = app.state.selectedStudentId;
  syncStudentForm();
  syncSubjectLessonFields($('lessonSubject')?.value || 'English');
  renderStudentList();
  updateDurationLabel();
  generateLessonPlan();
  renderHistory();
  renderAnalytics();
  renderDashboard();
  updateMetrics();
  renderToday();
  setActiveTab('today');
  updateChatContextBar();
  updateModelUiFromState();
  toggleModelMode(app.modelMode);
  bindEvents();
}

// Inline confirmation helper (avoids blocking native confirm)
function confirmInline(buttonId, action) {
  const btn = $(buttonId);
  if (!btn) {
    action();
    return;
  }
  if (btn.dataset.confirming === '1') {
    btn.dataset.confirming = '0';
    btn.classList.remove('btn-danger');
    btn.textContent = btn.dataset.originalText || btn.textContent;
    action();
    return;
  }
  btn.dataset.confirming = '1';
  btn.dataset.originalText = btn.textContent;
  btn.textContent = 'Click again to confirm';
  btn.classList.add('btn-danger');
  setTimeout(() => {
    if (btn.dataset.confirming === '1') {
      btn.dataset.confirming = '0';
      btn.classList.remove('btn-danger');
      btn.textContent = btn.dataset.originalText || btn.textContent;
    }
  }, 3500);
}

// Export / import app state
function exportAllData() {
  const data = JSON.stringify(app.state, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'teacher-support-data.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  setValidationMessage('Export started.', 'ok');
}

function importAllData() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'application/json';
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        app.state = normalizeState(parsed);
        app.activeStudentId = app.state.selectedStudentId;
        saveState();
        syncStudentForm();
        renderStudentList();
        renderLesson();
        renderHistory();
        renderAnalytics();
        renderDashboard();
        updateMetrics();
        renderToday();
        setValidationMessage('Import complete.', 'ok');
      } catch (err) {
        setValidationMessage('Import failed: invalid file.', 'error');
      }
    };
    reader.readAsText(file);
  });
  input.click();
}

// ── Chat ──────────────────────────────────────────────────────────────────────

const chatSystemPrompt = `You are an expert teaching assistant embedded in TeacherSupport Studio.
You help teachers and private tutors with lesson planning, student management, and modern educational strategies.
You have access to the current student's profile and recent lesson history (provided in each message).
Be concise, practical, and specific. Prioritize actionable advice over theory.
When suggesting activities, tie them to the student's subject and level.
If you don't have enough context, ask one clarifying question.
Respond in the same language the user writes in.`;

const chatMockReplies = {
  warm: [
    'A good warm-up for {subject} is a 5-minute recall activity. Ask the student to write 3 things they remember from the last lesson — it activates memory and shows you where gaps remain.',
    'Try a quick "what do you know about..." opener. It takes 2-3 minutes and reveals misconceptions before you dive in.',
  ],
  motivation: [
    'When motivation drops, shorten the task length rather than the difficulty. A 5-minute sprint feels achievable; a 30-minute block can feel overwhelming.',
    'For {name}, try linking the topic to something they mentioned in their profile notes. Personal relevance is a strong motivator.',
    'Add an element of choice — let the student pick which task to start with. Autonomy boosts engagement even in small doses.',
  ],
  checklist: [
    'Your post-checklist data shows whether understanding was achieved. If scores are consistently below 6, the pace is too fast — either shorten the topic or add a mid-lesson check.',
    'Pre-checklist readiness scores under 5 are a signal to start with review rather than new content.',
  ],
  progress: [
    'Looking at the lesson history for {name}: the score trend gives a clear picture of whether the current approach is working. A plateau usually means it\'s time to vary the activity type.',
    'If scores are improving steadily, you can start introducing slightly harder tasks — stretch goals are safe when confidence is up.',
  ],
  plan: [
    'A solid 45-minute {subject} lesson for {level}: 10 min warm-up → 15 min guided practice with 2 examples → 12 min independent task → 8 min exit ticket. Adjust the guided block based on the pre-checklist score.',
    'For {subject} at {level}: keep the first block short and low-stakes. Students need a few minutes to shift mental gears before they can absorb new content.',
  ],
  default: [
    'Based on {name}\'s profile and recent sessions: focus the next lesson on consolidating the current topic before introducing anything new.',
    'Good question. For {subject} at this level, I\'d recommend keeping tasks under 15 minutes each and using the exit ticket to decide whether to move on.',
    'One practical approach: after each block, ask the student to rate their understanding 1–5. It takes 10 seconds and gives you real-time data without formal testing.',
    'Modern education research consistently shows that spaced practice beats massed practice. Instead of one long session per week, two shorter sessions produce better long-term retention.',
  ]
};

function chatMockResponse(text) {
  const student = activeStudent();
  const name = student?.name || 'the student';
  const subject = student?.subject || 'this subject';
  const lessons = app.state.lessons.filter(l => l.studentId === app.activeStudentId);
  const level = lessons[0]?.input?.level || 'their level';

  const lower = text.toLowerCase();
  let pool;
  if (/warm.?up|starter|opener/i.test(lower)) pool = chatMockReplies.warm;
  else if (/motiv|engag|boring|distract/i.test(lower)) pool = chatMockReplies.motivation;
  else if (/checklist|score|answer/i.test(lower)) pool = chatMockReplies.checklist;
  else if (/progress|trend|improv|history/i.test(lower)) pool = chatMockReplies.progress;
  else if (/plan|lesson|structur|block/i.test(lower)) pool = chatMockReplies.plan;
  else pool = chatMockReplies.default;

  const template = pool[Math.floor(Math.random() * pool.length)];
  return template
    .replace(/{name}/g, name)
    .replace(/{subject}/g, subject)
    .replace(/{level}/g, level);
}

async function requestChatFromModel(messages) {
  if (app.modelMode === 'harness') {
    const result = await harnessPost('generate', {
      task: 'chat',
      messages: [{ role: 'system', content: chatSystemPrompt }, ...messages],
      redact: knownPersonalNames()
    });
    return result.content || null;
  }
  const endpoint = resolveModelEndpoint();
  if (!endpoint) return null;
  const body = {
    model: app.modelPreset,
    messages: [
      { role: 'system', content: chatSystemPrompt },
      ...messages
    ],
    temperature: 0.5
  };
  const isHuggingFace = endpoint.includes('router.huggingface.co');
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(app.modelApiKey ? { Authorization: `Bearer ${app.modelApiKey}` } : {}),
      ...(isHuggingFace ? { 'X-Wait-For-Model': 'true' } : {})
    },
    body: JSON.stringify(body)
  });
  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Chat model error: ${response.status}${errText ? ' — ' + errText.slice(0, 120) : ''}`);
  }
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || null;
}

function buildChatContext() {
  const student = activeStudent();
  const lessons = app.state.lessons
    .filter(l => l.studentId === app.activeStudentId)
    .slice(0, 3)
    .map(l => ({ topic: l.input?.topic, subject: l.input?.subject, score: l.sessionScore, date: l.createdAt }));
  return `Student context: name=${student.name}, subject=${student.subject}, notes=${student.notes || 'none'}. Recent lessons: ${JSON.stringify(lessons)}.`;
}

function appendChatBubble(role, text, typing = false) {
  const wrap = $('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-bubble ${role}${typing ? ' typing' : ''}`;
  const body = document.createElement('div');
  body.className = 'bubble-body';
  body.textContent = text;
  div.appendChild(body);
  wrap.appendChild(div);
  wrap.scrollTop = wrap.scrollHeight;
  return div;
}

async function sendChatMessage() {
  const input = $('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  input.style.height = '';

  appendChatBubble('user', text);

  if (!app.chatHistory) app.chatHistory = [];
  app.chatHistory.push({ role: 'user', content: buildChatContext() + '\n\nUser: ' + text });

  const typingEl = appendChatBubble('assistant', '…', true);

  try {
    let reply;
    if (app.modelMode === 'test' || app.modelMode === 'real' || app.modelMode === 'harness') {
      reply = await requestChatFromModel(app.chatHistory);
    }
    if (!reply) reply = chatMockResponse(text);

    typingEl.remove();
    const bubble = appendChatBubble('assistant', '');
    bubble.querySelector('.bubble-body').innerHTML = reply
      .split('\n')
      .map(line => line.startsWith('- ') || line.startsWith('• ')
        ? `<li>${escapeHtml(line.slice(2))}</li>`
        : escapeHtml(line))
      .join('<br>')
      .replace(/(<li>.*<\/li>)+/g, match => `<ul>${match}</ul>`);

    app.chatHistory.push({ role: 'assistant', content: reply });
    if (app.chatHistory.length > 20) app.chatHistory = app.chatHistory.slice(-20);
  } catch (err) {
    typingEl.remove();
    appendChatBubble('assistant', 'Something went wrong. ' + (err.message || 'Please try again.'));
  }
}

function clearChat() {
  app.chatHistory = [];
  const wrap = $('chatMessages');
  wrap.innerHTML = '';
  appendChatBubble('assistant', 'Chat cleared. How can I help you?');
}

function updateChatContextBar() {
  const el = $('chatStudentName');
  if (el) el.textContent = activeStudent()?.name || 'Student';
}

// ── Today / Schedule / Modules / Focus session ──────────────────────────────
// The weekly schedule is separate from app.state.lessons (saved AI-generated
// lesson sessions). Interface language of this shell is Russian; the working
// panels (students, lesson builder, analytics, ...) are still English.

const SCHED_DOW = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const SCHED_DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];
const RU_WEEKDAYS = ['воскресенье', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота'];
const RU_MONTHS = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const RU_MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const SUBJECT_RU = { English: 'Английский', Math: 'Математика' };

const schedKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const schedMins = t => (+t.slice(0, 2)) * 60 + (+t.slice(3, 5));
const schedHhmm = m => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const schedDur = m => m >= 60 ? (m % 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : `${Math.floor(m / 60)} ч`) : `${m} мин`;
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);

function ruPlural(n, one, few, many) {
  const a = Math.abs(n) % 100, b = a % 10;
  if (a > 10 && a < 20) return many;
  if (b > 1 && b < 5) return few;
  if (b === 1) return one;
  return many;
}

const schedToday = new Date(); schedToday.setHours(0, 0, 0, 0);
let schedSelected = new Date(schedToday);
let schedViewMonth = new Date(schedToday.getFullYear(), schedToday.getMonth(), 1);
let schedEditing = null;
let schedSubject = 'English';
let schedDays = [];

function scheduleOn(date) {
  const k = schedKey(date), dow = date.getDay();
  return app.state.schedule
    .filter(l => l.days.includes(dow) && k >= l.from)
    .sort((a, b) => schedMins(a.start) - schedMins(b.start))
    .map(l => ({ ...l, state: l.status[k] || 'planned' }));
}
const schedCountOn = date => scheduleOn(date).length;

function showToast(message, ms = 3500) {
  const el = $('toast');
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => { el.hidden = true; }, ms);
}

const pendingModules = () => app.state.modules.filter(m => m.status === 'pending');

function todayLessons() {
  return scheduleOn(schedToday).filter(l => l.state !== 'cancelled');
}

function nextLessonToday() {
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  return todayLessons().find(l => l.state !== 'done' && schedMins(l.start) + l.len > nowMins) || null;
}

function greetingFor(hour) {
  if (hour < 5) return 'Доброй ночи';
  if (hour < 12) return 'Доброе утро';
  if (hour < 18) return 'Добрый день';
  return 'Добрый вечер';
}

function teacherName() {
  const name = (app.state.teacher?.name || '').trim();
  return name && name !== 'Teacher' ? name : '';
}

function renderHome() {
  const name = teacherName();
  const greet = greetingFor(new Date().getHours());
  $('greetTitle').textContent = name ? `${greet}, ${name}` : greet;
  const avatar = $('avatar');
  if (avatar) avatar.textContent = name ? name.charAt(0).toUpperCase() : '•';

  const lessons = todayLessons();
  const pending = pendingModules().length;
  const dateText = `${cap1(RU_WEEKDAYS[schedToday.getDay()])}, ${schedToday.getDate()} ${RU_MONTHS_GEN[schedToday.getMonth()]}`;
  const parts = [dateText];
  parts.push(lessons.length
    ? `${lessons.length} ${ruPlural(lessons.length, 'урок', 'урока', 'уроков')} сегодня`
    : 'сегодня уроков нет');
  if (pending) {
    parts.push(`${pending} ${ruPlural(pending, 'модуль ждёт', 'модуля ждут', 'модулей ждут')} проверки`);
  }
  $('greetSub').textContent = parts.join(' · ');

  const next = nextLessonToday();
  let hint;
  if (!lessons.length) hint = 'Уроков сегодня нет. Хороший день, чтобы подготовить материалы наперёд.';
  else if (!next) hint = lessons.every(l => l.state === 'done')
    ? 'Все уроки на сегодня проведены. Спасибо за работу!'
    : 'Уроки на сегодня прошли — отметьте, какие из них проведены.';
  else hint = `Ближайший урок — ${next.student} в ${next.start}. План можно собрать за пару минут.`;
  $('hintText').textContent = hint;

  $('startSub').textContent = next
    ? `Ближайший: ${next.student}, ${next.start}`
    : (lessons.length ? 'На сегодня уроков больше нет' : 'Добавьте урок в расписание');

  renderTodayList(lessons, next);
  renderModuleLists();
}

function renderTodayList(lessons, next) {
  const box = $('todayList');
  if (!box) return;
  if (!lessons.length) {
    box.innerHTML = `<div class="empty"><b>На сегодня уроков нет.</b>Добавьте урок кнопкой «+ Урок» — он повторится в выбранные дни недели.</div>`;
    return;
  }
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();
  box.innerHTML = '';
  lessons.forEach(l => {
    const done = l.state === 'done';
    const isNext = next && next.id === l.id;
    const upcoming = schedMins(l.start) > nowMins;
    const label = done ? 'Открыть' : isNext ? 'Начать' : upcoming ? 'Подготовить' : 'Открыть';

    const row = document.createElement('div');
    row.className = 'row' + (done ? ' done' : '');
    row.innerHTML = `
      <span class="time">${l.start}</span>
      <div class="who"><b>${escapeHtml(l.student)} · ${escapeHtml(l.level)}</b><span>${SUBJECT_RU[l.subject] || escapeHtml(l.subject)} · ${l.len} мин</span></div>
      <div class="row-actions"></div>`;
    const acts = row.querySelector('.row-actions');

    const mark = document.createElement('button');
    mark.className = 'btn-done' + (done ? ' on' : '');
    mark.textContent = done ? 'Проведён ✓' : 'Отметить';
    mark.setAttribute('aria-pressed', done);
    mark.setAttribute('aria-label', `${done ? 'Снять отметку' : 'Отметить проведённым'}: ${l.student}, ${l.start}`);
    mark.onclick = () => toggleLessonDone(l.id, schedToday);

    const go = document.createElement('button');
    go.className = 'btn btn-s' + (isNext ? ' btn-p' : '');
    go.textContent = label;
    go.onclick = () => startLessonFor(l);

    acts.append(mark, go);
    box.appendChild(row);
  });
}

function toggleLessonDone(id, date) {
  const src = app.state.schedule.find(x => x.id === id);
  if (!src) return;
  const k = schedKey(date);
  if (src.status[k] === 'done') delete src.status[k]; else src.status[k] = 'done';
  saveState();
  renderToday();
}

function startLessonFor(l) {
  const wanted = l.student.trim().toLowerCase();
  const student = app.state.students.find(s => s.id === l.studentId)
    || app.state.students.find(s => s.name.trim().toLowerCase() === wanted);
  if (student) selectStudent(student.id);
  const subject = $('lessonSubject');
  if (subject && subject.value !== l.subject) {
    subject.value = l.subject;
    syncSubjectLessonFields(l.subject);
  }
  const level = $('lessonLevel');
  if (level && l.level && l.level !== '—' && [...(level.options || [])].some(o => o.value === l.level)) level.value = l.level;
  generateLessonPlan();
  setActiveTab('lesson');
  window.scrollTo({ top: 0 });
}

// ── Modules (demo data only until a backend exists) ─────────────────────────
function moduleRowHtml(m) {
  const tone = m.status === 'reviewed' ? ' ok' : '';
  const badge = m.status === 'reviewed' ? 'Проверено' : escapeHtml(m.flag || 'Ждёт проверки');
  const action = m.status === 'reviewed' ? 'Вернуть' : 'Проверено';
  return `<div class="mod">
    <div class="who"><b>${escapeHtml(m.student)} · ${escapeHtml(m.title)}</b><span>${m.firstAttempt ? 'Первая попытка' : 'Повторное прохождение'}</span></div>
    <div class="row-actions"><span class="badge${tone}">${badge}</span><button class="btn btn-s" data-mod="${escapeHtml(m.id)}">${action}</button></div>
  </div>`;
}

function renderModuleLists() {
  const side = $('modList');
  if (side) {
    const list = pendingModules().slice(0, 5);
    side.innerHTML = list.length
      ? list.map(m => moduleRowHtml(m)).join('')
      : `<div class="empty"><b>Пока ничего на проверке.</b>Здесь появятся модули, которые ученики прошли впервые.</div>`;
  }
  const full = $('modulesFull');
  if (full) {
    const all = [...app.state.modules].sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1));
    full.innerHTML = all.length
      ? all.map(m => moduleRowHtml(m)).join('')
      : `<div class="empty"><b>Модулей пока нет.</b>Загрузите демо-данные из меню профиля, чтобы увидеть, как это будет выглядеть.</div>`;
  }
  document.querySelectorAll('[data-mod]').forEach(btn => {
    btn.onclick = () => {
      const m = app.state.modules.find(x => x.id === btn.dataset.mod);
      if (!m) return;
      m.status = m.status === 'pending' ? 'reviewed' : 'pending';
      saveState();
      renderHome();
    };
  });
}

// ── Schedule section (calendar, day rail, homework) ─────────────────────────
function renderTodayCal() {
  const grid = $('calGrid');
  if (!grid) return;
  grid.innerHTML = '';
  $('calMonth').textContent = `${cap1(RU_MONTHS[schedViewMonth.getMonth()])} ${schedViewMonth.getFullYear()}`;

  SCHED_DOW_ORDER.forEach(i => {
    const s = document.createElement('span');
    s.className = 'dow'; s.textContent = SCHED_DOW[i]; grid.appendChild(s);
  });

  const y = schedViewMonth.getFullYear(), m = schedViewMonth.getMonth();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const total = new Date(y, m + 1, 0).getDate();

  for (let i = 0; i < lead; i++) {
    const e = document.createElement('div'); e.className = 'day is-empty'; grid.appendChild(e);
  }
  for (let d = 1; d <= total; d++) {
    const date = new Date(y, m, d); date.setHours(0, 0, 0, 0);
    const b = document.createElement('button');
    b.className = 'day';
    b.textContent = d;
    b.setAttribute('aria-label', `${d} ${RU_MONTHS_GEN[m]}, ${RU_WEEKDAYS[date.getDay()]}`);
    if (schedKey(date) === schedKey(schedToday)) b.classList.add('is-today');
    if (schedKey(date) === schedKey(schedSelected)) b.classList.add('is-sel');
    if (schedCountOn(date)) {
      const dot = document.createElement('span'); dot.className = 'dot'; b.appendChild(dot);
    }
    b.onclick = () => { schedSelected = date; renderToday(); };
    grid.appendChild(b);
  }
}

function renderTodayRail() {
  const wrap = $('railWrap');
  if (!wrap) return;
  const ls = scheduleOn(schedSelected);
  const active = ls.filter(l => l.state !== 'cancelled');

  $('railTitle').textContent = schedKey(schedSelected) === schedKey(schedToday)
    ? 'Расписание на сегодня'
    : `Расписание: ${RU_WEEKDAYS[schedSelected.getDay()]}, ${schedSelected.getDate()} ${RU_MONTHS_GEN[schedSelected.getMonth()]}`;

  const done = ls.filter(l => l.state === 'done').length;
  $('fill').style.width = active.length ? `${done / active.length * 100}%` : '0%';
  $('progressLabel').textContent = active.length ? `Проведено ${done} из ${active.length}` : '—';

  if (!ls.length) {
    $('railRange').textContent = '';
    wrap.innerHTML = `<div class="empty" style="border-top:0"><b>В этот день уроков нет.</b>Добавьте урок, чтобы заполнить день.</div>`;
    return;
  }

  const first = Math.floor(Math.min(...ls.map(l => schedMins(l.start))) / 60) * 60;
  const last = Math.ceil(Math.max(...ls.map(l => schedMins(l.start) + l.len)) / 60) * 60;
  $('railRange').textContent = `${schedHhmm(first)} – ${schedHhmm(last)}`;

  const H = 72, span = (last - first) / 60;
  const y = m => (m - first) / 60 * H;

  const rail = document.createElement('div');
  rail.className = 'rail';
  rail.style.height = span * H + 'px';

  for (let h = first; h <= last; h += 60) {
    const lbl = document.createElement('span');
    lbl.className = 'rail-hour'; lbl.style.top = y(h) + 'px'; lbl.textContent = schedHhmm(h);
    rail.appendChild(lbl);
    const ln = document.createElement('div');
    ln.className = 'rail-line'; ln.style.top = y(h) + 'px';
    rail.appendChild(ln);
  }

  let cursor = first;
  active.forEach(l => {
    const s = schedMins(l.start);
    if (s - cursor >= 30) rail.appendChild(schedGapBlock(cursor, s, y, H));
    cursor = Math.max(cursor, s + l.len);
  });

  ls.forEach(l => {
    const s = schedMins(l.start);
    const el = document.createElement('div');
    el.className = 'block lesson' + (l.state === 'done' ? ' is-done' : l.state === 'cancelled' ? ' is-off' : '');
    if (l.len <= 45) el.classList.add('tight');
    el.style.top = y(s) + 'px';
    el.style.height = (l.len / 60 * H - 4) + 'px';

    el.innerHTML = `
      <div class="l-body">
        <div class="l-name">${escapeHtml(l.student)}</div>
        <div class="l-meta">${SUBJECT_RU[l.subject] || escapeHtml(l.subject)} · ${escapeHtml(l.level)} · ${l.len} мин</div>
      </div>
      <span class="l-time">${l.start}–${schedHhmm(s + l.len)}</span>`;

    const acts = document.createElement('div');
    acts.className = 'l-actions';
    if (l.state !== 'cancelled') {
      const mark = document.createElement('button');
      mark.className = 'chip' + (l.state === 'done' ? ' done' : '');
      mark.textContent = l.state === 'done' ? 'Проведён' : 'Отметить';
      mark.onclick = e => {
        e.stopPropagation();
        toggleLessonDone(l.id, schedSelected);
      };
      acts.appendChild(mark);
    }
    el.appendChild(acts);
    el.onclick = () => openScheduleSheet(l);
    rail.appendChild(el);
  });

  wrap.innerHTML = '';
  wrap.appendChild(rail);
}

function schedGapBlock(from, to, y, H) {
  const g = document.createElement('div');
  g.className = 'block gap';
  if (to - from <= 45) g.classList.add('tight');
  g.style.top = y(from) + 'px';
  g.style.height = ((to - from) / 60 * H - 4) + 'px';
  g.innerHTML = `<span class="gap-label">${schedDur(to - from)} свободно · ${schedHhmm(from)}</span>`;
  const b = document.createElement('button');
  b.className = 'chip'; b.textContent = 'Занять';
  b.onclick = e => { e.stopPropagation(); openScheduleSheet(null, schedHhmm(from), Math.min(to - from, 90)); };
  g.appendChild(b);
  return g;
}

function renderTodayHw() {
  const list = $('hwList');
  if (!list) return;
  const open = app.state.homework.filter(h => !h.done).length;
  $('hwCount').textContent = open ? `Открыто: ${open}` : 'всё сделано';
  list.innerHTML = '';

  if (!app.state.homework.length) {
    list.innerHTML = `<div class="empty" style="border-top:0"><b>Проверять нечего.</b>Заданные на дом работы появятся здесь.</div>`;
    return;
  }

  [...app.state.homework]
    .sort((a, b) => a.done - b.done || a.due.localeCompare(b.due))
    .forEach(h => {
      const row = document.createElement('div');
      row.className = 'hw-item' + (h.done ? ' is-done' : '');
      const cb = document.createElement('input');
      cb.type = 'checkbox'; cb.className = 'box'; cb.checked = h.done;
      cb.id = 'hw-' + h.id;
      cb.onchange = () => { h.done = cb.checked; saveState(); renderTodayHw(); };

      const late = !h.done && h.due < schedKey(schedToday);
      const dueToday = !h.done && h.due === schedKey(schedToday);
      const body = document.createElement('div');
      body.className = 'hw-body';
      body.innerHTML = `
        <label class="hw-task" for="hw-${h.id}">${escapeHtml(h.task)}${
          late ? '<span class="tag">просрочено</span>' : dueToday ? '<span class="tag">сегодня</span>' : ''
        }</label>
        <div class="hw-who">${escapeHtml(h.student)}</div>`;

      row.appendChild(cb); row.appendChild(body); list.appendChild(row);
    });
}

function schedBuildDayPicker() {
  const box = $('fDays');
  if (!box) return;
  box.innerHTML = '';
  SCHED_DOW_ORDER.forEach(i => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = SCHED_DOW[i];
    b.setAttribute('aria-label', RU_WEEKDAYS[i]);
    b.setAttribute('aria-pressed', schedDays.includes(i));
    b.onclick = () => {
      schedDays = schedDays.includes(i) ? schedDays.filter(x => x !== i) : [...schedDays, i];
      b.setAttribute('aria-pressed', schedDays.includes(i));
      $('fErr').hidden = true;
    };
    box.appendChild(b);
  });
}

function schedPaintSubject() {
  document.querySelectorAll('#fSubject button')
    .forEach(b => b.setAttribute('aria-pressed', b.dataset.v === schedSubject));
}

function openScheduleSheet(lesson = null, presetStart = null, presetLen = null) {
  schedEditing = lesson;
  $('sheetTitle').textContent = lesson ? 'Изменить урок' : 'Новый урок';
  $('saveBtn').textContent = lesson ? 'Сохранить изменения' : 'Сохранить';
  $('fStudent').value = lesson ? lesson.student : '';
  $('fLevel').value = lesson ? lesson.level : '';
  $('fStart').value = lesson ? lesson.start : (presetStart || '16:00');
  $('fLen').value = lesson ? lesson.len : (presetLen || 60);
  if (![...$('fLen').options].some(o => o.value === $('fLen').value)) {
    const opt = new Option(`${$('fLen').value || 60} минут`, $('fLen').value || 60);
    $('fLen').add(opt); $('fLen').value = opt.value;
  }
  schedSubject = lesson ? lesson.subject : 'English';
  schedDays = lesson ? [...lesson.days] : [schedSelected.getDay()];
  const dl = $('studentList');
  if (dl) dl.innerHTML = app.state.students.map(s => `<option value="${escapeHtml(s.name)}"></option>`).join('');
  schedPaintSubject(); schedBuildDayPicker();
  $('fErr').hidden = true;
  $('overlay').hidden = false;
  $('fStudent').focus();
}
const closeScheduleSheet = () => { $('overlay').hidden = true; schedEditing = null; };

function setScheduleVisible(visible) {
  const panel = $('schedulePanel'), btn = $('btnToggleSchedule');
  if (!panel || !btn) return;
  panel.hidden = !visible;
  btn.setAttribute('aria-expanded', visible);
  btn.textContent = visible ? 'Скрыть расписание' : 'Расписание';
  if (visible) panel.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function renderToday() {
  renderHome();
  renderTodayCal();
  renderTodayRail();
  renderTodayHw();
}

// ── Focus session ───────────────────────────────────────────────────────────
const FOCUS_WORK = 25 * 60;
const FOCUS_BREAK = 5 * 60;
const FOCUS_ROUNDS = 3;
const FOCUS_UNLOCK_AT = 5;
const FOCUS_TASKS = [
  ['warm', 'Warm-up', '5 вопросов про выходные'],
  ['read', 'Текст для чтения', 'B1, 280 слов, источник указан'],
  ['listen', 'Аудирование', 'Озвучить диалог на два голоса'],
  ['key', 'Ключ ответов', 'Отдельно от листа ученика'],
  ['module', 'Модуль после урока', 'Эссе и запись голоса, по желанию']
];
const FOCUS_TRACKS = { night: 'Дождь над городом', dusk: 'Тёплый вечер' };

const focus = { open: false, phase: 'work', round: 1, done: 0, running: false, remaining: FOCUS_WORK, endTs: 0, timer: null, opener: null };
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function focusPrefs() {
  const f = app.state.focus;
  if (f.day !== schedKey(schedToday)) { f.day = schedKey(schedToday); f.checked = {}; }
  return f;
}

const fmtClock = sec => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const focusTotal = () => focus.phase === 'work' ? FOCUS_WORK : FOCUS_BREAK;

function renderFocusMeta() {
  const f = focusPrefs();
  const next = nextLessonToday();
  $('fTitle').textContent = next
    ? `Подготовка урока · ${next.student}, ${next.level}, ${next.start}`
    : 'Подготовка урока';

  $('fCounter').textContent = f.sessions >= FOCUS_UNLOCK_AT
    ? `Пять сессий пройдено — сцена «Домик у озера» скоро откроется`
    : `Сессия ${f.sessions + 1} из ${FOCUS_UNLOCK_AT} до сцены «Домик у озера»`;

  const tasks = $('fTasks');
  tasks.innerHTML = '';
  FOCUS_TASKS.forEach(([id, title, sub]) => {
    const label = document.createElement('label');
    label.className = 'task' + (f.checked[id] ? ' done' : '');
    label.innerHTML = `<input type="checkbox" ${f.checked[id] ? 'checked' : ''}><span><b>${title}</b><em>${sub}</em></span>`;
    label.querySelector('input').onchange = e => {
      f.checked[id] = e.target.checked;
      saveState();
      renderFocusMeta();
    };
    tasks.appendChild(label);
  });
  const left = FOCUS_TASKS.filter(([id]) => !f.checked[id]).length;
  $('fLeft').textContent = `${left}/${FOCUS_TASKS.length}`;
}

function renderFocusTimer() {
  $('fTime').textContent = fmtClock(focus.remaining);
  const total = focusTotal();
  const on = Math.round((total - focus.remaining) / total * 25);
  const segs = $('fSegs');
  if (!segs.children.length) segs.innerHTML = '<i></i>'.repeat(25);
  [...segs.children].forEach((el, i) => el.classList.toggle('on', i < on));
  $('fPhase').textContent = focus.phase === 'work'
    ? `Помидор ${focus.round} из ${FOCUS_ROUNDS} · потом перерыв ${FOCUS_BREAK / 60} минут`
    : `Перерыв · потом помидор ${Math.min(focus.round + 1, FOCUS_ROUNDS)} из ${FOCUS_ROUNDS}`;
  $('fToggle').textContent = focus.running ? 'Пауза' : (focus.remaining === total ? 'Начать' : 'Продолжить');
  document.title = focus.open && focus.running ? `${fmtClock(focus.remaining)} · Фокус` : 'TeacherSupport';
}

function focusTick() {
  focus.remaining = Math.max(0, Math.ceil((focus.endTs - Date.now()) / 1000));
  if (focus.remaining > 0) { renderFocusTimer(); return; }
  if (focus.phase === 'work') {
    const f = focusPrefs();
    f.sessions += 1;
    focus.done += 1;
    saveState();
    renderFocusMeta();
    if (focus.round >= FOCUS_ROUNDS) {
      stopFocusTimer();
      focus.remaining = 0;
      renderFocusTimer();
      $('fPhase').textContent = 'Все помидоры пройдены — отличная подготовка!';
      $('fToggle').textContent = 'Заново';
      return;
    }
    focus.phase = 'break';
    focus.remaining = FOCUS_BREAK;
  } else {
    focus.phase = 'work';
    focus.round += 1;
    focus.remaining = FOCUS_WORK;
  }
  focus.endTs = Date.now() + focus.remaining * 1000;
  renderFocusTimer();
}

function startFocusTimer() {
  if (focus.remaining <= 0) { focus.phase = 'work'; focus.round = 1; focus.remaining = FOCUS_WORK; }
  focus.endTs = Date.now() + focus.remaining * 1000;
  focus.running = true;
  clearInterval(focus.timer);
  focus.timer = setInterval(focusTick, 250);
  renderFocusTimer();
}

function stopFocusTimer() {
  focus.running = false;
  clearInterval(focus.timer);
  focus.timer = null;
}

function resetFocusState() {
  stopFocusTimer();
  focus.phase = 'work'; focus.round = 1; focus.done = 0; focus.remaining = FOCUS_WORK;
}

// Ambience is generated with WebAudio (no third-party audio, no licensing).
const ambience = { ctx: null, master: null, nodes: [], on: false };

function ambienceBuild(scene) {
  const ctx = ambience.ctx;
  ambience.nodes.forEach(n => { try { n.stop ? n.stop() : n.disconnect(); } catch (e) { /* already stopped */ } });
  ambience.nodes = [];

  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; data[i] = last * 3.5; }
  const noise = ctx.createBufferSource();
  noise.buffer = buf; noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = scene === 'night' ? 'bandpass' : 'lowpass';
  filter.frequency.value = scene === 'night' ? 1800 : 700;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = scene === 'night' ? 0.55 : 0.22;
  noise.connect(filter); filter.connect(noiseGain); noiseGain.connect(ambience.master);
  noise.start();
  ambience.nodes.push(noise);

  const chord = scene === 'night' ? [110, 164.81, 207.65, 246.94] : [130.81, 196, 246.94, 329.63];
  chord.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine'; osc.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0.045;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07 + i * 0.03;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.025;
    lfo.connect(lfoGain); lfoGain.connect(g.gain);
    osc.connect(g); g.connect(ambience.master);
    osc.start(); lfo.start();
    ambience.nodes.push(osc, lfo);
  });
}

function ambienceSetVolume() {
  if (!ambience.master) return;
  ambience.master.gain.value = (app.state.focus.volume / 100) * 0.6;
}

async function ambienceStart() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return;
  if (!ambience.ctx) {
    ambience.ctx = new AudioCtx();
    ambience.master = ambience.ctx.createGain();
    ambience.master.connect(ambience.ctx.destination);
  }
  if (ambience.ctx.state === 'suspended') await ambience.ctx.resume();
  ambienceSetVolume();
  ambienceBuild(app.state.focus.scene);
  ambience.on = true;
  renderAmbienceUi();
}

function ambienceStop() {
  ambience.on = false;
  if (ambience.ctx && ambience.ctx.state === 'running') ambience.ctx.suspend();
  renderAmbienceUi();
}

function renderAmbienceUi() {
  const f = app.state.focus;
  $('fTrack').textContent = FOCUS_TRACKS[f.scene];
  $('fTrackSub').textContent = ambience.on ? 'lo-fi · звуки сцены включены' : 'звук выключен';
  const play = $('fPlay');
  play.setAttribute('aria-label', ambience.on ? 'Выключить звук' : 'Включить звук');
  play.innerHTML = ambience.on
    ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5l12 7-12 7z"/></svg>';
}

function setFocusScene(scene) {
  const f = app.state.focus;
  f.scene = scene;
  saveState();
  $('focus').classList.toggle('scene-dusk', scene === 'dusk');
  document.querySelectorAll('#fScenes [data-scene]').forEach(b => b.setAttribute('aria-pressed', b.dataset.scene === scene));
  if (ambience.on) ambienceBuild(scene);
  renderAmbienceUi();
}

function openFocus() {
  const f = focusPrefs();
  focus.opener = document.activeElement;
  resetFocusState();
  $('focus').hidden = false;
  document.body.classList.add('no-scroll');
  const shell = document.querySelector('.shell');
  if (shell) shell.inert = true;
  $('fVol').value = f.volume;
  setFocusScene(f.scene);
  renderFocusMeta();
  renderFocusTimer();
  if (!reducedMotion()) ambienceStart().catch(() => renderAmbienceUi());
  else renderAmbienceUi();
  focus.open = true;
  $('fToggle').focus();
}

function closeFocus(summary) {
  const rounds = focus.done;
  stopFocusTimer();
  ambienceStop();
  focus.open = false;
  $('focus').hidden = true;
  document.body.classList.remove('no-scroll');
  const shell = document.querySelector('.shell');
  if (shell) shell.inert = false;
  document.title = 'TeacherSupport';
  if (summary) {
    showToast(rounds > 0
      ? `Сессия завершена: ${rounds} ${ruPlural(rounds, 'помидор', 'помидора', 'помидоров')}. Всего сессий: ${app.state.focus.sessions}.`
      : 'Сессия завершена.');
  }
  if (focus.opener && focus.opener.focus) focus.opener.focus();
}

function bindFocusEvents() {
  const open = $('btnFocus');
  if (open) open.onclick = openFocus;
  $('fExit').onclick = () => closeFocus(false);
  $('fFinish').onclick = () => closeFocus(true);
  $('fToggle').onclick = () => {
    if (focus.running) { stopFocusTimer(); renderFocusTimer(); }
    else startFocusTimer();
  };
  $('fPlay').onclick = () => { if (ambience.on) ambienceStop(); else ambienceStart().catch(() => {}); };
  $('fVol').oninput = e => {
    app.state.focus.volume = +e.target.value;
    ambienceSetVolume();
  };
  $('fVol').onchange = saveState;
  document.querySelectorAll('#fScenes [data-scene]').forEach(b => { b.onclick = () => setFocusScene(b.dataset.scene); });
}

function bindTodayEvents() {
  const todayBtn = $('todayBtn');
  if (todayBtn) todayBtn.onclick = () => {
    schedSelected = new Date(schedToday);
    schedViewMonth = new Date(schedToday.getFullYear(), schedToday.getMonth(), 1);
    renderToday();
  };
  const addBtn = $('addBtn');
  if (addBtn) addBtn.onclick = () => openScheduleSheet();
  const toggle = $('btnToggleSchedule');
  if (toggle) toggle.onclick = () => setScheduleVisible($('schedulePanel').hidden);
  const prevM = $('prevM');
  if (prevM) prevM.onclick = () => { schedViewMonth.setMonth(schedViewMonth.getMonth() - 1); renderTodayCal(); };
  const nextM = $('nextM');
  if (nextM) nextM.onclick = () => { schedViewMonth.setMonth(schedViewMonth.getMonth() + 1); renderTodayCal(); };
  document.querySelectorAll('#fSubject button').forEach(b => {
    b.onclick = () => { schedSubject = b.dataset.v; schedPaintSubject(); };
  });
  const cancelBtn = $('cancelBtn');
  if (cancelBtn) cancelBtn.onclick = closeScheduleSheet;
  const overlay = $('overlay');
  if (overlay) overlay.onclick = e => { if (e.target === overlay) closeScheduleSheet(); };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (focus.open) closeFocus(false);
    else if (overlay && !overlay.hidden) closeScheduleSheet();
  });

  const startBtn = $('btnStartLesson');
  if (startBtn) startBtn.onclick = () => {
    const next = nextLessonToday();
    if (next) startLessonFor(next);
    else showToast('На сегодня уроков больше нет. Добавьте урок кнопкой «+ Урок».');
  };
  const sendBtn = $('btnSendModule');
  if (sendBtn) sendBtn.onclick = () => showToast('Отправка модулей ссылкой появится вместе с серверной частью.');

  const rename = $('btnRename');
  if (rename) rename.onclick = () => {
    const next = prompt('Как вас зовут?', teacherName());
    if (next === null) return;
    app.state.teacher.name = next.trim() || 'Teacher';
    saveState();
    renderHome();
  };

  // Close the "Ещё" and profile menus after a choice; keep the profile menu
  // open while a destructive button waits for its confirming second click.
  document.addEventListener('click', e => {
    const more = document.querySelector('details.more');
    const profile = document.querySelector('details.profile');
    if (more && more.open && (e.target.closest('.menu .tab') || !more.contains(e.target))) more.open = false;
    if (profile && profile.open) {
      const item = e.target.closest('.menu button');
      if (item) setTimeout(() => { if (item.dataset.confirming !== '1') profile.open = false; }, 0);
      else if (!profile.contains(e.target)) profile.open = false;
    }
  });

  const saveBtn = $('saveBtn');
  if (saveBtn) saveBtn.onclick = () => {
    const studentName = $('fStudent').value.trim();
    if (!studentName) { $('fStudent').focus(); return; }
    if (!schedDays.length) { $('fErr').textContent = 'Выберите хотя бы один день недели.'; $('fErr').hidden = false; return; }
    if (!$('fStart').value) { $('fErr').textContent = 'Укажите время начала.'; $('fErr').hidden = false; return; }

    let student = app.state.students.find(s => s.name.trim().toLowerCase() === studentName.toLowerCase());
    if (!student) {
      student = {
        id: uid('stu'),
        name: studentName,
        subject: schedSubject,
        notes: '',
        checklistTemplate: defaultChecklist,
        createdAt: new Date().toISOString()
      };
      app.state.students.push(student);
    }

    const payload = {
      studentId: student.id,
      student: studentName,
      subject: schedSubject,
      level: $('fLevel').value.trim() || '—',
      start: $('fStart').value,
      len: +$('fLen').value,
      days: [...schedDays].sort()
    };

    if (schedEditing) {
      Object.assign(app.state.schedule.find(l => l.id === schedEditing.id), payload);
    } else {
      app.state.schedule.push({ id: uid('sched'), ...payload, from: schedKey(schedSelected), status: {} });
    }
    saveState(); closeScheduleSheet(); renderToday(); renderStudentList(); updateMetrics();
  };

  bindFocusEvents();
}

window.addEventListener('DOMContentLoaded', init);
