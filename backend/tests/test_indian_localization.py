import os
import uuid

import pytest
import requests

# Indian localization backend coverage: property type validation, create flow, and localized listing seed visibility
BASE_URL = os.environ.get("REACT_APP_BACKEND_URL")
INDIAN_PROPERTY_TYPES = ["Flat", "Independent House", "PG", "Villa", "Studio", "Builder Floor"]
INDIAN_CITY_HINTS = ["mumbai", "bengaluru", "bangalore", "delhi", "pune", "hyderabad", "chennai"]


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
def owner_auth(api_client, base_url):
    run_id = uuid.uuid4().hex[:8]
    owner_payload = {
        "name": f"TEST_IndianOwner_{run_id}",
        "email": f"test_indian_owner_{run_id}@example.com",
        "password": "testpass123",
        "role": "owner",
    }
    register_response = api_client.post(f"{base_url}/api/auth/register", json=owner_payload)
    assert register_response.status_code == 200

    login_response = api_client.post(
        f"{base_url}/api/auth/login",
        json={"email": owner_payload["email"], "password": owner_payload["password"]},
    )
    assert login_response.status_code == 200

    token = login_response.json()["access_token"]
    return {
        "token": token,
        "headers": {"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
        "created_property_ids": [],
        "run_id": run_id,
    }


@pytest.fixture(scope="session")
def admin_headers(api_client, base_url):
    login_response = api_client.post(
        f"{base_url}/api/auth/login",
        json={"email": "admin@househunt.com", "password": "admin123"},
    )
    assert login_response.status_code == 200
    token = login_response.json()["access_token"]
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session", autouse=True)
def cleanup_created_properties(api_client, base_url, owner_auth, admin_headers):
    yield
    for property_id in owner_auth["created_property_ids"]:
        api_client.delete(f"{base_url}/api/properties/{property_id}", headers=admin_headers)


@pytest.mark.parametrize("property_type", INDIAN_PROPERTY_TYPES)
def test_owner_can_create_property_with_indian_property_type(api_client, base_url, owner_auth, property_type):
    payload = {
        "title": f"TEST_{property_type}_{owner_auth['run_id']}",
        "description": "Spacious rental home in an Indian city with transit access and daily conveniences.",
        "location": "Bengaluru",
        "price": 45000,
        "property_type": property_type,
        "bedrooms": 2,
        "bathrooms": 2,
        "amenities": ["Lift", "Security"],
        "image_url": "https://images.unsplash.com/photo-1560185007-c5ca9d2c014d",
    }
    response = api_client.post(f"{base_url}/api/properties", json=payload, headers=owner_auth["headers"])

    assert response.status_code == 200
    data = response.json()
    assert data["property_type"] == property_type
    assert data["location"] == "Bengaluru"
    assert data["status"] == "pending"
    owner_auth["created_property_ids"].append(data["id"])


def test_public_approved_listings_show_indian_seed_context(api_client, base_url):
    response = api_client.get(f"{base_url}/api/properties")
    assert response.status_code == 200

    listings = response.json()
    assert isinstance(listings, list)
    assert len(listings) > 0

    has_indian_city = any(any(city in (item.get("location") or "").lower() for city in INDIAN_CITY_HINTS) for item in listings)
    assert has_indian_city

    has_indian_property_type = any((item.get("property_type") in INDIAN_PROPERTY_TYPES) for item in listings)
    assert has_indian_property_type
