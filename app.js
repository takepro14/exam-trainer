import { questions } from './questions.js';

const progressEl = document.getElementById('progress');
const scoreEl = document.getElementById('score');
const quizCard = document.getElementById('quiz-card');
const questionIdEl = document.getElementById('question-id');
const topicTagsEl = document.getElementById('topic-tags');
const questionTitleEl = document.getElementById('question-title');
const historyFlagEl = document.getElementById('history-flag');
const masteryValueEl = document.getElementById('mastery-value');
const mediaEl = document.getElementById('media');
const optionsEl = document.getElementById('options');
const answerStatusEl = document.getElementById('answer-status');
const explanationEl = document.getElementById('explanation');
const resultPanel = document.getElementById('result-panel');
const nextBtn = document.getElementById('next-btn');
const restartBtn = document.getElementById('restart-btn');

const exitBtn = document.getElementById('exit-btn');
const modePanel = document.getElementById('mode-panel');
const manualPanel = document.getElementById('manual-panel');
const manualListEl = document.getElementById('manual-list');
const manualBackBtn = document.getElementById('manual-back-btn');
const modeSequentialBtn = document.getElementById('mode-sequential');
const modeRandomBtn = document.getElementById('mode-random');
const modeManualBtn = document.getElementById('mode-manual');

const fullWidthBullets = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
const breakPreceders = new Set([
  '',
  '\n',
  '。',
  '．',
  '.',
  '！',
  '!',
  '？',
  '?',
  '：',
  ':',
  '；',
  ';',
  '、',
  '，',
  ',',
  '）',
  ')',
  '】',
  '］',
  ']',
  '〉',
  '》'
]);

const WRONG_HISTORY_KEY = 'examTrainerWrongHistory_2024';
const CORRECT_HISTORY_KEY = 'examTrainerCorrectHistory_2024';
const storage = typeof window !== 'undefined' ? window.localStorage : null;
function loadHistory(key) {
  if (!storage) {
    return new Set();
  }
  try {
    const raw = storage.getItem(key);
    if (!raw) {
      return new Set();
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed);
    }
  } catch (error) {
    console.warn(`Failed to load history for ${key}`, error);
  }
  return new Set();
}

function saveHistory(key, set) {
  if (!storage) {
    return;
  }
  try {
    const payload = JSON.stringify(Array.from(set));
    storage.setItem(key, payload);
  } catch (error) {
    console.warn(`Failed to save history for ${key}`, error);
  }
}

function loadWrongHistory() {
  return loadHistory(WRONG_HISTORY_KEY);
}

function saveWrongHistory(set) {
  saveHistory(WRONG_HISTORY_KEY, set);
}

function loadCorrectHistory() {
  return loadHistory(CORRECT_HISTORY_KEY);
}

function saveCorrectHistory(set) {
  saveHistory(CORRECT_HISTORY_KEY, set);
}

function calculateMasteryPercentage() {
  const total = questions.length;
  if (total === 0) {
    return 0;
  }
  const mastered = state.correctHistory.size;
  return Math.round((mastered / total) * 100);
}

function updateMasteryIndicator() {
  if (!masteryValueEl) {
    return;
  }
  const percent = calculateMasteryPercentage();
  masteryValueEl.textContent = `${percent}%`;
}

function previousChar(str, index) {
  for (let j = index - 1; j >= 0; j -= 1) {
    const c = str[j];
    if (c !== '\n') {
      return c;
    }
  }
  return '';
}

function isParenNumber(str, index) {
  const char = str[index];
  if (char !== '(' && char !== '（') {
    return false;
  }
  const close = char === '(' ? ')' : '）';
  let j = index + 1;
  let digits = '';
  while (j < str.length && /[0-9０-９]/u.test(str[j])) {
    digits += str[j];
    j += 1;
  }
  if (!digits || str[j] !== close) {
    return false;
  }
  const prev = previousChar(str, index);
  if (prev === '(' || prev === '（') {
    return false;
  }
  return breakPreceders.has(prev);
}

function isFullWidthBullet(str, index) {
  const char = str[index];
  if (!fullWidthBullets.includes(char)) {
    return false;
  }
  const prev = previousChar(str, index);
  if (prev === '(' || prev === '（') {
    return false;
  }
  return breakPreceders.has(prev);
}

function formatPrompt(raw) {
  let result = '';
  for (let i = 0; i < raw.length; i += 1) {
    if (
      (isFullWidthBullet(raw, i) || isParenNumber(raw, i)) &&
      result.length > 0 &&
      !result.endsWith('\n')
    ) {
      result += '\n';
    }
    result += raw[i];
  }
  return result;
}

