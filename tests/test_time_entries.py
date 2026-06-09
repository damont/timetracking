from tests.conftest import make_second_user_client

VALID = {"date": "2026-06-08", "start_minutes": 540, "duration_minutes": 60, "title": "Deep work", "description": "Auth module"}


async def test_create_time_entry(authenticated_client):
    res = await authenticated_client.post("/api/time-entries/", json=VALID)
    assert res.status_code == 201
    data = res.json()
    assert data["title"] == "Deep work"
    assert data["start_minutes"] == 540
    assert data["duration_minutes"] == 60
    assert "id" in data


async def test_create_defaults_to_30_min(authenticated_client):
    res = await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 600, "title": "Quick task",
    })
    assert res.status_code == 201
    assert res.json()["duration_minutes"] == 30


async def test_list_time_entries(authenticated_client):
    await authenticated_client.post("/api/time-entries/", json=VALID)
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-10", "start_minutes": 870, "title": "Standup",
    })
    res = await authenticated_client.get("/api/time-entries/")
    assert res.status_code == 200
    assert len(res.json()) == 2


async def test_list_filters_by_date_range(authenticated_client):
    # Inside the week
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 540, "title": "In range",
    })
    # Outside the week
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-20", "start_minutes": 540, "title": "Out of range",
    })
    res = await authenticated_client.get("/api/time-entries/?start=2026-06-07&end=2026-06-13")
    assert res.status_code == 200
    data = res.json()
    assert len(data) == 1
    assert data[0]["title"] == "In range"


async def test_list_sorted_by_date_then_start(authenticated_client):
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-10", "start_minutes": 600, "title": "B",
    })
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 540, "title": "A",
    })
    await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 480, "title": "Earlier",
    })
    res = await authenticated_client.get("/api/time-entries/")
    titles = [e["title"] for e in res.json()]
    assert titles == ["Earlier", "A", "B"]


async def test_get_time_entry(authenticated_client):
    created = (await authenticated_client.post("/api/time-entries/", json=VALID)).json()
    res = await authenticated_client.get(f"/api/time-entries/{created['id']}")
    assert res.status_code == 200
    assert res.json()["id"] == created["id"]


async def test_update_time_entry(authenticated_client):
    created = (await authenticated_client.post("/api/time-entries/", json=VALID)).json()
    res = await authenticated_client.put(f"/api/time-entries/{created['id']}", json={"duration_minutes": 90, "title": "Updated"})
    assert res.status_code == 200
    data = res.json()
    assert data["duration_minutes"] == 90
    assert data["title"] == "Updated"


async def test_delete_time_entry(authenticated_client):
    created = (await authenticated_client.post("/api/time-entries/", json=VALID)).json()
    res = await authenticated_client.delete(f"/api/time-entries/{created['id']}")
    assert res.status_code == 204
    res2 = await authenticated_client.get(f"/api/time-entries/{created['id']}")
    assert res2.status_code == 404


async def test_list_requires_auth(client):
    res = await client.get("/api/time-entries/")
    assert res.status_code in (401, 403)


async def test_users_only_see_own_entries(authenticated_client, client):
    await authenticated_client.post("/api/time-entries/", json=VALID)
    # Switch to a second user
    await make_second_user_client(client)
    res = await client.get("/api/time-entries/")
    assert res.status_code == 200
    assert len(res.json()) == 0


async def test_cannot_access_others_entry(authenticated_client, client):
    created = (await authenticated_client.post("/api/time-entries/", json=VALID)).json()
    await make_second_user_client(client)
    assert (await client.get(f"/api/time-entries/{created['id']}")).status_code == 404
    assert (await client.put(f"/api/time-entries/{created['id']}", json={"title": "hax"})).status_code == 404
    assert (await client.delete(f"/api/time-entries/{created['id']}")).status_code == 404


async def test_rejects_non_multiple_of_30(authenticated_client):
    res = await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 545, "title": "bad",
    })
    assert res.status_code == 422


async def test_rejects_past_midnight(authenticated_client):
    res = await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 1410, "duration_minutes": 60, "title": "overflow",
    })
    assert res.status_code == 422


async def test_rejects_empty_title(authenticated_client):
    res = await authenticated_client.post("/api/time-entries/", json={
        "date": "2026-06-08", "start_minutes": 540, "title": "",
    })
    assert res.status_code == 422
