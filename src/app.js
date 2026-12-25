import {
  bagTotal,
  completeLevel,
  expandBag,
  formatFraction,
  formatPercent,
  probability,
  simulateDraws
} from './game.js';
import {
  COUNTER_TYPES,
  LAB_BAGS,
  LEVELS,
  describeBag,
  getNextLevelIndex,
  getQuestion
} from './levels.js';

const app = document.querySelector('#app');
const announcer = document.querySelector('#announcer');
const homeButton = document.querySelector('#home-button');
const readPageButton = document.querySelector('#read-page');
const resetProgressButton = document.querySelector('#reset-progress');
const storageKey = 'probability-quest-v1';
const supportInputs = {
  largeText: document.querySelector('#large-text'),
  highContrast: document.querySelector('#high-contrast'),
  reducedMotion: document.querySelector('#reduced-motion'),
  autoRead: document.querySelector('#auto-read'),
  support: document.querySelector('#support-level')
};

function defaultSettings() {
  return {
    largeText: false,
    highContrast: false,
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false,
    autoRead: false,
    support: 'guided'
  };
}

function loadStored() {
  const fallback = { settings: defaultSettings(), progress: { completedLevels: [] } };
  try {
    const parsed = JSON.parse(window.localStorage.getItem(storageKey) || 'null');
    if (!parsed || typeof parsed !== 'object') return fallback;

    const savedSettings = parsed.settings && typeof parsed.settings === 'object' ? parsed.settings : {};
    const settings = { ...fallback.settings };
    for (const key of ['largeText', 'highContrast', 'reducedMotion', 'autoRead']) {
      if (typeof savedSettings[key] === 'boolean') settings[key] = savedSettings[key];
    }
    if (['guided', 'core', 'stretch'].includes(savedSettings.support)) {
      settings.support = savedSettings.support;
    }

    const savedCompleted = Array.isArray(parsed.progress?.completedLevels)
      ? parsed.progress.completedLevels
      : [];
    const completedLevels = [...new Set(savedCompleted.filter((id) => LEVELS.some((level) => level.id === id)))];
    return { settings, progress: { completedLevels } };
  } catch {
    return fallback;
  }
}

const stored = loadStored();
const state = {
  settings: stored.settings,
  progress: stored.progress,
  view: 'home',
  levelIndex: 0,
  questionIndex: 0,
  attempts: 0,
  wrongChoices: [],
  resolved: false,
  lastResult: null,
  hintVisible: false,
  experiment: null,
  completionLevelIndex: null
};

function saveStored() {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({
      settings: state.settings,
      progress: state.progress
    }));
  } catch {
    return;
  }
}

function applySettings() {
  document.documentElement.classList.toggle('large-text', state.settings.largeText);
  document.documentElement.classList.toggle('high-contrast', state.settings.highContrast);
  document.documentElement.classList.toggle('reduce-motion', state.settings.reducedMotion);
  supportInputs.largeText.checked = state.settings.largeText;
  supportInputs.highContrast.checked = state.settings.highContrast;
  supportInputs.reducedMotion.checked = state.settings.reducedMotion;
  supportInputs.autoRead.checked = state.settings.autoRead;
  supportInputs.support.value = state.settings.support;
}

function announce(message) {
  announcer.textContent = message;
}

function stopSpeaking() {
  if (typeof window.speechSynthesis?.cancel === 'function') window.speechSynthesis.cancel();
}

function speak(text) {
  if (typeof window.speechSynthesis?.speak !== 'function' || typeof window.SpeechSynthesisUtterance !== 'function') {
    announce('Read aloud is not available in this browser. You can use your device’s reader instead.');
    return;
  }
  stopSpeaking();
  const utterance = new window.SpeechSynthesisUtterance(text);
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
}

function currentQuestion() {
  return getQuestion(state.levelIndex, state.questionIndex, state.settings.support);
}

function currentLab() {
  return LAB_BAGS.find((lab) => lab.id === state.experiment?.bagId) || LAB_BAGS[0];
}

function defaultLabId() {
  if (state.settings.support === 'guided') return 'equal';
  if (state.settings.support === 'stretch') return 'sevenths';
  return 'quarter';
}

