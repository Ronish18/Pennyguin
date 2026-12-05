#!/usr/bin/env python3
"""Runs the check-in 3 demo video: resets the app, opens Metro, then walks
through docs/checkin-3/demo-script.md one segment at a time. Each segment
prints what to say, waits for Enter, runs its Maestro flow in the simulator,
then prints what to point at.

    npm run demo                  # the real recording
    npm run demo -- --auto --yes  # dry run with no pauses, to check it works
    npm run demo -- --from 10     # pick up again at segment 10 (no reset)
"""

import argparse
import glob
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

MOBILE = Path(__file__).resolve().parent.parent
SCRIPT = MOBILE.parent / "docs" / "checkin-3" / "demo-script.md"
FLOWS = MOBILE / ".maestro" / "demo"
EXPO_GO = "host.exp.Exponent"
JAVA_HOME = "/opt/homebrew/opt/openjdk/libexec/openjdk.jdk/Contents/Home"

BOLD, DIM, CYAN, GREEN, RED, RESET = "\033[1m", "\033[2m", "\033[36m", "\033[32m", "\033[31m", "\033[0m"


def parse_segments():
    segments = []
    for block in re.split(r"^## ", SCRIPT.read_text(), flags=re.M)[1:]:
        title = block.splitlines()[0].strip()
        flow = re.search(r"^flow: (.+)$", block, re.M)
        if not flow:
            continue  # "How it works" and other non-segment sections
        before, _, after = block.partition("**After**")
        segments.append(
            {
                "number": int(title.split(" ")[0]),
                "title": title,
                "flow": None if flow.group(1).strip() == "none" else flow.group(1).strip(),
                "before": cue(before.split("**Before**", 1)[1]),
                "after": cue(after),
            }
        )
    return segments


def cue(text):
    how = re.match(r"\s*\((.*?)\)", text, re.S)
    lines = [line[2:] for line in text.splitlines() if line.startswith("> ")]
    return {"how": how.group(1) if how else "", "say": lines}


def show(label, part):
    if part["how"]:
        print(f"{DIM}{label}: {part['how']}{RESET}")
    for line in part["say"]:
        print(f"{BOLD}  “{line}”{RESET}" if not line.startswith("(") else f"{DIM}  {line}{RESET}")


def wait(args, prompt="Press Enter when you've said it"):
    if args.auto:
        time.sleep(0.5)
    else:
        input(f"{CYAN}  ⏎ {prompt}{RESET}")


def run(cmd, **kw):
    return subprocess.run(cmd, text=True, capture_output=True, **kw)


def maestro(flow):
    env = {**os.environ, "MAESTRO_CLI_NO_ANALYTICS": "1"}
    env.setdefault("JAVA_HOME", JAVA_HOME)
    return run(["maestro", "test", str(FLOWS / flow)], cwd=MOBILE, env=env)


def run_flow(flow, args):
    while True:
        print(f"{DIM}  ▶ running {flow}…{RESET}", flush=True)
        result = maestro(flow)
        if result.returncode == 0:
            print(f"{GREEN}  ✓ done{RESET}")
            return
        failed = [l for l in result.stdout.splitlines() if "FAILED" in l or "Assertion" in l]
        print(f"{RED}  ✗ {flow} failed{RESET}")
        print("\n".join(failed[-3:]) or result.stdout[-800:])
        if args.auto:
            sys.exit(1)
        choice = input(f"{CYAN}  [r]etry, [s]kip, or [q]uit? {RESET}").strip().lower()
        if choice == "s":
            return
        if choice == "q":
            sys.exit(1)


def check_tools():
    booted = run(["xcrun", "simctl", "list", "devices", "booted"]).stdout
    if "Booted" not in booted:
        sys.exit("No simulator is running. Open one from Xcode: Xcode → Open Developer Tool → Simulator.")
    if not shutil.which("maestro"):
        sys.exit("Maestro isn't installed. See mobile/.maestro/README.md")


def reset_database(args):
    if not args.yes:
        answer = input("This deletes the app's database on the simulator and starts fresh. Continue? [y/N] ")
        if answer.strip().lower() != "y":
            sys.exit("Stopped. Nothing was deleted.")
    run(["pkill", "-f", "expo start"])
    run(["xcrun", "simctl", "terminate", "booted", EXPO_GO])
    container = run(["xcrun", "simctl", "get_app_container", "booted", EXPO_GO, "data"]).stdout.strip()
    pattern = f"{container}/Documents/ExponentExperienceData/@anonymous/pennyguin-*/SQLite/pennyguin.db*"
    for path in glob.glob(pattern):
        os.remove(path)
    print("Database reset.")


def start_metro():
    log = Path(tempfile.gettempdir()) / "pennyguin-metro.log"
    log.write_text("")
    command = f"cd {MOBILE} && npx expo start --ios --clear 2>&1 | tee {log}"
    opened = run(["osascript", "-e", f'tell application "Terminal" to do script "{command}"'])
    if opened.returncode != 0:
        sys.exit(f"Couldn't open a Terminal window for Metro. Run this yourself, then use --from 1:\n  {command}")
    print("Metro is starting in a new Terminal window…", flush=True)
    for _ in range(90):
        if "Bundled" in log.read_text(errors="ignore"):
            print("Metro is ready.")
            return
        time.sleep(2)
    sys.exit(f"Metro didn't finish bundling in 3 minutes. Check the Metro window (log: {log}).")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--auto", action="store_true", help="don't wait for Enter (for testing)")
    parser.add_argument("--yes", action="store_true", help="don't ask before resetting the database")
    parser.add_argument("--from", dest="start", type=int, default=1, help="start at this segment, skipping setup")
    args = parser.parse_args()

    check_tools()
    segments = parse_segments()

    if args.start == 1:
        reset_database(args)
        start_metro()
        print("Loading the sample accounts (off camera)…")
        run_flow("00-prep.yaml", args)
        print(
            f"\n{BOLD}Ready.{RESET} Arrange the windows: Simulator and the Metro window side by side, this window "
            "outside the recorded area.\nStart the recording: QuickTime → File → New Screen Recording → Options → "
            "Microphone → select the area → Record.\n"
        )
        wait(args, "Press Enter once you're recording")

    for segment in segments:
        if segment["number"] < args.start:
            continue
        print(f"\n{CYAN}{'─' * 70}\n{segment['title']}{RESET}")
        show("SAY", segment["before"])
        if segment["flow"]:
            wait(args, "Press Enter to run it")
            run_flow(segment["flow"], args)
            print()
            show("THEN SAY", segment["after"])
        else:
            show("THEN", segment["after"])
        wait(args)

    print(f"\n{GREEN}All done. Stop the recording.{RESET}")


if __name__ == "__main__":
    main()
