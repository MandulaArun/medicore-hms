/**
 * MediCore Pages — All page renderers
 */
const Pages = {

  /* ─── DASHBOARD ─────────────────────────────── */
  async dashboard() {
    const u = Auth.currentUser;
    const res = await Api.get('/dashboard/stats');
    const stats = res.ok ? res.data : {};

    if (Auth.isAdmin()) {
      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Admin Dashboard</h1>
            <p class="page-subtitle">Welcome back, ${u.name}. Here's what's happening today.</p>
          </div>
        </div>
        <div class="stats-grid">
          ${statCard('🏥', 'Total Patients', stats.total_patients ?? 0, 'teal')}
          ${statCard('👨‍⚕️', 'Total Doctors', stats.total_doctors ?? 0, 'purple')}
          ${statCard('🗓', "Today's Appointments", stats.today_appointments ?? 0, 'amber')}
          ${statCard('⏳', 'Pending Approvals', stats.pending_appointments ?? 0, 'red')}
          ${statCard('₹', 'Total Revenue', '₹' + (stats.total_revenue ?? 0).toLocaleString(), 'green')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:8px;">
          <div class="card">
            <div class="card-header"><span class="card-title">📊 Monthly Appointments</span></div>
            <div class="card-body">
              ${renderBarChart(stats.monthly_appointments ?? [])}
            </div>
          </div>
          <div class="card">
            <div class="card-header"><span class="card-title">⚡ Quick Actions</span></div>
            <div class="card-body" style="display:flex;flex-direction:column;gap:10px;">
              <button class="btn btn-primary" onclick="App.navigate('patients')">➕ Add Patient</button>
              <button class="btn btn-outline" onclick="App.navigate('doctors')">👨‍⚕️ Add Doctor</button>
              <button class="btn btn-outline" onclick="App.navigate('appointments')">🗓 View Appointments</button>
              <button class="btn btn-outline" onclick="App.navigate('billing')">💳 Manage Billing</button>
            </div>
          </div>
        </div>
      </div>`;
    }

    if (Auth.isDoctor()) {
      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Doctor Dashboard</h1>
            <p class="page-subtitle">Good day, ${u.name}.</p>
          </div>
        </div>
        <div class="stats-grid">
          ${statCard('📅', 'Upcoming Appointments', stats.upcoming_appointments ?? 0, 'teal')}
          ${statCard('⏳', 'Pending Requests', stats.pending_requests ?? 0, 'amber')}
          ${statCard('✅', 'Patients Seen', stats.total_patients_seen ?? 0, 'green')}
          ${statCard('🗓', "Today's Schedule", stats.today_appointments ?? 0, 'purple')}
        </div>
        <div class="card" style="margin-top:8px;">
          <div class="card-header"><span class="card-title">⚡ Quick Actions</span></div>
          <div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="App.navigate('appointments')">📋 My Appointments</button>
            <button class="btn btn-outline" onclick="App.navigate('prescriptions')">💊 Write Prescription</button>
            <button class="btn btn-outline" onclick="App.navigate('patients')">👥 View Patients</button>
          </div>
        </div>
      </div>`;
    }

    if (Auth.isPatient()) {
      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">My Dashboard</h1>
            <p class="page-subtitle">Hello, ${u.name}. Manage your health with MediCore.</p>
          </div>
        </div>
        <div class="stats-grid">
          ${statCard('📅', 'Upcoming Appointments', stats.upcoming_appointments ?? 0, 'teal')}
          ${statCard('✅', 'Completed Visits', stats.completed_appointments ?? 0, 'green')}
          ${statCard('🧾', 'Total Bills', stats.total_bills ?? 0, 'amber')}
          ${statCard('⚠️', 'Pending Bills', stats.pending_bills ?? 0, 'red')}
        </div>
        <div class="card" style="margin-top:8px;">
          <div class="card-header"><span class="card-title">⚡ Quick Actions</span></div>
          <div class="card-body" style="display:flex;gap:10px;flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="App.navigate('book-appointment')">🗓 Book Appointment</button>
            <button class="btn btn-outline" onclick="App.navigate('appointments')">📋 My Appointments</button>
            <button class="btn btn-outline" onclick="App.navigate('prescriptions')">💊 My Prescriptions</button>
            <button class="btn btn-outline" onclick="App.navigate('billing')">💳 My Bills</button>
          </div>
        </div>
      </div>`;
    }
  },

  /* ─── PATIENTS ───────────────────────────────── */
  async patients() {
    let page = 1, search = '';
    const render = async () => {
      const res = await Api.get(`/patients?page=${page}&search=${encodeURIComponent(search)}`);
      if (!res.ok) return `<div class="alert alert-error">${res.data.error}</div>`;
      const { items, total, pages } = res.data;

      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Patients</h1>
            <p class="page-subtitle">${total} total patients</p>
          </div>
          ${Auth.isAdmin() ? `<button class="btn btn-primary" onclick="Modals.addPatient()">➕ Add Patient</button>` : ''}
        </div>
        <div class="table-container">
          <div class="table-header">
            <div class="search-input">
              <span>🔍</span>
              <input type="text" placeholder="Search patients..." id="patient-search" value="${search}"
                onkeyup="Pages._patientSearch(this.value)">
            </div>
          </div>
          ${items.length === 0 ? emptyState('🧑‍🤝‍🧑', 'No patients found') : `
          <div style="overflow-x:auto;">
          <table>
            <thead><tr>
              <th>Patient</th><th>Age</th><th>Gender</th><th>Blood</th>
              <th>Phone</th><th>Joined</th><th>Actions</th>
            </tr></thead>
            <tbody>
            ${items.map(p => `
              <tr>
                <td><div class="avatar-cell">
                  <div class="avatar">${p.name[0]}</div>
                  <div><div class="avatar-name">${p.name}</div>
                  <div class="avatar-sub">${p.email}</div></div>
                </div></td>
                <td>${p.age ?? '—'}</td>
                <td>${p.gender || '—'}</td>
                <td>${p.blood_group ? `<span class="badge badge-approved">${p.blood_group}</span>` : '—'}</td>
                <td>${p.phone || '—'}</td>
                <td>${fmtDate(p.created_at)}</td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-outline" onclick="Modals.viewPatient(${p.id})">View</button>
                    ${Auth.isAdmin() || Auth.isPatient() ? `<button class="btn btn-sm btn-outline" onclick="Modals.editPatient(${p.id})">Edit</button>` : ''}
                    ${Auth.isAdmin() ? `<button class="btn btn-sm btn-danger" onclick="Pages._deletePatient(${p.id},'${p.name}')">Del</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
          </div>
          <div class="table-footer">
            <span>Showing ${items.length} of ${total}</span>
            ${pagination(page, pages, (p) => { page = p; rerender(); })}
          </div>`}
        </div>
      </div>`;
    };

    const rerender = async () => {
      document.getElementById('main-content').innerHTML = await render();
    };

    Pages._patientSearch = debounce((val) => { search = val; page = 1; rerender(); }, 400);
    Pages._deletePatient = async (id, name) => {
      if (!confirm(`Delete patient "${name}"? This cannot be undone.`)) return;
      const res = await Api.delete(`/patients/${id}`);
      if (res.ok) { toast('Patient deleted', 'success'); rerender(); }
      else toast(res.data.error, 'error');
    };

    return render();
  },

  /* ─── DOCTORS ────────────────────────────────── */
  async doctors() {
    let page = 1, search = '';
    const render = async () => {
      const res = await Api.get(`/doctors?page=${page}&search=${encodeURIComponent(search)}`);
      if (!res.ok) return `<div class="alert alert-error">${res.data.error}</div>`;
      const { items, total, pages } = res.data;

      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Doctors</h1>
            <p class="page-subtitle">${total} registered doctors</p>
          </div>
          ${Auth.isAdmin() ? `<button class="btn btn-primary" onclick="Modals.addDoctor()">➕ Add Doctor</button>` : ''}
        </div>
        <div class="table-container">
          <div class="table-header">
            <div class="search-input">
              <span>🔍</span>
              <input type="text" placeholder="Search by name or specialty..." id="doc-search" value="${search}"
                onkeyup="Pages._docSearch(this.value)">
            </div>
          </div>
          ${items.length === 0 ? emptyState('👨‍⚕️', 'No doctors found') : `
          <div style="overflow-x:auto;">
          <table>
            <thead><tr>
              <th>Doctor</th><th>Specialization</th><th>Department</th>
              <th>Experience</th><th>Fee</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
            ${items.map(d => `
              <tr>
                <td><div class="avatar-cell">
                  <div class="avatar" style="background:linear-gradient(135deg,#7c3aed,#0891b2)">${d.name[0]}</div>
                  <div><div class="avatar-name">${d.name}</div>
                  <div class="avatar-sub">${d.email}</div></div>
                </div></td>
                <td><span class="badge badge-doctor">${d.specialization}</span></td>
                <td>${d.department || '—'}</td>
                <td>${d.experience_years ? d.experience_years + ' yrs' : '—'}</td>
                <td>₹${d.consultation_fee}</td>
                <td><span class="badge ${d.is_available ? 'badge-approved' : 'badge-rejected'}">${d.is_available ? 'Available' : 'Unavailable'}</span></td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-outline" onclick="Modals.viewDoctor(${d.id})">View</button>
                    ${Auth.isAdmin() || Auth.isDoctor() ? `<button class="btn btn-sm btn-outline" onclick="Modals.editDoctor(${d.id})">Edit</button>` : ''}
                    ${Auth.isAdmin() ? `<button class="btn btn-sm btn-danger" onclick="Pages._deleteDoctor(${d.id},'${d.name}')">Del</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
          </div>
          <div class="table-footer">
            <span>Showing ${items.length} of ${total}</span>
            ${pagination(page, pages, (p) => { page = p; rerender(); })}
          </div>`}
        </div>
      </div>`;
    };

    const rerender = async () => { document.getElementById('main-content').innerHTML = await render(); };
    Pages._docSearch = debounce((val) => { search = val; page = 1; rerender(); }, 400);
    Pages._deleteDoctor = async (id, name) => {
      if (!confirm(`Delete Dr. "${name}"?`)) return;
      const res = await Api.delete(`/doctors/${id}`);
      if (res.ok) { toast('Doctor removed', 'success'); rerender(); }
      else toast(res.data.error, 'error');
    };

    return render();
  },

  /* ─── APPOINTMENTS ───────────────────────────── */
  async appointments() {
    let page = 1, status = '';
    const render = async () => {
      const res = await Api.get(`/appointments?page=${page}&status=${status}`);
      if (!res.ok) return `<div class="alert alert-error">${res.data.error}</div>`;
      const { items, total, pages } = res.data;

      const statusOptions = ['', 'pending', 'approved', 'rejected', 'completed', 'cancelled'];

      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Appointments</h1>
            <p class="page-subtitle">${total} total appointments</p>
          </div>
          ${Auth.isPatient() ? `<button class="btn btn-primary" onclick="App.navigate('book-appointment')">🗓 Book Appointment</button>` : ''}
        </div>
        <div class="table-container">
          <div class="table-header">
            <select onchange="Pages._aptFilter(this.value)" style="width:auto;padding:8px 12px;font-size:13px;">
              ${statusOptions.map(s => `<option value="${s}" ${s === status ? 'selected' : ''}>${s || 'All Statuses'}</option>`).join('')}
            </select>
          </div>
          ${items.length === 0 ? emptyState('📅', 'No appointments found') : `
          <div style="overflow-x:auto;">
          <table>
            <thead><tr>
              <th>Patient</th><th>Doctor</th><th>Date & Time</th>
              <th>Type</th><th>Reason</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
            ${items.map(a => `
              <tr>
                <td><div class="avatar-cell">
                  <div class="avatar">${a.patient_name[0]}</div>
                  <div class="avatar-name">${a.patient_name}</div>
                </div></td>
                <td><div>
                  <div style="font-weight:500">${a.doctor_name}</div>
                  <div class="avatar-sub">${a.doctor_specialization}</div>
                </div></td>
                <td><div>
                  <div style="font-weight:500">${fmtDate(a.appointment_date)}</div>
                  <div class="avatar-sub">${a.appointment_time}</div>
                </div></td>
                <td>${a.type}</td>
                <td style="max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${a.reason || '—'}</td>
                <td><span class="badge badge-${a.status}">${a.status}</span></td>
                <td>
                  <div class="flex gap-2">
                    ${(Auth.isAdmin() || Auth.isDoctor()) && a.status === 'pending' ? `
                      <button class="btn btn-sm btn-success" onclick="Pages._updateAptStatus(${a.id},'approved')">✓</button>
                      <button class="btn btn-sm btn-danger" onclick="Pages._updateAptStatus(${a.id},'rejected')">✕</button>
                    ` : ''}
                    ${(Auth.isAdmin() || Auth.isDoctor()) && a.status === 'approved' ? `
                      <button class="btn btn-sm btn-outline" onclick="Pages._updateAptStatus(${a.id},'completed')">Done</button>
                    ` : ''}
                    ${Auth.isPatient() && ['pending','approved'].includes(a.status) ? `
                      <button class="btn btn-sm btn-danger" onclick="Pages._updateAptStatus(${a.id},'cancelled')">Cancel</button>
                    ` : ''}
                    ${Auth.isAdmin() || Auth.isDoctor() ? `
                      <button class="btn btn-sm btn-outline" onclick="Modals.addPrescription(${a.patient_id},${a.doctor_id},${a.id})">💊 Rx</button>
                      <button class="btn btn-sm btn-outline" onclick="Modals.addBill(${a.patient_id},${a.id})">🧾 Bill</button>
                    ` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
          </div>
          <div class="table-footer">
            <span>Showing ${items.length} of ${total}</span>
            ${pagination(page, pages, (p) => { page = p; rerender(); })}
          </div>`}
        </div>
      </div>`;
    };

    const rerender = async () => { document.getElementById('main-content').innerHTML = await render(); };
    Pages._aptFilter = (val) => { status = val; page = 1; rerender(); };
    Pages._updateAptStatus = async (id, status) => {
      const notes = status === 'rejected' ? prompt('Reason for rejection (optional):') : null;
      const res = await Api.put(`/appointments/${id}/status`, { status, notes });
      if (res.ok) { toast(`Appointment ${status}`, 'success'); rerender(); }
      else toast(res.data.error, 'error');
    };

    return render();
  },

  /* ─── BOOK APPOINTMENT ───────────────────────── */
  async bookAppointment() {
    const docRes = await Api.get('/doctors?available=true&per_page=50');
    const doctors = docRes.ok ? docRes.data.items : [];

    return `
    <div class="page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Book Appointment</h1>
          <p class="page-subtitle">Schedule a consultation with our specialists</p>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start;">
        <div class="card">
          <div class="card-header"><span class="card-title">🗓 Appointment Details</span></div>
          <div class="card-body" style="display:flex;flex-direction:column;gap:16px;">
            <div class="form-group">
              <label>Select Doctor</label>
              <select id="apt-doctor" onchange="Pages._loadSlots()">
                <option value="">— Choose a specialist —</option>
                ${doctors.map(d => `<option value="${d.id}">Dr. ${d.name} — ${d.specialization} (₹${d.consultation_fee})</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label>Appointment Date</label>
              <input type="date" id="apt-date" min="${new Date().toISOString().split('T')[0]}" onchange="Pages._loadSlots()">
            </div>
            <div class="form-group">
              <label>Available Time Slots</label>
              <div id="slot-container">
                <p style="color:var(--text-3);font-size:13px;">Select a doctor and date first</p>
              </div>
            </div>
            <input type="hidden" id="apt-time" value="">
            <div class="form-group">
              <label>Appointment Type</label>
              <select id="apt-type">
                <option value="consultation">Consultation</option>
                <option value="follow-up">Follow-up</option>
                <option value="emergency">Emergency</option>
              </select>
            </div>
            <div class="form-group">
              <label>Reason for Visit</label>
              <textarea id="apt-reason" placeholder="Describe your symptoms or reason..." rows="3"></textarea>
            </div>
            <div id="apt-error" class="alert alert-error hidden"></div>
            <button class="btn btn-primary" onclick="Pages._submitAppointment()">📅 Book Appointment</button>
          </div>
        </div>

        <div id="doctor-info-card" style="display:none;" class="card">
          <div class="card-header"><span class="card-title">👨‍⚕️ Doctor Information</span></div>
          <div class="card-body" id="doctor-info-body"></div>
        </div>
      </div>
    </div>`;
  },

  async _loadSlots() {
    const docId = document.getElementById('apt-doctor').value;
    const date = document.getElementById('apt-date').value;
    const slotCont = document.getElementById('slot-container');
    const docCard = document.getElementById('doctor-info-card');
    const docBody = document.getElementById('doctor-info-body');

    document.getElementById('apt-time').value = '';

    if (!docId) return;

    if (docId) {
      const dRes = await Api.get(`/doctors/${docId}`);
      if (dRes.ok) {
        const d = dRes.data;
        docCard.style.display = 'block';
        docBody.innerHTML = `
          <div style="text-align:center;margin-bottom:16px;">
            <div class="avatar" style="width:60px;height:60px;font-size:24px;margin:0 auto 10px;">${d.name[0]}</div>
            <div style="font-weight:600;font-size:16px;">${d.name}</div>
            <div style="color:var(--text-2);font-size:13px;">${d.specialization}</div>
          </div>
          <div class="detail-grid" style="grid-template-columns:1fr 1fr;">
            ${detailItem('Qualification', d.qualification || '—')}
            ${detailItem('Experience', d.experience_years ? d.experience_years + ' years' : '—')}
            ${detailItem('Consultation Fee', '₹' + d.consultation_fee)}
            ${detailItem('Available Days', d.available_days || '—')}
            ${detailItem('Working Hours', `${d.available_from} - ${d.available_to}`)}
            ${detailItem('Department', d.department || '—')}
          </div>
          ${d.bio ? `<p style="margin-top:12px;color:var(--text-2);font-size:13px;">${d.bio}</p>` : ''}`;
      }
    }

    if (!docId || !date) {
      slotCont.innerHTML = '<p style="color:var(--text-3);font-size:13px;">Select a doctor and date first</p>';
      return;
    }

    slotCont.innerHTML = '<div class="spinner" style="margin:16px auto;"></div>';
    const res = await Api.get(`/appointments/available-slots?doctor_id=${docId}&date=${date}`);
    if (!res.ok) { slotCont.innerHTML = `<p class="alert alert-error">${res.data.error}</p>`; return; }

    const { slots } = res.data;
    if (!slots.length) { slotCont.innerHTML = '<p style="color:var(--text-3);">No slots available for this day.</p>'; return; }

    slotCont.innerHTML = `<div class="slot-grid">${slots.map(s => `
      <button class="slot-btn ${s.available ? '' : 'booked'}"
        onclick="${s.available ? `Pages._selectSlot(this,'${s.time}')` : ''}">${s.time}</button>
    `).join('')}</div>`;
  },

  _selectSlot(btn, time) {
    document.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
    btn.classList.add('selected');
    document.getElementById('apt-time').value = time;
  },

  async _submitAppointment() {
    const err = document.getElementById('apt-error');
    err.classList.add('hidden');
    const docId = document.getElementById('apt-doctor').value;
    const date = document.getElementById('apt-date').value;
    const time = document.getElementById('apt-time').value;
    const reason = document.getElementById('apt-reason').value;
    const type = document.getElementById('apt-type').value;

    if (!docId || !date || !time) {
      err.textContent = 'Please select a doctor, date, and time slot.';
      err.classList.remove('hidden');
      return;
    }

    const res = await Api.post('/appointments', {
      doctor_id: parseInt(docId),
      appointment_date: date,
      appointment_time: time,
      reason, type
    });

    if (res.ok) {
      toast('Appointment booked successfully! Awaiting approval.', 'success');
      App.navigate('appointments');
    } else {
      err.textContent = res.data.error;
      err.classList.remove('hidden');
    }
  },

  /* ─── PRESCRIPTIONS ──────────────────────────── */
  async prescriptions() {
    let page = 1;
    const render = async () => {
      const res = await Api.get(`/prescriptions?page=${page}`);
      if (!res.ok) return `<div class="alert alert-error">${res.data.error}</div>`;
      const { items, total, pages } = res.data;

      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Prescriptions</h1>
            <p class="page-subtitle">${total} prescription records</p>
          </div>
          ${Auth.isDoctor() || Auth.isAdmin() ? `<button class="btn btn-primary" onclick="Modals.addPrescription()">➕ New Prescription</button>` : ''}
        </div>
        ${items.length === 0 ? `<div class="card"><div class="card-body">${emptyState('💊', 'No prescriptions found')}</div></div>` : `
        <div style="display:flex;flex-direction:column;gap:16px;">
          ${items.map(p => `
            <div class="card">
              <div class="card-header">
                <div>
                  <div style="font-weight:600;font-size:15px;">
                    <span class="rx-badge" style="font-size:18px;margin-right:8px;">Rx</span>
                    ${p.diagnosis}
                  </div>
                  <div class="avatar-sub" style="margin-top:4px;">
                    👤 ${p.patient_name} &nbsp;|&nbsp; 👨‍⚕️ Dr. ${p.doctor_name} (${p.doctor_specialization}) &nbsp;|&nbsp; 📅 ${fmtDate(p.created_at)}
                  </div>
                </div>
              </div>
              <div class="card-body">
                ${p.medications && p.medications.length > 0 ? `
                  <table class="med-table">
                    <thead><tr><th>Medication</th><th>Dosage</th><th>Frequency</th><th>Duration</th></tr></thead>
                    <tbody>
                    ${p.medications.map(m => `<tr>
                      <td style="font-weight:500">💊 ${m.name}</td>
                      <td>${m.dosage}</td><td>${m.frequency}</td><td>${m.duration}</td>
                    </tr>`).join('')}
                    </tbody>
                  </table>` : ''}
                ${p.instructions ? `<p style="margin-top:12px;padding:10px;background:var(--amber-light);border-radius:8px;font-size:13px;color:var(--amber);">📝 ${p.instructions}</p>` : ''}
                ${p.follow_up_date ? `<p style="margin-top:8px;font-size:13px;color:var(--teal-dark);">📅 Follow-up: ${fmtDate(p.follow_up_date)}</p>` : ''}
              </div>
            </div>`).join('')}
          ${pagination(page, pages, (p) => { page = p; rerender(); })}
        </div>`}
      </div>`;
    };

    const rerender = async () => { document.getElementById('main-content').innerHTML = await render(); };
    return render();
  },

  /* ─── BILLING ────────────────────────────────── */
  async billing() {
    let page = 1, status = '';
    const render = async () => {
      const res = await Api.get(`/billing?page=${page}&status=${status}`);
      if (!res.ok) return `<div class="alert alert-error">${res.data.error}</div>`;
      const { items, total, pages } = res.data;

      let revenueBar = '';
      if (Auth.isAdmin()) {
        const revRes = await Api.get('/billing/revenue/summary');
        if (revRes.ok) {
          const rv = revRes.data;
          revenueBar = `
          <div class="stats-grid" style="margin-bottom:24px;">
            ${statCard('₹', 'Total Revenue', '₹' + rv.total_revenue.toLocaleString(), 'green')}
            ${statCard('⏳', 'Pending Revenue', '₹' + rv.pending_revenue.toLocaleString(), 'amber')}
            ${statCard('✅', 'Paid Bills', rv.paid_bills, 'teal')}
            ${statCard('📋', 'Pending Bills', rv.pending_bills, 'red')}
          </div>`;
        }
      }

      return `
      <div class="page">
        <div class="page-header">
          <div>
            <h1 class="page-title">Billing</h1>
            <p class="page-subtitle">${total} billing records</p>
          </div>
          ${Auth.isAdmin() || Auth.isDoctor() ? `<button class="btn btn-primary" onclick="Modals.addBill()">➕ New Bill</button>` : ''}
        </div>
        ${revenueBar}
        <div class="table-container">
          <div class="table-header">
            <select onchange="Pages._billFilter(this.value)" style="width:auto;padding:8px 12px;font-size:13px;">
              <option value="">All Bills</option>
              <option value="pending" ${status==='pending'?'selected':''}>Pending</option>
              <option value="paid" ${status==='paid'?'selected':''}>Paid</option>
              <option value="cancelled" ${status==='cancelled'?'selected':''}>Cancelled</option>
            </select>
          </div>
          ${items.length === 0 ? emptyState('🧾', 'No bills found') : `
          <div style="overflow-x:auto;">
          <table>
            <thead><tr>
              <th>Patient</th><th>Consult</th><th>Medicine</th><th>Lab</th>
              <th>Other</th><th>Tax</th><th>Total</th><th>Status</th><th>Actions</th>
            </tr></thead>
            <tbody>
            ${items.map(b => `
              <tr>
                <td><div class="avatar-cell">
                  <div class="avatar">${b.patient_name[0]}</div>
                  <div><div class="avatar-name">${b.patient_name}</div>
                  <div class="avatar-sub">${fmtDate(b.bill_date)}</div></div>
                </div></td>
                <td>₹${b.consultation_fee}</td>
                <td>₹${b.medicine_charges}</td>
                <td>₹${b.lab_charges}</td>
                <td>₹${b.other_charges}</td>
                <td>${b.tax}%</td>
                <td style="font-weight:700;">₹${b.total_amount.toLocaleString()}</td>
                <td><span class="badge badge-${b.status}">${b.status}</span></td>
                <td>
                  <div class="flex gap-2">
                    <button class="btn btn-sm btn-outline" onclick="Modals.viewBill(${JSON.stringify(b).replace(/"/g,'&quot;')})">View</button>
                    ${Auth.isAdmin() && b.status === 'pending' ? `<button class="btn btn-sm btn-success" onclick="Pages._markPaid(${b.id})">Mark Paid</button>` : ''}
                  </div>
                </td>
              </tr>`).join('')}
            </tbody>
          </table>
          </div>
          <div class="table-footer">
            <span>Showing ${items.length} of ${total}</span>
            ${pagination(page, pages, (p) => { page = p; rerender(); })}
          </div>`}
        </div>
      </div>`;
    };

    const rerender = async () => { document.getElementById('main-content').innerHTML = await render(); };
    Pages._billFilter = (val) => { status = val; page = 1; rerender(); };
    Pages._markPaid = async (id) => {
      const method = prompt('Payment method (cash/card/upi):', 'cash');
      if (!method) return;
      const res = await Api.post(`/billing/${id}/pay`, { payment_method: method });
      if (res.ok) { toast('Bill marked as paid ✓', 'success'); rerender(); }
      else toast(res.data.error, 'error');
    };

    return render();
  },

  /* ─── PROFILE ────────────────────────────────── */
  async profile() {
    const u = Auth.currentUser;
    const profile = u.profile || {};
    return `
    <div class="page">
      <div class="page-header">
        <h1 class="page-title">My Profile</h1>
        <button class="btn btn-outline" onclick="Modals.editProfile()">✏️ Edit Profile</button>
      </div>
      <div class="card" style="max-width:700px;">
        <div class="profile-banner"></div>
        <div class="profile-info">
          <div class="profile-avatar-lg">${u.name[0]}</div>
          <h2 class="profile-name">${u.name}</h2>
          <p class="profile-role"><span class="badge badge-${u.role}">${u.role}</span></p>
          <div class="detail-grid">
            ${detailItem('Email', u.email)}
            ${detailItem('Phone', u.phone || '—')}
            ${detailItem('Member Since', fmtDate(u.created_at))}
            ${u.role === 'patient' ? `
              ${detailItem('Age', profile.age || '—')}
              ${detailItem('Gender', profile.gender || '—')}
              ${detailItem('Blood Group', profile.blood_group || '—')}
              ${detailItem('Emergency Contact', profile.emergency_contact || '—')}
              ${detailItem('Allergies', profile.allergies || 'None')}
            ` : ''}
            ${u.role === 'doctor' ? `
              ${detailItem('Specialization', profile.specialization || '—')}
              ${detailItem('Qualification', profile.qualification || '—')}
              ${detailItem('Experience', profile.experience_years ? profile.experience_years + ' years' : '—')}
              ${detailItem('Consultation Fee', profile.consultation_fee ? '₹' + profile.consultation_fee : '—')}
              ${detailItem('Working Hours', `${profile.available_from || '09:00'} — ${profile.available_to || '17:00'}`)}
              ${detailItem('Available Days', profile.available_days || '—')}
            ` : ''}
          </div>
          ${(profile.medical_history || profile.bio) ? `
          <div style="margin-top:20px;">
            <label style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-3);">
              ${u.role === 'patient' ? 'Medical History' : 'About'}
            </label>
            <p style="margin-top:8px;color:var(--text-2);font-size:14px;line-height:1.7;">
              ${profile.medical_history || profile.bio}
            </p>
          </div>` : ''}
        </div>
      </div>
    </div>`;
  },
};
