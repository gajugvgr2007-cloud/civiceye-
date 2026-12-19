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


def _corroboration_points(report_count: int) -> float:
    """Community corroboration points (up to 25)."""
    if report_count >= 4:
        return 25.0
    if report_count == 3:
        return 20.0
    if report_count == 2:
        return 14.0
    return 5.0


def severity_score(
    confidence: float,
    area_ratio: float,
    report_count: int,
    depth_contrast: float = 0.5,
) -> float:
    """Severity 0-100 from four balanced signals (25 points each):
    - confidence     : model certainty that the hazard is real             (0-25 pts)
    - area_norm      : sub-linear visual size (area_ratio / 0.25) ** 0.7   (0-25 pts)
    - depth_contrast : visual cavity depth / shadow harshness [0.0, 1.0]   (0-25 pts)
    - report_count   : community corroboration (1=5, 2=14, 3=20, 4+=25)    (0-25 pts)
    """
    conf_norm = min(1.0, max(0.0, confidence))
    area_norm = min(1.0, (max(0.0, area_ratio) / 0.25) ** 0.7)
    depth_norm = min(1.0, max(0.0, depth_contrast))

    conf_pts = 25.0 * conf_norm
    area_pts = 25.0 * area_norm
    depth_pts = 25.0 * depth_norm
    dup_pts = _corroboration_points(report_count)
    return round(conf_pts + area_pts + depth_pts + dup_pts, 1)


def priority_from_score(score: float) -> str:
    if score >= 66:
        return "High"
    if score >= 33:
        return "Medium"
    return "Low"
