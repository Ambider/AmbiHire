import re


def normalize_whitespace(text: str) -> str:
    """
    Normalize whitespace while preserving meaningful line breaks.
    """

    if not text:
        return ""

    # Normalize Windows and old Mac line endings
    text = text.replace("\r\n", "\n").replace("\r", "\n")

    # Replace tabs and repeated spaces
    text = re.sub(r"[^\S\n]+", " ", text)

    # Remove unnecessary spaces around line breaks
    lines = [line.strip() for line in text.split("\n")]

    # Remove excessive blank lines
    normalized_lines = []
    previous_blank = False

    for line in lines:
        if not line:
            if not previous_blank:
                normalized_lines.append("")
            previous_blank = True
        else:
            normalized_lines.append(line)
            previous_blank = False

    return "\n".join(normalized_lines).strip()