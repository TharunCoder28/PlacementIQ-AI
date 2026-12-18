import os
import json
import numpy as np
import faiss
from langchain_text_splitters import RecursiveCharacterTextSplitter
from google import genai
from ..core.config import settings


class FaissRagService:
    """FAISS vector store synchronized with knowledge_documents metadata."""

    def __init__(self, index_dir: str = settings.FAISS_INDEX_DIR):
        self.index_dir = index_dir
        os.makedirs(self.index_dir, exist_ok=True)
        self.index_path = os.path.join(self.index_dir, "knowledge.index")
        self.meta_path = os.path.join(self.index_dir, "chunks_meta.json")
        self.splitter = RecursiveCharacterTextSplitter(chunk_size=600, chunk_overlap=100)
        self.chunks_meta: list[dict] = []
        self.index = None
        self._load()

    def _load(self):
        if os.path.exists(self.index_path) and os.path.exists(self.meta_path):
            self.index = faiss.read_index(self.index_path)
            with open(self.meta_path, "r", encoding="utf-8") as f:
                self.chunks_meta = json.load(f)

    def _save(self):
        if self.index is not None:
            faiss.write_index(self.index, self.index_path)
        with open(self.meta_path, "w", encoding="utf-8") as f:
            json.dump(self.chunks_meta, f)

    def _embed(self, texts: list[str]) -> np.ndarray:
        if not settings.GEMINI_API_KEY:
            raise RuntimeError("GEMINI_API_KEY is not configured for embedding generation.")
        client = genai.Client(api_key=settings.GEMINI_API_KEY)
        vectors = []
        for t in texts:
            res = client.models.embed_content(model="gemini-embedding-2", contents=t[:8000])
            vectors.append(res.embeddings[0].values)
        arr = np.array(vectors, dtype="float32")
        faiss.normalize_L2(arr)
        return arr

    def add_document(self, doc_id: str, title: str, category: str, text: str) -> int:
        chunks = self.splitter.split_text(text)
        if not chunks:
            return 0
        vectors = self._embed(chunks)
        if self.index is None:
            self.index = faiss.IndexFlatIP(vectors.shape[1])
        self.index.add(vectors)
        for idx, chunk in enumerate(chunks):
            self.chunks_meta.append(
                {
                    "doc_id": doc_id,
                    "title": title,
                    "category": category,
                    "chunk_index": idx,
                    "text": chunk,
                }
            )
        self._save()
        return len(chunks)

    def query(self, question: str, top_k: int = 4) -> list[dict]:
        if self.index is None or self.index.ntotal == 0:
            return []
        q_vec = self._embed([question])
        scores, indices = self.index.search(q_vec, min(top_k, self.index.ntotal))
        results = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.chunks_meta):
                continue
            item = dict(self.chunks_meta[idx])
            item["score"] = float(score)
            results.append(item)
        return results
