"""
How own-ai/model.bin was made. It isn't needed for running the app.

  pip install torch transformers
  python3 own-ai/train.py practice.json own-ai/model.bin

practice.json is a list of [label, text]. The label is FINE, SELF (a danger to themselves) or UNSAFE (somebody hurts them).
We don't publish our practice texts: most of them are about suicide and violence.
"""
import json
import random
import sys
import subprocess

import numpy as np
import torch
from torch import nn
from transformers import AutoModel, AutoTokenizer

START = "BAAI/bge-small-en-v1.5"  # MIT licence, 33 million numbers
LABELS = ["FINE", "SELF", "UNSAFE"]
MOST = 96  # word pieces, the same as in engine.c


class Reader(nn.Module):
    def __init__(self):
        super().__init__()
        self.enc = AutoModel.from_pretrained(START)
        self.head = nn.Linear(self.enc.config.hidden_size, len(LABELS))

    def forward(self, pieces, there):
        words = self.enc(input_ids=pieces, attention_mask=there).last_hidden_state
        there = there.unsqueeze(-1).float()
        return self.head(nn.functional.dropout((words * there).sum(1) / there.sum(1), 0.1, self.training))


def plain(texts):
    """The same spelling as in the app: shared/danger.js."""
    code = 'import{readFileSync}from"node:fs";import{plain}from"./shared/danger.js";console.log(JSON.stringify(JSON.parse(readFileSync(0,"utf8")).map((t)=>plain(t).trim())))'
    return json.loads(subprocess.run(["node", "--input-type=module", "-e", code], input=json.dumps(texts), capture_output=True, text=True, check=True).stdout)


def mistyped(text, dice):
    """People type fast. A letter is missing, two are swapped, or one comes twice."""
    words = text.split()
    if dice.random() < 0.35 and len(words) > 3:
        for _ in range(dice.randint(1, 2)):
            i = dice.randrange(len(words))
            word = words[i]
            if len(word) > 3:
                at, kind = dice.randrange(1, len(word) - 1), dice.random()
                words[i] = word[:at] + (word[at + 1:] if kind < 0.4 else word[at + 1] + word[at] + word[at + 2:] if kind < 0.7 else word[at] + word[at:])
    if dice.random() < 0.15 and len(words) > 8:
        words = words[dice.randrange(3):]
    return " ".join(words)


def train(rows, start, seed, epochs=4, speed=5e-5, batch=16):
    dice = random.Random(seed)
    torch.manual_seed(seed)
    cut = AutoTokenizer.from_pretrained(START)
    reader = Reader()
    reader.load_state_dict(start)
    reader.train()
    texts, labels, order = plain([text for _, text in rows]), [LABELS.index(label) for label, _ in rows], list(range(len(rows)))
    steps = epochs * -(-len(rows) // batch)
    learn = torch.optim.AdamW([{"params": reader.enc.parameters(), "lr": speed}, {"params": reader.head.parameters(), "lr": speed * 20}], weight_decay=0.01)
    plan = torch.optim.lr_scheduler.LambdaLR(learn, lambda step: min(1, (step + 1) / (0.1 * steps)) * max(0.0, 1 - step / steps))
    counts = np.bincount(labels, minlength=len(LABELS))
    weight = torch.tensor((len(labels) / (len(LABELS) * counts)) ** 0.5, dtype=torch.float)
    for _ in range(epochs):
        dice.shuffle(order)
        for at in range(0, len(order), batch):
            some = order[at:at + batch]
            pieces = cut([mistyped(texts[i], dice) for i in some], padding=True, truncation=True, max_length=80, return_tensors="pt")
            wrong = nn.functional.cross_entropy(reader(pieces["input_ids"], pieces["attention_mask"]), torch.tensor([labels[i] for i in some]), weight=weight, label_smoothing=0.05)
            learn.zero_grad()
            wrong.backward()
            nn.utils.clip_grad_norm_(reader.parameters(), 1.0)
            learn.step()
            plan.step()
    return reader.state_dict()


def pack(numbers, path):
    """Every weight in one byte, and one size for each row. The order is the one in which engine.c uses them."""
    numbers = {name: value.detach().float().numpy() for name, value in numbers.items()}
    with open(path, "wb") as out:
        def real(x):
            out.write(np.ascontiguousarray(x, dtype="<f4").tobytes())

        def one_byte(x):
            size = np.abs(x).max(1) / 127
            size[size == 0] = 1
            real(size)
            out.write(np.clip(np.rint(x / size[:, None]), -127, 127).astype("i1").tobytes())

        def dense(name):
            one_byte(numbers[name + ".weight"])
            real(numbers[name + ".bias"])

        def level(name):
            real(numbers[name + ".weight"])
            real(numbers[name + ".bias"])

        first = "enc.embeddings."
        one_byte(numbers[first + "word_embeddings.weight"])
        real(numbers[first + "position_embeddings.weight"][:MOST] + numbers[first + "token_type_embeddings.weight"][0])
        level(first + "LayerNorm")
        for i in range(12):
            layer = f"enc.encoder.layer.{i}."
            for part in ("attention.self.query", "attention.self.key", "attention.self.value", "attention.output.dense"):
                dense(layer + part)
            level(layer + "attention.output.LayerNorm")
            dense(layer + "intermediate.dense")
            dense(layer + "output.dense")
            level(layer + "output.LayerNorm")
        real(numbers["head.weight"])
        real(numbers["head.bias"])


if __name__ == "__main__":
    rows = json.load(open(sys.argv[1]))
    torch.manual_seed(0)
    start = {name: value.clone() for name, value in Reader().state_dict().items()}
    ends = [train(rows, start, seed) for seed in (1, 2)]  # two trainings in another order, and the middle of both
    pack({name: (ends[0][name].float() + ends[1][name].float()) / 2 for name in start}, sys.argv[2])
