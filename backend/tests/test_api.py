import os
os.environ["DATABASE_URL"] = "sqlite:///./test_placementiq.db"

from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health_and_auth_flow():
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["ok"] is True

    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Test Student",
            "email": "pytest.student@demo.edu",
            "password": "StrongPassword@123",
        },
    )
    assert reg.status_code in (201, 409)

    login = client.post(
        "/api/auth/login",
        json={"email": "pytest.student@demo.edu", "password": "StrongPassword@123"},
    )
    assert login.status_code == 200
    token = login.json()["token"]

    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["role"] == "student"

    # Verify student cannot access admin analytics (RBAC)
    admin_res = client.get("/api/admin/analytics", headers={"Authorization": f"Bearer {token}"})
    assert admin_res.status_code == 403
