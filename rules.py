"""Ring rules shared by build.py and scripts/nudge.py.

Numbers live in config.json. web/logic.js applies the same rules in the page;
tests/cases.json is run against both, so they can't drift apart.
"""
RINGS = ["Inner", "Close", "Keep", "Wide"]


def classify(days, ring, th):
    """In touch / slipping / gone quiet, from days since last contact."""
    if days is None:
        return "nodata"
    t = th[ring]
    return "live" if days <= t else "drifting" if days <= 2 * t else "dormant"


def seen_as(days, th):
    """The ring this much contact looks like."""
    if days is None:
        return None
    return next((r for r in RINGS if days <= th[r]), "none")


def is_urgent(ring, state, turn, since_me, th):
    if ring not in th:
        return False
    return bool((turn and since_me is not None and since_me >= th[ring])
                or (state == "dormant" and ring in ("Inner", "Close")))


def logs_of(action):
    """Every contact logged in the app, oldest record format included."""
    a = action or {}
    logs = a.get("logs") or ([a["logged"]] if a.get("logged") else [])
    return [x for x in logs if isinstance(x, dict) and x.get("date") and x.get("channel")]


def handled_since(action, since, today):
    """True if the app says this person needs no nudge: done, logged, snoozed or out."""
    a = action or {}
    return bool((a.get("done") or "") >= since
                or any(x["date"] >= since for x in logs_of(a))
                or (a.get("snoozeUntil") or "") > today
                or a.get("ring") == "Out")
