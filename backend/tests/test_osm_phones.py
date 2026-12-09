import asyncio
from unittest.mock import patch, AsyncMock, MagicMock
from app.services.osm_service import OSMService, _extract_osm_phone, _CACHE


def test_extract_osm_phone_priority_and_semicolon():
    assert _extract_osm_phone({"extratags": {"phone": "+91-1702-222333; +91-1702-222444"}}) == "+91-1702-222333"
    assert _extract_osm_phone({"extratags": {"contact:phone": "+91 98160 12345"}}) == "+91 98160 12345"
    assert _extract_osm_phone({"extratags": {"emergency:phone": "108", "phone": "+91 1702 222111"}}) == "+91 1702 222111"
    assert _extract_osm_phone({"extratags": {"emergency:phone": "+91-1702-999000"}}) == "+91-1702-999000"
    assert _extract_osm_phone({"extratags": {}}) is None


def test_fetch_real_nearby_hospitals_with_and_without_osm_phone():
    _CACHE.clear()
    mock_nominatim = [
        {
            "place_id": 101,
            "name": "Akal Hospital",
            "display_name": "Akal Hospital, Sirmaur, Himachal Pradesh, India",
            "lat": "30.761",
            "lon": "77.301",
            "type": "hospital",
            "address": {"state": "Himachal Pradesh", "country": "India", "country_code": "in"},
            "extratags": {"phone": "+91 1702 272000", "website": "https://akalhospital.example.org"}
        },
        {
            "place_id": 102,
            "name": "Civil Hospital",
            "display_name": "Civil Hospital, Sirmaur, Himachal Pradesh, India",
            "lat": "30.770",
            "lon": "77.310",
            "type": "hospital",
            "address": {"state": "Himachal Pradesh", "country": "India", "country_code": "in"},
            "extratags": {}
        },
        {
            "place_id": 103,
            "name": "Regional Medical Center",
            "display_name": "Regional Medical Center, Rajgarh, Himachal Pradesh, India",
            "lat": "30.800",
            "lon": "77.320",
            "type": "hospital",
            "address": {"state": "Himachal Pradesh", "country": "India", "country_code": "in"},
            "extratags": {}
        },
    ]

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.json.return_value = mock_nominatim

    mock_client = AsyncMock()
    mock_client.get.return_value = mock_resp
    mock_client.__aenter__.return_value = mock_client
    mock_client.__aexit__.return_value = None

    with patch("app.services.osm_service.httpx.AsyncClient", return_value=mock_client):
        hospitals = asyncio.run(OSMService.fetch_real_nearby_hospitals(30.76, 77.30, radius_km=20.0, emergency_only=True))

    by_name = {h["name"]: h for h in hospitals}
    assert by_name["Akal Hospital"]["contactNumber"] == "+91 1702 272000"
    assert by_name["Akal Hospital"]["phoneSource"] == "osm"
    assert by_name["Akal Hospital"]["website"] == "https://akalhospital.example.org"

    assert by_name["Civil Hospital"]["contactNumber"] is None
    assert by_name["Civil Hospital"]["phoneSource"] == "none"
    assert by_name["Civil Hospital"]["emergencyHelpline"] == "108 / 112"
    _CACHE.clear()
