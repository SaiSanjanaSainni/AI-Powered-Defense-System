from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from ai_module.yolo.detect import generate_video_stream

router = APIRouter()

@router.get("/video_feed")
async def video_feed():
    """
    Returns the live video feed processed by YOLO.
    The frontend can display this directly using an <img src="..." /> tag.
    """
    return StreamingResponse(
        generate_video_stream(), 
        media_type="multipart/x-mixed-replace; boundary=frame"
    )
