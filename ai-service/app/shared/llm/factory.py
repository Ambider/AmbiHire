from app.shared.llm.base import LLMProvider
from app.shared.llm.gemini import GeminiProvider


def get_llm_provider() -> LLMProvider:
    """
    Return the configured LLM provider.

    Currently, Gemini is the only implemented provider.
    """
    return GeminiProvider()