import numpy as np


def cosine_similarity(vec_a: list[float], vec_b: list[float]) -> float:
    if not vec_a or not vec_b or len(vec_a) != len(vec_b):
        return 0.0
    a = np.array(vec_a, dtype="float32")
    b = np.array(vec_b, dtype="float32")
    denom = float(np.linalg.norm(a) * np.linalg.norm(b))
    if denom == 0.0:
        return 0.0
    return float(np.dot(a, b) / denom)


def classify_skills(
    student_skills: list[str],
    required_skills: list[str],
    preferred_skills: list[str],
) -> dict:
    student_norm = {s.strip().lower(): s.strip() for s in student_skills if s.strip()}
    targets = list(dict.fromkeys([*required_skills, *preferred_skills]))

    strongly_matched = []
    partially_matched = []
    missing_skills = []

    for target in targets:
        t_low = target.strip().lower()
        if t_low in student_norm:
            strongly_matched.append(target)
        elif any(t_low in sn or sn in t_low for sn in student_norm if len(sn) >= 3):
            partially_matched.append(target)
        else:
            missing_skills.append(target)

    req_matched = sum(
        1 for r in required_skills if r in strongly_matched or r in partially_matched
    )
    req_coverage = 100 if not required_skills else round((req_matched / len(required_skills)) * 100)

    return {
        "strongly_matched": strongly_matched,
        "partially_matched": partially_matched,
        "missing_skills": missing_skills,
        "required_coverage_pct": req_coverage,
    }
