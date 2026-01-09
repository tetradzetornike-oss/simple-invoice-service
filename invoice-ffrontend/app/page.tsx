"use client";

import { useState, useRef } from "react";

type InvoiceItem = {
  name: string;
  quantity: number;
  unit_price: number;
};

const getCurrencySymbol = (currency: string) => {
  switch (currency.toUpperCase()) {
    case "EUR":
      return "€";
    case "GBP":
      return "£";
    case "GEL":
      return "₾";
    case "USD":
    default:
      return "$";
  }
};

export default function HomePage() {
  const [invoiceNumber, setInvoiceNumber] = useState("INV-2025-001");
  const [companyName, setCompanyName] = useState("ZhukToys LLC");
  const [companyAddress, setCompanyAddress] = useState(
    "Tbilisi, Georgia\nNutsubidze 3"
  );
  const [clientName, setClientName] = useState("John Doe");
  const [clientAddress, setClientAddress] = useState("New York, USA");
  const [invoiceDate, setInvoiceDate] = useState("2025-12-04");
  const [dueDate, setDueDate] = useState("2025-12-14");
  const [taxPercent, setTaxPercent] = useState(18);
  const [note, setNote] = useState("Thank you for your purchase!");
  const [items, setItems] = useState<InvoiceItem[]>([
    { name: "Big Giraffe Plush", quantity: 2, unit_price: 35 },
    { name: "Elephant Plush", quantity: 1, unit_price: 45 },
  ]);

  // გადახდის დეტალები
  const [paymentDetails, setPaymentDetails] = useState(
    "Bank: Example Bank\nIBAN: GE00TB00000000000000\nSWIFT: EXAMPLETB"
  );

  // 🔹 ახალი ველები
  const [currency, setCurrency] = useState("USD");
  const [templateStyle, setTemplateStyle] = useState<"minimal" | "blue" | "classic">(
    "minimal"
  );

  const currencySymbol = getCurrencySymbol(currency);

  const [logoBase64, setLogoBase64] = useState<string | null>(null);
  const [stampBase64, setStampBase64] = useState<string | null>(null);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const stampInputRef = useRef<HTMLInputElement | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ---------------------------------
  // Derived totals (live panel)
  // ---------------------------------
  const subtotal = items.reduce(
    (sum, item) => sum + (item.quantity || 0) * (item.unit_price || 0),
    0
  );
  const taxRate = isNaN(taxPercent) ? 0 : taxPercent;
  const taxAmount = subtotal * (taxRate / 100);
  const total = subtotal + taxAmount;

  const handleItemChange = (
    index: number,
    field: keyof InvoiceItem,
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, i) =>
        i === index
          ? {
              ...item,
              [field]:
                field === "quantity" || field === "unit_price"
                  ? Number(value)
                  : value,
            }
          : item
      )
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, { name: "", quantity: 1, unit_price: 0 }]);
  };

  const removeItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const payload = {
        invoice_number: invoiceNumber,
        company_name: companyName,
        company_address: companyAddress,
        client_name: clientName,
        client_address: clientAddress,
        invoice_date: invoiceDate,
        due_date: dueDate || null,
        items,
        tax_percent: taxRate,
        note,
        payment_details: paymentDetails,
        currency,
        template_style: templateStyle,
        logo_base64: logoBase64,
        stamp_base64: stampBase64,
      };

      const res = await fetch("http://127.0.0.1:8099/api/invoices/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `invoice_${invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex justify-center p-6 bg-gradient-to-t from-sky-200 via-sky-50 to-white">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg p-6 space-y-6 border border-slate-200 text-slate-900">
        <h1 className="text-2xl font-bold text-slate-900">
          Simple Invoice Generator
        </h1>

        {error && (
          <div className="bg-red-100 text-red-700 px-3 py-2 rounded-md text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Invoice header */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Invoice Number
              </label>
              <input
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white placeholder:text-slate-400"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Invoice Date
              </label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Due Date
              </label>
              <input
                type="date"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Tax %
              </label>
              <input
                type="number"
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={taxPercent}
                onChange={(e) => setTaxPercent(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Currency & Template */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Currency
              </label>
              <select
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="GEL">GEL (₾)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Template
              </label>
              <select
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={templateStyle}
                onChange={(e) =>
                  setTemplateStyle(e.target.value as "minimal" | "blue" | "classic")
                }
              >
                <option value="minimal">Minimal</option>
                <option value="blue">Blue Accent</option>
                <option value="classic">Classic Black</option>
              </select>
            </div>
          </div>

          {/* Company / client */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Company Name
              </label>
              <input
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
              <label className="block text-sm font-semibold mt-2 mb-1 text-slate-800">
                Company Address
              </label>
              <textarea
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                rows={3}
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Client Name
              </label>
              <input
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
              />
              <label className="block text-sm font-semibold mt-2 mb-1 text-slate-800">
                Client Address
              </label>
              <textarea
                className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
                rows={3}
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
              />
            </div>
          </div>

          {/* Logo & Stamp upload */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Company Logo (optional)
              </label>

              <input
                ref={logoInputRef}
                id="logo-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    setLogoBase64(reader.result as string);
                  };
                  reader.readAsDataURL(file);
                }}
              />

              <div className="flex items-center gap-2 mt-1">
                <label
                  htmlFor="logo-upload"
                  className="text-xs px-3 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
                >
                  Upload logo
                </label>
                {logoBase64 && (
                  <button
                    type="button"
                    className="text-xs text-red-600"
                    onClick={() => {
                      setLogoBase64(null);
                      if (logoInputRef.current) {
                        logoInputRef.current.value = "";
                      }
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>

              {logoBase64 && (
                <img
                  src={logoBase64}
                  alt="Logo preview"
                  className="mt-2 h-16 object-contain border border-slate-200 rounded-md p-1"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold mb-1 text-slate-800">
                Company Stamp / Seal (optional)
              </label>

              <input
                ref={stampInputRef}
                id="stamp-upload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    setStampBase64(reader.result as string);
                  };
                  reader.readAsDataURL(file);
                }}
              />

              <div className="flex items-center gap-2 mt-1">
                <label
                  htmlFor="stamp-upload"
                  className="text-xs px-3 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800 cursor-pointer"
                >
                  Upload stamp
                </label>
                {stampBase64 && (
                  <button
                    type="button"
                    className="text-xs text-red-600"
                    onClick={() => {
                      setStampBase64(null);
                      if (stampInputRef.current) {
                        stampInputRef.current.value = "";
                      }
                    }}
                  >
                    Remove
                  </button>
                )}
              </div>

              {stampBase64 && (
                <img
                  src={stampBase64}
                  alt="Stamp preview"
                  className="mt-2 h-16 object-contain border border-slate-200 rounded-md p-1"
                />
              )}
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-sm font-semibold text-slate-900">Items</h2>
              <button
                type="button"
                onClick={addItem}
                className="text-xs px-3 py-1 rounded-md border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800"
              >
                + Add item
              </button>
            </div>

            {/* column headers */}
            <div className="grid grid-cols-12 gap-2 text-xs font-semibold text-slate-600 mb-1 px-1">
              <span className="col-span-5">Item name</span>
              <span className="col-span-2">Quantity</span>
              <span className="col-span-3">Price</span>
              <span className="col-span-2"></span>
            </div>

            <div className="space-y-2">
              {items.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 gap-2 items-center"
                >
                  <input
                    className="col-span-5 border border-slate-300 rounded-md px-2 py-1 text-sm text-slate-900 bg-white"
                    placeholder="Item name"
                    value={item.name}
                    onChange={(e) =>
                      handleItemChange(index, "name", e.target.value)
                    }
                  />
                  <input
                    type="number"
                    className="col-span-2 border border-slate-300 rounded-md px-2 py-1 text-sm text-slate-900 bg-white"
                    placeholder="1"
                    value={item.quantity}
                    onChange={(e) =>
                      handleItemChange(index, "quantity", e.target.value)
                    }
                  />
                  <input
                    type="number"
                    className="col-span-3 border border-slate-300 rounded-md px-2 py-1 text-sm text-slate-900 bg-white"
                    placeholder="0"
                    value={item.unit_price}
                    onChange={(e) =>
                      handleItemChange(index, "unit_price", e.target.value)
                    }
                  />
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="col-span-2 text-xs text-red-600"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            {/* Live totals card */}
            <div className="mt-4 flex justify-end">
              <div className="w-full md:w-64 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-sm space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-600">Subtotal:</span>
                  <span className="font-medium">
                    {currencySymbol}
                    {subtotal.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    Tax ({taxRate || 0}%):
                  </span>
                  <span className="font-medium">
                    {currencySymbol}
                    {taxAmount.toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-1 mt-1">
                  <span className="font-semibold text-slate-800">Total:</span>
                  <span className="font-semibold">
                    {currencySymbol}
                    {total.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Payment details */}
          <div>
            <label className="block text-sm font-semibold mb-1 text-slate-800">
              Payment Details (bank / IBAN)
            </label>
            <textarea
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
              rows={3}
              value={paymentDetails}
              onChange={(e) => setPaymentDetails(e.target.value)}
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-semibold mb-1 text-slate-800">
              Note
            </label>
            <textarea
              className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 bg-white"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-md bg-black text-white text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Generating..." : "Generate PDF Invoice"}
          </button>
        </form>
      </div>
    </main>
  );
}
