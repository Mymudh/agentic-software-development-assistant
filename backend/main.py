from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agents.coding_agent import (
    coding_agent_stream,
    analyze_code_stream,
    fix_code_stream,
)

app = FastAPI(
    title="AI Coding Agent API",
    description="Backend API for AI-powered code generation, analysis and debugging.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CodeRequest(BaseModel):
    prompt: str


@app.get("/")
def root():
    return {
        "message": "AI Coding Agent API is running",
        "status": "online",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "AI Coding Agent API",
    }


def stream_response(prompt: str, operation: str):
    if not prompt or not prompt.strip():
        raise HTTPException(
            status_code=400,
            detail="Prompt cannot be empty."
        )

    stream_functions = {
        "generate": coding_agent_stream,
        "analyze": analyze_code_stream,
        "fix": fix_code_stream,
    }

    def generate():
        try:
            yield from stream_functions[operation](prompt)
        except Exception as error:
            yield f"\n\n[AI service error: {str(error)}]"

    return StreamingResponse(
        generate(),
        media_type="text/plain; charset=utf-8",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@app.post("/generate")
def generate_code(request: CodeRequest):
    return stream_response(request.prompt, "generate")


@app.post("/analyze")
def analyze(request: CodeRequest):
    return stream_response(request.prompt, "analyze")


@app.post("/fix")
def fix(request: CodeRequest):
    return stream_response(request.prompt, "fix")