function renderMultilineText(element, text) {
  element.innerHTML = '';
  const segments = text.split('\n');
  segments.forEach((segment, index) => {
    if (index > 0) {
      element.appendChild(document.createElement('br'));
    }
    const span = document.createElement('span');
    span.textContent = segment;
    const trimmed = segment.trimStart();
    if (trimmed) {
      if (fullWidthBullets.includes(trimmed[0])) {
        span.style.fontWeight = '400';
      } else if (
        (trimmed.startsWith('(') && /^\((\d{1,2})\)/.test(trimmed)) ||
        (trimmed.startsWith('（') && /^（(\d{1,2})）/.test(trimmed))
      ) {
        span.style.fontWeight = '400';
      }
    }
    element.appendChild(span);
  });
}

function createImageFigure(item) {
  const figure = document.createElement('figure');
  const img = document.createElement('img');
  img.src = item.src;
  img.alt = item.alt || '';
  figure.appendChild(img);
  if (item.caption) {
    const caption = document.createElement('figcaption');
    caption.textContent = item.caption;
    figure.appendChild(caption);
  }
  return figure;
}

function renderMedia(items = []) {
  mediaEl.innerHTML = '';
  if (!items || items.length === 0) {
    mediaEl.classList.add('hidden');
    return;
  }
  mediaEl.classList.remove('hidden');
  items.forEach((item) => {
    if (item.type === 'image') {
      mediaEl.appendChild(createImageFigure(item));
    }
  });
}

function updateHistoryFlag(questionId) {
  if (!historyFlagEl) {
    return;
  }
  if (state.wrongHistory.has(questionId)) {
    historyFlagEl.classList.remove('hidden');
  } else {
    historyFlagEl.classList.add('hidden');
  }
}

function applyHistoryUpdate(questionId, isCorrect) {
  if (!questionId) {
    return;
  }
  if (isCorrect) {
    state.wrongHistory.delete(questionId);
    state.correctHistory.add(questionId);
  } else {
    state.wrongHistory.add(questionId);
    state.correctHistory.delete(questionId);
  }
  saveWrongHistory(state.wrongHistory);
  saveCorrectHistory(state.correctHistory);
  updateMasteryIndicator();
  renderManualList();
}

function renderManualList() {
  if (!manualListEl) {
    return;
  }
  manualListEl.innerHTML = '';
  questions.forEach((question, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'question-pick';
    button.dataset.questionId = question.id;
    const num = document.createElement('span');
    num.className = 'question-pick__num';
    num.textContent = String(index + 1);
    button.appendChild(num);
    if (state.wrongHistory.has(question.id)) {
      button.classList.add('question-pick--wrong');
      const badge = document.createElement('span');
      badge.className = 'question-pick__badge';
      badge.textContent = '前回×';
      button.appendChild(badge);
      button.setAttribute('aria-label', `問${index + 1}（前回×）`);
    } else if (state.correctHistory.has(question.id)) {
      button.classList.add('question-pick--correct');
      const badge = document.createElement('span');
      badge.className = 'question-pick__badge';
      badge.textContent = '正解済';
      button.appendChild(badge);
      button.setAttribute('aria-label', `問${index + 1}（正解済）`);
    } else {
      button.setAttribute('aria-label', `問${index + 1}`);
    }
    manualListEl.appendChild(button);
  });
}

function showModePanel() {
  state.mode = null;
  quizCard.classList.add('hidden');
  resultPanel.classList.add('hidden');
  manualPanel.classList.add('hidden');
  modePanel.classList.remove('hidden');
  exitBtn.classList.add('hidden');
  restartBtn.classList.add('hidden');
  nextBtn.classList.add('hidden');
  answerStatusEl.classList.add('hidden');
  answerStatusEl.textContent = '';
  historyFlagEl.classList.add('hidden');
  progressEl.textContent = '';
  scoreEl.textContent = '';
  quizCard.dataset.locked = 'false';
  state.wrongHistory = loadWrongHistory();
  state.correctHistory = loadCorrectHistory();
  updateMasteryIndicator();
  renderManualList();
}

function showManualPanel() {
  state.mode = 'manual';
  quizCard.classList.add('hidden');
  resultPanel.classList.add('hidden');
  modePanel.classList.add('hidden');
  manualPanel.classList.remove('hidden');
  exitBtn.classList.add('hidden');
  restartBtn.classList.add('hidden');
  nextBtn.classList.add('hidden');
  answerStatusEl.classList.add('hidden');
  answerStatusEl.textContent = '';
  historyFlagEl.classList.add('hidden');
  progressEl.textContent = '';
  scoreEl.textContent = '';
  quizCard.dataset.locked = 'false';
  state.wrongHistory = loadWrongHistory();
  state.correctHistory = loadCorrectHistory();
  updateMasteryIndicator();
  renderManualList();
}

function startSequentialMode() {
  const order = [...questions];
  startQuiz(order, 'sequential');
}

