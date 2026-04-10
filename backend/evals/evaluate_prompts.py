import json
from pathlib import Path
import sys

sys.path.append(str(Path(__file__).resolve().parents[1]))

from services.sql_service import SQLService


def has_any_keyword(text: str, keywords: list[str]) -> bool:
    normalized = text.lower()
    return any(keyword.lower() in normalized for keyword in keywords)


def main() -> None:
    prompts_path = Path(__file__).with_name("regression_prompts.json")
    prompts = json.loads(prompts_path.read_text(encoding="utf-8"))
    sql_service = SQLService()
    results = []

    for item in prompts:
        question = item["question"]
        expect = item["expect"]
        plan = sql_service.build_sql_with_plan(question)
        sql_text = plan["sql"]
        metric_ok = has_any_keyword(sql_text, expect.get("metric_keywords", []))
        group_ok = has_any_keyword(sql_text, expect.get("groupby_keywords", []))
        results.append(
            {
                "id": item["id"],
                "question": question,
                "confidence": plan["confidence"],
                "metric_ok": metric_ok,
                "group_ok": group_ok,
                "pass": metric_ok and group_ok,
                "sql": sql_text,
                "warnings": plan.get("warnings", []),
            }
        )

    passed = sum(1 for row in results if row["pass"])
    print(json.dumps({"total": len(results), "passed": passed, "results": results}, indent=2))


if __name__ == "__main__":
    main()
