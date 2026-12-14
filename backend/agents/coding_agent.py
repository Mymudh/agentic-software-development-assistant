import os
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")

if not API_KEY:
    raise RuntimeError("GEMINI_API_KEY or GOOGLE_API_KEY is missing.")

client = genai.Client(api_key=API_KEY)

PRIMARY_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
FALLBACK_MODEL = os.getenv("GEMINI_FALLBACK_MODEL", "gemini-3.5-flash-lite")

MAX_OUTPUT_TOKENS = int(os.getenv("MAX_OUTPUT_TOKENS", "4096"))

SYSTEM_PROMPT = """
You are an expert AI coding assistant.

Your responsibilities:
1. Generate correct, complete, runnable code.
2. Analyze supplied code and identify actual problems.
3. Fix errors while preserving the original intention.
4. Follow every explicit user instruction.
5. Use the requested programming language and libraries.
6. Avoid inventing variables, values, functions, or errors.
7. Do not add unnecessary dependencies or unrelated information.
8. Keep beginner solutions simple and advanced solutions appropriate.
9. Respect exact and minimum code-line requirements.
10. Make explanations consistent with the supplied code.

Always prioritize correctness, clarity, and the user's requirements.
"""

OPERATION_INSTRUCTIONS = {
    "generate": """
Generate exactly what the user requests.
Provide complete runnable code when code is requested.
Follow the requested language, framework, libraries, and constraints.
Include a concise explanation unless the user requests code only.
""",

    "analyze": """
Analyze only the supplied code or technical problem.

Use these sections when appropriate:

### Analysis
Explain the actual problem.

### Root Cause
Explain why it happens.

### Correct Solution
Provide the corrected solution when useful.

Do not invent errors or discuss unrelated problems.
""",

    "fix": """
Fix the exact code supplied by the user.

Rules:
1. Preserve the original intention.
2. Identify the actual problem.
3. Change only what is necessary.
4. Do not invent variables, values, indexes, or functions.
5. Keep the corrected code consistent with the original.
6. Verify that the correction addresses the actual problem.

Use these sections when appropriate:

### Corrected Code
Provide the corrected code.

### Root Cause
Explain the actual error.

### What Was Changed
Briefly describe the correction.

If the user requests code only, return only code.
"""
}


def build_prompt(prompt: str, operation: str) -> str:
    if operation not in OPERATION_INSTRUCTIONS:
        operation = "generate"

    return f"""
{SYSTEM_PROMPT}

{OPERATION_INSTRUCTIONS[operation]}

USER REQUEST:

{prompt.strip()}
"""


def generate_response_stream(prompt: str, operation: str = "generate"):
    if not prompt or not prompt.strip():
        raise ValueError("Prompt cannot be empty.")

    final_prompt = build_prompt(prompt, operation)

    models = list(dict.fromkeys([
        PRIMARY_MODEL,
        FALLBACK_MODEL
    ]))

    errors = []

    for model in models:
        received_content = False

        try:
            stream = client.models.generate_content_stream(
                model=model,
                contents=final_prompt,
                config=types.GenerateContentConfig(
                    temperature=0.1,
                    max_output_tokens=MAX_OUTPUT_TOKENS
                )
            )

            for chunk in stream:
                chunk_text = getattr(chunk, "text", None)

                if chunk_text:
                    received_content = True
                    yield chunk_text

            if received_content:
                return

            errors.append(f"{model}: Empty response received.")

        except Exception as error:
            if received_content:
                raise RuntimeError(
                    f"Streaming stopped after partial output: {error}"
                ) from error

            errors.append(f"{model}: {str(error)}")

    raise RuntimeError(
        "Gemini request failed. " + " | ".join(errors)
    )


def generate_response(prompt: str, operation: str = "generate") -> str:
    return "".join(
        generate_response_stream(prompt, operation)
    ).strip()


def coding_agent(prompt: str) -> str:
    return generate_response(prompt, "generate")


def analyze_code(prompt: str) -> str:
    return generate_response(prompt, "analyze")


def fix_code(prompt: str) -> str:
    return generate_response(prompt, "fix")


def coding_agent_stream(prompt: str):
    yield from generate_response_stream(prompt, "generate")


def analyze_code_stream(prompt: str):
    yield from generate_response_stream(prompt, "analyze")


def fix_code_stream(prompt: str):
    yield from generate_response_stream(prompt, "fix")