import io
import json
import asyncio
import httpx
from PIL import Image
from unittest.mock import patch, AsyncMock, MagicMock
from app.main import app


def _make_test_image_bytes(color=(180, 50, 50)):
    img = Image.new("RGB", (64, 64), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    buf.seek(0)
    return buf


def _mock_gemini_client(payload: dict):
    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = payload

    mock_client = AsyncMock()
    mock_client.post.return_value = mock_resp
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = None
    return mock_client


async def _post_injury(client: httpx.AsyncClient, description: str = "", filename: str = "", img_buf: io.BytesIO = None):
    files = {"file": (filename, img_buf, "image/png")} if img_buf is not None else None
    return await client.post("/api/injury/analyze", data={"description": description}, files=files)


async def _post_medicine(client: httpx.AsyncClient, description: str = "", filename: str = "", img_buf: io.BytesIO = None):
    files = {"file": (filename, img_buf, "image/png")} if img_buf is not None else None
    return await client.post("/api/ocr/medicine", data={"description": description}, files=files)


def test_injury_analyzer_missing_both_returns_400():
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            return await _post_injury(client, description="")

    res = asyncio.run(run())
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "MISSING_INPUT"


def test_injury_analyzer_local_fallback_image_only_and_text_only():
    img_buf = _make_test_image_bytes(color=(210, 40, 40))

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", ""):
                res_img_only = await _post_injury(client, description="", filename="red.png", img_buf=img_buf)
                res_text_only = await _post_injury(client, description="I scraped my knee on gravel")
                return res_img_only, res_text_only

    res_img_only, res_text_only = asyncio.run(run())
    assert res_img_only.status_code == 200
    assert res_img_only.json()["data"]["analyzerSource"] == "local-fallback"
    assert res_img_only.json()["data"]["prediction"] in {"Rash", "Burn"}

    assert res_text_only.status_code == 200
    assert res_text_only.json()["data"]["prediction"] == "Abrasion"
    assert res_text_only.json()["data"]["analyzerSource"] == "local-fallback"


def test_injury_analyzer_gemini_image_only_and_text_only():
    img_buf = _make_test_image_bytes()
    mock_client = _mock_gemini_client({
        "candidates": [{
            "content": {
                "parts": [{"text": json.dumps({
                    "prediction": "Second-Degree Thermal Burn",
                    "isInjuryImage": True,
                    "imageDescription": "Redness with localized blistering on the forearm.",
                    "matchesDescription": True,
                    "mismatchReason": "",
                    "confidence": 0.91,
                    "severity": "high",
                    "guidance": "Cool thermal burn immediately under cool running water.",
                    "dos": ["Cool under running water for 20 minutes"],
                    "donts": ["Do not apply ice or butter"],
                    "warningSigns": ["Blistering larger than palm"]
                })}]
            }
        }]
    })

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", "test-key"), \
                 patch("app.services.ml_models.httpx.AsyncClient", return_value=mock_client):
                res_img_only = await _post_injury(client, description="", filename="burn.png", img_buf=img_buf)
                res_text_only = await _post_injury(client, description="Burned hand with steam")
                return res_img_only, res_text_only

    res_img_only, res_text_only = asyncio.run(run())
    assert res_img_only.status_code == 200
    assert res_img_only.json()["data"]["prediction"] == "Second-Degree Thermal Burn"
    assert res_img_only.json()["data"]["analyzerSource"] == "gemini-2.5-flash"

    assert res_text_only.status_code == 200
    assert res_text_only.json()["data"]["prediction"] == "Second-Degree Thermal Burn"
    assert res_text_only.json()["data"]["isInjuryImage"] is True


def test_injury_analyzer_gemini_random_object_mismatch():
    img_buf = _make_test_image_bytes(color=(220, 220, 220))
    mock_client = _mock_gemini_client({
        "candidates": [{
            "content": {
                "parts": [{"text": json.dumps({
                    "prediction": "Non-Injury Image (Dice)",
                    "isInjuryImage": False,
                    "imageDescription": "A six-sided gaming dice on a flat surface.",
                    "matchesDescription": False,
                    "mismatchReason": "You uploaded an image of a dice, whereas your description mentions 'pain'.",
                    "confidence": 0.95,
                    "severity": "low",
                    "guidance": "The uploaded photo shows a dice rather than an injured body part.",
                    "dos": ["Upload a photo of the affected area"],
                    "donts": ["Do not rely on visual analysis from an unrelated object photo"],
                    "warningSigns": ["Severe or worsening pain"]
                })}]
            }
        }]
    })

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", "test-key"), \
                 patch("app.services.ml_models.httpx.AsyncClient", return_value=mock_client):
                return await _post_injury(client, description="pain", filename="dice.png", img_buf=img_buf)

    res = asyncio.run(run())
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["prediction"] == "Non-Injury Image (Dice)"
    assert data["isInjuryImage"] is False
    assert data["matchesDescription"] is False
    assert data["uncertain"] is True


def test_medicine_scanner_missing_both_returns_400():
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            return await _post_medicine(client, description="")

    res = asyncio.run(run())
    assert res.status_code == 400
    assert res.json()["error"]["code"] == "MISSING_INPUT"


def test_medicine_scanner_local_fallback_text_and_filename():
    img_buf = _make_test_image_bytes()

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", ""):
                res_text = await _post_medicine(client, description="Paracetamol")
                res_img = await _post_medicine(client, description="", filename="ibuprofen_box.png", img_buf=img_buf)
                return res_text, res_img

    res_text, res_img = asyncio.run(run())
    assert res_text.status_code == 200
    assert "Paracetamol" in res_text.json()["data"]["medicineName"]
    assert res_text.json()["data"]["analyzerSource"] == "local-fallback"

    assert res_img.status_code == 200
    assert "Ibuprofen" in res_img.json()["data"]["medicineName"]


def test_medicine_scanner_gemini_image_only_and_text_only():
    img_buf = _make_test_image_bytes()
    mock_client = _mock_gemini_client({
        "candidates": [{
            "content": {
                "parts": [{"text": json.dumps({
                    "isMedicineRelated": True,
                    "imageDescription": "Blister strip of Dolo 650mg tablets.",
                    "matchesDescription": True,
                    "mismatchReason": "",
                    "medicineName": "Dolo 650 (Paracetamol)",
                    "activeIngredient": "Paracetamol 650mg",
                    "manufacturer": "Micro Labs Ltd",
                    "purpose": "Used for fever reduction and mild-to-moderate pain relief.",
                    "precautions": "Do not exceed 4000mg/day. Consult a doctor if fever persists.",
                    "extractedText": "DOLO 650 Paracetamol Tablets IP 650mg"
                })}]
            }
        }]
    })

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", "test-key"), \
                 patch("app.services.ml_models.httpx.AsyncClient", return_value=mock_client):
                res_img = await _post_medicine(client, description="", filename="strip.png", img_buf=img_buf)
                res_text = await _post_medicine(client, description="Dolo 650")
                return res_img, res_text

    res_img, res_text = asyncio.run(run())
    assert res_img.status_code == 200
    assert res_img.json()["data"]["medicineName"] == "Dolo 650 (Paracetamol)"
    assert res_img.json()["data"]["analyzerSource"] == "gemini-2.5-flash"

    assert res_text.status_code == 200
    assert res_text.json()["data"]["medicineName"] == "Dolo 650 (Paracetamol)"


def test_specialist_recommender_gemini_mock():
    mock_client = _mock_gemini_client({
        "candidates": [{
            "content": {
                "parts": [{"text": json.dumps({
                    "conditionSummary": "Persistent burning pain in the upper abdomen after meals suggests possible acid reflux (GERD) or gastritis.",
                    "possibleCauses": ["Acid reflux / GERD", "Gastritis", "Peptic irritation"],
                    "urgency": "moderate",
                    "specialist": "General Medicine",
                    "subSpecialist": "Gastroenterologist",
                    "confidence": 0.9,
                    "reason": "A gastroenterologist (or general physician first) can evaluate upper GI acidity and prescribe appropriate tests or treatment.",
                    "selfCareTips": ["Eat smaller meals", "Avoid lying down immediately after eating"],
                    "warningSigns": ["Black tarry stools", "Severe chest pain or persistent vomiting"]
                })}]
            }
        }]
    })

    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", "test-key"), \
                 patch("app.services.ml_models.httpx.AsyncClient", return_value=mock_client):
                return await client.post("/api/symptoms/recommend", data={"symptoms": "Burning stomach pain after eating spicy food"})

    res = asyncio.run(run())
    assert res.status_code == 200
    data = res.json()["data"]
    assert "acid reflux" in data["conditionSummary"].lower()
    assert len(data["possibleCauses"]) == 3
    assert data["urgency"] == "moderate"
    assert data["specialty"] == "General Medicine"
    assert data["subSpecialist"] == "Gastroenterologist"
    assert data["analyzerSource"] == "gemini-2.5-flash"
    assert "recommendedDoctors" in data


def test_specialist_recommender_local_fallback():
    async def run():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            with patch("app.services.ml_models.settings.GEMINI_API_KEY", ""):
                return await client.post("/api/symptoms/recommend", data={"symptoms": "I have knee joint pain after a fall"})

    res = asyncio.run(run())
    assert res.status_code == 200
    data = res.json()["data"]
    assert data["specialty"] == "Orthopedics"
    assert data["analyzerSource"] == "local-fallback"
    assert len(data["conditionSummary"]) > 0
    assert len(data["selfCareTips"]) > 0
    assert len(data["warningSigns"]) > 0
