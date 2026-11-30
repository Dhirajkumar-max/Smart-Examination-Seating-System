
# Smart Examination Seat Allocation and Exam Management System

A web-based examination management system designed to simplify examination seating allocation, candidate management, and student seat lookup.

## Overview

The Smart Examination Seat Allocation and Exam Management System aims to digitize the examination seating process. It helps administrators manage students, examinations, examination rooms, candidate selection, and seating allocation through a centralized web application.

Students can look up their examination seating information using their enrollment number.

## Key Features

- Student data management and Excel import
- Examination creation and management
- Individual examination candidate selection
- Automatic grouping of selected candidates
- Room, bench, and seat management
- Smart seating allocation
- Seating validation
- Student seat lookup
- Examination reports and PDF generation

## Technology Stack

### Frontend
- React
- JavaScript
- Vite

### Backend
- Python
- FastAPI
- SQLAlchemy

### Database
- MySQL

## Project Structure

```text
Smart-Examination-Seating-System/
├── backend/
│   ├── app/
│   ├── venv/
│   └── ...
├── src/
├── public/
├── package.json
├── .gitignore
└── README.md
```

## Installation and Setup

### 1. Clone the repository

```bash
git clone YOUR_REPOSITORY_URL
cd Smart-Examination-Seating-System
```

### 2. Backend Setup

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

Configure your environment variables and MySQL database connection before starting the backend.

Run the backend:

```bash
uvicorn app.main:app --reload
```

Backend URL: `http://127.0.0.1:8000`

API Documentation: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup

Open another terminal in the project root and install dependencies:

```bash
npm install
npm run dev
```

Frontend URL: `http://localhost:5173`

## Database

The project uses MySQL for storing student records, examinations, rooms, benches, seats, candidate selections, and seating allocations.

Create and configure the database before running the backend.

## Future Enhancements

- Cloud deployment using AWS
- Docker-based containerization
- Advanced seating optimization
- Enhanced reporting and analytics

## Project Status

Under active development.

## Author

**Dhiraj Thakur**

B.Tech Computer Science and Engineering  
USICT, GGSIPU
