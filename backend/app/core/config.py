from pydantic_settings import BaseSettings
import secrets


class Settings(BaseSettings):
    APP_NAME: str = "PlacementIQ AI FastAPI Backend"
    DATABASE_URL: str = "postgresql+psycopg2://postgres:postgres@localhost:5432/placementiq"
    GEMINI_API_KEY: str = ""
    JWT_SECRET: str = secrets.token_hex(32)
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    FAISS_INDEX_DIR: str = "./faiss_store"
    MAX_UPLOAD_MB: int = 10

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
