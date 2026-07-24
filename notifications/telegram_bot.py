import os
import requests
from dotenv import load_dotenv

load_dotenv()

class TelegramNotifier:
    def __init__(self):
        self.bot_token = os.getenv("TELEGRAM_BOT_TOKEN")
        self.chat_id = os.getenv("TELEGRAM_CHAT_ID")
        self.api_url = f"https://api.telegram.org/bot{self.bot_token}/sendMessage"

    def send_alert(self, message):
        """
        Sends an immediate text alert to the configured Telegram chat.
        """
        if not self.bot_token or not self.chat_id:
            print("Telegram credentials not configured. Skipping alert.")
            return False
            
        payload = {
            "chat_id": self.chat_id,
            "text": message,
            "parse_mode": "Markdown"
        }
        
        try:
            response = requests.post(self.api_url, json=payload)
            response.raise_for_status()
            print("Telegram alert sent successfully.")
            return True
        except Exception as e:
            print(f"Failed to send Telegram alert: {str(e)}")
            return False

if __name__ == "__main__":
    # Example usage
    notifier = TelegramNotifier()
    # notifier.send_alert("🚨 *CRITICAL ALERT* 🚨\nUnauthorized personnel detected in Sector 7G.")
    pass
