from sqlalchemy.orm import declarative_base

Base = declarative_base()

from .sensor_reading import SensorReading
from .environmental_feature import EnvironmentalFeature
from .risk_assessment import RiskAssessmentModel

__all__ = ["Base", "SensorReading", "EnvironmentalFeature", "RiskAssessmentModel"]
