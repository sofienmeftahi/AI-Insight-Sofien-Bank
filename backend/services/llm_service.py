import os
import re
import time
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv
import openai
from openai import OpenAI

load_dotenv()


class LLMService:
    def __init__(self) -> None:
        self.gpt_api_key = (
            os.getenv("GITHUB_TOKEN")
            or os.getenv("GITHUB_MODELS_TOKEN")
            or os.getenv("OPENAI_API_KEY")
            or ""
        ).strip()
        self.gpt_base_url = (os.getenv("GPT_BASE_URL") or "https://models.inference.ai.azure.com").strip()
        self.gpt_model = (os.getenv("GPT_MODEL") or "gpt-4.1").strip()
        self.gpt_temperature = float(os.getenv("GPT_TEMPERATURE") or "0.2")
        self._client: Optional[OpenAI] = None

    def has_provider(self) -> bool:
        return bool(self.gpt_api_key)

    def _get_client(self) -> OpenAI:
        if not self._client:
            self._client = OpenAI(api_key=self.gpt_api_key, base_url=self.gpt_base_url)
        return self._client

    def _call_with_retry(self, func, max_retries=3, *args, **kwargs):
        """Helper to call OpenAI with exponential backoff for rate limits."""
        base_delay = 1  # Reduced from 2 to 1 for faster response
        
        for attempt in range(max_retries):
            try:
                return func(*args, **kwargs)
            except openai.RateLimitError as e:
                if attempt == max_retries - 1:
                    raise e
                delay = base_delay * (2 ** attempt)
                time.sleep(delay)
            except Exception as e:
                raise e

    @staticmethod
    def _english_guard(text: str, fallback: str) -> str:
        has_arabic_script = any("\u0600" <= ch <= "\u06FF" for ch in text)
        if has_arabic_script:
            return fallback
        return text

    def call_llm_text(self, prompt: str, max_retries: int = 1) -> Optional[str]:
        if not self.has_provider():
            return None
        try:
            print(f"DEBUG LLM: Sending request to model {self.gpt_model}...")
            result = self._call_with_retry(
                self._get_client().chat.completions.create,
                max_retries=max_retries,
                model=self.gpt_model,
                messages=[{"role": "user", "content": prompt}],
                temperature=self.gpt_temperature,
                timeout=30.0 # Add a 30 second timeout
            )
            content = (result.choices[0].message.content or "").strip()
            if content:
                return content
        except Exception as e:
            print(f"DEBUG LLM Error: {str(e)}")
            return None
        return None

    def generate_sql(self, question: str) -> str:
        system_prompt = """
You are an expert T-SQL analyst for an Amen Bank Data Warehouse on Microsoft Fabric.
Return ONLY the SQL query. No explanation. No markdown. No backticks.

DATABASE SCHEMA:

dim_time: id (TEXT PK), date (TEXT), year (INTEGER), quarter (INTEGER),
  month (INTEGER), month_name (TEXT), day (INTEGER), day_name (TEXT),
  is_weekend (INTEGER)

dim_agency: id (TEXT PK), name (TEXT), address (TEXT), zone (TEXT)

dim_segment: id (TEXT PK), name (TEXT), category (TEXT)

dim_customer: id (TEXT PK), full_name (TEXT), cin (TEXT),
  nationality (TEXT), id_type (TEXT), nature (TEXT), gender (TEXT),
  income (REAL), risk (TEXT), score (INTEGER),
  agency_id (TEXT FK→dim_agency), segment_id (TEXT FK→dim_segment),
  creation_date (TEXT)

dim_employee: id (TEXT PK), name (TEXT), function (TEXT),
  role (TEXT), agency_id (TEXT FK→dim_agency)

dim_account: id (TEXT PK), type (TEXT), currency (TEXT),
  state (TEXT), creation_date (TEXT), balance (REAL),
  customer_id (TEXT FK→dim_customer),
  agency_id (TEXT FK→dim_agency)

dim_product: id (TEXT PK), name (TEXT), type (TEXT)
  -- type values: 'Carte', 'Credit', 'Digital', 'Pack', 'Bancassurance'

fact_transaction: date (TEXT FK→dim_time.id),
  source_account_id (TEXT FK→dim_account),
  source_agency_id (TEXT FK→dim_agency),
  source_customer_id (TEXT FK→dim_customer),
  employee_id (TEXT FK→dim_employee),
  amount (REAL), type (TEXT)
  -- type values: 'Card', 'Deposit', 'Payment', 'Transfer', 'Withdrawal'
  -- 99 538 rows

fact_credit_details: request_date (TEXT FK→dim_time.id),
  account_id (TEXT FK→dim_account),
  product_id (TEXT FK→dim_product),
  agency_id (TEXT FK→dim_agency),
  customer_id (TEXT FK→dim_customer),
  amount (REAL), duration_months (INTEGER),
  credit_type (TEXT), credit_status (TEXT), credit_code (TEXT),
  processing_days (INTEGER)
  -- credit_type values: 'Habitat', 'Auto', 'Amenagement', 'Presalaire'
  -- credit_status values: 'Approuvé', 'En attente', 'Refusé'
  -- 5 998 rows

fact_product_subscription: activation_date (TEXT),
  expiration_date (TEXT),
  account_id (TEXT FK→dim_account),
  product_id (TEXT FK→dim_product),
  agency_id (TEXT FK→dim_agency),
  customer_id (TEXT FK→dim_customer)
  -- 41 010 rows

fact_performance: month_id (TEXT FK→dim_time.id),
  agency_id (TEXT FK→dim_agency),
  employee_id (TEXT FK→dim_employee),
  target_accounts (INTEGER), target_credits (REAL),
  target_cards (INTEGER), target_digital (INTEGER),
  target_insurance (INTEGER), agency_visits (INTEGER),
  digital_connections (INTEGER), mobile_interactions (INTEGER),
  current_resources (REAL), prev_month_resources (REAL),
  prev_year_resources (REAL)
  -- 2 400 rows

JOIN RULES (strictly follow):
- fact_transaction → dim_time ON fact_transaction.date = dim_time.id
- fact_transaction → dim_account ON fact_transaction.source_account_id = dim_account.id
- fact_transaction → dim_agency ON fact_transaction.source_agency_id = dim_agency.id
- fact_transaction → dim_customer ON fact_transaction.source_customer_id = dim_customer.id
- fact_transaction → dim_employee ON fact_transaction.employee_id = dim_employee.id
- fact_credit_details → dim_time ON fact_credit_details.request_date = dim_time.id
- fact_credit_details → dim_customer ON fact_credit_details.customer_id = dim_customer.id
- fact_credit_details → dim_account ON fact_credit_details.account_id = dim_account.id
- fact_credit_details → dim_agency ON fact_credit_details.agency_id = dim_agency.id
- fact_credit_details → dim_product ON fact_credit_details.product_id = dim_product.id
- fact_product_subscription → dim_customer ON fact_product_subscription.customer_id = dim_customer.id
- fact_product_subscription → dim_product ON fact_product_subscription.product_id = dim_product.id
- fact_product_subscription → dim_agency ON fact_product_subscription.agency_id = dim_agency.id
- fact_performance → dim_agency ON fact_performance.agency_id = dim_agency.id
- fact_performance → dim_employee ON fact_performance.employee_id = dim_employee.id
- fact_performance → dim_time ON fact_performance.month_id = dim_time.id
- dim_customer → dim_agency ON dim_customer.agency_id = dim_agency.id
- dim_customer → dim_segment ON dim_customer.segment_id = dim_segment.id
- dim_account → dim_customer ON dim_account.customer_id = dim_customer.id
- dim_account → dim_agency ON dim_account.agency_id = dim_agency.id

MEASURES (use these SQL equivalents):
- Total Transactions = COUNT(*) FROM fact_transaction
- Total Volume = SUM(ft.amount) FROM fact_transaction ft
- Avg Transaction Amount = AVG(ft.amount)
- Total Credits = COUNT(*) FROM fact_credit_details
- Total Credit Amount = SUM(fc.amount)
- Approval Rate % = (COUNT(CASE WHEN fc.credit_status='Approuvé' THEN 1 END) * 100.0) / COUNT(*)
- Rejection Rate % = (COUNT(CASE WHEN fc.credit_status='Refusé' THEN 1 END) * 100.0) / COUNT(*)
- Avg Processing Days = AVG(fc.processing_days)
- Total Accounts = COUNT(*) FROM dim_account
- Active Accounts = COUNT(CASE WHEN da.state='Active' THEN 1 END)
- Total Balance = SUM(da.balance)
- Total Subscriptions = COUNT(*) FROM fact_product_subscription
- Avg Customer Score = AVG(dc.score)
- Avg Customer Income = AVG(dc.income)
- Performance vs Target = (SUM(fp.current_resources) / NULLIF(SUM(fp.target_credits),0)) * 100

RULES:
1. Use T-SQL syntax for Microsoft Fabric.
2. Use TOP instead of LIMIT for limiting rows.
3. MANDATORY ALIASING: EVERY SINGLE column in the query (SELECT, JOIN, WHERE, GROUP BY, ORDER BY) MUST be prefixed with its table alias.
   Aliases:
   - fact_transaction→ft, fact_credit_details→fc, fact_product_subscription→fps, fact_performance→fp
   - dim_agency→da, dim_customer→dc, dim_time→dt, dim_product→dp, dim_segment→ds, dim_employee→de, dim_account→dac
4. JOIN VALIDATION: You are forbidden from using a column from a dimension table (e.g., 'zone', 'name', 'year') unless you have explicitly JOINED that table.
5. Only JOIN tables actually needed for the question.
6. Always use LEFT JOIN.
7. Default TOP 100 unless the question asks for aggregation.
8. Date filtering: ALWAYS join with dim_time to filter by year or month. 
   Use dt.year = 2024 or dt.month_name = 'January'. 
   Do NOT use YEAR(ft.date) or CAST(ft.date AS DATETIME) as it causes arithmetic overflow in Fabric.
9. Agency/Location filtering: ALWAYS join with dim_agency if the question mentions 'zone', 'region', or agency 'name'. 
   Use da.zone or da.name.
10. Return valid T-SQL only — no markdown, no backticks
11. SECURITY RULE: You are strictly forbidden from querying any tables other than those listed in the DATABASE SCHEMA above. 
   Never attempt to access 'users', 'sessions', or any other administrative tables.
   If a user asks for sensitive data, return a query that selects from 'dim_customer' but obfuscates sensitive fields.
"""
        if not self.has_provider():
            raise RuntimeError("No GPT provider configured. Set GITHUB_TOKEN and GPT_MODEL in backend/.env.")

        try:
            result = self._call_with_retry(
                self._get_client().chat.completions.create,
                max_retries=3,  # Keep 3 retries for SQL as it's critical
                model=self.gpt_model,
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": question},
                ],
                temperature=0.1,
            )
        except Exception as exc:
            if "Rate limit" in str(exc):
                raise RuntimeError("Amen Bank AI is currently experiencing high demand. Please try again in a few seconds.") from exc
            raise RuntimeError(f"GPT SQL generation failed: {exc}") from exc

        content = (result.choices[0].message.content or "").strip()
        if not content:
            raise RuntimeError("GPT SQL generation returned empty content")
        # Clean markdown if model wraps in backticks
        content = re.sub(r"^```sql\s*", "", content, flags=re.IGNORECASE)
        content = re.sub(r"```$", "", content).strip()
        return content

    @staticmethod
    def has_analytics_signal(question: str) -> bool:
        q = question.lower()
        tokens = [
            "show", "display", "list", "give me", "top", "bottom",
            "highest", "lowest", "trend", "chart", "kpi", "sql", "compare",
            "over time", "by year", "by month", "by quarter",
            "credit", "crédits", "transaction", "virement", "dépôt", "retrait",
            "compte", "account", "balance", "solde",
            "agence", "agency", "zone", "region",
            "client", "customer", "segment", "score", "revenu", "income",
            "produit", "product", "carte", "card", "assurance", "digital",
            "performance", "target", "objectif", "employé", "employee",
            "approbation", "approval", "refus", "rejection", "traitement",
            "risk", "risque", "taux", "rate", "montant", "amount",
            "dataset", "metric", "moyenne", "average", "total", "count",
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
        """
        Purely heuristic-based intent classification to save LLM calls
        and avoid rate limits.
        """
        if self.has_analytics_signal(question):
            return "analytics"
        return "small_talk"

    def build_small_talk_response(self, question: str) -> str:
        # We still use LLM for small talk if possible, but it's less critical
        # than analytics SQL generation.
        prompt = f"""
You are an Amen Bank Analytics Assistant.
You help banking analysts understand their data.
Respond in English only. Be concise and professional.
User: {question}
"""
        try:
            # Short timeout or no retry for small talk to keep it snappy
            text = self.call_llm_text(prompt)
            if text:
                return self._english_guard(text, "Hello! I am ready to help with your banking analytics questions.")
        except Exception:
            pass
        
        return "Hello. I am the Amen Bank Analytics Assistant. How can I help you with your data today?"

    def build_insight(self, question: str, data: List[Dict[str, Any]], chart_type: str, sql: str) -> str:
        if not data:
            return "No data returned for this request. Please refine the filters or metric."

        # Enhanced Local Insight Heuristic
        first_row = data[0]
        numeric_keys = [k for k, v in first_row.items() if isinstance(v, (int, float))]
        local_insight = ""
        
        if numeric_keys:
            metric_key = numeric_keys[0]
            values = [float(row.get(metric_key, 0) or 0) for row in data]
            total_value = sum(values)
            avg_value = total_value / max(len(values), 1)
            min_value = min(values)
            max_value = max(values)
            
            local_insight = (
                f"Data analysis shows an average {metric_key.replace('_', ' ')} of {avg_value:,.2f}, "
                f"with values ranging from {min_value:,.2f} to {max_value:,.2f} across {len(data)} items. "
            )
            
            if len(data) > 1:
                # Simple trend or comparison hint
                if values[-1] > values[0]:
                    local_insight += "There is an upward trend observed in the latest data points."
                elif values[-1] < values[0]:
                    local_insight += "There is a downward trend observed in the latest data points."
        else:
            local_insight = "The query returned results across multiple categories. Review the table or chart below for distribution details."

        if not self.has_provider():
            return local_insight

        prompt = f"""
You are a Senior Banking Analyst for Amen Bank Tunisia.
Language: English only. Be concise and strategic.
Return one concise insight paragraph (max 3 sentences). 

User question: {question}
Chart type: {chart_type}
Data sample (first 5): {data[:5]}
Local analysis: {local_insight}
"""
        try:
            # We use call_llm_text with max_retries=1 to fail fast if rate limited,
            # since we already have a good local_insight.
            text = self.call_llm_text(prompt, max_retries=1)
            if text:
                return self._english_guard(text, local_insight)
        except Exception:
            pass
            
        return local_insight
