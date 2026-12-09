"""
Core processing logic for Semantic candidate search.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement semantic candidate search.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Semantic candidate search is scaffolded but not implemented yet.")
