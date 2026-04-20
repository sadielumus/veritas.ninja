/* ============================================
   DEBATE ARENA
   Multi-philosopher structured exchange
   GPT-4o + OpenAI TTS, client-side
   ============================================ */

// ---- STATE ----
let debatePhilosophers = [];   // keys of selected philosophers (2–4)
let debateTopic = '';
let debateHistory = [];        // { role: 'philosopher', key, text } turns
let debateRunning = false;
let debatePaused = false;
let debateCurrentSpeaker = null;
let debateAudio = null;
let debateTurnCount = 0;
const DEBATE_MAX_TURNS = 12;   // total turns before natural close

// ---- CREATE OVERLAY ----
function createDebateArena() {
  const overlay = document.createElement('div');
  overlay.id = 'debate-overlay';
  overlay.className = 'debate-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Philosopher Debate Arena');

  overlay.innerHTML = `
    <div class="debate-inner">

      <!-- HEADER -->
      <div class="debate-header">
        <div class="debate-header-left">
          <svg class="debate-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
          </svg>
          <span class="debate-title">Debate Arena</span>
        </div>
        <button class="debate-close" id="debate-close" aria-label="Close debate arena">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
        </button>
      </div>

      <!-- SETUP SCREEN -->
      <div class="debate-setup" id="debate-setup">
        <p class="debate-setup-lead">Select two to four philosophers, pose a question, and watch them argue it out — each responding directly to the one before.</p>

        <!-- Philosopher picker -->
        <div class="debate-picker-label">Choose philosophers</div>
        <div class="debate-picker" id="debate-picker">
          <div class="debate-picker-group-label">Timeline</div>
          ${SECTION_PHILOSOPHERS.standby
            ? Object.entries(PHILOSOPHERS)
                .filter(([key]) => !SECTION_PHILOSOPHERS.standby.includes(key))
                .map(([key, p]) => `
                  <button class="debate-pick-btn" data-key="${key}" title="${p.name} · ${p.era}">
                    <img src="${p.portrait}" alt="${p.name}" class="debate-pick-portrait" />
                    <span class="debate-pick-name">${p.name.split(' ').pop()}</span>
                  </button>`).join('')
            : Object.entries(PHILOSOPHERS).map(([key, p]) => `
                  <button class="debate-pick-btn" data-key="${key}" title="${p.name} · ${p.era}">
                    <img src="${p.portrait}" alt="${p.name}" class="debate-pick-portrait" />
                    <span class="debate-pick-name">${p.name.split(' ').pop()}</span>
                  </button>`).join('')
          }
          <div class="debate-picker-group-label debate-picker-group-label--standby">Standby Pool</div>
          ${(SECTION_PHILOSOPHERS.standby || []).map(key => {
            const p = PHILOSOPHERS[key];
            if (!p) return '';
            return `<button class="debate-pick-btn" data-key="${key}" title="${p.name} · ${p.era}">
              <img src="${p.portrait}" alt="${p.name}" class="debate-pick-portrait" />
              <span class="debate-pick-name">${p.name.split(' ').pop()}</span>
            </button>`;
          }).join('')}
        </div>
        <div class="debate-pick-count" id="debate-pick-count">Select 2–4 philosophers</div>
        <button class="debate-who-btn" id="debate-who-btn" title="Who are these thinkers?">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          Who's who
        </button>

        <!-- Topic input -->
        <div class="debate-topic-label">Debate question or topic</div>
        <textarea id="debate-topic-input" class="debate-topic-input"
          placeholder="e.g. Can scientific knowledge be justified, or only tested? · What is the relationship between evidence and theory? · Should science have institutional authority over other ways of knowing?"
          rows="3"></textarea>

        <!-- API gate (reuse global apiKey from philosopher.js if already set) -->
        <div class="debate-api-gate" id="debate-api-gate">
          <div class="debate-api-row">
            <input type="password" id="debate-api-input" class="debate-api-input" placeholder="OpenAI API key (sk-...)" autocomplete="off" />
            <button id="debate-api-btn" class="debate-api-connect">Connect</button>
          </div>
          <p class="debate-api-note">Your key is used only in this browser session and never stored.</p>
        </div>

        <button class="debate-start-btn" id="debate-start-btn" disabled>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>
          Begin Debate
        </button>
      </div>

      <!-- ARENA SCREEN -->
      <div class="debate-arena" id="debate-arena" style="display:none;">

        <!-- Who's who button (arena) -->
        <button class="debate-who-btn debate-who-btn--arena" id="debate-who-btn-arena" title="Who are these thinkers?">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          Who's who
        </button>

        <!-- Active speaker bar -->
        <div class="debate-speaker-bar" id="debate-speaker-bar">
          <div class="debate-speakers" id="debate-speakers"></div>
          <div class="debate-topic-display" id="debate-topic-display"></div>
        </div>

        <!-- Transcript -->
        <div class="debate-transcript" id="debate-transcript">
          <div class="debate-transcript-placeholder">
            <p>The debate will begin momentarily…</p>
          </div>
        </div>

        <!-- Controls bar -->
        <div class="debate-controls" id="debate-controls">
          <div class="debate-intervene-row">
            <input type="text" id="debate-intervene-input" class="debate-intervene-input"
              placeholder="Redirect the debate — add a challenge or new angle…" />
            <button id="debate-intervene-btn" class="debate-intervene-btn" title="Inject your prompt">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
            </button>
          </div>
          <div class="debate-btn-row">
            <button id="debate-pause-btn" class="debate-ctrl-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>
              Pause
            </button>
            <button id="debate-skip-btn" class="debate-ctrl-btn">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>
              Skip turn
            </button>
            <button id="debate-restart-btn" class="debate-ctrl-btn debate-ctrl-btn-ghost">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg>
              New debate
            </button>
          </div>
        </div>

      </div>

    </div>
  `;

  document.body.appendChild(overlay);
  attachDebateEvents();
}

