(function () {
  const INVITE_CONFIG = {
    coupleLabel: "Siddharth & Riya",
    weddingStartISO: "2027-11-19T14:00:00+05:30",
    autoScrollPxPerSec: 75,
    initialStartDelayMs: 2000,
    idleResumeDelayMs: 3000,
    storageKey: "sr_udaipur_rsvp_v1"
  };

  const gateOverlay = document.getElementById("gate-overlay");
  const gateFrame = document.getElementById("gate-frame");
  const openGateBtn = document.getElementById("open-gate-btn");
  const floatingControls = document.getElementById("floating-controls");
  const audioToggleBtn = document.getElementById("audio-toggle-btn");
  const audioIconOn = document.getElementById("audio-icon-on");
  const audioIconOff = document.getElementById("audio-icon-off");
  const toastEl = document.getElementById("toast-msg");

  let gateOpened = false;
  let autoScrollActive = false;
  let autoScrollRaf = null;
  let lastFrameTime = null;
  const prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ================= TOAST HELPER ================= */
  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  /* ================= AMBIENT WEB AUDIO SOUNDSCAPE ================= */
  let audioCtx = null;
  let masterGain = null;
  let chimeTimer = null;
  let audioMuted = false;

  function startAmbientAudio() {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
        masterGain.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 2.2);

        // Soft warm tanpura-inspired fifth drone (C3 + G3)
        [130.81, 196.00].forEach((freq) => {
          const osc = audioCtx.createOscillator();
          const g = audioCtx.createGain();
          osc.type = "sine";
          osc.frequency.value = freq;
          g.gain.value = 0.28;
          osc.connect(g);
          g.connect(masterGain);
          osc.start();
        });

        // Gentle santoor-like pentatonic chimes (Raag Bhupali: C D E G A)
        const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25];
        let step = 0;
        function playPluck() {
          if (!audioCtx || audioMuted || audioCtx.state !== "running") return;
          const now = audioCtx.currentTime;
          const osc = audioCtx.createOscillator();
          const env = audioCtx.createGain();
          osc.type = "triangle";
          const note = scale[(step * 2 + (step % 3)) % scale.length];
          step++;
          osc.frequency.setValueAtTime(note, now);
          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.24, now + 0.04);
          env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
          osc.connect(env);
          env.connect(masterGain);
          osc.start(now);
          osc.stop(now + 2.5);
        }
        playPluck();
        chimeTimer = setInterval(playPluck, 2600);
      } else if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    } catch (err) {
      // Audio gracefully ignored if blocked
    }
  }

  function toggleAudio() {
    audioMuted = !audioMuted;
    audioIconOn.style.display = audioMuted ? "none" : "block";
    audioIconOff.style.display = audioMuted ? "block" : "none";
    if (masterGain && audioCtx) {
      const target = audioMuted ? 0.0001 : 0.08;
      masterGain.gain.cancelScheduledValues(audioCtx.currentTime);
      masterGain.gain.exponentialRampToValueAtTime(target, audioCtx.currentTime + 0.35);
    } else if (!audioMuted) {
      startAmbientAudio();
    }
  }

  audioToggleBtn.addEventListener("click", toggleAudio);

  /* ================= CONTINUOUS AUTO-SCROLL (1.5x SPEED, 2s START, 3s IDLE RESUME) ================= */
  let idleResumeTimer = null;
  let isFormFocused = false;

  function stopAutoScroll() {
    autoScrollActive = false;
    if (autoScrollRaf) {
      cancelAnimationFrame(autoScrollRaf);
      autoScrollRaf = null;
    }
    lastFrameTime = null;
  }

  function autoScrollStep(ts) {
    if (!autoScrollActive) return;
    if (lastFrameTime === null) lastFrameTime = ts;
    const dt = Math.min((ts - lastFrameTime) / 1000, 0.1);
    lastFrameTime = ts;

    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= maxScroll - 2) {
      stopAutoScroll();
      return;
    }
    window.scrollBy(0, INVITE_CONFIG.autoScrollPxPerSec * dt);
    autoScrollRaf = requestAnimationFrame(autoScrollStep);
  }

  function startAutoScroll() {
    if (prefersReducedMotion || !gateOpened || isFormFocused) return;
    if (autoScrollActive) return;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    if (window.scrollY >= maxScroll - 4) return;
    autoScrollActive = true;
    lastFrameTime = null;
    autoScrollRaf = requestAnimationFrame(autoScrollStep);
  }

  function handleUserInterruption() {
    if (!gateOpened) return;
    stopAutoScroll();
    clearTimeout(idleResumeTimer);
    if (!isFormFocused) {
      idleResumeTimer = setTimeout(() => {
        startAutoScroll();
      }, INVITE_CONFIG.idleResumeDelayMs);
    }
  }

  // Pause on any manual scroll/touch/pointer interaction and auto-resume after 3s of idle
  ["wheel", "touchstart", "touchmove", "pointerdown", "keydown"].forEach((evt) => {
    window.addEventListener(evt, handleUserInterruption, { passive: true });
  });

  ["touchend", "pointerup"].forEach((evt) => {
    window.addEventListener(evt, () => {
      if (!gateOpened || isFormFocused) return;
      clearTimeout(idleResumeTimer);
      idleResumeTimer = setTimeout(() => {
        startAutoScroll();
      }, INVITE_CONFIG.idleResumeDelayMs);
    }, { passive: true });
  });

  document.querySelectorAll("input, select").forEach((el) => {
    el.addEventListener("focus", () => {
      isFormFocused = true;
      stopAutoScroll();
      clearTimeout(idleResumeTimer);
    });
    el.addEventListener("blur", () => {
      isFormFocused = false;
      clearTimeout(idleResumeTimer);
      idleResumeTimer = setTimeout(() => {
        startAutoScroll();
      }, INVITE_CONFIG.idleResumeDelayMs);
    });
  });

  /* ================= OPENING GATE SEQUENCE ================= */
  function openPalaceDoors() {
    if (gateOpened) return;
    gateOpened = true;
    document.body.classList.remove("gate-locked");
    gateOverlay.classList.add("opening");
    startAmbientAudio();

    // Reveal Slide 1 immediately at full brightness as doors begin to part
    document.getElementById("slide-hero").classList.add("in-view");
    setTimeout(() => {
      floatingControls.classList.add("visible");
    }, 1000);

    // Hide doors once open, then start 1.5x auto-scroll automatically after 2 seconds
    setTimeout(() => {
      gateOverlay.classList.add("opened");
      clearTimeout(idleResumeTimer);
      idleResumeTimer = setTimeout(() => {
        startAutoScroll();
      }, INVITE_CONFIG.initialStartDelayMs);
    }, 4200);
  }

  openGateBtn.addEventListener("click", openPalaceDoors);
  gateFrame.addEventListener("click", (e) => {
    if (e.target !== openGateBtn) openPalaceDoors();
  });

  /* ================= INTERSECTION OBSERVER REVEALS ================= */
  const slides = document.querySelectorAll(".slide");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in-view");
          }
        });
      },
      { threshold: 0.26 }
    );
    slides.forEach((s) => observer.observe(s));
  } else {
    slides.forEach((s) => s.classList.add("in-view"));
  }

  /* ================= SUBTLE PER-SLIDE AMBIENT PARTICLES ================= */
  function populateAmbient() {
    if (prefersReducedMotion) return;
    document.querySelectorAll(".slide[data-ambient]").forEach((slide) => {
      const type = slide.getAttribute("data-ambient");
      const layer = slide.querySelector(".ambient-layer");
      if (!layer) return;

      const count = type.includes("motes") ? 14 : 10;
      for (let i = 0; i < count; i++) {
        const el = document.createElement("span");
        const leftPct = (i * 9.3 + (i % 3) * 4.7) % 94 + 3;
        const delay = (i * 1.15) % 11;
        const dur = type.includes("motes") ? 9 + (i % 5) * 1.8 : 11 + (i % 5) * 2.1;
        const drift = ((i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 9)) + "px";

        el.style.left = leftPct + "%";
        el.style.animationDelay = "-" + delay + "s";
        el.style.animationDuration = dur + "s";
        el.style.setProperty("--drift", drift);

        if (type.includes("motes")) {
          el.className = "mote";
          const size = 3 + (i % 3) * 1.5;
          el.style.width = size + "px";
          el.style.height = size + "px";
          el.style.background = type === "gold-motes"
            ? "radial-gradient(circle, rgba(246, 224, 168, 0.9), rgba(230, 198, 130, 0))"
            : "radial-gradient(circle, rgba(250, 236, 210, 0.85), rgba(235, 206, 178, 0))";
        } else {
          el.className = "petal";
          const w = 7 + (i % 3) * 2.5;
          el.style.width = w + "px";
          el.style.height = (w * 0.65) + "px";
          if (type === "jasmine-petals") {
            el.style.background = "rgba(255, 253, 248, 0.88)";
          } else if (type === "marigold-petals") {
            el.style.background = i % 2 === 0 ? "rgba(247, 216, 134, 0.84)" : "rgba(246, 196, 146, 0.80)";
          } else {
            el.style.background = i % 2 === 0 ? "rgba(242, 198, 204, 0.78)" : "rgba(250, 224, 218, 0.82)";
          }
        }
        layer.appendChild(el);
      }
    });
  }
  populateAmbient();

  /* ================= LIVE COUNTDOWN ================= */
  const targetTime = new Date(INVITE_CONFIG.weddingStartISO).getTime();
  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMins = document.getElementById("cd-mins");
  const cdSecs = document.getElementById("cd-secs");

  function updateCountdown() {
    const diff = Math.max(0, targetTime - Date.now());
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    cdDays.textContent = String(days).padStart(2, "0");
    cdHours.textContent = String(hours).padStart(2, "0");
    cdMins.textContent = String(mins).padStart(2, "0");
    cdSecs.textContent = String(secs).padStart(2, "0");
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* ================= INTERACTIVE RSVP (LOCALSTORAGE SAFE) ================= */
  const rsvpForm = document.getElementById("rsvp-form");
  const guestNameInput = document.getElementById("guest-name");
  const guestCountSelect = document.getElementById("guest-count");
  const guestStatusSelect = document.getElementById("guest-status");
  const rsvpConfirmed = document.getElementById("rsvp-confirmed");
  const rsvpConfirmTitle = document.getElementById("rsvp-confirm-title");
  const rsvpConfirmDetail = document.getElementById("rsvp-confirm-detail");
  const rsvpEditBtn = document.getElementById("rsvp-edit-btn");

  function renderConfirmed(data) {
    rsvpForm.style.display = "none";
    rsvpConfirmed.style.display = "block";
    rsvpConfirmTitle.textContent = data.status === "Joyfully Attending"
      ? "We look forward to celebrating with you"
      : "Thank you for your warm blessings";
    rsvpConfirmDetail.textContent = `${data.name} · ${data.guests} ${data.guests === "1" ? "Guest" : "Guests"} (${data.status})`;
  }

  try {
    const saved = localStorage.getItem(INVITE_CONFIG.storageKey);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed && parsed.name) {
        guestNameInput.value = parsed.name;
        guestCountSelect.value = parsed.guests || "2";
        guestStatusSelect.value = parsed.status || "Joyfully Attending";
        renderConfirmed(parsed);
      }
    }
  } catch (e) {}

  rsvpForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = guestNameInput.value.trim();
    if (!name) {
      guestNameInput.focus();
      showToast("Please enter your name");
      return;
    }
    const record = {
      name,
      guests: guestCountSelect.value,
      status: guestStatusSelect.value
    };
    try {
      localStorage.setItem(INVITE_CONFIG.storageKey, JSON.stringify(record));
    } catch (err) {}
    renderConfirmed(record);
    showToast("RSVP saved");
  });

  rsvpEditBtn.addEventListener("click", () => {
    rsvpConfirmed.style.display = "none";
    rsvpForm.style.display = "block";
    guestNameInput.focus();
  });

  /* ================= SAVE TO CALENDAR (.ICS DOWNLOAD) ================= */
  document.getElementById("calendar-btn").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Siddharth and Riya Wedding//Taj Lake Palace Udaipur//EN",
      "BEGIN:VEVENT",
      "DTSTART:20271119T083000Z",
      "DTEND:20271121T180000Z",
      "SUMMARY:Siddharth & Riya Wedding Celebrations",
      "LOCATION:Taj Lake Palace, Pichola, Udaipur, Rajasthan 313001, India",
      "DESCRIPTION:Three days of wedding celebrations for Siddharth & Riya at Taj Lake Palace, Udaipur.",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");

    try {
      const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "Siddharth-and-Riya-Taj-Lake-Palace-Udaipur.ics";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast("Calendar invite downloaded");
    } catch (err) {
      showToast("19–21 Nov 2027 · Taj Lake Palace, Udaipur");
    }
  });
})();
