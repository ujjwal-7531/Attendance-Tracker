from sqlalchemy import text
from backend.database import engine

with engine.connect() as connection:

    result = connection.execute(
        text("SELECT current_database(), current_user")
    )

    database, user = result.one()

    print("Database connected successfully!")
    print("Database:", database)
    print("User:", user)