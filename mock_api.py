#!/usr/bin/env python3
"""Mock API Apps Script untuk menguji dashboard admin secara lokal.

Menyimulasikan endpoint yang dipakai admin/index.html + views.js:
adminLogin, getDashboard, getBookings, getBooking, recordPayment,
getCustomers, getBoats, getFinancialReport, getExpenses, getReviews,
getInquiries, getSettings, getBlogPosts.
Jalankan: python3 scripts/mock_api.py  (port 8044)
"""
import json
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

TOKEN = "mock-token-123"
PW = "admin123"

BOOKINGS = [{
    "Booking ID": "KST-20261212-001", "Tanggal Pesan": "2026-12-12 09:15", "Tanggal Trip": "2026-12-20",
    "Paket": "One Day Trip Komodo · Speedboat Luxury", "Paket Slug": "one-day-trip-komodo",
    "Jumlah Peserta": 3, "Harga per Orang": 1200000, "Total Harga": 3600000, "DP": 1080000,
    "Pembayaran Diterima": 1080000, "Sisa Pembayaran": 2520000,
    "Status Booking": "Dikonfirmasi", "Status Pembayaran": "DP Dibayar",
    "Nama Tamu": "Budi Santoso", "Email": "budi@example.com", "WhatsApp": "6281234567890",
    "Lokasi Penjemputan": "Hotel Bintang Flores", "Catatan": "1 anak usia 7 tahun",
    "Bahasa Tamu": "id", "Invoice Number": "", "Invoice URL": "", "Tanggal Invoice": "",
    "Reminder DP Terkirim": "", "Reminder Trip Terkirim": "", "Ucapan Terkirim": "", "Customer ID": "KST-0001",
}, {
    "Booking ID": "KST-20261212-002", "Tanggal Pesan": "2026-12-12 10:02", "Tanggal Trip": "2026-12-22",
    "Paket": "City Tour Labuan Bajo · Hidden Cave & Sunset", "Paket Slug": "city-tour-labuan-bajo",
    "Jumlah Peserta": 2, "Harga per Orang": 700000, "Total Harga": 1400000, "DP": 420000,
    "Pembayaran Diterima": 0, "Sisa Pembayaran": 1400000,
    "Status Booking": "Menunggu Konfirmasi", "Status Pembayaran": "Belum Bayar",
    "Nama Tamu": "Maria Lopez", "Email": "maria@example.com", "WhatsApp": "6281399988877",
    "Lokasi Penjemputan": "Hotel Luwansa", "Catatan": "",
    "Bahasa Tamu": "es", "Invoice Number": "", "Invoice URL": "", "Tanggal Invoice": "",
    "Reminder DP Terkirim": "", "Reminder Trip Terkirim": "", "Ucapan Terkirim": "", "Customer ID": "KST-0002",
}]

CUSTOMERS = [{
    "Customer ID": "KST-0001", "Nama": "Budi Santoso", "Email": "budi@example.com", "WhatsApp": "6281234567890",
    "Total Transaksi": 3600000, "Jumlah Booking": 1, "Booking Terakhir": "2026-12-20",
    "Catatan Admin": "Pelanggan ramah", "Diskon (%)": 0, "Dibuat": "2026-12-12",
    "Riwayat": "KST-20261212-001 · 2026-12-20 · One Day Trip",
}]

SETTINGS = {
    "payment_bank": "Bank Contoh — 1234567890 — Komodo Season Trip",
    "payment_qris": "PLACEHOLDER", "wa_number": "6285337591753",
    "business_address": "Jalan Alo Tanis, Labuan Bajo", "dp_percent_regular": "30",
    "dp_deadline_hours": "24", "dp_remind_before_hours": "6",
    "currency_rates": '{"IDR":1,"USD":15800}', "currency_rates_date": "2026-12-01",
}


