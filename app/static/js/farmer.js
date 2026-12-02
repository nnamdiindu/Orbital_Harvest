// Farmer workspace interactions
document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("fm-ai-form");
  if (!form) return;

  const input = form.querySelector("input");
  const reply = document.getElementById("fm-ai-reply");

  const ask = (question) => {
    if (!question.trim()) return;
    reply.hidden = false;
    reply.textContent = `Thanks for your question: "${question}". Orbital AI responses will appear here once the assistant is connected.`;
    input.value = "";
  };

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });

  document.querySelectorAll("[data-ai-prompt]").forEach((btn) =>
    btn.addEventListener("click", () => ask(btn.dataset.aiPrompt)));
});
