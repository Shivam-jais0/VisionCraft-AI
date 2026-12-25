const form = document.getElementById("promptForm");
const promptInput = document.getElementById("prompt");
const generateButton = document.getElementById("generateBtn");
const output = document.getElementById("output");
const downloadButton = document.getElementById("downloadBtn");
const status = document.getElementById("status");
const emptyState = document.getElementById("emptyState");
const imageCard = document.getElementById("imageCard");
let currentImageUrl;

document.querySelectorAll("[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => {
        promptInput.value = button.dataset.prompt;
        promptInput.focus();
    });
});

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const prompt = promptInput.value.trim();
    if (!prompt) {
        status.textContent = "Please enter a prompt.";
        promptInput.focus();
        return;
    }

    generateButton.disabled = true;
    downloadButton.hidden = true;
    imageCard.classList.add("is-loading");
    emptyState.hidden = true;
    status.textContent = "Creating your image...";
    output.classList.remove("is-visible");

    try {
        const response = await fetch(
            `/api/generate?prompt=${encodeURIComponent(prompt)}`,
            { headers: { Accept: "image/*" } }
        );

        if (!response.ok) {
            let message = "Could not generate the image.";
            try {
                const data = await response.json();
                message = data.error || message;
            } catch {
                // Keep the fallback message for non-JSON responses.
            }
            throw new Error(message);
        }

        const blob = await response.blob();
        const imageUrl = URL.createObjectURL(blob);
        output.onload = () => {
            if (currentImageUrl) {
                URL.revokeObjectURL(currentImageUrl);
            }
            currentImageUrl = imageUrl;
            output.classList.add("is-visible");
        };
        output.onerror = () => {
            URL.revokeObjectURL(imageUrl);
            status.textContent = "The image could not be displayed. Please try again.";
            emptyState.hidden = false;
        };
        output.src = imageUrl;
        downloadButton.href = imageUrl;
        downloadButton.hidden = false;
        status.textContent = "Image generated successfully.";
    } catch (error) {
        emptyState.hidden = false;
        output.classList.remove("is-visible");
        status.textContent = error.message || "Could not generate the image.";
    } finally {
        generateButton.disabled = false;
        imageCard.classList.remove("is-loading");
    }
});