import os
from flask import Flask, jsonify
from config import config
from extensions import db, jwt, bcrypt, cors

def create_app(config_name='default'):
    app = Flask(__name__)
    app.config.from_object(config[config_name])

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": "*"}}, supports_credentials=True)

    # Register blueprints
    from routes.auth import auth_bp
    from routes.patients import patients_bp
    from routes.doctors import doctors_bp
    from routes.appointments import appointments_bp
    from routes.prescriptions import prescriptions_bp
    from routes.billing import billing_bp

    app.register_blueprint(auth_bp, url_prefix='/api')
    app.register_blueprint(patients_bp, url_prefix='/api/patients')
    app.register_blueprint(doctors_bp, url_prefix='/api/doctors')
    app.register_blueprint(appointments_bp, url_prefix='/api/appointments')
    app.register_blueprint(prescriptions_bp, url_prefix='/api/prescriptions')
    app.register_blueprint(billing_bp, url_prefix='/api/billing')

    # Health check
    @app.route('/api/health')
    def health():
        return jsonify({'status': 'ok', 'message': 'Hospital Management System API is running'}), 200

    # JWT error handlers
    @jwt.expired_token_loader
    def expired_token_callback(jwt_header, jwt_payload):
        return jsonify({'error': 'Token has expired. Please log in again.'}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(error):
        return jsonify({'error': 'Invalid token'}), 401

    @jwt.unauthorized_loader
    def missing_token_callback(error):
        return jsonify({'error': 'Authorization token is missing'}), 401

    # Global error handlers
    @app.errorhandler(404)
    def not_found(e):
        return jsonify({'error': 'Resource not found'}), 404

    @app.errorhandler(500)
    def server_error(e):
        return jsonify({'error': 'Internal server error'}), 500

    with app.app_context():
        db.create_all()
        seed_data(app)

    return app


def seed_data(app):
    """Seed the database with initial demo data."""
    from models import User, Patient, Doctor, Appointment, Prescription, Bill
    from datetime import date, timedelta
    import json

    if User.query.count() > 0:
        return  # Already seeded

    print("Seeding database with demo data...")

    # Admin user
    admin = User(name='Dr. Admin Singh', email='admin@hospital.com', role='admin', phone='9876543210')
    admin.set_password('Admin@123')
    db.session.add(admin)

    # Doctors
    doctors_data = [
        {'name': 'Dr. Priya Sharma', 'email': 'priya@hospital.com', 'phone': '9811111111',
         'spec': 'Cardiology', 'qual': 'MBBS, MD Cardiology', 'exp': 12, 'fee': 800, 'dept': 'Cardiology'},
        {'name': 'Dr. Rahul Mehta', 'email': 'rahul@hospital.com', 'phone': '9822222222',
         'spec': 'Neurology', 'qual': 'MBBS, DM Neurology', 'exp': 8, 'fee': 1000, 'dept': 'Neurology'},
        {'name': 'Dr. Ananya Patel', 'email': 'ananya@hospital.com', 'phone': '9833333333',
         'spec': 'Pediatrics', 'qual': 'MBBS, MD Pediatrics', 'exp': 6, 'fee': 600, 'dept': 'Pediatrics'},
        {'name': 'Dr. Vikram Nair', 'email': 'vikram@hospital.com', 'phone': '9844444444',
         'spec': 'Orthopedics', 'qual': 'MBBS, MS Orthopedics', 'exp': 15, 'fee': 900, 'dept': 'Orthopedics'},
    ]

    doctor_objects = []
    for d in doctors_data:
        u = User(name=d['name'], email=d['email'], role='doctor', phone=d['phone'])
        u.set_password('Doctor@123')
        db.session.add(u)
        db.session.flush()
        doc = Doctor(user_id=u.id, specialization=d['spec'], qualification=d['qual'],
                     experience_years=d['exp'], consultation_fee=d['fee'], department=d['dept'])
        db.session.add(doc)
        doctor_objects.append(doc)

    # Patients
    patients_data = [
        {'name': 'Arjun Kumar', 'email': 'arjun@email.com', 'phone': '9800000001',
         'age': 35, 'gender': 'Male', 'blood': 'O+', 'history': 'Hypertension'},
        {'name': 'Sunita Devi', 'email': 'sunita@email.com', 'phone': '9800000002',
         'age': 28, 'gender': 'Female', 'blood': 'A+', 'history': 'Diabetes Type 2'},
        {'name': 'Ravi Patel', 'email': 'ravi@email.com', 'phone': '9800000003',
         'age': 45, 'gender': 'Male', 'blood': 'B+', 'history': 'Asthma'},
    ]

    patient_objects = []
    for p in patients_data:
        u = User(name=p['name'], email=p['email'], role='patient', phone=p['phone'])
        u.set_password('Patient@123')
        db.session.add(u)
        db.session.flush()
        pat = Patient(user_id=u.id, age=p['age'], gender=p['gender'],
                      blood_group=p['blood'], medical_history=p['history'])
        db.session.add(pat)
        patient_objects.append(pat)

    db.session.flush()

    # Sample appointments
    today = date.today()
    apts_data = [
        (patient_objects[0], doctor_objects[0], today + timedelta(days=1), '10:00', 'approved', 'Chest pain checkup'),
        (patient_objects[1], doctor_objects[2], today + timedelta(days=2), '11:30', 'pending', 'Routine checkup'),
        (patient_objects[2], doctor_objects[3], today - timedelta(days=3), '09:00', 'completed', 'Knee pain'),
        (patient_objects[0], doctor_objects[1], today - timedelta(days=7), '14:00', 'completed', 'Headache follow-up'),
    ]

    apt_objects = []
    for pat, doc, dt, tm, st, reason in apts_data:
        apt = Appointment(patient_id=pat.id, doctor_id=doc.id, appointment_date=dt,
                          appointment_time=tm, status=st, reason=reason)
        db.session.add(apt)
        apt_objects.append(apt)

    db.session.flush()

    # Sample prescriptions
    meds = json.dumps([
        {"name": "Amlodipine", "dosage": "5mg", "frequency": "Once daily", "duration": "30 days"},
        {"name": "Aspirin", "dosage": "75mg", "frequency": "Once daily", "duration": "30 days"}
    ])
    presc = Prescription(patient_id=patient_objects[0].id, doctor_id=doctor_objects[0].id,
                         appointment_id=apt_objects[3].id, diagnosis='Hypertension - Stage 1',
                         medications=meds, instructions='Avoid salty foods. Exercise regularly.')
    db.session.add(presc)

    # Sample bill
    bill = Bill(patient_id=patient_objects[2].id, appointment_id=apt_objects[2].id,
                consultation_fee=900, medicine_charges=350, lab_charges=500,
                tax=5, status='paid', payment_method='cash')
    bill.calculate_total()
    db.session.add(bill)

    db.session.commit()
    print("✓ Database seeded successfully!")
    print("\nDemo Credentials:")
    print("  Admin:   admin@hospital.com / Admin@123")
    print("  Doctor:  priya@hospital.com / Doctor@123")
    print("  Patient: arjun@email.com / Patient@123")


if __name__ == '__main__':
    app = create_app('development')
    app.run(debug=True, host='0.0.0.0', port=5000)
