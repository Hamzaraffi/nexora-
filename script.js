/* ── Config ──────────────────────────────────────────── */
const API_BASE = "http://localhost:5000/api";

/* ── DOM References ──────────────────────────────────── */
const revealTargets = document.querySelectorAll(".reveal");
const tiltCards = document.querySelectorAll(".tilt-card");
const parallaxTargets = document.querySelectorAll("[data-parallax]");
const blogForm = document.getElementById("blog-form");
const blogList = document.getElementById("blog-list");
const saveDraftBtn = document.getElementById("save-draft");
const loadDraftBtn = document.getElementById("load-draft");
const pageLoader = document.getElementById("page-loader");
const menuToggle = document.getElementById("menu-toggle");
const themeToggle = document.getElementById("theme-toggle");
const nav = document.querySelector(".nav");
const scrollProgress = document.getElementById("scroll-progress");
const counters = document.querySelectorAll(".counter");
const miniCharts = document.querySelectorAll(".mini-chart");
const caseTrack = document.getElementById("case-track");
const caseProgress = document.getElementById("case-progress");
const prevCase = document.getElementById("case-prev");
const nextCase = document.getElementById("case-next");
const caseSlides = document.querySelectorAll(".case-slide");
const heroCanvas = document.getElementById("hero-canvas");

const titleInput = document.getElementById("blog-title");
const categoryInput = document.getElementById("blog-category");
const contentInput = document.getElementById("blog-content");
let caseIndex = 0;

/* ── Page Loader ─────────────────────────────────────── */
window.addEventListener("load", () => {
  setTimeout(() => {
    pageLoader?.classList.add("hide");
  }, 850);
});

/* ── Theme ───────────────────────────────────────────── */
initTheme();

/* ── Scroll Progress ─────────────────────────────────── */
window.addEventListener("scroll", () => {
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
  if (scrollProgress) scrollProgress.style.width = `${progress}%`;
});

/* ── Reveal on Scroll ────────────────────────────────── */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("show");
        entry.target.classList.add("in-view");
      }
    });
  },
  { threshold: 0.16 }
);

revealTargets.forEach((target) => revealObserver.observe(target));

/* ── Parallax ────────────────────────────────────────── */
document.addEventListener("mousemove", (event) => {
  const x = event.clientX / window.innerWidth - 0.5;
  const y = event.clientY / window.innerHeight - 0.5;

  parallaxTargets.forEach((item) => {
    const depth = Number(item.dataset.parallax || 0.05);
    const moveX = x * 100 * depth;
    const moveY = y * 100 * depth;
    item.style.transform = `translate3d(${moveX}px, ${moveY}px, 0)`;
  });
});

/* ── Tilt Cards ──────────────────────────────────────── */
tiltCards.forEach((card) => attachTiltEffect(card));

/* ── Mobile Menu ─────────────────────────────────────── */
menuToggle?.addEventListener("click", () => {
  nav?.classList.toggle("open");
  menuToggle.textContent = nav?.classList.contains("open") ? "Close" : "Menu";
});

themeToggle?.addEventListener("click", () => {
  const current = document.body.dataset.theme === "light" ? "light" : "dark";
  const next = current === "light" ? "dark" : "light";
  applyTheme(next);
});

nav?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuToggle.textContent = "Menu";
  });
});

/* ── Counter Animation ───────────────────────────────── */
const counterObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      observer.unobserve(entry.target);
    });
  },
  { threshold: 0.5 }
);

counters.forEach((counter) => counterObserver.observe(counter));

/* ── Mini Charts ─────────────────────────────────────── */
miniCharts.forEach((chart) => renderMiniChart(chart));

/* ── Case Slider ─────────────────────────────────────── */
prevCase?.addEventListener("click", () => {
  caseIndex = Math.max(0, caseIndex - 1);
  updateCaseSlider();
});

nextCase?.addEventListener("click", () => {
  caseIndex = Math.min(caseSlides.length - 1, caseIndex + 1);
  updateCaseSlider();
});

updateCaseSlider();
initHeroCanvas();

