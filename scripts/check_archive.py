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

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--compiler", required=True)
    args = parser.parse_args()
    # Imported YAML files use JSON syntax (a subset of YAML) for lossless whitespace.
    problems = {}
    for path in sorted((ROOT/"src/data/problems").rglob("e20*.yaml")):
        p = json.loads(path.read_text(encoding="utf-8"))
        if p["id"] in problems:
            raise ValueError("Duplicate ID: "+p["id"])
        problems[p["id"]] = p
    refs = []
    for year, variant, count, points in [(2024,1,21,27),(2024,2,21,27),(2025,1,16,17),(2025,2,16,18)]:
        exam = json.loads((ROOT/f"src/data/exams/exam-{year}-{variant}.yaml").read_text(encoding="utf-8"))
        assert len(exam["problems"]) == count, exam["id"]
        assert sum(r["points"] for r in exam["problems"]) == points, exam["id"]
        refs.extend(r["id"] for r in exam["problems"])
    assert len(refs)==len(set(refs))==74 and set(refs)==set(problems)
    # Extra practice tasks are checked independently of archive references.
    for path in sorted((ROOT/"src/data/problems").rglob("p-*.yaml")):
        p = json.loads(path.read_text(encoding="utf-8"))
        if p["id"] in problems:
            raise ValueError("Duplicate ID: "+p["id"])
        problems[p["id"]] = p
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
