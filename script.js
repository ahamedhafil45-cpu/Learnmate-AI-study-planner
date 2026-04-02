/* ============================================
   LearnMate – AI Study Planner | script.js
   ============================================ */

// ── Theme ──────────────────────────────────────
const savedTheme = localStorage.getItem('lm_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('lm_theme', next);
  document.querySelectorAll('.theme-toggle i').forEach(i => {
    i.className = next === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  });
}
document.addEventListener('DOMContentLoaded', () => {
  const theme = document.documentElement.getAttribute('data-theme');
  document.querySelectorAll('.theme-toggle i').forEach(i => {
    i.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  });

  // Mobile menu
  const hamburger = document.querySelector('.hamburger');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      let menu = document.querySelector('.mobile-menu');
      if (!menu) {
        menu = document.createElement('div');
        menu.className = 'mobile-menu';
        const page = window.location.pathname.split('/').pop() || 'index.html';
        const links = [
          { href: 'index.html', label: 'Home' },
          { href: 'dashboard.html', label: 'Dashboard' },
          { href: 'planner.html', label: 'Study Planner' },
          { href: 'progress.html', label: 'Progress' },
          { href: 'login.html', label: 'Login' },
          { href: 'signup.html', label: 'Sign Up' },
        ];
        links.forEach(l => {
          const a = document.createElement('a');
          a.href = l.href; a.textContent = l.label;
          if (l.href === page) a.classList.add('active');
          menu.appendChild(a);
        });
        document.body.appendChild(menu);
      } else {
        menu.remove();
      }
    });
  }
});

