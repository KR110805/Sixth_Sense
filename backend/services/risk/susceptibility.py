"""
SIH26001 - Phase 4.2: Static Terrain Susceptibility Engine
Calculates static terrain susceptibility S_terrain in [0, 1] from CartoDEM slope,
curvature, elevation relief, and geomorphometry.
"""

import math
from typing import Dict, Any


class TerrainSusceptibilityEngine:
    """
    Computes static susceptibility from geomorphological factors.
    Output is strictly bounded between 0.0 and 1.0.
    """

    @classmethod
    def calculate_susceptibility(
        cls,
        slope_deg: float,
        curvature: float,
        elevation_m: float,
        historical_hazard_index: float = 0.5,
    ) -> float:
        """
        Calculates terrain susceptibility score in [0.0, 1.0].
        
        Components:
        1. Slope Contribution (60% weight):
           - Slopes < 15°: Stable to low hazard (0.0 to 0.25)
           - Slopes 15° to 35°: Transition zone (0.25 to 0.70)
           - Slopes 35° to 50°: Peak planar and rotational slide hazard (0.70 to 1.0)
           - Slopes > 50°: Steep cliffs/rockfall (0.85 to 1.0)
        2. Curvature Contribution (25% weight):
           - Negative curvature (concave convergence zones hold groundwater): increases hazard (+0.0 to +0.25)
           - Positive curvature (convex ridges shed runoff): reduces hazard
        3. Elevation & Relief Contribution (15% weight):
           - Higher relief indicates steep mountain valleys (e.g. Tawang vs Guwahati)
        """
        # 1. Slope factor (0 to 1)
        if slope_deg <= 0.0:
            slope_score = 0.0
        elif slope_deg < 15.0:
            slope_score = (slope_deg / 15.0) * 0.25
        elif slope_deg < 35.0:
            slope_score = 0.25 + ((slope_deg - 15.0) / 20.0) * 0.45
        elif slope_deg <= 50.0:
            slope_score = 0.70 + ((slope_deg - 35.0) / 15.0) * 0.30
        else:
            slope_score = min(1.0, 0.85 + ((slope_deg - 50.0) / 40.0) * 0.15)

        # 2. Curvature factor (0 to 1, centered at 0.5)
        # Typical curvature ranges from -0.01 to +0.01
        # Negative curvature (concave) increases susceptibility
        if curvature < 0.0:
            curv_score = min(1.0, 0.5 + abs(curvature) * 50.0)
        else:
            curv_score = max(0.0, 0.5 - curvature * 30.0)

        # 3. Elevation relief factor (0 to 1)
        # Normalized against 4000m Himalayan maximum
        elev_score = min(1.0, max(0.0, elevation_m / 4000.0))

        # Weighted combination
        raw_susceptibility = (
            0.60 * slope_score +
            0.25 * curv_score +
            0.15 * elev_score
        )

        return round(float(min(1.0, max(0.0, raw_susceptibility))), 4)
