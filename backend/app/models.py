from sqlalchemy import String, Integer, Boolean, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


# =========================================================
# STUDENT
# =========================================================

class Student(Base):
    __tablename__ = "students"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    enrollment_no: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    roll_no: Mapped[str] = mapped_column(
        String(50),
        nullable=False,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    department: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
        index=True
    )

    program: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    semester: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        index=True
    )

    section: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    batch: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )


# =========================================================
# EXAM
# =========================================================

class Exam(Base):
    __tablename__ = "exams"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    subject_code: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    subject_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    exam_date: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True
    )

    shift: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        index=True
    )

    start_time: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    end_time: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        nullable=False,
        default="draft"
    )


# =========================================================
# ROOM
# =========================================================

class Room(Base):
    __tablename__ = "rooms"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    building: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    room_number: Mapped[str] = mapped_column(
        String(50),
        nullable=False
    )

    total_rows: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    benches_per_row: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    seats_per_bench: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    capacity: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )

    __table_args__ = (
        UniqueConstraint(
            "building",
            "room_number",
            name="uq_building_room"
        ),
    )


# =========================================================
# EXAM CANDIDATE
# =========================================================

class ExamCandidate(Base):
    __tablename__ = "exam_candidates"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        ForeignKey("exams.id"),
        nullable=False,
        index=True
    )

    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id"),
        nullable=False,
        index=True
    )

    exam: Mapped["Exam"] = relationship(
        "Exam"
    )

    student: Mapped["Student"] = relationship(
        "Student"
    )

    __table_args__ = (
        UniqueConstraint(
            "exam_id",
            "student_id",
            name="uq_exam_candidate"
        ),
    )


# =========================================================
# BENCH
# =========================================================

class Bench(Base):
    __tablename__ = "benches"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=False,
        index=True
    )

    row_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    bench_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    seats_count: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    room: Mapped["Room"] = relationship(
        "Room"
    )

    __table_args__ = (
        UniqueConstraint(
            "room_id",
            "row_number",
            "bench_number",
            name="uq_room_bench"
        ),
    )


# =========================================================
# SEAT
# =========================================================

class Seat(Base):
    __tablename__ = "seats"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    bench_id: Mapped[int] = mapped_column(
        ForeignKey("benches.id"),
        nullable=False,
        index=True
    )

    seat_position: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    bench: Mapped["Bench"] = relationship(
        "Bench"
    )

    __table_args__ = (
        UniqueConstraint(
            "bench_id",
            "seat_position",
            name="uq_bench_seat"
        ),
    )


# =========================================================
# EXAM GROUP
# =========================================================

class ExamGroup(Base):
    __tablename__ = "exam_groups"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        ForeignKey("exams.id"),
        nullable=False,
        index=True
    )

    department: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    program: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    semester: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    section: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    batch: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    exam: Mapped["Exam"] = relationship(
        "Exam"
    )

    __table_args__ = (
        UniqueConstraint(
            "exam_id",
            "department",
            "program",
            "semester",
            "section",
            "batch",
            name="uq_exam_group"
        ),
    )


# =========================================================
# EXAM ROOM
# =========================================================

class ExamRoom(Base):
    __tablename__ = "exam_rooms"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        ForeignKey("exams.id"),
        nullable=False,
        index=True
    )

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=False,
        index=True
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )

    exam: Mapped["Exam"] = relationship(
        "Exam"
    )

    room: Mapped["Room"] = relationship(
        "Room"
    )

    __table_args__ = (
        UniqueConstraint(
            "exam_id",
            "room_id",
            name="uq_exam_room"
        ),
    )


# =========================================================
# ALLOCATION
# =========================================================

class Allocation(Base):
    __tablename__ = "allocations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        ForeignKey("exams.id"),
        nullable=False,
        index=True
    )

    student_id: Mapped[int] = mapped_column(
        ForeignKey("students.id"),
        nullable=False,
        index=True
    )

    seat_id: Mapped[int] = mapped_column(
        ForeignKey("seats.id"),
        nullable=False,
        index=True
    )

    exam: Mapped["Exam"] = relationship(
        "Exam"
    )

    student: Mapped["Student"] = relationship(
        "Student"
    )

    seat: Mapped["Seat"] = relationship(
        "Seat"
    )

    __table_args__ = (
        UniqueConstraint(
            "exam_id",
            "student_id",
            name="uq_exam_student"
        ),
        UniqueConstraint(
            "exam_id",
            "seat_id",
            name="uq_exam_seat"
        ),
    )


# =========================================================
# INVIGILATOR
# =========================================================

class Invigilator(Base):
    __tablename__ = "invigilators"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    faculty_id: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False,
        index=True
    )

    department: Mapped[str] = mapped_column(
        String(100),
        nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )


# =========================================================
# INVIGILATOR ASSIGNMENT
# =========================================================

class InvigilatorAssignment(Base):
    __tablename__ = "invigilator_assignments"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        ForeignKey("exams.id"),
        nullable=False,
        index=True
    )

    room_id: Mapped[int] = mapped_column(
        ForeignKey("rooms.id"),
        nullable=False,
        index=True
    )

    invigilator_id: Mapped[int] = mapped_column(
        ForeignKey("invigilators.id"),
        nullable=False,
        index=True
    )

    exam: Mapped["Exam"] = relationship(
        "Exam"
    )

    room: Mapped["Room"] = relationship(
        "Room"
    )

    invigilator: Mapped["Invigilator"] = relationship(
        "Invigilator"
    )

    __table_args__ = (
        UniqueConstraint(
            "exam_id",
            "room_id",
            name="uq_exam_room_invigilator"
        ),
        UniqueConstraint(
            "exam_id",
            "invigilator_id",
            name="uq_exam_invigilator"
        ),
    )


# =========================================================
# ADMIN USER / AUTHENTICATION
# =========================================================

class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    email: Mapped[str] = mapped_column(
        String(255),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash: Mapped[str] = mapped_column(
        String(255),
        nullable=False
    )

    role: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
        default="admin"
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True
    )
