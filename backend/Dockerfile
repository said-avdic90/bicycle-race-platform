FROM python:3.13.18-slim AS base
RUN pip install --no-cache-dir uv==0.8.18
WORKDIR /app
ENV PATH="/app/.venv/bin:$PATH"
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev --no-cache
COPY alembic.ini ./
COPY migrations ./migrations
COPY app ./app

FROM base AS test
RUN uv sync --locked --no-cache
COPY tests ./tests
CMD ["sh", "-c", "ruff check . && ruff format --check . && pytest"]

FROM base AS api
RUN useradd --system app
USER app
# Only the web container can reach the API, so its forwarded headers can be trusted.
CMD ["sh", "-c", "alembic upgrade head && python -m app.seed && exec uvicorn app.main:create_app_from_environment --factory --host 0.0.0.0 --port 8000 --forwarded-allow-ips '*'"]
