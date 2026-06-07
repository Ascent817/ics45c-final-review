/* ICS 45C Final Review - app logic */
const DATA = window.APP_DATA;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CONCEPTS = DATA.readings.checklist; // [{topic, detail}], 1-based concept n = index+1

/* course-phase grouping for the concept grid */
const PHASES = [
  { name: "Foundations", range: [1, 5] },
  { name: "Classes, memory & strings", range: [6, 11] },
  { name: "Data structures & inheritance", range: [12, 14] },
  { name: "Generic & robust C++", range: [15, 18] },
  { name: "The standard library & modern C++", range: [19, 23] },
];

/* ---------- helpers ---------- */
function allQuestions() {
  const out = [];
  for (const w of DATA.quiz.weeks)
    for (const q of w.questions) out.push({ ...q, week: w.week });
  return out;
}
function allReadings() {
  const out = [];
  for (const w of DATA.readings.weeks)
    for (const cat of w.categories)
      for (const it of cat.items) out.push({ ...it, week: w.week, cat: cat.name });
  return out;
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function answerText(a) { return (a.html && a.html.trim()) ? a.html : escapeHtml(a.text || ""); }
function escapeHtml(s) {
  return (s || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}
function correctAnswers(q) { return q.answers.filter(a => q.correct_answer_ids.includes(a.id)); }
function conceptStats(n) {
  return {
    readings: allReadings().filter(r => r.concepts.includes(n)),
    questions: allQuestions().filter(q => q.concepts.includes(n)),
  };
}
function poolFor(scope) {
  if (scope === "all") return allQuestions();
  if (scope[0] === "c") return allQuestions().filter(q => q.concepts.includes(+scope.slice(1)));
  if (scope[0] === "w") return allQuestions().filter(q => q.week === +scope.slice(1));
  return allQuestions().filter(q => q.week === +scope);
}
function derivedNote(q) {
  if (q.answer_source !== "derived") return "";
  const link = q.derived_source
    ? ` <a href="${q.derived_source}" target="_blank" rel="noopener">View the reading &nearr;</a>` : "";
  return `<div class="derived-tag"><span class="dlabel">Derived from the reading</span>${escapeHtml(q.derived_note || "")}${link}</div>`;
}
function readingLinkHTML(it) {
  const m = it.label.match(/^[^\s]+/);
  const sec = (m && /[\d.]/.test(m[0])) ? m[0] : "";
  const ttl = sec ? it.label.slice(sec.length).trim() : it.label;
  return `<a class="reading-link" href="${it.url}" target="_blank" rel="noopener">
    <span class="sec">${escapeHtml(sec)}</span>
    <span class="ttl">${it.video ? '<span class="vid-badge">VIDEO</span>' : ""}${escapeHtml(ttl || it.label)}${it.note ? ` <span class="note">- ${escapeHtml(it.note)}</span>` : ""}</span>
    <span class="wk">Wk ${it.week}</span>
    <span class="ext">&nearr;</span></a>`;
}

/* ---------- meta ---------- */
$("#metaSub").textContent = `${CONCEPTS.length} concepts · ${DATA.meta.total_questions} questions · ${DATA.meta.final}`;
$("#footFinal").textContent = `Final Exam - ${DATA.meta.final}`;

/* ---------- tabs ---------- */
function showView(name) {
  $$(".tab").forEach(x => x.classList.toggle("active", x.dataset.view === name));
  $$(".view").forEach(x => x.classList.toggle("active", x.id === "view-" + name));
  window.scrollTo(0, 0);
}
$$(".tab").forEach(t => t.addEventListener("click", () => showView(t.dataset.view)));

/* ===================================================================
   SPEC STRIP  (drafting title block)
=================================================================== */
function renderSpecStrip() {
  const cells = [
    ["concepts", CONCEPTS.length],
    ["readings", allReadings().length],
    ["questions", DATA.meta.total_questions],
  ];
  $("#specStrip").innerHTML = cells.map(([lbl, num]) =>
    `<div class="cell"><div class="num">${num}</div><div class="lbl">${lbl}</div></div>`).join("");
}

/* ===================================================================
   CONCEPTS  (grid -> detail)
=================================================================== */
function renderConceptGrid() {
  const host = $("#conceptGrid");
  host.innerHTML = PHASES.map(ph => {
    const cards = [];
    for (let n = ph.range[0]; n <= ph.range[1]; n++) {
      const c = CONCEPTS[n - 1]; if (!c) continue;
      const s = conceptStats(n);
      cards.push(`<button class="cc-card" data-concept="${n}">
        <span class="cc-num">${String(n).padStart(2, "0")}</span>
        <span class="cc-name">${escapeHtml(c.topic)}</span>
        <span class="cc-detail">${escapeHtml(c.detail)}</span>
        <span class="cc-meta"><span>${s.readings.length} reading${s.readings.length !== 1 ? "s" : ""}</span><span class="dot"></span><span>${s.questions.length} question${s.questions.length !== 1 ? "s" : ""}</span></span>
      </button>`);
    }
    return `<section class="cc-phase">
      <h3 class="cc-phase-head"><span class="cc-phase-range">${ph.range[0]}&ndash;${ph.range[1]}</span>${escapeHtml(ph.name)}</h3>
      <div class="cc-grid">${cards.join("")}</div>
    </section>`;
  }).join("");
  $$(".cc-card", host).forEach(card =>
    card.addEventListener("click", () => showConceptDetail(+card.dataset.concept)));
}

function reviewCardHTML(q, i) {
  const multi = q.type === "multiple_answers_question";
  return `<div class="rev-card" data-qid="${q.id}">
    <div class="rev-top"><span class="rev-idx">${i + 1}</span><span class="rev-kind">${multi ? "Select all" : "Multiple choice"} · Wk ${q.week}</span></div>
    <div class="rev-q">${q.text}</div>
    <div class="rev-opts">${q.answers.map(a =>
      `<div class="rev-opt" data-id="${a.id}"><span class="rev-box"></span><span>${answerText(a)}</span></div>`).join("")}</div>
    <button class="rev-show">Show answer</button>
  </div>`;
}

function showConceptDetail(n) {
  const c = CONCEPTS[n - 1];
  const s = conceptStats(n);
  $("#conceptIntro").classList.add("hidden");
  $("#conceptGrid").classList.add("hidden");
  const d = $("#conceptDetail");
  d.classList.remove("hidden");
  d.innerHTML = `
    <button class="cd-back" id="cdBack">&larr; All concepts</button>
    <div class="cd-head">
      <div class="cd-num">Concept ${n} of ${CONCEPTS.length}</div>
      <h2 class="cd-title">${escapeHtml(c.topic)}</h2>
      ${c.detail ? `<p class="cd-detail">${escapeHtml(c.detail)}</p>` : ""}
      ${s.questions.length ? `<button class="btn primary cd-practice">Practice ${s.questions.length} question${s.questions.length > 1 ? "s" : ""} &rarr;</button>` : ""}
    </div>
    <div class="cd-body">
      <div class="cd-section">
        <h3 class="cd-sec-head">Readings<span>${s.readings.length}</span></h3>
        ${s.readings.length ? s.readings.map(readingLinkHTML).join("") : '<p class="cd-empty">No readings are tagged to this concept.</p>'}
      </div>
      <div class="cd-section">
        <h3 class="cd-sec-head">Review questions<span>${s.questions.length}</span></h3>
        ${s.questions.length
          ? `<p class="cd-hint">Read each question, then reveal the answer. Want it scored instead? Use <strong>Practice</strong>.</p>
             ${s.questions.length > 6 ? `<button class="rev-toggle" id="revToggle">Show ${s.questions.length} review questions &#9662;</button>` : ""}
             <div class="rev-list${s.questions.length > 6 ? " hidden" : ""}" id="revList">${s.questions.map(reviewCardHTML).join("")}</div>`
          : '<p class="cd-empty">No reading-quiz questions cover this concept.</p>'}
      </div>
    </div>`;

  $("#cdBack").addEventListener("click", closeConceptDetail);
  const pb = $(".cd-practice", d);
  if (pb) pb.addEventListener("click", () => launchConceptQuiz(n));
  const rt = $("#revToggle", d);
  if (rt) rt.addEventListener("click", () => { $("#revList", d).classList.remove("hidden"); rt.remove(); });
  $$(".rev-show", d).forEach(btn => btn.addEventListener("click", () => {
    const card = btn.closest(".rev-card");
    const q = s.questions.find(x => x.id === +card.dataset.qid);
    const correct = new Set(q.correct_answer_ids);
    $$(".rev-opt", card).forEach(o => o.classList.toggle("correct", correct.has(+o.dataset.id)));
    const ans = correctAnswers(q).map(a => answerText(a)).join("<br>");
    btn.insertAdjacentHTML("afterend",
      `<div class="rev-ans"><span class="mk">&#10003;</span><span>${ans}</span></div>${derivedNote(q)}`);
    btn.remove();
  }));
  window.scrollTo(0, 0);
}
function closeConceptDetail() {
  $("#conceptDetail").classList.add("hidden");
  $("#conceptDetail").innerHTML = "";
  $("#conceptIntro").classList.remove("hidden");
  $("#conceptGrid").classList.remove("hidden");
  window.scrollTo(0, 0);
}
function launchConceptQuiz(n) {
  showView("quiz");
  $("#qzWeek").value = "c" + n;
  startQuiz();
}

/* ===================================================================
   BY WEEK
=================================================================== */
function renderTopics() {
  const host = $("#topicsList");
  host.innerHTML = DATA.readings.weeks.map(w => {
    const count = w.categories.reduce((n, c) => n + c.items.length, 0);
    const cats = w.categories.map(cat => `
      <div class="cat">
        <h4>${escapeHtml(cat.name)}</h4>
        ${cat.items.map(it => readingLinkHTML({ ...it, week: w.week })).join("")}
      </div>`).join("");
    return `<div class="week-block">
      <div class="week-head">
        <span class="week-num">Week ${w.week}</span>
        <h3>${escapeHtml(w.title)}</h3>
        <span class="count">${count} readings</span>
        <span class="caret">&#9656;</span>
      </div>
      <div class="week-body">${cats}</div>
    </div>`;
  }).join("");
  $$(".week-head", host).forEach(h =>
    h.addEventListener("click", () => h.parentElement.classList.toggle("open")));
  if ($(".week-block", host)) $(".week-block", host).classList.add("open");
}

/* ---------- scope selector ---------- */
function fillWeekSelect(sel) {
  const byWeek = DATA.quiz.weeks.map(w =>
    `<option value="w${w.week}">Week ${w.week} - ${w.question_count} questions</option>`).join("");
  const byConcept = CONCEPTS.map((c, i) => {
    const cnt = conceptStats(i + 1).questions.length;
    return cnt ? `<option value="c${i + 1}">${escapeHtml(c.topic)} - ${cnt} question${cnt > 1 ? "s" : ""}</option>` : "";
  }).join("");
  sel.innerHTML =
    `<option value="all">All weeks (${DATA.meta.total_questions} questions)</option>` +
    `<optgroup label="By week">${byWeek}</optgroup>` +
    `<optgroup label="By concept">${byConcept}</optgroup>`;
}

/* ===================================================================
   QUIZ
=================================================================== */
const QZ = { list: [], i: 0, score: 0, answered: 0, sel: new Set(), locked: false, missed: [] };
function startQuiz() {
  let pool = poolFor($("#qzWeek").value);
  if (!pool.length) return;
  if ($("#qzShuffle").checked) pool = shuffle(pool);
  Object.assign(QZ, { list: pool, i: 0, score: 0, answered: 0, sel: new Set(), locked: false, missed: [] });
  $("#qzResults").classList.add("hidden");
  $("#qzRunner").classList.remove("hidden");
  renderQuestion();
}
function renderQuestion() {
  const q = QZ.list[QZ.i];
  QZ.sel = new Set(); QZ.locked = false;
  const multi = q.type === "multiple_answers_question";
  $("#qzBar").style.width = `${(QZ.i / QZ.list.length) * 100}%`;
  $("#qzPos").textContent = `Question ${QZ.i + 1} / ${QZ.list.length} · Week ${q.week}`;
  $("#qzScore").textContent = `${QZ.score} correct of ${QZ.answered}`;
  $("#qzTag").textContent = multi ? "Select all that apply" : "Multiple choice";
  $("#qzQuestion").innerHTML = q.text;
  $("#qzAnswers").innerHTML = shuffle(q.answers).map(a =>
    `<div class="qz-opt ${multi ? "" : "radio"}" data-id="${a.id}">
       <span class="box">${multi ? "&#10003;" : "&#9679;"}</span><span class="lbl">${answerText(a)}</span></div>`).join("");
  $$("#qzAnswers .qz-opt").forEach(el => el.addEventListener("click", () => {
    if (QZ.locked) return;
    const id = +el.dataset.id;
    if (multi) {
      QZ.sel.has(id) ? QZ.sel.delete(id) : QZ.sel.add(id);
      el.classList.toggle("selected");
    } else {
      QZ.sel = new Set([id]);
      $$("#qzAnswers .qz-opt").forEach(x => x.classList.toggle("selected", x === el));
    }
  }));
  $("#qzFeedback").classList.add("hidden");
  $("#qzSubmit").classList.remove("hidden");
  $("#qzNext").classList.add("hidden");
  $("#qzSkip").classList.remove("hidden");
}
function submitAnswer() {
  const q = QZ.list[QZ.i];
  if (!QZ.sel.size) return;
  QZ.locked = true;
  $$("#qzAnswers .qz-opt").forEach(el => el.classList.add("locked"));
  const fb = $("#qzFeedback");
  fb.classList.remove("hidden", "good", "bad", "unknown");
  if (!q.correct_known) {
    fb.classList.add("unknown");
    fb.innerHTML = "The verified answer for this question isn&rsquo;t available - revisit the reading for this topic to confirm.";
    $$("#qzAnswers .qz-opt").forEach(el => { if (QZ.sel.has(+el.dataset.id)) el.classList.add("selected"); });
  } else {
    const correct = new Set(q.correct_answer_ids);
    $$("#qzAnswers .qz-opt").forEach(el => {
      const id = +el.dataset.id;
      if (correct.has(id)) el.classList.add("correct");
      else if (QZ.sel.has(id)) el.classList.add("wrong");
    });
    const isRight = QZ.sel.size === correct.size && [...QZ.sel].every(id => correct.has(id));
    QZ.answered++;
    if (isRight) { QZ.score++; fb.classList.add("good"); fb.innerHTML = "Correct." + derivedNote(q); }
    else {
      fb.classList.add("bad");
      const names = correctAnswers(q).map(a => `<strong>${answerText(a)}</strong>`).join(", ");
      fb.innerHTML = `Not quite. Correct answer: ${names}` + derivedNote(q);
      QZ.missed.push(q);
    }
  }
  $("#qzScore").textContent = `${QZ.score} correct of ${QZ.answered}`;
  $("#qzSubmit").classList.add("hidden");
  $("#qzSkip").classList.add("hidden");
  $("#qzNext").classList.remove("hidden");
}
function nextQuestion() { QZ.i++; QZ.i >= QZ.list.length ? finishQuiz() : renderQuestion(); }
function skipQuestion() { QZ.i++; QZ.i >= QZ.list.length ? finishQuiz() : renderQuestion(); }
function finishQuiz() {
  $("#qzRunner").classList.add("hidden");
  const pct = QZ.answered ? Math.round((QZ.score / QZ.answered) * 100) : 0;
  const cls = pct >= 85 ? "pass" : pct >= 65 ? "mid" : "low";
  const msg = pct >= 85 ? "Strong command of this material."
    : pct >= 65 ? "Solid - review the misses below." : "Worth another pass through the readings.";
  const r = $("#qzResults");
  r.classList.remove("hidden");
  r.innerHTML = `
    <div class="result-score ${cls}">${pct}%</div>
    <p class="result-sub">${QZ.score} of ${QZ.answered} correct &middot; ${msg}</p>
    ${QZ.missed.length ? `<div class="review-wrap">
      <div class="review-head">Review these ${QZ.missed.length}</div>
      ${QZ.missed.map(q => `<div class="review-item">
        <div class="rweek">Week ${q.week}</div>
        <div>${q.text}</div>
        <div class="ans"><span class="mk">&#10003;</span><span>${correctAnswers(q).map(a => answerText(a)).join("<br>")}</span></div>
        ${derivedNote(q)}
      </div>`).join("")}</div>` : ""}
    <div class="result-actions">
      <button class="btn primary" id="qzAgain">Try again</button>
      <button class="btn ghost" id="qzBackTop">Back to top</button>
    </div>`;
  $("#qzAgain").addEventListener("click", startQuiz);
  $("#qzBackTop").addEventListener("click", () => window.scrollTo(0, 0));
  window.scrollTo(0, 0);
}
$("#qzStart").addEventListener("click", startQuiz);
$("#qzSubmit").addEventListener("click", submitAnswer);
$("#qzNext").addEventListener("click", nextQuestion);
$("#qzSkip").addEventListener("click", skipQuestion);
document.addEventListener("keydown", e => {
  if (!$("#view-quiz").classList.contains("active") || $("#qzRunner").classList.contains("hidden")) return;
  if (e.code === "Enter") {
    e.preventDefault();
    if (!$("#qzSubmit").classList.contains("hidden")) submitAnswer();
    else if (!$("#qzNext").classList.contains("hidden")) nextQuestion();
  }
});

/* ---------- init ---------- */
renderSpecStrip();
renderConceptGrid();
renderTopics();
fillWeekSelect($("#qzWeek"));
