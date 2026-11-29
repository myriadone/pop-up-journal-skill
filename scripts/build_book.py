#!/usr/bin/env python3
"""Build one interactive V-fold spread from approved copy and a prepared subject cutout."""
import argparse
import json
import shutil
from pathlib import Path

from PIL import Image


STARTER = Path(__file__).resolve().parents[1] / "assets" / "starter"
FIELDS = (
    "bookTitle", "pageTitle", "pageSubtitle", "imageAlt", "imageCaption",
    "paperNote", "rightHeading", "rightCaption", "ticketHeading",
    "ticketTitle", "ticketDetail", "ticketNote",
)


def validate(config):
    if config.get("template") not in {"T01-vfold", "T01-standee"}:
        raise ValueError("Supported single-spread templates: T01-vfold, T01-standee")
    for key in FIELDS:
        if not isinstance(config.get(key), str) or not config[key].strip():
            raise ValueError(f"{key} must be a nonempty string")
    if not isinstance(config.get("englishLines"), list) or len(config["englishLines"]) != 2:
        raise ValueError("englishLines must contain two short strings")
    if not isinstance(config.get("pageLines"), list) or not 1 <= len(config["pageLines"]) <= 6:
        raise ValueError("pageLines must contain 1 to 6 short strings")
    for line in config["englishLines"] + config["pageLines"]:
        if not isinstance(line, str) or len(line) > 20:
            raise ValueError("Canvas text lines must be strings no longer than 20 characters")
    if len(config["pageTitle"]) > 8:
        raise ValueError("pageTitle must fit the current canvas (8 characters maximum)")


def normalize_cutout(source, destination):
    with Image.open(source) as image:
        rgba = image.convert("RGBA")
        alpha = rgba.getchannel("A")
        low, high = alpha.getextrema()
        if low != 0 or high < 240:
            raise ValueError("Subject must have an actual transparent background")
        bounds = alpha.getbbox()
        if bounds is None:
            raise ValueError("Subject PNG is empty")
        subject = rgba.crop(bounds)
        w, h = subject.size
        # The template splits a square image down its center. Keep the subject
        # proportional while padding both sides so the split stays symmetrical.
        scale = min(1152 / w, 1152 / h, 1)
        if scale < 1:
            subject = subject.resize((round(w * scale), round(h * scale)), Image.Resampling.LANCZOS)
        canvas = Image.new("RGBA", (1200, 1200), (0, 0, 0, 0))
        x = (1200 - subject.width) // 2
        y = (1200 - subject.height) // 2
        canvas.alpha_composite(subject, (x, y))
        canvas.save(destination)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("config", type=Path, help="UTF-8 JSON with approved page copy")
    parser.add_argument("subject", type=Path, help="Transparent cutout PNG with torn-paper edge")
    parser.add_argument("output", type=Path, help="New output directory")
    args = parser.parse_args()
    config = json.loads(args.config.read_text(encoding="utf-8"))
    validate(config)
    if args.output.exists():
        raise FileExistsError(f"Output already exists: {args.output}")
    if not args.subject.is_file():
        raise FileNotFoundError(args.subject)
    args.output.mkdir(parents=True)
    try:
        shutil.copytree(STARTER, args.output, dirs_exist_ok=True)
        if config["template"] == "T01-standee":
            shutil.copy2(STARTER / "standee-app.js", args.output / "app.js")
            shutil.copy2(STARTER / "standee-style.css", args.output / "style.css")
        (args.output / "standee-app.js").unlink()
        (args.output / "standee-style.css").unlink()
        normalize_cutout(args.subject, args.output / "assets" / "subject-cutout.png")
        (args.output / "book-config.js").write_text(
            "export const bookConfig = " + json.dumps(config, ensure_ascii=False, indent=2) + ";\n",
            encoding="utf-8",
        )
        shutil.copy2(args.config, args.output / "book-config.json")
    except BaseException:
        shutil.rmtree(args.output)
        raise
    print(args.output.resolve())


if __name__ == "__main__":
    main()
