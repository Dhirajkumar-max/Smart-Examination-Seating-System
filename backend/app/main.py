from app.auth import require_admin
from app.auth import get_current_user
from app.auth import router as auth_router
from fastapi.middleware.cors import CORSMiddleware
from fastapi import FastAPI, UploadFile, File, HTTPException, Depends
import shutil
import os

from sqlalchemy import text

from app.database import engine
from app.student_import import import_students_from_excel
from app.models import ExamGroup, Allocation, Student, ExamCandidate
from pydantic import BaseModel


app = FastAPI(
    title="Smart Examination Seating System",
    version="1.0.0"
)
app.include_router(auth_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message": "Smart Examination Seating System is running"
    }


@app.get("/test-db")
def test_database():
    with engine.connect() as connection:
        result = connection.execute(text("SELECT 1"))
        return {
            "database": "connected",
            "result": result.scalar()
        }


@app.post("/students/import")
def import_students(
    file: UploadFile = File(...),
    current_user=Depends(require_admin)
):

    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(
            status_code=400,
            detail="Only Excel files are allowed"
        )

    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)

    file_path = os.path.join(
        upload_dir,
        file.filename
    )

    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    try:
        result = import_students_from_excel(file_path)

        return {
            "message": "Students imported successfully",
            "filename": file.filename,
            "result": result
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )
    
