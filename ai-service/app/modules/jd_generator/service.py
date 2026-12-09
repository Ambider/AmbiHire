"""
Core processing logic for Job description generation.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement job description generation.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Job description generation is scaffolded but not implemented yet.")