// ---- EVENTS ----
function attachDebateEvents() {
  document.getElementById('debate-close').addEventListener('click', closeDebateArena);

  // Philosopher pick buttons
  document.querySelectorAll('.debate-pick-btn').forEach(btn => {
    btn.addEventListener('click', () => toggleDebatePick(btn.dataset.key));
  });

  // API connect
  document.getElementById('debate-api-btn').addEventListener('click', debateConnectKey);
  document.getElementById('debate-api-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') debateConnectKey();
  });

  // Topic input validation
  document.getElementById('debate-topic-input').addEventListener('input', validateDebateReady);

  // Start
  document.getElementById('debate-start-btn').addEventListener('click', startDebate);

  // Intervene
  document.getElementById('debate-intervene-btn').addEventListener('click', debateIntervene);
  document.getElementById('debate-intervene-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') debateIntervene();
  });

  // Controls
  document.getElementById('debate-pause-btn').addEventListener('click', toggleDebatePause);
  document.getElementById('debate-skip-btn').addEventListener('click', skipDebateTurn);
  document.getElementById('debate-restart-btn').addEventListener('click', resetDebate);

  // Who's who
  document.getElementById('debate-who-btn').addEventListener('click', openWhoIsWho);
  document.getElementById('debate-who-btn-arena').addEventListener('click', openWhoIsWho);
}

// ---- OPEN / CLOSE ----
function openDebateArena() {
  const overlay = document.getElementById('debate-overlay');
  overlay.classList.add('open');
  document.body.style.overflow = 'hidden';

  // If apiKey already set from single-philosopher panel, hide the gate
  if (apiKey) {
    document.getElementById('debate-api-gate').style.display = 'none';
  }
  validateDebateReady();
}

function closeDebateArena() {
  const overlay = document.getElementById('debate-overlay');
  overlay.classList.remove('open');
  document.body.style.overflow = '';
  stopDebateAudio();
  debateRunning = false;
}