def handle(body):
    action = body.get("action", "")
    if action == "adminLogin":
        if body.get("email") == "komodoseasontriplabuanbajo@gmail.com" and body.get("password") == PW:
            return {"ok": True, "token": TOKEN, "email": body["email"]}
        return {"ok": False, "error": "Email atau password salah."}
    if body.get("token") != TOKEN:
        return {"ok": False, "error": "unauthorized"}

    if action == "getDashboard":
        return {"ok": True, "stats": {
            "totalBooking": len(BOOKINGS), "menunggu": 1, "dikonfirmasi": 1, "lunas": 0, "selesai": 0,
            "dibatalkan": 0, "tripHariIni": 0, "pelanggan": len(CUSTOMERS), "inquiryBaru": 1,
            "revenueDiterima": 1080000, "piutangSisa": 3920000, "totalBiaya": 1500000, "labaBersih": -420000}}
    if action == "getBookings":
        q = str(body.get("searchName", "")).lower()
        rows = [b for b in BOOKINGS if not q or q in b["Nama Tamu"].lower() or q in b["Booking ID"].lower()]
        return {"ok": True, "bookings": rows}
    if action == "getBooking":
        b = next((x for x in BOOKINGS if x["Booking ID"] == body.get("bookingId")), None)
        return {"ok": True, "booking": b, "payments": [], "boat": None} if b else {"ok": False, "error": "not-found"}
    if action == "recordPayment":
        return {"ok": True, "paid": 1080000, "sisa": 2520000, "status": "DP Dibayar"}
    if action == "updateBooking":
        return {"ok": True}
    if action == "confirmBooking":
        return {"ok": True, "invoiceUrl": "https://example.com/inv.pdf"}
    if action == "createInvoice":
        return {"ok": True, "invoiceNo": "INV-00001", "url": "https://example.com/inv.pdf"}
    if action == "getCustomers":
        return {"ok": True, "customers": CUSTOMERS}
    if action == "updateCustomer":
        return {"ok": True}
    if action == "getBoats":
        return {"ok": True, "boats": []}
    if action == "saveBoat":
        return {"ok": True}
    if action == "getFinancialReport":
        return {"ok": True, "period": body.get("period"), "ringkasan": {
            "totalHarga": 5000000, "dp": 1500000, "diterima": 1080000, "sisa": 3920000,
            "totalBiaya": 1500000, "labaKotor": 1080000, "labaBersih": -420000},
            "perKategori": {"Boat": 900000, "Fuel": 600000},
            "perTrip": [{"bookingId": "KST-20261212-001", "tanggal": "2026-12-20", "tamu": "Budi Santoso",
                         "total": 3600000, "diterima": 1080000, "biayaTrip": 900000, "labaBersih": 180000}],
            "expenses": [], "bookings": BOOKINGS}
    if action == "getExpenses":
        return {"ok": True, "expenses": [{"ID": "EXP-0001", "Tanggal": "2026-12-12", "Booking ID": "KST-20261212-001",
                                          "Kategori": "Fuel", "Deskripsi": "Solar", "Jumlah": 600000}]}
    if action == "saveExpense":
        return {"ok": True}
    if action == "deleteExpense":
        return {"ok": True}
    if action == "getReviews":
        return {"ok": True, "reviews": []}
    if action == "saveReview":
        return {"ok": True}
    if action == "getInquiries":
        return {"ok": True, "inquiries": []}
    if action == "getSettings":
        return {"ok": True, "settings": SETTINGS}
    if action == "saveSettings":
        return {"ok": True}
    if action == "getBlogPosts":
        return {"ok": True, "posts": []}
    if action == "saveBlogPost":
        return {"ok": True}
    if action == "autoTranslatePost":
        return {"ok": True, "translated": ["en", "zh"]}
    if action == "exportBackup":
        return {"ok": True, "url": "https://example.com/backup"}
    if action == "exportCsv":
        return {"ok": True, "url": "https://example.com/x.csv", "downloadUrl": "https://example.com/x.csv"}
    return {"ok": False, "error": "unknown-action"}


class H(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        out = handle(body).copy()
        out["_t"] = time.time()
        data = json.dumps(out).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "*")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.end_headers()

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    print("Mock API berjalan di http://localhost:8044")
    HTTPServer(("127.0.0.1", 8044), H).serve_forever()
