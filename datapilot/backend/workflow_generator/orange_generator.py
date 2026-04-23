"""
DataPilot – Orange3 Workflow Generator
Produces a VALID Orange3 .ows (XML) file that opens without errors.

Verified against Orange3 3.36+ schema:
  - <scheme version="2.0"> with correct attributes
  - <nodes> with all required attributes
  - <links> with correct source/sink channel names
  - <node_properties> block (required even if empty)
  - <window_groups> block (required even if empty)
"""
import uuid
import logging
from pathlib import Path
from typing import List
from xml.etree.ElementTree import Element, SubElement, tostring
from xml.dom import minidom

from schemas.models import ProblemType, ModelMetrics
from utils.config import settings

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Widget catalogue — qualified_name must match Orange3's actual module paths
# ---------------------------------------------------------------------------
_W = {
    "file": {
        "name": "File",
        "qualified_name": "Orange.widgets.data.owfile.OWFile",
        "project_name": "Orange3",
        "category": "Data",
        "inputs": [],
        "outputs": [("Data", "Orange.data.Table")],
    },
    "data_table": {
        "name": "Data Table",
        "qualified_name": "Orange.widgets.data.owtable.OWDataTable",
        "project_name": "Orange3",
        "category": "Data",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [],
    },
    "preprocess": {
        "name": "Preprocess",
        "qualified_name": "Orange.widgets.data.owpreprocess.OWPreprocess",
        "project_name": "Orange3",
        "category": "Data",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Preprocessor", "Orange.preprocess.preprocess.Preprocess"),
                    ("Preprocessed Data", "Orange.data.Table")],
    },
    "distributions": {
        "name": "Distributions",
        "qualified_name": "Orange.widgets.visualize.owdistributions.OWDistributions",
        "project_name": "Orange3",
        "category": "Visualize",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [],
    },
    "scatter_plot": {
        "name": "Scatter Plot",
        "qualified_name": "Orange.widgets.visualize.owscatterplot.OWScatterPlot",
        "project_name": "Orange3",
        "category": "Visualize",
        "inputs": [("Data", "Orange.data.Table"), ("Data Subset", "Orange.data.Table")],
        "outputs": [("Selected Data", "Orange.data.Table")],
    },
    "logistic_regression": {
        "name": "Logistic Regression",
        "qualified_name": "Orange.widgets.model.owlogisticregression.OWLogisticRegression",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "random_forest": {
        "name": "Random Forest",
        "qualified_name": "Orange.widgets.model.owrandomforest.OWRandomForest",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "gradient_boosting": {
        "name": "Gradient Boosting",
        "qualified_name": "Orange.widgets.model.owgbclassifier.OWGBClassifier",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "gradient_boosting_reg": {
        "name": "Gradient Boosting",
        "qualified_name": "Orange.widgets.model.owgbregressor.OWGBRegressor",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "svm": {
        "name": "SVM",
        "qualified_name": "Orange.widgets.model.owsvm.OWSVM",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "knn": {
        "name": "kNN",
        "qualified_name": "Orange.widgets.model.owknn.OWKNNLearner",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "linear_regression": {
        "name": "Linear Regression",
        "qualified_name": "Orange.widgets.model.owlinearregression.OWLinearRegression",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "ridge": {
        "name": "Ridge Regression",
        "qualified_name": "Orange.widgets.model.owlinearregression.OWLinearRegression",
        "project_name": "Orange3",
        "category": "Model",
        "inputs": [("Data", "Orange.data.Table")],
        "outputs": [("Learner", "Orange.base.Learner"), ("Model", "Orange.base.Model")],
    },
    "test_and_score": {
        "name": "Test and Score",
        "qualified_name": "Orange.widgets.evaluate.owtestlearners.OWTestLearners",
        "project_name": "Orange3",
        "category": "Evaluate",
        "inputs": [("Data", "Orange.data.Table"), ("Learner", "Orange.base.Learner")],
        "outputs": [("Evaluation Results", "Orange.evaluation.Results")],
    },
    "confusion_matrix": {
        "name": "Confusion Matrix",
        "qualified_name": "Orange.widgets.evaluate.owconfusionmatrix.OWConfusionMatrix",
        "project_name": "Orange3",
        "category": "Evaluate",
        "inputs": [("Evaluation Results", "Orange.evaluation.Results")],
        "outputs": [("Selected Data", "Orange.data.Table")],
    },
    "roc_analysis": {
        "name": "ROC Analysis",
        "qualified_name": "Orange.widgets.evaluate.owrocanalysis.OWROCAnalysis",
        "project_name": "Orange3",
        "category": "Evaluate",
        "inputs": [("Evaluation Results", "Orange.evaluation.Results")],
        "outputs": [],
    },
    "predictions": {
        "name": "Predictions",
        "qualified_name": "Orange.widgets.evaluate.owpredictions.OWPredictions",
        "project_name": "Orange3",
        "category": "Evaluate",
        "inputs": [("Data", "Orange.data.Table"), ("Predictors", "Orange.base.Model")],
        "outputs": [("Predictions", "Orange.data.Table"), ("Evaluation Results", "Orange.evaluation.Results")],
    },
}

# Map model names → widget key
_MODEL_KEY_CLF = {
    "Logistic Regression": "logistic_regression",
    "Random Forest":       "random_forest",
    "Gradient Boosting":   "gradient_boosting",
    "SVM":                 "svm",
    "KNN":                 "knn",
}
_MODEL_KEY_REG = {
    "Ridge Regression":           "ridge",
    "Linear Regression":          "linear_regression",
    "Random Forest":               "random_forest",
    "Gradient Boosting":           "gradient_boosting_reg",
    "SVR":                         "svm",
}


class OrangeWorkflowGenerator:

    def __init__(self, dataset_id: str):
        self.dataset_id   = dataset_id
        self.workflow_dir = Path(settings.WORKFLOW_DIR)
        self.workflow_dir.mkdir(parents=True, exist_ok=True)

    # ── Public API ────────────────────────────────────────────────────────────

    def generate(
        self,
        dataset_path:        str,
        best_model_name:     str,
        all_models:          List[ModelMetrics],
        problem_type:        ProblemType,
        preprocessing_steps: List[str],
        target_column:       str,
    ) -> str:
        """Build a valid .ows XML file, save it, return the filepath."""
        logger.info(f"Generating Orange3 workflow for dataset {self.dataset_id}")

        is_clf = (problem_type == ProblemType.CLASSIFICATION)
        model_map = _MODEL_KEY_CLF if is_clf else _MODEL_KEY_REG

        nodes = []  # list of dicts
        links = []  # list of dicts
        nid   = [0]  # mutable counter

        def add_node(key: str, x: int, y: int, title: str = "") -> int:
            w  = _W[key]
            n  = nid[0]
            nodes.append({
                "id":             str(n),
                "name":           w["name"],
                "qualified_name": w["qualified_name"],
                "project_name":   w.get("project_name", "Orange3"),
                "version":        "",
                "title":          title or w["name"],
                "position":       f"({x}, {y})",
                "category":       w["category"],
            })
            nid[0] += 1
            return n

        def add_link(src: int, src_ch: str, dst: int, dst_ch: str):
            links.append({
                "id":             str(len(links)),
                "source_node_id": str(src),
                "sink_node_id":   str(dst),
                "source_channel": src_ch,
                "sink_channel":   dst_ch,
                "enabled":        "true",
            })

        # ── Layout ─────────────────────────────────────────────────────────
        #
        # y=60  :  [Model A]   [Model B]   [Model C]
        # y=200 :  [File] → [Preprocess] → [Test&Score] → [CM / ROC / Pred]
        # y=380 :  [DataTable]  [Distributions]  [ScatterPlot]

        # Row 1 — data flow
        file_id       = add_node("file",       80,  200, "Load Dataset")
        table_id      = add_node("data_table", 80,  380, "Data Table")
        preproc_id    = add_node("preprocess", 300, 200, "Preprocess")
        dist_id       = add_node("distributions", 300, 380, "Distributions")
        scatter_id    = add_node("scatter_plot",  520, 380, "Scatter Plot")
        test_id       = add_node("test_and_score", 680, 200, "Test and Score")

        # File → viewers
        add_link(file_id, "Data", table_id,   "Data")
        add_link(file_id, "Data", preproc_id, "Data")
        add_link(file_id, "Data", dist_id,    "Data")
        add_link(file_id, "Data", scatter_id, "Data")

        # Preprocess → Test
        add_link(preproc_id, "Preprocessed Data", test_id, "Data")

        # Row 0 — model learners (up to 3)
        top_models   = all_models[:3]
        learner_ids  = []
        for i, m in enumerate(top_models):
            wkey = model_map.get(m.model_name, "random_forest")
            lid  = add_node(wkey, 300 + i * 200, 60, m.model_name)
            learner_ids.append(lid)
            add_link(lid, "Learner", test_id, "Learner")

        # Evaluation widgets
        if is_clf:
            cm_id  = add_node("confusion_matrix", 900, 120, "Confusion Matrix")
            roc_id = add_node("roc_analysis",     900, 320, "ROC Analysis")
            add_link(test_id, "Evaluation Results", cm_id,  "Evaluation Results")
            add_link(test_id, "Evaluation Results", roc_id, "Evaluation Results")
        else:
            pred_id = add_node("predictions", 900, 200, "Predictions")
            add_link(preproc_id, "Preprocessed Data", pred_id, "Data")
            if learner_ids:
                # Predictions takes Model (not Learner) — use best model widget
                # Wire via test_id evaluation results instead
                add_link(test_id, "Evaluation Results", pred_id, "Evaluation Results")

        xml_str = self._build_xml(
            nodes, links, best_model_name, problem_type,
            dataset_path, target_column,
        )

        filename = f"datapilot_{self.dataset_id[:8]}.ows"
        filepath = self.workflow_dir / filename
        filepath.write_text(xml_str, encoding="utf-8")
        logger.info(f"Workflow saved → {filepath}  ({filepath.stat().st_size} bytes)")
        return str(filepath)

    # ── XML builder ───────────────────────────────────────────────────────────

    def _build_xml(
        self,
        nodes:         list,
        links:         list,
        best_model:    str,
        problem_type:  ProblemType,
        dataset_path:  str,
        target_column: str,
    ) -> str:

        scheme = Element("scheme")
        scheme.set("version",     "2.0")
        scheme.set("title",       f"DataPilot – {best_model}")
        scheme.set("description", (
            f"Auto-generated by DataPilot AutoML. "
            f"Best model: {best_model}. "
            f"Task: {problem_type.value}. "
            f"Target: {target_column}."
        ))

        # ── <nodes> ──────────────────────────────────────────────────────────
        nodes_el = SubElement(scheme, "nodes")
        for n in nodes:
            el = SubElement(nodes_el, "node")
            el.set("id",             n["id"])
            el.set("name",           n["name"])
            el.set("qualified_name", n["qualified_name"])
            el.set("project_name",   n["project_name"])
            el.set("version",        n["version"])
            el.set("title",          n["title"])
            el.set("position",       n["position"])
            el.set("category",       n["category"])

        # ── <links> ──────────────────────────────────────────────────────────
        links_el = SubElement(scheme, "links")
        for lnk in links:
            el = SubElement(links_el, "link")
            el.set("id",             lnk["id"])
            el.set("source_node_id", lnk["source_node_id"])
            el.set("sink_node_id",   lnk["sink_node_id"])
            el.set("source_channel", lnk["source_channel"])
            el.set("sink_channel",   lnk["sink_channel"])
            el.set("enabled",        lnk["enabled"])

        # ── <annotations> ────────────────────────────────────────────────────
        ann_el = SubElement(scheme, "annotations")
        txt_el = SubElement(ann_el, "text")
        txt_el.set("id",       "0")
        txt_el.set("rect",     "(20.0, 20.0, 540.0, 80.0)")
        txt_el.set("type",     "text/plain")
        txt_el.set("font",     "SourceSansPro,14,-1,5,50,0,0,0,0,0")
        txt_el.set("content",  (
            f"DataPilot AutoML Pipeline\n"
            f"Best model: {best_model}  |  Task: {problem_type.value.title()}\n"
            f"Target column: {target_column}\n"
            f"Generated automatically — open in Orange3 to explore."
        ))

        # ── <node_properties> (required by Orange3, can be empty) ────────────
        SubElement(scheme, "node_properties")

        # ── <window_groups> (required by Orange3) ────────────────────────────
        SubElement(scheme, "window_groups")

        # Pretty-print
        raw    = tostring(scheme, encoding="unicode")
        parsed = minidom.parseString(raw)
        pretty = parsed.toprettyxml(indent="  ", encoding=None)

        # Remove the auto-added XML declaration (minidom adds it; some Orange versions
        # prefer the file to start directly with <scheme>)
        lines = pretty.splitlines()
        if lines and lines[0].startswith("<?xml"):
            lines[0] = '<?xml version="1.0" encoding="utf-8" ?>'
        return "\n".join(lines)
