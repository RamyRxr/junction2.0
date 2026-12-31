import pytest

API = "/api/v1"


@pytest.fixture
def admin(sign_in):
    return sign_in("admin")


@pytest.fixture
def pond(client, admin):
    return client.get(f"{API}/ponds", headers=admin).json()[0]


@pytest.fixture
def private_pond(client, admin):
    """A pond on a farm only administrators can see."""
    farm = client.post(f"{API}/farms", json={"name": "Arzew"}, headers=admin).json()
    body = {"farm_id": farm["id"], "name": "Bassin A1"}
    return client.post(f"{API}/ponds", json=body, headers=admin).json()


def alert_for(pond, **values):
    return {
        "pond_id": pond["id"], "type": "OXYGEN_LOW", "severity": "CRITICAL",
        "title": "Oxygène bas", "message": "Augmentez l'aération.", **values,
    }


def test_health(client):
    assert client.get("/health").json() == {"status": "healthy"}


def test_members_only_see_their_farms(client, sign_in, admin, private_pond):
    assert len(client.get(f"{API}/farms", headers=admin).json()) == 2
    farmer = sign_in("farmer")
    assert [f["name"] for f in client.get(f"{API}/farms", headers=farmer).json()] == ["Guemar"]
    assert client.get(f"{API}/farms/{private_pond['farm_id']}", headers=farmer).status_code == 404
    assert client.get(f"{API}/ponds/{private_pond['id']}", headers=farmer).status_code == 404


def test_members_cannot_write_to_other_farms(client, sign_in, private_pond):
    farmer = sign_in("farmer")
    reading = {"pond_id": private_pond["id"], "temperature": 24}
    new_pond = {"farm_id": private_pond["farm_id"], "name": "Intrus"}
    assert client.post(f"{API}/sensor-data", json=reading, headers=farmer).status_code == 404
    assert client.post(f"{API}/alerts", json=alert_for(private_pond), headers=farmer).status_code == 404
    assert client.post(f"{API}/ponds", json=new_pond, headers=farmer).status_code == 404
    assert client.delete(f"{API}/ponds/{private_pond['id']}", headers=farmer).status_code == 404


def test_readings_and_alerts_of_other_farms_are_hidden(client, sign_in, admin, private_pond):
    reading = client.post(
        f"{API}/sensor-data", json={"pond_id": private_pond["id"], "temperature": 24}, headers=admin
    ).json()
    alert = client.post(f"{API}/alerts", json=alert_for(private_pond), headers=admin).json()
    viewer = sign_in("viewer")
    assert client.get(f"{API}/sensor-data/{reading['id']}", headers=viewer).status_code == 404
    assert client.get(f"{API}/alerts/{alert['id']}", headers=viewer).status_code == 404
    assert client.get(f"{API}/alerts", headers=viewer).json() == []
    latest = f"{API}/sensor-data/pond/{private_pond['id']}/latest"
    assert client.get(latest, headers=viewer).status_code == 404


@pytest.mark.parametrize(
    ("role", "farm", "pond_status", "reading"),
    [("admin", 201, 201, 201), ("farmer", 403, 201, 201), ("tech", 403, 403, 201), ("viewer", 403, 403, 403)],
)
def test_what_each_role_can_create(client, sign_in, pond, role, farm, pond_status, reading):
    headers = sign_in(role)

    def create(path, body):
        return client.post(f"{API}/{path}", json=body, headers=headers).status_code

    assert create("farms", {"name": "Nouvelle"}) == farm
    assert create("ponds", {"farm_id": pond["farm_id"], "name": "G9"}) == pond_status
    assert create("sensor-data", {"pond_id": pond["id"], "ph_level": 7.2}) == reading


def test_latest_reading(client, sign_in, pond):
    headers = sign_in("tech")
    client.post(f"{API}/sensor-data", json={"pond_id": pond["id"], "temperature": 26}, headers=headers)
    latest = client.get(f"{API}/sensor-data/pond/{pond['id']}/latest", headers=headers).json()
    assert latest["temperature"] == 26


@pytest.mark.parametrize("values", [{}, {"ph_level": 15}, {"temperature": -3}, {"temperature": "NaN"}])
def test_impossible_readings_are_refused(client, admin, pond, values):
    body = {"pond_id": pond["id"], **values}
    assert client.post(f"{API}/sensor-data", json=body, headers=admin).status_code == 422


def test_update_changes_only_what_is_sent(client, admin, pond):
    url = f"{API}/ponds/{pond['id']}"
    updated = client.put(url, json={"fish_count": 3900}, headers=admin).json()
    assert (updated["fish_count"], updated["name"]) == (3900, pond["name"])
    assert client.put(url, json={"name": None}, headers=admin).status_code == 422


def test_deleting_a_farm_deletes_everything_on_it(client, admin, pond):
    client.post(f"{API}/alerts", json=alert_for(pond), headers=admin)
    assert client.delete(f"{API}/farms/{pond['farm_id']}", headers=admin).status_code == 204
    for path in ("farms", "ponds", "sensor-data", "alerts"):
        assert client.get(f"{API}/{path}", headers=admin).json() == []


def test_resolving_an_alert_records_who_and_when(client, sign_in, pond):
    tech = sign_in("tech")
    me = client.get(f"{API}/auth/me", headers=tech).json()
    alert = client.post(f"{API}/alerts", json=alert_for(pond), headers=tech).json()
    url = f"{API}/alerts/{alert['id']}"

    resolved = client.put(url, json={"is_resolved": True}, headers=tech).json()
    assert resolved["resolved_by"] == me["id"]
    assert resolved["resolved_at"] is not None

    # Reading it later must not change who resolved it.
    read = client.put(url, json={"is_read": True}, headers=sign_in("farmer")).json()
    assert read["resolved_by"] == me["id"]

    reopened = client.put(url, json={"is_resolved": False}, headers=tech).json()
    assert (reopened["resolved_by"], reopened["resolved_at"]) == (None, None)


def test_page_size_is_limited(client, admin):
    assert client.get(f"{API}/farms?limit=100000", headers=admin).status_code == 422
    assert client.get(f"{API}/farms?skip={10**30}", headers=admin).status_code == 422


@pytest.mark.parametrize("name", ["a\\u0000b", "\\ud800", " "])
def test_unstorable_names_are_refused(client, admin, name):
    headers = {**admin, "Content-Type": "application/json"}
    response = client.post(f"{API}/farms", content=f'{{"name": "{name}"}}', headers=headers)
    assert response.status_code == 422