function createExperiment(bagId) {
  const lab = LAB_BAGS.find((item) => item.id === bagId) || LAB_BAGS[0];
  return {
    bagId: lab.id,
    counts: Object.fromEntries(Object.keys(lab.bag).map((id) => [id, 0])),
    total: 0,
    predictionAttempts: 0,
    predictionWrong: [],
    predictionResolved: false,
    predictionResult: null
  };
}

function resetQuestionState() {
  state.questionIndex = 0;
  state.attempts = 0;
  state.wrongChoices = [];
  state.resolved = false;
  state.lastResult = null;
  state.hintVisible = state.settings.support === 'guided';
}

function currentSpeechText() {
  if (state.view === 'home') {
    return 'Probability Quest. Probability tells us how likely something is. Choose an activity. There is no timer, and hints are always okay.';
  }
  if (state.view === 'complete') {
    const level = LEVELS[state.completionLevelIndex] || LEVELS[state.levelIndex];
    return `Activity complete. You finished ${level.title}. You can take a break or choose what to do next.`;
  }
  if (state.view === 'level' && LEVELS[state.levelIndex].type === 'lab') {
    const lab = currentLab();
    return `Experiment lab. ${lab.name}. ${describeBag(lab.bag)}. Predict the probability of ${lab.target}, then draw counters and compare the results.`;
  }
  const question = currentQuestion();
  if (!question) return '';
  const answers = question.choices.map((choice) => choice.label).join(', ');
  return `${question.prompt} Choose one answer: ${answers}.${state.hintVisible ? ` Hint: ${question.hint}` : ''}`;
}

function renderScale() {
  return `
    <ol class="probability-scale" aria-label="Probability scale from 0 to 1">
      <li><strong>0</strong><span>Impossible</span></li>
      <li><strong>1/2</strong><span>Even chance</span></li>
      <li><strong>1</strong><span>Certain</span></li>
    </ol>`;
}

function renderHome() {
  const completed = state.progress.completedLevels.length;
  const next = getNextLevelIndex(state.progress);
  return `
    <section class="card welcome-card" aria-labelledby="page-title">
      <p class="step-chip">Welcome</p>
      <h2 id="page-title" tabindex="-1">Learn chance, one small step at a time.</h2>
      <p class="lead">Probability tells us how likely something is.</p>
      ${renderScale()}
      <div class="button-row">
        <button type="button" data-action="start-next">${next === -1 ? 'Review an activity' : 'Start next activity'}</button>
        <button type="button" class="button-secondary" data-action="read-question">Read aloud</button>
      </div>
      <p class="gentle-note">No timer. No points to lose. Hints are always okay.</p>
    </section>
    <section class="activities-section" aria-labelledby="activities-title">
      <div class="section-heading">
        <h2 id="activities-title">Choose an activity</h2>
        <p>${completed} of ${LEVELS.length} complete</p>
      </div>
      <progress value="${completed}" max="${LEVELS.length}" aria-label="${completed} of ${LEVELS.length} activities complete">${completed} of ${LEVELS.length}</progress>
      <div class="level-grid">
        ${LEVELS.map((level, index) => renderLevelCard(level, index, next)).join('')}
      </div>
    </section>`;
}

function renderLevelCard(level, index, next) {
  const completed = state.progress.completedLevels.includes(level.id);
  const status = completed ? 'Completed' : index === next ? 'Up next' : 'Ready to try';
  return `
    <article class="level-card">
      <div class="level-card-top"><span class="level-number">${index + 1}</span><span class="status-label">${status}</span></div>
      <h3>${level.title}</h3>
      <p>${level.description}</p>
      <button type="button" class="button-secondary" data-action="start-level" data-level="${index}" aria-label="${completed ? 'Practice again' : 'Open'}: ${level.title}">${completed ? 'Practice again' : 'Open activity'}</button>
    </article>`;
}

function renderBagVisual(bag, target, label) {
  const description = describeBag(bag);
  const targetType = COUNTER_TYPES[target];
  const counters = expandBag(bag).map((id) => {
    const type = COUNTER_TYPES[id] || { symbol: id };
    return `<span class="counter counter-${id}" aria-hidden="true">${type.symbol}</span>`;
  }).join('');
  return `
    <div class="visual-card">
      <p class="visual-title">${label}</p>
      <div class="bag" role="img" aria-label="${label}: ${description}">${counters}</div>
      <p class="visual-caption">${description}.</p>
      ${targetType ? `<p class="target-label">Looking for <strong>${targetType.symbol} = ${targetType.label}</strong></p>` : ''}
    </div>`;
}

