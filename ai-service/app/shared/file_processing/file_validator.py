from fastapi import UploadFile


MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB

ALLOWED_EXTENSIONS = {".pdf", ".docx"}

ALLOWED_CONTENT_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


async def validate_resume_file(file: UploadFile) -> None:
    """
    Validate an uploaded resume file.

    Checks:
    - Filename exists.
    - File extension is supported.
    - File content type is supported.
    - File is not empty.
    - File does not exceed the maximum size.
    """

    if not file or not file.filename:
        raise ValueError("No file was provided.")

    filename = file.filename.lower()

    extension = "." + filename.rsplit(".", 1)[-1] if "." in filename else ""

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError("Only PDF and DOCX files are supported.")

    if file.content_type != ALLOWED_CONTENT_TYPES[extension]:
        raise ValueError("Invalid content type for the uploaded file.")

    content = await file.read()

    if not content:
        raise ValueError("The uploaded file is empty.")

    if len(content) > MAX_FILE_SIZE:
        raise ValueError("File size exceeds the 10 MB limit.")

    await file.seek(0)