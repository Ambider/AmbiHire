"""
Core processing logic for Candidate-job matching.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement candidate-job matching.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Candidate-job matching is scaffolded but not implemented yet.")