function renderVisual(visual) {
  if (!visual) return '';
  if (visual.type === 'bag') {
    return renderBagVisual(visual.bag, visual.target, visual.label || 'The bag');
  }
  if (visual.type === 'compare') {
    return `<div class="comparison-grid">${visual.bags.map((item) => renderBagVisual(item.bag, item.target, item.label)).join('')}</div>`;
  }
  if (visual.type === 'coin') {
    return `
      <div class="visual-card">
        <p class="visual-title">A fair coin</p>
        <div class="coin-row" role="img" aria-label="One heads side and one tails side">
          <span class="coin" aria-hidden="true">Heads<br><small>1 side</small></span>
          <span class="coin" aria-hidden="true">Tails<br><small>1 side</small></span>
        </div>
        <p class="visual-caption">Two equally likely sides.</p>
      </div>`;
  }
  if (visual.type === 'expectation') {
    return `
      <div class="visual-card">
        <p class="visual-title">What we know</p>
        <div class="expectation" role="img" aria-label="${visual.left}; ${visual.right}">
          <span>${visual.left}</span><span aria-hidden="true">→</span><span>${visual.right}</span>
        </div>
      </div>`;
  }
  return renderScale();
}

function renderGuidedSupport(question) {
  if (state.settings.support !== 'guided' || !question.strategy) return '';
  return `
    <aside class="strategy-card" aria-labelledby="strategy-title">
      <h3 id="strategy-title">Small steps</h3>
      <ol>${question.strategy.map((step) => `<li>${step}</li>`).join('')}</ol>
    </aside>`;
}

function renderAnswers(question) {
  return question.choices.map((choice) => {
    const wrong = state.wrongChoices.includes(choice.id);
    const correct = state.resolved && choice.id === question.answer;
    const disabled = state.resolved || wrong;
    const marker = correct ? '✓' : wrong ? '×' : '';
    const classes = `answer-button${correct ? ' correct' : ''}${wrong ? ' incorrect' : ''}`;
    const label = `${choice.label}${correct ? ', correct answer' : wrong ? ', try another answer' : ''}`;
    return `
      <button type="button" class="${classes}" data-action="answer" data-choice="${choice.id}" aria-label="${label}" ${disabled ? 'disabled' : ''}>
        <span class="answer-marker" aria-hidden="true">${marker}</span><span>${choice.label}</span>
      </button>`;
  }).join('');
}

function renderFeedback(question) {
  if (!state.lastResult) return '';
  if (state.lastResult === 'retry') {
    return `
      <div id="feedback" class="feedback retry" tabindex="-1">
        <h3>Not yet. Try once more.</h3>
        <p>Use the hint and count carefully. You can also ask for the answer to be read aloud.</p>
      </div>`;
  }
  const correct = state.lastResult === 'correct';
  const answer = question.choices.find((choice) => choice.id === question.answer)?.label || '';
  const isLast = state.questionIndex === LEVELS[state.levelIndex].questions.length - 1;
  return `
    <div id="feedback" class="feedback ${correct ? 'success' : 'guided'}" tabindex="-1">
      <h3>${correct ? 'That’s right.' : 'Let’s work it out together.'}</h3>
      <p>${question.explanation}</p>
      ${correct ? '' : `<p>The answer is <strong>${answer}</strong>.</p>`}
      <button type="button" data-action="next-question">${isLast ? 'Finish activity' : 'Next question'}</button>
    </div>`;
}

