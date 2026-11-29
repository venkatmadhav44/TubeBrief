"""Zero-Key Hybrid AI Summarizer: Groq / Gemini / Local Ollama / Built-in Extractive NLP."""
import json
import math
import re
from collections import Counter
from typing import Any

import httpx

from app.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    GROQ_API_KEY,
    GROQ_MODEL,
    OLLAMA_BASE_URL,
    OLLAMA_MODEL,
)
from app.utils.youtube import _format_duration

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "but", "by", "for", "if", "in",
    "into", "is", "it", "no", "not", "of", "on", "or", "such", "that", "the",
    "their", "then", "there", "these", "they", "this", "to", "was", "will",
    "with", "you", "your", "we", "our", "i", "me", "my", "so", "just", "like",
    "um", "uh", "yeah", "okay", "right", "know", "going", "really", "very",
    "can", "have", "has", "had", "do", "does", "did", "from", "about", "what",
    "when", "where", "which", "who", "how", "all", "one", "get", "got",
}

STYLE_INSTRUCTIONS = {
    "concise": "Keep the TL;DR to 2 crisp sentences, provide 4-5 key points, and 3-4 high-level chapters.",
    "detailed": "Write a thorough 3-4 sentence TL;DR, 6-8 detailed key takeaways, and 5-6 timestamped chapters.",
    "bullets": "Write a 1-2 sentence TL;DR, 7-10 punchy bullet takeaways, and 4 timestamped sections.",
    "study_notes": "Format as clear study notes with core definitions/concepts in key_points, a concise TL;DR, and topic-by-topic chapters.",
}


def _build_prompt(title: str, formatted_text: str, style: str, has_captions: bool) -> str:
    style_guide = STYLE_INSTRUCTIONS.get(style, STYLE_INSTRUCTIONS["concise"])
    source_note = "video transcript" if has_captions else "video metadata/description (captions unavailable)"
    return f"""You are TubeBrief, an expert YouTube video summarizer.
Summarize the following {source_note} for the video titled: "{title}".
Style requirement ({style}): {style_guide}

Return ONLY valid JSON (no markdown code fences) matching this exact schema:
{{
  "tldr": "string",
  "key_points": ["string", "..."],
  "chapters": [
    {{"timestamp": "MM:SS", "topic": "string", "summary": "string"}}
  ]
}}

Transcript:
{formatted_text}
"""


def _parse_llm_json(raw: str) -> dict[str, Any] | None:
    cleaned = raw.strip()
    # Strip optional ```json ... ``` fences
    cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
    cleaned = re.sub(r"\s*```$", "", cleaned)
    try:
        data = json.loads(cleaned)
        if isinstance(data, dict) and "tldr" in data:
            return data
    except Exception:
        # Try extracting first JSON object
        match = re.search(r"\{[\s\S]*\}", cleaned)
        if match:
            try:
                data = json.loads(match.group(0))
                if isinstance(data, dict) and "tldr" in data:
                    return data
            except Exception:
                return None
    return None


def _build_markdown(title: str, tldr: str, key_points: list[str], chapters: list[dict[str, str]]) -> str:
    lines = [f"# {title}", "", "## TL;DR", tldr, "", "## Key Takeaways"]
    for pt in key_points:
        lines.append(f"- {pt}")
    if chapters:
        lines.extend(["", "## Chapter Breakdown"])
        for ch in chapters:
            lines.append(f"- **[{ch['timestamp']}] {ch['topic']}** — {ch['summary']}")
    return "\n".join(lines)


def _try_groq(prompt: str) -> dict[str, Any] | None:
    if not GROQ_API_KEY:
        return None
    try:
        resp = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            headers={"Authorization": f"Bearer {GROQ_API_KEY}", "Content-Type": "application/json"},
            json={
                "model": GROQ_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.3,
            },
            timeout=25.0,
        )
        if resp.status_code == 200:
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = _parse_llm_json(content)
            if parsed:
                parsed["_provider"] = f"groq ({GROQ_MODEL})"
                return parsed
    except Exception:
        return None
    return None


def _try_gemini(prompt: str) -> dict[str, Any] | None:
    if not GEMINI_API_KEY:
        return None
    try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        resp = httpx.post(
            url,
            json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.3, "responseMimeType": "application/json"},
            },
            timeout=25.0,
        )
        if resp.status_code == 200:
            text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = _parse_llm_json(text)
            if parsed:
                parsed["_provider"] = f"gemini ({GEMINI_MODEL})"
                return parsed
    except Exception:
        return None
    return None


def _try_ollama(prompt: str) -> dict[str, Any] | None:
    try:
        # Quick probe so we don't hang if Ollama isn't running
        tags = httpx.get(f"{OLLAMA_BASE_URL}/api/tags", timeout=1.2)
        if tags.status_code != 200:
            return None
        models = [m.get("name", "") for m in tags.json().get("models", [])]
        if not models:
            return None
        chosen = OLLAMA_MODEL if any(OLLAMA_MODEL in m for m in models) else models[0]

        resp = httpx.post(
            f"{OLLAMA_BASE_URL}/api/generate",
            json={"model": chosen, "prompt": prompt, "stream": False, "format": "json"},
            timeout=45.0,
        )
        if resp.status_code == 200:
            parsed = _parse_llm_json(resp.json().get("response", ""))
            if parsed:
                parsed["_provider"] = f"ollama ({chosen})"
                return parsed
    except Exception:
        return None
    return None


