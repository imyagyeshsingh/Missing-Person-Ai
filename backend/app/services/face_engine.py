from pathlib import Path

import cv2
import numpy as np
import insightface


BASE_DIR = Path(__file__).resolve().parents[2]
MODELS_DIR = BASE_DIR / "models"


class DetectedFace(np.ndarray):
    """
    Subclass of numpy ndarray (15 elements: x, y, w, h, 5 landmarks (10 floats), score)
    holding reference to the InsightFace Face object.
    This guarantees backwards compatibility with face[2]*face[3], face[:4], face[-1].
    """

    def __new__(cls, face_obj):
        x1, y1, x2, y2 = face_obj.bbox
        w = max(0.0, float(x2 - x1))
        h = max(0.0, float(y2 - y1))
        score = (
            float(face_obj.det_score)
            if hasattr(face_obj, "det_score")
            else 1.0
        )
        kps = (
            face_obj.kps.flatten()
            if hasattr(face_obj, "kps") and face_obj.kps is not None
            else np.zeros(10, dtype=np.float32)
        )

        data = [x1, y1, w, h] + list(kps) + [score]
        obj = np.asarray(data, dtype=np.float32).view(cls)
        obj.insight_face = face_obj
        return obj


class FaceEngine:
    """
    Face Recognition & Detection Engine using InsightFace's buffalo_l model pack.
    Combines SCRFD (det_10g.onnx) for face detection and ArcFace (w600k_r50.onnx)
    for high-accuracy face feature extraction and matching.
    """

    def __init__(self):
        self.min_face_size = 45

        # Check if buffalo_l exists in backend/models/buffalo_l or download if needed
        buffalo_local = MODELS_DIR / "buffalo_l"
        if buffalo_local.exists():
            root_dir = str(BASE_DIR)
        else:
            root_dir = None

        try:
            self.app = insightface.app.FaceAnalysis(
                name="buffalo_l",
                root=root_dir,
                allowed_modules=["detection", "recognition"],
                providers=["CPUExecutionProvider"],
            )
        except Exception:
            # Fallback to default user directory download/load
            self.app = insightface.app.FaceAnalysis(
                name="buffalo_l",
                allowed_modules=["detection", "recognition"],
                providers=["CPUExecutionProvider"],
            )

        self.app.prepare(ctx_id=0, det_size=(640, 640))

    def detect_faces(
        self,
        image,
        filter_small=True,
    ):
        if image is None or image.size == 0:
            return []

        raw_faces = self.app.get(image)
        if not raw_faces:
            return []

        faces = [DetectedFace(f) for f in raw_faces]

        if filter_small:
            faces = [
                face
                for face in faces
                if (
                    face[2] >= self.min_face_size
                    and face[3] >= self.min_face_size
                )
            ]

        return faces

    def get_embedding(
        self,
        image,
        face=None,
    ):
        if image is None:
            return None

        # 1. Direct retrieval if DetectedFace contains InsightFace object
        if (
            face is not None
            and hasattr(face, "insight_face")
            and getattr(face, "insight_face", None) is not None
        ):
            emb = getattr(face.insight_face, "embedding", None)
            if emb is not None:
                return emb.flatten().astype(np.float32)

        # 2. Extract bounding box crop if face array is given
        if face is not None and len(face) >= 4:
            x, y, w, h = map(int, face[:4])
            height, width = image.shape[:2]
            x1, y1 = max(0, x), max(0, y)
            x2, y2 = min(width, x + w), min(height, y + h)

            if x2 > x1 and y2 > y1:
                crop = image[y1:y2, x1:x2]
                if crop.size > 0:
                    detected = self.app.get(crop)
                    if detected and detected[0].embedding is not None:
                        return detected[0].embedding.flatten().astype(
                            np.float32
                        )

        # 3. Otherwise detect directly on image and return largest face embedding
        detected = self.app.get(image)
        if detected:
            largest = max(
                detected,
                key=lambda f: (f.bbox[2] - f.bbox[0]) * (f.bbox[3] - f.bbox[1]),
            )
            if largest.embedding is not None:
                return largest.embedding.flatten().astype(np.float32)

        return None

    def compare(
        self,
        embedding1,
        embedding2,
    ):
        if embedding1 is None or embedding2 is None:
            return 0.0

        a = np.asarray(
            embedding1,
            dtype=np.float32,
        ).flatten()

        b = np.asarray(
            embedding2,
            dtype=np.float32,
        ).flatten()

        norm_a = np.linalg.norm(a)
        norm_b = np.linalg.norm(b)

        if norm_a == 0 or norm_b == 0:
            return 0.0

        a = a / norm_a
        b = b / norm_b

        return float(np.dot(a, b))


face_engine = FaceEngine()