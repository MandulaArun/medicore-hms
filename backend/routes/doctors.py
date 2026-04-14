from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Doctor
from utils.decorators import role_required

doctors_bp = Blueprint('doctors', __name__)

@doctors_bp.route('', methods=['GET'])
@jwt_required()
def get_doctors():
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    search = request.args.get('search', '')
    specialization = request.args.get('specialization', '')
    available_only = request.args.get('available', 'false').lower() == 'true'

    query = Doctor.query.join(User)
    if search:
        query = query.filter(User.name.ilike(f'%{search}%') | Doctor.specialization.ilike(f'%{search}%'))
    if specialization:
        query = query.filter(Doctor.specialization.ilike(f'%{specialization}%'))
    if available_only:
        query = query.filter(Doctor.is_available == True)

    total = query.count()
    doctors = query.offset((page - 1) * per_page).limit(per_page).all()
    return jsonify({
        'items': [d.to_dict() for d in doctors],
        'total': total,
        'page': page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@doctors_bp.route('/<int:doctor_id>', methods=['GET'])
@jwt_required()
def get_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    return jsonify(doctor.to_dict()), 200


@doctors_bp.route('', methods=['POST'])
@role_required('admin')
def create_doctor():
    data = request.get_json()
    if not data or not data.get('email') or not data.get('name') or not data.get('specialization'):
        return jsonify({'error': 'Name, email, and specialization are required'}), 400

    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already registered'}), 409

    user = User(
        name=data['name'].strip(),
        email=data['email'].strip().lower(),
        role='doctor',
        phone=data.get('phone', '')
    )
    user.set_password(data.get('password', 'Doctor@123'))
    db.session.add(user)
    db.session.flush()

    doctor = Doctor(
        user_id=user.id,
        specialization=data['specialization'],
        qualification=data.get('qualification', ''),
        experience_years=data.get('experience_years', 0),
        consultation_fee=data.get('consultation_fee', 500.0),
        available_days=data.get('available_days', 'Mon,Tue,Wed,Thu,Fri'),
        available_from=data.get('available_from', '09:00'),
        available_to=data.get('available_to', '17:00'),
        department=data.get('department', ''),
        bio=data.get('bio', '')
    )
    db.session.add(doctor)
    db.session.commit()
    return jsonify({'message': 'Doctor created', 'doctor': doctor.to_dict()}), 201


@doctors_bp.route('/<int:doctor_id>', methods=['PUT'])
@jwt_required()
def update_doctor(doctor_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    doctor = Doctor.query.get_or_404(doctor_id)

    if user.role == 'doctor' and (not user.doctor_profile or user.doctor_profile.id != doctor_id):
        return jsonify({'error': 'Access forbidden'}), 403
    if user.role == 'patient':
        return jsonify({'error': 'Access forbidden'}), 403

    data = request.get_json()
    for field in ['specialization', 'qualification', 'experience_years', 'consultation_fee',
                  'available_days', 'available_from', 'available_to', 'is_available', 'department', 'bio']:
        if field in data:
            setattr(doctor, field, data[field])

    if 'name' in data:
        doctor.user.name = data['name']
    if 'phone' in data:
        doctor.user.phone = data['phone']

    db.session.commit()
    return jsonify({'message': 'Doctor updated', 'doctor': doctor.to_dict()}), 200


@doctors_bp.route('/<int:doctor_id>', methods=['DELETE'])
@role_required('admin')
def delete_doctor(doctor_id):
    doctor = Doctor.query.get_or_404(doctor_id)
    user = doctor.user
    db.session.delete(doctor)
    db.session.delete(user)
    db.session.commit()
    return jsonify({'message': 'Doctor deleted'}), 200


@doctors_bp.route('/specializations', methods=['GET'])
@jwt_required()
def get_specializations():
    specs = db.session.query(Doctor.specialization).distinct().all()
    return jsonify([s[0] for s in specs if s[0]]), 200
