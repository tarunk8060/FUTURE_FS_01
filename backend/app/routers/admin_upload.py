from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from app.models import AdminUser
from app.schemas import UploadResponse
from app.auth import get_current_admin
from app.storage import storage_service

router = APIRouter(prefix="/admin/upload", tags=["Admin Media Storage"])

@router.post("", response_model=UploadResponse, status_code=status.HTTP_201_CREATED)
async def upload_media_image(
    file: UploadFile = File(...),
    current_admin: AdminUser = Depends(get_current_admin)
):
    """
    Upload an image thumbnail or screenshot to persistent object storage.
    Validates file format (PNG, JPEG, WebP, SVG, GIF) and max size (5MB).
    Protected: Requires valid admin JWT.
    """
    public_url, filename, size_bytes = await storage_service.upload_image(file)

    return UploadResponse(
        url=public_url,
        filename=filename,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=size_bytes
    )

@router.delete("/{filename}", status_code=status.HTTP_200_OK)
async def delete_media_file(
    filename: str,
    current_admin: AdminUser = Depends(get_current_admin)
):
    """
    Delete a previously uploaded media file from persistent object storage.
    Protected: Requires valid admin JWT.
    """
    deleted = await storage_service.delete_file(filename)
    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Media file '{filename}' was not found."
        )
    return {"deleted": True, "filename": filename}