/* ── Blog Form (local write section, if present) ─────── */
if (blogForm && blogList && titleInput && categoryInput && contentInput) {
  blogForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const title = titleInput.value.trim();
    const category = categoryInput.value.trim();
    const content = contentInput.value.trim();

    if (!title || !category || !content) return;

    const submitBtn = blogForm.querySelector("[type='submit']");
    const originalText = submitBtn?.textContent || "Post";
    if (submitBtn) {
      submitBtn.textContent = "Posting...";
      submitBtn.disabled = true;
    }

    try {
      const res = await fetch(`${API_BASE}/blogs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, category, content, published: true }),
      });

      if (!res.ok) throw new Error("Failed to post blog");

      blogForm.reset();
      await loadBlogs();
    } catch {
      // Fallback: add card locally if backend is offline
      const article = document.createElement("article");
      article.className = "card tilt-card reveal show";
      article.innerHTML = `
        <p class="tag">${category}</p>
        <h3>${title}</h3>
        <p class="muted">${content.slice(0, 130)}...</p>
      `;
      blogList.prepend(article);
      attachTiltEffect(article);
      blogForm.reset();
    } finally {
      if (submitBtn) {
        submitBtn.textContent = originalText;
        submitBtn.disabled = false;
      }
    }
  });
}

/* ── Load Blogs from API ─────────────────────────────── */
async function loadBlogs() {
  if (!blogList) return;

  // Show skeleton while loading
  blogList.innerHTML = `
    <div class="blog-loading">
      <div class="blog-skeleton"></div>
      <div class="blog-skeleton"></div>
    </div>
  `;

  try {
    const res = await fetch(`${API_BASE}/blogs?published=true`);
    if (!res.ok) throw new Error("Server error");
    const { data: blogs } = await res.json();

    blogList.innerHTML = "";

    if (!blogs || blogs.length === 0) {
      blogList.innerHTML = `
        <div class="blog-error">
          <span>📝</span>
          No blog posts yet. Be the first to publish!
        </div>
      `;
      return;
    }

    blogs.forEach((blog) => {
      const article = document.createElement("article");
      article.className = "card tilt-card reveal";
      article.innerHTML = `
        <p class="tag">${blog.category}</p>
        <h3>${blog.title}</h3>
        <p class="muted">${blog.content.slice(0, 130)}${blog.content.length > 130 ? "..." : ""}</p>
        <p class="muted" style="font-size:0.8rem;margin-top:10px;opacity:0.6">${new Date(blog.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}</p>
      `;
      blogList.appendChild(article);
      attachTiltEffect(article);
      revealObserver.observe(article);
      // Trigger reveal for already-visible items
      setTimeout(() => article.classList.add("show"), 50);
    });
  } catch {
    blogList.innerHTML = `
      <div class="blog-error">
        <span>⚠️</span>
        Could not load blogs. Make sure the backend is running on <strong>localhost:5000</strong>.
      </div>
    `;
  }
}

/* ── Contact Form → Formspree ────────────────────────── */
const FORMSPREE_URL = "https://formspree.io/f/xeenpvjw";

function initContactForm() {
  const form = document.getElementById("contact-form");
  const submitBtn = document.getElementById("contact-submit");
  const feedback = document.getElementById("contact-feedback");

  const nameInput = document.getElementById("contact-name");
  const emailInput = document.getElementById("contact-email");
  const phoneInput = document.getElementById("contact-phone");
  const messageInput = document.getElementById("contact-message");

  if (!form || !submitBtn || !feedback) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = nameInput?.value.trim() || "";
    const email = emailInput?.value.trim() || "";
    const phone = phoneInput?.value.trim() || "";
    const message = messageInput?.value.trim() || "";

    // Client-side validation
    if (!name || !email || !message) {
      showFeedback(feedback, "error", "⚠️ Please fill in all required fields.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFeedback(feedback, "error", "⚠️ Please enter a valid email address.");
      return;
    }

    // Loading state
    submitBtn.textContent = "Sending...";
    submitBtn.disabled = true;
    feedback.className = "form-feedback";
    feedback.textContent = "";

    try {
      const res = await fetch(FORMSPREE_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({ name, email, phone, message }),
      });

      const data = await res.json();

      if (!res.ok) {
        // Formspree returns { errors: [...] } on failure
        const errMsg = data.errors
          ? data.errors.map((e) => e.message).join(", ")
          : "Something went wrong. Please try again.";
        throw new Error(errMsg);
      }

      showFeedback(feedback, "success", "✅ Message sent! We'll get back to you within 24 hours.");
      form.reset();
    } catch (err) {
      showFeedback(
        feedback,
        "error",
        `❌ ${err.message || "Could not send message. Please try again later."}`
      );
    } finally {
      submitBtn.textContent = "Send Message";
      submitBtn.disabled = false;
    }
  });
}

function showFeedback(el, type, message) {
  el.className = `form-feedback ${type}`;
  el.textContent = message;
}

/* ── Init ────────────────────────────────────────────── */
loadBlogs();
initContactForm();

/* ── Helper Functions ────────────────────────────────── */
function attachTiltEffect(card) {
  card.addEventListener("mousemove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const midX = rect.width / 2;
    const midY = rect.height / 2;

    const rotateX = ((y - midY) / midY) * -8;
    const rotateY = ((x - midX) / midX) * 8;
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(6px)`;
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0)";
  });
}

