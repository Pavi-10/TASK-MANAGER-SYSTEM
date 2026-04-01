// ════════════════════════════════════════════
//  HELPERS
// ════════════════════════════════════════════
const $ = id => document.getElementById(id);

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function today() {
  return new Date().toISOString().split('T')[0];
}

function nowTs() {
  return Date.now();
}

let toastT;
function toast(msg, err = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = 'toast sh' + (err ? ' er' : '');
  clearTimeout(toastT);
  toastT = setTimeout(() => el.className = 'toast', 3200);
}

function epw(id, btn) {
  const i = $(id);
  i.type = i.type === 'password' ? 'text' : 'password';
  btn.textContent = i.type === 'text' ? '🙈' : '👁';
}

// ════════════════════════════════════════════
//  STORAGE API — per-user isolated
// ════════════════════════════════════════════
function getUsers()        { return JSON.parse(localStorage.getItem('so_users') || '{}'); }
function saveUsers(u)      { localStorage.setItem('so_users', JSON.stringify(u)); }
function getTasks(uname)   { return JSON.parse(localStorage.getItem('so_tasks_' + uname) || '[]'); }
function saveTasks(uname, arr) { localStorage.setItem('so_tasks_' + uname, JSON.stringify(arr)); }
function getSession()      { try { return JSON.parse(localStorage.getItem('so_sess')); } catch { return null; } }
function setSession(u)     { localStorage.setItem('so_sess', JSON.stringify({ u, t: Date.now() })); }
function clearSession()    { localStorage.removeItem('so_sess'); }

// Simple non-crypto hash (demo purposes — no server)
function hash(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i);
  return (h >>> 0).toString(36);
}

function validatePw(pw) {
  if (pw.length < 6)         return 'Password must be at least 6 characters.';
  if (!/[A-Z]/.test(pw))    return 'Password must contain at least one uppercase letter.';
  if (!/[0-9]/.test(pw))    return 'Password must contain at least one number.';
  return null;
}

// ════════════════════════════════════════════
//  SEED DEMO DATA
// ════════════════════════════════════════════
(function seed() {
  const users = getUsers();
  const fmt = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().split('T')[0]; };
  const r = () => Math.random() > 0.45;

  if (!users.admin) {
    users.admin = {
      hash: hash('Admin@123'), fn: 'System', ln: 'Admin',
      email: 'admin@studyos.app', role: 'admin', createdAt: new Date().toISOString()
    };
  }

  const demos = [
    {
      u: 'alice', fn: 'Alice', ln: 'Chen', email: 'alice@school.edu',
      tasks: [
        { id: 1,  title: 'Calculus Assignment — Derivatives Ch.7',  subject: 'Mathematics',       priority: 'High',   due: fmt(1), notes: 'Focus on chain rule', completed: false, assigned: false },
        { id: 2,  title: 'Read "The Great Gatsby" Ch.5-7',          subject: 'English Literature', priority: 'Medium', due: fmt(2), notes: '',                 completed: false, assigned: false },
        { id: 3,  title: 'Chemistry Lab Report',                     subject: 'Chemistry',          priority: 'High',   due: fmt(0), notes: 'Include all observations', completed: r(), assigned: false },
        { id: 4,  title: 'WWI History Essay',                        subject: 'History',            priority: 'Medium', due: fmt(3), notes: '',                 completed: r(), assigned: false },
        { id: 5,  title: 'Python Linked List Project',               subject: 'Computer Science',   priority: 'Low',    due: fmt(5), notes: 'See lecture 12',   completed: r(), assigned: false },
      ]
    },
    {
      u: 'bob', fn: 'Bob', ln: 'Kumar', email: 'bob@school.edu',
      tasks: [
        { id: 10, title: 'Trigonometry Problem Set 4',  subject: 'Mathematics',       priority: 'High',   due: fmt(1), notes: '', completed: false, assigned: false },
        { id: 11, title: 'Physics — Optics Notes',      subject: 'Physics',            priority: 'Medium', due: fmt(2), notes: '', completed: r(),   assigned: false },
        { id: 12, title: 'Shakespeare Essay Draft',     subject: 'English Literature', priority: 'High',   due: fmt(0), notes: '', completed: false, assigned: false },
        { id: 13, title: 'Geography Map Assignment',    subject: 'Geography',          priority: 'Low',    due: fmt(4), notes: '', completed: r(),   assigned: false },
      ]
    },
    {
      u: 'charlie', fn: 'Charlie', ln: 'Martinez', email: 'charlie@school.edu',
      tasks: [
        { id: 20, title: 'Linear Algebra HW 3',            subject: 'Mathematics', priority: 'Medium', due: fmt(1), notes: '',                     completed: false, assigned: false },
        { id: 21, title: 'Biology — Cell Division Notes',  subject: 'Biology',     priority: 'High',   due: fmt(2), notes: '',                     completed: r(),   assigned: false },
        { id: 22, title: 'French Vocabulary Test Prep',    subject: 'French',      priority: 'Medium', due: fmt(3), notes: 'Study vocab list A-D', completed: r(),   assigned: false },
        { id: 23, title: 'Art Portfolio Review',           subject: 'Art',         priority: 'Low',    due: fmt(5), notes: '',                     completed: r(),   assigned: false },
      ]
    },
  ];

  demos.forEach(({ u, fn, ln, email, tasks }) => {
    if (!users[u]) {
      users[u] = { hash: hash('Pass@123'), fn, ln, email, role: 'student', createdAt: new Date().toISOString() };
      saveTasks(u, tasks.map(t => ({ ...t, createdAt: new Date().toISOString() })));
    }
  });

  saveUsers(users);
})();

// ════════════════════════════════════════════
//  AUTH UI
// ════════════════════════════════════════════
const ADMIN_SECRET = 'TASKMANAGER@PAVI';
let registerRole = 'student';

function pickRole(role) {
  registerRole = role;
  const stuEl = $('rp-stu'), admEl = $('rp-adm');
  if (role === 'student') {
    stuEl.style.border = '2px solid var(--accent)';
    stuEl.style.background = 'rgba(74,222,128,.08)';
    stuEl.querySelector('div:last-child').style.color = 'var(--accent)';
    admEl.style.border = '2px solid var(--gb)';
    admEl.style.background = 'transparent';
    admEl.querySelector('div:last-child').style.color = 'var(--t2)';
    $('fg-secret').style.display = 'none';
    $('reg-btn').textContent = 'Create Student Account →';
  } else {
    admEl.style.border = '2px solid var(--a3)';
    admEl.style.background = 'rgba(244,114,182,.08)';
    admEl.querySelector('div:last-child').style.color = 'var(--a3)';
    stuEl.style.border = '2px solid var(--gb)';
    stuEl.style.background = 'transparent';
    stuEl.querySelector('div:last-child').style.color = 'var(--t2)';
    $('fg-secret').style.display = 'block';
    $('reg-btn').textContent = 'Create Admin Account →';
  }
}

