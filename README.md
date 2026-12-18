# AttendAI — Facial Recognition Attendance Management System

AttendAI is a full-stack attendance management application developed
as a final-year deep learning project.

The application uses pretrained facial recognition models to identify
registered students, record attendance and generate subject-wise
attendance reports.

## Features

### Teacher Portal

- Registration using a private registration code
- JWT-based authentication
- Password hashing using Argon2
- Student registration through browser webcam
- Student information management
- Facial re-enrollment
- Attendance date activation
- Subject-wise attendance sessions
- Real-time facial recognition
- Multi-frame identity confirmation
- Duplicate attendance prevention
- Automatic absence marking
- Manual attendance corrections
- Attendance history and filtering
- Student attendance analytics

### Student Portal

- Attendance lookup without account creation
- Roll number and private access code verification
- Overall attendance percentage
- Subject-wise attendance breakdown
- Attendance history
- Attendance shortage indicators
- Required classes calculation for 75% attendance

## Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | React.js |
| Build Tool | Vite |
| Styling | Tailwind CSS |
| Backend | FastAPI |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Database Driver | Psycopg |
| Face Analysis | InsightFace |
| Face Detection | SCRFD |
| Face Recognition | Pretrained ResNet50-based recognition model |
| Model Package | buffalo_l |
| Inference Engine | ONNX Runtime |
| Image Processing | OpenCV |
| Numerical Computation | NumPy |
| Authentication | JWT |
| Password Hashing | Argon2 |
| Data Visualization | Recharts |
| HTTP Client | Axios |

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[FastAPI Backend]
    B --> C[Authentication Services]
    B --> D[Attendance Services]
    B --> E[Face Recognition Engine]
    C --> F[(PostgreSQL)]
    D --> F
    E --> F
    G[Browser Webcam] --> A
    E --> H[InsightFace]
    H --> I[ONNX Runtime]
```

## Deep Learning Pipeline

### Student Enrollment

```mermaid
flowchart TD
    A[Capture 15 Facial Images] --> B[Face Detection]
    B --> C[Facial Landmark Detection]
    C --> D[Face Alignment]
    D --> E[Feature Extraction]
    E --> F[15 Normalized Embeddings]
    F --> G[Calculate Mean Embedding]
    G --> H[L2 Normalization]
    H --> I[Store 512D Embedding in PostgreSQL]
```

### Real-Time Recognition

```mermaid
flowchart TD
    A[Webcam Frame] --> B[Face Detection]
    B --> C[Embedding Generation]
    C --> D[Cosine Similarity Comparison]
    D --> E{Threshold Satisfied?}
    E -->|No| F[Unknown Student]
    E -->|Yes| G[Multi-frame Verification]
    G --> H{Five Consecutive Matches?}
    H -->|Yes| I[Record Provisional Attendance]
    H -->|No| A
```

## Recognition Configuration

| Parameter | Value |
|-----------|-------|
| Pretrained Model | buffalo_l |
| Embedding Dimension | 512 |
| Enrollment Samples | 15 |
| Similarity Metric | Cosine Similarity |
| Experimental Threshold | 0.60 |
| Confirmation Frames | 5 |
| Detection Input Size | 640 × 640 |
| Execution Provider | CPUExecutionProvider |

The recognition threshold is experimental and requires further
validation across independent student samples and capture conditions.

## Subjects

1. Cyber Security
2. Advanced Data Mining
3. Soft Computing
4. IT in Agriculture System
5. English for Competitive Exams
6. Cryptography

## Database Structure

| Table | Purpose |
|-------|---------|
| teachers | Teacher accounts |
| students | Student information |
| face_embeddings | Facial feature vectors |
| subjects | Registered subjects |
| attendance_dates | Activated dates |
| attendance_sessions | Subject-wise attendance sessions |
| attendance_records | Individual attendance records |

## Project Structure

```text
AttendanceTracker/
├── backend/
│   ├── routes/
│   ├── schemas/
│   ├── database.py
│   ├── models.py
│   ├── security.py
│   ├── dependencies.py
│   ├── limiter.py
│   ├── face_service.py
│   ├── teacher_service.py
│   ├── student_service.py
│   ├── attendance_service.py
│   ├── report_service.py
│   └── main.py
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── layouts/
│   │   ├── pages/
│   │   └── services/
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
├── ml/
│   ├── face_engine.py
│   ├── recognition_tracker.py
│   ├── register_student.py
│   ├── recognize_student.py
│   ├── take_attendance.py
│   └── test_recognition.py
├── .env.example
├── .gitignore
├── requirements.txt
└── README.md
```

## Installation

### Prerequisites

- Python 3.12
- Node.js 22.12 or later compatible LTS version
- PostgreSQL 16
- Webcam
- Internet connection for initial model download

### 1. Clone the repository

```bash
git clone <repository-url>
cd AttendanceTracker
```

### 2. Create a Python virtual environment

```bash
python3 -m venv venv
source venv/bin/activate
```

### 3. Install Python dependencies

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### 4. Configure PostgreSQL

Open the PostgreSQL terminal.

```bash
sudo -u postgres psql
```

Create the database and application user.

```sql
CREATE USER attendance_user;
\password attendance_user

