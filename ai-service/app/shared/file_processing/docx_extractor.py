from io import BytesIO

from docx import Document
from docx.opc.exceptions import PackageNotFoundError


def extract_text_from_docx(file_content: bytes) -> str:
    """
    Extract text from a DOCX document.

    Args:
        file_content: DOCX document content in bytes.

    Returns:
        Extracted text as a string.

    Raises:
        ValueError: If the DOCX is invalid or contains no extractable text.
    """

    try:
        document = Document(BytesIO(file_content))

        extracted_content = []

        # Extract text from paragraphs
        for paragraph in document.paragraphs:
            text = paragraph.text.strip()

            if text:
                extracted_content.append(text)

        # Extract text from tables
        for table in document.tables:
            for row in table.rows:
                row_content = []

                for cell in row.cells:
                    cell_text = cell.text.strip()

                    if cell_text:
                        row_content.append(cell_text)

                if row_content:
                    extracted_content.append(" | ".join(row_content))

        extracted_text = "\n".join(extracted_content).strip()

        if not extracted_text:
            raise ValueError("No extractable text found in the DOCX document.")

        return extracted_text

    except PackageNotFoundError as exc:
        raise ValueError("The uploaded DOCX file is invalid or corrupted.") from exc