"""Compare identical onset features. Use an isolated pymatchmaker 0.5.2 environment."""
import json
import sys

import numpy as np
# Disable optional synthesis before Partitura import to avoid an unrelated soundfont download.
sys.modules["fluidsynth"] = None
from matchmaker.dp.oltw_arzt import OnlineTimeWarpingArztEvent

data = json.load(sys.stdin)
notes = data["reference"]
vectors = np.eye(128, dtype=np.float32)
features = vectors[[note["midi"] for note in notes]]
quarters = np.array([note["quarter"] for note in notes], dtype=np.float32)
for case in data["cases"]:
    aligner = OnlineTimeWarpingArztEvent(reference_features=features, score_positions=quarters)
    local = []
    arzt = []
    for event in case["events"]:
        aligner.step(vectors[event["midi"]])
        local.append(event["actual"] == event["expected"])
        arzt.append(notes[aligner.current_index]["index"] == event["expected"])
    print(case["name"], len(local), "local", sum(local), "arzt", sum(arzt))
    for label, hits in [("local", local), ("arzt", arzt)]:
        start = None
        for event, hit in zip(case["events"], hits):
            if not hit and start is None:
                start = event["ms"]
            if hit and start is not None:
                print(label, "recovery_ms", event["ms"] - start)
                start = None
        if start is not None:
            print(label, "not recovered")
