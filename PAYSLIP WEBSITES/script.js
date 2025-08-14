// script.js - shared by index.html and dashboard.html
// All data in-memory (no localStorage)

// ---------- Shared helpers ----------
function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }
function safeNum(v){ return Number(v) || 0; }
function escapeHtml(s){ if (s==null) return ''; return String(s).replace(/[&<>"']/g, c=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

// ---------- Page detection ----------
const isLogin = !!document.querySelector('.login-page');
const isDashboard = !!document.querySelector('.main-area');

// ---------- Login page logic ----------
if (isLogin) {
  const loginBtn = $('#loginBtn');
  const forgotBtn = $('#forgotBtn');

  loginBtn.addEventListener('click', () => {
    const name = $('#loginName').value.trim();
    const pass = $('#loginPass').value.trim();
    if (!name || !pass) { alert('Enter username & password'); return; }
    // Redirect to dashboard (no auth server)
    window.location.href = 'dashboard.html';
  });

  forgotBtn.addEventListener('click', () => {
    alert('Password-reset link sent to your email (simulation).');
  });
}

// ---------- Dashboard page logic ----------
if (isDashboard) {

  // in-memory state
  const state = {
    employees: [
      // example initial data (optional)
      { name: "Arun Kumar", role: "Engineer", id: "E001", date: "2025-07-01", basic: 50000, total: 65000, days: 30, present: 28, leave: 2, add: 2000, deduct: 500 },
      { name: "Priya Sharma", role: "HR Manager", id: "E002", date: "2025-07-01", basic: 45000, total: 58000, days: 30, present: 29, leave: 1, add: 1500, deduct: 0 },
       { name: "Pravin Kumar", role: "Team Lead", id: "E003", date: "2025-07-03", basic: 70000, total: 95000, days: 20, present: 20, leave: 10, add: 2000, deduct: 500 },

    ],
    meetings: [
      { text: "Client Meeting - 10:00 AM", date: "2025-08-20" },
      { text: "Team Sync - 11:00 AM", date: "2025-08-22" },
       { text: "HR Interview - 10:00 AM", date: "2025-08-24" }
    ],
    newEmployeesCount: 0
  };

  // DOM refs
  const navBtns = $all('.nav-btn');
  const sections = { overview: $('#overview'), payroll: $('#payroll'), payslip: $('#payslip') };
  const searchInput = $('#searchInput');
  const totalEmployeesEl = $('#totalEmployees');
  const newEmployeesEl = $('#newEmployees');
  const totalLeavesEl = $('#totalLeaves');
  const meetingListEl = $('#meetingList');
  const meetingForm = $('#meetingForm');
  const employeeForm = $('#employeeForm');
  const employeesTableBody = $('#employeesTable tbody');
  const payslipContainer = $('#payslipContainer');
  const logoutBtn = $('#logoutBtn');

  // modal refs
  const modal = $('#modal');
  const modalBody = $('#modalBody');
  const modalClose = $('#modalClose');
  const modalClose2 = $('#modalClose2');
  const modalDownload = $('#modalDownload');

  // initialize
  function init(){
    // greeting (optional)
    $('#greeting').textContent = `Welcome!`;

    renderMeetings();
    updateStats();
    renderEmployeesTable();
    attachEvents();
    switchSection('overview');
  }

  // navigation
  navBtns.forEach(b => {
    b.addEventListener('click', (e) => {
      const t = b.dataset.target;
      if (t === undefined) return;
      switchSection(t);
      navBtns.forEach(n => n.classList.toggle('active', n === b));
    });
  });

  logoutBtn.addEventListener('click', () => {
    // simple logout -> go back to login and reset memory
    window.location.href = 'index.html';
  });

  function switchSection(name){
    Object.keys(sections).forEach(k => {
      if (k === name) sections[k].classList.remove('hidden');
      else sections[k].classList.add('hidden');
    });
  }

  // meetings
  function renderMeetings(){
    meetingListEl.innerHTML = '';
    for (const m of state.meetings.slice(0, 8)) {
      const li = document.createElement('li');
      li.textContent = `${m.text} (${formatDate(m.date)})`;
      meetingListEl.appendChild(li);
    }
  }
  meetingForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(meetingForm);
    const text = fd.get('meetingText').trim();
    const date = fd.get('meetingDate');
    if (!text || !date) return;
    state.meetings.unshift({ text, date });
    meetingForm.reset();
    renderMeetings();
  });

  // employees table rendering & actions
  function renderEmployeesTable(filter = '') {
    employeesTableBody.innerHTML = '';
    const q = filter.trim().toLowerCase();
    const list = state.employees.filter(emp => {
      if (!q) return true;
      return emp.name.toLowerCase().includes(q) || String(emp.id).toLowerCase().includes(q);
    });
    for (const emp of list) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${escapeHtml(emp.name)}</td>
        <td>${escapeHtml(emp.role)}</td>
        <td>${escapeHtml(emp.id)}</td>
        <td>₹ ${emp.total.toLocaleString()}</td>
        <td class="actions-btn">
          <button class="btn-gray btn-view" data-id="${emp.id}">View</button>
          <button class="btn-yellow btn-download" data-id="${emp.id}">Download</button>
        </td>
      `;
      employeesTableBody.appendChild(tr);
    }
  }

  // search
  searchInput.addEventListener('input', (e) => {
    renderEmployeesTable(e.target.value);
  });

  // add employee form
  employeeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(employeeForm);
    const emp = {
      name: fd.get('name').trim(),
      role: fd.get('role').trim(),
      id: fd.get('id').trim(),
      date: fd.get('date'),
      basic: safeNum(fd.get('basic')),
      total: safeNum(fd.get('total')),
      days: safeNum(fd.get('days')),
      present: safeNum(fd.get('present')),
      leave: safeNum(fd.get('leave')),
      add: safeNum(fd.get('add')),
      deduct: safeNum(fd.get('deduct'))
    };

    if (!emp.name || !emp.id) { alert('Provide valid name and ID'); return; }
    // unique id check
    if (state.employees.some(e => e.id === emp.id)) {
      alert('Employee ID already exists. Use a unique ID.');
      return;
    }
    state.employees.push(emp);
    state.newEmployeesCount++;
    employeeForm.reset();
    updateStats();
    renderEmployeesTable(searchInput.value);
    showPayslipInContainer(emp);     // show newly added payslip
    switchSection('payslip');
    // set active nav
    $all('.nav-btn').forEach(n => n.classList.toggle('active', n.dataset.target === 'payslip'));
  });

  function updateStats(){
    totalEmployeesEl.textContent = state.employees.length;
    newEmployeesEl.textContent = state.newEmployeesCount;
    const totalLeaves = state.employees.reduce((s, emp) => s + safeNum(emp.leave), 0);
    totalLeavesEl.textContent = totalLeaves;
  }

  // table action delegation
  employeesTableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.id;
    if (btn.classList.contains('btn-view')) {
      const emp = state.employees.find(x => x.id === id);
      if (emp) openModalWithPayslip(emp);
    } else if (btn.classList.contains('btn-download')) {
      downloadPayslipById(id);
    }
  });

  // payslip display in payslip section
  function showPayslipInContainer(emp) {
    const net = emp.total + emp.add - emp.deduct;
    payslipContainer.innerHTML = createPayslipHtml(emp, net);
  }

  // modal functions
  function openModalWithPayslip(emp) {
    const net = emp.total + emp.add - emp.deduct;
    modalBody.innerHTML = createPayslipHtml(emp, net);
    modal.classList.remove('hidden');
    modal.setAttribute('aria-hidden','false');
    // attach download action (use closure to know which emp)
    modalDownload.onclick = () => downloadPayslipWindow(emp);
  }
  function closeModal() {
    modal.classList.add('hidden');
    modal.setAttribute('aria-hidden','true');
  }
  modalClose.addEventListener('click', closeModal);
  modalClose2.addEventListener('click', closeModal);
  // allow clicking overlay to close
  modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });

  // create payslip HTML snippet
  function createPayslipHtml(emp, net) {
    return `
      <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
        <div>
          <p><strong>Name:</strong> ${escapeHtml(emp.name)}</p>
          <p><strong>ID:</strong> ${escapeHtml(emp.id)}</p>
          <p><strong>Role:</strong> ${escapeHtml(emp.role)}</p>
        </div>
        <div>
          <p><strong>Date:</strong> ${formatDate(emp.date)}</p>
          <p><strong>Month:</strong> ${monthName(emp.date)}</p>
        </div>
      </div>
      <table style="width:100%;margin-top:12px;border-collapse:collapse;border:1px solid #eee">
        <thead style="background:#f3c623"><tr><th style="padding:8px">Basic</th><th style="padding:8px">Total</th><th style="padding:8px">Additions</th><th style="padding:8px">Deductions</th><th style="padding:8px">Net</th></tr></thead>
        <tbody><tr style="background:#fff2d6"><td style="padding:8px">₹ ${emp.basic.toLocaleString()}</td><td style="padding:8px">₹ ${emp.total.toLocaleString()}</td><td style="padding:8px">₹ ${emp.add.toLocaleString()}</td><td style="padding:8px">₹ ${emp.deduct.toLocaleString()}</td><td style="padding:8px">₹ ${net.toLocaleString()}</td></tr></tbody>
      </table>
    `;
  }

  // Download / print: creates new window and triggers print
  function downloadPayslipWindow(emp) {
    const net = emp.total + emp.add - emp.deduct;
    const html = `
      <!doctype html>
      <html>
      <head><meta charset="utf-8"><title>Payslip - ${escapeHtml(emp.name)}</title>
        <style>body{font-family:Arial;padding:20px;color:#111} table{border-collapse:collapse;width:100%} th,td{padding:8px;border:1px solid #ddd;text-align:left} h1{margin-bottom:10px}</style>
      </head>
      <body>
        <h1>Payslip</h1>
        <p><strong>Name:</strong> ${escapeHtml(emp.name)}</p>
        <p><strong>ID:</strong> ${escapeHtml(emp.id)}</p>
        <p><strong>Role:</strong> ${escapeHtml(emp.role)}</p>
        <p><strong>Date:</strong> ${formatDate(emp.date)}</p>
        <table><thead><tr><th>Basic</th><th>Total</th><th>Additions</th><th>Deductions</th><th>Net</th></tr></thead>
        <tbody><tr><td>₹ ${emp.basic.toLocaleString()}</td><td>₹ ${emp.total.toLocaleString()}</td><td>₹ ${emp.add.toLocaleString()}</td><td>₹ ${emp.deduct.toLocaleString()}</td><td>₹ ${net.toLocaleString()}</td></tr></tbody></table>
        <script>window.onload=function(){window.print();}</script>
      </body></html>
    `;
    const w = window.open('', '_blank');
    w.document.open();
    w.document.write(html);
    w.document.close();
  }

  // find & download by id
  function downloadPayslipById(id) {
    const emp = state.employees.find(x => x.id === id);
    if (!emp) { alert('Employee not found'); return; }
    downloadPayslipWindow(emp);
  }

  // utilities
  function formatDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString();
  }
  function monthName(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleString(undefined, { month: 'long' });
  }

  // attach extra events
  function attachEvents() {
    // modal already wired
    // keyboard close modal (Esc)
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal(); });

    // initial view of first employee (optional)
    if (state.employees.length) {
      showPayslipInContainer(state.employees[0]);
    }
  }

  // init
  init();
}