// ---- PHILOSOPHER PICKER ----
function toggleDebatePick(key) {
  const idx = debatePhilosophers.indexOf(key);
  if (idx > -1) {
    debatePhilosophers.splice(idx, 1);
  } else {
    if (debatePhilosophers.length >= 4) return; // max 4
    debatePhilosophers.push(key);
  }
  renderDebatePicker();
  validateDebateReady();
}

function renderDebatePicker() {
  document.querySelectorAll('.debate-pick-btn').forEach(btn => {
    const key = btn.dataset.key;
    const selected = debatePhilosophers.includes(key);
    const order = debatePhilosophers.indexOf(key);
    btn.classList.toggle('selected', selected);
    btn.querySelector('.debate-pick-name').textContent = selected
      ? `${PHILOSOPHERS[key].name.split(' ').pop()} (${order + 1})`
      : PHILOSOPHERS[key].name.split(' ').pop();
  });

  const count = debatePhilosophers.length;
  const countEl = document.getElementById('debate-pick-count');
  if (count === 0) {
    countEl.textContent = 'Select 2–4 philosophers';
    countEl.className = 'debate-pick-count';
  } else if (count === 1) {
    countEl.textContent = 'Select at least one more';
    countEl.className = 'debate-pick-count warn';
  } else {
    countEl.textContent = `${count} philosophers selected — debate order is left to right`;
    countEl.className = 'debate-pick-count good';
  }
}

function debateConnectKey() {
  const input = document.getElementById('debate-api-input');
  const key = input.value.trim();
  if (!key.startsWith('sk-')) {
    input.style.borderColor = 'var(--color-error, #8b2020)';
    return;
  }
  apiKey = key; // shared with philosopher.js
  document.getElementById('debate-api-gate').style.display = 'none';
  validateDebateReady();
}

function validateDebateReady() {
  const topic = document.getElementById('debate-topic-input').value.trim();
  const ready = debatePhilosophers.length >= 2 && topic.length > 5 && apiKey;
  document.getElementById('debate-start-btn').disabled = !ready;
}

// ---- START DEBATE ----
async function startDebate() {
  debateTopic = document.getElementById('debate-topic-input').value.trim();
  debateHistory = [];
  debateTurnCount = 0;
  debateRunning = true;
  debatePaused = false;

  // Switch screens
  document.getElementById('debate-setup').style.display = 'none';
  document.getElementById('debate-arena').style.display = 'flex';

  // Render speaker portraits in bar
  renderDebateSpeakerBar();

  // Show topic
  document.getElementById('debate-topic-display').textContent = `"${debateTopic}"`;

  // Clear transcript
  document.getElementById('debate-transcript').innerHTML = '';

  // Run debate loop
  await runDebateLoop();
}

function renderDebateSpeakerBar() {
  const bar = document.getElementById('debate-speakers');
  bar.innerHTML = debatePhilosophers.map(key => {
    const p = PHILOSOPHERS[key];
    return `
      <div class="debate-bar-phil" id="debate-bar-${key}" data-key="${key}">
        <div class="debate-bar-ring" id="debate-ring-${key}"></div>
        <img src="${p.portrait}" alt="${p.name}" class="debate-bar-portrait" />
        <span class="debate-bar-name">${p.name.split(' ').pop()}</span>
      </div>
    `;
  }).join('');
}

// ---- DEBATE LOOP ----
async function runDebateLoop() {
  // Cycle through philosophers in order, round-robin, up to DEBATE_MAX_TURNS
  while (debateRunning && debateTurnCount < DEBATE_MAX_TURNS) {
    if (debatePaused) {
      await waitForResume();
    }
    if (!debateRunning) break;

    const speakerKey = debatePhilosophers[debateTurnCount % debatePhilosophers.length];
    await runDebateTurn(speakerKey);
    debateTurnCount++;
  }

  if (debateRunning) {
    appendDebateTurn('system', null, '— The debate has concluded. You may start a new one. —');
    debateRunning = false;
  }
}

