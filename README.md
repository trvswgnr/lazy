<h1 aria-label="Lazy TypeScript Library"><img src="https://github.com/trvswgnr/lazy/assets/8974888/d193debb-4fc8-4af3-924d-cbfc41727190" alt="Lazy TypeScript Library Banner - Illustration of a sloth lounging in an ornate wooden chair, wearing an oversized orange hoodie and matching pants. The background is blurred with cool blue and green tones, suggesting an overgrown indoor setting with columns or tall structures. Large, white, block letters at the bottom spell 'LAZY.' The sloth has a relaxed, almost regal posture, with its legs spread out and arms resting on the chair's armrests. Its expression appears content and unbothered."></h1>

[![JSR](https://jsr.io/badges/@trav/lazy)](https://jsr.io/@trav/lazy) [![JSR
Score](https://jsr.io/badges/@trav/lazy/score)](https://jsr.io/@trav/lazy)

Lazy is a TypeScript/JavaScript library that makes it easy to work with lazy
values. This is particularly useful for optimizing performance by deferring
expensive computations until their results are needed, and only computing them
once. Lazy provides both functional and object-oriented APIs—both of which have
been tested extensively—so that you can integrate it into your project easily.

## Features

-   **Deferred Computations**: Create and manage deferred computations.
-   **Value Caching**: Cache the results of computations to avoid redundant
    executions.
-   **Flexible Mapping**: Map functions over lazy values to transform their
    results.
-   **Functional and Object-Oriented APIs**: Use your preference between the
    functional API or the object-oriented API to work with lazy values.

## Installation

Install the library using your preferred package manager:

```bash
# bun
bunx jsr add @trav/lazy

# npm
npx jsr add @trav/lazy

# deno
deno add @trav/lazy

# pnpm
pnpm dlx jsr add @trav/lazy

#yarn
yarn dlx jsr add @trav/lazy
```

## Usage

#### Creating a Lazy Instance

Lazy instances can be created with or without using the `new` keyword.

<details>
    <summary>OOP example</summary>

```ts
import { Lazy } from "@trav/lazy";

const x = new Lazy(() => {
    // ... some expensive computation ...
    return 69;
});
```

</details>

<details>
    <summary>FP example</summary>

```ts
import { Lazy } from "@trav/lazy";

const x = Lazy(() => {
    // ... some expensive computation ...
    return 69;
});
```

</details>

#### Forcing a Lazy Instance

When a lazy instance is forced, the computation is evaluated and the result is returned. If the computation has already been forced, the same value is returned again without recomputing it. If it threw an error, the same error is thrown again.

<details>
    <summary>OOP example</summary>

```ts
const result = x.force();
console.log(result); // 69
```

</details>

<details>
    <summary>FP example</summary>

```ts
const result = Lazy.force(y);
console.log(result); // 69
```

</details>

#### Mapping a Function Over a Lazy Instance

Mapping a function over a lazy instance returns a new lazy instance that, when
forced, will apply the function to the value of the original lazy instance. This
is particularly useful when you want to conditionally apply a function to a lazy
instance.

<details>
    <summary>OOP example</summary>

```ts
const lazyInstance = Lazy(() => 69);
if (someCondition) {
    const mapped = lazyInstance.map((n: number) => n * 2);
    return mapped.force();
}
console.log(lazyInstance.force()); // 138
```

</details>

<details>
    <summary>FP example</summary>

```ts
const mapped = Lazy.map((n) => n * 2, x);
const result = Lazy.force(mapped);
console.log(result); // 138
```

</details>

You can also use `mapVal` to map a function over a lazy value,
which can be more efficient if the current instance is already forced.

<details>
    <summary>OOP example</summary>

```ts
const mappedInstance = x.mapVal((n) => n * 2);
const result = mappedInstance.force();
console.log(result); // 138
```

</details>

<details>
    <summary>FP example</summary>

```ts
const mappedInstance = Lazy.mapVal((n) => n * 2, x);
const result = Lazy.force(mappedInstance);
console.log(result); // 138
```

</details>

#### Create a Lazy Instance from a regular value

Creating a lazy instance from a regular value returns a new lazy instance that
is already forced. When the initial value is known, this is more efficient than
creating a lazy instance from a function.

<details>
    <summary>OOP example</summary>

```ts
const lazyFromValue = Lazy.fromVal(69);
const hasBeenForced = Lazy.isVal(lazyFromValue);
console.log(hasBeenForced); // true
```

</details>

<details>
    <summary>FP example</summary>

```ts
const lazyFromValue = Lazy.fromVal(69);
const hasBeenForced = Lazy.isVal(lazyFromValue);
console.log(hasBeenForced); // true
```

</details>

### Handling Exceptions

If a function throws, then an instance of `Lazy.Failure` is thrown when forcing the lazy instance, with the `cause` set to the thrown value. Calling `force` on the same lazy instance will throw the same error instance every time.

```ts
const faulty = Lazy(() => {
    throw new Error("Something went wrong");
});

try {
    Lazy.force(faulty);
} catch (e) {
    console.error(e); // Lazy.Failure
}
```

## Contributing

Contributions are welcome! Please [open an
issue](https://github.com/trvswgnr/lazy/issues) or [submit a pull
request](https://github.com/trvswgnr/lazy/pulls).

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file
for details.

## Contact

For any questions or suggestions, please [open an
issue](https://github.com/trvswgnr/lazy/issues), or [reach out to me on
Twitter](https://twitter.com/techsavvytravvy).

---

Feel free to explore the source code and improve upon it.
