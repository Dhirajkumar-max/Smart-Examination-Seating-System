from app.database import engine, Base

from app.models import Student, Exam, Room, Bench, Seat, ExamGroup, Allocation , User

Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")