function renderLevel() {
  const level = LEVELS[state.levelIndex];
  if (level.type === 'lab') return renderLab();
  const question = currentQuestion();
  const questionNumber = state.questionIndex + 1;
  return `
    <section class="card question-card" aria-labelledby="page-title">
      <div class="question-meta">
        <button type="button" class="text-button" data-action="home">← Activity menu</button>
        <p>Activity ${state.levelIndex + 1} of ${LEVELS.length} · Question ${questionNumber} of ${level.questions.length}</p>
      </div>
      <progress value="${questionNumber}" max="${level.questions.length}" aria-label="Question ${questionNumber} of ${level.questions.length}">${questionNumber} of ${level.questions.length}</progress>
      <p class="level-name">${level.title}</p>
      <h2 id="page-title" tabindex="-1">${question.prompt}</h2>
      ${renderGuidedSupport(question)}
      <div class="question-layout">
        ${renderVisual(question.visual)}
        <div class="answer-panel">
          <p id="answer-instruction" class="instruction">Choose one answer.</p>
          <div class="answer-grid" role="group" aria-labelledby="page-title answer-instruction">${renderAnswers(question)}</div>
        </div>
      </div>
      <div class="button-row help-actions">
        <button type="button" class="button-secondary" data-action="toggle-hint" aria-expanded="${state.hintVisible}" aria-controls="hint">Hint</button>
        <button type="button" class="button-secondary" data-action="read-question">Read question</button>
      </div>
      <div id="hint" class="hint" ${state.hintVisible ? '' : 'hidden'}><strong>Hint:</strong> ${question.hint}</div>
      ${renderFeedback(question)}
    </section>`;
}

function renderLabPredictions(lab) {
  const experiment = state.experiment;
  return lab.predictions.map((choice) => {
    const wrong = experiment.predictionWrong.includes(choice.id);
    const correct = experiment.predictionResolved && choice.id === lab.answer;
    const disabled = experiment.predictionResolved || wrong;
    const marker = correct ? '✓' : wrong ? '×' : '';
    const classes = `answer-button${correct ? ' correct' : ''}${wrong ? ' incorrect' : ''}`;
    const label = `${choice.label}${correct ? ', correct answer' : wrong ? ', try another answer' : ''}`;
    return `
      <button type="button" class="${classes}" data-action="lab-predict" data-choice="${choice.id}" aria-label="${label}" ${disabled ? 'disabled' : ''}>
        <span class="answer-marker" aria-hidden="true">${marker}</span><span>${choice.label}</span>
      </button>`;
  }).join('');
}

function renderLabFeedback(lab) {
  const experiment = state.experiment;
  if (!experiment.predictionResult) return '';
  if (experiment.predictionResult === 'retry') {
    return `<div id="lab-feedback" class="feedback retry" tabindex="-1"><h3>Not yet. Try again.</h3><p>Count the ${lab.target} counters, then count all the counters.</p></div>`;
  }
  const correct = experiment.predictionResult === 'correct';
  const matching = lab.bag[lab.target] || 0;
  const total = bagTotal(lab.bag);
  return `
    <div id="lab-feedback" class="feedback ${correct ? 'success' : 'guided'}" tabindex="-1">
      <h3>${correct ? 'Good prediction.' : 'Let’s work it out together.'}</h3>
      <p>${matching} matching out of ${total} total = <strong>${formatFraction(matching, total)}</strong>.</p>
    </div>`;
}

function renderBarChart(theoretical, experimental) {
  return `
    <div class="bar-chart" role="img" aria-label="Theoretical probability ${formatPercent(theoretical)}. Experimental probability ${formatPercent(experimental)}.">
      <div class="bar-row"><span>Theoretical</span><div class="bar-track" aria-hidden="true"><span class="bar-fill theoretical" style="width: ${theoretical * 100}%"></span></div><strong>${formatPercent(theoretical)}</strong></div>
      <div class="bar-row"><span>Experimental</span><div class="bar-track" aria-hidden="true"><span class="bar-fill experimental" style="width: ${experimental * 100}%"></span></div><strong>${formatPercent(experimental)}</strong></div>
    </div>`;
}

