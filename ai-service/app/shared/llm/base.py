from typing import Protocol, Any


class LLMProvider(Protocol):
    """Provider interface. Implement adapters for Gemini, OpenAI, etc. as needed."""

    async def generate(self, prompt: str, **kwargs: Any) -> str:
        ...
