import json
import os
import re
from typing import Any, Dict, List, Optional
from urllib import error as urlerror
from urllib import request as urlrequest

import requests
from dotenv import load_dotenv
from google import genai

load_dotenv()


class LLMService:
    def __init__(self) -> None:
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.groq_url = os.getenv("GROQ_URL", "https://api.groq.com/openai/v1/chat/completions")
        self.groq_model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
        self.gemini_api_key = os.getenv("GEMINI_API_KEY", "")
        self.gemini_models = ["gemini-2.0-flash", "gemini-2.0-flash-lite"]
        self.ollama_url = os.getenv("OLLAMA_URL", "http://127.0.0.1:11434/api/generate")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "llama3.1:8b")

    def has_provider(self) -> bool:
        return bool(self.groq_api_key or self.gemini_api_key or self.ollama_url)

    @staticmethod
    def _english_guard(text: str, fallback: str) -> str:
        has_arabic_script = any("\u0600" <= ch <= "\u06FF" for ch in text)
        if has_arabic_script:
            return fallback
        return text

    def call_llm_text(self, prompt: str) -> Optional[str]:
        if self.groq_api_key:
            try:
                response = requests.post(
                    self.groq_url,
                    headers={
                        "Authorization": f"Bearer {self.groq_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": self.groq_model,
                        "messages": [{"role": "user", "content": prompt}],
                        "temperature": 0.3,
                    },
                    timeout=45,
                )
                if response.ok:
                    body = response.json()
                    content = body.get("choices", [{}])[0].get("message", {}).get("content", "").strip()
                    if content:
                        return content
            except requests.RequestException:
                pass

        if self.gemini_api_key:
            client = genai.Client(api_key=self.gemini_api_key)
            for model_name in self.gemini_models:
                try:
                    result = client.models.generate_content(model=model_name, contents=prompt)
                    if result.text:
                        return result.text.strip()
                except Exception:
                    continue

        try:
            payload = json.dumps({"model": self.ollama_model, "prompt": prompt, "stream": False}).encode("utf-8")
            req = urlrequest.Request(
                self.ollama_url,
                data=payload,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urlrequest.urlopen(req, timeout=45) as resp:
                body = json.loads(resp.read().decode("utf-8"))
                text = body.get("response", "").strip()
                if text:
                    return text
        except (urlerror.URLError, TimeoutError, ValueError):
            pass
        return None

    @staticmethod
    def has_analytics_signal(question: str) -> bool:
        q = question.lower()
        tokens = [
            "show",
            "display",
            "list",
            "give me",
            "top",
            "bottom",
            "highest",
            "lowest",
            "trend",
            "chart",
            "kpi",
            "sql",
            "compare",
            "over time",
            "by year",
            "by month",
            "profit",
            "margin",
            "revenue",
            "sales",
            "risk",
            "late",
            "order",
            "region",
            "country",
            "sku",
            "product",
            "lead time",
            "shipping",
            "ship",
            "dataset",
            "metric",
        ]
        if any(token in q for token in tokens):
            return True
        if re.search(r"\b(sum|avg|average|count|min|max|total)\b", q):
            return True
        if re.search(r"\btop\s*-?\s*\d+", q):
            return True
        if re.search(r"\b(19\d{2}|20\d{2})\b", q):
            return True
        return False

    def classify_intent(self, question: str) -> str:
        if not self.has_analytics_signal(question):
            return "small_talk"
        if not self.has_provider():
            return "analytics"

        prompt = f"""
You are an intent classifier for a supply chain analytics platform.
Return one label only: small_talk OR analytics.
User message: {question}
"""
        result = (self.call_llm_text(prompt) or "").lower()
        if "small_talk" in result or "small talk" in result:
            return "small_talk"
        return "analytics"

    def build_small_talk_response(self, question: str) -> str:
        prompt = f"""
You are a Senior Supply Chain Analyst assistant.
Respond in English only.
Be concise, professional, and friendly.
No Arabic or French words.
User: {question}
"""
        text = self.call_llm_text(prompt) or "Hello. I am ready to help with your logistics questions."
        return self._english_guard(
            text,
            "Hello. I am doing well and ready to help. Ask me anything in logistics or analytics.",
        )

    def build_insight(self, question: str, data: List[Dict[str, Any]], chart_type: str, sql: str) -> str:
        if not data:
            return "No data returned for this request. Please refine the filters or metric."

        first_row = data[0]
        numeric_keys = [k for k, v in first_row.items() if isinstance(v, (int, float))]
        if numeric_keys:
            metric_key = numeric_keys[0]
            values = [float(row.get(metric_key, 0) or 0) for row in data]
            avg_value = sum(values) / max(len(values), 1)
            min_value = min(values)
            max_value = max(values)
            local_insight = (
                f"Average {metric_key} is {avg_value:,.4f}, ranging from {min_value:,.4f} to {max_value:,.4f}. "
                "Focus on lanes and SKUs with weak performance to improve service reliability."
            )
        else:
            local_insight = "Data returned successfully, but numeric metrics are limited for deeper statistical insight."

        prompt = f"""
You are a Senior Supply Chain Analyst.
Language: English only.
Return one concise strategic insight paragraph. No filler.

User question: {question}
Chart type: {chart_type}
SQL used:
{sql}
Data sample:
{data[:8]}
Fallback insight:
{local_insight}
"""
        text = self.call_llm_text(prompt) or local_insight
        return self._english_guard(text, local_insight)