function switchTab(mode) {
  $('P-login').style.display = mode === 'login'    ? 'block' : 'none';
  $('P-reg').style.display   = mode === 'register' ? 'block' : 'none';
  $('tab-li').className  = 'auth-tab' + (mode === 'login'    ? ' on' : '');
  $('tab-reg').className = 'auth-tab' + (mode === 'register' ? ' on' : '');
}

function showA(id, msg, type = 'err') {
  const el = $(id);
  el.textContent = msg;
  el.className = 'alert-box ' + type + ' vis';
}

function hideA(id) { $(id).className = 'alert-box err'; }

function chkUser(inp) {
  const u = inp.value.trim().toLowerCase();
  const taken = !!getUsers()[u];
  $('r-u-err').className = 'ferr' + (taken && u ? ' vis' : '');
}

function chkStr(inp) {
  const v = inp.value;
  let s = 0;
  if (v.length >= 6)  s++;
  if (v.length >= 10) s++;
  if (/[A-Z]/.test(v))        s++;
  if (/[0-9]/.test(v))        s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  const cols = ['#f87171', '#f87171', '#fbbf24', '#4ade80', '#22d3ee'];
  const lbls = ['Too short', 'Weak', 'Fair', 'Strong', 'Very strong'];
  $('pwf').style.width      = (s / 5 * 100) + '%';
  $('pwf').style.background = cols[s - 1] || 'var(--bg3)';
  $('pwh').textContent      = s > 0 ? lbls[s - 1] : 'Enter a password';
}

function doLogin() {
  hideA('li-err');
  const uname = $('li-u').value.trim().toLowerCase();
  const pw    = $('li-p').value;
  if (!uname || !pw) { showA('li-err', 'Please fill in all fields.'); return; }
  const users = getUsers();
  const user  = users[uname];
  if (!user)               { showA('li-err', 'Account not found. Please register first.'); return; }
  if (user.hash !== hash(pw)) { showA('li-err', 'Incorrect password. Please try again.'); return; }
  setSession(uname);
  bootApp(uname, user);
}

function doRegister() {
  hideA('reg-err'); hideA('reg-ok');
  const fn    = $('r-fn').value.trim();
  const ln    = $('r-ln').value.trim();
  const uname = $('r-u').value.trim().toLowerCase();
  const email = $('r-em').value.trim();
  const pw    = $('r-p').value;
  const pw2   = $('r-p2').value;

  if (!fn || !ln || !uname || !email || !pw) { showA('reg-err', 'All fields are required.'); return; }
  if (!/^[a-z0-9_]{3,24}$/.test(uname))     { showA('reg-err', 'Username: 3–24 chars, letters/numbers/underscore only.'); return; }

  const users = getUsers();
  if (users[uname]) { showA('reg-err', 'Username already taken. Please choose another.'); return; }

  const pErr = validatePw(pw);
  if (pErr)       { showA('reg-err', pErr); return; }
  if (pw !== pw2) { showA('reg-err', 'Passwords do not match.'); return; }

  if (registerRole === 'admin') {
    const secret = $('r-secret').value.trim();
    if (!secret)              { showA('reg-err', 'Admin secret key is required.'); return; }
    if (secret !== ADMIN_SECRET) { showA('reg-err', 'Invalid admin secret key.'); return; }
  }

  users[uname] = { hash: hash(pw), fn, ln, email, role: registerRole, createdAt: new Date().toISOString() };
  saveUsers(users);
  const roleLabel = registerRole === 'admin' ? 'Admin' : 'Student';
  showA('reg-ok', `${roleLabel} account created! You can now sign in.`, 'ok');
  setTimeout(() => { switchTab('login'); $('li-u').value = uname; registerRole = 'student'; pickRole('student'); }, 1600);
}

function doLogout() {
  clearSession();
  currentUser = null; currentRole = null; myTasks = [];
  Object.values(charts).forEach(c => { try { c.destroy(); } catch {} });
  charts = {};
  $('app').style.display    = 'none';
  $('S-auth').style.display = 'flex';
  $('li-u').value = ''; $('li-p').value = '';
  switchTab('login');
}

// ════════════════════════════════════════════
//  APP STATE
// ════════════════════════════════════════════
let currentUser = null, currentRole = null, myTasks = [], charts = {};
let resetTargetUser = null;

// ════════════════════════════════════════════
//  BOOT
// ════════════════════════════════════════════
function bootApp(uname, userObj) {
  currentUser = uname; currentRole = userObj.role;
  myTasks = getTasks(uname);

  $('S-auth').style.display = 'none';
  $('app').style.display    = 'block';

  const isAdm    = currentRole === 'admin';
  const dispName = userObj.fn + ' ' + userObj.ln;
  const initials = (userObj.fn[0] || '?') + (userObj.ln[0] || '');

  const av = $('sb-av');
  av.textContent = initials.toUpperCase();
  av.className   = 'ava ' + (isAdm ? 'adm' : 'stu');
  $('sb-nm').textContent = dispName;

  const rl = $('sb-rl');
  rl.textContent = isAdm ? 'Administrator' : 'Student';
  rl.className   = 'uc-role ' + (isAdm ? 'a' : 's');

  $('nav-stu').style.display = isAdm ? 'none'  : 'block';
  $('nav-adm').style.display = isAdm ? 'block' : 'none';

  if (!isAdm) {
    const dd = new Date(); dd.setDate(dd.getDate() + 1);
    $('nt-due').value = dd.toISOString().split('T')[0];
    updateSubjectDatalist();
    const h = new Date().getHours();
    const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
    $('dash-greet').textContent = greet + ', ' + userObj.fn + '! 👋';
    nav('dashboard');
  } else {
    populateAdminFilters();
    nav('adm-students');
  }
}

// ════════════════════════════════════════════
//  NAVIGATION
// ════════════════════════════════════════════
function nav(page) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('on'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('on'));

  const pg = $('pg-' + page);
  if (pg) pg.classList.add('on');

  document.querySelectorAll('.nav-item').forEach(n => {
    if ((n.getAttribute('onclick') || '').includes("'" + page + "'")) n.classList.add('on');
  });

  if      (page === 'dashboard')    renderDash();
  else if (page === 'tasks')        renderTasks();
  else if (page === 'planner')      renderPlanner();
  else if (page === 'analytics')    renderAnalytics();
  else if (page === 'ai')           renderAI();
  else if (page === 'adm-students') renderAdmStudents();
  else if (page === 'adm-tasks')  { populateAdminFilters(); renderAdmTasks(); }
  else if (page === 'adm-assign')   renderAdmAssign();
  else if (page === 'adm-manage')   renderAdmManage();
  else if (page === 'adm-admins')   renderAdmAdmins();
}

