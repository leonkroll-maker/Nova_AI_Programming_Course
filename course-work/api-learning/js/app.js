// API course app: lesson router, quizzes, progress and the "Try it live" widget.
(function () {
  "use strict";

  const BASE = "https://jsonplaceholder.typicode.com";
  const FINAL_MINUTES = 3;
  const STORE_KEY = "api-course-progress-v1";
  const lessons = window.COURSE.lessons;
  const $ = (sel) => document.querySelector(sel);

  // ---------- storage (always wrapped, may be unavailable) ----------
  let progress = { done: {}, final: null };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) progress = Object.assign(progress, JSON.parse(raw));
  } catch (e) { /* ignore */ }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* ignore */ }
  }

  // ---------- helpers ----------
  function el(tag, props, children) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v; // only used for trusted course content
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v);
    });
    (children || []).forEach((c) => n.append(c));
    return n;
  }

  // ---------- progress ----------
  function updateProgress() {
    const doneCount = lessons.filter((l) => progress.done[l.id]).length + (progress.final !== null ? 1 : 0);
    const total = lessons.length + 1;
    $("#progressBar").style.width = Math.round((doneCount / total) * 100) + "%";
    const left =
      lessons.filter((l) => !progress.done[l.id]).reduce((s, l) => s + l.minutes, 0) +
      (progress.final === null ? FINAL_MINUTES : 0);
    $("#progressText").textContent = left > 0 ? `${doneCount}/${total} done · ~${left} min left` : "Course complete";
  }

  // ---------- sidebar ----------
  function renderSidebar(current) {
    const nav = $("#sidebar");
    nav.replaceChildren();
    const item = (label, route, done, min) =>
      el("button", {
        class: "nav-item" + (current === route ? " active" : "") + (done ? " done" : ""),
        onclick: () => go(route)
      }, [
        el("span", { class: "dot" }, [done ? "✓" : ""]),
        el("span", {}, [label]),
        min ? el("span", { class: "min" }, [min + " min"]) : ""
      ]);
    nav.append(item("Start here", "start", false, 0));
    lessons.forEach((l, i) => nav.append(item(`${i + 1}. ${l.title}`, "l" + i, !!progress.done[l.id], l.minutes)));
    nav.append(item("Final quiz", "final", progress.final !== null, FINAL_MINUTES));
    nav.append(item("Key takeaways", "end", false, 0));
  }

  // ---------- quiz ----------
  function buildQuiz(questions, onAnswered) {
    let answered = 0, correct = 0;
    const wrap = el("div", { class: "quiz" });
    questions.forEach((q, qi) => {
      const box = el("div", { class: "q" });
      const fb = el("p", { class: "explain" });
      box.append(el("p", {}, [`${qi + 1}. ${q.q}`]));
      const buttons = q.options.map((text, oi) => {
        const b = el("button", { class: "opt", type: "button" }, [text]);
        b.addEventListener("click", () => {
          buttons.forEach((x, xi) => {
            x.disabled = true;
            if (xi === q.answer) x.classList.add("right");
          });
          if (oi !== q.answer) b.classList.add("wrong");
          else correct++;
          fb.textContent = (oi === q.answer ? "Correct! " : "Not quite. ") + q.explain;
          answered++;
          onAnswered(answered, questions.length, correct);
        });
        return b;
      });
      buttons.forEach((b) => box.append(b));
      box.append(fb);
      wrap.append(box);
    });
    return wrap;
  }

  // ---------- live widget ----------
  const SIM = {
    "GET /posts/1": [200, { userId: 1, id: 1, title: "sunt aut facere repellat provident occaecati excepturi optio reprehenderit", body: "quia et suscipit\nsuscipit recusandae consequuntur expedita et cum..." }],
    "GET /posts/9999": [404, {}],
    "GET /users/1": [200, { id: 1, name: "Leanne Graham", username: "Bret", email: "Sincere@april.biz", address: { street: "Kulas Light", city: "Gwenborough", zipcode: "92998-3874" }, company: { name: "Romaguera-Crona" } }],
    "GET /posts?userId=1": [200, [{ userId: 1, id: 1, title: "sunt aut facere..." }, { userId: 1, id: 2, title: "qui est esse" }, { userId: 1, id: 3, title: "ea molestias quasi..." }]]
  };

  function simulate(method, path, body) {
    const key = method + " " + path;
    if (SIM[key]) return { status: SIM[key][0], data: SIM[key][1] };
    if (method === "POST") {
      let parsed = {};
      try { parsed = JSON.parse(body || "{}"); } catch (e) { return { status: 400, data: { error: "Invalid JSON" } }; }
      return { status: 201, data: Object.assign({}, parsed, { id: 101 }) };
    }
    if (method === "DELETE") return { status: 200, data: {} };
    if (method === "PUT" || method === "PATCH") {
      try { return { status: 200, data: JSON.parse(body || "{}") }; }
      catch (e) { return { status: 400, data: { error: "Invalid JSON" } }; }
    }
    return { status: 200, data: { note: "Simulated response (no network)." } };
  }

  function buildLive(cfg) {
    const method = el("select", { "aria-label": "HTTP method" }, ["GET", "POST", "PUT", "PATCH", "DELETE"].map((m) => el("option", { value: m }, [m])));
    method.value = cfg.method;
    const path = el("input", { type: "text", value: cfg.path, "aria-label": "Path", spellcheck: "false" });
    const body = el("textarea", { "aria-label": "Request body (JSON)", placeholder: "JSON body (for POST, PUT, PATCH)" });
    body.value = cfg.body || "";
    const out = el("div", { class: "result" });
    const send = el("button", { class: "btn", type: "button" }, ["Send"]);

    const syncBody = () => { body.style.display = ["POST", "PUT", "PATCH"].includes(method.value) ? "block" : "none"; };
    method.addEventListener("change", syncBody);
    syncBody();

    send.addEventListener("click", async () => {
      send.disabled = true;
      out.replaceChildren(el("p", {}, ["Sending…"]));
      const m = method.value;
      let p = path.value.trim();
      if (!p.startsWith("/")) p = "/" + p;
      const hasBody = ["POST", "PUT", "PATCH"].includes(m);
      const started = performance.now();
      let status, headers = {}, data, simulated = false;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6000);
      try {
        const res = await fetch(BASE + p, {
          method: m,
          headers: hasBody ? { "Content-Type": "application/json; charset=UTF-8" } : {},
          body: hasBody ? body.value : undefined,
          signal: ctrl.signal
        });
        status = res.status;
        ["content-type", "cache-control", "x-ratelimit-limit", "x-ratelimit-remaining"].forEach((h) => {
          const v = res.headers.get(h);
          if (v) headers[h] = v;
        });
        const text = await res.text();
        try { data = JSON.parse(text); } catch (e) { data = text; }
      } catch (e) {
        simulated = true;
        const r = simulate(m, p, body.value);
        status = r.status; data = r.data;
        headers = { "content-type": "application/json (simulated)" };
      } finally {
        clearTimeout(timer);
      }
      const ms = Math.round(performance.now() - started);
      const cls = "s" + String(status)[0];
      out.replaceChildren(
        el("div", {}, [
          el("span", { class: "badge " + cls }, [String(status)]),
          simulated ? el("span", { class: "badge sim" }, ["offline: simulated"]) : "",
          el("span", { class: "stats" }, [`${ms} ms`])
        ]),
        el("pre", {}, [el("code", {}, [
          "Response headers\n" + JSON.stringify(headers, null, 2) + "\n\nResponse body\n" +
          (typeof data === "string" ? data : JSON.stringify(data, null, 2))
        ])])
      );
      send.disabled = false;
    });

    return el("div", { class: "live" }, [
      el("h3", {}, ["Try it live"]),
      el("p", { class: "meta" }, [`Free practice API: ${BASE} (no key needed; writes are fake and not saved).`]),
      el("div", { class: "row" }, [method, path, send]),
      body,
      out
    ]);
  }

  // ---------- views ----------
  function viewStart() {
    const total = lessons.reduce((s, l) => s + l.minutes, 0) + FINAL_MINUTES;
    return el("div", { class: "hero" }, [
      el("h2", {}, ["Learn the essentials of APIs"]),
      el("p", { class: "meta" }, [`${lessons.length} short lessons + final quiz · about ${total} minutes`]),
      el("p", {}, ["By the end you will know what an API is, how requests and responses work, what status codes mean, how to keep keys safe, and how APIs connect to AI models."]),
      el("ul", {}, [
        el("li", {}, ["Read each lesson, try the live requests, answer the quiz."]),
        el("li", {}, ["Your progress is saved in this browser."]),
        el("li", {}, ["Live requests go to a free practice API. If you are offline, responses are simulated."])
      ]),
      el("button", { class: "btn", onclick: () => go("l0") }, ["Start lesson 1"])
    ]);
  }

  function viewLesson(i) {
    const l = lessons[i];
    const root = el("div");
    root.append(el("h2", {}, [`${i + 1}. ${l.title}`]), el("div", { class: "meta" }, [`Lesson ${i + 1} of ${lessons.length} · ~${l.minutes} min`]));
    root.append(el("div", { html: l.html }));
    if (l.live) root.append(buildLive(l.live));
    const next = el("button", { class: "btn", onclick: () => go(i + 1 < lessons.length ? "l" + (i + 1) : "final") }, [i + 1 < lessons.length ? "Next lesson →" : "Go to final quiz →"]);
    const status = el("span", { class: "meta" }, [progress.done[l.id] ? "Lesson completed ✓" : "Answer the quiz to complete this lesson."]);
    root.append(el("h3", {}, ["Check your understanding"]));
    root.append(buildQuiz(l.quiz, (a, n) => {
      if (a === n) {
        progress.done[l.id] = true;
        save(); updateProgress(); renderSidebar("l" + i);
        status.textContent = "Lesson completed ✓";
      }
    }));
    root.append(el("div", { class: "nav-buttons" }, [
      el("button", { class: "btn secondary", onclick: () => go(i === 0 ? "start" : "l" + (i - 1)) }, ["← Back"]),
      status, next
    ]));
    return root;
  }

  function viewFinal() {
    const root = el("div");
    const qs = window.COURSE.finalQuiz;
    root.append(el("h2", {}, ["Final quiz"]), el("div", { class: "meta" }, [`${qs.length} questions mixing all lessons`]));
    const result = el("div", { class: "hero", style: "display:none;margin-top:20px" });
    root.append(buildQuiz(qs, (a, n, correct) => {
      if (a === n) {
        progress.final = correct; save(); updateProgress(); renderSidebar("final");
        result.style.display = "block";
        result.replaceChildren(
          el("div", { class: "score" }, [`${correct} / ${n}`]),
          el("p", {}, [correct >= 8 ? "Excellent. You know your API basics." : correct >= 6 ? "Good job. Review the lessons for the questions you missed." : "Worth another pass through the lessons. You can retake the quiz any time."]),
          el("button", { class: "btn secondary", onclick: render }, ["Retake quiz"]),
          el("button", { class: "btn", onclick: () => go("end") }, ["See key takeaways →"])
        );
      }
    }));
    root.append(result);
    if (progress.final !== null) root.append(el("p", { class: "meta" }, [`Previous score: ${progress.final} / ${qs.length}`]));
    return root;
  }

  function viewEnd() {
    return el("div", { class: "hero" }, [
      el("h2", {}, ["Key takeaways"]),
      el("ul", {}, window.COURSE.takeaways.map((t) => el("li", {}, [t]))),
      el("p", { class: "meta" }, ["Next step: pick a free API, call it with curl or fetch, and keep your key in a .env file."]),
      el("button", { class: "btn secondary", onclick: () => { progress = { done: {}, final: null }; save(); updateProgress(); go("start"); } }, ["Reset progress"])
    ]);
  }

  // ---------- router ----------
  function go(route) {
    location.hash = route;
  }
  function render() {
    const route = location.hash.slice(1) || "start";
    let view;
    if (/^l\d+$/.test(route) && lessons[+route.slice(1)]) view = viewLesson(+route.slice(1));
    else if (route === "final") view = viewFinal();
    else if (route === "end") view = viewEnd();
    else view = viewStart();
    $("#content").replaceChildren(view);
    renderSidebar(route);
    updateProgress();
    $("#sidebar").classList.remove("open");
    window.scrollTo(0, 0);
  }

  $("#menuBtn").addEventListener("click", () => $("#sidebar").classList.toggle("open"));
  window.addEventListener("hashchange", render);
  render();
})();
