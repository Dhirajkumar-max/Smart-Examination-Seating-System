import pandas as pd

from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import Student


REQUIRED_COLUMNS = [
    "enrollment_no",
    "roll_no",
    "name",
    "department",
    "program",
    "semester",
    "section",
    "batch",
]


def import_students_from_excel(file_path: str):
    df = pd.read_excel(file_path)

    # Check required columns
    missing_columns = [
        column for column in REQUIRED_COLUMNS
        if column not in df.columns
    ]

    if missing_columns:
        raise ValueError(
            f"Missing columns: {', '.join(missing_columns)}"
        )

    db: Session = SessionLocal()

    imported = 0
    skipped = 0

    try:
        for _, row in df.iterrows():

            enrollment_no = str(row["enrollment_no"]).strip()

            # Skip empty enrollment numbers
            if not enrollment_no or enrollment_no == "nan":
                skipped += 1
                continue

            # Check duplicate enrollment number
            existing_student = (
                db.query(Student)
                .filter(Student.enrollment_no == enrollment_no)
                .first()
            )

            if existing_student:
                skipped += 1
                continue

            student = Student(
                enrollment_no=enrollment_no,
                roll_no=str(row["roll_no"]).strip(),
                name=str(row["name"]).strip(),
                department=str(row["department"]).strip(),
                program=str(row["program"]).strip(),
                semester=int(row["semester"]),
                section=str(row["section"]).strip(),
                batch=str(row["batch"]).strip(),
            )

            db.add(student)
            imported += 1

        db.commit()

        return {
            "imported": imported,
            "skipped": skipped,
        }

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()