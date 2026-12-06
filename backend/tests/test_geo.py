"""Run:  python tests/test_geo.py   (from the backend folder). No libraries needed."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "app"))
from geo import haversine_m, priority_from_score, severity_score  # noqa: E402

# 0.0002 degrees of latitude is about 22 m  -> inside the 25 m radius
d_near = haversine_m(15.8497, 74.4977, 15.8499, 74.4977)
# 0.0003 degrees of latitude is about 33 m  -> outside the 25 m radius
d_far = haversine_m(15.8497, 74.4977, 15.8500, 74.4977)
print("near:", round(d_near, 1), "m | far:", round(d_far, 1), "m")
assert 20 < d_near < 25 and 30 < d_far < 36
assert haversine_m(10, 10, 10, 10) == 0

s1 = severity_score(0.85, 0.12, 1)   # clear, big, single report
s5 = severity_score(0.85, 0.12, 5)   # same hazard, 5 reports
s_low = severity_score(0.35, 0.01, 1)
print("severity:", s1, s5, s_low, "->", priority_from_score(s1), priority_from_score(s5), priority_from_score(s_low))
assert s5 > s1 > s_low
assert priority_from_score(s5) == "High" and priority_from_score(s_low) == "Low"
print("All geo tests passed")
