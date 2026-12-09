from unittest.mock import patch
from app.services import database as db_mod
from app.services.database import DatabaseService
from app.routers.auth import _hash_password, _verify_password


class _FakeInsertResult:
    def __init__(self, deleted_count=0):
        self.deleted_count = deleted_count


class _FakeMongoCollection:
    def __init__(self):
        self.docs = {}

    def find_one(self, query):
        doc_id = query.get("_id")
        doc = self.docs.get(doc_id)
        return dict(doc) if doc is not None else None

    def find(self, query):
        if not query:
            return [dict(v) for v in self.docs.values()]
        results = []
        for doc in self.docs.values():
            match = True
            for field, cond in query.items():
                val = doc.get(field)
                if isinstance(cond, dict):
                    if "$ne" in cond and val == cond["$ne"]:
                        match = False
                    if "$in" in cond and val not in cond["$in"]:
                        match = False
                else:
                    if isinstance(val, list):
                        if cond not in val:
                            match = False
                    elif val != cond:
                        match = False
            if match:
                results.append(dict(doc))
        return results

    def replace_one(self, query, doc, upsert=False):
        doc_id = query["_id"]
        if doc_id in self.docs or upsert:
            self.docs[doc_id] = dict(doc)

    def find_one_and_update(self, query, update, return_document=None):
        doc_id = query["_id"]
        if doc_id not in self.docs:
            return None
        self.docs[doc_id].update(update.get("$set", {}))
        return dict(self.docs[doc_id])

    def delete_one(self, query):
        doc_id = query["_id"]
        if doc_id in self.docs:
            del self.docs[doc_id]
            return _FakeInsertResult(deleted_count=1)
        return _FakeInsertResult(deleted_count=0)


class _FakeMongoDB:
    def __init__(self):
        self.collections = {}

    def __getitem__(self, name):
        if name not in self.collections:
            self.collections[name] = _FakeMongoCollection()
        return self.collections[name]


def test_mongodb_crud_and_queries():
    fake_db = _FakeMongoDB()
    with patch.object(db_mod, "_get_mongo_db", return_value=fake_db), \
         patch.object(db_mod.settings, "MONGODB_URI", "mongodb+srv://user:pass@cluster.mongodb.net/"):
        assert DatabaseService.is_mongodb_active() is True

        created = DatabaseService.create_document("users", "u1", {
            "id": "u1",
            "email": "alice@mediconnect.com",
            "displayName": "Alice",
            "role": "patient",
            "tags": ["vip", "verified"]
        })
        assert created["email"] == "alice@mediconnect.com"
        assert "_id" not in created

        fetched = DatabaseService.get_document("users", "u1")
        assert fetched is not None
        assert fetched["displayName"] == "Alice"
        assert "_id" not in fetched

        DatabaseService.create_document("users", "u2", {
            "id": "u2",
            "email": "bob@mediconnect.com",
            "displayName": "Bob",
            "role": "doctor",
            "tags": ["cardiology"]
        })

        assert len(DatabaseService.list_documents("users")) == 2
        assert len(DatabaseService.query_documents("users", "email", "==", "alice@mediconnect.com")) == 1
        assert len(DatabaseService.query_documents("users", "role", "!=", "doctor")) == 1
        assert len(DatabaseService.query_documents("users", "tags", "array_contains", "vip")) == 1
        assert len(DatabaseService.query_documents("users", "role", "in", ["patient", "admin"])) == 1

        updated = DatabaseService.update_document("users", "u1", {"displayName": "Alice Updated"})
        assert updated is not None
        assert updated["displayName"] == "Alice Updated"
        assert "_id" not in updated

        assert DatabaseService.delete_document("users", "u1") is True
        assert DatabaseService.get_document("users", "u1") is None
        assert DatabaseService.delete_document("users", "missing") is False


def test_password_hashing_and_verification():
    hashed = _hash_password("SuperSecret123")
    assert "$" in hashed
    assert "SuperSecret123" not in hashed
    assert _verify_password("SuperSecret123", hashed) is True
    assert _verify_password("WrongPassword", hashed) is False
