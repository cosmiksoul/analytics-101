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
new = pd.DataFrame({"km": [np.nan, np.nan], "area": ["P", "Q"]})
before = model.predict(new)
model.predict(pd.DataFrame({"km": [100], "area": ["Q"]}))
after = model.predict(new)
np.testing.assert_allclose(before, after)
np.testing.assert_allclose(after[0], after[1])
assert prep.named_transformers_["path"].statistics_[0] == 3
print(model[:-1].transform(new))
print(after.round(2))
