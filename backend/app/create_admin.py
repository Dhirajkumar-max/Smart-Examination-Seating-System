
from getpass import getpass

from pwdlib import PasswordHash
from app.database import SessionLocal
from app.models import User

password_hash = PasswordHash.recommended()


def main():
    email = input("Admin email: ").strip().lower()

    if not email or "@" not in email:
        print("Please enter a valid email.")
        return

    password = getpass("Create admin password (minimum 12 characters): ")

    if len(password) < 12:
        print("Password must be at least 12 characters.")
        return

    confirm_password = getpass("Confirm password: ")

    if password != confirm_password:
        print("Passwords do not match.")
        return

    db = SessionLocal()

    try:
        existing_user = db.query(User).filter(User.email == email).first()

        if existing_user:
            print("This email already exists. No changes made.")
            return

        admin = User(
            email=email,
            password_hash=password_hash.hash(password),
            role="admin",
            is_active=True,
        )

        db.add(admin)
        db.commit()

        print("Admin account created successfully.")

    except Exception:
        db.rollback()
        raise

    finally:
        db.close()


if __name__ == "__main__":
    main()
