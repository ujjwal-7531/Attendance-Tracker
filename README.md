# Attendance Management System
# AttendanceTracker

A deep learning-based attendance management system that uses
facial recognition to automate student attendance.

## Project Overview

The system uses pretrained facial recognition models to generate
and compare facial embeddings. Teachers will be able to manage
students, conduct subject-wise attendance sessions and review
attendance records.

## Technology Stack

| Component | Technology |
|-----------|------------|
| Language | Python |
| Face Detection | SCRFD |
| Face Recognition | InsightFace (buffalo_l) |
| Inference Engine | ONNX Runtime |
| Image Processing | OpenCV |
| Numerical Computation | NumPy |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Driver | Psycopg |

## Recognition Pipeline

```text
Webcam Capture
      ↓
Face Detection
      ↓
Facial Landmark Detection
      ↓
Face Alignment
      ↓
512-Dimensional Embedding
      ↓
L2 Normalization
      ↓
Cosine Similarity
```

## Project Structure

```text
AttendanceTracker/
├── backend/
│   ├── database.py
│   ├── models.py
│   ├── create_tables.py
│   └── test_connection.py
├── ml/
│   ├── test_camera.py
│   ├── inspect_frame.py
│   ├── load_model.py
│   ├── face_detection.py
│   ├── generate_embedding.py
│   ├── cosine_similarity.py
│   └── register_student.py
├── .env.example
├── .gitignore
└── requirements.txt
```

## Installation

### 1. Create a virtual environment

```bash
python3 -m venv venv
source venv/bin/activate
```

### 2. Install dependencies

```bash
python -m pip install -r requirements.txt
```

### 3. Configure PostgreSQL

Create a PostgreSQL database and application user.

Copy the environment configuration template.

```bash
cp .env.example .env
```

Update `.env` with your database credentials.

### 4. Verify database connectivity

```bash
python -m backend.test_connection
```

### 5. Create database tables

```bash
python -m backend.create_tables
```

### 6. Load pretrained models

```bash
python ml/load_model.py
```

The pretrained models are downloaded automatically on first use.

## Development Progress

- [x] Webcam integration
- [x] Face detection
- [x] Facial landmark detection
- [x] Facial embedding generation
- [x] Cosine similarity comparison
- [x] Multi-image embedding generation
- [x] PostgreSQL integration
- [x] Student and embedding database schema
- [ ] Persistent student registration
- [ ] Real-time student identification
- [ ] Teacher authentication
- [ ] Subject-wise attendance management
- [ ] Attendance percentage calculation
- [ ] Teacher dashboard
- [ ] Student attendance portal
- [ ] Recognition performance evaluation

## Privacy and Security

Facial embeddings and student information must be handled
as sensitive personal data. Database credentials, biometric
datasets and facial embeddings are excluded from version control.

## Model Licensing

This academic project uses pretrained InsightFace models.
Model weights are subject to their respective licensing terms
and are intended for non-commercial research use.

## Project Status

Under active development.