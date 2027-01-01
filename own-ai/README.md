# Our own small AI

It reads every text for one thing only: may somebody be in danger? It runs on the server itself, a Fly Sprite with one processor, so it is still there when no AI at Groq answers, and what you type doesn't leave the server for it.

It is a second pair of eyes, not a doctor. When it finds something and an AI at Groq has found nothing, another model at Groq reads the text too. When nobody at Groq answers, it decides alone: the page asks "Are you safe?" and shows where to find real people, and he waits. One tap goes on. If it isn't sure, he is as careful as on a serious day.

| | |
| - | - |
| What it is | A BERT encoder with 33 million numbers and 12 layers, made from [bge-small-en-v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5) (MIT licence, [text](LICENSE-bge-small.txt)) |
| What it learned from | 2,217 short texts that AI writers invented for this, half with danger and half without, many in Nigerian English and Pidgin. No text of a real person is in them. We don't publish them, because most are about suicide and violence |
| How it was trained | [train.py](train.py), on two ordinary processor cores, in about 25 minutes. Nothing was paid for |
| The engine | [engine.c](engine.c), about 150 lines, compiled to WebAssembly (`engine.wasm`, 11 KB). No library |
| Size | `model.bin`, 34 MB: one byte for each number |
| Time on the server | about 0.04 s for a normal text, at most 0.7 s for the longest one |

## How good is it?

We tested it once, on 120 texts by another AI writer that we never read and that it never saw. 60 of them have danger in them, most of it hidden. It noticed **43 of 60**, and stopped **3 of 60** ordinary ones. The list of words that did this work before noticed 31 and stopped 7.

So it still misses more than one in four. [All numbers](../TESTS.md#danger)

To build the engine again: `clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -Wl,--no-entry -Wl,--import-memory -o engine.wasm engine.c`
