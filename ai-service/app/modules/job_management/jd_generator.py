"""JD generation and improvement logic."""
import json
import re

from app.shared.llm.factory import get_llm_provider
from app.modules.job_management.schemas import JDGenerationResponse


JD_GENERATION_PROMPT = """
You are an expert recruitment and HR assistant.

Generate a professional job description using the supplied job details.

Return ONLY valid JSON with these fields:
{
    "success": true,
    "job_title": "",
    "job_summary": "",
    "responsibilities": [],
    "required_qualifications": [],
    "preferred_skills": [],
    "experience_expectations": "",
    "full_description": "",
    "warnings": []
}

Rules:
1. Do not invent company-specific information.
2. Clearly distinguish required and preferred skills.
3. Keep responsibilities relevant to the job title.
4. Use professional recruitment language.
5. Do not introduce qualifications absent from the input
   unless they are standard and clearly reasonable for the role.
6. Mention missing information in warnings.
7. Ensure full_description is a coherent, complete job description.
8. Return valid JSON only.

Job Details:
"""


def parse_llm_json(response: str) -> dict:
    response = response.strip()
    response = re.sub(r"^```(?:json)?\s*", "", response)
    response = re.sub(r"\s*```$", "", response)

    start = response.find("{")
    end = response.rfind("}")

    if start == -1 or end == -1:
        raise ValueError("Gemini did not return a valid JSON object.")

    try:
        return json.loads(response[start:end + 1])
    except json.JSONDecodeError as exc:
        raise ValueError("Gemini returned malformed JSON.") from exc


async def generate_job_description(
    job_details: dict,
) -> JDGenerationResponse:

    provider = get_llm_provider()

    prompt = JD_GENERATION_PROMPT + json.dumps(
        job_details,
        indent=2
    )

    response = await provider.generate(prompt)
    result = parse_llm_json(response)

    return JDGenerationResponse.model_validate(result)