# Aqua Farm API

FastAPI service for accounts, farms, ponds, sensor readings and alerts. The web app does not use it yet; see the [main README](../README.md).

## Setup

Needs Python 3.12 or newer.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements-dev.txt
```

Create a file named `.env` in this folder:

```ini
DATABASE_URL=sqlite:///./aquafarm.db
SECRET_KEY=
SEED_PASSWORD=
```

Fill in both empty values. `openssl rand -hex 32` prints a good `SECRET_KEY`, and `SEED_PASSWORD` is any password of 8 characters or more. The API refuses to start without a key.

Create the tables and demo data, then start the server:

```bash
python -m app.seed
uvicorn app.main:app --reload
```

Interactive documentation: http://localhost:8000/docs

The seed creates `admin@example.com`, `tech@example.com`, `farmer@example.com` and `viewer@example.com`, all with the password you put in `SEED_PASSWORD`. Do not run it against a public database.

## Settings

| Variable | Required | Meaning |
| --- | --- | --- |
| `DATABASE_URL` | yes | SQLite as above, or `postgresql+psycopg://user:password@host:5432/name` |
| `SECRET_KEY` | yes | Signs access tokens, at least 32 characters |
| `SEED_PASSWORD` | for the seed | Password of the demo accounts, at least 8 characters |
| `ACCESS_TOKEN_MINUTES` | no | Token lifetime, 60 by default |
| `FRONTEND_URL` | no | Web app address, `http://localhost:3000` by default |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` | no | Alert emails |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` | no | Alert SMS |

## Endpoints

All paths start with `/api/v1`. Send `POST /auth/login` an email and password, then put the token in the `Authorization: Bearer <token>` header.

| Path | Methods | Who can write |
| --- | --- | --- |
| `/auth/login`, `/auth/me`, `/auth/me/preferences` | POST, GET, GET and PUT | The user themself |
| `/farms`, `/farms/{id}` | GET, POST, PUT, DELETE | Administrator |
| `/ponds`, `/ponds/{id}` | GET, POST, PUT, DELETE | Administrator, farmer |
| `/sensor-data`, `/sensor-data/{id}`, `/sensor-data/pond/{id}/latest` | GET, POST | Everyone except viewers |
| `/alerts`, `/alerts/{id}` | GET, POST, PUT, DELETE | Everyone except viewers |

Administrators see every farm. Other users only see farms they are members of, and get a 404 for anything else.

## Tests

```bash
pytest
```

They use an in-memory SQLite database and never read or touch a real one.

## Known limits

- Users and farm members can only be added through the database or the seed.
- Login attempts are not rate-limited, so add a limit at the proxy before exposing the API.
- Tables are created by the seed. There are no migrations yet.
- The code targets PostgreSQL too, but the tests only run on SQLite.
