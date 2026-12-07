from pydantic import BaseModel, ValidationError, StringConstraints, AfterValidator, model_validator
from typing import Optional, Annotated

# Pydantic Model class that validates data schemas
class JobRecord(BaseModel):
    id: str
    title: Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(lambda x: x), StringConstraints(min_length=1)]
    company: Annotated[str, StringConstraints(strip_whitespace=True), AfterValidator(lambda x: x), StringConstraints(min_length=1)]
    location: Optional[str]
    city: Optional[str]
    country: Optional[str]
    lat: Optional[float]
    lon: Optional[float]
    posted_at: str
    url: str
    salary: str | int | None
    description: str

    # Allow location, city, country, lattitude and longitude to be null but not all at the same time
    @model_validator(mode="after")
    def validate_location_attrs(self):
        location = self.location
        city = self.city
        country = self.country
        lat = self.lat
        lon = self.lon
        if any([location, city, country, lat, lon]) == False:
            raise ValueError("At least one field from location, city, country, lat and lon should not be None")