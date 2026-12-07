"""Validated projector configuration. Coordinates are fractions of the output display."""
import math

DEFAULT = {"corners": [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]], "align": True}


def validate_config(value):
    if not isinstance(value, dict) or type(value.get("align")) is not bool:
        raise ValueError("align must be boolean")
    points = value.get("corners")
    if not isinstance(points, list) or len(points) != 4:
        raise ValueError("four corners required")
    for p in points:
        if not isinstance(p, list) or len(p) != 2:
            raise ValueError("invalid corner")
        if any(type(n) not in (int, float) or not math.isfinite(n) or not 0 <= n <= 1 for n in p):
            raise ValueError("corners must be within the display")
    # Clockwise in screen coordinates; disallow mirrored, concave and collapsed quads.
    for i in range(4):
        a, b, c = points[i], points[(i + 1) % 4], points[(i + 2) % 4]
        cross = (b[0]-a[0])*(c[1]-b[1]) - (b[1]-a[1])*(c[0]-b[0])
        if cross < 0.002:
            raise ValueError("corners must form a clockwise convex surface")
    return {"corners": points, "align": value["align"]}
