from reportlab.lib.pagesizes import letter
from reportlab.pdfgen import canvas
import os
import time

class PDFReportGenerator:
    def __init__(self, output_dir="generated_reports"):
        self.output_dir = output_dir
        if not os.path.exists(self.output_dir):
            os.makedirs(self.output_dir)

    def generate_incident_report(self, incident_data):
        """
        Generates a PDF report for a given incident.
        """
        timestamp = time.strftime("%Y%m%d-%H%M%S")
        filename = f"Incident_Report_{incident_data.get('id', timestamp)}.pdf"
        filepath = os.path.join(self.output_dir, filename)
        
        c = canvas.Canvas(filepath, pagesize=letter)
        c.setFont("Helvetica-Bold", 16)
        c.drawString(50, 750, "DEFENSE SYSTEM INCIDENT REPORT")
        
        c.setFont("Helvetica", 12)
        c.drawString(50, 710, f"Incident ID: {incident_data.get('id', 'N/A')}")
        c.drawString(50, 690, f"Title: {incident_data.get('title', 'N/A')}")
        c.drawString(50, 670, f"Severity: {incident_data.get('severity', 'N/A')}")
        c.drawString(50, 650, f"Date: {incident_data.get('date', time.strftime('%Y-%m-%d %H:%M:%S'))}")
        
        c.drawString(50, 610, "Summary:")
        
        # Simple text wrapping for summary
        textobject = c.beginText()
        textobject.setTextOrigin(50, 590)
        textobject.setFont("Helvetica", 11)
        
        summary = incident_data.get('summary', 'No summary provided.')
        # Basic word wrap logic
        words = summary.split()
        line = ""
        for word in words:
            if len(line + word) > 80:
                textobject.textLine(line)
                line = word + " "
            else:
                line += word + " "
        textobject.textLine(line)
        
        c.drawText(textobject)
        
        c.setFont("Helvetica-Bold", 12)
        c.drawString(50, 450, "Recommended Action:")
        c.setFont("Helvetica", 11)
        c.drawString(50, 430, incident_data.get('recommended_action', 'N/A'))
        
        c.save()
        print(f"Report generated: {filepath}")
        return filepath

if __name__ == "__main__":
    # Example usage
    generator = PDFReportGenerator()
    sample_data = {
        "id": "INC-001",
        "title": "Unauthorized Vehicle at North Gate",
        "severity": "Medium",
        "summary": "A black van was detected loitering near the north gate. Two individuals exited the vehicle and approached the perimeter fence before returning to the vehicle.",
        "recommended_action": "Dispatch patrol unit to North Gate for investigation and verify perimeter integrity."
    }
    # generator.generate_incident_report(sample_data)
    pass
