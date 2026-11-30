import json
from pathlib import Path

workflows = [
    {
        "id": index,
        "name": f"Workflow {index}",
        "description": f"AREA test workflow {index}",
        "enabled": index % 2 == 0,
        "service": "demo-service" if index % 3 else "mail-service",
    }
    for index in range(1, 101)
]

Path(__file__).with_name("workflows.json").write_text(
    json.dumps(workflows, indent=2) + "\n", encoding="utf-8"
)
print("Generated 100 workflows")
