# Random numbers and seeds

[Guide index](../README.md) · [中文](../../CN/utils/random.md)

`maplebirch.tool.rand` produces repeatable random sequences. Save the result of a single draw or the generator state for a sequence.

[Choosing a random function](#choosing-a-random-function) · [Generator API](#generator-api) · [Rewinding and restoring](#rewinding-and-restoring) · [Saving generator state](#saving-generator-state) · [Random encounter example](#random-encounter-example)

## Repeat a roll from the same seed

Run this in the game console. Resetting the seed restarts the sequence. To continue where you left off, save the generator state.

```javascript
const rng = maplebirch.tool.rand.create();
rng.seed = 12345;
const first = rng.int(1, 6);
rng.seed = 12345;
console.log(first === rng.int(1, 6)); // true
```

## Drawing and saving results

### Choosing a random function

| Task                                       | API                                   |
| ------------------------------------------ | ------------------------------------- |
| Draw a value or pick an item once          | [`random` and `either`](values.md)    |
| Set a seed, rewind or resume after loading | `maplebirch.tool.rand.create`         |
| Sample from a distribution                 | [`maplebirch.numpy.random`](numpy.md) |

### Creating a generator

```javascript
const rng = maplebirch.tool.rand.create();
```

With save-backed state:

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);
```

> [!TIP]
> After loading, pass `V.myMod.rand` to `create()` again to resume the sequence. A fresh `{}` would lose your place.

#### Basic example

```javascript
const rng = maplebirch.tool.rand.create();

rng.seed = 12345;

const percent = rng.percent(); // 1-100
const index = rng.int(5); // 0-5
```

#### Using a character ID as a seed

Seed the generator from a stable character ID. Recreating it starts the same sequence even when the person moves to a different slot.

```javascript
const { rand } = maplebirch.tool;
const rng = rand.create({ seed: rand.seedOf('per:cafe:clerk') });
const style = rng.int(0, 3);
```

This returns 0, 1, 2 or 3. For a normal distribution pass the same generator to [`maplebirch.numpy.random.from(rng)`](numpy.md).

### Generator API

| API                                   | Description                                                   |
| :------------------------------------ | :------------------------------------------------------------ |
| `maplebirch.tool.rand.create(state?)` | Create a generator                                            |
| `rng.seed`                            | Get or reset the seed                                         |
| `rng.int(max)`                        | Generate an integer from `0` to `max`                         |
| `rng.int(min, max)`                   | Draw an integer between inclusive bounds, including negatives |
| `rng.unit()`                          | Draw a number in `[0, 1)`                                     |
| `rng.pick(items)`                     | Pick an item without modifying the array                      |
| `rng.pluck(items)`                    | Remove and return a random item                               |
| `rng.shuffle(items)`                  | Shuffle in place and return the same array                    |
| `rng.percent()`                       | Generate an integer from `1` to `100`                         |
| `rng.back(steps?)`                    | Move the random history pointer backward                      |
| `rng.forward(steps?)`                 | Move the pointer forward through existing history             |
| `rng.history`                         | Copy of generated result history                              |
| `rng.index`                           | Current history pointer                                       |

Each call to `int(max)` or `percent()` advances the random pointer.

#### Setting a seed

Setting `seed` clears history and restarts the sequence:

```javascript
const rng = maplebirch.tool.rand.create();

rng.seed = 42;

const a = rng.percent();
const b = rng.percent();
```

Using the same seed produces the same sequence:

```javascript
function roll(seed) {
  const rng = maplebirch.tool.rand.create();
  rng.seed = seed;
  return [rng.percent(), rng.percent(), rng.percent()];
}