function renderLabResults(lab, theoretical) {
  const experiment = state.experiment;
  if (experiment.total === 0) {
    return `
      <section class="results-card" aria-labelledby="results-title">
        <h3 id="results-title">3. Compare results</h3>
        <p>No draws yet. Your tally will appear here.</p>
      </section>`;
  }

  const targetCount = experiment.counts[lab.target] || 0;
  const experimental = targetCount / experiment.total;
  const totalOutcomes = bagTotal(lab.bag);
  const matching = lab.bag[lab.target] || 0;
  const targetType = COUNTER_TYPES[lab.target];
  return `
    <section class="results-card" aria-labelledby="results-title">
      <h3 id="results-title">3. Compare results</h3>
      <p><strong>${experiment.total}</strong> total draws</p>
      <ul class="tally-list" aria-label="Counter tally">
        ${Object.entries(experiment.counts).map(([id, count]) => {
          const type = COUNTER_TYPES[id] || { label: id, symbol: id };
          return `<li><span class="counter counter-${id}" aria-hidden="true">${type.symbol}</span><span>${type.label}</span><strong>${count}</strong></li>`;
        }).join('')}
      </ul>
      <div class="table-scroll">
        <table>
          <caption>${targetType.label} counter results</caption>
          <tbody>
            <tr><th scope="row">Theoretical</th><td>${matching}/${totalOutcomes} = ${formatFraction(matching, totalOutcomes)} (${formatPercent(theoretical)})</td></tr>
            <tr><th scope="row">Experimental</th><td>${targetCount}/${experiment.total} = ${formatFraction(targetCount, experiment.total)} (${formatPercent(experimental)})</td></tr>
          </tbody>
        </table>
      </div>
      ${renderBarChart(theoretical, experimental)}
      <p class="gentle-note">${experiment.total < 100 ? 'Short experiments can differ from what we expect. That is normal.' : 'More draws often get closer to the theoretical probability, but they may not match exactly.'}</p>
    </section>`;
}

function renderLab() {
  const lab = currentLab();
  const experiment = state.experiment;
  const targetType = COUNTER_TYPES[lab.target];
  const matching = lab.bag[lab.target] || 0;
  const total = bagTotal(lab.bag);
  const theoretical = probability(matching, total);
  return `
    <section class="card lab-card" aria-labelledby="page-title">
      <div class="question-meta">
        <button type="button" class="text-button" data-action="home">← Activity menu</button>
        <p>Activity ${state.levelIndex + 1} of ${LEVELS.length} · Explore at your pace</p>
      </div>
      <p class="level-name">${LEVELS[state.levelIndex].title}</p>
      <h2 id="page-title" tabindex="-1">Predict, draw, and compare.</h2>
      <p class="lead">Theoretical probability is what we expect. Experimental probability is what happens in our draws.</p>
      <div class="lab-setup">
        <label for="lab-bag">Choose a bag</label>
        <select id="lab-bag">${LAB_BAGS.map((item) => `<option value="${item.id}" ${item.id === lab.id ? 'selected' : ''}>${item.name}</option>`).join('')}</select>
      </div>
      <div class="question-layout">
        ${renderBagVisual(lab.bag, lab.target, lab.name)}
        <div class="answer-panel">
          <h3>1. Make a prediction</h3>
          <p id="lab-prediction-instruction">What is the probability of picking ${targetType.label.toLowerCase()}?</p>
          <div class="answer-grid" role="group" aria-labelledby="page-title lab-prediction-instruction">${renderLabPredictions(lab)}</div>
          ${renderLabFeedback(lab)}
        </div>
      </div>
      <details class="theory-card" ${state.settings.support === 'guided' || experiment.predictionResolved ? 'open' : ''}>
        <summary>Theoretical probability</summary>
        <p>${matching} matching out of ${total} total = <strong>${formatFraction(matching, total)}</strong> (about ${formatPercent(theoretical)}).</p>
      </details>
      <section class="draw-section" aria-labelledby="draw-title">
        <h3 id="draw-title">2. Draw counters</h3>
        <p>Each draw puts the counter back. This is called replacement.</p>
        <div class="button-row">
          <button type="button" data-action="lab-draw" data-count="1">Draw 1</button>
          <button type="button" data-action="lab-draw" data-count="10">Draw 10</button>
          <button type="button" data-action="lab-draw" data-count="100">Draw 100</button>
        </div>
        <button type="button" class="text-button" data-action="lab-reset">Reset draws</button>
      </section>
      ${renderLabResults(lab, theoretical)}
      <div class="lab-finish">
        <p>${experiment.total >= 10 ? 'You have enough draws to finish.' : 'Draw at least 10 counters to finish the lab.'}</p>
        <button type="button" data-action="complete-lab" ${experiment.total < 10 ? 'disabled' : ''}>Finish lab</button>
      </div>
    </section>`;
}

