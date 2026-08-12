import pandas as pd
import numpy as np
import joblib, os
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report
from xgboost import XGBClassifier

FEATURES = ["rainfall", "temperature", "humidity", "elevation", "water_body", "drainage_cap"]

def train():
    df = pd.read_csv("data/climate_dataset.csv")
    X, y_cls, y_reg = df[FEATURES], df["flood_risk"], df["flood_depth"]

    X_tr, X_te, yc_tr, yc_te, yr_tr, yr_te = train_test_split(
        X, y_cls, y_reg, test_size=0.2, random_state=42)

    scaler = StandardScaler().fit(X_tr)
    Xs_tr, Xs_te = scaler.transform(X_tr), scaler.transform(X_te)

    # Random Forest classifier
    rf = RandomForestClassifier(n_estimators=100, random_state=42)
    rf.fit(Xs_tr, yc_tr)
    print("RF Classification:\n", classification_report(yc_te, rf.predict(Xs_te)))

    # XGBoost classifier
    xgb = XGBClassifier(n_estimators=100, random_state=42, eval_metric="logloss")
    xgb.fit(Xs_tr, yc_tr)
    print("XGB Classification:\n", classification_report(yc_te, xgb.predict(Xs_te)))

    # Depth regressor
    depth_rf = RandomForestRegressor(n_estimators=100, random_state=42)
    depth_rf.fit(Xs_tr, yr_tr)

    os.makedirs("models", exist_ok=True)
    joblib.dump(rf,       "models/rf_flood.pkl")
    joblib.dump(xgb,      "models/xgb_flood.pkl")
    joblib.dump(depth_rf, "models/rf_depth.pkl")
    joblib.dump(scaler,   "models/scaler.pkl")
    print("Models saved.")

if __name__ == "__main__":
    train()
