from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field, StrictInt

app = FastAPI(title="Мини-анкета")

static_dir = Path(__file__).parent / "static"
app.mount("/static", StaticFiles(directory=static_dir), name="static")

QUESTIONS = {
    1: "Какой язык программирования вы изучаете?",
    2: "Как давно вы занимаетесь программированием?",
    3: "Какая тема вам наиболее интересна?",
    4: "Какой проект вы хотели бы создать?",
}


class Answer(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    question_id: StrictInt
    answer: str = Field(min_length=1)


class Submission(BaseModel):
    model_config = ConfigDict(extra="forbid")

    answers: list[Answer] = Field(min_length=1)


submissions: list[Submission] = []


@app.get("/")
def index():
    return FileResponse(static_dir / "index.html")


@app.get("/questions")
def get_questions():
    return [{"id": key, "text": text} for key, text in QUESTIONS.items()]


@app.post("/answers", status_code=201)
def save_answers(submission: Submission):
    seen = set()
    for item in submission.answers:
        if item.question_id not in QUESTIONS:
            raise HTTPException(422, f"Неизвестный вопрос с ID {item.question_id}")
        if item.question_id in seen:
            raise HTTPException(422, f"Повторный ответ на вопрос с ID {item.question_id}")
        seen.add(item.question_id)

    submissions.append(submission)
    return {"saved": len(submission.answers)}
