# MediCore — Hospital Management System

A full-stack Hospital Management System built with **Flask** (Python) and vanilla **HTML/CSS/JS**.

---

## 🚀 Quick Start

### 1. Set Up the Backend

```bash
cd backend

# Create and activate a virtual environment
python -m venv venv
source venv/bin/activate          # macOS/Linux
venv\Scripts\activate.bat         # Windows

# Install dependencies
pip install -r requirements.txt

# Run the Flask server
python app.py
```

The API will be live at: **http://localhost:5000**

### 2. Open the Frontend

Simply open `frontend/index.html` in your browser.
> For a better experience, serve it via a local server:
> ```bash
> cd frontend
> python -m http.server 8080
> ```
> Then visit: **http://localhost:8080**

---

## 🔑 Demo Credentials

| Role    | Email                  | Password     |
|---------|------------------------|--------------|
| Admin   | admin@hospital.com     | Admin@123    |
| Doctor  | priya@hospital.com     | Doctor@123   |
| Patient | arjun@email.com        | Patient@123  |

---

## 📁 Project Structure

```
hospital_management/
│
├── backend/
│   ├── app.py              ← Flask entry point + DB seeding
│   ├── config.py           ← App configuration (dev/prod)
│   ├── extensions.py       ← Flask extensions (db, jwt, bcrypt, cors)
│   ├── models.py           ← SQLAlchemy models (User, Patient, Doctor, etc.)
│   ├── requirements.txt    ← Python dependencies
│   ├── routes/
│   │   ├── auth.py         ← /login, /register, /me, /dashboard/stats
│   │   ├── patients.py     ← /patients CRUD + history
│   │   ├── doctors.py      ← /doctors CRUD + specializations
│   │   ├── appointments.py ← /appointments + booking + slot picker
│   │   ├── prescriptions.py← /prescriptions CRUD
│   │   └── billing.py      ← /billing CRUD + revenue summary
│   └── utils/
│       └── decorators.py   ← role_required, validate_fields, paginate_query
│
└── frontend/
    ├── index.html          ← Single-page app shell
    ├── css/
    │   └── style.css       ← Full styling (light/dark themes, responsive)
    └── js/
        ├── api.js          ← HTTP layer with JWT + auto-refresh
        ├── auth.js         ← Login, register, logout logic
        ├── pages.js        ← All page renderers (dashboard, patients, etc.)
        └── app.js          ← Navigation, modals, helpers, initialization
```

---

## ✨ Features

### Authentication & Roles
- JWT-based auth with refresh tokens
- Bcrypt password hashing (never plain text)
- Three roles: **Admin**, **Doctor**, **Patient**
- Role-based route protection (frontend + backend)

### Admin
- Dashboard with stats: patients, doctors, appointments, revenue
- Monthly appointments bar chart
- Full CRUD for patients and doctors
- Approve/reject/complete appointments
- Generate and mark bills as paid
- View all prescriptions

### Doctor
- Dashboard with upcoming appointments
- View assigned appointments → approve/reject/complete
- Write prescriptions with medication table
- Generate bills for patients

### Patient
- Book appointments (with slot picker — no double booking)
- View and cancel appointments
- View prescriptions and medical history
- View billing records

### Core Modules
| Module | Endpoints |
|--------|-----------|
| Auth | `/login`, `/register`, `/me`, `/dashboard/stats` |
| Patients | `/patients` (CRUD + history) |
| Doctors | `/doctors` (CRUD + specializations) |
| Appointments | `/appointments` (CRUD + slots + status) |
| Prescriptions | `/prescriptions` (CRUD) |
| Billing | `/billing` (CRUD + revenue + mark paid) |

---

## 🔒 Security

- Passwords hashed with **bcrypt** (12 rounds in dev, 14 in prod)
- JWT tokens expire after **8 hours**; refresh tokens after **30 days**
- Input validation on all endpoints
- CORS configured for cross-origin frontend access
- Role-based access control on every protected route
- SQL injection protection via SQLAlchemy ORM

---

## 🗄️ Database Schema

| Table | Key Fields |
|-------|-----------|
| `users` | id, name, email, password_hash, role, phone |
| `patients` | id, user_id, age, gender, blood_group, medical_history |
| `doctors` | id, user_id, specialization, fee, availability |
| `appointments` | id, patient_id, doctor_id, date, time, status |
| `prescriptions` | id, patient_id, doctor_id, diagnosis, medications (JSON) |
| `bills` | id, patient_id, consultation_fee, medicine/lab charges, total |

---

## 🎨 UI Features

- Light/Dark mode toggle (persisted in localStorage)
- Responsive layout (mobile sidebar drawer)
- Animated page transitions
- Toast notifications
- Modal dialogs for all CRUD operations
- Live time slot picker for appointment booking
- Interactive bar chart for admin analytics
- Paginated tables with search

---

## 🔧 Production Deployment

1. Change `SECRET_KEY` and `JWT_SECRET_KEY` to strong random strings
2. Set `DATABASE_URL` to a MySQL/PostgreSQL connection string
3. Set `FLASK_ENV=production` to enable production config
4. Serve frontend with Nginx, configure backend with Gunicorn
5. Enable HTTPS (required for secure cookies)

```bash
# Example Gunicorn start
gunicorn -w 4 -b 0.0.0.0:5000 "app:create_app('production')"
```
