from fastapi import APIRouter, File, HTTPException, UploadFile

from app.modules.resume_parser.schemas import ResumeParseResponse
from app.modules.resume_parser.service import process_resume_text
from app.shared.file_processing.file_validator import validate_resume_file
from app.shared.file_processing.pdf_extractor import ( extract_text_from_pdf, extract_links_from_pdf)
from app.shared.file_processing.docx_extractor import extract_text_from_docx


router = APIRouter()


@router.post("/parse", response_model=ResumeParseResponse)
async def run_resume_parser(file: UploadFile = File(...)):
    """
    Upload a PDF or DOCX resume and extract candidate information.
    """

    try:
        # Step 1: Validate uploaded file
        await validate_resume_file(file)

        # Step 2: Read file content
        file_content = await file.read()

        # Step 3: Extract text according to file type
        filename = file.filename.lower()

        embedded_links = []

        if filename.endswith(".pdf"):
            extracted_text = extract_text_from_pdf(file_content)
            embedded_links = extract_links_from_pdf(file_content)

        elif filename.endswith(".docx"):
            extracted_text = extract_text_from_docx(file_content)

        else:
            raise ValueError("Unsupported file format.")

        # Step 4: Process extracted text using Gemini
        result = await process_resume_text(
            extracted_text=extracted_text,
            filename=file.filename,
            embedded_links=embedded_links,
        )

        return result

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except RuntimeError as exc:
        raise HTTPException(
            status_code=502,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="An unexpected error occurred while processing the resume.",
        ) from exc

    finally:
        await file.close()