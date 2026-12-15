from google import genai
from google.genai import errors

from app.core.config import settings


class GeminiProvider:
    """
    Gemini LLM provider implementation.

    Handles asynchronous communication with Google's Gemini API.
    """

    def __init__(self):
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not configured.")

        self.model = settings.GEMINI_MODEL
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)

    async def generate(self, prompt: str, **kwargs) -> str:
        """
        Generate text using the configured Gemini model.

        Args:
            prompt: Input prompt for Gemini.
            **kwargs: Optional generation configuration.

        Returns:
            Generated text as a string.
        """

        if not prompt or not prompt.strip():
            raise ValueError("Prompt cannot be empty.")

        try:
            response = await self.client.aio.models.generate_content(
                model=self.model,
                contents=prompt,
                config=kwargs.get("config"),
            )

            if not response.text:
                raise RuntimeError("Gemini returned an empty response.")

            return response.text

        except errors.APIError as exc:
            raise RuntimeError(
                f"Gemini API request failed (code {exc.code})."
            ) from exc