async function runDebateTurn(speakerKey, injectedPrompt) {
  if (!debateRunning) return;

  debateCurrentSpeaker = speakerKey;
  highlightDebateSpeaker(speakerKey);
  setDebateStatus(speakerKey, 'Thinking…');

  const p = PHILOSOPHERS[speakerKey];

  // Build conversation context for this philosopher
  const previousTurns = debateHistory.slice(-6).map(turn => ({
    role: 'user',
    content: turn.key === speakerKey
      ? `[Your previous statement]: ${turn.text}`
      : `[${PHILOSOPHERS[turn.key].name} said]: ${turn.text}`
  }));

  const systemContent = `${p.systemPrompt}

DEBATE CONTEXT:
You are in a structured academic debate with: ${debatePhilosophers.filter(k => k !== speakerKey).map(k => PHILOSOPHERS[k].name).join(', ')}.
The debate topic is: "${debateTopic}"
${injectedPrompt ? `The moderator has introduced this new angle: "${injectedPrompt}"` : ''}

Your task: Respond directly to what was just said — or, if you are the first to speak, open the debate from your own perspective. Be specific about where you agree, disagree, or reframe the previous position. Do not merely restate your own views in isolation. Engage. Push back or build. 4–6 sentences maximum. Stay in character.`;

  const messages = [
    { role: 'system', content: systemContent },
    ...previousTurns,
  ];

  // Add a prompt to speak next
  if (debateHistory.length === 0) {
    messages.push({ role: 'user', content: `Open the debate on: "${debateTopic}". State your core position on this question and what you think is most at stake.` });
  } else {
    const lastTurn = debateHistory[debateHistory.length - 1];
    const lastSpeaker = PHILOSOPHERS[lastTurn.key].name;
    messages.push({ role: 'user', content: `${lastSpeaker} just said: "${lastTurn.text}". Respond directly to that.${injectedPrompt ? ` The moderator adds: "${injectedPrompt}"` : ''}` });
  }

  try {
    const resp = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages,
        max_tokens: 300,
        temperature: 0.82,
      }),
    });

    if (!resp.ok) {
      const err = await resp.json();
      throw new Error(err.error?.message || 'API error');
    }

    const data = await resp.json();
    const text = data.choices[0].message.content.trim();

    debateHistory.push({ key: speakerKey, text });
    appendDebateTurn('philosopher', speakerKey, text);
    setDebateStatus(speakerKey, 'Speaking…');

    await debateSpeakText(text, p.voice, speakerKey);
    setDebateStatus(speakerKey, '');
    clearDebateSpeaker(speakerKey);

  } catch (err) {
    appendDebateTurn('error', null, `Error: ${err.message}`);
    debateRunning = false;
  }
}

// ---- INTERVENTION ----
async function debateIntervene() {
  const input = document.getElementById('debate-intervene-input');
  const prompt = input.value.trim();
  if (!prompt || !debateRunning) return;
  input.value = '';

  // Pause the loop, inject the prompt into the next turn
  const wasRunning = debateRunning;
  debateRunning = false;
  stopDebateAudio();

  appendDebateTurn('moderator', null, `Moderator: ${prompt}`);

  // Pick the next speaker (after whoever last spoke)
  const lastKey = debateHistory.length > 0 ? debateHistory[debateHistory.length - 1].key : null;
  const nextIdx = lastKey
    ? (debatePhilosophers.indexOf(lastKey) + 1) % debatePhilosophers.length
    : 0;
  const nextKey = debatePhilosophers[nextIdx];

  debateRunning = true;
  debatePaused = false;
  await runDebateTurn(nextKey, prompt);
  debateTurnCount++;

  // Resume normal loop
  if (debateRunning) await runDebateLoop();
}

// ---- PAUSE / SKIP ----
function toggleDebatePause() {
  debatePaused = !debatePaused;
  const btn = document.getElementById('debate-pause-btn');
  if (debatePaused) {
    stopDebateAudio();
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg> Resume`;
    btn.classList.add('paused');
  } else {
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause`;
    btn.classList.remove('paused');
  }
}

function waitForResume() {
  return new Promise(resolve => {
    const check = setInterval(() => {
      if (!debatePaused || !debateRunning) {
        clearInterval(check);
        resolve();
      }
    }, 250);
  });
}

