from typing import List, Optional
from pydantic import BaseModel, Field
from datetime import date


class InvoiceItem(BaseModel):
    name: str = Field(..., description="პროდუქტის ან მომსახურების დასახელება")
    quantity: float = Field(..., gt=0, description="რამდენობა")
    unit_price: float = Field(..., gt=0, description="ერთეულის ფასი")


class InvoiceCreate(BaseModel):
    invoice_number: str = Field(..., description="ინვოისის ნომერი, напр: INV-00123")
    company_name: str = Field(..., description="გაცემის კომპანიის სახელი")
    company_address: Optional[str] = Field(None, description="კომპანიის მისამართი")
    client_name: str = Field(..., description="კლიენტის სახელი/კომპანია")
    client_address: Optional[str] = Field(None, description="კლიენტის მისამართი")
    invoice_date: date = Field(..., description="ინვოისის თარიღი")
    due_date: Optional[date] = Field(None, description="გადახდის ბოლო ვადა")
    items: List[InvoiceItem] = Field(..., min_items=1, description="ინვოისის სტრიქონები")
    tax_percent: float = Field(0, ge=0, le=100, description="დღგ ან სხვა გადასახადის %")
    note: Optional[str] = Field(None, description="დამატებითი შენიშვნა ინვოისზე")

    # გადახდის რეკვიზიტები (ანგარიში, ბანკი, PayPal და ა.შ.)
    payment_details: Optional[str] = Field(
        None,
        description="გადახდის დეტალები (ბანკი, ანგარიშის ნომერი, SWIFT და ა.შ.)",
    )

    # ვალუტა (Frontend-ის select-იდან)
    currency: str = Field(
        "USD",
        description="ვალუტა, напр: USD, EUR, GBP, GEL",
    )

    # Template style – PDF-ის ვიზუალური თემა
    template_style: str = Field(
        "minimal",
        description="Template style: minimal, blue, classic",
    )

    # OPTIONAL logo / stamp images (Base64-encoded data URLs)
    logo_base64: Optional[str] = Field(
        None,
        description="კომპანიის ლოგო (base64 data URL, optional)",
    )
    stamp_base64: Optional[str] = Field(
        None,
        description="ბეჭედი / Signature seal (base64 data URL, optional)",
    )
