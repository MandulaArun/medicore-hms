from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Patient
from utils.decorators import role_required

patients_bp = Blueprint('patients', __name__)

@patients_bp.route('', methods=['GET'])
@jwt_required()
def get_patients():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    search = request.args.get('search', '')

    query = Patient.query.join(User)
    if search:
        query = query.filter(User.name.ilike(f'%{search}%') | User.email.ilike(f'%{search}%'))

    if user.role == 'patient':
        if user.patient_profile:
            return jsonify({'items': [user.patient_profile.to_dict()], 'total': 1}), 200
        return jsonify({'items': [], 'total': 0}), 200

    total = query.count()
    patients = query.offset((page - 1) * per_page).limit(per_page).all()
    return jsonify({
        'items': [p.to_dict() for p in patients],
        'total': total,
        'page': page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@patients_bp.route('/<int:patient_id>', methods=['GET'])
@jwt_required()
def get_patient(patient_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    patient = Patient.query.get_or_404(patient_id)

    if user.role == 'patient' and (not user.patient_profile or user.patient_profile.id != patient_id):
        return jsonify({'error': 'Access forbidden'}), 403

    return jsonify(patient.to_dict()), 200


@patients_bp.route('', methods=['POST'])
@role_required('admin')
def create_patient():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('name'):
        return jsonify({'error': 'Name and email are required'}), 400

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(
        name=data['name'].strip(),
        email=data['email'].strip().lower(),
        role='patient',
        phone=data.get('phone', '')
    )
    user.set_password(data.get('password', 'Patient@123'))
    db.session.add(user)
    db.session.flush()

    patient = Patient(
        user_id=user.id,
        age=data.get('age'),
        gender=data.get('gender', ''),
        blood_group=data.get('blood_group', ''),
        address=data.get('address', ''),
        emergency_contact=data.get('emergency_contact', ''),
        medical_history=data.get('medical_history', ''),
        allergies=data.get('allergies', '')
    )
    db.session.add(patient)
    db.session.commit()
    return jsonify({'message': 'Patient created', 'patient': patient.to_dict()}), 201


@patients_bp.route('/<int:patient_id>', methods=['PUT'])
@jwt_required()
def update_patient(patient_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    patient = Patient.query.get_or_404(patient_id)

    if user.role == 'patient' and (not user.patient_profile or user.patient_profile.id != patient_id):
        return jsonify({'error': 'Access forbidden'}), 403

    data = request.get_json()
    for field in ['age', 'gender', 'blood_group', 'address', 'emergency_contact', 'medical_history', 'allergies']:
        if field in data:
            setattr(patient, field, data[field])

    if 'name' in data:
        patient.user.name = data['name']
    if 'phone' in data:
        patient.user.phone = data['phone']

    db.session.commit()
    return jsonify({'message': 'Patient updated', 'patient': patient.to_dict()}), 200


@patients_bp.route('/<int:patient_id>', methods=['DELETE'])
@role_required('admin')
def delete_patient(patient_id):
    patient = Patient.query.get_or_404(patient_id)
    user = patient.user
    db.session.delete(patient)
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': 'Patient deleted'}), 200


@patients_bp.route('/<int:patient_id>/history', methods=['GET'])
@jwt_required()
def get_patient_history(patient_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    patient = Patient.query.get_or_404(patient_id)

    if user.role == 'patient' and (not user.patient_profile or user.patient_profile.id != patient_id):
        return jsonify({'error': 'Access forbidden'}), 403

    appointments = patient.appointments.order_by(db.text('appointment_date DESC')).all()
    prescriptions = patient.prescriptions.order_by(db.text('created_at DESC')).all()
    bills = patient.bills.order_by(db.text('bill_date DESC')).all()

    return jsonify({
        'patient': patient.to_dict(),
        'appointments': [a.to_dict() for a in appointments],
        'prescriptions': [p.to_dict() for p in prescriptions],
        'bills': [b.to_dict() for b in bills]
    }), 200