// ── Toast notifications ─────────────────────────
let toastContainer = null;
function showToast(message, type = 'info', duration = 3500) {
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    document.body.appendChild(toastContainer);
  }
  const icons = { info: 'ℹ️', success: '✅', error: '❌', warning: '⚠️' };
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>${icons[type] || icons.info}</span><span>${message}</span>`;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('out');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}

// ── Auth helpers ────────────────────────────────
function getCurrentUser() {
  const u = localStorage.getItem('lm_current_user');
  return u ? JSON.parse(u) : null;
}
function requireAuth() {
  if (!getCurrentUser()) { window.location.href = 'login.html'; return false; }
  return true;
}
function updateNavForUser() {
  const user = getCurrentUser();
  const navActions = document.querySelector('.nav-actions');
  if (!navActions) return;
  if (user) {
    navActions.innerHTML = `
      <a href="dashboard.html" class="btn-ghost">Dashboard</a>
      <button class="theme-toggle" onclick="toggleTheme()"><i class="fas fa-moon"></i></button>
      <button class="btn-ghost" onclick="logout()"><i class="fas fa-sign-out-alt"></i> Logout</button>
    `;
  }
  const theme = document.documentElement.getAttribute('data-theme');
  document.querySelectorAll('.theme-toggle i').forEach(i => {
    i.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  });
}
function logout() {
  localStorage.removeItem('lm_current_user');
  showToast('Logged out successfully!', 'success');
  setTimeout(() => window.location.href = 'index.html', 800);
}

// ── Form validation ─────────────────────────────
function showError(id, msg) {
  const el = document.getElementById(id + '-error');
  if (el) { el.textContent = msg; el.style.display = msg ? 'block' : 'none'; }
}
function validateEmail(email) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email); }
function validatePassword(pw) { return pw.length >= 6; }

// ── AI Timetable Generator ──────────────────────
const SUBJECT_COLORS = [
  { bg: '#fde8df', text: '#c7411a' }, { bg: '#dce8f7', text: '#1e4d8c' },
  { bg: '#dcfce7', text: '#15803d' }, { bg: '#fef3c7', text: '#b45309' },
  { bg: '#f3e8ff', text: '#7c3aed' }, { bg: '#fce7f3', text: '#9d174d' },
  { bg: '#e0f2fe', text: '#0369a1' }, { bg: '#d1fae5', text: '#065f46' },
];

function generateTimetable(subjects, dailyHours, startDate, daysCount = 14) {
  // Sort subjects by priority weight
  const priorityWeight = { High: 3, Medium: 2, Low: 1 };
  const sorted = [...subjects].sort((a, b) =>
    (priorityWeight[b.priority] || 1) - (priorityWeight[a.priority] || 1)
  );

  const totalWeight = sorted.reduce((s, sub) => s + (priorityWeight[sub.priority] || 1), 0);

  // Calculate daily minutes per subject proportional to priority
  const sessionPlan = sorted.map(sub => ({
    ...sub,
    dailyMins: Math.round((priorityWeight[sub.priority] / totalWeight) * dailyHours * 60),
  }));

  // Generate schedule across days
  const schedule = [];
  const start = startDate ? new Date(startDate) : new Date();
  start.setHours(9, 0, 0, 0);

  for (let d = 0; d < daysCount; d++) {
    const day = new Date(start);
    day.setDate(start.getDate() + d);

    const sessions = [];
    let currentHour = 9;
    let currentMin = 0;

    // Shuffle subjects slightly for variety while keeping high priority first
    const todayPlan = d % 2 === 0 ? [...sessionPlan] : [...sessionPlan].reverse().slice(0, sessionPlan.length);

    for (const sub of todayPlan) {
      if (sub.dailyMins < 15) continue;
      const startH = currentHour, startM = currentMin;
      const endTotalMin = startH * 60 + startM + sub.dailyMins;
      const endH = Math.floor(endTotalMin / 60);
      const endM = endTotalMin % 60;

      if (endH >= 22) break; // Don't schedule past 10 PM

      sessions.push({
        subject: sub.name,
        priority: sub.priority,
        duration: sub.dailyMins,
        startTime: `${String(startH).padStart(2,'0')}:${String(startM).padStart(2,'0')}`,
        endTime: `${String(endH).padStart(2,'0')}:${String(endM).padStart(2,'0')}`,
      });

      // Add 15 min break between sessions
      const breakEnd = endTotalMin + 15;
      currentHour = Math.floor(breakEnd / 60);
      currentMin = breakEnd % 60;
    }

    schedule.push({
      date: day,
      dayLabel: day.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
      sessions,
      totalHours: (sessions.reduce((s, ses) => s + ses.duration, 0) / 60).toFixed(1),
    });
  }
  return schedule;
}

// ── Progress helpers ────────────────────────────
function getProgress() {
  const raw = localStorage.getItem('lm_progress');
  return raw ? JSON.parse(raw) : { tasks: [] };
}
function saveProgress(data) { localStorage.setItem('lm_progress', JSON.stringify(data)); }

// ── Motivational quotes ─────────────────────────
const QUOTES = [
  { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
  { text: "Education is the most powerful weapon which you can use to change the world.", author: "Nelson Mandela" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
  { text: "Study while others are sleeping; work while others are loafing.", author: "William A. Ward" },
  { text: "Learning is not attained by chance, it must be sought with ardor.", author: "Abigail Adams" },
  { text: "The more that you read, the more things you will know.", author: "Dr. Seuss" },
  { text: "An investment in knowledge pays the best interest.", author: "Benjamin Franklin" },
  { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
];
function getRandomQuote() { return QUOTES[Math.floor(Math.random() * QUOTES.length)]; }

// ── AI suggestion ───────────────────────────────
function getAISuggestion(subjects) {
  if (!subjects || !subjects.length) return "Add your subjects to get personalized AI suggestions!";
  const highPriority = subjects.filter(s => s.priority === 'High');
  const medPriority = subjects.filter(s => s.priority === 'Medium');
  if (highPriority.length > 0) {
    return `Focus more time on <strong>${highPriority[0].name}</strong> today — it's your highest priority subject. Consider a 2-hour deep study session before breaks.`;
  } else if (medPriority.length > 0) {
    return `Good progress! Try tackling <strong>${medPriority[0].name}</strong> first today while your energy is highest.`;
  }
  return `Start your session with <strong>${subjects[0].name}</strong> and take a 10-min break every 50 minutes for best results.`;
}

// Expose globally
window.toggleTheme = toggleTheme;
window.logout = logout;
window.showToast = showToast;
window.getCurrentUser = getCurrentUser;
window.requireAuth = requireAuth;
window.updateNavForUser = updateNavForUser;
window.generateTimetable = generateTimetable;
window.getProgress = getProgress;
window.saveProgress = saveProgress;
window.getRandomQuote = getRandomQuote;
window.getAISuggestion = getAISuggestion;
window.SUBJECT_COLORS = SUBJECT_COLORS;
window.validateEmail = validateEmail;
window.validatePassword = validatePassword;
window.showError = showError;
