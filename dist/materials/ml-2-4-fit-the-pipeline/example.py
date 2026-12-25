import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder

df = pd.read_csv("routes.csv")
areas = make_pipeline(
    SimpleImputer(strategy="constant", fill_value="Z"),
    OneHotEncoder(handle_unknown="ignore", sparse_output=False)
)
prep = ColumnTransformer([
    ("path", SimpleImputer(strategy="median"), ["km"]),
    ("area", areas, ["area"])
])
model = make_pipeline(prep, LinearRegression())
model.fit(df[["km", "area"]], df.minutes)
new = pd.DataFrame({"km": [3, np.nan], "area": [np.nan, "P"]})
print(model[:-1].transform(new))
print(model.predict(new).round(2))
