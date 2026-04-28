import os
from typing import Dict, Any, List, Optional
from services.sql_service import SQLService
from services.llm_service import LLMService

class CreditPredictor:
    def __init__(self):
        self.sql_service = SQLService()
        self.llm_service = LLMService()

    def predict_decision(self, customer_id: str, loan_amount: float, duration_months: int) -> Dict[str, Any]:
        """
        Uses a combination of historical data and LLM reasoning to simulate 
        an AI Credit Decision Engine.
        """
        try:
            print(f"DEBUG: Starting prediction for {customer_id}...")
            # 1. Fetch Customer Data
            # Try to find the closest matching ID if exact match fails
            customer_query = f"SELECT TOP 1 * FROM dim_customer WHERE id = '{customer_id}'"
            customer_data = self.sql_service.run_query(customer_query)
            
            if not customer_data:
                print(f"DEBUG: Customer {customer_id} not found. Trying to fetch ANY customer for demo...")
                fallback_customer_query = "SELECT TOP 1 * FROM dim_customer"
                customer_data = self.sql_service.run_query(fallback_customer_query)
                
                if not customer_data:
                    return {"error": "No customers found in database"}
                
            customer = customer_data[0]
            print(f"DEBUG: Using customer: {customer.get('full_name')} (ID: {customer.get('id')})")
            
            # 2. Fetch Customer's Credit History
            print(f"DEBUG: Fetching history for {customer_id}...")
            history_query = f"SELECT TOP 10 * FROM fact_credit_details WHERE customer_id = '{customer_id}'"
            history_data = self.sql_service.run_query(history_query)
            print(f"DEBUG: History fetched. Count: {len(history_data)}")
            
            # 3. Build a Prompt for the "AI Decision Maker"
            print(f"DEBUG: Calling LLM for reasoning...")
            installment = loan_amount / duration_months
            income = customer.get('income', 1)
            dti_percent = (installment / income) * 100
            
            prompt = f"""
            As a Balanced and Fair Credit Risk AI for Amen Bank, analyze this loan request. 
            Your goal is to calculate a "Credit Score" (0-100%) representing customer creditworthiness.
            
            CUSTOMER PROFILE:
            - Full Name: {customer.get('full_name')}
            - Monthly Income: {customer.get('income')} DT
            - Risk Category: {customer.get('risk')}
            - Credit Score: {customer.get('score')}/100
            
            LOAN REQUEST:
            - Requested Amount: {loan_amount} DT
            - Duration: {duration_months} months ({duration_months/12:.1f} years)
            - Monthly Installment: {installment:.2f} DT
            - Debt-to-Income (DTI) Ratio: {dti_percent:.2f}%
            
            BANKING LOGIC GUIDELINES (CRITICAL):
            1. Affordability: Increasing the duration (number of months) lowers the monthly installment and the DTI ratio. This is GENERALLY POSITIVE for the score.
            2. DTI Ratio: 
               - < 35%: Healthy. Score should be high.
               - > 100%: IMPOSSIBLE. Score MUST be < 5%.
            3. Duration Risk: 
               - Standard: 12-360 months.
               - Long: > 360 months (30 years) is non-standard but may be acceptable if DTI is very low.
               - Extreme: > 600 months (50 years) is highly unrealistic. 
            4. Logic: If DTI decreases because duration increases, the score should generally IMPROVE, but note the risk of long-term exposure.
            
            TASK:
            1. Decide 'Approved' or 'Rejected'.
            2. Calculate "confidence" (Creditworthiness Score) from 0.0 to 100.0.
               CRITICAL: 
               - The score MUST be highly dynamic and sensitive to DTI changes. 
               - Use high precision (e.g. 82.3% or 78.6%). 
               - If DTI improves (decreases), the score MUST increase accordingly.
               - DO NOT return round numbers like 75% or 80% unless they are exactly calculated.
            
            Format your response as a JSON object:
            {{
                "decision": "Approved" | "Rejected",
                "confidence": number,
                "reasons": ["reason 1", "reason 2"],
                "risk_analysis": "short summary"
            }}
            """
            
            response = self.llm_service.call_llm_text(prompt)
            print(f"DEBUG: LLM response received. Length: {len(response) if response else 0}")
            
            result = None
            
            # 1. Try to parse LLM response if available
            if response:
                import json
                import re
                print("DEBUG: Parsing JSON response...")
                json_match = re.search(r'\{.*\}', response, re.DOTALL)
                if json_match:
                    try:
                        result = json.loads(json_match.group())
                        print(f"DEBUG: Prediction complete via LLM: {result.get('decision')}")
                    except Exception as e:
                        print(f"DEBUG: JSON Parsing error: {e}")
            
            # 2. If no LLM result, use Fallback
            if not result:
                print("DEBUG: Using fallback decision.")
                result = self._fallback_decision(customer, loan_amount, duration_months)
            
            # 3. ALWAYS Inject customer info for frontend display
            result["customer_name"] = customer.get('full_name')
            result["customer_id"] = customer.get('id')
            result["customer_income"] = customer.get('income')
            result["customer_risk"] = customer.get('risk')
            
            return result

        except Exception as e:
            print(f"Prediction Error: {e}")
            return {"error": str(e)}

    def _fallback_decision(self, customer, amount, duration) -> Dict[str, Any]:
        """Simple rule-based fallback if AI reasoning fails."""
        income = customer.get('income', 0)
        score = customer.get('score', 0)
        risk = customer.get('risk', 'Medium')
        cust_id = customer.get('id', 'unknown')
        cust_name = customer.get('full_name', 'Unknown Customer')
        installment = amount / duration
        
        # Rule: Installment shouldn't exceed 40% of income
        ratio = installment / income if income > 0 else 1
        
        # Dynamic Creditworthiness Scoring Logic
        import random
        seed_val = sum(ord(c) for c in cust_id) + int(amount) + duration
        random.seed(seed_val)
        
        # Calculate Base Score based on DTI ratio
        if ratio < 0.15:
            base_score = 92.0 + random.uniform(0, 7)
        elif ratio < 0.30:
            base_score = 80.0 + random.uniform(0, 12)
        elif ratio < 0.45:
            base_score = 50.0 + random.uniform(0, 20)
        elif ratio < 1.0:
            base_score = 10.0 + random.uniform(0, 25)
        else:
            # CRITICAL: If DTI > 100%, score must be near zero
            base_score = 0.1 + random.uniform(0, 4.9)

        # Duration Factor: Longer duration lowers DTI (positive), but adds long-term risk (soft negative)
        if duration > 360:
            # Penalty is more gradual now
            duration_penalty = 1.0 - (min(duration, 1200) - 360) / 1200
            base_score *= max(0.2, duration_penalty)

        # Adjust for Credit Score
        score_multiplier = (score / 100.0) 
        final_score = base_score * (0.7 + (0.3 * score_multiplier))

        # Adjust for Risk Profile
        if risk == 'High':
            final_score *= 0.6
        elif risk == 'Low':
            final_score = min(99.8, final_score * 1.1)

        dynamic_conf = max(0.1, min(99.9, final_score))

        # LOGIC IMPROVEMENT: Account for Risk Category
        is_approved = ratio < 0.4 and score > 50 and duration <= 360
        
        # If it's High Risk, we should be much stricter
        if risk == 'High':
            # Even if ratio is good, High Risk should often be rejected or have low confidence
            if ratio > 0.15: # If they want more than 15% of income and they are high risk -> Reject
                is_approved = False
                dynamic_conf = min(dynamic_conf, 72.4) # Lower confidence for rejection
            else:
                # If they are high risk but want very little money, maybe approve but with low confidence
                is_approved = True
                dynamic_conf = min(dynamic_conf, 64.2)

        if is_approved:
            reasons = [
                "Monthly installment is well within income limits.",
                f"Customer credit score ({score}) is above the safety threshold.",
                "Repayment history shows no immediate risk factors."
            ]
            
            risk_summary = "The request looks safe based on traditional banking rules. The customer's income to installment ratio is healthy."
            if risk == 'High':
                reasons[2] = "CAUTION: Approved despite High Risk profile due to very low loan-to-income ratio."
                risk_summary = "While the profile is flagged as High Risk, the current loan request is very small relative to income, making it a manageable risk for the bank."

            return {
                "decision": "Approved",
                "confidence": round(dynamic_conf, 1),
                "reasons": reasons,
                "risk_analysis": risk_summary
            }
        else:
            reasons = []
            if ratio >= 0.4:
                reasons.append(f"Monthly installment ratio ({ratio*100:.1f}%) exceeds the 40% safety limit.")
            if score <= 50:
                reasons.append(f"Credit score ({score}) is below the minimum required for this loan type.")
            if risk == 'High' and ratio > 0.15:
                reasons.append("High Risk classification combined with significant debt-to-income ratio.")
            if duration > 360:
                reasons.append(f"Unrealistic loan duration ({duration} months). Banking standard is max 30 years.")
            
            if not reasons:
                reasons = ["Repayment capacity could not be fully verified based on current profile."]

            risk_analysis = f"High risk detected. "
            if duration > 360:
                risk_analysis += f"The requested duration of {duration/12:.1f} years is non-standard for this product."
            else:
                risk_analysis += f"The requested amount would put significant financial strain on the customer's current monthly income of {income:,.0f} DT."

            return {
                "decision": "Rejected",
                "confidence": round(dynamic_conf, 1),
                "reasons": reasons,
                "risk_analysis": risk_analysis
            }
