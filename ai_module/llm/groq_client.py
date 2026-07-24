import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class LlamaIncidentReporter:
    def __init__(self):
        self.api_key = os.getenv("GROQ_API_KEY")
        if not self.api_key:
            print("WARNING: GROQ_API_KEY not found in environment variables.")
        
        self.client = Groq(api_key=self.api_key)
        self.model = "llama-3.3-70b-versatile" # Ensure this model name is correct per Groq API docs

    def generate_incident_report(self, transcription_text):
        """
        Takes raw transcribed text and uses Llama 3 to generate a structured incident report.
        """
        prompt = f"""
You are an expert defense and security analyst. Extract the key details from the following verbal incident report transcription and format it into a structured report.

Transcription:
"{transcription_text}"

Please provide the output in JSON format with the following keys:
- "title": A short, concise title for the incident.
- "severity": "Low", "Medium", "High", or "Critical".
- "summary": A brief summary of what happened.
- "entities": A list of entities mentioned (e.g., "1 suspicious vehicle", "2 individuals").
- "location_name": The specific name of the location mentioned (e.g., "India Gate", "Sector 4"). If no location is mentioned, return null.
- "recommended_action": What immediate action should security personnel take?
"""
        try:
            response = self.client.chat.completions.create(
                messages=[
                    {"role": "system", "content": "You output JSON only."},
                    {"role": "user", "content": prompt}
                ],
                model=self.model,
                response_format={"type": "json_object"}
            )
            return response.choices[0].message.content
        except Exception as e:
            return f"{{\"error\": \"Failed to generate report: {str(e)}\"}}"

if __name__ == "__main__":
    # Example usage:
    reporter = LlamaIncidentReporter()
    sample_text = "I see a black van parked near the north gate. Two individuals just got out and are walking towards the restricted perimeter."
    report = reporter.generate_incident_report(sample_text)
    print(report)