def _extractive_summarize(
    title: str,
    segments: list[dict[str, Any]],
    style: str,
    has_captions: bool,
) -> dict[str, Any]:
    """
    Pure-Python key-free extractive summarizer (TF-IDF sentence scoring + time-window chapters).
    Always succeeds offline with zero API keys.
    """
    # Group raw caption fragments into coherent ~25-word sentences/chunks
    chunks: list[dict[str, Any]] = []
    buf_words: list[str] = []
    buf_start = segments[0]["start"] if segments else 0.0

    for seg in segments:
        words = seg["text"].split()
        if not buf_words:
            buf_start = seg["start"]
        buf_words.extend(words)
        ends_sentence = seg["text"].endswith((".", "!", "?"))
        if (ends_sentence and len(buf_words) >= 10) or len(buf_words) >= 28:
            chunks.append({"start": buf_start, "text": " ".join(buf_words)})
            buf_words = []
    if buf_words:
        chunks.append({"start": buf_start, "text": " ".join(buf_words)})

    if not chunks:
        chunks = [{"start": 0.0, "text": f"Summary of {title}."}]

    # Word frequency scoring (TF * position/length weighting)
    all_tokens: list[str] = []
    chunk_tokens: list[list[str]] = []
    for ch in chunks:
        tokens = [w for w in re.findall(r"[a-zA-Z0-9']+", ch["text"].lower()) if w not in STOPWORDS and len(w) > 2]
        chunk_tokens.append(tokens)
        all_tokens.extend(tokens)

    freq = Counter(all_tokens)
    max_freq = max(freq.values(), default=1)

    scored: list[tuple[int, float, dict[str, Any]]] = []
    for idx, ch in enumerate(chunks):
        tokens = chunk_tokens[idx]
        if not tokens:
            score = 0.0
        else:
            tf_score = sum(freq[t] / max_freq for t in tokens) / math.sqrt(len(tokens) + 1)
            # Slight boost for opening & concluding context
            pos_boost = 1.15 if idx == 0 or idx == len(chunks) - 1 else 1.0
            score = tf_score * pos_boost
        scored.append((idx, score, ch))

    num_points = {"concise": 5, "detailed": 8, "bullets": 8, "study_notes": 7}.get(style, 5)
    top_scored = sorted(scored, key=lambda x: x[1], reverse=True)[:num_points]
    # Re-order chronologically so summary reads naturally
    top_chrono = sorted(top_scored, key=lambda x: x[0])

    key_points = []
    for _, _, ch in top_chrono:
        txt = ch["text"].strip()
        if txt and txt[0].islower():
            txt = txt[0].upper() + txt[1:]
        if not txt.endswith((".", "!", "?")):
            txt += "."
        key_points.append(txt)

    # TL;DR from top 2 sentences
    tldr_parts = key_points[:2] if len(key_points) >= 2 else key_points
    tldr = " ".join(tldr_parts)
    if not has_captions:
        tldr = f"(Generated from video metadata — captions unavailable) {tldr}"

    # Build 3–5 evenly spaced chapter breakdowns
    num_chapters = min(5 if style == "detailed" else 4, len(chunks))
    chapters: list[dict[str, str]] = []
    if num_chapters > 0:
        step = max(1, len(chunks) // num_chapters)
        for i in range(0, len(chunks), step):
            if len(chapters) >= num_chapters:
                break
            window = chunks[i : i + step]
            # Pick highest-scoring sentence in this window
            best_in_window = max(
                window,
                key=lambda c: sum(freq[t] for t in re.findall(r"[a-zA-Z0-9']+", c["text"].lower()) if t not in STOPWORDS),
            )
            ts = _format_duration(int(window[0]["start"])) or "0:00"
            topic_words = [w.capitalize() for w in re.findall(r"[a-zA-Z0-9']+", best_in_window["text"]) if w.lower() not in STOPWORDS][:4]
            topic = " ".join(topic_words) if topic_words else f"Part {len(chapters) + 1}"
            chapters.append({
                "timestamp": ts,
                "topic": topic,
                "summary": best_in_window["text"],
            })

    return {
        "_provider": "built-in extractive (no API key)",
        "tldr": tldr,
        "key_points": key_points,
        "chapters": chapters,
    }


def summarize_transcript(transcript_data: dict[str, Any], style: str = "concise") -> dict[str, Any]:
    """Run the Zero-Key Hybrid Summarizer chain and return normalized summary fields."""
    title = transcript_data["title"]
    formatted_text = transcript_data["formatted_text"]
    segments = transcript_data["segments"]
    has_captions = transcript_data["has_captions"]

    prompt = _build_prompt(title, formatted_text, style, has_captions)

    result = (
        _try_groq(prompt)
        or _try_gemini(prompt)
        or _try_ollama(prompt)
        or _extractive_summarize(title, segments, style, has_captions)
    )

    tldr = str(result.get("tldr", "")).strip()
    key_points = [str(p).strip() for p in (result.get("key_points") or []) if str(p).strip()]
    raw_chapters = result.get("chapters") or []
    chapters = [
        {
            "timestamp": str(ch.get("timestamp", "0:00")),
            "topic": str(ch.get("topic", "Section")),
            "summary": str(ch.get("summary", "")),
        }
        for ch in raw_chapters
        if isinstance(ch, dict)
    ]
    provider = str(result.get("_provider", "built-in extractive"))
    full_markdown = _build_markdown(title, tldr, key_points, chapters)

    return {
        "provider": provider,
        "tldr": tldr,
        "key_points": key_points,
        "chapters": chapters,
        "full_markdown": full_markdown,
    }
