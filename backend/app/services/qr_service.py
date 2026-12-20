"""QR verification payload builder and PNG generator."""

import io
import os
import qrcode

BASE_VERIFY_URL = os.getenv("BASE_VERIFY_URL", "http://localhost:5173").rstrip("/")


def build_verify_url(claim_id: str, full_hash: str) -> str:
    short_hash = (full_hash or "")[:8]
    return f"{BASE_VERIFY_URL}/verify/{claim_id}?h={short_hash}"


def generate_qr_png_bytes(claim_id: str, full_hash: str) -> bytes:
    """Return PNG bytes for a QR code pointing to /verify/{claim_id}?h={short_hash}."""
    url = build_verify_url(claim_id, full_hash)
    qr = qrcode.QRCode(
        version=None,
        error_correction=qrcode.constants.ERROR_CORRECT_M,
        box_size=8,
        border=2,
    )
    qr.add_data(url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="#0b1b2b", back_color="white")
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()
