def normalize_whitespace(text: str) -> str:
    """Basic shared text utility; expand only when multiple modules need it."""
    return " ".join(text.split())
