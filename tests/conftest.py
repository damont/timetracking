import os
import pytest
from httpx import AsyncClient, ASGITransport
from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie

from api.main import app
from api.schemas.orm.user import User
from api.schemas.orm.password_reset import PasswordResetToken
from api.schemas.orm.email_verification import EmailVerificationToken
from api.schemas.orm.time_entry import TimeEntry
from api.utils.auth import hash_password, create_access_token

# Test database name — always suffixed with _test to avoid touching real data.
TEST_DB_NAME = "timetracking_test"
MONGODB_URL = os.environ.get("MONGODB_URL", "mongodb://localhost:27017")


@pytest.fixture(scope="session")
def anyio_backend():
    return "asyncio"


@pytest.fixture(autouse=True)
async def setup_test_db():
    """Initialize Beanie with a test database before each test, drop it after."""
    client = AsyncIOMotorClient(MONGODB_URL, tz_aware=True)
    await init_beanie(
        database=client[TEST_DB_NAME],
        document_models=[User, PasswordResetToken, EmailVerificationToken, TimeEntry],
    )
    yield
    await client.drop_database(TEST_DB_NAME)
    client.close()


@pytest.fixture
async def client():
    """Async HTTP client pointed at the FastAPI app (no auth)."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as c:
        yield c


@pytest.fixture
async def authenticated_client(client: AsyncClient):
    """Client with a valid auth token for a test user."""
    user = User(
        email="test@example.com",
        display_name="Test User",
        hashed_password=hash_password("testpass123"),
    )
    await user.insert()
    token = create_access_token(str(user.id))
    client.headers["Authorization"] = f"Bearer {token}"
    yield client


async def make_second_user_client(client: AsyncClient) -> AsyncClient:
    """Helper: swap the client's auth to a freshly-created second user."""
    user2 = User(
        email="other@example.com",
        display_name="Other User",
        hashed_password=hash_password("otherpass123"),
    )
    await user2.insert()
    token2 = create_access_token(str(user2.id))
    client.headers["Authorization"] = f"Bearer {token2}"
    return client