// ════════════════════════════════════════════
//  SUBJECT HELPERS
// ════════════════════════════════════════════
function getMySubjects() {
  const subs = new Set(myTasks.map(t => t.subject).filter(Boolean));
  return [...subs];
}

function updateSubjectDatalist() {
  const subs = getMySubjects();
  const users = getUsers();
  Object.keys(users).forEach(u => {
    if (users[u].role === 'student') getTasks(u).forEach(t => { if (t.subject) subs.push(t.subject); });
  });
  const unique = [...new Set(subs)];
  ['nt-sub-list', 'sub-list'].forEach(lid => {
    const dl = $(lid);
    if (dl) dl.innerHTML = unique.map(s => `<option value="${esc(s)}">`).join('');
  });
  const tf = $('tf-sub');
  if (tf) {
    const myS = getMySubjects();
    tf.innerHTML = '<option value="">All Subjects</option>' +
      myS.map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
  }
}

function subjectColor(sub) {
  const palette = ['#60a5fa','#34d399','#f472b6','#fb923c','#a78bfa','#22d3ee','#fbbf24','#4ade80','#f87171','#818cf8'];
  let h = 0;
  for (let i = 0; i < sub.length; i++) h = (h * 31 + sub.charCodeAt(i)) & 0xffff;
  return palette[h % palette.length];
}

// ════════════════════════════════════════════
//  TASK HELPERS
// ════════════════════════════════════════════
function saveMyTasks() { saveTasks(currentUser, myTasks); }

function getScore() {
  if (!myTasks.length) return 0;
  const done = myTasks.filter(t => t.completed).length;
  const ov   = myTasks.filter(t => !t.completed && t.due && t.due < today()).length;
  return Math.max(0, Math.min(100, Math.round((done / myTasks.length) * 100) - ov * 5));
}

function taskHTML(t, compact = false, showOwner = false, ownerName = '') {
  const isOv     = !t.completed && t.due && t.due < today();
  const priClass = t.priority === 'High' ? 'hi' : t.priority === 'Low' ? 'lo' : 'med';
  const sc       = subjectColor(t.subject || 'Other');
  return `<div class="ti${t.completed ? ' done' : ''}${t.assigned ? ' assigned-badge' : ''}">
    <div class="tck" onclick="${showOwner ? '' : ('toggleTask(' + t.id + ')')}">
      ${t.completed ? '✓' : ''}
    </div>
    <div class="tinfo">
      <div class="ttl" title="${esc(t.title)}">${esc(t.title)}</div>
      <div class="tmeta">
        ${showOwner ? `<span class="tag" style="color:var(--a3)">👤 ${esc(ownerName)}</span>` : ''}
        <span class="tag" style="color:${sc};border-color:${sc}44;background:${sc}15">${esc(t.subject || '—')}</span>
        <span class="tag ${priClass}">${t.priority}</span>
        ${t.assigned ? '<span class="tag asgn">📤 Assigned by Admin</span>' : ''}
        ${t.notes    ? '<span class="tag">📝</span>' : ''}
      </div>
    </div>
    <div class="tdue${isOv ? ' ov' : ''}">📅 ${fmtDate(t.due)}${isOv ? ' ⚠' : ''}</div>
    ${!compact && !showOwner ? `<div class="tacts">
      ${!t.assigned ? `<button class="ibt del" onclick="deleteTask(${t.id})" title="Delete">🗑</button>` : ''}
    </div>` : ''}
  </div>`;
}

// ════════════════════════════════════════════
//  STUDENT: ADD / TOGGLE / DELETE
// ════════════════════════════════════════════
function openAddTask() {
  $('nt-title').value = '';
  $('nt-sub').value   = '';
  $('nt-notes').value = '';
  $('nt-pri').value   = 'Medium';
  updateSubjectDatalist();
  openM('M-task');
  setTimeout(() => $('nt-title').focus(), 120);
}

function addTask() {
  const title = $('nt-title').value.trim();
  const sub   = $('nt-sub').value.trim();
  if (!title) { toast('Please enter a task title.', true); return; }
  if (!sub)   { toast('Please enter a subject name.', true); return; }
  const t = {
    id:        Date.now(),
    title,
    subject:   sub,
    priority:  $('nt-pri').value,
    due:       $('nt-due').value,
    notes:     $('nt-notes').value.trim(),
    completed: false,
    assigned:  false,
    createdAt: new Date().toISOString()
  };
  myTasks.unshift(t);
  saveMyTasks();
  updateSubjectDatalist();
  closeM('M-task');
  toast('✅ Task added!');
  renderTasks(); renderDash();
}

function toggleTask(id) {
  const t = myTasks.find(x => x.id === id);
  if (t) { t.completed = !t.completed; saveMyTasks(); }
  renderTasks(); renderDash();
}

function deleteTask(id) {
  myTasks = myTasks.filter(x => x.id !== id);
  saveMyTasks();
  updateSubjectDatalist();
  toast('🗑 Task deleted');
  renderTasks(); renderDash();
}

// ════════════════════════════════════════════
//  STUDENT: DASHBOARD
// ════════════════════════════════════════════
function renderDash() {
  const td      = today();
  const total   = myTasks.length;
  const done    = myTasks.filter(t => t.completed).length;
  const pending = total - done;
  const ov      = myTasks.filter(t => !t.completed && t.due && t.due < td).length;

  $('dash-stats').innerHTML = `
    <div class="sc"><div class="sl">Total Tasks</div><div class="sv">${total}</div><div class="ss">all subjects</div></div>
    <div class="sc"><div class="sl">Completed</div><div class="sv" style="color:var(--accent)">${done}</div><div class="ss">great work!</div></div>
    <div class="sc"><div class="sl">Pending</div><div class="sv" style="color:var(--yellow)">${pending}</div><div class="ss">keep going</div></div>
    <div class="sc"><div class="sl">Overdue</div><div class="sv" style="color:var(--red)">${ov}</div><div class="ss">needs action</div></div>
  `;

  const pct = total ? Math.round((done / total) * 100) : 0;
  $('arc-pct').textContent               = pct + '%';
  $('arc-bar').style.width               = pct + '%';
  $('arc-s').style.strokeDashoffset      = 251 - (251 * pct / 100);

  const scoreLbls = [
    ['Getting Started', '#888'],
    ['Keep Going', 'var(--yellow)'],
    ['Good Progress', 'var(--a2)'],
    ['Almost There', 'var(--accent)'],
    ['Excellent!', 'var(--accent)']
  ];
  const sl = scoreLbls[Math.min(4, Math.floor(pct / 20))];
  $('arc-lbl').textContent   = sl[0];
  $('arc-lbl').style.color   = sl[1];

  const upcoming = myTasks
    .filter(t => !t.completed && t.due && t.due >= td)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 3);
  $('dash-upcoming').innerHTML = upcoming.length
    ? upcoming.map(t => taskHTML(t, true)).join('')
    : `<div class="empty"><div class="ei">🎉</div><p>No upcoming deadlines</p></div>`;

  const recent = myTasks.slice(0, 4);
  $('dash-recent').innerHTML = recent.length
    ? recent.map(t => taskHTML(t)).join('')
    : `<div class="empty"><div class="ei">📭</div><p>No tasks yet — add your first!</p></div>`;
}

