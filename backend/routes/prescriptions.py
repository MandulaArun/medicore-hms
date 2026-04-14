import json
from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Prescription
from utils.decorators import role_required

prescriptions_bp = Blueprint('prescriptions', __name__)

@prescriptions_bp.route('', methods=['GET'])
@jwt_required()
def get_prescriptions():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)

    query = Prescription.query
    if user.role == 'patient' and user.patient_profile:
        query = query.filter_by(patient_id=user.patient_profile.id)
    elif user.role == 'doctor' and user.doctor_profile:
        query = query.filter_by(doctor_id=user.doctor_profile.id)

    query = query.order_by(Prescription.created_at.desc())
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'items': [p.to_dict() for p in items],
        'total': total,
        'page': page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@prescriptions_bp.route('/<int:presc_id>', methods=['GET'])
@jwt_required()
def get_prescription(presc_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    presc = Prescription.query.get_or_404(presc_id)

    if user.role == 'patient' and (not user.patient_profile or user.patient_profile.id != presc.patient_id):
        return jsonify({'error': 'Access forbidden'}), 403

    return jsonify(presc.to_dict()), 200


@prescriptions_bp.route('', methods=['POST'])
@role_required('doctor', 'admin')
def create_prescription():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    data = request.get_json()

    if not data or not data.get('patient_id') or not data.get('diagnosis'):
        return jsonify({'error': 'patient_id and diagnosis are required'}), 400

    if user.role == 'doctor':
        if not user.doctor_profile:
            return jsonify({'error': 'Doctor profile not found'}), 404
        doctor_id = user.doctor_profile.id
    else:
        doctor_id = data.get('doctor_id')
        if not doctor_id:
            return jsonify({'error': 'doctor_id is required'}), 400

    medications = data.get('medications', [])
    if isinstance(medications, list):
        medications = json.dumps(medications)

    follow_up = None
    if data.get('follow_up_date'):
        from datetime import datetime
        try:
            follow_up = datetime.strptime(data['follow_up_date'], '%Y-%m-%d').date()
        except ValueError:
            pass

    presc = Prescription(
        patient_id=data['patient_id'],
        doctor_id=doctor_id,
        appointment_id=data.get('appointment_id'),
        diagnosis=data['diagnosis'],
        medications=medications,
        instructions=data.get('instructions', ''),
        follow_up_date=follow_up
    )
    db.session.add(presc)
    db.session.commit()
    return jsonify({'message': 'Prescription created', 'prescription': presc.to_dict()}), 201


@prescriptions_bp.route('/<int:presc_id>', methods=['PUT'])
@role_required('doctor', 'admin')
def update_prescription(presc_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    presc = Prescription.query.get_or_404(presc_id)

    if user.role == 'doctor' and (not user.doctor_profile or user.doctor_profile.id != presc.doctor_id):
        return jsonify({'error': 'Access forbidden'}), 403

    data = request.get_json()
    if 'diagnosis' in data:
        presc.diagnosis = data['diagnosis']
    if 'medications' in data:
        meds = data['medications']
        presc.medications = json.dumps(meds) if isinstance(meds, list) else meds
    if 'instructions' in data:
        presc.instructions = data['instructions']
    if 'follow_up_date' in data and data['follow_up_date']:
        from datetime import datetime
        presc.follow_up_date = datetime.strptime(data['follow_up_date'], '%Y-%m-%d').date()

    db.session.commit()
    return jsonify({'message': 'Prescription updated', 'prescription': presc.to_dict()}), 200


@prescriptions_bp.route('/<int:presc_id>', methods=['DELETE'])
@role_required('admin')
def delete_prescription(presc_id):
    presc = Prescription.query.get_or_404(presc_id)
    db.session.delete(presc)
    db.session.commit()
    return jsonify({'message': 'Prescription deleted'}), 200
