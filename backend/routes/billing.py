from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models import User, Bill, Patient
from utils.decorators import role_required
from datetime import datetime

billing_bp = Blueprint('billing', __name__)

@billing_bp.route('', methods=['GET'])
@jwt_required()
def get_bills():
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    page = request.args.get('page', 1, type=int)
    per_page = request.args.get('per_page', 10, type=int)
    status = request.args.get('status', '')

    query = Bill.query
    if user.role == 'patient' and user.patient_profile:
        query = query.filter_by(patient_id=user.patient_profile.id)

    if status:
        query = query.filter_by(status=status)

    query = query.order_by(Bill.bill_date.desc())
    total = query.count()
    bills = query.offset((page - 1) * per_page).limit(per_page).all()

    return jsonify({
        'items': [b.to_dict() for b in bills],
        'total': total,
        'page': page,
        'pages': (total + per_page - 1) // per_page
    }), 200


@billing_bp.route('/<int:bill_id>', methods=['GET'])
@jwt_required()
def get_bill(bill_id):
    user_id = get_jwt_identity()
    user = User.query.get(user_id)
    bill = Bill.query.get_or_404(bill_id)

    if user.role == 'patient' and (not user.patient_profile or user.patient_profile.id != bill.patient_id):
        return jsonify({'error': 'Access forbidden'}), 403

    return jsonify(bill.to_dict()), 200


@billing_bp.route('', methods=['POST'])
@role_required('admin', 'doctor')
def create_bill():
    data = request.get_json()
    if not data or not data.get('patient_id'):
        return jsonify({'error': 'patient_id is required'}), 400

    patient = Patient.query.get(data['patient_id'])
    if not patient:
        return jsonify({'error': 'Patient not found'}), 404

    bill = Bill(
        patient_id=data['patient_id'],
        appointment_id=data.get('appointment_id'),
        consultation_fee=float(data.get('consultation_fee', 0)),
        medicine_charges=float(data.get('medicine_charges', 0)),
        lab_charges=float(data.get('lab_charges', 0)),
        room_charges=float(data.get('room_charges', 0)),
        other_charges=float(data.get('other_charges', 0)),
        discount=float(data.get('discount', 0)),
        tax=float(data.get('tax', 0)),
        notes=data.get('notes', ''),
        status='pending'
    )
    bill.calculate_total()
    db.session.add(bill)
    db.session.commit()
    return jsonify({'message': 'Bill created', 'bill': bill.to_dict()}), 201


@billing_bp.route('/<int:bill_id>', methods=['PUT'])
@role_required('admin', 'doctor')
def update_bill(bill_id):
    bill = Bill.query.get_or_404(bill_id)
    data = request.get_json()

    for field in ['consultation_fee', 'medicine_charges', 'lab_charges', 'room_charges', 'other_charges', 'discount', 'tax', 'notes']:
        if field in data:
            setattr(bill, field, float(data[field]) if field != 'notes' else data[field])

    bill.calculate_total()
    db.session.commit()
    return jsonify({'message': 'Bill updated', 'bill': bill.to_dict()}), 200


@billing_bp.route('/<int:bill_id>/pay', methods=['POST'])
@role_required('admin')
def mark_paid(bill_id):
    bill = Bill.query.get_or_404(bill_id)
    data = request.get_json() or {}

    if bill.status == 'paid':
        return jsonify({'error': 'Bill is already paid'}), 400

    bill.status = 'paid'
    bill.payment_method = data.get('payment_method', 'cash')
    bill.paid_at = datetime.utcnow()
    db.session.commit()
    return jsonify({'message': 'Bill marked as paid', 'bill': bill.to_dict()}), 200


@billing_bp.route('/<int:bill_id>', methods=['DELETE'])
@role_required('admin')
def delete_bill(bill_id):
    bill = Bill.query.get_or_404(bill_id)
    db.session.delete(bill)
    db.session.commit()
    return jsonify({'message': 'Bill deleted'}), 200


@billing_bp.route('/revenue/summary', methods=['GET'])
@role_required('admin')
def revenue_summary():
    total = db.session.query(db.func.sum(Bill.total_amount)).filter_by(status='paid').scalar() or 0
    pending = db.session.query(db.func.sum(Bill.total_amount)).filter_by(status='pending').scalar() or 0
    count_paid = Bill.query.filter_by(status='paid').count()
    count_pending = Bill.query.filter_by(status='pending').count()

    return jsonify({
        'total_revenue': round(total, 2),
        'pending_revenue': round(pending, 2),
        'paid_bills': count_paid,
        'pending_bills': count_pending
    }), 200