// ════════════════════════════════════════════
//  STUDENT: TASKS PAGE
// ════════════════════════════════════════════
function renderTasks() {
  const q   = ($('tf-q')?.value  || '').toLowerCase();
  const sub =  $('tf-sub')?.value || '';
  const pri =  $('tf-pri')?.value || '';
  const st  =  $('tf-st')?.value  || '';

  const filtered = myTasks.filter(t => {
    const mq  = !q   || t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q);
    const ms  = !sub || t.subject   === sub;
    const mp  = !pri || t.priority  === pri;
    const mst = !st  || (st === 'done' ? t.completed : !t.completed);
    return mq && ms && mp && mst;
  });

  $('tasks-list').innerHTML = filtered.length
    ? filtered.map(t => taskHTML(t)).join('')
    : `<div class="empty"><div class="ei">🔍</div><p>No tasks match your filters</p></div>`;
}

// ════════════════════════════════════════════
//  STUDENT: PLANNER
// ════════════════════════════════════════════
function renderPlanner() {
  const td  = today();
  let html  = '';
  for (let i = 0; i < 7; i++) {
    const d    = new Date(); d.setDate(d.getDate() + i);
    const key  = d.toISOString().split('T')[0];
    const isToday = key === td;
    const dayTasks = myTasks.filter(t => t.due === key);
    const lbl  = d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    html += `<div style="margin-bottom:20px">
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
        <span style="font-family:'Syne',sans-serif;font-weight:700;font-size:14px${isToday ? ';color:var(--accent)' : ''}">${lbl}</span>
        ${isToday ? '<span class="badge green">Today</span>' : ''}
        <span class="badge blue">${dayTasks.length} task${dayTasks.length !== 1 ? 's' : ''}</span>
      </div>
      <div class="tl">${dayTasks.length
        ? dayTasks.map(t => taskHTML(t)).join('')
        : '<div style="padding:10px;color:var(--t3);font-size:13px">No tasks due</div>'
      }</div>
    </div>`;
  }
  $('planner-body').innerHTML = html;
}

// ════════════════════════════════════════════
//  STUDENT: ANALYTICS
// ════════════════════════════════════════════
function renderAnalytics() {
  const done  = myTasks.filter(t => t.completed).length;
  const total = myTasks.length;
  const pct   = total ? Math.round((done / total) * 100) : 0;
  const hDone = myTasks.filter(t => t.completed && t.priority === 'High').length;
  const subs  = [...new Set(myTasks.map(t => t.subject))];
  const avg   = subs.length ? Math.round(total / subs.length) : 0;

  $('a-stats').innerHTML = `
    <div class="sc"><div class="sl">Completion Rate</div><div class="sv">${pct}%</div></div>
    <div class="sc"><div class="sl">High Priority Done</div><div class="sv">${hDone}</div></div>
    <div class="sc"><div class="sl">Subjects Active</div><div class="sv">${subs.length}</div></div>
    <div class="sc"><div class="sl">Avg / Subject</div><div class="sv">${avg}</div></div>
  `;

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
  const gc     = isDark ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)';
  const tc     = isDark ? '#7a8599' : '#4a5568';
  Chart.defaults.color       = tc;
  Chart.defaults.borderColor = gc;

  dc('c-donut');
  charts['c-donut'] = new Chart($('ch-donut'), {
    type: 'doughnut',
    data: {
      labels: ['Completed', 'Pending'],
      datasets: [{ data: [done, total - done], backgroundColor: ['#4ade80', '#fbbf24'], borderWidth: 0, hoverOffset: 8 }]
    },
    options: { cutout: '72%', plugins: { legend: { position: 'bottom', labels: { padding: 18, usePointStyle: true } } }, maintainAspectRatio: false }
  });

  const subCts = {}, subDone = {};
  myTasks.forEach(t => {
    subCts[t.subject]  = (subCts[t.subject]  || 0) + 1;
    if (t.completed) subDone[t.subject] = (subDone[t.subject] || 0) + 1;
  });
  const subKeys = Object.keys(subCts);

  dc('c-bar');
  charts['c-bar'] = new Chart($('ch-bar'), {
    type: 'bar',
    data: {
      labels: subKeys,
      datasets: [
        { label: 'Total', data: subKeys.map(s => subCts[s]),   backgroundColor: subKeys.map(s => subjectColor(s) + '55'), borderRadius: 5 },
        { label: 'Done',  data: subKeys.map(s => subDone[s] || 0), backgroundColor: subKeys.map(s => subjectColor(s)),      borderRadius: 5 }
      ]
    },
    options: { plugins: { legend: { position: 'top', labels: { usePointStyle: true } } }, scales: { y: { ticks: { stepSize: 1 } } }, maintainAspectRatio: false }
  });

  const pCts = { High: 0, Medium: 0, Low: 0 };
  myTasks.forEach(t => pCts[t.priority]++);

  dc('c-polar');
  charts['c-polar'] = new Chart($('ch-polar'), {
    type: 'polarArea',
    data: {
      labels: ['High', 'Medium', 'Low'],
      datasets: [{ data: [pCts.High, pCts.Medium, pCts.Low], backgroundColor: ['rgba(248,113,113,.7)', 'rgba(251,191,36,.7)', 'rgba(74,222,128,.7)'], borderWidth: 0 }]
    },
    options: { plugins: { legend: { position: 'bottom', labels: { usePointStyle: true } } }, maintainAspectRatio: false }
  });

  const tlbls = [], tcnts = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(); d.setDate(d.getDate() + i);
    const k = d.toISOString().split('T')[0];
    tlbls.push(fmtDate(k));
    tcnts.push(myTasks.filter(t => t.due === k).length);
  }

  dc('c-line');
  charts['c-line'] = new Chart($('ch-line'), {
    type: 'line',
    data: {
      labels: tlbls,
      datasets: [{ label: 'Tasks Due', data: tcnts, borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,.1)', fill: true, tension: 0.4, pointRadius: 5, pointBackgroundColor: '#22d3ee' }]
    },
    options: { plugins: { legend: { display: false } }, scales: { y: { ticks: { stepSize: 1 } } }, maintainAspectRatio: false }
  });
}

