/**
 * MediCore — Main App Module
 * Navigation, Modals, Global Helpers, Initialization
 */

/* ═══════════════ HELPERS ═══════════════════════ */
function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function statCard(icon, label, value, color) {
  return `
  <div class="stat-card">
    <div class="stat-icon ${color}">${icon}</div>
    <div>
      <div class="stat-value">${value}</div>
      <div class="stat-label">${label}</div>
    </div>
  </div>`;
}

function detailItem(label, value) {
  return `<div class="detail-item"><label>${label}</label><p>${value}</p></div>`;
}

function emptyState(icon, msg) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><div class="empty-title">${msg}</div></div>`;
}

function renderBarChart(data) {
  if (!data || !data.length) return '<p style="color:var(--text-3);font-size:13px;">No data yet</p>';
  const max = Math.max(...data.map(d => d.count), 1);
  return `<div class="chart-container">
    ${data.map(d => `
      <div class="chart-bar-wrap">
        <div class="chart-bar" style="height:${Math.max((d.count/max)*140, 4)}px" title="${d.count} appointments"></div>
        <div class="chart-label">${d.month?.split(' ')[0]}</div>
      </div>`).join('')}
  </div>`;
}

function pagination(current, total, onNav) {
  if (total <= 1) return '';
  let btns = `<div class="pagination">
    <button class="page-btn" onclick="(${onNav})(${current - 1})" ${current <= 1 ? 'disabled' : ''}>‹</button>`;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - current) <= 1) {
      btns += `<button class="page-btn ${i === current ? 'active' : ''}" onclick="(${onNav})(${i})">${i}</button>`;
    } else if (Math.abs(i - current) === 2) {
      btns += `<span class="page-btn" style="cursor:default;">…</span>`;
    }
  }
  btns += `<button class="page-btn" onclick="(${onNav})(${current + 1})" ${current >= total ? 'disabled' : ''}>›</button></div>`;
  return btns;
}

function debounce(fn, delay) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), delay); };
}

function toast(msg, type = 'info', duration = 3500) {
  const icons = { success: '✓', error: '✕', warning: '⚠', info: 'ℹ' };
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type]}</span><span>${msg}</span>`;
  document.getElementById('toast-container').appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(20px)'; t.style.transition = '0.3s'; setTimeout(() => t.remove(), 300); }, duration);
}

function openModal(title, bodyHTML, size = '') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHTML;
  const m = document.querySelector('.modal');
  m.className = `modal${size ? ' ' + size : ''}`;
  document.getElementById('modal-backdrop').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('modal-backdrop').classList.add('hidden');
}

