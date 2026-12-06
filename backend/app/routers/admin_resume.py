from fastapi import APIRouter, Depends, UploadFile, File, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import AdminUser
from app.schemas import ResumeResponse, ResumeUpdate
from app.auth import get_current_admin
from app.storage import storage_service
from app.routers.public import get_or_create_resume_config

router = APIRouter(prefix="/admin/resume", tags=["Admin Resume"])

@router.get("", response_model=ResumeResponse)
def get_admin_resume(
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin)
):
    """Get current resume configuration."""
    return get_or_create_resume_config(db)

@router.put("", response_model=ResumeResponse)
def update_resume_config(
    payload: ResumeUpdate,
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin)
):
    """Update resume PDF URL, optional preview image URL, or display filename."""
    resume = get_or_create_resume_config(db)

    if payload.resume_url is not None:
        resume.resume_url = payload.resume_url.strip()
    if payload.preview_image_url is not None:
        resume.preview_image_url = payload.preview_image_url.strip()
    if payload.file_name is not None:
        resume.file_name = payload.file_name.strip()

    db.commit()
    db.refresh(resume)
    return resume

@router.post("/upload", response_model=ResumeResponse)
async def upload_resume_pdf(
    file: UploadFile = File(...),
    keep_preview: bool = Query(False),
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin)
):
    """
    Upload a new PDF resume to persistent storage and set it as active.
    Clears stale preview_image_url unless keep_preview=true so the portfolio renders the new PDF preview.
    """
    public_url, unique_filename, _ = await storage_service.upload_pdf(file)

    resume = get_or_create_resume_config(db)
    resume.resume_url = public_url
    resume.file_name = (file.filename or unique_filename).strip()
    if not keep_preview:
        resume.preview_image_url = ""

    db.commit()
    db.refresh(resume)
    return resume

@router.post("/reset", response_model=ResumeResponse)
def reset_resume_config(
    db: Session = Depends(get_db),
    current_admin: AdminUser = Depends(get_current_admin)
):
    """Reset resume configuration back to the bundled default PDF and preview image."""
    resume = get_or_create_resume_config(db)
    resume.resume_url = "assets/Tarun_K_Resume.pdf"
    resume.preview_image_url = "assets/resume_preview.png"
    resume.file_name = "Tarun_K_Resume.pdf"

    db.commit()
    db.refresh(resume)
    return resume
