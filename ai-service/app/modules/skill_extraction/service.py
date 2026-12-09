"""
Core processing logic for Skill extraction.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement skill extraction.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Skill extraction is scaffolded but not implemented yet.")