roll(100); // same result every time
roll(100); // matches above
```

`reset(seed)` clears the history and resets the index, just like assigning `seed`. Omit the seed to use the current time. The history holds up to 100 draws. `back` and `forward` stay within that history.

```javascript
const rng = maplebirch.tool.rand.create();
rng.reset(42);
const first = rng.int(1, 6);
rng.reset(42);
console.log(rng.int(1, 6) === first);
```

#### Percentage checks

`percent()` returns `1-100`, suited for percentage checks.

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);

if (rng.percent() <= 30) {
  setup.myMod.triggerRareEvent();
}
```

#### Ranges and selection

`int(max)` returns an integer between `0` and `max` inclusive.

```javascript
const index = rng.int(4); // 0, 1, 2, 3, 4
const value = rng.int(100); // 0-100
```

Draw two different duties for a shift by removing each one as you assign it.

```javascript
const tasks = ['counter', 'kitchen', 'cleanup'];
const first = rng.pluck(tasks); // Remove the assigned duty.
const second = rng.pluck(tasks);
const delay = rng.int(-5, 10); // Five minutes early through ten minutes late.
```

On an empty list, `pick` and `pluck` return `undefined` without consuming a draw. Shuffling a nonempty list of length n takes n − 1 draws.

See [random distributions and saves](numpy.md) to reuse this source with `maplebirch.numpy.random.from(rng)`.

### Rewinding and restoring

```mermaid
flowchart LR
  Roll["int() / percent()"] --> Check{"index < history.length?"}
  Check -- "Yes" --> Reuse["Reuse history[index++]"]
  Check -- "No" --> Gen["Advance seed and push to history (max 100)"]
  Back["back(steps)"] --> MoveBack["Move index backward (min 0)"]
  Forward["forward(steps)"] --> MoveFwd["Move index forward within existing history"]
```

`back(steps)` only moves the history pointer. The next random call reuses a previously generated value:

```javascript
const first = rng.percent();
const second = rng.percent();

rng.back(1);

const again = rng.percent(); // same as second
```

`forward(steps)` only moves through already generated history. It does not create new random values.

```javascript
rng.back(2);
rng.forward(1);
```

> [!NOTE]
> You can review the last 100 results. Setting `rng.seed` clears the history and restarts `index` at `0`.

This is useful for debugging, stepping back through history, or recalculating the same roll in a flow.

### Saving generator state

Store the full state object when the sequence should belong to the save:

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);
```

The state contains `seed`, `history`, and `index`. Saving only `seed` reproduces a sequence from the beginning; saving the full state restores the exact walked history.

### Random encounter example

```javascript
function createEncounterRng() {
  V.myMod ??= {};
  V.myMod.encounterRand ??= {};

  return maplebirch.tool.rand.create(V.myMod.encounterRand);
}

function randomEncounter() {
  const rng = createEncounterRng();
  const roll = rng.percent();

  if (roll <= 20) return 'weakEnemy';
  if (roll <= 60) return 'normalEnemy';
  if (roll <= 85) return 'treasure';
  return 'specialEvent';
}
```

#### Fixed item pool

```javascript
function generateLoot(seed) {
  const rng = maplebirch.tool.rand.create();
  rng.seed = seed;

  const types = ['weapon', 'armor', 'potion', 'ring'];
  const type = types[rng.int(types.length - 1)];
  const rarityRoll = rng.percent();

  let rarity = 'common';
  if (rarityRoll <= 5) rarity = 'legendary';
  else if (rarityRoll <= 20) rarity = 'rare';

  return {
    type,
    rarity,
    value: rng.int(100) + 1
  };
}
```

## Configuration and API reference

| Field           | Type   | Required | Default   | Notes / example                     |
| --------------- | ------ | -------- | --------- | ----------------------------------- |
| `create(state)` | object | —        | new state | Pass a save-backed object to resume |
| `seed`          | number | —        | —         | Set explicitly for repeatability    |

## Troubleshooting

- Result changes when you re-enter? Save the one-off draw.
- Sequence wrong after load? Recreate the generator from the current save object.
- Same seed, different result? Check draw order and count.
