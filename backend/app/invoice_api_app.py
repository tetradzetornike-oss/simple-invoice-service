from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import io

from .schemas_invoice import InvoiceCreate
from .pdf_engine_invoice import build_invoice_pdf


invoice_app = FastAPI(
    title="Simple Invoice Service",
    description="ინვოისების PDF გენერატორი (Simple Invoice Generator)",
    version="0.1.0",
)

# CORS პარამეტრები – რომ frontend-მა localhost:3000-იდან მოიხმაროს API
origins = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
]

invoice_app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@invoice_app.get("/health")
async def health_check():
    return {"status": "ok"}


@invoice_app.post("/api/invoices/generate")
async def generate_invoice(invoice: InvoiceCreate):
    try:
        pdf_bytes = build_invoice_pdf(invoice)
    except Exception as e:
        # ლოგირება შეგიძლია შემდეგ ეტაპზე დაამატო
        raise HTTPException(
            status_code=500,
            detail=f"Failed to generate invoice PDF: {e}",
        )

    file_name = f"invoice_{invoice.invoice_number}.pdf"
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{file_name}"'},
    )
