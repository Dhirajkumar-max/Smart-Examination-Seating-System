from app.database import Base, engine
from app.models import ExamCandidate

Base.metadata.create_all(
    bind=engine,
    tables=[ExamCandidate.__table__]
)

print("exam_candidates table created successfully")