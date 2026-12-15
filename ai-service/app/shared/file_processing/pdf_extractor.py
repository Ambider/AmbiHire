import fitz


def extract_text_from_pdf(file_content: bytes) -> str:
    """
    Extract text from a PDF document.

    Args:
        file_content: PDF document content in bytes.

    Returns:
        Extracted text as a string.

    Raises:
        ValueError: If the PDF is invalid or contains no extractable text.
    """

    try:
        with fitz.open(stream=file_content, filetype="pdf") as document:

            if document.is_encrypted:
                raise ValueError("Password-protected PDFs are not supported.")

            extracted_pages = []

            for page in document:
                page_text = page.get_text("text")

                if page_text.strip():
                    extracted_pages.append(page_text)

            extracted_text = "\n".join(extracted_pages).strip()

            if not extracted_text:
                raise ValueError(
                    "No extractable text found. The PDF may be scanned or image-based."
                )

            return extracted_text

    except fitz.FileDataError as exc:
        raise ValueError("The uploaded PDF is invalid or corrupted.") from exc
    
def extract_links_from_pdf(file_content: bytes) -> list[str]:
    links = []

    with fitz.open(stream=file_content, filetype="pdf") as document:
        for page in document:
            for link in page.get_links():
                uri = link.get("uri")

                if uri:
                    links.append(uri)

    return links