function dc(k) {
  if (charts[k]) { try { charts[k].destroy(); } catch {} delete charts[k]; }
}

// ════════════════════════════════════════════
//  STUDENT: AI SUGGESTIONS
// ════════════════════════════════════════════
const SUGG_DB = [
  { ico: '⏰', col: '#fbbf24', msg: '<strong>Time-block your sessions.</strong> Use 45-minute focused blocks then 10-minute breaks (Pomodoro). This dramatically reduces burnout and improves retention.' },
  { ico: '📚', col: '#60a5fa', msg: '<strong>Tackle hardest tasks first.</strong> Start with your highest-priority item each morning while mental energy is at its peak.' },
  { ico: '🎯', col: '#f472b6', msg: '<strong>Break large tasks into steps.</strong> Split overwhelming tasks into 3–5 concrete actions. Momentum from small wins builds confidence.' },
  { ico: '📝', col: '#34d399', msg: '<strong>Weekly reflection habit.</strong> Every Sunday, spend 10 minutes reviewing completions and setting intentions for the week ahead.' },
  { ico: '🔋', col: '#a78bfa', msg: '<strong>Protect your energy, not just time.</strong> Study difficult subjects when your energy is highest; save easier tasks for low-energy periods.' },
  { ico: '🔗', col: '#fb923c', msg: '<strong>Connect cross-subject concepts.</strong> Actively look for patterns between subjects — this deepens long-term understanding significantly.' },
  { ico: '📊', col: '#22d3ee', msg: '<strong>Use spaced repetition.</strong> Review notes 1 day, 3 days, then 1 week after learning. This is proven to dramatically improve exam recall.' },
  { ico: '🌙', col: '#818cf8', msg: '<strong>Guard your sleep.</strong> Sleep consolidates memory. 7–9 hours nightly; avoid studying in the final 30 minutes before bed.' },
  { ico: '🏃', col: '#4ade80', msg: '<strong>Exercise before studying.</strong> Even 15 minutes of physical activity boosts focus, memory, and mood for 2–4 hours.' },
  { ico: '📵', col: '#f87171', msg: '<strong>Go phone-free during study blocks.</strong> Put your phone in another room — even its presence on the desk reduces cognitive capacity by 10%.' },
];

function renderAI() {
  const sc     = getScore();
  const ov     = myTasks.filter(t => !t.completed && t.due && t.due < today()).length;
  const hPend  = myTasks.filter(t => !t.completed && t.priority === 'High').length;

  $('ai-score').textContent               = sc;
  $('arc-big').style.strokeDashoffset     = 301 - (301 * sc / 100);

  const lbl  = sc >= 95 ? 'Academic Star ⭐' : sc >= 80 ? 'High Performer' : sc >= 60 ? 'Staying on Track' : sc >= 40 ? 'Good Progress' : sc >= 20 ? 'Building Momentum' : 'Just Starting';
  const desc = {
    0:  'Start adding and completing tasks to build your score!',
    20: "You're getting going! Try to finish pending tasks before their deadlines.",
    40: 'Nice progress! Focus on high-priority items to boost faster.',
    60: 'Well done! Stay consistent and watch the overdue count.',
    80: "Excellent habits! You're in the top tier of productive students.",
    95: "Outstanding! Keep inspiring others with your academic discipline."
  };
  $('ai-lbl').textContent  = lbl;
  $('ai-desc').textContent = [...Object.entries(desc)].reverse().find(([v]) => sc >= +v)?.[1] || desc[0];

  const pending = [...new Set(myTasks.filter(t => !t.completed).map(t => t.subject))];
  const ovSubs  = [...new Set(myTasks.filter(t => !t.completed && t.due && t.due < today()).map(t => t.subject))];

  $('ai-focus').innerHTML = pending.length
    ? pending.map(s =>
        `<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--gb)">
          <span style="font-size:13px;color:${subjectColor(s)}">${esc(s)}</span>
          <div style="display:flex;gap:7px">
            <span class="tag">${myTasks.filter(t => t.subject === s && !t.completed).length} pending</span>
            ${ovSubs.includes(s) ? '<span class="tag hi">Overdue!</span>' : ''}
          </div>
        </div>`).join('')
    : '<p style="color:var(--t3);font-size:13px">All caught up! 🎉</p>';

  let pool = [...SUGG_DB];
  if (ov > 0)   pool.unshift({ ico: '🚨', col: '#f87171', msg: `<strong>You have ${ov} overdue task${ov > 1 ? 's' : ''}.</strong> Address them now — late tasks compound stress and drag down your score. Block one hour today to catch up.` });
  if (hPend > 2) pool.unshift({ ico: '🔥', col: '#fb923c', msg: `<strong>${hPend} high-priority tasks are waiting.</strong> Don't let urgency stack up. Pick the two most critical and commit to finishing them tomorrow.` });
  if (sc >= 80)  pool.unshift({ ico: '🌟', col: '#fbbf24', msg: "<strong>You're in top form!</strong> Consider getting ahead on upcoming assignments or helping classmates to maintain your momentum." });

  const picks = pool.sort(() => Math.random() - 0.5).slice(0, 5);
  $('ai-recs').innerHTML = picks.map(s =>
    `<div class="sugc"><div class="sugi" style="background:${s.col}1a">${s.ico}</div><div class="sugt">${s.msg}</div></div>`
  ).join('');
}

