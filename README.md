# AI Coding Agent

> An AI-powered developer assistant that generates, analyzes, debugs, and explains code using Large Language Models.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-black?logo=vercel)](https://ai-coding-agent-omega-six.vercel.app/)
![Python](https://img.shields.io/badge/Python-3.10%2B-blue?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![LangChain](https://img.shields.io/badge/LangChain-1C3C3C)
![Gemini](https://img.shields.io/badge/Gemini%20API-4285F4?logo=google&logoColor=white)

**Live Demo:** https://ai-coding-agent-omega-six.vercel.app/

---

## Overview

AI Coding Agent is a full-stack AI software development workspace. Developers describe what they need in natural language, and the agent responds with working code, explanations, bug fixes, and code reviews. A FastAPI backend orchestrates the LLM workflows, and a React frontend provides a clean, responsive interface.

## Key Features

| Feature | Description |
|---|---|
| **AI Code Generation** | Generates code from natural-language requirements across multiple languages. |
| **Code Analysis** | Reviews code for structure, quality, and potential issues, and explains how it works. |
| **Debugging and Fixing** | Identifies errors in submitted code and proposes corrected versions. |
| **Natural Language Assistance** | Answers coding questions conversationally for intelligent developer support. |
| **Tool-Calling Workflows** | Uses LangGraph workflows and tool calling to route each request to the right capability. |

## Performance

- Handled **50+ tasks** across code generation, editing, debugging, and explanation.
- Achieved an average response time of **2.5 seconds** across benchmark runs.

## Tech Stack

- **Language:** Python, JavaScript
- **Backend:** FastAPI, REST APIs
- **AI / LLM:** Google Gemini API, LangChain, LangGraph, Prompt Engineering
- **Frontend:** React
- **Deployment:** Vercel (frontend), Render (backend)

## Architecture

```
┌──────────────┐    HTTP / REST    ┌────────────────────┐    API    ┌──────────────┐
│ React        │ ────────────────► │ FastAPI Backend    │ ────────► │ Gemini LLM   │
│ Frontend     │ ◄──────────────── │ (LangGraph agent + │ ◄──────── │              │
│ (Vercel)     │     JSON          │  tool calling)     │           │              │
└──────────────┘                   │ (Render)           │           └──────────────┘
                                   └────────────────────┘
```

## Project Structure

```
ai-coding-agent/
├── backend/        # FastAPI app, agent logic, and LLM integration
├── frontend/       # React user interface
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Python 3.10+
- Node.js 18+
- A Google Gemini API key

### 1. Clone the repository

```bash
git clone https://github.com/Mymudh/ai-coding-agent.git
cd ai-coding-agent
```

### 2. Run the backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```env
GEMINI_API_KEY=your_api_key_here
```

Start the server:

```bash
uvicorn main:app --reload
```

The API runs at `http://localhost:8000`, with interactive docs at `http://localhost:8000/docs`.

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` (Vite) or `http://localhost:3000`, depending on your setup.

## Usage

1. Open the live demo or your local frontend.
2. Type a request, for example: *"Write a Python function to merge two sorted lists."*
3. Paste code to get it analyzed, debugged, or explained.
4. Review the response and iterate with follow-up questions.

## Roadmap

- [ ] Support for multi-file project context
- [ ] Code execution sandbox for testing generated code
- [ ] Conversation history and saved sessions
- [ ] Unit test generation

## Author

**Shaik Maimood**
AI Engineer | LLM Applications, RAG, and Agentic AI

- GitHub: [@Mymudh](https://github.com/Mymudh)
- LinkedIn: [Shaik Maimood](https://www.linkedin.com/in/mymudh-shaik-9b8726353)
- Email: mymudhh@gmail.com

---

If you find this project useful, consider giving it a star.
