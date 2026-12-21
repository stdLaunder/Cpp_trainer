#!/usr/bin/env python3
"""Verify archive and additional practice syntax and defined outputs; never execute UB."""
import argparse
import concurrent.futures
import json
from pathlib import Path
import subprocess
import tempfile

ROOT = Path(__file__).resolve().parents[1]
def normalize(s):
    return s.replace("\r\n", "\n").removesuffix("\n")

def verify(compiler, p):
    expected = p["answer"]
    verdict = expected["verdict"]
    with tempfile.TemporaryDirectory() as tmp:
        src, binary = Path(tmp)/"main.cpp", Path(tmp)/"main"
        src.write_text(p["code"], encoding="utf-8")
        args = [compiler, "-std="+p["standard"].replace("cpp","c++"), "-pedantic-errors", "-O0", str(src)]
        args += ["-o", str(binary)] if verdict == "OK" else ["-fsyntax-only"]
        c = subprocess.run(args, capture_output=True, text=True, timeout=30)
        if verdict == "CE":
            return None if c.returncode != 0 else "expected CE, compiled successfully"
        if c.returncode:
            return "unexpected CE: "+c.stderr
        if verdict != "OK":
            return None
        r = subprocess.run([str(binary)], capture_output=True, text=True, timeout=5)
        outputs = [expected["stdout"], *expected.get("stdoutAlternatives", [])]
        if r.returncode or normalize(r.stdout) not in [normalize(o) for o in outputs]:
            return f"exit={r.returncode}, stdout={r.stdout!r}, expected={outputs!r}"
        return None

def expand(source):
    """Match the catalog expansion so every code version is compiled separately."""
    if "parts" not in source:
        return [source]
    result = []
    identifiers = set()
    versions = {}
    for part in source["parts"]:
        id = source["id"] + "--" + part["id"]
        if id in identifiers:
            raise ValueError("Duplicate part ID: " + id)
        identifiers.add(id)
        if "code" in part and "edits" in part:
            raise ValueError("Both code and edits: " + id)
        from_id = part.get("from")
        if from_id is not None and from_id not in versions:
            raise ValueError("Base part must be an earlier part: " + id)
        code = part.get("code", versions[from_id] if from_id is not None else source["code"])
        for edit in part.get("edits", []):
            find = edit["find"]
            at = code.find(find)
            if not find or at < 0 or code.find(find, at + 1) >= 0:
                raise ValueError("Edit must match exactly once: " + id)
            code = code[:at] + edit["replace"] + code[at + len(find):]
        versions[part["id"]] = code
        result.append({**source, **part, "id": id, "code": code})
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--compiler", required=True)
    args = parser.parse_args()
    # Bank files use JSON syntax (a subset of YAML) for lossless whitespace.
    root = ROOT / "src/data/problems"
    problems, groups, archived = {}, {}, set()
    for path in sorted([*root.rglob("e20*.yaml"), *root.rglob("p-*.yaml")]):
        source = json.loads(path.read_text(encoding="utf-8"))
        units = expand(source)
        if source["id"] in groups:
            raise ValueError("Duplicate source ID: " + source["id"])
        groups[source["id"]] = [p["id"] for p in units]
        for p in units:
            if p["id"] in problems:
                raise ValueError("Duplicate ID: " + p["id"])
            problems[p["id"]] = p
            if path.name.startswith("e20"):
                archived.add(p["id"])
    refs = []
    known = {(2024,1):(21,27),(2024,2):(21,27),(2025,1):(16,17),(2025,2):(16,18)}
    seen_exams = set()
    for path in sorted((ROOT/"src/data/exams").glob("*.yaml")):
        exam = json.loads(path.read_text(encoding="utf-8"))
        key = (exam["year"], exam["variant"])
        if key in known:
            count, points = known[key]
            assert len(exam["problems"]) == count, exam["id"]
            assert sum(r["points"] for r in exam["problems"]) == points, exam["id"]
            seen_exams.add(key)
        for ref in exam["problems"]:
            units = groups.get(ref["id"], [ref["id"]])
            refs.extend(units)
    assert seen_exams == set(known)
    assert len(refs) == len(set(refs)) and set(refs) == archived
    errors = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futures = {pool.submit(verify,args.compiler,p):p["id"] for p in problems.values()}
        for future in concurrent.futures.as_completed(futures):
            id = futures[future]
            try:
                error = future.result()
            except Exception as e:
                error = str(e)
            if error:
                errors.append(id+": "+error)
    for error in sorted(errors):
        print(error)
    print(f"{args.compiler}: {len(problems)-len(errors)}/{len(problems)} checks passed (UB/RE syntax only)")
    return bool(errors)

if __name__ == "__main__":
    raise SystemExit(main())
