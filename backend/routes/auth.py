from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, create_refresh_token, jwt_required, get_jwt_identity
from extensions import db
from models import User, Patient, Doctor
import re

auth_bp = Blueprint('auth', __name__)

def is_valid_email(email):
    return re.match(r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$', email)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')
    role = data.get('role', 'patient')
    phone = data.get('phone', '')

    if not name or not email or not password:
        return jsonify({'error': 'Name, email, and password are required'}), 400
    if not is_valid_email(email):
        return jsonify({'error': 'Invalid email format'}), 400
    if len(password) < 8:
        return jsonify({'error': 'Password must be at least 8 characters'}), 400
    if role not in ['patient', 'doctor', 'admin']:
        return jsonify({'error': 'Invalid role'}), 400
    if User.query.filter_by(email=email).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(name=name, email=email, role=role, phone=phone)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    if role == 'patient':
        patient = Patient(
            user_id=user.id,
            age=data.get('age'),
            gender=data.get('gender', ''),
            blood_group=data.get('blood_group', ''),
            address=data.get('address', '')
        )
        db.session.add(patient)
    elif role == 'doctor':
        doctor = Doctor(
            user_id=user.id,
            specialization=data.get('specialization', 'General'),
            qualification=data.get('qualification', ''),
            consultation_fee=data.get('consultation_fee', 500.0),
            department=data.get('department', '')
        )
        db.session.add(doctor)

    db.session.commit()
    access_token = create_access_token(identity=user.id)
    refresh_token = create_refresh_token(identity=user.id)

    return jsonify({
        'message': 'Registration successful',
        'access_token': access_token,
        'refresh_token': refresh_token,
        'user': user.to_dict()
    }), 201


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    if not data:
        return jsonify({'error': 'No data provided'}), 400

    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({'error': 'Invalid email or password'}), 401
    if not user.is_active:
        return jsonify({'error': 'Account deactivated. Contact admin.'}), 403

    access_token = create_access_token(identity=user.id)
    refresh_token = create_refresh_token(identity=user.id)

    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'refresh_token': refresh_token,
        'user': user.to_dict()
    }), 200


@auth_bp.route('/refresh', methods=['POST'])
@jwt_required(refresh=True)
def refresh():
    user_id = get_jwt_identity()
    access_token = create_access_token(identity=user_id)
    return jsonify({'access_token': access_token}), 200


@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    result = user.to_dict()
    if user.role == 'patient' and user.patient_profile:
        result['profile'] = user.patient_profile.to_dict()
    elif user.role == 'doctor' and user.doctor_profile:
        result['profile'] = user.doctor_profile.to_dict()
    return jsonify(result), 200


@auth_bp.route('/me', methods=['PUT'])
@jwt_required()
def update_profile():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    if not user:
        return jsonify({'error': 'User not found'}), 404

    data = request.get_json()
    if data.get('name'):
        user.name = data['name'].strip()
    if data.get('phone'):
        user.phone = data['phone']
    if data.get('password'):
        if len(data['password']) < 8:
            return jsonify({'error': 'Password must be at least 8 characters'}), 400
        user.set_password(data['password'])

    if user.role == 'patient' and user.patient_profile:
        p = user.patient_profile
        for field in ['age', 'gender', 'blood_group', 'address', 'emergency_contact', 'medical_history', 'allergies']:
            if field in data:
                setattr(p, field, data[field])

    elif user.role == 'doctor' and user.doctor_profile:
        d = user.doctor_profile
        for field in ['specialization', 'qualification', 'experience_years', 'consultation_fee',
                      'available_days', 'available_from', 'available_to', 'department', 'bio']:
            if field in data:
                setattr(d, field, data[field])

    db.session.commit()
    return jsonify({'message': 'Profile updated', 'user': user.to_dict()}), 200


@auth_bp.route('/dashboard/stats', methods=['GET'])
@jwt_required()
def dashboard_stats():
    from models import Patient, Doctor, Appointment, Bill
    from datetime import date, datetime

    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    today = date.today()

    if user.role == 'admin':
        total_patients = Patient.query.count()
        total_doctors = Doctor.query.count()
        today_appointments = Appointment.query.filter_by(appointment_date=today).count()
        pending_appointments = Appointment.query.filter_by(status='pending').count()
        total_revenue = db.session.query(db.func.sum(Bill.total_amount)).filter_by(status='paid').scalar() or 0

        monthly_appointments = []
        from datetime import timedelta
        for i in range(6, -1, -1):
            d = today - timedelta(days=i * 30)
            count = Appointment.query.filter(
                db.extract('month', Appointment.appointment_date) == d.month,
                db.extract('year', Appointment.appointment_date) == d.year
            ).count()
            monthly_appointments.append({
                'month': d.strftime('%b %Y'),
                'count': count
            })

        return jsonify({
            'total_patients': total_patients,
            'total_doctors': total_doctors,
            'today_appointments': today_appointments,
            'pending_appointments': pending_appointments,
            'total_revenue': round(total_revenue, 2),
            'monthly_appointments': monthly_appointments
        }), 200

    elif user.role == 'doctor' and user.doctor_profile:
        doctor_id = user.doctor_profile.id
        upcoming = Appointment.query.filter(
            Appointment.doctor_id == doctor_id,
            Appointment.appointment_date >= today,
            Appointment.status == 'approved'
        ).count()
        pending = Appointment.query.filter_by(doctor_id=doctor_id, status='pending').count()
        total_patients_seen = Appointment.query.filter_by(doctor_id=doctor_id, status='completed').count()
        today_count = Appointment.query.filter_by(doctor_id=doctor_id, appointment_date=today).count()

        return jsonify({
            'upcoming_appointments': upcoming,
            'pending_requests': pending,
            'total_patients_seen': total_patients_seen,
            'today_appointments': today_count
        }), 200

    elif user.role == 'patient' and user.patient_profile:
        patient_id = user.patient_profile.id
        upcoming = Appointment.query.filter(
            Appointment.patient_id == patient_id,
            Appointment.appointment_date >= today,
            Appointment.status.in_(['approved', 'pending'])
        ).count()
        completed = Appointment.query.filter_by(patient_id=patient_id, status='completed').count()
        total_bills = Bill.query.filter_by(patient_id=patient_id).count()
        pending_bills = Bill.query.filter_by(patient_id=patient_id, status='pending').count()

        return jsonify({
            'upcoming_appointments': upcoming,
            'completed_appointments': completed,
            'total_bills': total_bills,
            'pending_bills': pending_bills
        }), 200

    return jsonify({}), 200