@app.get("/students")
def get_students(current_user = Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Student

    db = SessionLocal()

    try:
        students = db.query(Student).all()

        return [
            {
                "id": student.id,
                "enrollment_no": student.enrollment_no,
                "roll_no": student.roll_no,
                "name": student.name,
                "department": student.department,
                "program": student.program,
                "semester": student.semester,
                "section": student.section,
                "batch": student.batch
            }
            for student in students
        ]

    finally:
        db.close()

from pydantic import BaseModel


class ExamCreate(BaseModel):
    subject_code: str
    subject_name: str
    exam_date: str
    shift: str
    start_time: str
    end_time: str


@app.post("/exams")
def create_exam(
    exam: ExamCreate,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import Exam

    db = SessionLocal()

    try:
        new_exam = Exam(
            subject_code=exam.subject_code,
            subject_name=exam.subject_name,
            exam_date=exam.exam_date,
            shift=exam.shift,
            start_time=exam.start_time,
            end_time=exam.end_time
        )

        db.add(new_exam)
        db.commit()
        db.refresh(new_exam)

        return {
            "message": "Exam created successfully",
            "exam_id": new_exam.id
        }

    finally:
        db.close()


@app.get("/exams")
def get_exams():
    from app.database import SessionLocal
    from app.models import Exam

    db = SessionLocal()

    try:
        exams = db.query(Exam).all()

        return [
            {
                "id": exam.id,
                "subject_code": exam.subject_code,
                "subject_name": exam.subject_name,
                "exam_date": exam.exam_date,
                "shift": exam.shift,
                "start_time": exam.start_time,
                "end_time": exam.end_time
            }
            for exam in exams
        ]

    finally:
        db.close()



@app.delete("/exams/{exam_id}")
def delete_exam(
    exam_id: int,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import (
        Exam,
        ExamGroup,
        ExamRoom,
        Allocation,
        InvigilatorAssignment,
    )

    db = SessionLocal()

    try:
        # Check whether the exam exists
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if exam is None:
            raise HTTPException(
                status_code=404,
                detail="Examination not found"
            )

        # Delete only records linked to this exam
        db.query(Allocation).filter(
            Allocation.exam_id == exam_id
        ).delete(synchronize_session=False)

        db.query(ExamGroup).filter(
            ExamGroup.exam_id == exam_id
        ).delete(synchronize_session=False)

        db.query(ExamRoom).filter(
            ExamRoom.exam_id == exam_id
        ).delete(synchronize_session=False)

        db.query(InvigilatorAssignment).filter(
            InvigilatorAssignment.exam_id == exam_id
        ).delete(synchronize_session=False)

        # Delete the exam itself
        db.delete(exam)
        db.commit()

        return {
            "message": "Examination and related records deleted successfully",
            "exam_id": exam_id
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()



class RoomCreate(BaseModel):
    building: str
    room_number: str
    total_rows: int
    benches_per_row: int
    seats_per_bench: int
    capacity: int


@app.post("/rooms")
def create_room(
    room: RoomCreate,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import Room

    db = SessionLocal()

    try:
        new_room = Room(
            building=room.building,
            room_number=room.room_number,
            total_rows=room.total_rows,
            benches_per_row=room.benches_per_row,
            seats_per_bench=room.seats_per_bench,
            capacity=room.capacity
        )

        db.add(new_room)
        db.commit()
        db.refresh(new_room)

        return {
            "message": "Room created successfully",
            "room_id": new_room.id
        }

    finally:
        db.close()

@app.get("/rooms")
def get_rooms():
    from app.database import SessionLocal
    from app.models import Room

    db = SessionLocal()

    try:
        rooms = db.query(Room).all()

        return [
            {
                "id": room.id,
                "building": room.building,
                "room_number": room.room_number,
                "total_rows": room.total_rows,
                "benches_per_row": room.benches_per_row,
                "seats_per_bench": room.seats_per_bench,
                "capacity": room.capacity
            }
            for room in rooms
        ]

    finally:
        db.close()

class BenchCreate(BaseModel):
    room_id: int
    row_number: int
    bench_number: int
    seats_count: int


@app.post("/benches")
def create_bench(bench: BenchCreate, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Bench

    db = SessionLocal()

    try:
        new_bench = Bench(
            room_id=bench.room_id,
            row_number=bench.row_number,
            bench_number=bench.bench_number,
            seats_count=bench.seats_count
        )

        db.add(new_bench)
        db.commit()
        db.refresh(new_bench)

        return {
            "message": "Bench created successfully",
            "bench_id": new_bench.id
        }

    finally:
        db.close()

@app.post("/rooms/{room_id}/generate-benches")
def generate_benches(
    room_id: int,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import Room, Bench

    db = SessionLocal()

    try:
        room = db.query(Room).filter(Room.id == room_id).first()

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

        # Check if benches are already generated
        existing_benches = (
            db.query(Bench)
            .filter(Bench.room_id == room_id)
            .count()
        )

        if existing_benches > 0:
            return {
                "message": "Benches already generated for this room",
                "total_benches": existing_benches
            }

        total_benches = 0

        for row in range(1, room.total_rows + 1):
            for bench_number in range(1, room.benches_per_row + 1):

                bench = Bench(
                    room_id=room.id,
                    row_number=row,
                    bench_number=bench_number,
                    seats_count=room.seats_per_bench
                )

                db.add(bench)
                total_benches += 1

        db.commit()

        return {
            "message": "Benches generated successfully",
            "room_id": room.id,
            "room_number": room.room_number,
            "total_benches": total_benches
        }

    finally:
        db.close()

@app.delete("/benches/{bench_id}")
def delete_bench(bench_id: int , current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Bench

    db = SessionLocal()

    try:
        bench = db.query(Bench).filter(Bench.id == bench_id).first()

        if not bench:
            raise HTTPException(
                status_code=404,
                detail="Bench not found"
            )

        db.delete(bench)
        db.commit()

        return {
            "message": "Bench deleted successfully",
            "bench_id": bench_id
        }

    finally:
        db.close()

@app.post("/rooms/{room_id}/generate-seats")
def generate_seats(
    room_id: int,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import Room, Bench, Seat

    db = SessionLocal()

    try:
        room = db.query(Room).filter(Room.id == room_id).first()

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

        benches = (
            db.query(Bench)
            .filter(Bench.room_id == room_id)
            .all()
        )

        if not benches:
            raise HTTPException(
                status_code=404,
                detail="No benches found for this room"
            )

        existing_seats = (
            db.query(Seat)
            .join(Bench, Seat.bench_id == Bench.id)
            .filter(Bench.room_id == room_id)
            .count()
        )

        if existing_seats > 0:
            return {
                "message": "Seats already generated for this room",
                "total_seats": existing_seats
            }

        total_seats = 0

        for bench in benches:
            for seat_position in range(1, bench.seats_count + 1):

                seat = Seat(
                    bench_id=bench.id,
                    seat_position=seat_position
                )

                db.add(seat)
                total_seats += 1

        db.commit()

        return {
            "message": "Seats generated successfully",
            "room_id": room.id,
            "room_number": room.room_number,
            "total_seats": total_seats
        }

    finally:
        db.close()

class ExamGroupCreate(BaseModel):
    exam_id: int
    department: str
    program: str
    semester: int
    section: str
    batch: str


@app.post("/exam-groups")
def create_exam_group(exam_group: ExamGroupCreate, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamGroup

    db = SessionLocal()

    try:
        # Check whether exam exists
        exam = db.query(Exam).filter(
            Exam.id == exam_group.exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        new_exam_group = ExamGroup(
            exam_id=exam_group.exam_id,
            department=exam_group.department,
            program=exam_group.program,
            semester=exam_group.semester,
            section=exam_group.section,
            batch=exam_group.batch
        )

        db.add(new_exam_group)
        db.commit()
        db.refresh(new_exam_group)

        return {
            "message": "Exam group created successfully",
            "exam_group_id": new_exam_group.id
        }

    finally:
        db.close()


@app.delete("/exam-groups/{group_id}")
def delete_exam_group(group_id: int, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import ExamGroup, Allocation

    db = SessionLocal()

    try:
        exam_group = db.query(ExamGroup).filter(
            ExamGroup.id == group_id
        ).first()

        if not exam_group:
            raise HTTPException(
                status_code=404,
                detail="Exam group not found"
            )

        # Prevent deletion if students from this group
        # already have seating allocations for its exam.
        allocated_student = db.query(Allocation).join(
            Student,
            Allocation.student_id == Student.id
        ).filter(
            Allocation.exam_id == exam_group.exam_id,
            Student.department == exam_group.department,
            Student.program == exam_group.program,
            Student.semester == exam_group.semester,
            Student.section == exam_group.section,
            Student.batch == exam_group.batch
        ).first()

        if allocated_student:
            raise HTTPException(
                status_code=400,
                detail="Cannot delete this group because students from this group already have seating allocations."
            )

        db.delete(exam_group)
        db.commit()

        return {
            "message": "Exam group deleted successfully",
            "exam_group_id": group_id
        }

    except:
        db.rollback()
        raise

    finally:
        db.close()


@app.get("/exam-groups")
def get_exam_groups():
    from app.database import SessionLocal
    from app.models import ExamGroup

    db = SessionLocal()

    try:
        exam_groups = db.query(ExamGroup).all()

        return [
            {
                "id": exam_group.id,
                "exam_id": exam_group.exam_id,
                "department": exam_group.department,
                "program": exam_group.program,
                "semester": exam_group.semester,
                "section": exam_group.section,
                "batch": exam_group.batch
            }
            for exam_group in exam_groups
        ]

    finally:
        db.close()

@app.get("/exams/{exam_id}/students")
def get_exam_students(exam_id: int, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamGroup, Student

    db = SessionLocal()

    try:
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        exam_groups = db.query(ExamGroup).filter(
            ExamGroup.exam_id == exam_id
        ).all()

        if not exam_groups:
            return []

        students = []

        for group in exam_groups:
            group_students = (
                db.query(Student)
                .filter(
                    Student.department == group.department,
                    Student.program == group.program,
                    Student.semester == group.semester,
                    Student.section == group.section,
                    Student.batch == group.batch
                )
                .all()
            )

            students.extend(group_students)

        return [
            {
                "id": student.id,
                "enrollment_no": student.enrollment_no,
                "roll_no": student.roll_no,
                "name": student.name,
                "department": student.department,
                "program": student.program,
                "semester": student.semester,
                "section": student.section,
                "batch": student.batch
            }
            for student in students
        ]

    finally:
        db.close()

# =========================================================
# EXAM-WISE FILTERED CANDIDATE STUDENTS
# =========================================================

@app.get("/exams/{exam_id}/candidate-students")
def get_candidate_students(
    exam_id: int,
    department: str | None = None,
    program: str | None = None,
    semester: int | None = None,
    section: str | None = None,
    batch: str | None = None,
    current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamCandidate, Student

    db = SessionLocal()

    try:
        # Check whether exam exists
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # Fetch students with filters
        query = db.query(Student)

        if department:
            query = query.filter(
                Student.department == department
            )

        if program:
            query = query.filter(
                Student.program == program
            )

        if semester is not None:
            query = query.filter(
                Student.semester == semester
            )

        if section:
            query = query.filter(
                Student.section == section
            )

        if batch:
            query = query.filter(
                Student.batch == batch
            )

        students = query.order_by(
            Student.name
        ).all()

        # Find students already selected for this exam
        selected_rows = db.query(
            ExamCandidate.student_id
        ).filter(
            ExamCandidate.exam_id == exam_id
        ).all()

        selected_student_ids = {
            row[0] for row in selected_rows
        }

        return {
            "exam_id": exam_id,
            "total_students": len(students),
            "students": [
                {
                    "id": student.id,
                    "enrollment_no": student.enrollment_no,
                    "roll_no": student.roll_no,
                    "name": student.name,
                    "department": student.department,
                    "program": student.program,
                    "semester": student.semester,
                    "section": student.section,
                    "batch": student.batch,
                    "selected": student.id in selected_student_ids
                }
                for student in students
            ]
        }

    finally:
        db.close()

# =========================================================
# SAVE / UPDATE EXAM CANDIDATES
# =========================================================

class ExamCandidateSelection(BaseModel):
    student_ids: list[int]


@app.put("/exams/{exam_id}/candidates")
def save_exam_candidates(
    exam_id: int,
    data: ExamCandidateSelection,
    current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamCandidate, Student

    db = SessionLocal()

    try:
        # Check exam
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # Remove duplicate IDs
        student_ids = list(set(data.student_ids))

        # Validate student IDs
        existing_students = db.query(Student.id).filter(
            Student.id.in_(student_ids)
        ).all()

        existing_student_ids = {
            row[0] for row in existing_students
        }

        invalid_ids = [
            student_id
            for student_id in student_ids
            if student_id not in existing_student_ids
        ]

        if invalid_ids:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid student IDs: {invalid_ids}"
            )

        # Replace previous selection for this exam
        db.query(ExamCandidate).filter(
            ExamCandidate.exam_id == exam_id
        ).delete(synchronize_session=False)

        # Save new selection
        candidates = [
            ExamCandidate(
                exam_id=exam_id,
                student_id=student_id
            )
            for student_id in student_ids
        ]

        db.add_all(candidates)
        db.commit()

        return {
            "message": "Exam candidates saved successfully",
            "exam_id": exam_id,
            "total_selected": len(student_ids),
            "student_ids": student_ids
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

# =========================================================
# GET SAVED EXAM CANDIDATES
# =========================================================

@app.get("/exams/{exam_id}/candidates")
def get_saved_exam_candidates(
    exam_id: int,
    current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamCandidate, Student

    db = SessionLocal()

    try:
        # Check exam
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # Fetch saved candidates with student details
        candidates = (
            db.query(ExamCandidate, Student)
            .join(
                Student,
                ExamCandidate.student_id == Student.id
            )
            .filter(
                ExamCandidate.exam_id == exam_id
            )
            .order_by(Student.name)
            .all()
        )

        return {
            "exam_id": exam_id,
            "total_selected": len(candidates),
            "candidates": [
                {
                    "candidate_id": candidate.id,
                    "student_id": student.id,
                    "enrollment_no": student.enrollment_no,
                    "roll_no": student.roll_no,
                    "name": student.name,
                    "department": student.department,
                    "program": student.program,
                    "semester": student.semester,
                    "section": student.section,
                    "batch": student.batch
                }
                for candidate, student in candidates
            ]
        }

    finally:
        db.close()

# =========================================================
# REMOVE INDIVIDUAL EXAM CANDIDATE
# =========================================================

@app.delete("/exams/{exam_id}/candidates/{student_id}")
def remove_exam_candidate(
    exam_id: int,
    student_id: int,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import ExamCandidate

    db = SessionLocal()

    try:
        candidate = db.query(ExamCandidate).filter(
            ExamCandidate.exam_id == exam_id,
            ExamCandidate.student_id == student_id
        ).first()

        if not candidate:
            raise HTTPException(
                status_code=404,
                detail="Candidate not found for this exam"
            )

        db.delete(candidate)
        db.commit()

        return {
            "message": "Candidate removed successfully",
            "exam_id": exam_id,
            "student_id": student_id
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()
# =========================================================
# GROUP SELECTED EXAM CANDIDATES
# =========================================================

@app.get("/exams/{exam_id}/students/grouped")
def get_grouped_exam_students(
    exam_id: int,
    current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, ExamCandidate, Student

    db = SessionLocal()

    try:
        # Check exam
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # Fetch only selected candidates
        candidates = (
            db.query(ExamCandidate, Student)
            .join(
                Student,
                ExamCandidate.student_id == Student.id
            )
            .filter(
                ExamCandidate.exam_id == exam_id
            )
            .order_by(
                Student.department,
                Student.semester,
                Student.name
            )
            .all()
        )

        grouped_students = {}

        for candidate, student in candidates:

            group_key = (
                student.department,
                student.program,
                student.semester,
                student.section,
                student.batch
            )

            if group_key not in grouped_students:
                grouped_students[group_key] = {
                    "department": student.department,
                    "program": student.program,
                    "semester": student.semester,
                    "section": student.section,
                    "batch": student.batch,
                    "student_count": 0,
                    "students": []
                }

            grouped_students[group_key]["student_count"] += 1

            grouped_students[group_key]["students"].append({
                "candidate_id": candidate.id,
                "student_id": student.id,
                "enrollment_no": student.enrollment_no,
                "roll_no": student.roll_no,
                "name": student.name
            })

        groups = list(grouped_students.values())

        return groups

    finally:
        db.close()
# =========================================================
# EXAM ALLOCATION PREVIEW - SELECTED CANDIDATES
# =========================================================

@app.get("/exams/{exam_id}/allocation/preview")
def allocation_preview(
    exam_id: int,
    current_user=Depends(require_admin)
):
    from app.database import SessionLocal
    from app.models import Exam, ExamCandidate, Room

    db = SessionLocal()

    try:
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        total_students = db.query(
            ExamCandidate
        ).filter(
            ExamCandidate.exam_id == exam_id
        ).count()

        rooms = db.query(Room).filter(
            Room.is_active == True
        ).all()

        total_capacity = sum(
            room.capacity for room in rooms
        )

        return {
            "exam_id": exam_id,
            "total_students": total_students,
            "total_rooms": len(rooms),
            "total_capacity": total_capacity,
            "remaining_capacity": max(
                0, total_capacity - total_students
            ),
            "capacity_sufficient": (
                total_capacity >= total_students
            ),
            "rooms": [
                {
                    "room_id": room.id,
                    "building": room.building,
                    "room_number": room.room_number,
                    "capacity": room.capacity
                }
                for room in rooms
            ]
        }

    finally:
        db.close()

@app.get("/rooms/{room_id}/available-seats")
def get_available_seats(room_id: int, exam_id: int , current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Room, Bench, Seat, Allocation, Exam

    db = SessionLocal()

    try:
        # Check whether the exam exists
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # Check whether the room exists
        room = db.query(Room).filter(
            Room.id == room_id
        ).first()

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

        # Get benches in the room
        benches = (
            db.query(Bench)
            .filter(Bench.room_id == room_id)
            .order_by(
                Bench.row_number,
                Bench.bench_number
            )
            .all()
        )

        result = []

        for bench in benches:
            seats = (
                db.query(Seat)
                .filter(Seat.bench_id == bench.id)
                .order_by(Seat.seat_position)
                .all()
            )

            bench_data = {
                "bench_id": bench.id,
                "row_number": bench.row_number,
                "bench_number": bench.bench_number,
                "seats": []
            }

            for seat in seats:
                # Check allocation for this exam only
                allocation = (
                    db.query(Allocation)
                    .filter(
                        Allocation.seat_id == seat.id,
                        Allocation.exam_id == exam_id
                    )
                    .first()
                )

                bench_data["seats"].append({
                    "seat_id": seat.id,
                    "seat_position": seat.seat_position,
                    "available": allocation is None
                })

            result.append(bench_data)

        return {
            "exam_id": exam_id,
            "room_id": room.id,
            "room_number": room.room_number,
            "total_benches": len(benches),
            "benches": result
        }

    finally:
        db.close()


@app.post("/exams/{exam_id}/allocate")
def allocate_exam_seats(exam_id: int, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import (
        Exam,
        ExamCandidate,
        Student,
        Room,
        Bench,
        Seat,
        Allocation
    )

    db = SessionLocal()

    try:
        # ---------------------------------------------------------
        # 1. Check exam
        # ---------------------------------------------------------
        exam = (
            db.query(Exam)
            .filter(Exam.id == exam_id)
            .first()
        )

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # ---------------------------------------------------------
        # 2. Get selected exam candidates
        # ---------------------------------------------------------

        selected_students = (
            db.query(Student)
            .join(
                ExamCandidate,
                ExamCandidate.student_id == Student.id
            )
            .filter(
                ExamCandidate.exam_id == exam_id
            )
            .order_by(
                Student.department,
                Student.program,
                Student.semester,
                Student.section,
                Student.batch
            )
            .all()
        )

        if not selected_students:
            raise HTTPException(
                status_code=400,
                detail="No candidates selected for this exam"
            )
        # ---------------------------------------------------------
        # 3. Clear previous allocations for this exam
        #
        # This makes allocation re-runnable.
        # ---------------------------------------------------------
        db.query(Allocation).filter(
            Allocation.exam_id == exam_id
        ).delete(
            synchronize_session=False
        )

        db.flush()

        # ---------------------------------------------------------
        # 4. Build academic groups from selected candidates
        # ---------------------------------------------------------

        groups = []
        groups_by_key = {}

        def enrollment_sort_key(student):
            value = str(student.enrollment_no).strip()

            if value.isdigit():
                return (0, int(value))

            return (1, value)

        for student in selected_students:

            group_key = (
                student.department,
                student.program,
                student.semester,
                student.section,
                student.batch
            )

            if group_key not in groups_by_key:
                groups_by_key[group_key] = {
                    "key": group_key,
                    "students": [],
                    "index": 0
                }

            groups_by_key[group_key]["students"].append(student)

        groups = list(groups_by_key.values())

        for group in groups:
            group["students"].sort(
                key=enrollment_sort_key
            )

        total_students = sum(
            len(group["students"])
            for group in groups
        )

        # ---------------------------------------------------------
        # 5. Get active rooms
        # ---------------------------------------------------------
        rooms = (
            db.query(Room)
            .filter(Room.is_active == True)
            .order_by(Room.id)
            .all()
        )

        if not rooms:
            raise HTTPException(
                status_code=400,
                detail="No active rooms available"
            )

        # ---------------------------------------------------------
        # 6. Prepare physical seats room-wise
        # ---------------------------------------------------------
        room_data = []

        total_capacity = 0

        for room in rooms:

            benches = (
                db.query(Bench)
                .filter(Bench.room_id == room.id)
                .order_by(
                    Bench.row_number,
                    Bench.bench_number
                )
                .all()
            )

            if not benches:
                continue

            room_seats = []

            for bench in benches:

                seats = (
                    db.query(Seat)
                    .filter(Seat.bench_id == bench.id)
                    .order_by(Seat.seat_position)
                    .all()
                )

                for seat in seats:
                    room_seats.append({
                        "seat": seat,
                        "bench": bench
                    })

            if room_seats:
                room_data.append({
                    "room": room,
                    "seats": room_seats
                })

                total_capacity += len(room_seats)

        # ---------------------------------------------------------
        # 7. Capacity check
        # ---------------------------------------------------------
        if total_capacity < total_students:

            db.rollback()

            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Not enough total seating capacity",
                    "students": total_students,
                    "available_capacity": total_capacity,
                    "unallocated_students":
                        total_students - total_capacity
                }
            )

        # ---------------------------------------------------------
        # 8. Prepare allocation
        #
        # We rotate through academic groups.
        #
        # Example:
        #
        # CSE -> ECE -> IT -> CSE -> ECE -> IT
        #
        # This helps distribute different academic groups.
        # ---------------------------------------------------------
        allocations_created = []

        group_pointer = 0

        def get_next_group():
            nonlocal group_pointer

            total_groups = len(groups)

            for _ in range(total_groups):

                group = groups[group_pointer]

                group_pointer = (
                    group_pointer + 1
                ) % total_groups

                if group["index"] < len(group["students"]):
                    return group

            return None

        # ---------------------------------------------------------
        # 9. Fill rooms
        # ---------------------------------------------------------
        for room_info in room_data:

            room = room_info["room"]
            room_seats = room_info["seats"]

            # Group seats by bench
            benches_map = {}

            for seat_info in room_seats:

                bench_id = seat_info["bench"].id

                if bench_id not in benches_map:
                    benches_map[bench_id] = {
                        "bench": seat_info["bench"],
                        "seats": []
                    }

                benches_map[bench_id]["seats"].append(
                    seat_info["seat"]
                )

            ordered_benches = sorted(
                benches_map.values(),
                key=lambda item: (
                    item["bench"].row_number,
                    item["bench"].bench_number
                )
            )

            # -----------------------------------------------------
            # Process every bench
            # -----------------------------------------------------
            for bench_info in ordered_benches:

                bench = bench_info["bench"]

                seats = sorted(
                    bench_info["seats"],
                    key=lambda seat: seat.seat_position
                )

                for seat in seats:

                    # Check if everyone has been allocated
                    if len(allocations_created) >= total_students:
                        break

                    group = get_next_group()

                    if not group:
                        break

                    student = group["students"][
                        group["index"]
                    ]

                    allocation = Allocation(
                        exam_id=exam_id,
                        student_id=student.id,
                        seat_id=seat.id
                    )

                    db.add(allocation)

                    allocations_created.append({
                        "student_id": student.id,
                        "enrollment_no": student.enrollment_no,
                        "roll_no": student.roll_no,
                        "student_name": student.name,
                        "department": student.department,
                        "program": student.program,
                        "semester": student.semester,
                        "section": student.section,
                        "batch": student.batch,
                        "room_id": room.id,
                        "building": room.building,
                        "room_number": room.room_number,
                        "row_number": bench.row_number,
                        "bench_number": bench.bench_number,
                        "seat_position": seat.seat_position,
                        "seat_id": seat.id
                    })

                    group["index"] += 1

            if len(allocations_created) >= total_students:
                break

        # ---------------------------------------------------------
        # 10. Final allocation count check
        # ---------------------------------------------------------
        if len(allocations_created) != total_students:

            db.rollback()

            raise HTTPException(
                status_code=400,
                detail={
                    "message": "Allocation could not be completed",
                    "total_students": total_students,
                    "allocated": len(allocations_created),
                    "unallocated":
                        total_students -
                        len(allocations_created)
                }
            )

        # ---------------------------------------------------------
        # 11. Save
        # ---------------------------------------------------------
        db.commit()

        # ---------------------------------------------------------
        # 12. Response
        # ---------------------------------------------------------
        return {
            "message": "Smart seat allocation completed successfully",
            "exam_id": exam_id,
            "total_students": total_students,
            "allocated": len(allocations_created),
            "unallocated": 0,
            "groups": len(groups),
            "allocations": allocations_created
        }

    except HTTPException:
        db.rollback()
        raise

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()

@app.get("/exams/{exam_id}/allocations")
def get_exam_allocations(exam_id: int, current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, Allocation, Student, Seat, Bench, Room

    db = SessionLocal()

    try:
        # Check exam
        exam = db.query(Exam).filter(
            Exam.id == exam_id
        ).first()

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        allocations = (
            db.query(Allocation)
            .filter(Allocation.exam_id == exam_id)
            .all()
        )

        result = []

        for allocation in allocations:

            student = db.query(Student).filter(
                Student.id == allocation.student_id
            ).first()

            seat = db.query(Seat).filter(
                Seat.id == allocation.seat_id
            ).first()

            if not student or not seat:
                continue

            bench = db.query(Bench).filter(
                Bench.id == seat.bench_id
            ).first()

            if not bench:
                continue

            room = db.query(Room).filter(
                Room.id == bench.room_id
            ).first()

            if not room:
                continue

            result.append({
                "allocation_id": allocation.id,

                "student": {
                    "id": student.id,
                    "enrollment_no": student.enrollment_no,
                    "roll_no": student.roll_no,
                    "name": student.name,
                    "department": student.department,
                    "program": student.program,
                    "semester": student.semester,
                    "section": student.section,
                    "batch": student.batch
                },

                "room": {
                    "room_id": room.id,
                    "building": room.building,
                    "room_number": room.room_number
                },

                "seat": {
                    "seat_id": seat.id,
                    "row_number": bench.row_number,
                    "bench_number": bench.bench_number,
                    "seat_position": seat.seat_position
                }
            })

        return {
            "exam_id": exam_id,
            "total_allocations": len(result),
            "allocations": result
        }

    finally:
        db.close()

@app.get("/exams/{exam_id}/allocation/validate")
def validate_exam_allocation(exam_id: int ,current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import (
        Exam,
        ExamGroup,
        Student,
        Room,
        Bench,
        Seat,
        Allocation
    )

    db = SessionLocal()

    try:
        # ---------------------------------------------------------
        # 1. Check exam
        # ---------------------------------------------------------
        exam = (
            db.query(Exam)
            .filter(Exam.id == exam_id)
            .first()
        )

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # ---------------------------------------------------------
        # 2. Find expected students from exam groups
        # ---------------------------------------------------------
        exam_groups = (
            db.query(ExamGroup)
            .filter(ExamGroup.exam_id == exam_id)
            .all()
        )

        expected_student_ids = set()

        for group in exam_groups:

            group_students = (
                db.query(Student)
                .filter(
                    Student.department == group.department,
                    Student.program == group.program,
                    Student.semester == group.semester,
                    Student.section == group.section,
                    Student.batch == group.batch
                )
                .all()
            )

            for student in group_students:
                expected_student_ids.add(student.id)

        expected_students = len(expected_student_ids)

        # ---------------------------------------------------------
        # 3. Get allocations for this exam
        # ---------------------------------------------------------
        allocations = (
            db.query(Allocation)
            .filter(Allocation.exam_id == exam_id)
            .all()
        )

        allocated_students = len(allocations)

        # ---------------------------------------------------------
        # 4. Check duplicate student allocation
        # ---------------------------------------------------------
        student_ids = [
            allocation.student_id
            for allocation in allocations
        ]

        unique_student_ids = set(student_ids)

        duplicate_student_allocations = (
            len(student_ids) - len(unique_student_ids)
        )

        # ---------------------------------------------------------
        # 5. Check duplicate seat allocation
        # ---------------------------------------------------------
        seat_ids = [
            allocation.seat_id
            for allocation in allocations
        ]

        unique_seat_ids = set(seat_ids)

        duplicate_seat_allocations = (
            len(seat_ids) - len(unique_seat_ids)
        )

        # ---------------------------------------------------------
        # 6. Find unallocated students
        # ---------------------------------------------------------
        unallocated_student_ids = (
            expected_student_ids - unique_student_ids
        )

        # ---------------------------------------------------------
        # 7. Check invalid student allocations
        # ---------------------------------------------------------
        invalid_student_ids = (
            unique_student_ids - expected_student_ids
        )

        # ---------------------------------------------------------
        # 8. Check room capacity
        # ---------------------------------------------------------
        room_usage = {}
        capacity_violations = []

        for allocation in allocations:

            seat = (
                db.query(Seat)
                .filter(Seat.id == allocation.seat_id)
                .first()
            )

            if not seat:
                continue

            bench = (
                db.query(Bench)
                .filter(Bench.id == seat.bench_id)
                .first()
            )

            if not bench:
                continue

            room = (
                db.query(Room)
                .filter(Room.id == bench.room_id)
                .first()
            )

            if not room:
                continue

            room_usage.setdefault(
                room.id,
                {
                    "room_id": room.id,
                    "building": room.building,
                    "room_number": room.room_number,
                    "capacity": room.capacity,
                    "allocated": 0
                }
            )

            room_usage[room.id]["allocated"] += 1

        for room_id, usage in room_usage.items():

            if usage["allocated"] > usage["capacity"]:

                capacity_violations.append({
                    "room_id": usage["room_id"],
                    "building": usage["building"],
                    "room_number": usage["room_number"],
                    "capacity": usage["capacity"],
                    "allocated": usage["allocated"]
                })

        # ---------------------------------------------------------
        # 9. Overall validation
        # ---------------------------------------------------------
        errors = []

        if allocated_students != expected_students:
            errors.append(
                "Allocated student count does not match expected student count"
            )

        if duplicate_student_allocations > 0:
            errors.append(
                "Duplicate student allocation detected"
            )

        if duplicate_seat_allocations > 0:
            errors.append(
                "Duplicate seat allocation detected"
            )

        if unallocated_student_ids:
            errors.append(
                "One or more students are not allocated"
            )

        if invalid_student_ids:
            errors.append(
                "Allocation contains students who are not part of this exam"
            )

        if capacity_violations:
            errors.append(
                "One or more rooms exceed their capacity"
            )

        is_valid = len(errors) == 0

        # ---------------------------------------------------------
        # 10. Final validation response
        # ---------------------------------------------------------
        return {
            "exam_id": exam_id,
            "valid": is_valid,

            "summary": {
                "expected_students": expected_students,
                "allocated_students": allocated_students,
                "unallocated_students": len(
                    unallocated_student_ids
                ),
                "duplicate_student_allocations":
                    duplicate_student_allocations,
                "duplicate_seat_allocations":
                    duplicate_seat_allocations
            },

            "capacity_violations": capacity_violations,

            "errors": errors
        }

    finally:
        db.close()

@app.get("/exams/{exam_id}/student-seat")
def get_student_seat(
    exam_id: int,
    enrollment_no: str | None = None,
    roll_no: str | None = None
):
    from app.database import SessionLocal
    from app.models import (
        Exam,
        Student,
        Allocation,
        Seat,
        Bench,
        Room
    )

    db = SessionLocal()

    try:
        # ---------------------------------------------------------
        # 1. Check exam
        # ---------------------------------------------------------
        exam = (
            db.query(Exam)
            .filter(Exam.id == exam_id)
            .first()
        )

        if not exam:
            raise HTTPException(
                status_code=404,
                detail="Exam not found"
            )

        # ---------------------------------------------------------
        # 2. Search field required
        # ---------------------------------------------------------
        if not enrollment_no and not roll_no:
            raise HTTPException(
                status_code=400,
                detail="Provide enrollment_no or roll_no"
            )

        # ---------------------------------------------------------
        # 3. Find student
        # ---------------------------------------------------------
        student_query = db.query(Student)

        if enrollment_no:
            student_query = student_query.filter(
                Student.enrollment_no == enrollment_no
            )

        elif roll_no:
            student_query = student_query.filter(
                Student.roll_no == roll_no
            )

        student = student_query.first()

        if not student:
            raise HTTPException(
                status_code=404,
                detail="Student not found"
            )

        # ---------------------------------------------------------
        # 4. Find student's allocation
        # ---------------------------------------------------------
        allocation = (
            db.query(Allocation)
            .filter(
                Allocation.exam_id == exam_id,
                Allocation.student_id == student.id
            )
            .first()
        )

        if not allocation:
            raise HTTPException(
                status_code=404,
                detail="Seat not allocated for this exam"
            )

        # ---------------------------------------------------------
        # 5. Get student's seat
        # ---------------------------------------------------------
        seat = (
            db.query(Seat)
            .filter(Seat.id == allocation.seat_id)
            .first()
        )

        if not seat:
            raise HTTPException(
                status_code=404,
                detail="Seat not found"
            )

        # ---------------------------------------------------------
        # 6. Get student's bench
        # ---------------------------------------------------------
        bench = (
            db.query(Bench)
            .filter(Bench.id == seat.bench_id)
            .first()
        )

        if not bench:
            raise HTTPException(
                status_code=404,
                detail="Bench not found"
            )

        # ---------------------------------------------------------
        # 7. Get student's room
        # ---------------------------------------------------------
        room = (
            db.query(Room)
            .filter(Room.id == bench.room_id)
            .first()
        )

        if not room:
            raise HTTPException(
                status_code=404,
                detail="Room not found"
            )

        # ---------------------------------------------------------
        # 8. Get all benches of this room
        # ---------------------------------------------------------
        benches = (
            db.query(Bench)
            .filter(Bench.room_id == room.id)
            .order_by(
                Bench.row_number,
                Bench.bench_number
            )
            .all()
        )

        # ---------------------------------------------------------
        # 9. Build complete seating map
        # ---------------------------------------------------------
        seating_map = []

        for current_bench in benches:

            seats = (
                db.query(Seat)
                .filter(
                    Seat.bench_id == current_bench.id
                )
                .order_by(Seat.seat_position)
                .all()
            )

            bench_data = {
                "bench_id": current_bench.id,
                "row_number": current_bench.row_number,
                "bench_number": current_bench.bench_number,
                "seats": []
            }

            for current_seat in seats:

                current_allocation = (
                    db.query(Allocation)
                    .filter(
                        Allocation.exam_id == exam_id,
                        Allocation.seat_id == current_seat.id
                    )
                    .first()
                )

                seat_data = {
                    "seat_id": current_seat.id,
                    "seat_position": current_seat.seat_position,
                    "occupied": current_allocation is not None,
                    "is_student_seat":
                        current_seat.id == seat.id
                }

                # -------------------------------------------------
                # 10. Add student information if occupied
                # -------------------------------------------------
                

                bench_data["seats"].append(seat_data)

            seating_map.append(bench_data)

        # ---------------------------------------------------------
        # 11. Final response
        # ---------------------------------------------------------
        return {
            "student": {
                "name": student.name,
                "enrollment_no": student.enrollment_no,
                "roll_no": student.roll_no,
                "department": student.department,
                "program": student.program,
                "semester": student.semester,
                "section": student.section,
                "batch": student.batch
            },

            "exam": {
                "subject_code": exam.subject_code,
                "subject_name": exam.subject_name,
                "exam_date": exam.exam_date,
                "shift": exam.shift,
                "start_time": exam.start_time,
                "end_time": exam.end_time
            },

            "seat": {
                "building": room.building,
                "room_number": room.room_number,
                "row_number": bench.row_number,
                "bench_number": bench.bench_number,
                "seat_position": seat.seat_position,
                "seat_id": seat.id
            },

            "room": {
                "room_id": room.id,
                "room_number": room.room_number,
                "total_rows": room.total_rows,
                "benches_per_row": room.benches_per_row,
                "seats_per_bench": room.seats_per_bench,
                "capacity": room.capacity
            },

            "seating_map": seating_map
        }

    finally:
        db.close()

from fastapi.responses import StreamingResponse
from app.reports import generate_seating_plan_pdf, generate_attendance_pdf

@app.get("/exams/{exam_id}/rooms/{room_id}/pdf/seating-plan")
def get_seating_plan_pdf_endpoint(exam_id: int, room_id: int , current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, Room, Bench, Seat, Allocation, Student
    
    db = SessionLocal()
    try:
        exam = db.query(Exam).filter(Exam.id == exam_id).first()
        room = db.query(Room).filter(Room.id == room_id).first()
        if not exam or not room:
            raise HTTPException(status_code=404, detail="Exam or Room not found")
            
        benches = db.query(Bench).filter(Bench.room_id == room.id).order_by(Bench.row_number, Bench.bench_number).all()
        benches_map = []
        for bench in benches:
            seats = db.query(Seat).filter(Seat.bench_id == bench.id).order_by(Seat.seat_position).all()
            bench_data = {"bench": bench, "seats": []}
            for seat in seats:
                allocation = db.query(Allocation).filter(Allocation.exam_id == exam_id, Allocation.seat_id == seat.id).first()
                seat_data = {"seat": seat}
                if allocation:
                    student = db.query(Student).filter(Student.id == allocation.student_id).first()
                    if student:
                        seat_data["student"] = student
                bench_data["seats"].append(seat_data)
            benches_map.append(bench_data)
            
        pdf_buffer = generate_seating_plan_pdf(exam, room, benches_map)
        return StreamingResponse(
            pdf_buffer, 
            media_type="application/pdf", 
            headers={"Content-Disposition": f"attachment; filename=seating_plan_{room.room_number}.pdf"}
        )
    finally:
        db.close()

@app.get("/exams/{exam_id}/rooms/{room_id}/pdf/attendance")
def get_attendance_pdf_endpoint(exam_id: int, room_id: int , current_user=Depends(require_admin)):
    from app.database import SessionLocal
    from app.models import Exam, Room, Bench, Seat, Allocation, Student
    
    db = SessionLocal()
    try:
        exam = db.query(Exam).filter(Exam.id == exam_id).first()
        room = db.query(Room).filter(Room.id == room_id).first()
        if not exam or not room:
            raise HTTPException(status_code=404, detail="Exam or Room not found")
            
        benches = db.query(Bench).filter(Bench.room_id == room.id).order_by(Bench.row_number, Bench.bench_number).all()
        benches_map = []
        for bench in benches:
            seats = db.query(Seat).filter(Seat.bench_id == bench.id).order_by(Seat.seat_position).all()
            bench_data = {"bench": bench, "seats": []}
            for seat in seats:
                allocation = db.query(Allocation).filter(Allocation.exam_id == exam_id, Allocation.seat_id == seat.id).first()
                seat_data = {"seat": seat}
                if allocation:
                    student = db.query(Student).filter(Student.id == allocation.student_id).first()
                    if student:
                        seat_data["student"] = student
                bench_data["seats"].append(seat_data)
            benches_map.append(bench_data)
            
        pdf_buffer = generate_attendance_pdf(exam, room, benches_map)
        return StreamingResponse(
            pdf_buffer, 
            media_type="application/pdf", 
            headers={"Content-Disposition": f"attachment; filename=attendance_{room.room_number}.pdf"}
        )
    finally:
        db.close()
