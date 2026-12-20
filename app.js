(() => {
  "use strict";

  const USERNAME = "siddharthargoel2000";
  const ROTATION_MS = 22000;
  const slides = Array.from(document.querySelectorAll(".slide"));
  const screenButtons = Array.from(document.querySelectorAll("[data-screen]"));
  const clock = document.getElementById("ist-clock");
  const screenLabel = document.getElementById("screen-label");
  const rotationButton = document.getElementById("rotation-button");
  let activeIndex = 0;
  let rotationPaused = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let rotationTimer;

  function updateClock() {
    const now = new Date();
    clock.dateTime = now.toISOString();
    clock.textContent = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(now);
  }

  function indexForScreen(id) {
    return slides.findIndex((slide) => slide.id === id);
  }

  function updateRotationTimer() {
    window.clearTimeout(rotationTimer);
    if (!rotationPaused && !document.hidden) {
      rotationTimer = window.setTimeout(() => showSlide(activeIndex + 1), ROTATION_MS);
    }
    rotationButton.textContent = rotationPaused ? "▶" : "Ⅱ";
    rotationButton.setAttribute("aria-pressed", String(rotationPaused));
    rotationButton.setAttribute(
      "aria-label",
      rotationPaused ? "Resume automatic rotation" : "Pause automatic rotation",
    );
  }

  function showSlide(index) {
    activeIndex = (index + slides.length) % slides.length;
    slides.forEach((slide, position) => {
      slide.hidden = position !== activeIndex;
    });
    const activeSlide = slides[activeIndex];
    screenButtons.forEach((button) => {
      const current = button.dataset.screen === activeSlide.id;
      if (button.classList.contains("screen-dot") || button.parentElement?.classList.contains("screen-dots")) {
        button.setAttribute("aria-current", String(current));
      } else if (button.closest(".main-nav")) {
        if (current) button.setAttribute("aria-current", "page");
        else button.removeAttribute("aria-current");
      }
    });
    screenLabel.textContent = `${String(activeIndex + 1).padStart(2, "0")} / ${String(slides.length).padStart(2, "0")} · ${activeSlide.dataset.title.toUpperCase()}`;
    document.title = `${activeSlide.dataset.title} · SIA TV Mode`;
    window.history.replaceState(null, "", `#${activeSlide.id}`);
    updateRotationTimer();
  }

  screenButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      const index = indexForScreen(button.dataset.screen);
      if (index >= 0) {
        event.preventDefault();
        showSlide(index);
      }
    });
  });
  document.getElementById("previous-screen").addEventListener("click", () => showSlide(activeIndex - 1));
  document.getElementById("next-screen").addEventListener("click", () => showSlide(activeIndex + 1));
  rotationButton.addEventListener("click", () => {
    rotationPaused = !rotationPaused;
    updateRotationTimer();
  });
  document.getElementById("fullscreen-button").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      document.getElementById("fullscreen-button").setAttribute("aria-label", "Full-screen mode unavailable");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") showSlide(activeIndex + 1);
    if (event.key === "ArrowLeft") showSlide(activeIndex - 1);
    if (event.key.toLowerCase() === "f") document.getElementById("fullscreen-button").click();
  });
  document.addEventListener("visibilitychange", updateRotationTimer);
  window.addEventListener("hashchange", () => {
    const index = indexForScreen(window.location.hash.slice(1));
    if (index >= 0 && index !== activeIndex) showSlide(index);
  });

  function safeNumber(value) {
    return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
  }

  function hoursLabel(seconds) {
    const hours = seconds / 3600;
    return `${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 1 }).format(hours)} h`;
  }

  function makeBarRow(name, seconds, maximum) {
    const row = document.createElement("div");
    row.className = "bar-row";
    const label = document.createElement("span");
    label.textContent = name;
    const track = document.createElement("div");
    track.className = "bar-track";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("div");
    fill.className = "bar-fill";
    fill.style.width = `${maximum > 0 ? Math.min(100, (seconds / maximum) * 100) : 0}%`;
    track.append(fill);
    const value = document.createElement("span");
    value.className = "bar-value";
    value.textContent = hoursLabel(seconds);
    row.append(label, track, value);
    return row;
  }

  function renderSubjects(subjects) {
    const chart = document.getElementById("subject-chart");
    chart.replaceChildren();
    const safeSubjects = Array.isArray(subjects)
      ? subjects.filter((item) => item && typeof item.name === "string" && safeNumber(item.study_seconds) !== null)
      : [];
    if (!safeSubjects.length) {
      const empty = document.createElement("p");
      empty.className = "empty-chart";
      empty.textContent = "No subject totals in this snapshot.";
      chart.append(empty);
      return;
    }
    const maximum = Math.max(...safeSubjects.map((item) => item.study_seconds));
    safeSubjects.slice(0, 8).forEach((item) => chart.append(makeBarRow(item.name, item.study_seconds, maximum)));
  }

  function renderWeek(progress) {
    const chart = document.getElementById("weekly-chart");
    chart.replaceChildren();
    const days = progress && Array.isArray(progress.days) ? progress.days : [];
    if (days.length !== 7) {
      chart.classList.add("is-empty");
      const empty = document.createElement("p");
      empty.className = "empty-chart";
      empty.textContent = "No public weekly data yet.";
      chart.append(empty);
      return;
    }
    chart.classList.remove("is-empty");
    const safeDays = days.map((day) => ({
      weekday: typeof day.weekday === "string" ? day.weekday.slice(0, 3) : "?",
      date: typeof day.date === "string" ? day.date : "",
      seconds: safeNumber(day.study_seconds) ?? 0,
    }));
    const maximum = Math.max(1, ...safeDays.map((day) => day.seconds));
    safeDays.forEach((day) => {
      const item = document.createElement("div");
      item.className = "week-day";
      const track = document.createElement("div");
      track.className = "week-track";
      track.title = `${day.date}: ${hoursLabel(day.seconds)}`;
      const fill = document.createElement("div");
      fill.className = "week-fill";
      fill.style.height = `${Math.max(0, (day.seconds / maximum) * 100)}%`;
      track.append(fill);
      const label = document.createElement("span");
      label.textContent = day.weekday;
      item.append(track, label);
      chart.append(item);
    });
  }

  function formatUpdated(value) {
    if (typeof value !== "string") return null;
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return null;
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(parsed);
  }

  async function loadStats() {
    const status = document.getElementById("stats-status");
    try {
      const response = await fetch(`./stats.json?refresh=${Date.now()}`, {
        cache: "no-store",
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error("snapshot unavailable");
      const snapshot = await response.json();
      if (!snapshot || snapshot.schema_version !== 1 || snapshot.timezone !== "Asia/Kolkata") {
        throw new Error("unsupported snapshot");
      }
      if (!snapshot.summary) {
        status.textContent = "Awaiting the first local SIA startup.";
        document.getElementById("stats-updated").textContent =
          "No aggregate snapshot published yet. Start local SIA to publish the first sanitized update.";
        return;
      }
      const summary = snapshot.summary;
      const total = safeNumber(summary.total_study_seconds);
      const completed = safeNumber(summary.completed_topics);
      const topicTotal = safeNumber(summary.total_topics);
      const week = safeNumber(summary.week_study_seconds);
      const streak = safeNumber(summary.streak_days);
      if ([total, completed, topicTotal, week, streak].some((value) => value === null)) {
        throw new Error("invalid aggregate values");
      }
      document.getElementById("total-hours").textContent = hoursLabel(total);
      document.getElementById("topic-completion").textContent =
        `${completed}/${topicTotal} · ${safeNumber(summary.topic_completion_percent) ?? 0}%`;
      document.getElementById("topic-count").textContent = "topics meeting estimated study time";
      document.getElementById("week-hours").textContent = hoursLabel(week);
      document.getElementById("streak-days").textContent = `${streak} days`;
      renderSubjects(snapshot.subjects);
      renderWeek(snapshot.weekly_progress);
      const updated = formatUpdated(snapshot.last_updated);
      status.textContent = updated ? `Updated ${updated} · Asia/Kolkata` : "Published aggregate snapshot";
      document.getElementById("stats-updated").textContent =
        "Sanitized aggregate statistics only. No sessions, notes or personal study records are displayed.";
    } catch {
      status.textContent = "Public snapshot unavailable.";
      document.getElementById("stats-updated").textContent =
        "The public statistics file could not be loaded. The local SIA application is separate and unaffected.";
    }
  }

  function githubUrl(value) {
    try {
      const url = new URL(value);
      if (url.protocol === "https:" && url.hostname === "github.com" &&
          url.pathname.startsWith(`/${USERNAME}/`)) return url.href;
    } catch {
      return null;
    }
    return null;
  }

  function githubEntry(title, description, href) {
    const safeHref = githubUrl(href);
    if (!safeHref) return null;
    const link = document.createElement("a");
    link.className = "github-entry";
    link.href = safeHref;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const heading = document.createElement("strong");
    heading.textContent = title;
    const detail = document.createElement("span");
    detail.textContent = description;
    link.append(heading, detail);
    return link;
  }

  function showGithubEmpty(container, message) {
    const empty = document.createElement("p");
    empty.className = "github-empty";
    empty.textContent = message;
    container.replaceChildren(empty);
  }

  async function githubJson(path) {
    const response = await fetch(`https://api.github.com${path}`, {
      headers: { Accept: "application/vnd.github+json" },
      cache: "force-cache",
    });
    if (!response.ok) throw new Error("public GitHub data unavailable");
    return response.json();
  }

  async function loadGithubData() {
    const repoList = document.getElementById("repo-list");
    const eventList = document.getElementById("event-list");
    const results = await Promise.allSettled([
      githubJson(`/users/${USERNAME}/repos?type=owner&sort=updated&per_page=5`),
      githubJson(`/users/${USERNAME}/events/public?per_page=8`),
    ]);

    if (results[0].status === "fulfilled" && Array.isArray(results[0].value)) {
      const repositories = results[0].value.filter((repo) =>
        repo && repo.owner && repo.owner.login === USERNAME && !repo.fork &&
        typeof repo.html_url === "string"
      ).slice(0, 4);
      const entries = repositories.map((repo) => githubEntry(
        typeof repo.name === "string" ? repo.name : "Public repository",
        typeof repo.description === "string" ? repo.description : "Public project",
        repo.html_url,
      )).filter(Boolean);
      if (entries.length) repoList.replaceChildren(...entries);
      else showGithubEmpty(repoList, "No public repositories to show.");
    } else {
      showGithubEmpty(repoList, "Public repositories are temporarily unavailable.");
    }

    if (results[1].status === "fulfilled" && Array.isArray(results[1].value)) {
      const events = results[1].value.filter((event) =>
        event && event.repo && typeof event.repo.name === "string" &&
        /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(event.repo.name)
      ).slice(0, 3);
      const entries = events.map((event) => {
        const [owner, name] = event.repo.name.split("/");
        const kind = typeof event.type === "string" ? event.type.replace(/Event$/, "") : "Public activity";
        const time = typeof event.created_at === "string"
          ? new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium" }).format(new Date(event.created_at))
          : "Recent";
        return githubEntry(`${name} · ${kind}`, `Public event · ${time}`, `https://github.com/${owner}/${name}`);
      }).filter(Boolean);
      if (entries.length) eventList.replaceChildren(...entries);
      else showGithubEmpty(eventList, "No recent public events to show.");
    } else {
      showGithubEmpty(eventList, "Recent public events are temporarily unavailable.");
    }
  }

  updateClock();
  window.setInterval(updateClock, 1000);
  const requestedIndex = indexForScreen(window.location.hash.slice(1));
  showSlide(requestedIndex >= 0 ? requestedIndex : 0);
  loadStats();
  loadGithubData();
})();
