#!/usr/bin/env python
"""
Reset Database Utility

Deletes the existing database file and recreates all tables.
Useful during development when schema changes or when the DB gets into a bad state.
"""

import os
import sys

# Add the root directory to the python path so 'backend' can be imported
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.database import Base, engine
from backend.config import settings

def main():
    print("=" * 40)
    print("Database Reset Utility")
    print("=" * 40)
    
    # Identify database file path from config URL
    db_url = settings.DATABASE_URL
    if not db_url.startswith("sqlite:///"):
        print("Error: This script only supports SQLite databases.")
        sys.exit(1)
    
    # Get the file path (strip sqlite:///)
    db_path = db_url.replace("sqlite:///", "")
    
    # If the path is relative to the backend dir but we are running from root
    # Adjust it if needed, but in our case it's usually relative to where you run it
    
    if os.path.exists(db_path):
        print(f"[*] Found existing database at {db_path}")
        try:
            os.remove(db_path)
            print(f"[+] Deleted {db_path}")
        except Exception as e:
            print(f"[-] Failed to delete {db_path}: {e}")
            sys.exit(1)
    else:
        print(f"[*] No existing database found at {db_path}")

    print("[*] Recreating database tables...")
    try:
        # Re-import models to ensure they are registered with Base
        import backend.models  # noqa: F401
        
        Base.metadata.create_all(bind=engine)
        print("[+] Tables created successfully.")
    except Exception as e:
        print(f"[-] Failed to create tables: {e}")
        sys.exit(1)
        
    print("=" * 40)
    print("Database reset complete!")

if __name__ == "__main__":
    main()
