import os
import uuid

import pytest
import requests

# Core API integration coverage: auth, role authorization, property moderation, booking workflow, and dashboards
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")


@pytest.fixture(scope="session")
def base_url():
    if not BASE_URL:
        pytest.skip("REACT_APP_BACKEND_URL is not set")
    return BASE_URL.rstrip("/")


@pytest.fixture(scope="session")
def api_client():
    session = requests.Session()
    session.headers.update({"Content-Type": "application/json"})
    return session


@pytest.fixture(scope="session")
def test_data():
    run_id = uuid.uuid4().hex[:8]
    return {
        "run_id": run_id,
        "tenant": {
            "name": f"TEST_Tenant_{run_id}",
            "email": f"test_tenant_{run_id}@example.com",
            "password": "testpass123",
            "role": "tenant",
        },
        "owner": {
            "name": f"TEST_Owner_{run_id}",
            "email": f"test_owner_{run_id}@example.com",
            "password": "testpass123",
            "role": "owner",
        },
        "property_id": None,
        "booking_id": None,
        "tenant_token": None,
        "owner_token": None,
        "admin_token": None,
    }


def auth_headers(token: str) -> dict:
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


def test_register_tenant_and_owner(api_client, base_url, test_data):
    for role_key in ["tenant", "owner"]:
        payload = test_data[role_key]
        response = api_client.post(f"{base_url}/api/auth/register", json=payload)
        assert response.status_code == 200
        body = response.json()

        assert isinstance(body.get("access_token"), str)
        assert body["user"]["email"] == payload["email"]
        assert body["user"]["role"] == payload["role"]


def test_login_and_auth_me_for_all_roles(api_client, base_url, test_data):
    credentials = [
        ("tenant", test_data["tenant"]["email"], test_data["tenant"]["password"]),
        ("owner", test_data["owner"]["email"], test_data["owner"]["password"]),
        ("admin", "admin@househunt.com", "admin123"),
    ]

    for role, email, password in credentials:
        login_response = api_client.post(
            f"{base_url}/api/auth/login",
            json={"email": email, "password": password},
        )
        assert login_response.status_code == 200
        login_body = login_response.json()

        token = login_body["access_token"]
        test_data[f"{role}_token"] = token

        me_response = api_client.get(f"{base_url}/api/auth/me", headers=auth_headers(token))
        assert me_response.status_code == 200
        me_body = me_response.json()

        assert me_body["email"] == email
        assert me_body["role"] == role


def test_tenant_cannot_create_property(api_client, base_url, test_data):
    payload = {
        "title": "TEST Unauthorized listing",
        "description": "This description is long enough to pass validation constraints.",
        "location": "Austin",
        "price": 1800,
        "property_type": "Apartment",
        "bedrooms": 2,
        "bathrooms": 1,
        "amenities": ["Gym"],
        "image_url": "https://images.unsplash.com/photo-1560185127-6ed189bf02f4",
    }
    response = api_client.post(
        f"{base_url}/api/properties",
        json=payload,
        headers=auth_headers(test_data["tenant_token"]),
    )
    assert response.status_code == 403
    assert "detail" in response.json()


def test_owner_create_property_then_admin_approve_and_public_get(api_client, base_url, test_data):
    create_payload = {
        "title": f"TEST Skyline Loft {test_data['run_id']}",
        "description": "A modern loft with excellent natural light, close to transit and shops.",
        "location": "Seattle",
        "price": 3200,
        "property_type": "Condo",
        "bedrooms": 2,
        "bathrooms": 2,
        "amenities": ["Parking", "Elevator"],
        "image_url": "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85",
    }

    create_response = api_client.post(
        f"{base_url}/api/properties",
        json=create_payload,
        headers=auth_headers(test_data["owner_token"]),
    )
    assert create_response.status_code == 200
    created_property = create_response.json()
    assert created_property["status"] == "pending"
    assert created_property["title"] == create_payload["title"]
    test_data["property_id"] = created_property["id"]

    pending_response = api_client.get(
        f"{base_url}/api/admin/properties/pending",
        headers=auth_headers(test_data["admin_token"]),
    )
    assert pending_response.status_code == 200
    pending_data = pending_response.json()
    assert any(item["id"] == test_data["property_id"] for item in pending_data)

    approve_response = api_client.patch(
        f"{base_url}/api/admin/properties/{test_data['property_id']}/status",
        json={"status": "approved"},
        headers=auth_headers(test_data["admin_token"]),
    )
    assert approve_response.status_code == 200
    approved_data = approve_response.json()
    assert approved_data["status"] == "approved"

    detail_response = api_client.get(f"{base_url}/api/properties/{test_data['property_id']}")
    assert detail_response.status_code == 200
    detail_data = detail_response.json()
    assert detail_data["id"] == test_data["property_id"]
    assert detail_data["status"] == "approved"


