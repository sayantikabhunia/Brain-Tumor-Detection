# Brain Tumor Detection System

A full-stack application for detecting and segmenting brain tumors from MRI scans using deep learning.

## Tech Stack

- **Backend**: Django REST Framework
- **Frontend**: React with Vite
- **ML Models**: PyTorch (Classification & Segmentation)
- **Database**: SQLite

## Project Structure

```
backend/
├── api/              # Django REST API
├── brain_tumor_api/  # Django project settings
├── inference/        # ML model inference engine
└── models/          # Pre-trained PyTorch models

frontend/
├── src/             # React components and pages
├── components/      # UI components and layouts
├── pages/          # Page components
└── services/       # API client
```

## Installation

### Backend Setup

```bash
cd backend
python -m venv venv
# On Windows:
venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

## Features

- Upload MRI scan images
- Classify brain tumors using deep learning
- Segment tumor regions with overlay visualization
- User authentication
- View scan history

## Getting Started

1. Start the Django backend on `http://localhost:8000`
2. Start the React frontend on `http://localhost:5173`
3. Navigate to the app and upload an MRI scan

## Models

- **Classification Model**: `models/classification_model.pth`
- **Segmentation Model**: `models/Segmentation_model.pth`

## API Documentation

Available at `http://localhost:8000/api/` when running the backend.