function renderComplete() {
  const levelIndex = state.completionLevelIndex ?? state.levelIndex;
  const level = LEVELS[levelIndex];
  const hasNext = levelIndex < LEVELS.length - 1;
  return `
    <section class="card completion-card" aria-labelledby="page-title">
      <p class="step-chip">Activity complete</p>
      <h2 id="page-title" tabindex="-1">You finished ${level.title}.</h2>
      <p class="lead">You can take a break or keep going. Your progress is saved on this device.</p>
      <div class="button-row">
        ${hasNext ? '<button type="button" data-action="next-level">Next activity</button>' : '<button type="button" data-action="home">Back to activities</button>'}
        <button type="button" class="button-secondary" data-action="practice-again">Practice again</button>
        ${hasNext ? '<button type="button" class="text-button" data-action="home">Choose another</button>' : ''}
      </div>
    </section>`;
}

function render({ focusTarget = null, message = '', read = false } = {}) {
  if (state.view === 'home') app.innerHTML = renderHome();
  else if (state.view === 'level') app.innerHTML = renderLevel();
  else app.innerHTML = renderComplete();

  if (focusTarget) document.querySelector(focusTarget)?.focus({ preventScroll: true });
  if (message) announce(message);
  if (read && state.settings.autoRead) speak(currentSpeechText());
}

function goHome() {
  stopSpeaking();
  state.view = 'home';
  state.experiment = null;
  render({ focusTarget: '#page-title' });
}

function startLevel(index) {
  if (!Number.isInteger(index) || !LEVELS[index]) return;
  state.view = 'level';
  state.levelIndex = index;
  state.completionLevelIndex = null;
  resetQuestionState();
  state.experiment = LEVELS[index].type === 'lab' ? createExperiment(defaultLabId()) : null;
  render({ focusTarget: '#page-title', read: true });
}

function startNextLevel() {
  const next = getNextLevelIndex(state.progress);
  startLevel(next === -1 ? 0 : next);
}

function completeCurrentLevel() {
  const level = LEVELS[state.levelIndex];
  state.progress = completeLevel(state.progress, level.id);
  saveStored();
  state.completionLevelIndex = state.levelIndex;
  state.view = 'complete';
  render({ focusTarget: '#page-title', read: true, message: `${level.title} complete. Progress saved.` });
}

function checkAnswer(choiceId) {
  const question = currentQuestion();
  if (!question || state.resolved || !question.choices.some((choice) => choice.id === choiceId)) return;

  if (choiceId === question.answer) {
    state.resolved = true;
    state.lastResult = 'correct';
    render({ focusTarget: '#feedback', message: `Correct. ${question.explanation}` });
    return;
  }

  state.attempts += 1;
  if (!state.wrongChoices.includes(choiceId)) state.wrongChoices.push(choiceId);
  if (state.attempts >= 2) {
    state.resolved = true;
    state.lastResult = 'guided';
    render({ focusTarget: '#feedback', message: `Let’s work it out together. ${question.explanation}` });
  } else {
    state.lastResult = 'retry';
    state.hintVisible = true;
    render({ message: 'Not yet. Try once more. A hint is now open.' });
    document.querySelector('.answer-button:not(:disabled)')?.focus({ preventScroll: true });
  }
}

function nextQuestion() {
  const level = LEVELS[state.levelIndex];
  if (state.questionIndex < level.questions.length - 1) {
    state.questionIndex += 1;
    state.attempts = 0;
    state.wrongChoices = [];
    state.resolved = false;
    state.lastResult = null;
    state.hintVisible = state.settings.support === 'guided';
    render({ focusTarget: '#page-title', read: true });
  } else {
    completeCurrentLevel();
  }
}

function checkLabPrediction(choiceId) {
  const lab = currentLab();
  const experiment = state.experiment;
  if (experiment.predictionResolved || !lab.predictions.some((choice) => choice.id === choiceId)) return;

  if (choiceId === lab.answer) {
    experiment.predictionResolved = true;
    experiment.predictionResult = 'correct';
    render({ focusTarget: '#lab-feedback', message: 'Good prediction. Open the theoretical probability to check the fraction.' });
    return;
  }

  experiment.predictionAttempts += 1;
  if (!experiment.predictionWrong.includes(choiceId)) experiment.predictionWrong.push(choiceId);
  if (experiment.predictionAttempts >= 2) {
    experiment.predictionResolved = true;
    experiment.predictionResult = 'guided';
    render({ focusTarget: '#lab-feedback', message: 'Let’s work it out together using matching outcomes and total outcomes.' });
  } else {
    experiment.predictionResult = 'retry';
    render({ message: 'Not yet. Count the matching counters and all counters, then try again.' });
    document.querySelector('.answer-button:not(:disabled)')?.focus({ preventScroll: true });
  }
}

