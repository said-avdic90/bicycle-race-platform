FROM python:3.13.18-slim
RUN pip install --no-cache-dir uv==0.8.18
WORKDIR /app
COPY pyproject.toml uv.lock .python-version ./
RUN uv sync --locked --no-dev --no-cache
COPY app ./app
RUN useradd --system app
USER app
CMD [".venv/bin/uvicorn", "app.main:create_app_from_environment", "--factory", "--host", "0.0.0.0", "--port", "8000"]
