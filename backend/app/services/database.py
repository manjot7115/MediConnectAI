import os
import json
import sqlite3
import logging
from typing import Any, Dict, List, Optional
from pymongo import MongoClient, ReturnDocument
from app.config import settings

logger = logging.getLogger("mediconnect_db")
logging.basicConfig(level=logging.INFO)

DB_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "data")
os.makedirs(DB_DIR, exist_ok=True)
SQLITE_DB_PATH = getattr(settings, "SQLITE_DB_PATH", os.path.join(DB_DIR, "mediconnect.db"))

_mongo_client: Optional[MongoClient] = None


def _get_mongo_db():
    """Returns the configured MongoDB Atlas database handle, or None when MONGODB_URI is unset."""
    global _mongo_client
    uri = (getattr(settings, "MONGODB_URI", "") or "").strip()
    if not uri:
        return None

    if _mongo_client is None:
        _mongo_client = MongoClient(
            uri,
            serverSelectionTimeoutMS=8000,
            connectTimeoutMS=8000,
            socketTimeoutMS=15000,
        )
        _mongo_client.admin.command("ping")
        logger.info(f"Connected to MongoDB Atlas database: {settings.MONGODB_DB_NAME}")

    return _mongo_client[settings.MONGODB_DB_NAME]


def reset_mongo_client():
    """Closes and clears the cached MongoClient (useful after config changes or in tests)."""
    global _mongo_client
    if _mongo_client is not None:
        try:
            _mongo_client.close()
        except Exception:
            pass
        _mongo_client = None


