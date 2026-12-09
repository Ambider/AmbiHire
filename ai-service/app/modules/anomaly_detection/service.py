"""
Core processing logic for Duplicate and anomaly flags.
This module must remain independently testable and must not depend on FastAPI Request objects.
"""


async def process(payload):
    # TODO: Implement duplicate and anomaly flags.
    # Keep model/provider calls behind reusable adapters in app/shared/llm/.
    raise NotImplementedError("Duplicate and anomaly flags is scaffolded but not implemented yet.")