def test_public_search_filters_include_approved_property(api_client, base_url, test_data):
    response = api_client.get(
        f"{base_url}/api/properties",
        params={"location": "Seattle", "search": "Skyline", "property_type": "Condo"},
    )
    assert response.status_code == 200
    data = response.json()
    assert any(item["id"] == test_data["property_id"] for item in data)


def test_tenant_booking_owner_approval_and_tenant_status_visibility(api_client, base_url, test_data):
    booking_payload = {
        "property_id": test_data["property_id"],
        "message": "TEST I am interested and can move in next month.",
        "preferred_move_in": "2026-03-01",
    }
    create_response = api_client.post(
        f"{base_url}/api/bookings",
        json=booking_payload,
        headers=auth_headers(test_data["tenant_token"]),
    )
    assert create_response.status_code == 200
    created_booking = create_response.json()
    assert created_booking["status"] == "pending"
    assert created_booking["property_id"] == test_data["property_id"]
    test_data["booking_id"] = created_booking["id"]

    owner_bookings_response = api_client.get(
        f"{base_url}/api/bookings/owner",
        headers=auth_headers(test_data["owner_token"]),
    )
    assert owner_bookings_response.status_code == 200
    owner_bookings = owner_bookings_response.json()
    assert any(item["id"] == test_data["booking_id"] for item in owner_bookings)

    approve_booking_response = api_client.patch(
        f"{base_url}/api/bookings/{test_data['booking_id']}/status",
        json={"status": "approved"},
        headers=auth_headers(test_data["owner_token"]),
    )
    assert approve_booking_response.status_code == 200
    assert approve_booking_response.json()["status"] == "approved"

    tenant_bookings_response = api_client.get(
        f"{base_url}/api/bookings/tenant",
        headers=auth_headers(test_data["tenant_token"]),
    )
    assert tenant_bookings_response.status_code == 200
    tenant_bookings = tenant_bookings_response.json()
    updated_booking = next((b for b in tenant_bookings if b["id"] == test_data["booking_id"]), None)
    assert updated_booking is not None
    assert updated_booking["status"] == "approved"


def test_dashboard_metrics_for_owner_tenant_admin(api_client, base_url, test_data):
    tenant_metrics = api_client.get(
        f"{base_url}/api/dashboard/tenant",
        headers=auth_headers(test_data["tenant_token"]),
    )
    assert tenant_metrics.status_code == 200
    tenant_data = tenant_metrics.json()
    assert tenant_data["primary_count"] >= 1
    assert tenant_data["tertiary_count"] >= 1

    owner_metrics = api_client.get(
        f"{base_url}/api/dashboard/owner",
        headers=auth_headers(test_data["owner_token"]),
    )
    assert owner_metrics.status_code == 200
    owner_data = owner_metrics.json()
    assert owner_data["primary_count"] >= 1
    assert owner_data["tertiary_count"] >= 1

    admin_metrics = api_client.get(
        f"{base_url}/api/dashboard/admin",
        headers=auth_headers(test_data["admin_token"]),
    )
    assert admin_metrics.status_code == 200
    admin_data = admin_metrics.json()
    assert all(k in admin_data for k in ["primary_count", "secondary_count", "tertiary_count"])


def test_cleanup_delete_property_as_admin(api_client, base_url, test_data):
    response = api_client.delete(
        f"{base_url}/api/properties/{test_data['property_id']}",
        headers=auth_headers(test_data["admin_token"]),
    )
    assert response.status_code == 200
    assert response.json()["message"] == "Property deleted"

    get_after_delete = api_client.get(f"{base_url}/api/properties/{test_data['property_id']}")
    assert get_after_delete.status_code == 404
