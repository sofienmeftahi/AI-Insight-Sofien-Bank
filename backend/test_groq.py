import json
import os
from urllib import error as urlerror
from urllib import request as urlrequest

from dotenv import load_dotenv

load_dotenv()

api_key = os.getenv("GROQ_API_KEY", "")
url = os.getenv("GROQ_URL", "https://api.groq.com/openai/v1/chat/completions")
model = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

payload = {
    "model": model,
    "messages": [{"role": "user", "content": "Reply only OK"}],
    "temperature": 0.2,
}

req = urlrequest.Request(
    url,
    data=json.dumps(payload).encode("utf-8"),
    headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}",
    },
    method="POST",
)

try:
    with urlrequest.urlopen(req, timeout=30) as response:
        body = json.loads(response.read().decode("utf-8"))
        print("STATUS", response.status)
        print("TEXT", body.get("choices", [{}])[0].get("message", {}).get("content", ""))
except urlerror.HTTPError as err:
    print("STATUS", err.code)
    print(err.read().decode("utf-8")[:600])
except Exception as exc:
    print("ERROR", type(exc).__name__, str(exc))
