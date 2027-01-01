import os

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["JWT_SECRET"] = "isolated-test-secret-not-for-deployment-123456"

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.database.session import Base
from app.main import app
from app.models.entities import Claim, User

test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)


@event.listens_for(test_engine, "connect")
def _enable_foreign_keys(dbapi_connection, _connection_record):
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


TestSession = sessionmaker(bind=test_engine, autoflush=False, autocommit=False)


@pytest.fixture()
def client():
    Base.metadata.create_all(test_engine)

    def override_get_db():
        with TestSession() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(test_engine)


def create_account(client: TestClient, index: int = 1) -> dict[str, str]:
    email = f"student{index}@college.edu"
    password = f"SecureCampus!{2026 + index}"
    register = client.post(
        "/api/auth/register",
        json={"email": email, "password": password, "display_name": f"Student {index}"},
    )
    assert register.status_code == 201
    login = client.post("/api/auth/login", json={"email": email, "password": password})
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def item_payload(kind: str = "found", **overrides) -> dict:
    data = {
        "name": "Black wireless headphones",
        "category": "Electronics",
        "description": "Black headphones with a small identifying mark.",
        "location": "Central Library",
        "event_date": "2026-01-10",
        "kind": kind,
        "contact": "private@college.edu",
    }
    data.update(overrides)
    return data


def promote_admin(email: str) -> None:
    with TestSession() as session:
        user = session.scalar(select(User).where(User.email == email))
        assert user is not None
        user.role = "admin"
        session.commit()


def test_health_endpoint(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "broken-for-ci-demo"}


def test_registration_and_duplicate(client):
    create_account(client)
    duplicate = client.post(
        "/api/auth/register",
        json={
            "email": "student1@college.edu",
            "password": "AnotherPassword!2026",
            "display_name": "Again",
        },
    )
    assert duplicate.status_code == 409


def test_invalid_login_and_invalid_token(client):
    headers = create_account(client)
    assert (
        client.post(
            "/api/auth/login",
            json={"email": "student1@college.edu", "password": "wrong"},
        ).status_code
        == 401
    )
    assert client.get("/api/auth/me", headers=headers).status_code == 200
    assert (
        client.get(
            "/api/auth/me", headers={"Authorization": "Bearer invalid-token"}
        ).status_code
        == 401
    )


def test_item_creation_and_private_contact(client):
    headers = create_account(client)
    response = client.post("/api/items", json=item_payload(), headers=headers)
    assert response.status_code == 201
    assert "contact" not in response.json()
    listing = client.get("/api/items")
    assert "private@college.edu" not in listing.text
    assert len(listing.json()) == 1


def test_search_and_case_insensitive_filters(client):
    headers = create_account(client)
    client.post("/api/items", json=item_payload(), headers=headers)
    assert (
        len(
            client.get(
                "/api/items?q=headphones&category=Electronics&location=central%20library"
            ).json()
        )
        == 1
    )
    assert client.get("/api/items?q=wallet").json() == []


def test_claim_cannot_own_or_duplicate(client):
    owner = create_account(client)
    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    claim_body = {
        "item_id": item["id"],
        "identifying_details": "The left ear cushion has a distinctive blue stitch.",
    }
    assert client.post("/api/claims", json=claim_body, headers=owner).status_code == 403

    claimant = create_account(client, 2)
    assert (
        client.post("/api/claims", json=claim_body, headers=claimant).status_code == 201
    )
    assert (
        client.post("/api/claims", json=claim_body, headers=claimant).status_code == 409
    )
    assert client.get("/api/claims/my", headers=owner).json() == []


def test_cannot_change_kind_after_claim_submitted(client):
    owner = create_account(client)
    claimant = create_account(client, 2)
    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    client.post(
        "/api/claims",
        json={
            "item_id": item["id"],
            "identifying_details": "Small scratch on the charging port cover.",
        },
        headers=claimant,
    )
    response = client.put(
        f"/api/items/{item['id']}",
        json=item_payload(kind="lost"),
        headers=owner,
    )
    assert response.status_code == 409