// ════════════════════════════════════════════
//  ADMIN: STUDENTS PAGE
// ════════════════════════════════════════════
function renderAdmStudents() {
  const users   = getUsers();
  const stuKeys = Object.keys(users).filter(u => users[u].role === 'student');
  const td      = today();

  let totalTasks = 0, totalDone = 0, totalOv = 0;
  stuKeys.forEach(u => {
    const t = getTasks(u);
    totalTasks += t.length;
    totalDone  += t.filter(x => x.completed).length;
    totalOv    += t.filter(x => !x.completed && x.due && x.due < td).length;
  });

  $('adm-sum').innerHTML = `
    <div class="sc"><div class="sl">Students</div><div class="sv">${stuKeys.length}</div><div class="ss">registered</div></div>
    <div class="sc"><div class="sl">Total Tasks</div><div class="sv">${totalTasks}</div><div class="ss">across all</div></div>
    <div class="sc"><div class="sl">Completed</div><div class="sv" style="color:var(--accent)">${totalDone}</div><div class="ss">system-wide</div></div>
    <div class="sc"><div class="sl">Overdue</div><div class="sv" style="color:var(--red)">${totalOv}</div><div class="ss">need attention</div></div>
  `;

  $('adm-stu-list').innerHTML = stuKeys.length
    ? stuKeys.map(u => {
        const usr   = users[u];
        const tasks = getTasks(u);
        const done  = tasks.filter(t => t.completed).length;
        const pct   = tasks.length ? Math.round((done / tasks.length) * 100) : 0;
        const ov    = tasks.filter(t => !t.completed && t.due && t.due < td).length;
        return `<div class="stu-card">
          <div class="stu-left">
            <div class="ava stu">${(usr.fn[0] + usr.ln[0]).toUpperCase()}</div>
            <div>
              <div style="font-weight:600;font-size:14px">${esc(usr.fn + ' ' + usr.ln)}</div>
              <div class="stu-meta">@${esc(u)} · ${esc(usr.email)}</div>
              <div style="margin-top:5px;display:flex;gap:6px;flex-wrap:wrap">
                ${ov > 0 ? `<span class="badge red">⚠ ${ov} overdue</span>` : '<span class="badge green">✓ On track</span>'}
                <span class="badge blue">${pct}% done</span>
              </div>
            </div>
          </div>
          <div class="stu-stats">
            <div class="mstat"><div class="mv">${tasks.length}</div><div class="ml">Total</div></div>
            <div class="mstat"><div class="mv" style="color:var(--accent)">${done}</div><div class="ml">Done</div></div>
            <div class="mstat"><div class="mv" style="color:var(--yellow)">${tasks.length - done}</div><div class="ml">Pending</div></div>
          </div>
          <div style="display:flex;gap:7px;flex-wrap:wrap">
            <button class="btn sm blue" onclick="openStuDetail('${u}')">👁 View Tasks</button>
            <button class="btn sm pink" onclick="quickAssign('${u}')">📤 Assign Task</button>
          </div>
        </div>`;
      }).join('')
    : `<div class="empty"><div class="ei">👥</div><p>No students registered yet</p></div>`;
}

// ── Student Detail Modal ──
function openStuDetail(uname) {
  const users = getUsers();
  const usr   = users[uname];
  const tasks = getTasks(uname);
  const td    = today();
  const done  = tasks.filter(t => t.completed).length;
  const ov    = tasks.filter(t => !t.completed && t.due && t.due < td).length;
  const pct   = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  $('stu-dtit').textContent = `${usr.fn} ${usr.ln} — Task Details`;
  $('stu-dbody').innerHTML = `
    <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:18px">
      <div class="sc" style="flex:1;min-width:120px;padding:14px"><div class="sl">Total</div><div class="sv" style="font-size:22px">${tasks.length}</div></div>
      <div class="sc" style="flex:1;min-width:120px;padding:14px"><div class="sl">Done</div><div class="sv" style="font-size:22px;color:var(--accent)">${done}</div></div>
      <div class="sc" style="flex:1;min-width:120px;padding:14px"><div class="sl">Pending</div><div class="sv" style="font-size:22px;color:var(--yellow)">${tasks.length - done}</div></div>
      <div class="sc" style="flex:1;min-width:120px;padding:14px"><div class="sl">Overdue</div><div class="sv" style="font-size:22px;color:var(--red)">${ov}</div></div>
    </div>
    <div style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;margin-bottom:5px;font-size:13px"><span>Completion Rate</span><strong>${pct}%</strong></div>
      <div class="pb"><div class="pf" style="width:${pct}%"></div></div>
    </div>
    <div style="font-family:'Syne',sans-serif;font-weight:700;font-size:13px;margin-bottom:12px;color:var(--t2);text-transform:uppercase;letter-spacing:.06em">All Tasks</div>
    <div class="tl" style="max-height:400px;overflow-y:auto">
      ${tasks.length ? tasks.map(t => {
        const isOv  = !t.completed && t.due && t.due < td;
        const sc2   = subjectColor(t.subject || 'Other');
        const priC  = t.priority === 'High' ? 'hi' : t.priority === 'Low' ? 'lo' : 'med';
        return `<div class="ti${t.completed ? ' done' : ''}${t.assigned ? ' assigned-badge' : ''}">
          <div class="tck">${t.completed ? '✓' : ''}</div>
          <div class="tinfo">
            <div class="ttl">${esc(t.title)}</div>
            <div class="tmeta">
              <span class="tag" style="color:${sc2};border-color:${sc2}44;background:${sc2}15">${esc(t.subject || '—')}</span>
              <span class="tag ${priC}">${t.priority}</span>
              ${t.assigned ? '<span class="tag asgn">📤 Admin Assigned</span>' : ''}
            </div>
            ${t.notes ? `<div style="font-size:12px;color:var(--t2);margin-top:4px">📝 ${esc(t.notes)}</div>` : ''}
          </div>
          <div class="tdue${isOv ? ' ov' : ''}">📅 ${fmtDate(t.due)}${isOv ? ' ⚠' : ''}</div>
          <span class="badge ${t.completed ? 'green' : 'yellow'}" style="flex-shrink:0">${t.completed ? 'Done' : 'Pending'}</span>
        </div>`;
      }).join('') : `<div class="empty"><div class="ei">📭</div><p>No tasks yet</p></div>`}
    </div>
  `;
  openM('M-stu');
}

// ════════════════════════════════════════════
//  ADMIN: ALL TASKS
// ════════════════════════════════════════════
function populateAdminFilters() {
  const users   = getUsers();
  const stuKeys = Object.keys(users).filter(u => users[u].role === 'student');

  const afs = $('af-stu');
  if (afs) afs.innerHTML = '<option value="">All Students</option>' +
    stuKeys.map(u => `<option value="${u}">${esc(users[u].fn + ' ' + users[u].ln)}</option>`).join('');

  const allSubs = new Set();
  stuKeys.forEach(u => getTasks(u).forEach(t => { if (t.subject) allSubs.add(t.subject); }));
  const afSub = $('af-sub');
  if (afSub) afSub.innerHTML = '<option value="">All Subjects</option>' +
    [...allSubs].map(s => `<option value="${esc(s)}">${esc(s)}</option>`).join('');
}

