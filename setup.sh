#!/bin/bash
# MediCore HMS — Quick Setup Script

set -e

echo "╔══════════════════════════════════════╗"
echo "║     MediCore HMS — Setup Script      ║"
echo "╚══════════════════════════════════════╝"
echo ""

# Backend setup
echo "▶ Setting up backend..."
cd backend

if [ ! -d "venv" ]; then
  echo "  Creating virtual environment..."
  python3 -m venv venv
fi

echo "  Activating virtual environment..."
source venv/bin/activate

echo "  Installing dependencies..."
pip install -r requirements.txt -q

echo ""
echo "✅ Setup complete!"
echo ""
echo "══════════════════════════════════════"
echo "  To start the backend:"
echo "  cd backend && source venv/bin/activate && python app.py"
echo ""
echo "  To open the frontend:"
echo "  cd frontend && python -m http.server 8080"
echo "  → Open http://localhost:8080"
echo ""
echo "  Demo credentials:"
echo "  Admin:   admin@hospital.com / Admin@123"
echo "  Doctor:  priya@hospital.com / Doctor@123"
echo "  Patient: arjun@email.com / Patient@123"
echo "══════════════════════════════════════"
