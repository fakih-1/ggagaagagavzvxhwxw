const state = {
  dates: [],
  members: [],
  rows: [],
  activeDate: null,
  search: '',
  filter: 'all',
  editingMemberId: null,
  toastTimer: null,
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];

async function api(url, options = {}) {
  const response = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) throw new Error(data.error || 'Terjadi kesalahan.');
  return data;
}

function formatDate(value, options = { day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!value) return 'Belum ada tanggal';
  return new Intl.DateTimeFormat('id-ID', options).format(new Date(`${value}T00:00:00`));
}

function formatShortDate(value) {
  return formatDate(value, { day: '2-digit', month: 'short' }).replace('.', '');
}

function initials(name) {
  return name.split(' ').slice(0, 2).map((part) => part[0]).join('').toUpperCase();
}

function statusClass(status) {
  return `status-${status.toLowerCase()}`;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#039;', '"': '&quot;' }[character]));
}

function showToast(message, type = 'success') {
  const toast = $('#toast');
  $('#toastTitle').textContent = type === 'error' ? 'Belum berhasil' : 'Berhasil';
  $('#toastMessage').textContent = message;
  $('.toast-mark').textContent = type === 'error' ? '!' : '✓';
  toast.classList.remove('hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => toast.classList.add('hidden'), 3600);
}

function renderSummary(summary) {
  ['total', 'hadir', 'izin', 'sakit', 'alpa'].forEach((key) => {
    const target = document.querySelector(`[data-stat="${key}"]`);
    if (target) target.textContent = summary[key] || 0;
    const percent = document.querySelector(`[data-percent="${key}"]`);
    if (percent) percent.textContent = `${summary.total ? Math.round((summary[key] / summary.total) * 100) : 0}%`;
  });
}

function renderDates() {
  const list = $('#dateList');
  if (!state.dates.length) {
    list.innerHTML = '<div class="members-empty">Belum ada tanggal. Tambahkan sesi pertama kamu.</div>';
    return;
  }
  list.innerHTML = state.dates.map((item) => {
    const active = state.activeDate?.id === item.id;
    const dateObject = new Date(`${item.date_value}T00:00:00`);
    const day = new Intl.DateTimeFormat('id-ID', { day: '2-digit' }).format(dateObject);
    const month = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(dateObject).replace('.', '').toUpperCase();
    return `<div class="date-item ${active ? 'active' : ''}" tabindex="0" role="button" data-date-id="${item.id}">
      <div class="date-calendar"><small>${month}</small>${day}</div>
      <div class="date-info"><strong>${escapeHtml(formatShortDate(item.date_value))}</strong><span>${active ? 'Sedang dipilih' : 'Klik untuk membuka'}</span></div>
      ${active ? '<span class="date-check">✓</span>' : ''}
      <button class="date-delete" data-delete-date="${item.id}" type="button" aria-label="Hapus tanggal">×</button>
    </div>`;
  }).join('');
}

function renderRows() {
  const body = $('#attendanceBody');
  const empty = $('#attendanceEmpty');
  const search = state.search.toLowerCase();
  const rows = state.rows.filter((row) => row.name.toLowerCase().includes(search) && (state.filter === 'all' || row.status === state.filter));
  if (!rows.length) {
    body.innerHTML = '';
    empty.classList.remove('hidden');
    $('#emptyTitle').textContent = state.rows.length ? 'Tidak ada hasil' : 'Belum ada anggota';
    $('#emptyCopy').textContent = state.rows.length ? 'Coba kata kunci atau filter status lain.' : 'Tambahkan anggota untuk mulai mencatat kehadiran.';
    $('#addMemberEmpty').classList.toggle('hidden', Boolean(state.rows.length));
    return;
  }
  empty.classList.add('hidden');
  body.innerHTML = rows.map((row, index) => `<tr>
    <td class="number-col">${String(index + 1).padStart(2, '0')}</td>
    <td><div class="member-cell"><span class="member-avatar">${escapeHtml(initials(row.name))}</span><div><strong>${escapeHtml(row.name)}</strong><small>Anggota aktif</small></div></div></td>
    <td><select class="status-select ${statusClass(row.status)}" data-status-member="${row.id}" aria-label="Status ${escapeHtml(row.name)}"><option ${row.status === 'Hadir' ? 'selected' : ''}>Hadir</option><option ${row.status === 'Izin' ? 'selected' : ''}>Izin</option><option ${row.status === 'Sakit' ? 'selected' : ''}>Sakit</option><option ${row.status === 'Alpa' ? 'selected' : ''}>Alpa</option></select></td>
    <td class="updated-col"><span class="row-time">${row.updated_at ? 'Tersimpan otomatis' : 'Belum diubah'}</span></td>
    <td class="action-col"><button class="row-action" data-delete-member="${row.id}" type="button" aria-label="Hapus ${escapeHtml(row.name)}">×</button></td>
  </tr>`).join('');
}

function renderMembers() {
  const list = $('#membersList');
  if (!state.members.length) {
    list.innerHTML = '<div class="members-empty">Belum ada anggota terdaftar.</div>';
    return;
  }
  list.innerHTML = state.members.map((member) => `<div class="member-manager-row">
    <span class="member-avatar">${escapeHtml(initials(member.name))}</span>
    <div class="member-manager-name"><strong>${escapeHtml(member.name)}</strong><span>Aktif di daftar absensi</span></div>
    <div class="member-actions"><button class="small-action" data-edit-member="${member.id}" type="button" aria-label="Ubah ${escapeHtml(member.name)}">✎</button><button class="small-action delete" data-delete-member="${member.id}" type="button" aria-label="Hapus ${escapeHtml(member.name)}">×</button></div>
  </div>`).join('');
}

function renderAll(data) {
  state.dates = data.dates || [];
  state.members = data.members || [];
  state.rows = data.rows || [];
  state.activeDate = data.active_date || null;
  renderSummary(data.summary || {});
  renderDates();
  renderRows();
  renderMembers();
  const title = state.activeDate ? formatDate(state.activeDate.date_value) : 'Belum ada tanggal';
  $('#attendanceTitle').textContent = title;
  $('#attendanceMeta').textContent = `${state.rows.length} anggota`;
  $('#topbarDate').textContent = state.activeDate ? `Sesi ${formatShortDate(state.activeDate.date_value)}` : 'Tambahkan sesi pertama';
  $('#heroDate').textContent = state.activeDate ? formatDate(state.activeDate.date_value, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase() : 'BELUM ADA SESI ABSENSI';
}

async function loadData() {
  const query = state.activeDate ? `?date_id=${state.activeDate.id}` : '';
  const data = await api(`/api/dashboard${query}`);
  renderAll(data);
}

function openModal(id) {
  $(`#${id}`).classList.remove('hidden');
  const input = id === 'memberModal' ? $('#memberName') : $('#dateValue');
  setTimeout(() => input.focus(), 30);
}

function closeModal(id) {
  $(`#${id}`).classList.add('hidden');
}

function openMemberModal(memberId = null) {
  state.editingMemberId = memberId;
  const member = state.members.find((item) => item.id === memberId);
  $('#memberModalTitle').textContent = member ? 'Ubah nama anggota' : 'Tambah anggota';
  $('#memberModalCopy').textContent = member ? 'Perubahan nama akan terlihat di semua tanggal absensi.' : 'Nama ini akan muncul di semua tanggal absensi.';
  $('#memberSubmit').textContent = member ? 'Simpan perubahan' : 'Simpan anggota';
  $('#memberName').value = member?.name || '';
  openModal('memberModal');
}

async function submitMember(event) {
  event.preventDefault();
  const name = $('#memberName').value.trim();
  try {
    if (state.editingMemberId) {
      await api(`/api/members/${state.editingMemberId}`, { method: 'PUT', body: JSON.stringify({ name }) });
      showToast('Nama anggota berhasil diperbarui.');
    } else {
      await api('/api/members', { method: 'POST', body: JSON.stringify({ name }) });
      showToast('Anggota baru siap dicatat.');
    }
    closeModal('memberModal');
    await loadData();
  } catch (error) { showToast(error.message, 'error'); }
}

async function submitDate(event) {
  event.preventDefault();
  const value = $('#dateValue').value;
  try {
    const result = await api('/api/dates', { method: 'POST', body: JSON.stringify({ date: value }) });
    closeModal('dateModal');
    showToast('Tanggal absensi berhasil ditambahkan.');
    state.activeDate = { id: result.id };
    await loadData();
  } catch (error) { showToast(error.message, 'error'); }
}

async function deleteMember(memberId) {
  const member = state.members.find((item) => item.id === memberId);
  if (!member || !window.confirm(`Hapus ${member.name} dari daftar anggota?`)) return;
  try { await api(`/api/members/${memberId}`, { method: 'DELETE' }); showToast('Anggota dihapus dari daftar.'); await loadData(); } catch (error) { showToast(error.message, 'error'); }
}

async function deleteDate(dateId) {
  const item = state.dates.find((dateItem) => dateItem.id === dateId);
  if (!item || !window.confirm(`Hapus sesi ${formatShortDate(item.date_value)} beserta catatannya?`)) return;
  try { await api(`/api/dates/${dateId}`, { method: 'DELETE' }); showToast('Tanggal dan catatannya dihapus.'); state.activeDate = null; await loadData(); } catch (error) { showToast(error.message, 'error'); }
}

async function changeStatus(memberId, status) {
  if (!state.activeDate) return;
  try { await api('/api/attendance', { method: 'PATCH', body: JSON.stringify({ member_id: Number(memberId), date_id: state.activeDate.id, status }) }); showToast(`Status diubah menjadi ${status}.`); await loadData(); } catch (error) { showToast(error.message, 'error'); }
}

function setDefaultDate() {
  const now = new Date();
  const localDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  $('#dateValue').value = localDate.toISOString().slice(0, 10);
}

function bindEvents() {
  $('#addMemberHero').addEventListener('click', () => openMemberModal());
  $('#addMemberButton').addEventListener('click', () => openMemberModal());
  $('#addMemberEmpty').addEventListener('click', () => openMemberModal());
  $('#addDateButton').addEventListener('click', () => { setDefaultDate(); openModal('dateModal'); });
  $('#memberForm').addEventListener('submit', submitMember);
  $('#dateForm').addEventListener('submit', submitDate);
  $('#searchInput').addEventListener('input', (event) => { state.search = event.target.value; renderRows(); });
  $('#statusFilter').addEventListener('change', (event) => { state.filter = event.target.value; renderRows(); });
  $('#toastClose').addEventListener('click', () => $('#toast').classList.add('hidden'));
  $$('.modal-backdrop').forEach((backdrop) => backdrop.addEventListener('click', (event) => { if (event.target === backdrop) closeModal(backdrop.id); }));
  $$('[data-close-modal]').forEach((button) => button.addEventListener('click', () => closeModal(button.dataset.closeModal)));

  document.addEventListener('click', async (event) => {
    const dateTarget = event.target.closest('[data-date-id]');
    if (dateTarget && !event.target.closest('[data-delete-date]')) { state.activeDate = { id: Number(dateTarget.dataset.dateId) }; await loadData(); }
    const deleteDateButton = event.target.closest('[data-delete-date]');
    if (deleteDateButton) await deleteDate(Number(deleteDateButton.dataset.deleteDate));
    const deleteMemberButton = event.target.closest('[data-delete-member]');
    if (deleteMemberButton) await deleteMember(Number(deleteMemberButton.dataset.deleteMember));
    const editMemberButton = event.target.closest('[data-edit-member]');
    if (editMemberButton) openMemberModal(Number(editMemberButton.dataset.editMember));
    const status = event.target.closest('[data-status-member]');
    if (status && event.type === 'change') await changeStatus(Number(status.dataset.statusMember), status.value);
  });
  $('#attendanceBody').addEventListener('change', async (event) => { if (event.target.matches('[data-status-member]')) await changeStatus(Number(event.target.dataset.statusMember), event.target.value); });

  $$('[data-scroll]').forEach((button) => button.addEventListener('click', () => { document.getElementById(button.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); $('#sidebar').classList.remove('open'); $$('.nav-item').forEach((item) => item.classList.toggle('active', item === button)); }));
  $('#mobileMenu').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  $('#themeToggle').addEventListener('click', () => { document.body.classList.toggle('dark'); localStorage.setItem('absensi-theme', document.body.classList.contains('dark') ? 'dark' : 'light'); });
  if (localStorage.getItem('absensi-theme') === 'dark') document.body.classList.add('dark');
}

bindEvents();
loadData().catch((error) => { showToast(error.message || 'Tidak dapat memuat data.', 'error'); });