function renderAdmTasks() {
  const users   = getUsers();
  const stuKeys = Object.keys(users).filter(u => users[u].role === 'student');
  const td      = today();
  const q     = ($('af-q')?.value   || '').toLowerCase();
  const fStu  =  $('af-stu')?.value || '';
  const fSub  =  $('af-sub')?.value || '';
  const fSt   =  $('af-st')?.value  || '';

  let rows = [];
  stuKeys.forEach(u => {
    if (fStu && u !== fStu) return;
    const usr = users[u];
    getTasks(u).forEach(t => {
      const mq  = !q    || t.title.toLowerCase().includes(q) || (t.subject || '').toLowerCase().includes(q) || usr.fn.toLowerCase().includes(q) || usr.ln.toLowerCase().includes(q);
      const ms  = !fSub || t.subject === fSub;
      const mst = !fSt  || (fSt === 'done' ? t.completed : !t.completed);
      if (mq && ms && mst) rows.push({ u, usr, t });
    });
  });

  $('adm-tasks-body').innerHTML = rows.length
    ? rows.map(({ u, usr, t }) => {
        const isOv = !t.completed && t.due && t.due < td;
        const sc2  = subjectColor(t.subject || 'Other');
        const priC = t.priority === 'High' ? 'hi' : t.priority === 'Low' ? 'lo' : 'med';
        return `<tr>
          <td><div style="display:flex;align-items:center;gap:8px">
            <div class="ava stu" style="width:28px;height:28px;font-size:11px;border-radius:7px">${(usr.fn[0] + usr.ln[0]).toUpperCase()}</div>
            <div><div style="font-weight:500">${esc(usr.fn + ' ' + usr.ln)}</div><div style="font-size:11px;color:var(--t2)">@${esc(u)}</div></div>
          </div></td>
          <td>
            <div style="max-width:260px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(t.title)}">${esc(t.title)}</div>
            ${t.notes ? `<div style="font-size:11px;color:var(--t2);margin-top:2px">📝 ${esc(t.notes.substring(0, 60))}${t.notes.length > 60 ? '…' : ''}</div>` : ''}
          </td>
          <td><span class="tag" style="color:${sc2};border-color:${sc2}44;background:${sc2}15">${esc(t.subject || '—')}</span></td>
          <td><span class="tag ${priC}">${t.priority}</span></td>
          <td style="${isOv ? 'color:var(--red)' : ''}">${fmtDate(t.due)}${isOv ? ' ⚠' : ''}</td>
          <td>${t.assigned ? '<span class="badge pink">Admin</span>' : '<span class="badge blue">Self</span>'}</td>
          <td><span class="badge ${t.completed ? 'green' : 'yellow'}">${t.completed ? '✓ Done' : 'Pending'}</span></td>
        </tr>`;
      }).join('')
    : `<tr><td colspan="7" style="text-align:center;padding:36px;color:var(--t3)">No tasks found</td></tr>`;
}

// ════════════════════════════════════════════
//  ADMIN: ASSIGN TASK
// ════════════════════════════════════════════
function renderAdmAssign() {
  const users   = getUsers();
  const stuKeys = Object.keys(users).filter(u => users[u].role === 'student');
  const sel     = $('as-stu');
  sel.innerHTML = '<option value="">— Select student —</option>' +
    stuKeys.map(u => `<option value="${u}">${esc(users[u].fn + ' ' + users[u].ln)} (@${esc(u)})</option>`).join('');
  const dd = new Date(); dd.setDate(dd.getDate() + 1);
  $('as-due').value = dd.toISOString().split('T')[0];
  updateSubjectDatalist();
}

function quickAssign(uname) {
  nav('adm-assign');
  setTimeout(() => { $('as-stu').value = uname; }, 100);
}

function adminAssignTask() {
  const uname = $('as-stu').value;
  const title = $('as-title').value.trim();
  const sub   = $('as-sub').value.trim();
  const due   = $('as-due').value;
  if (!uname) { toast('Please select a student.', true); return; }
  if (!title) { toast('Please enter a task title.', true); return; }
  if (!sub)   { toast('Please enter a subject name.', true); return; }
  if (!due)   { toast('Please set a due date.', true); return; }

  const users = getUsers();
  if (!users[uname]) { toast('Student not found.', true); return; }

  const stuTasks = getTasks(uname);
  const newTask  = {
    id:         Date.now(),
    title,
    subject:    sub,
    priority:   $('as-pri').value,
    due,
    notes:      $('as-notes').value.trim(),
    completed:  false,
    assigned:   true,
    assignedBy: 'admin',
    assignedAt: new Date().toISOString(),
    createdAt:  new Date().toISOString()
  };
  stuTasks.unshift(newTask);
  saveTasks(uname, stuTasks);

  toast(`✅ Task assigned to ${users[uname].fn} ${users[uname].ln}!`);
  $('as-title').value = '';
  $('as-sub').value   = '';
  $('as-notes').value = '';
  $('as-stu').value   = '';
}

// ════════════════════════════════════════════
//  ADMIN: MANAGE USERS
// ════════════════════════════════════════════
function renderAdmManage() {
  const users   = getUsers();
  const stuKeys = Object.keys(users).filter(u => users[u].role === 'student');

  $('manage-body').innerHTML = stuKeys.length
    ? `<table class="tbl">
        <thead><tr><th>Name</th><th>Username</th><th>Email</th><th>Joined</th><th>Tasks</th><th>Actions</th></tr></thead>
        <tbody>${stuKeys.map(u => {
          const usr    = users[u];
          const tc     = getTasks(u).length;
          const joined = new Date(usr.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          return `<tr>
            <td><div style="display:flex;align-items:center;gap:9px">
              <div class="ava stu" style="width:28px;height:28px;font-size:11px;border-radius:7px">${(usr.fn[0] + usr.ln[0]).toUpperCase()}</div>
              <span style="font-weight:500">${esc(usr.fn + ' ' + usr.ln)}</span>
            </div></td>
            <td><code style="color:var(--accent);font-family:monospace">@${esc(u)}</code></td>
            <td style="color:var(--t2)">${esc(usr.email)}</td>
            <td style="color:var(--t2)">${joined}</td>
            <td><span class="badge blue">${tc}</span></td>
            <td><div style="display:flex;gap:6px;flex-wrap:wrap">
              <button class="btn xs" onclick="openReset('${u}')">🔑 Reset PW</button>
              <button class="btn xs red" onclick="deleteStudent('${u}')">🗑 Delete</button>
            </div></td>
          </tr>`;
        }).join('')}</tbody>
      </table>`
    : `<div class="empty"><div class="ei">👥</div><p>No student accounts yet</p></div>`;
}

function openReset(uname) {
  resetTargetUser = uname;
  const users = getUsers();
  $('rst-nm').textContent   = users[uname].fn + ' ' + users[uname].ln + ' (@' + uname + ')';
  $('rst-p').value          = '';
  $('rst-p2').value         = '';
  $('rst-err').className    = 'alert-box err';
  openM('M-reset');
}

