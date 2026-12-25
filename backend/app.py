from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import quote
from urllib.request import Request, urlopen

from flask import Flask, Response, jsonify, request, send_from_directory


FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")


@app.get("/")
def home():
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/api/generate")
def generate_image():
    prompt = request.args.get("prompt", "").strip()
    if not prompt:
        return jsonify(error="Please enter a prompt."), 400
    if len(prompt) > 1000:
        return jsonify(error="The prompt must be 1000 characters or fewer."), 400

    image_url = (
        f"https://image.pollinations.ai/prompt/{quote(prompt, safe='')}"
        "?width=1024&height=1024&nologo=true&enhance=true"
    )

    try:
        with urlopen(
            Request(image_url, headers={"User-Agent": "VisionCraft-AI/1.0"}),
            timeout=90,
        ) as upstream:
            content_type = upstream.headers.get_content_type()
            if not content_type.startswith("image/"):
                return jsonify(error="The image service returned an invalid response."), 502

            image = upstream.read()
            if not image:
                return jsonify(error="The image service returned an empty response."), 502

            return Response(
                image,
                mimetype=content_type,
                headers={"Cache-Control": "no-store"},
            )
    except HTTPError as error:
        return jsonify(
            error=f"The image service returned HTTP {error.code}. Please try again."
        ), 502
    except (URLError, TimeoutError):
        return jsonify(
            error="The image service is unavailable or took too long. Please try again."
        ), 502


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)