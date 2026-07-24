import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

class SpeechTranscriber:
    def __init__(self, **kwargs):
        self.api_key = os.getenv("GROQ_API_KEY")
        if not self.api_key:
            print("WARNING: GROQ_API_KEY not found in environment variables.")
            
        self.client = Groq(api_key=self.api_key)
        # Using Groq's insanely fast Whisper model instead of local execution
        # This prevents the need for FFmpeg installations on Windows!
        self.model = "whisper-large-v3"

    def transcribe_audio_file(self, audio_path):
        """
        Transcribes an audio file into text using Groq's API.
        """
        if not os.path.exists(audio_path):
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
            
        print(f"Transcribing {audio_path} via Groq...")
        try:
            with open(audio_path, "rb") as file:
                transcription = self.client.audio.transcriptions.create(
                    file=(os.path.basename(audio_path), file.read()),
                    model=self.model,
                )
            return transcription.text
        except Exception as e:
            print(f"Groq Transcription Error: {e}")
            raise Exception(f"Failed to transcribe audio via Groq: {e}")

if __name__ == "__main__":
    pass
