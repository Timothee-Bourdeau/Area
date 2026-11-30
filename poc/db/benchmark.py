import json
import random
import statistics
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import psycopg
import pymongo
import pymysql

USERS = 1000
WORKFLOWS = 10000
NODES = 40000
EXECUTIONS = 100000
REPEATS = 5
QUERIES = 200
CONCURRENCY_SECONDS = 2
CONCURRENCY_LEVELS = (10, 50, 100)
BATCH_SIZE = 1000


def percentile(values, percent):
    ordered = sorted(values)
    index = min(len(ordered) - 1, int(len(ordered) * percent))
    return ordered[index]


def metrics(latencies, elapsed, errors=0):
    milliseconds = [value * 1000 for value in latencies]
    return {
        "mean_ms": round(statistics.fmean(milliseconds), 3),
        "p50_ms": round(percentile(milliseconds, 0.50), 3),
        "p95_ms": round(percentile(milliseconds, 0.95), 3),
        "p99_ms": round(percentile(milliseconds, 0.99), 3),
        "tps": round(len(latencies) / elapsed, 1),
        "errors": errors,
    }


def median_run(runs, field):
    return sorted(runs, key=lambda run: run[field])[len(runs) // 2]


def chunks(rows):
    for index in range(0, len(rows), BATCH_SIZE):
        yield rows[index:index + BATCH_SIZE]


def dataset():
    random.seed(42)
    users = [(i, f"user{i}@area.test") for i in range(1, USERS + 1)]
    workflows = [
        (i, (i - 1) % USERS + 1, f"Workflow {i}", True)
        for i in range(1, WORKFLOWS + 1)
    ]
    nodes = [
        (i, (i - 1) % WORKFLOWS + 1, (i - 1) % 4, ("trigger" if i % 4 == 1 else "reaction"))
        for i in range(1, NODES + 1)
    ]
    executions = [
        (i, random.randint(1, WORKFLOWS), "success" if i % 5 else "failed")
        for i in range(1, EXECUTIONS + 1)
    ]
    return users, workflows, nodes, executions


class SQLDatabase:
    def __init__(self, name, connect, json_type="JSON"):
        self.name = name
        self.connect = connect
        self.json_type = json_type
        self.local = threading.local()

    def connection(self):
        if not hasattr(self.local, "connection"):
            self.local.connection = self.connect()
        return self.local.connection

    def execute(self, query, params=None, fetch=False):
        connection = self.connection()
        with connection.cursor() as cursor:
            cursor.execute(query, params)
            result = cursor.fetchall() if fetch else cursor.rowcount
        connection.commit()
        return result

    def reset(self):
        connection = self.connection()
        with connection.cursor() as cursor:
            for table in ("executions", "workflow_nodes", "workflows", "users"):
                cursor.execute(f"DROP TABLE IF EXISTS {table}")
            cursor.execute("CREATE TABLE users (id INT PRIMARY KEY, email VARCHAR(255) NOT NULL UNIQUE)")
            cursor.execute(
                "CREATE TABLE workflows (id INT PRIMARY KEY, user_id INT NOT NULL, "
                "name VARCHAR(255) NOT NULL, enabled BOOLEAN NOT NULL, "
                "FOREIGN KEY (user_id) REFERENCES users(id))"
            )
            cursor.execute("CREATE INDEX workflows_user_id ON workflows(user_id)")
            cursor.execute(
                "CREATE TABLE workflow_nodes (id INT PRIMARY KEY, workflow_id INT NOT NULL, "
                "position INT NOT NULL, type VARCHAR(20) NOT NULL, "
                "FOREIGN KEY (workflow_id) REFERENCES workflows(id))"
            )
            cursor.execute("CREATE INDEX nodes_workflow_id ON workflow_nodes(workflow_id)")
            cursor.execute(
                "CREATE TABLE executions (id INT PRIMARY KEY, workflow_id INT NOT NULL, "
                "status VARCHAR(20) NOT NULL, FOREIGN KEY (workflow_id) REFERENCES workflows(id))"
            )
        connection.commit()

    def insert_many(self, table, columns, rows):
        placeholders = ",".join(["%s"] * len(columns))
        query = f"INSERT INTO {table} ({','.join(columns)}) VALUES ({placeholders})"
        connection = self.connection()
        for batch in chunks(rows):
            with connection.cursor() as cursor:
                cursor.executemany(query, batch)
            connection.commit()

    def load(self, data):
        users, workflows, nodes, executions = data
        self.insert_many("users", ("id", "email"), users)
        self.insert_many("workflows", ("id", "user_id", "name", "enabled"), workflows)
        self.insert_many("workflow_nodes", ("id", "workflow_id", "position", "type"), nodes)
        self.insert_many("executions", ("id", "workflow_id", "status"), executions)

    def select(self, user_id):
        return self.execute("SELECT * FROM workflows WHERE user_id = %s", (user_id,), fetch=True)

    def update(self, user_id):
        return self.execute("UPDATE workflows SET enabled = NOT enabled WHERE user_id = %s", (user_id,))

    def join(self, user_id):
        return self.execute(
            "SELECT w.id, w.name, n.type FROM workflows w "
            "JOIN workflow_nodes n ON w.id = n.workflow_id WHERE w.user_id = %s",
            (user_id,), fetch=True,
        )

    def version(self):
        if self.name == "postgresql":
            return self.execute("SHOW server_version", fetch=True)[0][0]
        return self.execute("SELECT VERSION()", fetch=True)[0][0]


class MongoDatabase:
    name = "mongodb"

    def __init__(self):
        self.client = pymongo.MongoClient(
            "mongodb://mongodb:27017",
            maxPoolSize=150,
            w=1,
            journal=True,
        )
        self.db = self.client.area

    def reset(self):
        for collection in ("users", "workflows", "workflow_nodes", "executions"):
            self.db[collection].drop()
        self.db.users.create_index("email", unique=True)
        self.db.workflows.create_index("user_id")
        self.db.workflow_nodes.create_index("workflow_id")

    def insert_many(self, name, columns, rows):
        for batch in chunks(rows):
            documents = []
            for row in batch:
                document = dict(zip(columns, row))
                document["_id"] = document.pop("id")
                documents.append(document)
            self.db[name].insert_many(documents)

    def load(self, data):
        users, workflows, nodes, executions = data
        self.insert_many("users", ("id", "email"), users)
        self.insert_many("workflows", ("id", "user_id", "name", "enabled"), workflows)
        self.insert_many("workflow_nodes", ("id", "workflow_id", "position", "type"), nodes)
        self.insert_many("executions", ("id", "workflow_id", "status"), executions)

    def select(self, user_id):
        return list(self.db.workflows.find({"user_id": user_id}))

    def update(self, user_id):
        return self.db.workflows.update_many(
            {"user_id": user_id},
            [{"$set": {"enabled": {"$not": ["$enabled"]}}}],
        )

    def join(self, user_id):
        return list(self.db.workflows.aggregate([
            {"$match": {"user_id": user_id}},
            {"$lookup": {
                "from": "workflow_nodes",
                "localField": "_id",
                "foreignField": "workflow_id",
                "as": "nodes",
            }},
            {"$unwind": "$nodes"},
            {"$project": {"name": 1, "type": "$nodes.type"}},
        ]))

    def version(self):
        return self.client.server_info()["version"]


def run_queries(operation, expected_count=None):
    latencies = []
    errors = 0
    started = time.perf_counter()
    for index in range(QUERIES):
        user_id = index % USERS + 1
        before = time.perf_counter()
        try:
            result = operation(user_id)
            if expected_count is not None and len(result) != expected_count:
                errors += 1
        except Exception:
            errors += 1
        latencies.append(time.perf_counter() - before)
    return metrics(latencies, time.perf_counter() - started, errors)


def run_concurrency(database, workers, workflows_per_user):
    stop_at = time.perf_counter() + CONCURRENCY_SECONDS
    latencies = []
    errors = 0
    lock = threading.Lock()

    def worker(seed):
        nonlocal errors
        random_generator = random.Random(seed)
        local_latencies = []
        local_errors = 0
        while time.perf_counter() < stop_at:
            user_id = random_generator.randint(1, USERS)
            before = time.perf_counter()
            try:
                if len(database.select(user_id)) != workflows_per_user:
                    local_errors += 1
            except Exception:
                local_errors += 1
            local_latencies.append(time.perf_counter() - before)
        with lock:
            latencies.extend(local_latencies)
            errors += local_errors

    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=workers) as executor:
        list(executor.map(worker, range(workers)))
    return metrics(latencies, time.perf_counter() - started, errors)


