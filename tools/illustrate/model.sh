#!/bin/bash
# Pinned CPU inference. No code, setup commands or binaries from the target project run.
set -euo pipefail
cd "$RUNNER_TEMP"
fetch() {
  curl -fsSL --retry 3 --max-time 240 "$1" -o "$2"
  echo "$3  $2" | sha256sum --check -
}
fetch https://github.com/ggml-org/llama.cpp/releases/download/b13559/llama-b13559-bin-ubuntu-x64.tar.gz llama.tgz d631ae492143ce7c059d2625c33a729a91aa22a75b2c14392dee2ccea6b79ecb
fetch 'https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/a06e946bb6b655725eafa393f4a9745d460374c9/Qwen3-4B-Instruct-2507-Q4_K_M.gguf?download=true' model.gguf 3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597
mkdir cpu
tar -xf llama.tgz -C cpu
bin=$(find cpu -type f -name llama-server -print -quit)
env -i PATH="$PATH" HOME="$RUNNER_TEMP" LD_LIBRARY_PATH="$RUNNER_TEMP/$(dirname "$bin")" \
 "$bin" -m model.gguf -t 4 -c 12288 -np 1 --host 127.0.0.1 --port 8181 --no-warmup >model.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
for i in {1..90}; do
  if curl -fs http://127.0.0.1:8181/health >/dev/null; then
    python3 "$GITHUB_WORKSPACE/tools/illustrate/generate.py" build
    exit 0
  fi
  if ! kill -0 "$pid";then tail -8 model.log;exit 1;fi
  sleep 1
done
exit 1
