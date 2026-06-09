from api.schemas.orm.email_verification import EmailVerificationToken


async def _register(client, name="New User", email="new@example.com", password="password123"):
    return await client.post("/api/auth/register", json={"name": name, "email": email, "password": password})


async def _verify_token_for(email: str) -> str:
    """Pull the latest verification token for a user straight from the DB (dev/test only)."""
    from api.schemas.orm.user import User
    user = await User.find_one(User.email == email)
    vt = await EmailVerificationToken.find_one(EmailVerificationToken.user_id == str(user.id))
    return vt.token


async def test_health_check(client):
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


async def test_register_returns_pending_verification(client):
    res = await _register(client)
    assert res.status_code == 201
    data = res.json()
    assert data["email"] == "new@example.com"
    assert "message" in data
    # No token is issued at registration — the user must verify first.
    assert "access_token" not in data


async def test_register_duplicate_email(client):
    await _register(client, email="dup@example.com")
    res = await _register(client, email="dup@example.com")
    assert res.status_code == 409


async def test_login_unverified_rejected(client):
    await _register(client, email="unverified@example.com")
    res = await client.post("/api/auth/login", json={
        "email": "unverified@example.com", "password": "password123",
    })
    assert res.status_code == 403
    assert res.json()["detail"] == "email_not_verified"


async def test_verify_email_then_login(client):
    await _register(client, email="verify@example.com")
    token = await _verify_token_for("verify@example.com")

    # verify-email returns a usable access token
    res = await client.post("/api/auth/verify-email", json={"token": token})
    assert res.status_code == 200
    assert "access_token" in res.json()

    # now login works
    res2 = await client.post("/api/auth/login", json={
        "email": "verify@example.com", "password": "password123",
    })
    assert res2.status_code == 200
    assert "access_token" in res2.json()


async def test_verify_email_invalid_token(client):
    res = await client.post("/api/auth/verify-email", json={"token": "not-a-real-token"})
    assert res.status_code == 400


async def test_verify_email_token_single_use(client):
    await _register(client, email="single@example.com")
    token = await _verify_token_for("single@example.com")
    assert (await client.post("/api/auth/verify-email", json={"token": token})).status_code == 200
    # second use is rejected
    assert (await client.post("/api/auth/verify-email", json={"token": token})).status_code == 400


async def test_resend_verification_always_generic(client):
    # Unknown email — still the generic message (no enumeration)
    res = await client.post("/api/auth/resend-verification", json={"email": "nobody@example.com"})
    assert res.status_code == 200
    assert "message" in res.json()


async def test_login_bad_password(client):
    await _register(client, email="badpw@example.com")
    res = await client.post("/api/auth/login", json={
        "email": "badpw@example.com", "password": "wrongpassword",
    })
    assert res.status_code == 401


async def test_google_login_not_configured(client):
    # No google_client_id in the test settings → 500 "not configured"
    res = await client.post("/api/auth/google", json={"id_token": "anything"})
    assert res.status_code == 500


async def test_me(authenticated_client):
    res = await authenticated_client.get("/api/auth/me")
    assert res.status_code == 200
    assert res.json()["email"] == "test@example.com"


async def test_me_requires_auth(client):
    res = await client.get("/api/auth/me")
    assert res.status_code in (401, 403)


# --- Phase 10: agent tokens & OpenAPI discovery ---

async def test_agent_token_mint_and_use(authenticated_client):
    res = await authenticated_client.post("/api/auth/agent-token", json={"expires_in_days": 365})
    assert res.status_code == 200
    data = res.json()
    assert data["expires_in_days"] == 365
    assert "access_token" in data

    # The minted token authenticates the same API as a session token.
    token = data["access_token"]
    me = await authenticated_client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200


async def test_agent_token_requires_auth(client):
    res = await client.post("/api/auth/agent-token", json={"expires_in_days": 30})
    assert res.status_code in (401, 403)


async def test_agent_token_range_validated(authenticated_client):
    assert (await authenticated_client.post("/api/auth/agent-token", json={"expires_in_days": 0})).status_code == 422
    assert (await authenticated_client.post("/api/auth/agent-token", json={"expires_in_days": 366})).status_code == 422


async def test_openapi_schema_exposed(client):
    assert (await client.get("/api/openapi.json")).status_code == 200
    schema = (await client.get("/api/schema")).json()
    assert schema["openapi"].startswith("3.")
    assert "/api/auth/agent-token" in schema["paths"]