def benchmark(database, data):
    print(f"\n=== {database.name} {database.version()} ===", flush=True)
    insert_runs = []
    for repeat in range(REPEATS):
        database.reset()
        started = time.perf_counter()
        database.load(data)
        elapsed = time.perf_counter() - started
        insert_runs.append({"total_ms": round(elapsed * 1000, 1), "rows_per_s": round(sum(map(len, data)) / elapsed, 1)})
        print(f"  INSERT {repeat + 1}/{REPEATS}: {elapsed:.2f} s", flush=True)

    workflows_per_user = WORKFLOWS // USERS
    nodes_per_user = NODES // USERS

    for user_id in range(1, 21):
        database.select(user_id)
        database.join(user_id)

    result = {
        "version": str(database.version()),
        "insert": median_run(insert_runs, "total_ms"),
    }
    for name, operation, expected in (
        ("select", database.select, workflows_per_user),
        ("update", database.update, None),
        ("join", database.join, nodes_per_user),
    ):
        runs = [run_queries(operation, expected) for _ in range(REPEATS)]
        result[name] = median_run(runs, "mean_ms")

    result["concurrency"] = {}
    for workers in CONCURRENCY_LEVELS:
        runs = [run_concurrency(database, workers, workflows_per_user) for _ in range(REPEATS)]
        result["concurrency"][str(workers)] = median_run(runs, "tps")
    return result


