import asyncio

from app.shared.llm.gemini import GeminiProvider


async def main():
    provider = GeminiProvider()

    try:
        print("Testing Gemini with a resume-sized prompt...")

        prompt = """
        Reply with exactly one word: SUCCESS
        """

        response = await provider.generate(
            prompt,
            config={
                "response_mime_type": "application/json"
            },
        )

        print("\nResponse:")
        print(response)

        print("\nTEST SUCCESSFUL")

    except Exception as exc:
        print("\nTEST FAILED")
        print(type(exc).__name__, str(exc))

    finally:
        await provider.client.aio.aclose()


if __name__ == "__main__":
    asyncio.run(main())