def _strip_mongo_id(doc: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if doc is None:
        return None
    cleaned = dict(doc)
    cleaned.pop("_id", None)
    return cleaned


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(SQLITE_DB_PATH, timeout=20.0, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode = WAL;")
    conn.execute("PRAGMA synchronous = NORMAL;")
    return conn


def init_db():
    """Initializes SQLite fallback table (used only when MONGODB_URI is not configured)."""
    if (getattr(settings, "MONGODB_URI", "") or "").strip():
        return
    conn = get_connection()
    try:
        with conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS documents (
                    collection TEXT NOT NULL,
                    doc_id TEXT NOT NULL,
                    data TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    PRIMARY KEY (collection, doc_id)
                );
            """)
            conn.execute("CREATE INDEX IF NOT EXISTS idx_col_doc ON documents(collection, doc_id);")
            conn.execute("CREATE INDEX IF NOT EXISTS idx_collection ON documents(collection);")
        logger.info(f"SQLite fallback database initialized at: {SQLITE_DB_PATH}")
    except Exception as e:
        logger.error(f"Error initializing SQLite database: {e}")
    finally:
        conn.close()


init_db()


class DatabaseService:
    @staticmethod
    def is_mongodb_active() -> bool:
        return bool((getattr(settings, "MONGODB_URI", "") or "").strip())

    @staticmethod
    def get_document(collection: str, doc_id: str) -> Optional[Dict[str, Any]]:
        db = _get_mongo_db()
        if db is not None:
            try:
                doc = db[collection].find_one({"_id": str(doc_id)})
                return _strip_mongo_id(doc)
            except Exception as e:
                logger.error(f"MongoDB get_document error {collection}/{doc_id}: {e}")
                return None

        conn = get_connection()
        try:
            cur = conn.execute(
                "SELECT data FROM documents WHERE collection = ? AND doc_id = ?",
                (collection, str(doc_id)),
            )
            row = cur.fetchone()
            return json.loads(row["data"]) if row else None
        except Exception as e:
            logger.error(f"Error getting document {collection}/{doc_id}: {e}")
            return None
        finally:
            conn.close()

    @staticmethod
    def list_documents(collection: str) -> List[Dict[str, Any]]:
        db = _get_mongo_db()
        if db is not None:
            try:
                return [_strip_mongo_id(d) for d in db[collection].find({}) if d is not None]
            except Exception as e:
                logger.error(f"MongoDB list_documents error for {collection}: {e}")
                return []

        conn = get_connection()
        try:
            cur = conn.execute(
                "SELECT data FROM documents WHERE collection = ? ORDER BY rowid ASC",
                (collection,),
            )
            return [json.loads(r["data"]) for r in cur.fetchall()]
        except Exception as e:
            logger.error(f"Error listing documents for {collection}: {e}")
            return []
        finally:
            conn.close()

    @staticmethod
    def create_document(collection: str, doc_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
        id_key = f"{collection[:-1]}Id" if f"{collection[:-1]}Id" in data else "id"
        data_copy = dict(data)
        if id_key not in data_copy and "id" not in data_copy:
            data_copy[id_key] = str(doc_id)

        db = _get_mongo_db()
        if db is not None:
            try:
                mongo_doc = dict(data_copy)
                mongo_doc["_id"] = str(doc_id)
                db[collection].replace_one({"_id": str(doc_id)}, mongo_doc, upsert=True)
                return data_copy
            except Exception as e:
                logger.error(f"MongoDB create_document error {collection}/{doc_id}: {e}")
                return data_copy

        conn = get_connection()
        json_str = json.dumps(data_copy, default=str)
        try:
            with conn:
                conn.execute("""
                    INSERT INTO documents (collection, doc_id, data, updated_at)
                    VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                    ON CONFLICT(collection, doc_id) DO UPDATE SET
                        data = excluded.data,
                        updated_at = CURRENT_TIMESTAMP
                """, (collection, str(doc_id), json_str))
            return data_copy
        except Exception as e:
            logger.error(f"Error creating document {collection}/{doc_id}: {e}")
            return data_copy
        finally:
            conn.close()

    @staticmethod
    def update_document(collection: str, doc_id: str, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        db = _get_mongo_db()
        if db is not None:
            try:
                update_fields = {k: v for k, v in data.items() if k != "_id"}
                updated = db[collection].find_one_and_update(
                    {"_id": str(doc_id)},
                    {"$set": update_fields},
                    return_document=ReturnDocument.AFTER,
                )
                return _strip_mongo_id(updated)
            except Exception as e:
                logger.error(f"MongoDB update_document error {collection}/{doc_id}: {e}")
                return None

        conn = get_connection()
        try:
            existing = DatabaseService.get_document(collection, doc_id)
            if existing is None:
                return None

            existing.update(data)
            json_str = json.dumps(existing, default=str)
            with conn:
                conn.execute("""
                    UPDATE documents
                    SET data = ?, updated_at = CURRENT_TIMESTAMP
                    WHERE collection = ? AND doc_id = ?
                """, (json_str, collection, str(doc_id)))
            return existing
        except Exception as e:
            logger.error(f"Error updating document {collection}/{doc_id}: {e}")
            return None
        finally:
            conn.close()

    @staticmethod
    def delete_document(collection: str, doc_id: str) -> bool:
        db = _get_mongo_db()
        if db is not None:
            try:
                res = db[collection].delete_one({"_id": str(doc_id)})
                return res.deleted_count > 0
            except Exception as e:
                logger.error(f"MongoDB delete_document error {collection}/{doc_id}: {e}")
                return False

        conn = get_connection()
        try:
            with conn:
                cur = conn.execute(
                    "DELETE FROM documents WHERE collection = ? AND doc_id = ?",
                    (collection, str(doc_id)),
                )
                return cur.rowcount > 0
        except Exception as e:
            logger.error(f"Error deleting document {collection}/{doc_id}: {e}")
            return False
        finally:
            conn.close()

    @staticmethod
    def query_documents(collection: str, field: str, op: str, value: Any) -> List[Dict[str, Any]]:
        """
        Executes query matching on documents in MongoDB Atlas (or SQLite fallback).
        Supports '==', '!=', 'array_contains', 'in'.
        """
        db = _get_mongo_db()
        if db is not None:
            try:
                mongo_filter: Optional[Dict[str, Any]] = None
                if op in {"==", "array_contains"}:
                    mongo_filter = {field: value}
                elif op == "!=":
                    mongo_filter = {field: {"$ne": value}}
                elif op == "in" and isinstance(value, list):
                    mongo_filter = {field: {"$in": value}}

                if mongo_filter is None:
                    return []
                return [_strip_mongo_id(d) for d in db[collection].find(mongo_filter) if d is not None]
            except Exception as e:
                logger.error(f"MongoDB query_documents error on {collection}: {e}")
                return []

        all_docs = DatabaseService.list_documents(collection)
        results = []
        for doc in all_docs:
            val = doc.get(field)
            if op == "==":
                if val == value:
                    results.append(doc)
            elif op == "!=":
                if val != value:
                    results.append(doc)
            elif op == "array_contains":
                if isinstance(val, list) and value in val:
                    results.append(doc)
            elif op == "in":
                if isinstance(value, list) and val in value:
                    results.append(doc)
        return results

    @staticmethod
    def seed_from_json_if_empty():
        """Automatically imports existing mock data files into the active database if empty."""
        collections = ["hospitals", "doctors", "users", "patients", "reviews", "appointments"]
        for col in collections:
            count = len(DatabaseService.list_documents(col))
            if count == 0:
                json_path = os.path.join(DB_DIR, f"{col}.json")
                if os.path.exists(json_path):
                    try:
                        with open(json_path, "r", encoding="utf-8") as f:
                            items = json.load(f)
                            for item in items:
                                doc_id = (
                                    item.get("id")
                                    or item.get(f"{col[:-1]}Id")
                                    or str(item.get("hospitalId"))
                                    or str(item.get("doctorId"))
                                    or str(item.get("userId"))
                                    or str(item.get("patientId"))
                                    or str(item.get("reviewId"))
                                    or str(item.get("appointmentId"))
                                )
                                if doc_id:
                                    DatabaseService.create_document(col, str(doc_id), item)
                        logger.info(f"Imported {len(items)} records into collection '{col}' from {col}.json")
                    except Exception as e:
                        logger.error(f"Failed to import {json_path}: {e}")
