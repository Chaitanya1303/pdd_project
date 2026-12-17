import base64
import io
import os
import unittest
from unittest.mock import patch

from fastapi.testclient import TestClient
from PIL import Image
import torch
from torchvision import transforms

import app


class ConstantModel(torch.nn.Module):
    def forward(self, image):
        return torch.tensor([[0.0, 1.0]])


class ServiceTests(unittest.TestCase):
    def setUp(self):
        self.environ = patch.dict(os.environ, {"VISION_API_TOKEN": "a" * 32, "VISION_MODEL_PATH": "test.pt"})
        self.environ.start()
        model = {"network": ConstantModel(), "labels": ["redness", "flaking"], "analysis_type": "skin",
                 "transform": transforms.ToTensor(), "id": "resnet18-test"}
        self.loader = patch.object(app, "load_model", return_value=model)
        self.loader.start()
        self.client = TestClient(app.app)
        self.client.__enter__()
        self.headers = {"Authorization": "Bearer " + "a" * 32}
        stream = io.BytesIO()
        Image.new("RGB", (4, 4), "white").save(stream, format="PNG")
        self.image = "data:image/png;base64," + base64.b64encode(stream.getvalue()).decode()

    def tearDown(self):
        self.client.__exit__(None, None, None)
        self.loader.stop()
        self.environ.stop()

    def test_independent_scores_and_model_scope(self):
        response = self.client.post("/predict", headers=self.headers,
                                    json={"image": self.image, "analysisType": "skin"})
        self.assertEqual(response.status_code, 200)
        payload = response.json()
        self.assertEqual(payload["analysis_type"], "skin")
        self.assertAlmostEqual(payload["scores"]["redness"], 0.5)
        self.assertGreater(sum(payload["scores"].values()), 1.0)
        response = self.client.post("/predict", headers=self.headers,
                                    json={"image": self.image, "analysisType": "hair"})
        self.assertEqual(response.status_code, 422)

    def test_auth_and_input_validation(self):
        body = {"image": self.image, "analysisType": "skin"}
        self.assertEqual(self.client.post("/predict", json=body).status_code, 401)
        body["image"] = "data:image/jpeg;base64," + self.image.split(",", 1)[1]
        self.assertEqual(self.client.post("/predict", headers=self.headers, json=body).status_code, 400)
        body["image"] = "data:image/png;base64,%%%"
        self.assertEqual(self.client.post("/predict", headers=self.headers, json=body).status_code, 400)

    def test_multiclass_scores_are_normalized(self):
        self.client.app.state.model["output_mode"] = "multiclass"
        response = self.client.post("/predict", headers=self.headers,
                                    json={"image": self.image, "analysisType": "skin"})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["output_mode"], "multiclass")
        self.assertAlmostEqual(sum(response.json()["scores"].values()), 1.0, places=6)


if __name__ == "__main__":
    unittest.main()
