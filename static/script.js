const form = document.querySelector("form");
const fields = form.querySelector("fieldset");
const submit = form.querySelector("button");
const message = document.querySelector("#status");
const error = document.querySelector("#error");
const retry = document.querySelector("#retry");
const progress = document.querySelector("#progress");
const segments = document.querySelector("#segments");
const count = document.querySelector("#count");

function getAnswers() {
    return Array.from(fields.elements, input => ({
        question_id: Number(input.name),
        answer: input.value.trim()
    })).filter(item => item.answer !== "");
}

function updateProgress() {
    const filled = getAnswers().length;
    count.textContent = `Заполнено ${filled} из ${fields.elements.length}`;
    Array.from(segments.children).forEach((segment, index) => {
        segment.classList.toggle("filled", index < filled);
    });
    error.textContent = "";
}

async function loadQuestions() {
    retry.hidden = true;
    message.textContent = "Загружаем вопросы…";
    try {
        const response = await fetch("/questions");
        if (!response.ok) throw new Error();
        const questions = await response.json();
        if (!Array.isArray(questions) || !questions.length) throw new Error();

        fields.replaceChildren();
        segments.replaceChildren();
        for (const { id, text } of questions) {
            const group = document.createElement("div");
            const label = document.createElement("label");
            const input = document.createElement("input");
            input.name = String(id);
            input.id = "question-" + id;
            input.placeholder = "Ваш ответ";
            label.htmlFor = input.id;
            label.textContent = text;
            group.append(label, input);
            fields.append(group);
            segments.append(document.createElement("span"));
        }
        updateProgress();
        message.textContent = "Ответьте хотя бы на один вопрос. Остальные можно пропустить.";
        progress.hidden = false;
        form.hidden = false;
    } catch {
        message.textContent = "Не удалось загрузить вопросы. Проверьте соединение и попробуйте снова.";
        retry.hidden = false;
    }
}

form.addEventListener("submit", async event => {
    event.preventDefault();
    if (submit.disabled || form.hidden) return;

    const answers = getAnswers();
    if (!answers.length) {
        error.textContent = "Введите хотя бы один ответ.";
        fields.elements[0].focus();
        return;
    }

    error.textContent = "";
    submit.disabled = true;
    fields.disabled = true;
    const caption = submit.querySelector("span");
    caption.textContent = "Отправляем…";
    try {
        const response = await fetch("/answers", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ answers })
        });
        if (!response.ok) throw new Error();
        form.hidden = true;
        progress.hidden = true;
        message.textContent = "Спасибо!";
    } catch {
        error.textContent = "Не удалось отправить ответы. Попробуйте ещё раз.";
    } finally {
        fields.disabled = false;
        submit.disabled = false;
        caption.textContent = "Отправить ответы";
    }
});

form.addEventListener("input", updateProgress);
retry.addEventListener("click", loadQuestions);
loadQuestions();