function startRandomMode() {
  const order = shuffle([...questions]);
  startQuiz(order, 'random');
}

function startManualQuestion(questionId) {
  const question = questions.find((item) => item.id === questionId);
  if (!question) {
    return;
  }
  startQuiz([question], 'manual');
}

function handleRestart() {
  if (state.mode === 'manual') {
    showManualPanel();
  } else if (state.mode === 'sequential') {
    startSequentialMode();
  } else if (state.mode === 'random') {
    startRandomMode();
  } else {
    showModePanel();
  }
}

function handleExit() {
  if (state.mode === 'manual') {
    showManualPanel();
  } else {
    showModePanel();
  }
}

function handleManualListClick(event) {
  const target = event.target.closest('.question-pick');
  if (!target) {
    return;
  }
  const questionId = target.dataset.questionId;
  if (questionId) {
    startManualQuestion(questionId);
  }
}

const state = {
  questions: [],
  currentIndex: 0,
  correctCount: 0,
  answers: [],
  wrongHistory: loadWrongHistory(),
  correctHistory: loadCorrectHistory(),
  mode: null
};

function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function startQuiz(order, mode) {
  state.mode = mode;
  state.questions = order;
  state.currentIndex = 0;
  state.correctCount = 0;
  state.answers = new Array(state.questions.length);
  state.wrongHistory = loadWrongHistory();
  state.correctHistory = loadCorrectHistory();

  modePanel.classList.add('hidden');
  manualPanel.classList.add('hidden');
  resultPanel.classList.add('hidden');
  quizCard.classList.remove('hidden');
  restartBtn.classList.add('hidden');
  nextBtn.classList.remove('hidden');
  nextBtn.disabled = true;
  nextBtn.textContent = '次の問題へ';
  explanationEl.classList.add('hidden');
  explanationEl.textContent = '';
  answerStatusEl.classList.add('hidden');
  answerStatusEl.textContent = '';
  answerStatusEl.classList.remove('answer-status--correct', 'answer-status--wrong');
  exitBtn.classList.remove('hidden');
  quizCard.dataset.locked = 'false';
  updateMasteryIndicator();

  renderManualList();
  renderQuestion();
}

function updateStatus() {
  const total = state.questions.length;
  progressEl.textContent = `Q${state.currentIndex + 1} / ${total}`;
  scoreEl.textContent = `正解 ${state.correctCount} / ${total}`;
}

function renderQuestion() {
  const question = state.questions[state.currentIndex];
  updateStatus();

  questionIdEl.textContent = question.source;
  updateHistoryFlag(question.id);

  const formattedPrompt = formatPrompt(question.prompt);
  renderMultilineText(questionTitleEl, formattedPrompt);
  renderMedia(question.media || []);
  answerStatusEl.classList.add('hidden');
  answerStatusEl.textContent = '';
  answerStatusEl.classList.remove('answer-status--correct', 'answer-status--wrong');

  topicTagsEl.innerHTML = '';
  question.topic.forEach((tag) => {
    const span = document.createElement('span');
    span.className = 'chip chip--solid';
    span.textContent = tag;
    topicTagsEl.appendChild(span);
  });

  optionsEl.innerHTML = '';
  explanationEl.classList.add('hidden');
  explanationEl.textContent = '';
  quizCard.dataset.locked = 'false';
  nextBtn.disabled = true;
  nextBtn.textContent =
    state.currentIndex === state.questions.length - 1 ? '結果を見る' : '次の問題へ';

  question.options.forEach((option, index) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'option';
    button.dataset.optionIndex = String(index);
    button.innerHTML = `
      <span class="option__label">${String.fromCharCode(65 + index)}</span>
      <span class="option__text">${option.text}</span>
      <span class="option__feedback hidden"></span>
    `;
    button.addEventListener('click', handleOptionClick);
    li.appendChild(button);
    optionsEl.appendChild(li);
  });
}