function doReset() {
  const pw  = $('rst-p').value;
  const pw2 = $('rst-p2').value;
  const err = validatePw(pw);
  if (err)        { $('rst-err').textContent = err;                        $('rst-err').className = 'alert-box err vis'; return; }
  if (pw !== pw2) { $('rst-err').textContent = 'Passwords do not match.';  $('rst-err').className = 'alert-box err vis'; return; }
  const users = getUsers();
  users[resetTargetUser].hash = hash(pw);
  saveUsers(users);
  closeM('M-reset');
  toast('🔑 Password reset successfully!');
}

function deleteStudent(uname) {
  if (!confirm(`Delete student "@${uname}" and all their tasks? This cannot be undone.`)) return;
  const users = getUsers();
  delete users[uname];
  saveUsers(users);
  localStorage.removeItem('so_tasks_' + uname);
  toast('🗑 Student deleted');
  renderAdmManage();
  renderAdmStudents();
}

function confirmClearAll() {
  if (!confirm('This will delete ALL student task data across every account. Student accounts remain. Continue?')) return;
  const users = getUsers();
  Object.keys(users).filter(u => users[u].role === 'student').forEach(u => localStorage.removeItem('so_tasks_' + u));
  toast('🗑 All student task data cleared');
  renderAdmManage();
}

// ════════════════════════════════════════════
//  ADMIN: ADMIN ACCOUNTS PAGE
// ════════════════════════════════════════════
function renderAdmAdmins() {
  const users   = getUsers();
  const admKeys = Object.keys(users).filter(u => users[u].role === 'admin');

  $('admins-body').innerHTML = admKeys.length
    ? `<table class="tbl">
        <thead>
          <tr><th>Name</th><th>Username</th><th>Email</th><th>Joined</th><th>Actions</th></tr>
        </thead>
        <tbody>
          ${admKeys.map(u => {
            const usr    = users[u];
            const isSelf = u === currentUser;
            const joined = new Date(usr.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
            return `<tr>
              <td><div style="display:flex;align-items:center;gap:9px">
                <div class="ava adm" style="width:32px;height:32px;font-size:12px;border-radius:9px">${(usr.fn[0] + usr.ln[0]).toUpperCase()}</div>
                <div>
                  <div style="font-weight:600">${esc(usr.fn + ' ' + usr.ln)}</div>
                  ${isSelf ? '<span class="badge pink" style="font-size:10px">You</span>' : ''}
                </div>
              </div></td>
              <td><code style="color:var(--a3);font-family:monospace">@${esc(u)}</code></td>
              <td style="color:var(--t2)">${esc(usr.email)}</td>
              <td style="color:var(--t2)">${joined}</td>
              <td><div style="display:flex;gap:6px;flex-wrap:wrap">
                <button class="btn xs" onclick="openReset('${u}')">🔑 Reset PW</button>
                ${!isSelf
                  ? `<button class="btn xs red" onclick="deleteAdmin('${u}')">🗑 Delete</button>`
                  : '<span style="font-size:12px;color:var(--t3);padding:5px 6px">Cannot delete self</span>'
                }
              </div></td>
            </tr>`;
          }).join('')}
        </tbody>
      </table>`
    : `<div class="empty"><div class="ei">👑</div><p>No admin accounts found</p></div>`;
}

function openAddAdmin() {
  $('aa-fn').value = ''; $('aa-ln').value = '';
  $('aa-u').value  = ''; $('aa-em').value = '';
  $('aa-p').value  = ''; $('aa-p2').value = '';
  $('aa-err').className = 'alert-box err';
  openM('M-addadmin');
  setTimeout(() => $('aa-fn').focus(), 120);
}

function doAddAdmin() {
  $('aa-err').className = 'alert-box err';
  const fn    = $('aa-fn').value.trim();
  const ln    = $('aa-ln').value.trim();
  const uname = $('aa-u').value.trim().toLowerCase();
  const email = $('aa-em').value.trim();
  const pw    = $('aa-p').value;
  const pw2   = $('aa-p2').value;

  if (!fn || !ln || !uname || !email || !pw) { $('aa-err').textContent = 'All fields are required.';                                            $('aa-err').className = 'alert-box err vis'; return; }
  if (!/^[a-z0-9_]{3,24}$/.test(uname))     { $('aa-err').textContent = 'Username: 3–24 chars, letters/numbers/underscore only.';             $('aa-err').className = 'alert-box err vis'; return; }

  const users = getUsers();
  if (users[uname]) { $('aa-err').textContent = 'Username already taken.'; $('aa-err').className = 'alert-box err vis'; return; }

  const pErr = validatePw(pw);
  if (pErr)       { $('aa-err').textContent = pErr;                       $('aa-err').className = 'alert-box err vis'; return; }
  if (pw !== pw2) { $('aa-err').textContent = 'Passwords do not match.'; $('aa-err').className = 'alert-box err vis'; return; }

  users[uname] = { hash: hash(pw), fn, ln, email, role: 'admin', createdAt: new Date().toISOString() };
  saveUsers(users);
  closeM('M-addadmin');
  toast(`👑 Admin @${uname} created!`);
  renderAdmAdmins();
}

function deleteAdmin(uname) {
  if (uname === currentUser) { toast('You cannot delete your own account.', true); return; }
  const users    = getUsers();
  const admCount = Object.keys(users).filter(u => users[u].role === 'admin').length;
  if (admCount <= 1) { toast('Cannot delete the last admin account.', true); return; }
  if (!confirm(`Delete admin "@${uname}"? This cannot be undone.`)) return;
  delete users[uname];
  saveUsers(users);
  toast('🗑 Admin account deleted');
  renderAdmAdmins();
}

// ════════════════════════════════════════════
//  MODAL HELPERS
// ════════════════════════════════════════════
function openM(id)          { $(id).classList.add('op'); }
function closeM(id)         { $(id).classList.remove('op'); }
function closeOv(e, id)     { if (e.target === e.currentTarget) closeM(id); }

// ════════════════════════════════════════════
//  THEME
// ════════════════════════════════════════════
function toggleTheme() {
  const h    = document.documentElement;
  const dark = h.getAttribute('data-theme') === 'dark';
  h.setAttribute('data-theme', dark ? 'light' : 'dark');
  localStorage.setItem('so_theme', dark ? 'light' : 'dark');
}

// ════════════════════════════════════════════
//  INIT — auto-resume session
// ════════════════════════════════════════════
(function init() {
  const t = localStorage.getItem('so_theme');
  if (t) document.documentElement.setAttribute('data-theme', t);

  const sess = getSession();
  if (sess) {
    const users = getUsers();
    const user  = users[sess.u];
    if (user) { bootApp(sess.u, user); return; }
  }

  $('S-auth').style.display = 'flex';
})();