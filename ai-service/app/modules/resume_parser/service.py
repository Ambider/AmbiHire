"""
Core processing logic for Resume parsing.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement resume parsing.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Resume parsing is scaffolded but not implemented yet.")
