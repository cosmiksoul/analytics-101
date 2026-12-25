import csv
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline

with open("tickets.csv", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
x = [r["text"] for r in rows]
y = [int(r["label"]) for r in rows]
for mode, size in [("word", (1, 1)), ("char_wb", (3, 5))]:
    for model in [MultinomialNB(), LogisticRegression()]:
        vec = TfidfVectorizer(analyzer=mode, ngram_range=size)
        pipe = make_pipeline(vec, model).fit(x[:12], y[:12])
        pred = pipe.predict(x[12:])
        errors = [i for i, (a, b) in enumerate(zip(pred, y[12:]), 1) if a != b]
        print(mode, type(model).__name__, errors)
        sample = x[18:19]
        print(sample, vec.transform(sample).nnz, int(pipe.predict(sample)[0]))