function handleOptionClick(event) {
  const button = event.currentTarget;
  if (quizCard.dataset.locked === 'true' || button.disabled) {
    return;
  }

  const optionIndex = Number(button.dataset.optionIndex);
  const question = state.questions[state.currentIndex];
  const selectedOption = question.options[optionIndex];

  const correctOptionIndex = question.options.findIndex((opt) => opt.isCorrect);
  const correctOption = question.options[correctOptionIndex];

  const isCorrect = Boolean(selectedOption?.isCorrect);

  state.answers[state.currentIndex] = {
    questionId: question.id,
    selectedId: selectedOption?.id ?? null,
    correctId: correctOption.id,
    isCorrect
  };

  applyHistoryUpdate(question.id, isCorrect);
  updateHistoryFlag(question.id);

  answerStatusEl.textContent = isCorrect ? '正解！' : '残念！';
  answerStatusEl.classList.remove('hidden');
  answerStatusEl.classList.toggle('answer-status--correct', isCorrect);
  answerStatusEl.classList.toggle('answer-status--wrong', !isCorrect);

  if (isCorrect) {
    state.correctCount += 1;
    scoreEl.textContent = `正解 ${state.correctCount} / ${state.questions.length}`;
  }

  quizCard.dataset.locked = 'true';

  const optionButtons = optionsEl.querySelectorAll('.option');
  optionButtons.forEach((btn, idx) => {
    const optionData = question.options[idx];
    btn.classList.add('is-disabled');
    btn.disabled = true;

    if (optionData.isCorrect) {
      btn.classList.add('is-correct');
    }
    if (idx === optionIndex && !optionData.isCorrect) {
      btn.classList.add('is-wrong');
    }

    const feedbackEl = btn.querySelector('.option__feedback');
    if (feedbackEl) {
      feedbackEl.textContent = optionData.feedback;
      feedbackEl.classList.remove('hidden');
    }
  });

  explanationEl.textContent = question.explanation;
  explanationEl.classList.remove('hidden');

  nextBtn.disabled = false;
  nextBtn.focus();
}

function gotoNext() {
  if (quizCard.dataset.locked !== 'true') {
    return;
  }

  if (state.currentIndex < state.questions.length - 1) {
    state.currentIndex += 1;
    renderQuestion();
  } else {
    renderResult();
  }
}

function renderResult() {
  const total = state.questions.length;
  const score = state.correctCount;
  const accuracy = Math.round((score / total) * 100);

  quizCard.classList.add('hidden');
  resultPanel.classList.remove('hidden');
  nextBtn.classList.add('hidden');
  restartBtn.textContent = state.mode === 'manual' ? '別の問題を選ぶ' : 'もう一度挑戦';
  restartBtn.classList.remove('hidden');
  exitBtn.classList.remove('hidden');

  const summary = document.createElement('div');
  summary.className = 'result__summary';
  summary.innerHTML = `
    <span class="chip chip--solid">正解数 ${score} / ${total}</span>
    <span class="chip chip--outline">正答率 ${accuracy}%</span>
  `;

  const headline = document.createElement('h2');
  headline.className = 'result__headline';
  headline.textContent =
    accuracy === 100
      ? 'パーフェクト！'
      : accuracy >= 70
      ? 'よくできました！'
      : '復習を続けましょう';

  const detailList = document.createElement('div');
  detailList.className = 'result__details';
  state.questions.forEach((question, idx) => {
    const answer = state.answers[idx];
    const correctOption = question.options.find((opt) => opt.isCorrect);
    const selectedOption = question.options.find((opt) => opt.id === answer?.selectedId);

    const item = document.createElement('div');
    item.className = `result-item ${answer?.isCorrect ? 'correct' : 'wrong'}`;

    const title = document.createElement('h3');
    renderMultilineText(title, `${question.source} ${formatPrompt(question.prompt)}`);
    item.appendChild(title);

    if (question.media && question.media.length) {
      const mediaWrapper = document.createElement('div');
      mediaWrapper.className = 'result-media';
      question.media.forEach((mediaItem) => {
        if (mediaItem.type === 'image') {
          mediaWrapper.appendChild(createImageFigure(mediaItem));
        }
      });
      item.appendChild(mediaWrapper);
    }

    const selected = document.createElement('p');
    selected.innerHTML = `<strong>あなたの解答:</strong> ${
      selectedOption ? selectedOption.text : '未回答'
    }`;
    item.appendChild(selected);

    if (!answer?.isCorrect && correctOption) {
      const correct = document.createElement('p');
      correct.innerHTML = `<strong>正答:</strong> ${correctOption.text}`;
      item.appendChild(correct);
    }

    const expl = document.createElement('p');
    expl.textContent = question.explanation;
    item.appendChild(expl);

    detailList.appendChild(item);
  });

  resultPanel.innerHTML = '';
  resultPanel.appendChild(headline);
  resultPanel.appendChild(summary);
  resultPanel.appendChild(detailList);
}

nextBtn.addEventListener('click', gotoNext);
restartBtn.addEventListener('click', handleRestart);
exitBtn.addEventListener('click', handleExit);
modeSequentialBtn.addEventListener('click', startSequentialMode);
modeRandomBtn.addEventListener('click', startRandomMode);
modeManualBtn.addEventListener('click', showManualPanel);
manualBackBtn.addEventListener('click', showModePanel);
manualListEl.addEventListener('click', handleManualListClick);

document.addEventListener('keydown', (event) => {
  if (
    event.key === 'Enter' &&
    !quizCard.classList.contains('hidden') &&
    nextBtn &&
    !nextBtn.disabled &&
    quizCard.dataset.locked === 'true'
  ) {
    gotoNext();
  }
});

showModePanel();
