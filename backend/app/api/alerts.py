from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from backend.app.core.database import get_db

router = APIRouter()

@router.get("/")
async def get_alerts(db: Session = Depends(get_db)):
    """
    Fetches all alerts from the database, ordered by the most recent first.
    """
    try:
        # Fetch alerts
        result = db.execute(text("SELECT id, type, severity, description, timestamp, image_path, is_resolved, latitude, longitude FROM alerts ORDER BY timestamp DESC"))
        alerts = []
        for row in result:
            alerts.append({
                "id": row[0],
                "type": row[1],
                "severity": row[2],
                "description": row[3],
                "timestamp": str(row[4]),
                "image_path": row[5],
                "is_resolved": row[6],
                "latitude": row[7],
                "longitude": row[8]
            })
        return alerts
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/{alert_id}")
async def delete_alert(alert_id: int, db: Session = Depends(get_db)):
    """
    Deletes an alert from the database and removes its associated image file.
    """
    try:
        # First fetch the image_path
        result = db.execute(text("SELECT image_path FROM alerts WHERE id = :id"), {"id": alert_id})
        row = result.fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Alert not found")
            
        image_path = row[0]
        
        # Delete from database
        db.execute(text("DELETE FROM alerts WHERE id = :id"), {"id": alert_id})
        db.commit()
        
        # Delete file if it exists
        import os
        if image_path and os.path.exists(image_path):
            try:
                os.remove(image_path)
            except Exception as e:
                print(f"Failed to delete image file {image_path}: {e}")
                
        return {"status": "success", "message": f"Alert {alert_id} deleted"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(e))