/* ═══════════════ MODALS ════════════════════════ */
const Modals = {

  /* ── ADD / EDIT PATIENT ─────────────────────── */
  addPatient() {
    openModal('Add New Patient', `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="m-name" placeholder="Patient name" required></div>
        <div class="form-group"><label>Email</label><input id="m-email" type="email" placeholder="email@example.com"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Phone</label><input id="m-phone" placeholder="9876543210"></div>
        <div class="form-group"><label>Age</label><input id="m-age" type="number" placeholder="30"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Gender</label>
          <select id="m-gender"><option value="">Select</option><option>Male</option><option>Female</option><option>Other</option></select>
        </div>
        <div class="form-group"><label>Blood Group</label>
          <select id="m-blood"><option value="">Select</option>
            <option>A+</option><option>A-</option><option>B+</option><option>B-</option>
            <option>O+</option><option>O-</option><option>AB+</option><option>AB-</option>
          </select>
        </div>
      </div>
      <div class="form-group"><label>Address</label><input id="m-address" placeholder="Full address"></div>
      <div class="form-row">
        <div class="form-group"><label>Emergency Contact</label><input id="m-emergency" placeholder="Emergency phone"></div>
        <div class="form-group"><label>Allergies</label><input id="m-allergies" placeholder="Known allergies"></div>
      </div>
      <div class="form-group"><label>Medical History</label><textarea id="m-history" placeholder="Known conditions, past surgeries..." rows="3"></textarea></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._savePatient()">Save Patient</button>
      </div>`);
  },

  async _savePatient(id = null) {
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const payload = {
      name: document.getElementById('m-name')?.value.trim(),
      email: document.getElementById('m-email')?.value.trim(),
      phone: document.getElementById('m-phone')?.value,
      age: document.getElementById('m-age')?.value,
      gender: document.getElementById('m-gender')?.value,
      blood_group: document.getElementById('m-blood')?.value,
      address: document.getElementById('m-address')?.value,
      emergency_contact: document.getElementById('m-emergency')?.value,
      allergies: document.getElementById('m-allergies')?.value,
      medical_history: document.getElementById('m-history')?.value,
    };
    if (!payload.name) { err.textContent = 'Name is required'; err.classList.remove('hidden'); return; }
    const res = id ? await Api.put(`/patients/${id}`, payload) : await Api.post('/patients', payload);
    if (res.ok) { toast(id ? 'Patient updated' : 'Patient added', 'success'); closeModal(); App.navigate('patients'); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },

  async viewPatient(id) {
    const res = await Api.get(`/patients/${id}/history`);
    if (!res.ok) { toast(res.data.error, 'error'); return; }
    const { patient: p, appointments, prescriptions, bills } = res.data;
    openModal(`Patient: ${p.name}`, `
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="detail-grid">
          ${detailItem('Email', p.email)}${detailItem('Phone', p.phone||'—')}
          ${detailItem('Age', p.age||'—')}${detailItem('Gender', p.gender||'—')}
          ${detailItem('Blood Group', p.blood_group||'—')}${detailItem('Emergency', p.emergency_contact||'—')}
        </div>
        ${p.medical_history ? `<div><label style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--text-3);">Medical History</label><p style="margin-top:6px;color:var(--text-2);font-size:13px;">${p.medical_history}</p></div>` : ''}
        <div>
          <p style="font-weight:600;margin-bottom:8px;">Appointments (${appointments.length})</p>
          ${appointments.slice(0,3).map(a => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);font-size:13px;">
            <span>${a.doctor_name} — ${a.doctor_specialization}</span>
            <span>${fmtDate(a.appointment_date)}</span>
            <span class="badge badge-${a.status}">${a.status}</span>
          </div>`).join('') || '<p style="color:var(--text-3);font-size:13px;">No appointments</p>'}
        </div>
        <div>
          <p style="font-weight:600;margin-bottom:8px;">Prescriptions (${prescriptions.length})</p>
          ${prescriptions.slice(0,2).map(pr => `<div style="padding:8px;background:var(--surface-2);border-radius:8px;margin-bottom:6px;font-size:13px;">
            <strong>Rx</strong> ${pr.diagnosis} — Dr. ${pr.doctor_name} — ${fmtDate(pr.created_at)}
          </div>`).join('') || '<p style="color:var(--text-3);font-size:13px;">No prescriptions</p>'}
        </div>
      </div>
      <div class="modal-footer"><button class="btn btn-outline" onclick="closeModal()">Close</button></div>
    `, 'modal-lg');
  },

  async editPatient(id) {
    const res = await Api.get(`/patients/${id}`);
    if (!res.ok) { toast(res.data.error, 'error'); return; }
    const p = res.data;
    openModal('Edit Patient', `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="m-name" value="${p.name}" required></div>
        <div class="form-group"><label>Phone</label><input id="m-phone" value="${p.phone||''}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Age</label><input id="m-age" type="number" value="${p.age||''}"></div>
        <div class="form-group"><label>Gender</label>
          <select id="m-gender">
            <option value="">Select</option>
            ${['Male','Female','Other'].map(g => `<option ${p.gender===g?'selected':''}>${g}</option>`).join('')}
          </select>
        </div>
        <div class="form-group"><label>Blood Group</label>
          <select id="m-blood">
            <option value="">Select</option>
            ${['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b => `<option ${p.blood_group===b?'selected':''}>${b}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="form-group"><label>Address</label><input id="m-address" value="${p.address||''}"></div>
      <div class="form-row">
        <div class="form-group"><label>Emergency Contact</label><input id="m-emergency" value="${p.emergency_contact||''}"></div>
        <div class="form-group"><label>Allergies</label><input id="m-allergies" value="${p.allergies||''}"></div>
      </div>
      <div class="form-group"><label>Medical History</label><textarea id="m-history" rows="3">${p.medical_history||''}</textarea></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._savePatient(${id})">Save Changes</button>
      </div>`);
  },

  /* ── ADD / EDIT DOCTOR ──────────────────────── */
  addDoctor() {
    openModal('Add New Doctor', `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="m-name" placeholder="Dr. Full Name" required></div>
        <div class="form-group"><label>Email</label><input id="m-email" type="email" placeholder="doctor@hospital.com"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Phone</label><input id="m-phone" placeholder="9876543210"></div>
        <div class="form-group"><label>Specialization</label><input id="m-spec" placeholder="Cardiology" required></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Qualification</label><input id="m-qual" placeholder="MBBS, MD"></div>
        <div class="form-group"><label>Department</label><input id="m-dept" placeholder="Department"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Experience (years)</label><input id="m-exp" type="number" placeholder="5" min="0"></div>
        <div class="form-group"><label>Consultation Fee (₹)</label><input id="m-fee" type="number" placeholder="500" min="0"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Available From</label><input id="m-from" type="time" value="09:00"></div>
        <div class="form-group"><label>Available To</label><input id="m-to" type="time" value="17:00"></div>
      </div>
      <div class="form-group"><label>Working Days (comma separated)</label><input id="m-days" value="Mon,Tue,Wed,Thu,Fri" placeholder="Mon,Tue,Wed,Thu,Fri"></div>
      <div class="form-group"><label>Bio</label><textarea id="m-bio" placeholder="About the doctor..." rows="2"></textarea></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._saveDoctor()">Save Doctor</button>
      </div>`);
  },

  async _saveDoctor(id = null) {
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const payload = {
      name: document.getElementById('m-name')?.value.trim(),
      email: document.getElementById('m-email')?.value.trim(),
      phone: document.getElementById('m-phone')?.value,
      specialization: document.getElementById('m-spec')?.value.trim(),
      qualification: document.getElementById('m-qual')?.value,
      department: document.getElementById('m-dept')?.value,
      experience_years: parseInt(document.getElementById('m-exp')?.value) || 0,
      consultation_fee: parseFloat(document.getElementById('m-fee')?.value) || 500,
      available_from: document.getElementById('m-from')?.value || '09:00',
      available_to: document.getElementById('m-to')?.value || '17:00',
      available_days: document.getElementById('m-days')?.value || 'Mon,Tue,Wed,Thu,Fri',
      bio: document.getElementById('m-bio')?.value,
    };
    if (!payload.name || !payload.specialization) { err.textContent = 'Name and specialization are required'; err.classList.remove('hidden'); return; }
    const res = id ? await Api.put(`/doctors/${id}`, payload) : await Api.post('/doctors', payload);
    if (res.ok) { toast(id ? 'Doctor updated' : 'Doctor added', 'success'); closeModal(); App.navigate('doctors'); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },

  async viewDoctor(id) {
    const res = await Api.get(`/doctors/${id}`);
    if (!res.ok) { toast(res.data.error, 'error'); return; }
    const d = res.data;
    openModal(`Dr. ${d.name}`, `
      <div style="text-align:center;margin-bottom:20px;">
        <div class="avatar" style="width:64px;height:64px;font-size:26px;margin:0 auto 10px;background:linear-gradient(135deg,#7c3aed,#0891b2)">${d.name[0]}</div>
        <h3 style="font-size:18px;">${d.name}</h3>
        <span class="badge badge-doctor">${d.specialization}</span>
      </div>
      <div class="detail-grid">
        ${detailItem('Email', d.email)}
        ${detailItem('Phone', d.phone||'—')}
        ${detailItem('Qualification', d.qualification||'—')}
        ${detailItem('Experience', d.experience_years ? d.experience_years + ' years' : '—')}
        ${detailItem('Department', d.department||'—')}
        ${detailItem('Consultation Fee', '₹'+d.consultation_fee)}
        ${detailItem('Working Hours', `${d.available_from} – ${d.available_to}`)}
        ${detailItem('Available Days', d.available_days||'—')}
        ${detailItem('Status', d.is_available ? '✅ Available' : '❌ Unavailable')}
      </div>
      ${d.bio ? `<p style="margin-top:12px;color:var(--text-2);font-size:13px;line-height:1.6;">${d.bio}</p>` : ''}
      <div class="modal-footer"><button class="btn btn-outline" onclick="closeModal()">Close</button></div>`);
  },

  async editDoctor(id) {
    const res = await Api.get(`/doctors/${id}`);
    if (!res.ok) { toast(res.data.error, 'error'); return; }
    const d = res.data;
    openModal('Edit Doctor', `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="m-name" value="${d.name}"></div>
        <div class="form-group"><label>Phone</label><input id="m-phone" value="${d.phone||''}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Specialization</label><input id="m-spec" value="${d.specialization}"></div>
        <div class="form-group"><label>Department</label><input id="m-dept" value="${d.department||''}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Qualification</label><input id="m-qual" value="${d.qualification||''}"></div>
        <div class="form-group"><label>Experience (yrs)</label><input id="m-exp" type="number" value="${d.experience_years||0}"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Fee (₹)</label><input id="m-fee" type="number" value="${d.consultation_fee}"></div>
        <div class="form-group"><label>Available</label>
          <select id="m-avail">
            <option value="true" ${d.is_available?'selected':''}>Yes</option>
            <option value="false" ${!d.is_available?'selected':''}>No</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>From</label><input id="m-from" type="time" value="${d.available_from}"></div>
        <div class="form-group"><label>To</label><input id="m-to" type="time" value="${d.available_to}"></div>
      </div>
      <div class="form-group"><label>Working Days</label><input id="m-days" value="${d.available_days||''}"></div>
      <div class="form-group"><label>Bio</label><textarea id="m-bio" rows="2">${d.bio||''}</textarea></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._saveDoctorEdit(${id})">Save Changes</button>
      </div>`);
  },

  async _saveDoctorEdit(id) {
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const payload = {
      name: document.getElementById('m-name').value.trim(),
      phone: document.getElementById('m-phone').value,
      specialization: document.getElementById('m-spec').value.trim(),
      department: document.getElementById('m-dept').value,
      qualification: document.getElementById('m-qual').value,
      experience_years: parseInt(document.getElementById('m-exp').value)||0,
      consultation_fee: parseFloat(document.getElementById('m-fee').value)||500,
      is_available: document.getElementById('m-avail').value === 'true',
      available_from: document.getElementById('m-from').value,
      available_to: document.getElementById('m-to').value,
      available_days: document.getElementById('m-days').value,
      bio: document.getElementById('m-bio').value,
    };
    const res = await Api.put(`/doctors/${id}`, payload);
    if (res.ok) { toast('Doctor updated', 'success'); closeModal(); App.navigate('doctors'); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },

  /* ── ADD PRESCRIPTION ───────────────────────── */
  async addPrescription(patientId = null, doctorId = null, appointmentId = null) {
    let patientOptions = '';
    if (!patientId) {
      const pRes = await Api.get('/patients?per_page=100');
      const patients = pRes.ok ? pRes.data.items : [];
      patientOptions = `<div class="form-group"><label>Select Patient</label>
        <select id="m-patient">${patients.map(p => `<option value="${p.id}">${p.name}</option>`).join('')}</select></div>`;
    }
    openModal('Write Prescription', `
      ${patientOptions}
      <div class="form-group"><label>Diagnosis</label><input id="m-diag" placeholder="Primary diagnosis" required></div>
      <div id="med-list" style="display:flex;flex-direction:column;gap:8px;">
        <label style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--text-3);">Medications</label>
        ${Modals._medRow(0)}
      </div>
      <button type="button" class="btn btn-outline btn-sm" onclick="Modals._addMedRow()" style="margin-top:4px;">+ Add Medication</button>
      <div class="form-group" style="margin-top:8px;"><label>Instructions</label>
        <textarea id="m-instructions" placeholder="Dietary instructions, precautions..." rows="2"></textarea></div>
      <div class="form-group"><label>Follow-up Date</label><input id="m-followup" type="date"></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._savePrescription(${patientId},${doctorId},${appointmentId})">Save Prescription</button>
      </div>`, 'modal-lg');
    Modals._medCount = 1;
  },

  _medRow(i) {
    return `<div class="form-row med-row" id="med-${i}" style="align-items:center;">
      <div class="form-group"><label>Medicine</label><input class="med-name" placeholder="Medicine name"></div>
      <div class="form-group"><label>Dosage</label><input class="med-dosage" placeholder="500mg"></div>
      <div class="form-group"><label>Frequency</label><input class="med-freq" placeholder="Twice daily"></div>
      <div class="form-group"><label>Duration</label><input class="med-dur" placeholder="7 days"></div>
    </div>`;
  },

  _addMedRow() {
    if (!Modals._medCount) Modals._medCount = 1;
    const div = document.createElement('div');
    div.innerHTML = Modals._medRow(Modals._medCount++);
    document.getElementById('med-list').appendChild(div.firstElementChild);
  },

  async _savePrescription(patientId, doctorId, appointmentId) {
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const pid = patientId || parseInt(document.getElementById('m-patient')?.value);
    const diag = document.getElementById('m-diag').value.trim();
    if (!pid || !diag) { err.textContent = 'Patient and diagnosis are required'; err.classList.remove('hidden'); return; }

    const meds = [];
    document.querySelectorAll('.med-row').forEach(row => {
      const name = row.querySelector('.med-name').value.trim();
      if (name) meds.push({
        name, dosage: row.querySelector('.med-dosage').value,
        frequency: row.querySelector('.med-freq').value,
        duration: row.querySelector('.med-dur').value
      });
    });

    const payload = {
      patient_id: pid, diagnosis: diag, medications: meds,
      instructions: document.getElementById('m-instructions').value,
      follow_up_date: document.getElementById('m-followup').value || null,
    };
    if (doctorId) payload.doctor_id = doctorId;
    if (appointmentId) payload.appointment_id = appointmentId;

    const res = await Api.post('/prescriptions', payload);
    if (res.ok) { toast('Prescription saved', 'success'); closeModal(); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },

  /* ── ADD BILL ───────────────────────────────── */
  async addBill(patientId = null, appointmentId = null) {
    let patientOpts = '';
    if (!patientId) {
      const pRes = await Api.get('/patients?per_page=100');
      const patients = pRes.ok ? pRes.data.items : [];
      patientOpts = `<div class="form-group"><label>Select Patient</label>
        <select id="m-patient">${patients.map(p=>`<option value="${p.id}">${p.name}</option>`).join('')}</select></div>`;
    }
    openModal('Generate Bill', `
      ${patientOpts}
      <div class="form-row">
        <div class="form-group"><label>Consultation Fee (₹)</label><input id="m-consult" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
        <div class="form-group"><label>Medicine Charges (₹)</label><input id="m-medicine" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Lab Charges (₹)</label><input id="m-lab" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
        <div class="form-group"><label>Room Charges (₹)</label><input id="m-room" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
      </div>
      <div class="form-row">
        <div class="form-group"><label>Other Charges (₹)</label><input id="m-other" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
        <div class="form-group"><label>Discount (₹)</label><input id="m-discount" type="number" value="0" min="0" oninput="Modals._calcTotal()"></div>
        <div class="form-group"><label>Tax (%)</label><input id="m-tax" type="number" value="0" min="0" max="100" oninput="Modals._calcTotal()"></div>
      </div>
      <div class="bill-breakdown" style="background:var(--surface-2);border-radius:12px;padding:16px;margin-top:8px;">
        <div class="bill-row"><span>Subtotal</span><span id="bill-subtotal">₹0</span></div>
        <div class="bill-row discount"><span>Discount</span><span id="bill-discount">-₹0</span></div>
        <div class="bill-row"><span>Tax</span><span id="bill-tax-amt">₹0</span></div>
        <div class="bill-row total"><span>TOTAL</span><span id="bill-total" style="color:var(--teal);">₹0</span></div>
      </div>
      <div class="form-group" style="margin-top:8px;"><label>Notes</label><textarea id="m-notes" placeholder="Additional notes..." rows="2"></textarea></div>
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._saveBill(${patientId},${appointmentId})">Generate Bill</button>
      </div>`);
  },

  _calcTotal() {
    const g = id => parseFloat(document.getElementById(id)?.value) || 0;
    const sub = g('m-consult') + g('m-medicine') + g('m-lab') + g('m-room') + g('m-other');
    const disc = g('m-discount');
    const tax = g('m-tax');
    const afterDisc = sub - disc;
    const total = afterDisc + (afterDisc * tax / 100);
    document.getElementById('bill-subtotal').textContent = '₹' + sub.toFixed(2);
    document.getElementById('bill-discount').textContent = '-₹' + disc.toFixed(2);
    document.getElementById('bill-tax-amt').textContent = '₹' + (afterDisc * tax / 100).toFixed(2);
    document.getElementById('bill-total').textContent = '₹' + total.toFixed(2);
  },

  async _saveBill(patientId, appointmentId) {
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const pid = patientId || parseInt(document.getElementById('m-patient')?.value);
    if (!pid) { err.textContent = 'Patient is required'; err.classList.remove('hidden'); return; }
    const g = id => parseFloat(document.getElementById(id)?.value) || 0;
    const res = await Api.post('/billing', {
      patient_id: pid, appointment_id: appointmentId||null,
      consultation_fee: g('m-consult'), medicine_charges: g('m-medicine'),
      lab_charges: g('m-lab'), room_charges: g('m-room'), other_charges: g('m-other'),
      discount: g('m-discount'), tax: g('m-tax'),
      notes: document.getElementById('m-notes').value,
    });
    if (res.ok) { toast('Bill generated', 'success'); closeModal(); App.navigate('billing'); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },

  viewBill(bill) {
    if (typeof bill === 'string') bill = JSON.parse(bill);
    openModal(`Bill #${bill.id} — ${bill.patient_name}`, `
      <div class="detail-grid" style="margin-bottom:16px;">
        ${detailItem('Patient', bill.patient_name)}
        ${detailItem('Date', fmtDate(bill.bill_date))}
        ${detailItem('Status', `<span class="badge badge-${bill.status}">${bill.status}</span>`)}
        ${detailItem('Payment', bill.payment_method || '—')}
      </div>
      <div class="bill-breakdown" style="background:var(--surface-2);border-radius:12px;padding:16px;">
        <div class="bill-row"><span>Consultation Fee</span><span>₹${bill.consultation_fee}</span></div>
        <div class="bill-row"><span>Medicine Charges</span><span>₹${bill.medicine_charges}</span></div>
        <div class="bill-row"><span>Lab Charges</span><span>₹${bill.lab_charges}</span></div>
        <div class="bill-row"><span>Room Charges</span><span>₹${bill.room_charges}</span></div>
        <div class="bill-row"><span>Other Charges</span><span>₹${bill.other_charges}</span></div>
        <div class="bill-row discount"><span>Discount</span><span>-₹${bill.discount}</span></div>
        <div class="bill-row"><span>Tax (${bill.tax}%)</span><span>₹${((bill.total_amount - (bill.consultation_fee+bill.medicine_charges+bill.lab_charges+bill.room_charges+bill.other_charges-bill.discount))).toFixed(2)}</span></div>
        <div class="bill-row total"><span>TOTAL</span><span style="color:var(--teal);">₹${bill.total_amount.toLocaleString()}</span></div>
      </div>
      ${bill.notes ? `<p style="margin-top:12px;color:var(--text-2);font-size:13px;">${bill.notes}</p>` : ''}
      <div class="modal-footer"><button class="btn btn-outline" onclick="closeModal()">Close</button></div>`);
  },

  /* ── EDIT PROFILE ───────────────────────────── */
  async editProfile() {
    const u = Auth.currentUser;
    const p = u.profile || {};
    openModal('Edit Profile', `
      <div class="form-row">
        <div class="form-group"><label>Full Name</label><input id="m-name" value="${u.name}"></div>
        <div class="form-group"><label>Phone</label><input id="m-phone" value="${u.phone||''}"></div>
      </div>
      <div class="form-group"><label>New Password (leave blank to keep)</label>
        <input id="m-pass" type="password" placeholder="Min 8 characters"></div>
      ${u.role === 'patient' ? `
        <div class="form-row">
          <div class="form-group"><label>Age</label><input id="m-age" type="number" value="${p.age||''}"></div>
          <div class="form-group"><label>Gender</label>
            <select id="m-gender">${['','Male','Female','Other'].map(g=>`<option ${p.gender===g?'selected':''}>${g}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Blood Group</label>
            <select id="m-blood">${['','A+','A-','B+','B-','O+','O-','AB+','AB-'].map(b=>`<option ${p.blood_group===b?'selected':''}>${b}</option>`).join('')}</select>
          </div>
        </div>
        <div class="form-group"><label>Address</label><input id="m-address" value="${p.address||''}"></div>
        <div class="form-group"><label>Emergency Contact</label><input id="m-emergency" value="${p.emergency_contact||''}"></div>
        <div class="form-group"><label>Allergies</label><input id="m-allergies" value="${p.allergies||''}"></div>
        <div class="form-group"><label>Medical History</label><textarea id="m-history" rows="3">${p.medical_history||''}</textarea></div>
      ` : ''}
      ${u.role === 'doctor' ? `
        <div class="form-row">
          <div class="form-group"><label>Specialization</label><input id="m-spec" value="${p.specialization||''}"></div>
          <div class="form-group"><label>Consultation Fee</label><input id="m-fee" type="number" value="${p.consultation_fee||500}"></div>
        </div>
        <div class="form-group"><label>Bio</label><textarea id="m-bio" rows="3">${p.bio||''}</textarea></div>
      ` : ''}
      <div id="m-error" class="alert alert-error hidden"></div>
      <div class="modal-footer">
        <button class="btn btn-outline" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="Modals._saveProfile()">Save Changes</button>
      </div>`);
  },

  async _saveProfile() {
    const u = Auth.currentUser;
    const err = document.getElementById('m-error');
    err.classList.add('hidden');
    const payload = {
      name: document.getElementById('m-name').value.trim(),
      phone: document.getElementById('m-phone').value,
    };
    const pass = document.getElementById('m-pass')?.value;
    if (pass) { if (pass.length < 8) { err.textContent = 'Password must be ≥ 8 chars'; err.classList.remove('hidden'); return; } payload.password = pass; }
    if (u.role === 'patient') {
      Object.assign(payload, {
        age: document.getElementById('m-age')?.value,
        gender: document.getElementById('m-gender')?.value,
        blood_group: document.getElementById('m-blood')?.value,
        address: document.getElementById('m-address')?.value,
        emergency_contact: document.getElementById('m-emergency')?.value,
        allergies: document.getElementById('m-allergies')?.value,
        medical_history: document.getElementById('m-history')?.value,
      });
    }
    if (u.role === 'doctor') {
      Object.assign(payload, {
        specialization: document.getElementById('m-spec')?.value,
        consultation_fee: document.getElementById('m-fee')?.value,
        bio: document.getElementById('m-bio')?.value,
      });
    }
    const res = await Api.put('/me', payload);
    if (res.ok) { Auth.currentUser = res.data; localStorage.setItem('hms_user', JSON.stringify(res.data)); toast('Profile updated!', 'success'); closeModal(); App.navigate('profile'); }
    else { err.textContent = res.data.error; err.classList.remove('hidden'); }
  },
};

/* ═══════════════ APP ════════════════════════════ */
const App = {
  currentPage: null,

  navConfig: {
    admin: [
      { section: 'Overview' },
      { id: 'dashboard', label: 'Dashboard', icon: '📊' },
      { section: 'Management' },
      { id: 'patients', label: 'Patients', icon: '🧑‍🤝‍🧑' },
      { id: 'doctors', label: 'Doctors', icon: '👨‍⚕️' },
      { id: 'appointments', label: 'Appointments', icon: '📅' },
      { section: 'Records' },
      { id: 'prescriptions', label: 'Prescriptions', icon: '💊' },
      { id: 'billing', label: 'Billing', icon: '💳' },
      { section: 'Account' },
      { id: 'profile', label: 'My Profile', icon: '👤' },
    ],
    doctor: [
      { section: 'Overview' },
      { id: 'dashboard', label: 'Dashboard', icon: '📊' },
      { section: 'Patients' },
      { id: 'patients', label: 'Patient List', icon: '🧑‍🤝‍🧑' },
      { id: 'appointments', label: 'Appointments', icon: '📅' },
      { id: 'prescriptions', label: 'Prescriptions', icon: '💊' },
      { section: 'Account' },
      { id: 'profile', label: 'My Profile', icon: '👤' },
    ],
    patient: [
      { section: 'Overview' },
      { id: 'dashboard', label: 'Dashboard', icon: '📊' },
      { section: 'My Health' },
      { id: 'book-appointment', label: 'Book Appointment', icon: '🗓' },
      { id: 'appointments', label: 'My Appointments', icon: '📅' },
      { id: 'prescriptions', label: 'Prescriptions', icon: '💊' },
      { id: 'billing', label: 'My Bills', icon: '💳' },
      { section: 'Account' },
      { id: 'profile', label: 'My Profile', icon: '👤' },
    ],
  },

  buildNav() {
    const role = Auth.currentUser?.role || 'patient';
    const items = this.navConfig[role] || this.navConfig.patient;
    const nav = document.getElementById('sidebar-nav');
    nav.innerHTML = items.map(item => {
      if (item.section) return `<div class="nav-section">${item.section}</div>`;
      return `<button class="nav-item" id="nav-${item.id}" onclick="App.navigate('${item.id}')">
        <span class="nav-icon">${item.icon}</span>${item.label}</button>`;
    }).join('');
  },

  async navigate(page) {
    this.currentPage = page;

    // Update active nav
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const navEl = document.getElementById(`nav-${page}`);
    if (navEl) navEl.classList.add('active');

    // Close mobile sidebar
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-overlay').classList.add('hidden');

    // Show loading
    const main = document.getElementById('main-content');
    main.innerHTML = `<div class="loading-state"><div class="spinner"></div><p>Loading...</p></div>`;

    try {
      let html = '';
      switch (page) {
        case 'dashboard': html = await Pages.dashboard(); break;
        case 'patients': html = await Pages.patients(); break;
        case 'doctors': html = await Pages.doctors(); break;
        case 'appointments': html = await Pages.appointments(); break;
        case 'book-appointment': html = await Pages.bookAppointment(); break;
        case 'prescriptions': html = await Pages.prescriptions(); break;
        case 'billing': html = await Pages.billing(); break;
        case 'profile': html = await Pages.profile(); break;
        default: html = `<div class="page"><h1 class="page-title">Page not found</h1></div>`;
      }
      main.innerHTML = html || '';
    } catch (err) {
      console.error(err);
      main.innerHTML = `<div class="alert alert-error">Error loading page: ${err.message}</div>`;
    }
  },

  async init() {
    const user = await Auth.loadUser();
    if (!user) { Auth.logout(); return; }

    document.getElementById('auth-container').classList.add('hidden');
    document.getElementById('app-container').classList.remove('hidden');

    // Set user info in sidebar
    document.getElementById('user-avatar-text').textContent = user.name[0];
    document.getElementById('sidebar-user-name').textContent = user.name;
    document.getElementById('sidebar-user-role').textContent = user.role.charAt(0).toUpperCase() + user.role.slice(1);

    this.buildNav();
    await this.navigate('dashboard');
  },
};

/* ═══════════════ THEME ══════════════════════════ */
function toggleTheme() {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
  document.getElementById('theme-icon').textContent = isDark ? '🌙' : '☀️';
  localStorage.setItem('hms_theme', isDark ? 'light' : 'dark');
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebar-overlay');
  sidebar.classList.toggle('open');
  overlay.classList.toggle('hidden');
}

/* ═══════════════ BOOTSTRAP ══════════════════════ */
window.addEventListener('DOMContentLoaded', () => {
  // Restore theme
  const theme = localStorage.getItem('hms_theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';

  // Auto-login if token exists
  if (Api.token && localStorage.getItem('hms_user')) {
    App.init();
  }
});