def test_delete_item_cascades_claims(client):
    owner = create_account(client)
    claimant = create_account(client, 2)
    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    client.post(
        "/api/claims",
        json={
            "item_id": item["id"],
            "identifying_details": "Initials engraved near the inside hinge.",
        },
        headers=claimant,
    )
    assert client.delete(f"/api/items/{item['id']}", headers=owner).status_code == 204
    with TestSession() as session:
        assert session.scalars(select(Claim)).all() == []


def test_admin_access_and_endpoints(client):
    student = create_account(client, 1)
    admin = create_account(client, 2)
    promote_admin("student2@college.edu")

    assert client.get("/api/admin/dashboard").status_code == 401
    assert client.get("/api/admin/dashboard", headers=student).status_code == 403
    assert client.get("/api/admin/dashboard", headers=admin).status_code == 200
    assert len(client.get("/api/admin/users", headers=admin).json()) == 2
    assert client.get("/api/admin/items", headers=admin).status_code == 200


def test_matching_and_punctuation_handling(client):
    headers = create_account(client)
    client.post(
        "/api/items",
        json=item_payload(name="Black wireless headphones!"),
        headers=headers,
    )
    lost = client.post(
        "/api/items",
        json=item_payload(kind="lost", name="Black, wireless headphones"),
        headers=headers,
    ).json()
    matches = client.get(f"/api/items/{lost['id']}/matches").json()
    assert matches[0]["score"] == 100
    assert matches[0]["label"] == "Potential match"
    assert "Same location" in matches[0]["reasons"]


def test_other_user_cannot_edit_or_delete(client):
    owner = create_account(client)
    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    other = create_account(client, 2)
    assert (
        client.put(
            f"/api/items/{item['id']}", json=item_payload(), headers=other
        ).status_code
        == 403
    )
    assert client.delete(f"/api/items/{item['id']}", headers=other).status_code == 403


def test_review_then_return_and_invalid_transition(client):
    owner = create_account(client, 1)
    claimant = create_account(client, 2)
    administrator = create_account(client, 3)
    promote_admin("student3@college.edu")

    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    claim = client.post(
        "/api/claims",
        headers=claimant,
        json={
            "item_id": item["id"],
            "identifying_details": "Unique blue stitching on the left ear cushion.",
        },
    ).json()
    review_url = f"/api/admin/claims/{claim['id']}"
    assert (
        client.put(
            review_url, headers=administrator, json={"status": "returned"}
        ).status_code
        == 409
    )
    assert (
        client.put(
            review_url, headers=administrator, json={"status": "approved"}
        ).status_code
        == 200
    )
    assert (
        client.put(
            review_url, headers=administrator, json={"status": "returned"}
        ).status_code
        == 200
    )
    assert client.get(f"/api/items/{item['id']}").json()["status"] == "returned"


def test_competing_claim_approval_blocked(client):
    owner = create_account(client, 1)
    claimant_a = create_account(client, 2)
    claimant_b = create_account(client, 3)
    administrator = create_account(client, 4)
    promote_admin("student4@college.edu")

    item = client.post("/api/items", json=item_payload(), headers=owner).json()
    claim_a = client.post(
        "/api/claims",
        headers=claimant_a,
        json={
            "item_id": item["id"],
            "identifying_details": "First claimant describes a blue scratch on top.",
        },
    ).json()
    claim_b = client.post(
        "/api/claims",
        headers=claimant_b,
        json={
            "item_id": item["id"],
            "identifying_details": "Second claimant describes serial ending in 4921.",
        },
    ).json()

    assert (
        client.put(
            f"/api/admin/claims/{claim_a['id']}",
            headers=administrator,
            json={"status": "approved"},
        ).status_code
        == 200
    )
    assert (
        client.put(
            f"/api/admin/claims/{claim_b['id']}",
            headers=administrator,
            json={"status": "approved"},
        ).status_code
        == 409
    )


def test_future_date_and_blank_fields_rejected(client):
    headers = create_account(client)
    assert (
        client.post(
            "/api/items",
            headers=headers,
            json=item_payload(event_date="2099-01-01"),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/items",
            headers=headers,
            json=item_payload(name="   "),
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/items",
            headers=headers,
            json=item_payload(location="   "),
        ).status_code
        == 422
    )