function drawLab(count) {
  const lab = currentLab();
  const result = simulateDraws(lab.bag, lab.target, count);
  for (const [id, value] of Object.entries(result.counts)) {
    state.experiment.counts[id] = (state.experiment.counts[id] || 0) + value;
  }
  state.experiment.total += result.total;
  const targetCount = state.experiment.counts[lab.target] || 0;
  render({ message: `Drew ${count} ${count === 1 ? 'counter' : 'counters'}. ${lab.target} appeared ${targetCount} times out of ${state.experiment.total} total draws.` });
  document.querySelector(`[data-action="lab-draw"][data-count="${count}"]`)?.focus({ preventScroll: true });
}

function handleAction(event) {
  const control = event.target.closest('[data-action]');
  if (!control || !app.contains(control)) return;
  const action = control.dataset.action;
  if (action !== 'read-question') stopSpeaking();

  if (action === 'start-next') startNextLevel();
  else if (action === 'start-level') startLevel(Number(control.dataset.level));
  else if (action === 'home') goHome();
  else if (action === 'answer') checkAnswer(control.dataset.choice);
  else if (action === 'next-question') nextQuestion();
  else if (action === 'toggle-hint') {
    state.hintVisible = !state.hintVisible;
    render();
    document.querySelector('[data-action="toggle-hint"]')?.focus({ preventScroll: true });
  } else if (action === 'read-question') speak(currentSpeechText());
  else if (action === 'next-level') startLevel((state.completionLevelIndex ?? state.levelIndex) + 1);
  else if (action === 'practice-again') startLevel(state.completionLevelIndex ?? state.levelIndex);
  else if (action === 'lab-predict') checkLabPrediction(control.dataset.choice);
  else if (action === 'lab-draw') drawLab(Number(control.dataset.count));
  else if (action === 'lab-reset') {
    state.experiment = createExperiment(currentLab().id);
    render({ message: 'Draws and prediction reset for this bag.' });
    document.querySelector('[data-action="lab-reset"]')?.focus({ preventScroll: true });
  } else if (action === 'complete-lab' && state.experiment.total >= 10) completeCurrentLevel();
}

function handleChange(event) {
  if (event.target.id === 'lab-bag') {
    state.experiment = createExperiment(event.target.value);
    render({ message: 'New bag selected. Draws and prediction reset.' });
    document.querySelector('#lab-bag')?.focus({ preventScroll: true });
    return;
  }

  const key = event.target.dataset.setting;
  if (!key) return;
  const questionActivity = state.view === 'level' && LEVELS[state.levelIndex].type !== 'lab';
  if (key === 'support') {
    if (!['guided', 'core', 'stretch'].includes(event.target.value)) return;
    state.settings.support = event.target.value;
    if (questionActivity) {
      state.attempts = 0;
      state.wrongChoices = [];
      state.resolved = false;
      state.lastResult = null;
      state.hintVisible = state.settings.support === 'guided';
    }
  } else if (['largeText', 'highContrast', 'reducedMotion', 'autoRead'].includes(key)) {
    state.settings[key] = event.target.checked;
  } else {
    return;
  }

  applySettings();
  saveStored();
  if (key === 'support' && state.view === 'level') {
    render({ message: questionActivity ? 'Support level changed. This question is ready to try again.' : 'Support level changed.' });
  }
}

app.addEventListener('click', handleAction);
app.addEventListener('change', handleChange);
homeButton.addEventListener('click', goHome);
readPageButton.addEventListener('click', () => speak(document.querySelector('main').innerText));
resetProgressButton.addEventListener('click', () => {
  if (!window.confirm('Reset all completed activities? Your learning supports will stay the same.')) return;
  state.progress = { completedLevels: [] };
  saveStored();
  goHome();
  announce('Activity progress reset.');
});

applySettings();
render();
