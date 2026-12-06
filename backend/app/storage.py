import os
import uuid
from pathlib import Path
from typing import Dict, List, Tuple
import httpx
from fastapi import UploadFile, HTTPException, status
from app.config import settings

class StorageService:
    def __init__(self):
        self.upload_dir = settings.UPLOAD_DIR
        self.upload_dir.mkdir(parents=True, exist_ok=True)

    def _validate_size(self, content: bytes, max_bytes: int) -> None:
        if len(content) > max_bytes:
            max_mb = max_bytes / (1024 * 1024)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"File exceeds maximum allowed size of {max_mb:.1f} MB."
            )

    def validate_file(self, file: UploadFile, content: bytes) -> None:
        """Validate image content type and file size."""
        if file.content_type not in settings.ALLOWED_IMAGE_TYPES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Invalid file type '{file.content_type}'. Allowed types: {', '.join(settings.ALLOWED_IMAGE_TYPES)}"
            )
        self._validate_size(content, settings.MAX_UPLOAD_SIZE_BYTES)

    def validate_pdf(self, file: UploadFile, content: bytes) -> None:
        """Validate PDF content type/signature and file size."""
        is_pdf_mime = file.content_type in settings.ALLOWED_RESUME_TYPES
        is_pdf_magic = Path(file.filename or "").suffix.lower() == ".pdf" and content[:5] == b"%PDF-"
        if not (is_pdf_mime or is_pdf_magic):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid file type. Please upload a valid PDF document (.pdf)."
            )
        self._validate_size(content, settings.MAX_RESUME_SIZE_BYTES)

    async def _persist_bytes(
        self,
        content: bytes,
        content_type: str,
        original_name: str,
        default_ext: str,
        ext_map: Dict[str, str],
    ) -> Tuple[str, str, int]:
        """Persist validated file bytes to Supabase Storage or local uploads directory."""
        original_ext = Path(original_name or f"upload{default_ext}").suffix.lower() or ext_map.get(content_type, default_ext)
        unique_filename = f"{uuid.uuid4().hex}{original_ext}"
        size_bytes = len(content)

        if settings.SUPABASE_URL and settings.SUPABASE_KEY and settings.SUPABASE_BUCKET:
            try:
                upload_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{settings.SUPABASE_BUCKET}/{unique_filename}"
                headers = {
                    "Authorization": f"Bearer {settings.SUPABASE_KEY}",
                    "apikey": settings.SUPABASE_KEY,
                    "Content-Type": content_type or "application/octet-stream",
                    "x-upsert": "true"
                }

                async with httpx.AsyncClient(timeout=30.0) as client:
                    resp = await client.post(upload_url, content=content, headers=headers)
                    if resp.status_code in [200, 201]:
                        public_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/public/{settings.SUPABASE_BUCKET}/{unique_filename}"
                        return public_url, unique_filename, size_bytes
                    print(f"[Supabase Storage Error] Status {resp.status_code}: {resp.text}")
            except Exception as e:
                print(f"[Supabase Storage Exception]: {e}")

        dest_path = self.upload_dir / unique_filename
        with open(dest_path, "wb") as f:
            f.write(content)

        return f"/uploads/{unique_filename}", unique_filename, size_bytes

    async def upload_image(self, file: UploadFile) -> Tuple[str, str, int]:
        """Upload an image file to persistent storage. Returns: (public_url, filename, size_bytes)."""
        content = await file.read()
        self.validate_file(file, content)
        ext_map = {
            "image/jpeg": ".jpg",
            "image/png": ".png",
            "image/webp": ".webp",
            "image/svg+xml": ".svg",
            "image/gif": ".gif"
        }
        return await self._persist_bytes(content, file.content_type or "image/png", file.filename or "upload.png", ".png", ext_map)

    async def upload_pdf(self, file: UploadFile) -> Tuple[str, str, int]:
        """Upload a resume PDF file to persistent storage. Returns: (public_url, filename, size_bytes)."""
        content = await file.read()
        self.validate_pdf(file, content)
        return await self._persist_bytes(content, "application/pdf", file.filename or "resume.pdf", ".pdf", {"application/pdf": ".pdf"})

    async def delete_file(self, filename: str) -> bool:
        """Delete an uploaded file from Supabase Storage and/or local uploads directory."""
        safe_name = Path(filename).name
        if not safe_name or safe_name != filename or safe_name.startswith("."):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid filename."
            )

        deleted = False

        if settings.SUPABASE_URL and settings.SUPABASE_KEY and settings.SUPABASE_BUCKET:
            try:
                delete_url = f"{settings.SUPABASE_URL.rstrip('/')}/storage/v1/object/{settings.SUPABASE_BUCKET}/{safe_name}"
                headers = {
                    "Authorization": f"Bearer {settings.SUPABASE_KEY}",
                    "apikey": settings.SUPABASE_KEY,
                }
                async with httpx.AsyncClient(timeout=15.0) as client:
                    resp = await client.delete(delete_url, headers=headers)
                    if resp.status_code in (200, 204):
                        deleted = True
            except Exception as e:
                print(f"[Supabase Storage Delete Exception]: {e}")

        local_path = self.upload_dir / safe_name
        if local_path.is_file():
            local_path.unlink()
            deleted = True

        return deleted

storage_service = StorageService()
