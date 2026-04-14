from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Patient, Doctor, Appointment
from utils.decorators import role_required
from datetime import datetime, date

appointments_bp = Blueprint('appointments', __name__)

@appointments_bp.route('', methods=['GET'])
@jwt_required()
def get_appointments():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    status = request.args.get('status', '')
    date_filter = request.args.get('date', '')

    query = Appointment.query

    if user.role == 'patient' and user.patient_profile:
        query = query.filter_by(patient_id=user.patient_profile.id)
    elif user.role == 'doctor' and user.doctor_profile:
        query = query.filter_by(doctor_id=user.doctor_profile.id)

    if status:
        query = query.filter_by(status=status)
    if date_filter:
        try:
            d = datetime.strptime(date_filter, '%Y-%m-%d').date()
            query = query.filter_by(appointment_date=d)
        except ValueError:
            pass

    query = query.order_by(Appointment.appointment_date.desc(), Appointment.appointment_time.desc())
    total = query.count()
    appointments = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'items': [a.to_dict() for a in appointments],
        'total': total,
        'page': page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@appointments_bp.route('/<int:apt_id>', methods=['GET'])
@jwt_required()
def get_appointment(apt_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    apt = Appointment.query.get_or_404(apt_id)

    if user.role == 'patient' and user.patient_profile and user.patient_profile.id != apt.patient_id:
        return jsonify({'error': 'Access forbidden'}), 403

    return jsonify(apt.to_dict()), 200


@appointments_bp.route('', methods=['POST'])
@jwt_required()
def create_appointment():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    data = request.get_json()

    if not data:
        return jsonify({'error': 'No data provided'}), 400

    doctor_id = data.get('doctor_id')
    appointment_date = data.get('appointment_date')
    appointment_time = data.get('appointment_time')

    if not doctor_id or not appointment_date or not appointment_time:
        return jsonify({'error': 'Doctor, date, and time are required'}), 400

    doctor = Doctor.query.get(doctor_id)
    if not doctor:
        return jsonify({'error': 'Doctor not found'}), 404
    if not doctor.is_available:
        return jsonify({'error': 'Doctor is not available'}), 400

    try:
        appt_date = datetime.strptime(appointment_date, '%Y-%m-%d').date()
    except ValueError:
        return jsonify({'error': 'Invalid date format. Use YYYY-MM-DD'}), 400

    if appt_date < date.today():
        return jsonify({'error': 'Cannot book appointments in the past'}), 400

    # Determine patient_id
    if user.role == 'patient':
        if not user.patient_profile:
            return jsonify({'error': 'Patient profile not found'}), 404
        patient_id = user.patient_profile.id
    elif user.role in ['admin', 'doctor']:
        patient_id = data.get('patient_id')
        if not patient_id:
            return jsonify({'error': 'patient_id is required'}), 400
    else:
        return jsonify({'error': 'Access forbidden'}), 403

    # Check for double booking
    existing = Appointment.query.filter_by(
        doctor_id=doctor_id,
        appointment_date=appt_date,
        appointment_time=appointment_time,
    ).filter(Appointment.status.in_(['pending', 'approved'])).first()

    if existing:
        return jsonify({'error': 'This time slot is already booked. Please choose another time.'}), 409

    apt = Appointment(
        patient_id=patient_id,
        doctor_id=doctor_id,
        appointment_date=appt_date,
        appointment_time=appointment_time,
        reason=data.get('reason', ''),
        type=data.get('type', 'consultation'),
        status='pending'
    )
    db.session.add(apt)
    db.session.commit()
    return jsonify({'message': 'Appointment booked successfully', 'appointment': apt.to_dict()}), 201


@appointments_bp.route('/<int:apt_id>/status', methods=['PUT'])
@jwt_required()
def update_appointment_status(apt_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    apt = Appointment.query.get_or_404(apt_id)

    if user.role == 'patient':
        if not user.patient_profile or user.patient_profile.id != apt.patient_id:
            return jsonify({'error': 'Access forbidden'}), 403
    elif user.role == 'doctor':
        if not user.doctor_profile or user.doctor_profile.id != apt.doctor_id:
            return jsonify({'error': 'Access forbidden'}), 403

    data = request.get_json()
    new_status = data.get('status')
    valid_statuses = ['approved', 'rejected', 'completed', 'cancelled', 'pending']

    if new_status not in valid_statuses:
        return jsonify({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400

    if user.role == 'patient' and new_status not in ['cancelled']:
        return jsonify({'error': 'Patients can only cancel appointments'}), 403

    apt.status = new_status
    if data.get('notes'):
        apt.notes = data['notes']

    db.session.commit()
    return jsonify({'message': 'Appointment status updated', 'appointment': apt.to_dict()}), 200


@appointments_bp.route('/<int:apt_id>', methods=['DELETE'])
@role_required('admin')
def delete_appointment(apt_id):
    apt = Appointment.query.get_or_404(apt_id)
    db.session.delete(apt)
    db.session.commit()
    return jsonify({'message': 'Appointment deleted'}), 200


@appointments_bp.route('/available-slots', methods=['GET'])
@jwt_required()
def get_available_slots():
    doctor_id = request.args.get('doctor_id', type=int)
    date_str = request.args.get('date', '')

    if not doctor_id or not date_str:
        return jsonify({'error': 'doctor_id and date are required'}), 400

    doctor = Doctor.query.get_or_404(doctor_id)
    try:
        appt_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return jsonify({'error': 'Invalid date format'}), 400

    booked = [a.appointment_time for a in Appointment.query.filter_by(
        doctor_id=doctor_id, appointment_date=appt_date
    ).filter(Appointment.status.in_(['pending', 'approved'])).all()]

    all_slots = []
    from_h, from_m = map(int, doctor.available_from.split(':'))
    to_h, to_m = map(int, doctor.available_to.split(':'))
    hour = from_h
    minute = from_m
    while (hour * 60 + minute) < (to_h * 60 + to_m):
        slot = f'{hour:02d}:{minute:02d}'
        all_slots.append({'time': slot, 'available': slot not in booked})
        minute += 30
        if minute >= 60:
            minute -= 60
            hour += 1

    return jsonify({'slots': all_slots, 'doctor': doctor.to_dict()}), 200
