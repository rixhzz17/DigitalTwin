import os
import json
import numpy as np
from typing import Dict, Any, List, Tuple
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, confusion_matrix, precision_recall_fscore_support, accuracy_score
import joblib

MODEL_DIR = os.path.join(os.path.dirname(__file__), "saved_models")
os.makedirs(MODEL_DIR, exist_ok=True)

FAULT_CLASSES = [
    "Normal Operation",
    "Bearing Defect (Spalling / Race Wear)",
    "Dynamic Rotor Imbalance",
    "Stator Winding Overheat",
    "Phase Imbalance / Voltage Dip"
]

FEATURE_NAMES = ["temperature", "vibration_rms", "rpm", "current_load"]

class DigitalTwinAIEngine:
    """
    Dual-engine AI module:
    1. Transparent rule-based safety limits (ISO 10816-3 & NEMA MG-1)
    2. Unsupervised Isolation Forest for Novel Anomaly Detection
    3. Supervised Random Forest for 5-Class Industrial Fault Classification
    """
    def __init__(self):
        self.model_version = "v1.2.4-hybrid"
        self.iso_forest_path = os.path.join(MODEL_DIR, "isolation_forest.joblib")
        self.rf_classifier_path = os.path.join(MODEL_DIR, "random_forest.joblib")
        self.metrics_path = os.path.join(MODEL_DIR, "evaluation_metrics.json")

        self.iso_forest: IsolationForest = None
        self.rf_classifier: RandomForestClassifier = None
        self.evaluation_metrics: Dict[str, Any] = {}

        self._initialize_or_train()

    def _generate_synthetic_dataset(self, n_samples: int = 2500) -> Tuple[np.ndarray, np.ndarray]:
        """
        Synthesizes industrial motor operating dataset across 5 validated fault states.
        Data distributions are modeled after ISO 10816-3 vibration severity and NEMA thermal classes.
        """
        np.random.seed(42)
        samples_per_class = n_samples // 5

        # Class 0: Normal Operation
        # Temp: 52-65°C, Vib: 0.8-1.5 mm/s, RPM: 1460-1485, Current: 9.5-11.5 A
        temp_0 = np.random.normal(58.0, 3.5, samples_per_class)
        vib_0 = np.random.normal(1.15, 0.20, samples_per_class)
        rpm_0 = np.random.normal(1472.0, 6.0, samples_per_class)
        curr_0 = np.random.normal(10.5, 0.6, samples_per_class)
        y_0 = np.zeros(samples_per_class, dtype=int)

        # Class 1: Bearing Defect (High vibration, moderate temp rise)
        # Vib: 3.5-7.5 mm/s, Temp: 68-82°C
        temp_1 = np.random.normal(74.0, 4.0, samples_per_class)
        vib_1 = np.random.normal(5.8, 1.1, samples_per_class)
        rpm_1 = np.random.normal(1460.0, 9.0, samples_per_class)
        curr_1 = np.random.normal(11.8, 0.8, samples_per_class)
        y_1 = np.ones(samples_per_class, dtype=int)

        # Class 2: Dynamic Rotor Imbalance (RPM fluctuation, moderate-high vibration)
        # Vib: 3.2-5.5 mm/s, RPM erratic: 1300-1420
        temp_2 = np.random.normal(67.0, 3.8, samples_per_class)
        vib_2 = np.random.normal(4.4, 0.8, samples_per_class)
        rpm_2 = np.random.normal(1360.0, 35.0, samples_per_class)
        curr_2 = np.random.normal(12.4, 1.1, samples_per_class)
        y_2 = np.full(samples_per_class, 2, dtype=int)

        # Class 3: Stator Winding Overheat (High temp, high current, normal vib)
        # Temp: 92-118°C, Current: 14.5-17.5 A
        temp_3 = np.random.normal(101.0, 6.2, samples_per_class)
        vib_3 = np.random.normal(2.1, 0.45, samples_per_class)
        rpm_3 = np.random.normal(1430.0, 14.0, samples_per_class)
        curr_3 = np.random.normal(15.6, 0.9, samples_per_class)
        y_3 = np.full(samples_per_class, 3, dtype=int)

        # Class 4: Phase Imbalance / Voltage Dip (RPM drop, high current ripple)
        temp_4 = np.random.normal(83.0, 5.0, samples_per_class)
        vib_4 = np.random.normal(3.8, 0.7, samples_per_class)
        rpm_4 = np.random.normal(1280.0, 28.0, samples_per_class)
        curr_4 = np.random.normal(16.2, 1.4, samples_per_class)
        y_4 = np.full(samples_per_class, 4, dtype=int)

        X = np.vstack([
            np.column_stack([temp_0, vib_0, rpm_0, curr_0]),
            np.column_stack([temp_1, vib_1, rpm_1, curr_1]),
            np.column_stack([temp_2, vib_2, rpm_2, curr_2]),
            np.column_stack([temp_3, vib_3, rpm_3, curr_3]),
            np.column_stack([temp_4, vib_4, rpm_4, curr_4])
        ])
        y = np.concatenate([y_0, y_1, y_2, y_3, y_4])
        return X, y

    def train_models(self) -> Dict[str, Any]:
        """Trains Isolation Forest & Random Forest, computes validation metrics & confusion matrix"""
        X, y = self._generate_synthetic_dataset(2500)
        X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.25, random_state=42, stratify=y)

        # 1. Isolation Forest (Trained primarily on normal baseline)
        X_normal = X_train[y_train == 0]
        iso = IsolationForest(n_estimators=100, contamination=0.08, random_state=42)
        iso.fit(X_normal)
        self.iso_forest = iso
        joblib.dump(iso, self.iso_forest_path)

        # 2. Random Forest Classifier
        rf = RandomForestClassifier(n_estimators=120, max_depth=12, random_state=42)
        rf.fit(X_train, y_train)
        self.rf_classifier = rf
        joblib.dump(rf, self.rf_classifier_path)

        # Evaluation
        y_pred = rf.predict(X_test)
        acc = float(accuracy_score(y_test, y_pred))
        prec, rec, f1, _ = precision_recall_fscore_support(y_test, y_pred, average="weighted")
        cm = confusion_matrix(y_test, y_pred).tolist()

        feature_importances = {
            FEATURE_NAMES[i]: round(float(rf.feature_importances_[i]), 4)
            for i in range(len(FEATURE_NAMES))
        }

        self.evaluation_metrics = {
            "model_version": self.model_version,
            "accuracy": round(acc, 4),
            "precision": round(float(prec), 4),
            "recall": round(float(rec), 4),
            "f1_score": round(float(f1), 4),
            "total_test_samples": len(y_test),
            "confusion_matrix": cm,
            "classes": FAULT_CLASSES,
            "feature_importances": feature_importances,
            "dataset_info": "Synthetic 2,500 samples modeled on ISO 10816-3 & NEMA Class F motor limits"
        }

        with open(self.metrics_path, "w") as f:
            json.dump(self.evaluation_metrics, f, indent=2)

        return self.evaluation_metrics

    def _initialize_or_train(self):
        if (os.path.exists(self.iso_forest_path) and
            os.path.exists(self.rf_classifier_path) and
            os.path.exists(self.metrics_path)):
            try:
                self.iso_forest = joblib.load(self.iso_forest_path)
                self.rf_classifier = joblib.load(self.rf_classifier_path)
                with open(self.metrics_path, "r") as f:
                    self.evaluation_metrics = json.load(f)
                return
            except Exception:
                pass
        self.train_models()

    def predict(self, telemetry: Dict[str, float]) -> Dict[str, Any]:
        """
        Executes dual AI inference on incoming telemetry data point.
        """
        temp = float(telemetry.get("temperature", 58.0))
        vib = float(telemetry.get("vibration_rms", 1.15))
        rpm = float(telemetry.get("rpm", 1470.0))
        curr = float(telemetry.get("current_load", 10.5))

        features = np.array([[temp, vib, rpm, curr]])

        # 1. Rule-based threshold validation
        contributing_factors = []
        rule_fault = None
        if temp > 95.0:
            contributing_factors.append(f"Critical winding temperature: {temp:.1f}°C (>95°C threshold)")
            rule_fault = "Stator Winding Overheat"
        elif temp > 75.0:
            contributing_factors.append(f"Elevated motor temperature: {temp:.1f}°C (>75°C warning)")

        if vib > 4.5:
            contributing_factors.append(f"Severe vibration: {vib:.2f} mm/s (ISO 10816 Zone D critical)")
            rule_fault = rule_fault or "Bearing Defect (Spalling / Race Wear)"
        elif vib > 2.8:
            contributing_factors.append(f"Moderate vibration: {vib:.2f} mm/s (ISO 10816 Zone C warning)")

        if rpm < 1320.0 or rpm > 1580.0:
            contributing_factors.append(f"Abnormal rotational speed: {rpm:.0f} RPM (Slip out of tolerance)")
            rule_fault = rule_fault or "Dynamic Rotor Imbalance"

        if curr > 14.8:
            contributing_factors.append(f"Motor current overload: {curr:.1f}A (Exceeds 14.8A nameplate)")

        # 2. Isolation Forest Anomaly Detection
        raw_score = self.iso_forest.decision_function(features)[0]
        # Normalize decision function roughly to [-1, 1], negative means anomaly
        anomaly_score = round(float(raw_score), 4)
        is_anomaly = bool(anomaly_score < 0.0 or len(contributing_factors) > 0)

        # 3. Random Forest Classification
        class_idx = int(self.rf_classifier.predict(features)[0])
        probabilities = self.rf_classifier.predict_proba(features)[0]
        confidence = float(np.max(probabilities))

        fault_type = FAULT_CLASSES[class_idx]
        if rule_fault and confidence < 0.65:
            fault_type = rule_fault

        prob_dict = {
            FAULT_CLASSES[i]: round(float(probabilities[i]), 3)
            for i in range(len(FAULT_CLASSES))
        }

        if not contributing_factors:
            contributing_factors.append("All operating metrics within nominal baseline limits.")

        return {
            "anomaly_score": anomaly_score,
            "is_anomaly": is_anomaly,
            "fault_type": fault_type,
            "confidence": round(confidence, 3),
            "probabilities": prob_dict,
            "contributing_factors": contributing_factors,
            "model_version": self.model_version
        }

    def get_evaluation_metrics(self) -> Dict[str, Any]:
        return self.evaluation_metrics

# Global singleton AI engine
ai_engine = DigitalTwinAIEngine()
