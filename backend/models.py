from datetime import datetime
from extensions import db, bcrypt

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False, default='patient')  # admin | doctor | patient
    phone = db.Column(db.String(20))
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    patient_profile = db.relationship('Patient', backref='user', uselist=False, cascade='all, delete-orphan')
    doctor_profile = db.relationship('Doctor', backref='user', uselist=False, cascade='all, delete-orphan')

    def set_password(self, password):
        self.password_hash = bcrypt.generate_password_hash(password).decode('utf-8')

    def check_password(self, password):
        return bcrypt.check_password_hash(self.password_hash, password)

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'email': self.email,
            'role': self.role,
            'phone': self.phone,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat()
        }


class Patient(db.Model):
    __tablename__ = 'patients'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    age = db.Column(db.Integer)
    gender = db.Column(db.String(10))
    blood_group = db.Column(db.String(5))
    address = db.Column(db.Text)
    emergency_contact = db.Column(db.String(20))
    medical_history = db.Column(db.Text)
    allergies = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    appointments = db.relationship('Appointment', backref='patient', lazy='dynamic', cascade='all, delete-orphan')
    prescriptions = db.relationship('Prescription', backref='patient', lazy='dynamic', cascade='all, delete-orphan')
    bills = db.relationship('Bill', backref='patient', lazy='dynamic', cascade='all, delete-orphan')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.user.name,
            'email': self.user.email,
            'phone': self.user.phone,
            'age': self.age,
            'gender': self.gender,
            'blood_group': self.blood_group,
            'address': self.address,
            'emergency_contact': self.emergency_contact,
            'medical_history': self.medical_history,
            'allergies': self.allergies,
            'created_at': self.created_at.isoformat()
        }


class Doctor(db.Model):
    __tablename__ = 'doctors'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    specialization = db.Column(db.String(100), nullable=False)
    qualification = db.Column(db.String(200))
    experience_years = db.Column(db.Integer, default=0)
    consultation_fee = db.Column(db.Float, default=500.0)
    available_days = db.Column(db.String(100), default='Mon,Tue,Wed,Thu,Fri')
    available_from = db.Column(db.String(10), default='09:00')
    available_to = db.Column(db.String(10), default='17:00')
    is_available = db.Column(db.Boolean, default=True)
    department = db.Column(db.String(100))
    bio = db.Column(db.Text)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    appointments = db.relationship('Appointment', backref='doctor', lazy='dynamic')
    prescriptions = db.relationship('Prescription', backref='doctor', lazy='dynamic')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'name': self.user.name,
            'email': self.user.email,
            'phone': self.user.phone,
            'specialization': self.specialization,
            'qualification': self.qualification,
            'experience_years': self.experience_years,
            'consultation_fee': self.consultation_fee,
            'available_days': self.available_days,
            'available_from': self.available_from,
            'available_to': self.available_to,
            'is_available': self.is_available,
            'department': self.department,
            'bio': self.bio
        }


class Appointment(db.Model):
    __tablename__ = 'appointments'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    appointment_date = db.Column(db.Date, nullable=False)
    appointment_time = db.Column(db.String(10), nullable=False)
    status = db.Column(db.String(20), default='pending')  # pending | approved | rejected | completed | cancelled
    reason = db.Column(db.Text)
    notes = db.Column(db.Text)
    type = db.Column(db.String(30), default='consultation')  # consultation | follow-up | emergency
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.user.name,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.user.name,
            'doctor_specialization': self.doctor.specialization,
            'appointment_date': self.appointment_date.isoformat(),
            'appointment_time': self.appointment_time,
            'status': self.status,
            'reason': self.reason,
            'notes': self.notes,
            'type': self.type,
            'created_at': self.created_at.isoformat()
        }


class Prescription(db.Model):
    __tablename__ = 'prescriptions'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey('doctors.id'), nullable=False)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.id'))
    diagnosis = db.Column(db.Text, nullable=False)
    medications = db.Column(db.Text)  # JSON string
    instructions = db.Column(db.Text)
    follow_up_date = db.Column(db.Date)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    appointment = db.relationship('Appointment', backref='prescriptions')

    def to_dict(self):
        import json
        try:
            meds = json.loads(self.medications) if self.medications else []
        except Exception:
            meds = []
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.user.name,
            'doctor_id': self.doctor_id,
            'doctor_name': self.doctor.user.name,
            'doctor_specialization': self.doctor.specialization,
            'appointment_id': self.appointment_id,
            'diagnosis': self.diagnosis,
            'medications': meds,
            'instructions': self.instructions,
            'follow_up_date': self.follow_up_date.isoformat() if self.follow_up_date else None,
            'created_at': self.created_at.isoformat()
        }


class Bill(db.Model):
    __tablename__ = 'bills'
    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey('patients.id'), nullable=False)
    appointment_id = db.Column(db.Integer, db.ForeignKey('appointments.id'))
    consultation_fee = db.Column(db.Float, default=0.0)
    medicine_charges = db.Column(db.Float, default=0.0)
    lab_charges = db.Column(db.Float, default=0.0)
    room_charges = db.Column(db.Float, default=0.0)
    other_charges = db.Column(db.Float, default=0.0)
    discount = db.Column(db.Float, default=0.0)
    tax = db.Column(db.Float, default=0.0)
    total_amount = db.Column(db.Float, default=0.0)
    status = db.Column(db.String(20), default='pending')  # pending | paid | cancelled
    payment_method = db.Column(db.String(30))
    notes = db.Column(db.Text)
    bill_date = db.Column(db.DateTime, default=datetime.utcnow)
    paid_at = db.Column(db.DateTime)

    appointment = db.relationship('Appointment', backref='bill')

    def calculate_total(self):
        subtotal = ((self.consultation_fee or 0) + (self.medicine_charges or 0) +
                    (self.lab_charges or 0) + (self.room_charges or 0) + (self.other_charges or 0))
        self.total_amount = round(max(subtotal, 0), 2)
        return self.total_amount

    def to_dict(self):
        return {
            'id': self.id,
            'patient_id': self.patient_id,
            'patient_name': self.patient.user.name,
            'appointment_id': self.appointment_id,
            'consultation_fee': self.consultation_fee,
            'medicine_charges': self.medicine_charges,
            'lab_charges': self.lab_charges,
            'room_charges': self.room_charges,
            'other_charges': self.other_charges,
            'discount': self.discount,
            'tax': self.tax,
            'total_amount': self.total_amount,
            'status': self.status,
            'payment_method': self.payment_method,
            'notes': self.notes,
            'bill_date': self.bill_date.isoformat(),
            'paid_at': self.paid_at.isoformat() if self.paid_at else None
        }