function animateCounter(counterEl) {
  const target = Number(counterEl.dataset.target || 0);
  const duration = 1200;
  const start = performance.now();

  const step = (time) => {
    const elapsed = time - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    counterEl.textContent = Math.round(target * eased).toString();
    if (progress < 1) requestAnimationFrame(step);
  };

  requestAnimationFrame(step);
}

function renderMiniChart(container) {
  const raw = container.dataset.points || "";
  const points = raw.split(",").map((v) => Number(v.trim())).filter((v) => !Number.isNaN(v));
  if (!points.length) return;

  const max = Math.max(...points);
  const min = Math.min(...points);
  const width = 260;
  const height = 64;
  const step = width / (points.length - 1 || 1);
  const norm = (value) => {
    if (max === min) return height / 2;
    return height - ((value - min) / (max - min)) * (height - 10) - 5;
  };

  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${index * step},${norm(point)}`)
    .join(" ");

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" width="100%" height="100%" preserveAspectRatio="none">
      <path d="${path}" stroke="#76b9ff" stroke-width="2.2" fill="none" />
    </svg>
  `;
}

function updateCaseSlider() {
  if (!caseTrack || !caseProgress || !caseSlides.length) return;
  caseTrack.style.transform = `translateX(-${caseIndex * 100}%)`;
  const percent = ((caseIndex + 1) / caseSlides.length) * 100;
  caseProgress.style.width = `${percent}%`;
}

function initHeroCanvas() {
  if (!heroCanvas) return;

  const ctx = heroCanvas.getContext("2d");
  if (!ctx) return;

  const particles = Array.from({ length: 36 }, () => ({
    x: Math.random(),
    y: Math.random(),
    r: Math.random() * 2 + 1,
    vx: (Math.random() - 0.5) * 0.0012,
    vy: (Math.random() - 0.5) * 0.0012,
  }));

  const draw = () => {
    const w = heroCanvas.clientWidth;
    const h = heroCanvas.clientHeight;
    heroCanvas.width = w;
    heroCanvas.height = h;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "rgba(118, 185, 255, 0.65)";
    particles.forEach((p) => {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x <= 0 || p.x >= 1) p.vx *= -1;
      if (p.y <= 0 || p.y >= 1) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, p.r, 0, Math.PI * 2);
      ctx.fill();
    });

    for (let i = 0; i < particles.length; i += 1) {
      for (let j = i + 1; j < particles.length; j += 1) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 0.18) {
          ctx.strokeStyle = `rgba(171, 143, 255, ${0.22 - dist})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(particles[i].x * w, particles[i].y * h);
          ctx.lineTo(particles[j].x * w, particles[j].y * h);
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  };
  draw();
}

function initTheme() {
  const saved = localStorage.getItem("nexora_theme");
  if (saved === "light" || saved === "dark") {
    applyTheme(saved);
    return;
  }
  applyTheme("dark");
}

function applyTheme(theme) {
  document.body.dataset.theme = theme;
  localStorage.setItem("nexora_theme", theme);
  if (themeToggle) {
    themeToggle.textContent = theme === "light" ? "Dark" : "Light";
  }
}

/* ── Draft Save / Load ───────────────────────────────── */
if (saveDraftBtn && titleInput && categoryInput && contentInput) {
  saveDraftBtn.addEventListener("click", () => {
    const draft = {
      title: titleInput.value,
      category: categoryInput.value,
      content: contentInput.value,
    };
    localStorage.setItem("lumora_blog_draft", JSON.stringify(draft));
    saveDraftBtn.textContent = "Draft Saved";
    setTimeout(() => {
      saveDraftBtn.textContent = "Save Draft";
    }, 1200);
  });
}

if (loadDraftBtn && titleInput && categoryInput && contentInput) {
  loadDraftBtn.addEventListener("click", () => {
    const draft = localStorage.getItem("lumora_blog_draft");
    if (!draft) return;

    const { title, category, content } = JSON.parse(draft);
    titleInput.value = title || "";
    categoryInput.value = category || "";
    contentInput.value = content || "";

    loadDraftBtn.textContent = "Draft Loaded";
    setTimeout(() => {
      loadDraftBtn.textContent = "Load Draft";
    }, 1200);
  });
}
