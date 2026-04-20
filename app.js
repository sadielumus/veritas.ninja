/* ============================================
   PHILOSOPHERS OF SCIENCE — Interactive LO
   App Logic
   ============================================ */

// ---- THEME TOGGLE ----
(function () {
  const toggle = document.querySelector('[data-theme-toggle]');
  const root = document.documentElement;
  let theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.setAttribute('data-theme', theme);

  function updateIcon() {
    if (!toggle) return;
    toggle.innerHTML = theme === 'dark'
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
           <circle cx="12" cy="12" r="5"/>
           <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
         </svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
           <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
         </svg>`;
    toggle.setAttribute('aria-label', `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`);
  }

  updateIcon();
  if (toggle) {
    toggle.addEventListener('click', () => {
      theme = theme === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', theme);
      updateIcon();
    });
  }
})();

// ---- SECTION NAVIGATION ----
const navBtns = document.querySelectorAll('.tl-btn');
const sections = document.querySelectorAll('.content-section');

function activateSection(target) {
  sections.forEach(s => {
    if (s.dataset.section === target) {
      s.classList.remove('hidden');
    } else {
      s.classList.add('hidden');
    }
  });
  navBtns.forEach(btn => {
    const isActive = btn.dataset.target === target;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    // Scroll active button into view within the nav strip
    if (isActive) {
      btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  });
  // Scroll to just below the timeline nav
  const nav = document.getElementById('timeline-nav');
  if (nav) {
    const navBottom = nav.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: navBottom - 80, behavior: 'smooth' });
  }
}

navBtns.forEach(btn => {
  btn.addEventListener('click', () => activateSection(btn.dataset.target));
});

// ---- DISCUSSION QUESTIONS DATA ----
const discussionData = {
  sections: [
        {
      heading: 'Before You Read',
      type: 'orienting',
      questions: [
            { type: 'Prior knowledge', text: 'When a supervisor tells you that an intervention is "evidence-based," what are they assuming about the nature of evidence? Where did that evidence come from, and what makes it trustworthy?' },
            { type: 'Prior knowledge', text: 'Have you ever trusted a causal claim that later turned out to be wrong or oversimplified? What made it seem reliable at the time, and what changed your assessment?' },
            { type: 'Prior knowledge', text: 'Think of a widely accepted practice in your field that has been revised or abandoned in the last twenty years. What kind of evidence changed, and why was the previous evidence not enough to prevent the error?' },
            { type: 'Stakes', text: 'If you were asked to explain to a client or student why a particular approach is credible, what would you point to? Is your answer a logical argument, an appeal to authority, or something else?' },
            { type: 'Stakes', text: 'What is the difference between saying "we know X" and saying "we have good reason to believe X"? Does that difference matter in your professional practice — and if not, why not?' },
      ]
    },
        {
      heading: 'Segment 1 — Bacon responds to Aristotle',
      type: 'segment',
      questions: [
            { type: 'Close reading', text: 'Bacon does not say that Aristotle is simply wrong about logic. He says that Aristotle\'s method is structurally limited. What exactly is the structural limitation Bacon is identifying, and how does his concept of the Idols support that argument?' },
            { type: 'Analysis', text: 'Aristotle replies that the "trained intellect" grasps first principles after sufficient experience. Bacon says this is insufficient without an external corrective procedure. Who has the better of this exchange, and why?' },
            { type: 'Professional transfer', text: 'Bacon\'s Idols are systematic distortions that affect even careful thinkers. In your own professional context, what might the Idol of the Tribe or the Idol of the Marketplace look like? Give a concrete example.' },
      ]
    },
        {
      heading: 'Segment 2 — Hume responds to Bacon',
      type: 'segment',
      questions: [
            { type: 'Close reading', text: 'Hume\'s argument has two distinct stages. What are they? Why is it important that he makes both moves rather than just one?' },
            { type: 'Analysis', text: 'Bacon\'s best reply is that nature\'s uniformity is "the best-attested fact we possess." Hume says this misses the point. Reconstruct Hume\'s objection in your own words, as precisely as you can.' },
            { type: 'Professional transfer', text: 'Many evidence-based practice models rely on meta-analyses and systematic reviews — large aggregations of past instances. Does Hume\'s argument undermine these, or does it apply in a more limited way? What would you say to a colleague who uses Hume to argue that evidence-based practice is philosophically unjustifiable?' },
      ]
    },
        {
      heading: 'Segment 3 — Kant responds to Hume',
      type: 'segment',
      questions: [
            { type: 'Close reading', text: 'Kant accepts one of Hume\'s key premises — that causal necessity is not found "in the objects." Why doesn\'t this acceptance defeat his position? What third possibility does he introduce?' },
            { type: 'Analysis', text: 'Hume charges that Kant\'s move "secures necessity at the price of contact with the world." Kant accepts the price. Is this a reasonable trade-off, or does it make the problem worse? What is actually at stake in this exchange?' },
            { type: 'Professional transfer', text: 'Kant argues that the categories of the understanding — including causality — are conditions of any possible experience, not derived from experience. What would it mean for a practitioner\'s professional training to function the same way: not simply adding knowledge, but shaping what counts as observable in the first place?' },
      ]
    },
        {
      heading: 'Segment 4 — Popper responds to Kant',
      type: 'segment',
      questions: [
        { type: 'Close reading', text: 'Popper argues that the logical asymmetry between verification and falsification resolves Hume's problem of induction — not by solving it but by dissolving it. What exactly does he mean? Why does falsification not require inductive reasoning the way verification does?' },
        { type: 'Analysis', text: 'Kant raises the Duhem point: when a prediction fails, logic alone does not determine which component of the theoretical web is responsible. Popper concedes this and supplements falsification with a normative appeal to scientific honesty. Is this a satisfying move? What does it reveal about the limits of purely logical accounts of science?' },
        { type: 'Professional transfer', text: 'Consider an intervention model or assessment tool used in your professional field. What would it mean to subject it to genuine falsification — to specify in advance what finding would count as a reason to abandon or substantially revise it? Is that standard currently applied?' },
      ]
    },
    {
      heading: 'Segment 5 — Kuhn responds to Popper',
      type: 'segment',
      questions: [
        { type: 'Close reading', text: 'Kuhn distinguishes between normal science and revolutionary science. What work does each concept do in his argument against Popper? Why does he think both are necessary for science to function?' },
        { type: 'Analysis', text: 'Popper charges that normal science is dogmatism. Kuhn replies that this confuses a normative ideal with a description of productive inquiry. Who has the stronger position — and does the answer depend on whether we are asking a descriptive or a normative question?' },
        { type: 'Professional transfer', text: 'Professional fields have paradigms too — dominant frameworks that shape what counts as a problem, a legitimate intervention, and a successful outcome. Think of one in your field. What would a "crisis" in that paradigm look like? Has one occurred in your professional lifetime?' },
      ]
    },
    {
      heading: 'Segment 6 — Lakatos responds to Kuhn',
      type: 'segment',
      questions: [
        { type: 'Close reading', text: 'Lakatos distinguishes the hard core from the protective belt of a research programme. What is the philosophical significance of this distinction? How does it explain why Popperian falsification does not operate at the level of individual anomalies without making science irrational?' },
        { type: 'Analysis', text: 'Kuhn charges that the progressive-degenerating distinction can only be applied in retrospect, making it a rationalization rather than a criterion. Lakatos accepts that the distinction is clearest in retrospect while defending its philosophical value. Is a retrospective criterion of rationality genuinely useful? What does it give us that a purely sociological account does not?' },
        { type: 'Professional transfer', text: 'Are there research programmes in your professional field that are currently being debated as "progressive" or "degenerating"? What evidence is cited on each side — and who has the standing to make that assessment?' },
      ]
    },
    {
      heading: 'Segment 7 — Feyerabend responds to Lakatos',
      type: 'segment',
      questions: [
        { type: 'Close reading', text: 'Feyerabend's central argument from the Galileo case is that Lakatos's rational reconstruction of that episode involves so much post-hoc adjustment as to become rationalization. Reconstruct his argument as precisely as you can. Does it succeed against Lakatos's specific response about novel predictions?' },
        { type: 'Analysis', text: 'Feyerabend argues that "anything goes" is not a counsel of despair but the honest acknowledgment that science is a human practice that exceeds its own formalizations. Is there a version of this claim that is genuinely useful — that preserves critical thinking without license for intellectual recklessness? What would it look like?' },
        { type: 'Professional transfer', text: 'Feyerabend's political argument is that the authority of science over public decision-making rests on power rather than epistemology. How does this argument bear on debates in your field about evidence hierarchies (randomized controlled trials at the apex, case studies at the base)? Is the hierarchy epistemological, political, or both?' },
      ]
    },
    {
      heading: 'Synthesis — After Reading the Full Arc',
      type: 'synthesis',
      questions: [
            { type: 'Synthesis', text: 'Across the four thinkers, the locus of certainty shifts: from the world\'s structure (Aristotle), to method (Bacon), to habit (Hume), to the constitutive subject (Kant). Which of these accounts strikes you as most honest about what scientific or professional knowledge actually is — and what does "most honest" mean to you when you ask that question?' },
            { type: 'Evaluation', text: 'Hume does not defeat science; he defeats a certain <em>account</em> of what makes science trustworthy. What account would you substitute? Does your answer depend on what the knowledge is being used for?' },
            { type: 'Transfer', text: 'Consider a body of research in your field that practitioners rely on confidently. Which of the four recurring tensions — reason vs. experience, certainty vs. fallibility, the individual knower vs. nature, or what method guarantees — is most alive in debates about that research? Give a specific example.' },
            { type: 'Synthesis', text: 'AI-assisted tools increasingly generate recommendations, predictions, and assessments in professional practice settings. Which thinker in this timeline offers the most useful conceptual vocabulary for interrogating what such tools "know" — and what they can never know?' },
        { type: 'Evaluation', text: 'Popper and Kuhn agree that science is not simply inductive confirmation — but they disagree about what it is instead. After reading both positions and their responses to each other, which account of scientific rationality do you find more convincing? What is at stake in your choice?' },
        { type: 'Transfer', text: 'Feyerabend argues for the "separation of science and state" on analogy with the separation of church and state. Evaluate this analogy. Where does it hold? Where does it break down? What would it mean in practice for your professional field?' },
        { type: 'Synthesis', text: 'Track one of the four recurring tensions — Reason vs. Experience, Certainty vs. Fallibility, the Individual Knower vs. Nature, or What Method Guarantees — across all eight thinkers. Write a paragraph that tells its story as a single continuous argument. What has been gained, and what remains unresolved, at the end of the arc?' },
      ]
    }
  ]
};

// ---- RENDER DISCUSSION PANEL ----
function renderDiscussion() {
  const body = document.getElementById('discussion-body');
  if (!body) return;

  let html = '';
  discussionData.sections.forEach(section => {
    html += `<div class="discussion-section-header">${section.heading}</div>`;
    html += `<div class="discussion-questions">`;
    section.questions.forEach(q => {
      html += `
        <div class="discussion-q">
          <span class="discussion-q-type">${q.type}</span>
          <p>${q.text}</p>
        </div>`;
    });
    html += `</div>`;
  });
  body.innerHTML = html;
}

renderDiscussion();

// ---- KEYBOARD NAVIGATION ----
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    // (drawers removed)
  }

  // Arrow key nav between segments
  if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const targets = ['profiles', 'seg1', 'seg2', 'seg3', 'profiles2', 'seg4', 'seg5', 'seg6', 'seg7', 'tensions'];
    const activeBtn = document.querySelector('.tl-btn.active');
    if (!activeBtn) return;
    const idx = targets.indexOf(activeBtn.dataset.target);
    const nextIdx = e.key === 'ArrowRight'
      ? Math.min(idx + 1, targets.length - 1)
      : Math.max(idx - 1, 0);
    activateSection(targets[nextIdx]);
  }
});

// ---- INTERSECTION OBSERVER for subtle entrance animation ----
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, { threshold: 0.08 });

function observeCards() {
  document.querySelectorAll('.profile-card, .context-block, .dialogue-turn, .tension-card').forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(12px)';
    el.style.transition = 'opacity 400ms ease, transform 400ms ease';
    observer.observe(el);
  });
}

// Run observer setup after initial render
requestAnimationFrame(() => {
  observeCards();
});

// Re-run when section changes
navBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    setTimeout(observeCards, 50);
  });
});
