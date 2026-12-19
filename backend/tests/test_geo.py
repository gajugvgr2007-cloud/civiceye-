"""Run:  python tests/test_geo.py   (from the backend folder). No libraries needed."""
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))
from geo import haversine_m, priority_from_score, severity_score  # noqa: E402

# 0.0002 degrees of latitude is about 22 m  -> inside the 25 m radius
d_near = haversine_m(15.8497, 74.4977, 15.8499, 74.4977)
# 0.0003 degrees of latitude is about 33 m  -> outside the 25 m radius
d_far = haversine_m(15.8497, 74.4977, 15.8500, 74.4977)
print("near:", round(d_near, 1), "m | far:", round(d_far, 1), "m")
assert 20 < d_near < 25 and 30 < d_far < 36
assert haversine_m(10, 10, 10, 10) == 0

# Single report, shallow pothole -> Medium Priority (~42-52), NOT 80
s_shallow = severity_score(0.65, 0.18, 1, depth_contrast=0.25)
# Single report, large deep pothole -> High Priority (>= 68)
s_deep = severity_score(0.88, 0.25, 1, depth_contrast=0.85)
# Repeatedly confirmed shallow/moderate pothole -> climbs into High Priority (>= 66)
s_multi_3 = severity_score(0.75, 0.18, 3, depth_contrast=0.35)
s_multi_4 = severity_score(0.65, 0.18, 4, depth_contrast=0.25)
# Tiny faint hazard -> Low Priority
s_low = severity_score(0.38, 0.01, 1, depth_contrast=0.10)

print(
    "severity:",
    f"shallow={s_shallow} ({priority_from_score(s_shallow)})",
    f"deep={s_deep} ({priority_from_score(s_deep)})",
    f"multi3={s_multi_3} ({priority_from_score(s_multi_3)})",
    f"multi4={s_multi_4} ({priority_from_score(s_multi_4)})",
    f"low={s_low} ({priority_from_score(s_low)})",
)

assert 42 <= s_shallow <= 52 and priority_from_score(s_shallow) == "Medium"
assert s_deep >= 68 and priority_from_score(s_deep) == "High"
assert s_multi_3 >= 66 and priority_from_score(s_multi_3) == "High"
assert s_multi_4 >= 66 and priority_from_score(s_multi_4) == "High"
assert priority_from_score(s_low) == "Low"
print("All geo tests passed")