async function skipDebateTurn() {
  stopDebateAudio();
  // The loop will naturally advance since speakText resolves
}

function resetDebate() {
  debateRunning = false;
  stopDebateAudio();
  debatePhilosophers = [];
  debateHistory = [];
  debateTurnCount = 0;
  debatePaused = false;

  // Reset picker
  document.querySelectorAll('.debate-pick-btn').forEach(btn => {
    btn.classList.remove('selected');
    btn.querySelector('.debate-pick-name').textContent = PHILOSOPHERS[btn.dataset.key].name.split(' ').pop();
  });
  document.getElementById('debate-pick-count').textContent = 'Select 2–4 philosophers';
  document.getElementById('debate-pick-count').className = 'debate-pick-count';
  document.getElementById('debate-topic-input').value = '';

  document.getElementById('debate-arena').style.display = 'none';
  document.getElementById('debate-setup').style.display = 'block';

  const pauseBtn = document.getElementById('debate-pause-btn');
  pauseBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg> Pause`;
  pauseBtn.classList.remove('paused');

  validateDebateReady();
}

// ---- TTS ----
async function debateSpeakText(text, voice, speakerKey) {
  if (!apiKey) return;
  stopDebateAudio();

  setDebateRing(speakerKey, true);

  return new Promise(async (resolve) => {
    try {
      const resp = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'tts-1',
          input: text,
          voice: voice,
          response_format: 'mp3',
          speed: 0.92,
        }),
      });

      if (!resp.ok) throw new Error('TTS error');

      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      debateAudio = new Audio(url);
      debateAudio.onended = () => {
        setDebateRing(speakerKey, false);
        resolve();
      };
      debateAudio.onerror = () => {
        setDebateRing(speakerKey, false);
        resolve();
      };
      await debateAudio.play();

    } catch (err) {
      setDebateRing(speakerKey, false);
      resolve(); // don't block debate on TTS failure
    }
  });
}

function stopDebateAudio() {
  if (debateAudio) {
    debateAudio.pause();
    debateAudio = null;
  }
  // Clear all rings
  document.querySelectorAll('.debate-bar-ring').forEach(r => r.classList.remove('active'));
}

// ---- UI HELPERS ----
function highlightDebateSpeaker(key) {
  document.querySelectorAll('.debate-bar-phil').forEach(el => {
    el.classList.toggle('speaking', el.dataset.key === key);
    el.classList.toggle('waiting', el.dataset.key !== key);
  });
}

function clearDebateSpeaker(key) {
  document.querySelectorAll('.debate-bar-phil').forEach(el => {
    el.classList.remove('speaking', 'waiting');
  });
}

function setDebateRing(key, active) {
  const ring = document.getElementById(`debate-ring-${key}`);
  if (ring) ring.classList.toggle('active', active);
}

function setDebateStatus(key, text) {
  // Update the bar name to show status
  const bar = document.getElementById(`debate-bar-${key}`);
  if (!bar) return;
  const nameEl = bar.querySelector('.debate-bar-name');
  if (nameEl) {
    nameEl.textContent = text
      ? `${PHILOSOPHERS[key].name.split(' ').pop()} — ${text}`
      : PHILOSOPHERS[key].name.split(' ').pop();
  }
}

function appendDebateTurn(type, key, text) {
  const transcript = document.getElementById('debate-transcript');
  // Remove placeholder
  const placeholder = transcript.querySelector('.debate-transcript-placeholder');
  if (placeholder) placeholder.remove();

  const turn = document.createElement('div');

  if (type === 'philosopher') {
    const p = PHILOSOPHERS[key];
    turn.className = 'debate-turn';
    turn.style.setProperty('--turn-color', p.color);
    turn.innerHTML = `
      <div class="debate-turn-header">
        <img src="${p.portrait}" alt="${p.name}" class="debate-turn-portrait" />
        <span class="debate-turn-name" style="color:${p.color}">${p.name}</span>
        <span class="debate-turn-era">${p.era}</span>
      </div>
      <div class="debate-turn-text">${escapeHTML(text)}</div>
    `;
  } else if (type === 'moderator') {
    turn.className = 'debate-moderator-turn';
    turn.innerHTML = `<span>${escapeHTML(text)}</span>`;
  } else if (type === 'system') {
    turn.className = 'debate-system-turn';
    turn.innerHTML = `<span>${escapeHTML(text)}</span>`;
  } else if (type === 'error') {
    turn.className = 'debate-error-turn';
    turn.innerHTML = `<span>${escapeHTML(text)}</span>`;
  }

  transcript.appendChild(turn);
  transcript.scrollTop = transcript.scrollHeight;
}

// ---- INIT ----
function initDebateArena() {
  createDebateArena();
}

document.addEventListener('DOMContentLoaded', initDebateArena);

// ================================================================
// WHO'S WHO POPOVER
// ================================================================

const PHILOSOPHER_BLURBS = {
  aristotle: {
    era: '384–322 BCE',
    tag: 'Natural Philosophy · Logic',
    blurb: 'Founder of formal logic and systematic natural philosophy. Argued that knowledge arises from careful observation of particular things, not from abstract Forms. His four causes — material, formal, efficient, final — supplied the framework for understanding nature as purposive. The dominant scientific worldview until the seventeenth century.',
  },
  bacon: {
    era: '1561–1626',
    tag: 'Scientific Method · Empiricism',
    blurb: 'Architect of the inductive method and the modern research programme. Argued that natural philosophy must break from inherited authority and proceed by systematic observation and experiment. His Idols of the Mind catalogue the cognitive biases that distort inquiry. Science, for Bacon, is power over nature placed in human hands.',
  },
  hume: {
    era: '1711–1776',
    tag: 'Empiricism · Induction',
    blurb: 'Radical empiricist who exposed the logical gap between observed regularities and universal laws — the problem of induction. We cannot rationally justify the assumption that the future will resemble the past; habit, not reason, drives that inference. His skepticism about causation and necessary connection remains a live problem in philosophy of science.',
  },
  kant: {
    era: '1724–1804',
    tag: 'Categories of Understanding · Synthesis',
    blurb: 'Answered Hume by arguing that the mind actively structures experience through built-in categories — space, time, causality — without which no observation is possible. Science does not passively receive nature; it partly constitutes it. His "Copernican revolution" in epistemology set the terms for all subsequent philosophy of knowledge.',
  },
  popper: {
    era: '1902–1994',
    tag: 'Falsificationism · Critical Rationalism',
    blurb: 'Proposed falsifiability as the criterion of scientific demarcation: a theory is scientific if and only if it makes predictions that could in principle be shown false. Science advances not by confirming theories but by ruthlessly testing and eliminating them. Bold conjectures and severe refutations, not induction, are the engine of knowledge.',
  },
  kuhn: {
    era: '1922–1996',
    tag: 'Paradigms · Scientific Revolutions',
    blurb: 'Showed that science does not progress by steady accumulation but through dramatic ruptures — paradigm shifts — in which one entire framework of assumptions, methods, and standards replaces another. Normal science solves puzzles within a paradigm; crisis and revolution replace it. Rival paradigms are incommensurable: they see different worlds.',
  },
  lakatos: {
    era: '1922–1974',
    tag: 'Research Programmes · Progressive Science',
    blurb: 'Synthesized Popper and Kuhn through the methodology of scientific research programmes: a hard core of protected assumptions surrounded by a protective belt of auxiliary hypotheses. A programme is progressive if it makes novel predictions confirmed by experiment; degenerative if it only explains failures after the fact. Rationality is programmatic, not theory-by-theory.',
  },
  feyerabend: {
    era: '1924–1994',
    tag: 'Epistemological Anarchism',
    blurb: '"Anything goes." Argued that no single methodological rule has not been violated by episodes we now regard as scientific triumphs. Science is not more rational or effective than other knowledge traditions — it is politically and institutionally dominant, and should not be. Science education, he provocatively argued, should be separated from the state like church and state.',
  },
  heidegger: {
    era: '1889–1976',
    tag: 'Technology · Being',
    blurb: 'Diagnosed modern science as a mode of "enframing" (Gestell) that reduces all of nature to standing-reserve — resources available for human exploitation. Science reveals the world truly but not completely; its truths are built on a prior, concealed metaphysical commitment to mastery and calculability that forecloses other ways of encountering things.',
  },
  marx: {
    era: '1818–1883',
    tag: 'Ideology · Material Conditions',
    blurb: 'Argued that the ideas of any age are the ideas of its ruling class — that knowledge, including scientific knowledge, is shaped by and serves the material interests of those who produce it. Base (economic relations) determines superstructure (ideas, science, law). Critical of ideology that presents historically contingent arrangements as natural and inevitable facts.',
  },
  floridi: {
    era: '1964–present',
    tag: 'Philosophy of Information · AI Ethics',
    blurb: 'Founder of the Philosophy of Information as a systematic discipline. Argues that information is as foundational as matter and energy, and that we inhabit an "infosphere" as informational organisms (inforgs). Developed the Levels of Abstraction methodology to dissolve apparent contradictions. Key theorist of the responsibility gap in AI governance.',
  },
  harding: {
    era: '1935–present',
    tag: 'Feminist Epistemology · Standpoint Theory',
    blurb: 'Architect of standpoint theory: the social position of the knower is not incidental to knowledge but constitutive of it. Marginalized standpoints offer epistemic resources the dominant view lacks. Coined "strong objectivity" — genuine objectivity requires beginning from the lives of those excluded from mainstream inquiry, not assuming their interests away.',
  },
  dubois: {
    era: '1868–1963',
    tag: 'Sociology of Knowledge · Double Consciousness',
    blurb: 'First African American PhD from Harvard; pioneer of empirical social science. Developed "double consciousness" — the compelled ability to see oneself through the eyes of a society that excludes you — as an epistemic concept: inhabiting two frameworks at once produces knowledge unavailable from within either alone. Showed how race is socially constructed and politically enforced through systematic documentation.',
  },
  longino: {
    era: '1944–present',
    tag: 'Social Epistemology · Procedural Objectivity',
    blurb: 'Argues that objectivity is procedural and social, not individual. A scientific community is epistemically effective when it has open venues for criticism, genuine uptake of critique, shared standards, and equality of intellectual authority. Distinguishes constitutive values (internal to science) from contextual values (social), arguing both inevitably shape inquiry — and honesty demands we name them.',
  },
  foucault: {
    era: '1926–1984',
    tag: 'Power/Knowledge · Genealogy',
    blurb: 'Truth is produced, not discovered. His concept of power/knowledge shows that epistemic and political authority co-constitute each other through institutions, disciplines, and discursive practices. The episteme — the underlying order of an era — determines what can be thought at all. Genealogy, his method, traces concepts not to their origins but to their contingent emergence from power struggles.',
  },
  collins: {
    era: '1948–present',
    tag: 'Black Feminist Thought · Intersectionality',
    blurb: 'Systematized Black feminist thought as a distinct intellectual tradition with its own epistemological criteria: lived experience as a criterion of meaning, ethics of caring, and community accountability. Developed the matrix of domination — interlocking systems of race, class, gender — and intersectionality as structural analysis. Knowledge production is always also an exercise of power about who counts as a legitimate knower.',
  },
  crawford: {
    era: '1976–present',
    tag: 'AI Infrastructure · Political Economy',
    blurb: 'Author of Atlas of AI. Maps what AI actually is: not algorithms but material infrastructure — mines, data centers, underpaid labor, behavioral data extraction. AI is a concentrating of power in few corporations, built on environmental and human cost invisible in the discourse of technological progress. Classification is always a political act; its harms fall on those already marginalized.',
  },
  gebru: {
    era: '1983–present',
    tag: 'AI Bias · Research Accountability',
    blurb: 'Co-author of "Gender Shades" (measured facial recognition failures on dark-skinned faces) and "Stochastic Parrots" (large language models reproduce bias in fluent prose that masks it). Founder of DAIR, an independent AI research institute, after her termination from Google. Champions data documentation standards and argues present-tense AI harms — in welfare, policing, hiring — are more urgent than speculative AGI risks.',
  },
  benjamin: {
    era: '1975–present',
    tag: 'New Jim Code · Abolitionist Futures',
    blurb: 'Originated the "New Jim Code": algorithmic systems claim formal neutrality the way Jim Crow claimed separate-but-equal, while systematically reproducing racial hierarchy. AI discrimination is harder to contest than human discrimination because it presents itself as mathematical fact. Pairs critique with construction: abolitionist practice requires imagining and building just alternatives, not only dismantling unjust ones.',
  },
  zuboff: {
    era: '1951–present',
    tag: 'Surveillance Capitalism · Epistemic Sovereignty',
    blurb: 'Named and theorized surveillance capitalism: a new economic logic that claims human experience as raw material for behavioral prediction products. The key innovation is behavioral surplus — data extracted beyond service improvement and sold to those who want to influence behavior. Threatens epistemic sovereignty — the individual\'s right to determine the meaning of her own experience — by preemptively predicting and shaping it.',
  },
};

function openWhoIsWho() {
  // Remove any existing instance
  const existing = document.getElementById('who-is-who-overlay');
  if (existing) { existing.remove(); return; }

  const overlay = document.createElement('div');
  overlay.id = 'who-is-who-overlay';
  overlay.className = 'who-overlay';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Philosopher reference guide');

  const timelineKeys = Object.keys(PHILOSOPHERS).filter(k => !(SECTION_PHILOSOPHERS.standby || []).includes(k));
  const standbyKeys = SECTION_PHILOSOPHERS.standby || [];

  function renderGroup(keys, groupLabel) {
    return `
      <div class="who-group-label">${groupLabel}</div>
      <div class="who-grid">
        ${keys.map(key => {
          const p = PHILOSOPHERS[key];
          const b = PHILOSOPHER_BLURBS[key];
          if (!p || !b) return '';
          const accentVar = `--color-${key}`;
          return `
            <div class="who-card" style="--card-accent: var(${accentVar}, #8b6914);">
              <div class="who-card-header">
                <img src="${p.portrait}" alt="${p.name}" class="who-card-portrait" />
                <div class="who-card-meta">
                  <div class="who-card-name">${p.name}</div>
                  <div class="who-card-era">${b.era}</div>
                  <div class="who-card-tag">${b.tag}</div>
                </div>
              </div>
              <p class="who-card-blurb">${b.blurb}</p>
            </div>`;
        }).join('')}
      </div>`;
  }

  overlay.innerHTML = `
    <div class="who-panel" role="document">
      <div class="who-header">
        <h2 class="who-title">Philosopher Reference</h2>
        <button class="who-close" id="who-close" aria-label="Close">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
        </button>
      </div>
      <div class="who-body">
        ${renderGroup(timelineKeys, 'Timeline')}
        ${renderGroup(standbyKeys, 'Standby Pool')}
      </div>
    </div>
    <div class="who-backdrop" id="who-backdrop"></div>
  `;

  // Mount inside the debate overlay so z-index stacking works
  const debateEl = document.getElementById('debate-overlay') || document.body;
  debateEl.appendChild(overlay);

  requestAnimationFrame(() => overlay.classList.add('who-overlay--open'));

  overlay.querySelector('#who-close').addEventListener('click', closeWhoIsWho);
  overlay.querySelector('#who-backdrop').addEventListener('click', closeWhoIsWho);
  document.addEventListener('keydown', whoEscListener);
}

function closeWhoIsWho() {
  const overlay = document.getElementById('who-is-who-overlay');
  if (!overlay) return;
  overlay.classList.remove('who-overlay--open');
  overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
  document.removeEventListener('keydown', whoEscListener);
}

function whoEscListener(e) {
  if (e.key === 'Escape') closeWhoIsWho();
}
