from sqlalchemy import String, Integer, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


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
        nullable=False
    )

    name: Mapped[str] = mapped_column(
        String(100),
        nullable=False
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
        nullable=False
    )

    shift: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    start_time: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )

    end_time: Mapped[str] = mapped_column(
        String(20),
        nullable=False
    )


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

class Bench(Base):
    __tablename__ = "benches"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    room_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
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

class Seat(Base):
    __tablename__ = "seats"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)

    bench_id: Mapped[int] = mapped_column(Integer, nullable=False)

    seat_position: Mapped[int] = mapped_column(Integer, nullable=False)

class ExamGroup(Base):
    __tablename__ = "exam_groups"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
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

class Allocation(Base):
    __tablename__ = "allocations"

    id: Mapped[int] = mapped_column(
        Integer,
        primary_key=True,
        index=True
    )

    exam_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    student_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
    )

    seat_id: Mapped[int] = mapped_column(
        Integer,
        nullable=False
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