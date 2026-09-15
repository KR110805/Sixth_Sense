"""
SIH26001 - Phase 4.3: Machine Learning Susceptibility API Schemas
"""

from pydantic import BaseModel, Field, ConfigDict
from typing import Optional


class MLSusceptibilityRequest(BaseModel):
    """
    Request schema for Landslide Susceptibility ML inference.
    Strictly accepts only the 33 audited features.
    Rejects any extra or leakage fields (fid, ID, SI, lsd, geom).
    """
    model_config = ConfigDict(extra="forbid")

    # Continuous terrain & environmental factors (8)
    Slope_mean: float = Field(..., description="Mean slope gradient in degrees")
    Rlf_mean: float = Field(..., description="Mean topographic relief in meters")
    RnSum_mean: float = Field(..., description="Mean annual/monsoon precipitation sum in mm")
    NDVI_mean: float = Field(..., description="Mean Normalized Difference Vegetation Index")
    area: float = Field(..., description="Slope unit surface area in square meters")
    pga_mean: float = Field(..., description="Mean peak ground acceleration (seismic hazard index)")
    VCv_mean: float = Field(..., description="Mean vertical / profile surface curvature (1/m)")
    HCv_mean: float = Field(..., description="Mean horizontal / planform surface curvature (1/m)")

    # Lithology minority class proportions (9)
    litho_0: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 0")
    litho_1: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 1")
    litho_2: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 2")
    litho_3: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 3")
    litho_4: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 4")
    litho_5: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 5")
    litho_6: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 6")
    litho_7: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 7")
    litho_8: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of lithology class 8")

    # Land cover minority class proportions (16)
    lcover_11: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 11 (rainfed cropland)")
    lcover_14: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 14")
    lcover_20: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 20 (irrigated cropland)")
    lcover_30: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 30 (mosaic cropland/veg)")
    lcover_40: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 40 (mosaic veg/cropland)")
    lcover_50: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 50 (broadleaved evergreen)")
    lcover_60: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 60 (broadleaved deciduous)")
    lcover_70: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 70 (needleleaved evergreen)")
    lcover_100: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 100 (mosaic tree/shrub)")
    lcover_110: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 110 (mosaic herbaceous)")
    lcover_120: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 120 (shrubland)")
    lcover_130: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 130 (grassland)")
    lcover_140: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 140 (lichens/mosses)")
    lcover_190: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 190 (urban areas)")
    lcover_200: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 200 (bare areas)")
    lcover_210: float = Field(0.0, ge=0.0, le=1.0, description="Fractional coverage of land cover class 210 (water bodies)")


class MLSusceptibilityResponse(BaseModel):
    """
    Response schema for Landslide Susceptibility ML inference.
    """
    model_name: str = Field(..., description="Name of the supervised ML classifier")
    susceptibility_score: float = Field(..., description="Predicted static susceptibility score [0.0, 1.0]")
    model_version: str = Field(..., description="Trained model artifact version")
    feature_schema_version: str = Field(..., description="Feature input schema version")
    score_type: str = Field("ML susceptibility score", description="Designation of output score type")
    classification: Optional[str] = Field(None, description="Susceptibility rating (Low, Moderate, High)")
    governance_note: str = Field(..., description="Scientific disclaimer separating static susceptibility from operational risk")
