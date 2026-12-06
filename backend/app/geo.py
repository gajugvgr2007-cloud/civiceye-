"""Pure-Python helpers (no web or AI libraries), so they are easy to test and explain in the viva."""
import math

EARTH_RADIUS_M = 6_371_000


def haversine_m(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Great-circle distance between two GPS points, in metres."""
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dlmb = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(a))


def severity_score(confidence: float, area_ratio: float, report_count: int) -> float:
    """Severity 0-100 from three signals:
    - confidence : how sure the model is that the hazard is real          (weight 40%)
    - size       : hazard box area / photo area, full marks at 10% of photo (weight 35%)
    - duplicates : more citizens reporting it = more urgent, full marks at 5 reports (weight 25%)
    """
    size_score = min(area_ratio / 0.10, 1.0)
    dup_score = min((report_count - 1) / 4, 1.0)
    return round(100 * (0.40 * confidence + 0.35 * size_score + 0.25 * dup_score), 1)


def priority_from_score(score: float) -> str:
    if score >= 66:
        return "High"
    if score >= 33:
        return "Medium"
    return "Low"
