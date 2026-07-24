import cv2
import time
import os
import requests
from datetime import datetime
from dotenv import load_dotenv
from ultralytics import YOLO
from backend.app.core.database import SessionLocal
from sqlalchemy import text

# Load environment variables
load_dotenv()

class ThreatDetector:
    def __init__(self, model_path="yolov8s-world.pt"):
        # Load the YOLO-World model for open-vocabulary detection
        self.model = YOLO(model_path)
        
        # Define exact objects to look for using natural language. Added synonyms for better detection.
        custom_classes = ["person", "knife", "kitchen knife", "pocket knife", "blade", "weapon", "gun", "backpack", "mobile phone"]
        self.model.set_classes(custom_classes)
        
    def analyze_frame(self, frame):
        """
        Analyzes a single frame for potential threats or persons of interest.
        Returns the annotated frame and a list of detections.
        """
        # Lowered confidence threshold to 0.15 to better detect smaller objects like knives
        results = self.model(frame, verbose=False, conf=0.15)
        annotated_frame = results[0].plot()
        
        detections = []
        for r in results:
            boxes = r.boxes
            for box in boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                class_name = self.model.names[cls_id]
                detections.append({"class": class_name, "confidence": conf})
                
        return annotated_frame, detections

def send_discord_alert(webhook_url, message, image_path):
    """Sends an alert message and image to a Discord Webhook."""
    if not webhook_url:
        return
    try:
        with open(image_path, "rb") as f:
            # @everyone will ping all users in the channel, sending a push notification to their phones.
            # "tts": True will make Discord read the message out loud.
            payload = {
                "content": f"@everyone {message}",
                "tts": True
            }
            files = {"file": f}
            response = requests.post(webhook_url, data=payload, files=files, timeout=5)
            if response.status_code not in [200, 204]:
                print(f"Failed to send Discord alert: {response.status_code} {response.text}")
            else:
                print("Discord alert sent successfully!")
    except Exception as e:
        print(f"Error sending Discord alert: {e}")

def generate_video_stream():
    """Generator function that yields JPEG encoded frames from the webcam."""
    detector = ThreatDetector()
    cap = cv2.VideoCapture(0)
    
    if not cap.isOpened():
        print("Error: Could not open webcam.")
        return
        
    last_alert_time = {}
    THREAT_CLASSES = ["knife", "kitchen knife", "pocket knife", "blade", "weapon", "gun"]
    ALERT_COOLDOWN = 60  # seconds
    
    # Ensure uploads directory exists
    alerts_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../uploads/alerts"))
    if not os.path.exists(alerts_dir):
        os.makedirs(alerts_dir, exist_ok=True)
        
    # Fetch camera's physical location once on startup via IP Geolocation, or .env override
    cam_lat, cam_lng = None, None
    env_lat = os.getenv("LATITUDE")
    env_lng = os.getenv("LONGITUDE")
    if env_lat and env_lng:
        try:
            cam_lat = float(env_lat)
            cam_lng = float(env_lng)
            print(f"Camera physical location loaded from .env: {cam_lat}, {cam_lng}")
        except ValueError:
            pass
            
    if cam_lat is None or cam_lng is None:
        try:
            import requests
            resp = requests.get("http://ip-api.com/json/", timeout=3)
            if resp.status_code == 200:
                data = resp.json()
                cam_lat = data.get("lat")
                cam_lng = data.get("lon")
                print(f"Camera physical location established via IP: {cam_lat}, {cam_lng}")
        except Exception as e:
            print(f"Could not establish physical location: {e}")
        
    try:
        while True:
            ret, frame = cap.read()
            if not ret:
                break
                
            annotated_frame, detections = detector.analyze_frame(frame)
            
            # Process detections for alerts
            current_time = time.time()
            for det in detections:
                class_name = det["class"]
                if class_name in THREAT_CLASSES:
                    last_time = last_alert_time.get(class_name, 0)
                    if current_time - last_time > ALERT_COOLDOWN:
                        # 1. Save image
                        timestamp_str = datetime.now().strftime("%Y%m%d_%H%M%S")
                        img_filename = f"alert_{class_name}_{timestamp_str}.jpg"
                        img_path = os.path.join(alerts_dir, img_filename)
                        cv2.imwrite(img_path, annotated_frame)
                        
                        # 2. Insert into DB
                        db = SessionLocal()
                        try:
                            db.execute(
                                text("INSERT INTO alerts (type, severity, description, image_path, latitude, longitude) VALUES (:type, :severity, :desc, :img_path, :lat, :lng)"),
                                {
                                    "type": "Object Detection",
                                    "severity": "Critical" if class_name == "gun" else "High",
                                    "desc": f"Detected {class_name} with {det['confidence']:.2f} confidence.",
                                    "img_path": img_path,
                                    "lat": cam_lat,
                                    "lng": cam_lng
                                }
                            )
                            db.commit()
                            print(f"Recorded alert for {class_name}!")
                        except Exception as e:
                            print(f"Error saving alert to DB: {e}")
                            db.rollback()
                        finally:
                            db.close()
                            
                        # 3. Send Discord Alert
                        webhook_url = os.getenv("DISCORD_WEBHOOK_URL")
                        if webhook_url:
                            msg = f"🚨 **ALERT! Threat Detected!** 🚨\n**Type:** {class_name}\n**Confidence:** {det['confidence']:.2f}"
                            if cam_lat and cam_lng:
                                msg += f"\n**Location:** https://www.google.com/maps?q={cam_lat},{cam_lng}"
                            
                            send_discord_alert(webhook_url, msg, img_path)
                            
                        # Update cooldown
                        last_alert_time[class_name] = current_time
            
            # Encode frame as JPEG
            ret, buffer = cv2.imencode('.jpg', annotated_frame)
            if not ret:
                continue
                
            frame_bytes = buffer.tobytes()
            # Yield frame in multipart/x-mixed-replace format (MJPEG)
            yield (b'--frame\r\n'
                   b'Content-Type: image/jpeg\r\n\r\n' + frame_bytes + b'\r\n')
    finally:
        cap.release()

if __name__ == "__main__":
    print("This module is now configured for video streaming via FastAPI.")
