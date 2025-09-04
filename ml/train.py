# A tiny profanity/toxicity classifier for demo purposes.
# It uses TF-IDF + LogisticRegression trained on a small synthetic dataset.
# In production, consider a larger curated dataset or a stronger model.

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report
import joblib

# Minimal seed data (extend this with your own examples!)
toxic_examples = [
    "you are stupid", "shut up", "idiot", "moron", "get lost", "i hate you",
    "this is trash", "dumb", "screw you", "nonsense", "bloody fool",
    "kill yourself", "go to hell", "bastard", "jerk", "loser",
]
clean_examples = [
    "hello everyone", "how are you", "nice to meet you", "good morning",
    "let's start the meeting", "see you soon", "that was great",
    "congratulations", "thank you", "have a nice day", "what do you think",
    "please share the update", "welcome to the room",
]

X = toxic_examples + clean_examples
y = [1]*len(toxic_examples) + [0]*len(clean_examples)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)

pipeline = Pipeline([
    ('tfidf', TfidfVectorizer(ngram_range=(1,2), min_df=1, lowercase=True)),
    ('clf', LogisticRegression(max_iter=1000))
])

pipeline.fit(X_train, y_train)
print("Evaluation on small test split:")
y_pred = pipeline.predict(X_test)
print(classification_report(y_test, y_pred, digits=3))

joblib.dump(pipeline, 'model.joblib')
print("Saved model.joblib")
