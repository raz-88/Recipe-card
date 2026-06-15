(() => {
  "use strict";

  /* ============================================================
     INGREDIENTS: show/hide panel
     ============================================================ */

  const toggleBtn = document.getElementById("toggleIngredients");
  const ingredientsList = document.getElementById("ingredientsList");

  toggleBtn.addEventListener("click", () => {
    const isExpanded = ingredientsList.classList.toggle("is-expanded");
    toggleBtn.setAttribute("aria-expanded", String(isExpanded));
    toggleBtn.querySelector(".toggle-text").textContent = isExpanded
      ? "Hide ingredients"
      : "Show ingredients";
  });

  /* ============================================================
     INGREDIENTS: tap to "stamp" as measured
     ============================================================ */

  document.querySelectorAll(".ingredient-item").forEach((item) => {
    item.addEventListener("click", () => {
      item.classList.toggle("is-done");
    });
  });

  /* ============================================================
     OVEN DIAL — signature progress element
     ============================================================ */

  // Step labels mapped to the dial face, in cooking order.
  const DIAL_LABELS = ["PREP", "MIX", "BLEND", "BATTER", "BAKE", "COOL"];
  const DIAL_START_ANGLE = -100; // degrees from vertical (12 o'clock)
  const DIAL_END_ANGLE = 100;

  const dialTicksGroup = document.getElementById("dialTicks");
  const dialNeedle = document.getElementById("dialNeedle");
  const dialReadout = document.getElementById("dialReadout");
  const ovenDial = document.querySelector(".oven-dial");

  const polarPoint = (angleDeg, radius) => {
    const rad = (angleDeg * Math.PI) / 180;
    return {
      x: 100 + radius * Math.sin(rad),
      y: 100 - radius * Math.cos(rad),
    };
  };

  const tickAngles = DIAL_LABELS.map((_, i) => {
    const span = DIAL_END_ANGLE - DIAL_START_ANGLE;
    return DIAL_START_ANGLE + (span / (DIAL_LABELS.length - 1)) * i;
  });

  // Build tick marks + labels once on load.
  DIAL_LABELS.forEach((label, i) => {
    const angle = tickAngles[i];
    const inner = polarPoint(angle, 76);
    const outer = polarPoint(angle, 90);
    const textPos = polarPoint(angle, 62);

    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.classList.add("dial-tick");
    g.dataset.index = i;

    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    line.setAttribute("x1", inner.x);
    line.setAttribute("y1", inner.y);
    line.setAttribute("x2", outer.x);
    line.setAttribute("y2", outer.y);
    g.appendChild(line);

    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("x", textPos.x);
    text.setAttribute("y", textPos.y);
    text.textContent = label;
    g.appendChild(text);

    dialTicksGroup.appendChild(g);
  });

  const setDial = (stepIndex) => {
    const ticks = dialTicksGroup.querySelectorAll(".dial-tick");
    ticks.forEach((tick, i) => {
      tick.classList.toggle("tick-active", i === stepIndex);
    });

    if (stepIndex === null) {
      dialNeedle.style.transform = "rotate(0deg)";
      dialReadout.textContent = "Ready when you are";
      return;
    }

    const angle = tickAngles[stepIndex];
    dialNeedle.style.transform = `rotate(${angle}deg)`;
    dialReadout.textContent = DIAL_LABELS[stepIndex];
  };

  /* ============================================================
     CONFETTI — small celebration when the recipe is complete
     ============================================================ */

  const CONFETTI_COLORS = ["var(--cherry)", "var(--gold)", "var(--teal)", "var(--gold-soft)"];

  const launchConfetti = () => {
    for (let i = 0; i < 16; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti-piece";

      const angle = Math.random() * Math.PI * 2;
      const distance = 60 + Math.random() * 60;
      piece.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
      piece.style.setProperty("--dy", `${Math.sin(angle) * distance}px`);
      piece.style.setProperty("--rot", `${Math.random() * 360 - 180}deg`);
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      piece.style.animationDelay = `${Math.random() * 0.1}s`;

      ovenDial.appendChild(piece);
      piece.addEventListener("animationend", () => piece.remove());
    }
  };

  /* ============================================================
     COOKING MODE: step-through, progress bar, timer
     ============================================================ */

  const startBtn = document.getElementById("startCookingBtn");
  const prevBtn = document.getElementById("prevStepBtn");
  const nextBtn = document.getElementById("nextStepBtn");
  const progressTrack = document.getElementById("progressTrack");
  const progressFill = document.getElementById("progressFill");
  const timerEl = document.getElementById("timer");
  const timerValue = document.getElementById("timerValue");
  const steps = Array.from(document.querySelectorAll(".step"));

  const PREP_MINUTES = Number(document.getElementById("prepValue").textContent);
  const COOK_MINUTES = Number(document.getElementById("cookValue").textContent);
  const TOTAL_SECONDS = (PREP_MINUTES + COOK_MINUTES) * 60;

  let currentStep = -1;
  let cookingActive = false;
  let timerInterval = null;
  let secondsLeft = TOTAL_SECONDS;

  const formatTime = (totalSeconds) => {
    const m = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, "0");
    const s = Math.floor(totalSeconds % 60)
      .toString()
      .padStart(2, "0");
    return `${m}:${s}`;
  };

  const updateProgress = () => {
    const pct = ((currentStep + 1) / steps.length) * 100;
    progressFill.style.width = `${pct}%`;
  };

  const renderSteps = () => {
    steps.forEach((step, i) => {
      step.classList.remove("is-active", "is-done");
      if (i < currentStep) step.classList.add("is-done");
      if (i === currentStep) {
        step.classList.add("is-active");
        step.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    });
  };

  const updateNavButtons = () => {
    prevBtn.disabled = currentStep <= 0;
    nextBtn.disabled = currentStep >= steps.length - 1;
    nextBtn.textContent = currentStep >= steps.length - 1 ? "Done ✓" : "Next →";
  };

  const goToStep = (index) => {
    const target = Math.max(0, Math.min(index, steps.length - 1));
    const reachedEnd = target === steps.length - 1 && target !== currentStep;
    currentStep = target;
    renderSteps();
    updateProgress();
    updateNavButtons();
    setDial(currentStep);

    if (reachedEnd) {
      launchConfetti();
    }
  };

  const startTimer = () => {
    clearInterval(timerInterval);
    secondsLeft = TOTAL_SECONDS;
    timerValue.textContent = formatTime(secondsLeft);
    timerEl.classList.remove("is-low");
    timerInterval = setInterval(() => {
      if (secondsLeft <= 0) {
        clearInterval(timerInterval);
        timerValue.textContent = "00:00";
        return;
      }
      secondsLeft -= 1;
      timerValue.textContent = formatTime(secondsLeft);
      timerEl.classList.toggle("is-low", secondsLeft <= 60);
    }, 1000);
  };

  const stopCooking = () => {
    cookingActive = false;
    currentStep = -1;
    clearInterval(timerInterval);

    steps.forEach((step) => step.classList.remove("is-active", "is-done"));
    progressFill.style.width = "0%";
    progressTrack.setAttribute("aria-hidden", "true");

    prevBtn.classList.add("is-hidden");
    nextBtn.classList.add("is-hidden");
    timerEl.classList.add("is-hidden", "is-low");

    startBtn.textContent = "Start Cooking";
    startBtn.classList.remove("is-active");

    ovenDial.classList.remove("is-cooking");
    setDial(null);
  };

  const beginCooking = () => {
    cookingActive = true;

    prevBtn.classList.remove("is-hidden");
    nextBtn.classList.remove("is-hidden");
    timerEl.classList.remove("is-hidden");
    progressTrack.removeAttribute("aria-hidden");

    startBtn.textContent = "Reset";
    startBtn.classList.add("is-active");

    ovenDial.classList.add("is-cooking");
    goToStep(0);
    startTimer();
  };

  startBtn.addEventListener("click", () => {
    if (cookingActive) {
      stopCooking();
    } else {
      beginCooking();
    }
  });

  prevBtn.addEventListener("click", () => goToStep(currentStep - 1));
  nextBtn.addEventListener("click", () => goToStep(currentStep + 1));

  // Initialize dial to its resting state.
  setDial(null);

  /* ============================================================
     PRINT
     ============================================================ */

  document.getElementById("printBtn").addEventListener("click", () => {
    window.print();
  });
})();