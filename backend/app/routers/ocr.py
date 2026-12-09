import os
import shutil
import uuid
from typing import Optional
from fastapi import APIRouter, File, UploadFile, Form
from app.services.ml_models import MedicineScanner
from app.utils.response import success_response, error_response

router = APIRouter(prefix="/ocr", tags=["ocr"])

# Temporary folder for OCR scans
TEMP_OCR_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data", "temp_ocr")
os.makedirs(TEMP_OCR_DIR, exist_ok=True)

@router.post("/medicine")
async def scan_medicine_label(
    description: Optional[str] = Form(""),
    file: Optional[UploadFile] = File(None)
):
    clean_description = (description or "").strip()
    has_file = file is not None and bool(file.filename)

    if not has_file and not clean_description:
        return error_response(
            "MISSING_INPUT",
            "Please upload a medicine label image, enter a medicine name/description, or both.",
            400
        )

    temp_path: Optional[str] = None
    original_filename = ""
    if has_file and file is not None:
        temp_id = str(uuid.uuid4())[:8]
        original_filename = file.filename or "file"
        file_ext = os.path.splitext(original_filename)[1]
        temp_filename = f"{temp_id}{file_ext}"
        temp_path = os.path.join(TEMP_OCR_DIR, temp_filename)

    try:
        if temp_path and file is not None:
            with open(temp_path, "wb") as buffer:
                shutil.copyfileobj(file.file, buffer)

        # Primary: Gemini 2.5 Flash vision + text lookup; Fallback: local OCR / dictionary
        result = await MedicineScanner.scan_with_gemini(temp_path, clean_description)
        if not result:
            result = MedicineScanner.scan_image(
                temp_path,
                description=clean_description,
                original_filename=original_filename
            )

        # Clean up temp file
        if temp_path:
            try:
                os.remove(temp_path)
            except Exception:
                pass

        if result.get("success"):
            return success_response(dict(result), "Medicine scanned successfully")

        return error_response(
            "OCR_SCAN_UNRELIABLE",
            result.get("message", "We couldn't reliably read the label."),
            400
        )

    except Exception as e:
        if temp_path and os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass
        return error_response("OCR_FAILED", f"OCR Scanning failed: {str(e)}", 500)
