from quality import examples, order

for threshold in (.90, .95):
    review, missed, passed = [], [], []
    for key, a, b, score in examples(words=True):
        number = order(b)
        if len(number) != 3 or score < threshold:
            review.append(key)
        else:
            passed.append(key)
            if number != order(a):
                missed.append(key)
    print(threshold, review, passed, missed)