CREATE DATABASE attendance_tracker OWNER attendance_user;
\q
```

### 5. Configure backend environment variables

```bash
cp .env.example .env
```

Update the database password and generate separate random
secrets for JWT authentication, student access and teacher
registration.

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Run the command separately for each secret.

### 6. Initialize the database

```bash
python -m backend.test_connection
python -m backend.create_tables
python -m backend.seed_subjects
```

### 7. Download pretrained models

```bash
python -m ml.load_model
```

InsightFace downloads the required pretrained model package
on first execution.

### 8. Start the backend

```bash
python -m uvicorn backend.main:app --reload
```

Backend URL:

http://127.0.0.1:8000

API documentation:

http://127.0.0.1:8000/docs

### 9. Configure and start the frontend

Open a separate terminal.

```bash
cd frontend
npm ci
cp .env.example .env
npm run dev
```

Frontend URL:

http://localhost:5173

## Application Routes

| Route | Purpose |
|-------|---------|
| `/` | Landing page |
| `/login` | Teacher login |
| `/register-teacher` | Teacher registration |
| `/dashboard` | Teacher dashboard |
| `/students` | Student management |
| `/students/register` | Student enrollment |
| `/attendance` | Attendance management |
| `/history` | Attendance history |
| `/reports` | Teacher reports |
| `/student` | Student attendance portal |

## Standalone Recognition Testing

Run facial recognition independently of the web application.

```bash
python -m ml.test_recognition
```

Controls:

- Q — Close webcam
- R — Reload registered student embeddings

The standalone testing script does not modify attendance records.

## Attendance Calculation

Attendance is calculated using completed attendance sessions.

```text
Attendance Percentage =
(Classes Attended / Total Eligible Classes Conducted) × 100
```

Subjects without completed eligible classes are excluded from
the overall percentage calculation.

## Security and Privacy

- Teacher passwords are hashed using Argon2.
- Protected API endpoints require JWT authentication.
- Teacher registration requires a private registration code.
- Student attendance lookup requires a private access code.
- Facial embeddings are stored in PostgreSQL.
- Environment credentials and biometric datasets must remain
  excluded from version control.
- Facial enrollment requires appropriate student consent.

## Limitations

- Recognition accuracy depends on lighting, camera quality
  and facial orientation.
- Recognition thresholds require further experimental validation.
- Dedicated face anti-spoofing is not implemented.
- Multi-frame confirmation does not establish liveness.
- The current recognition tracker is intended for a single
  backend worker.
- The application is intended for supervised academic testing.

## Future Enhancements

- Face anti-spoofing and liveness detection
- Recognition accuracy evaluation
- Excel and PDF attendance export
- Attendance correction audit logs
- Multi-class and semester management
- Production deployment

## Model Licensing

This project uses pretrained models distributed through InsightFace.
Pretrained model weights are subject to their respective licensing
terms, including non-commercial research restrictions.

## Author

**Ujjwal Narayan Thakur**

Final Year Project — Deep Learning and Computer Vision