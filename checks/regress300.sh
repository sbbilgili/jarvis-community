set -eu
node checks/run-refill.cjs dist/Jarvis-rc300-Kopru.html >kanit-300/refill.log 2>&1
node checks/run-loss.cjs releases/Jarvis-rc282-A03.html >kanit-300/loss.log 2>&1
node checks/upgrade-299.cjs releases/rc299.html >kanit-300/upgrade-299.log 2>&1
for n in dummy286 dummy-forward286; do bash checks/$n.sh >kanit-300/$n.log 2>&1; test "$(grep -c '/result/PASS' kanit-300/$n.log)" = 2; done
