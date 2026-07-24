import os
import tempfile
import json
from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
from sqlalchemy import text

from ai_module.whisper.speech_to_text import SpeechTranscriber
from ai_module.llm.groq_client import LlamaIncidentReporter
from backend.app.core.database import get_db
from reports.pdf_generator import PDFReportGenerator

router = APIRouter()

# Initialize AI modules lazily or globally
# For simplicity, we initialize them globally here
transcriber = SpeechTranscriber(model_size="base")
reporter = LlamaIncidentReporter()
pdf_gen = PDFReportGenerator()

@router.post("/voice-report")
async def create_voice_report(audio_file: UploadFile = File(...), db: Session = Depends(get_db)):
    """
    Accepts an audio file upload, transcribes it, and generates a structured incident report.
    """
    # 1. Save uploaded audio to a permanent uploads directory
    uploads_dir = os.path.join(os.path.dirname(__file__), "../../../uploads/audio")
    if not os.path.exists(uploads_dir):
        os.makedirs(uploads_dir)
        
    audio_path = os.path.join(uploads_dir, audio_file.filename)
    
    try:
        with open(audio_path, "wb") as f:
            content = await audio_file.read()
            f.write(content)
            
        # 2. Transcribe Audio
        print("Transcribing audio...")
        transcription_text = transcriber.transcribe_audio_file(audio_path)
        print(f"Transcription: {transcription_text}")
        
        # 3. Generate Report
        print("Generating AI report...")
        report_json_str = reporter.generate_incident_report(transcription_text)
        
        # Parse the JSON and save to the database
        try:
            report_data = json.loads(report_json_str)
        except json.JSONDecodeError:
            report_data = {"error": "Failed to parse LLM output", "raw_text": report_json_str}
            
        if "error" not in report_data:
            try:
                title = report_data.get("title", "Voice Incident Report")
                description = report_data.get("summary", report_json_str)
                location_name = report_data.get("location_name")
                
                lat, lng = None, None
                if location_name:
                    import requests
                    try:
                        headers = {'User-Agent': 'AI-Defense-System/1.0'}
                        resp = requests.get(f"https://nominatim.openstreetmap.org/search", params={'q': location_name, 'format': 'json', 'limit': 1}, headers=headers)
                        if resp.ok and len(resp.json()) > 0:
                            lat = float(resp.json()[0]['lat'])
                            lng = float(resp.json()[0]['lon'])
                            print(f"Geocoded '{location_name}' to {lat}, {lng}")
                    except Exception as geo_err:
                        print(f"Geocoding failed: {geo_err}")

                # Insert incident
                result = db.execute(
                    text("INSERT INTO incidents (title, description, status, latitude, longitude) VALUES (:title, :description, 'open', :lat, :lng) RETURNING id"),
                    {"title": title, "description": description, "lat": lat, "lng": lng}
                )
                incident_id = result.scalar()
                db.commit()
                
                # Save full report
                if incident_id:
                    # Generate PDF Report
                    pdf_data = {
                        "id": f"INC-{incident_id}",
                        "title": title,
                        "severity": report_data.get("severity", "Medium"),
                        "summary": report_data.get("summary", ""),
                        "recommended_action": report_data.get("recommended_action", "")
                    }
                    pdf_path = pdf_gen.generate_incident_report(pdf_data)
                    
                    db.execute(
                        text("INSERT INTO reports (incident_id, content, generated_by, pdf_path, audio_path) VALUES (:incident_id, :content, 'AI System', :pdf_path, :audio_path)"),
                        {"incident_id": incident_id, "content": report_json_str, "pdf_path": pdf_path, "audio_path": audio_path}
                    )
                    db.commit()
            except Exception as db_err:
                db.rollback()
                print(f"Database error: {db_err}")
            
        return {
            "status": "success",
            "transcription": transcription_text,
            "report": report_data
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        # We no longer delete the file because it is permanently stored in the database.
        pass

@router.get("/")
async def get_recent_incidents(db: Session = Depends(get_db)):
    """
    Fetches the 5 most recent incidents from the database.
    """
    try:
        result = db.execute(text("""
            SELECT i.id, i.title, i.status, i.created_at, r.pdf_path, i.latitude, i.longitude
            FROM incidents i 
            LEFT JOIN reports r ON i.id = r.incident_id 
            ORDER BY i.created_at DESC 
            LIMIT 50
        """))
        incidents = []
        for row in result:
            incidents.append({
                "id": row[0],
                "title": row[1],
                "status": row[2],
                "created_at": str(row[3]),
                "pdf_path": row[4],
                "latitude": row[5],
                "longitude": row[6]
            })
        return incidents
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{incident_id}")
async def delete_incident(incident_id: int, db: Session = Depends(get_db)):
    """
    Deletes an incident from the database and removes its associated PDF and Audio files.
    """
    try:
        # First fetch the report to get file paths
        result = db.execute(text("SELECT pdf_path, audio_path FROM reports WHERE incident_id = :id"), {"id": incident_id})
        row = result.fetchone()
        
        # Delete from database
        db.execute(text("DELETE FROM reports WHERE incident_id = :id"), {"id": incident_id})
        db.execute(text("DELETE FROM incidents WHERE id = :id"), {"id": incident_id})
        db.commit()
        
        # Delete files if they exist
        if row:
            pdf_path, audio_path = row
            if pdf_path and os.path.exists(pdf_path):
                try:
                    os.remove(pdf_path)
                except Exception as e:
                    print(f"Failed to delete pdf file {pdf_path}: {e}")
                    
            if audio_path and os.path.exists(audio_path):
                try:
                    os.remove(audio_path)
                except Exception as e:
                    print(f"Failed to delete audio file {audio_path}: {e}")
                    
        return {"status": "success", "message": f"Incident {incident_id} deleted"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
