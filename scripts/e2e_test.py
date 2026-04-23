import requests
import sys

BASE_URL = "http://localhost:8000/api"

def print_step(msg):
    print(f"\n--- {msg} ---")

def main():
    email = "test@example.com"
    password = "TestPass1234"
    name = "Test User"
    
    # 3. Register a new user
    print_step("Test: Register new user")
    resp = requests.post(f"{BASE_URL}/auth/register", json={
        "name": name,
        "email": email,
        "password": password,
        "confirm_password": password
    })
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    if resp.status_code != 201:
        print("Registration failed unexpectedly!")
        sys.exit(1)
        
    tokens = resp.json()
    access_token = tokens["access_token"]
    refresh_token = tokens["refresh_token"]
    
    # 5. Log out
    print_step("Test: Log out")
    resp = requests.post(f"{BASE_URL}/auth/logout", 
                         headers={"Authorization": f"Bearer {access_token}"},
                         json={"refresh_token": refresh_token})
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    
    # 6 & 7. Login with the same credentials
    print_step("Test: Login with valid credentials")
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": email,
        "password": password
    })
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    if resp.status_code != 200:
        print("Login failed unexpectedly!")
        sys.exit(1)
    
    # 8. Try registering the same email again
    print_step("Test: Register duplicate email")
    resp = requests.post(f"{BASE_URL}/auth/register", json={
        "name": name,
        "email": email,
        "password": password,
        "confirm_password": password
    })
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    assert resp.status_code == 409
    
    # 9. Try logging in with wrong password
    print_step("Test: Login with wrong password")
    resp = requests.post(f"{BASE_URL}/auth/login", json={
        "email": email,
        "password": "WrongPassword123"
    })
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.json()}")
    assert resp.status_code == 401
    
    print("\nAll end-to-end tests passed!")

if __name__ == "__main__":
    main()