def print_summary(results):
    print("\nTEMPS MOYENS (ms)")
    print(f"{'Base':<12} {'INSERT':>12} {'SELECT':>10} {'UPDATE':>10} {'JOIN':>10}")
    for name, result in results.items():
        print(f"{name:<12} {result['insert']['total_ms']:>12.1f} "
              f"{result['select']['mean_ms']:>10.3f} {result['update']['mean_ms']:>10.3f} "
              f"{result['join']['mean_ms']:>10.3f}")

    print("\nCONCURRENCE (transactions/s)")
    print(f"{'Base':<12} {'10 users':>12} {'50 users':>12} {'100 users':>12}")
    for name, result in results.items():
        concurrency = result["concurrency"]
        print(f"{name:<12} {concurrency['10']['tps']:>12.1f} "
              f"{concurrency['50']['tps']:>12.1f} {concurrency['100']['tps']:>12.1f}")


def main():
    data = dataset()
    databases = [
        SQLDatabase("postgresql", lambda: psycopg.connect(
            "postgresql://area:area@postgres:5432/area")),
        SQLDatabase("mysql", lambda: pymysql.connect(
            host="mysql", user="area", password="area", database="area")),
        SQLDatabase("mariadb", lambda: pymysql.connect(
            host="mariadb", user="area", password="area", database="area")),
        MongoDatabase(),
    ]

    results = {}
    for database in databases:
        results[database.name] = benchmark(database, data)

    output = {
        "configuration": {
            "users": USERS,
            "workflows": WORKFLOWS,
            "nodes": NODES,
            "executions": EXECUTIONS,
            "repeats": REPEATS,
            "queries_per_test": QUERIES,
            "concurrency_seconds": CONCURRENCY_SECONDS,
        },
        "results": results,
    }
    Path("results").mkdir(exist_ok=True)
    Path("results/results.json").write_text(json.dumps(output, indent=2), encoding="utf-8")
    print_summary(results)
    print("\nRésultats enregistrés dans results/results.json")


if __name__ == "__main__":
    main()
