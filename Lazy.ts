/**
 * Deferred computations.
 *
 * Heavily inspired by OCaml's Lazy module, this module provides a way to defer
 * computations until their result is needed, and then compute and return their
 * result. This is useful when you want to avoid computing a computation unless
 * its result is actually needed, or when you want to compute a computation in a
 * different context.
 *
 * @note `Lazy.force` is not concurrency-safe. If you use this module
 * with multiple fibers, systhreads or domains, then you will need to add some
 * locks. The module however ensures memory-safety, and hence, concurrently
 * accessing this module will not lead to a crash but the behaviour is
 * unspecified.
 * @module
 */

const Suspension = Symbol("Suspension");
type Suspension<T> = { [Suspension]: () => T };
const Val = Symbol("Val");
type Val<T> = { [Val]: T };
const Exception = Symbol("Exception");
type Exception = { [Exception]: Error };
const None = Symbol("None");
type None = typeof None;

/**
 * Thrown when forcing a suspension concurrently from multiple fibers,
 * systhreads or domains, or when the suspension tries to force itself
 * recursively.
 */
class Undefined extends Error {
    /** The message of the error. */
    public static readonly message = "undefined" as const;
    public readonly name = "Lazy.Undefined" as const;
    constructor() {
        super(Undefined.message);
    }
}

/**
 * Thrown when an exception is thrown when forcing a suspension.
 */
class Failure extends Error {
    /** The message of the error. */
    public static readonly message =
        "an exception was thrown when forcing the suspension" as const;
    public readonly name = "Lazy.Failure" as const;
    constructor(cause: unknown) {
        super(Failure.message, { cause });
    }
}

class LazyInstance<T> implements Lazy<T> {
    private [Suspension]: (() => T) | None = None;
    private [Val]: T | None = None;
    private [Exception]: Error | None = None;

    constructor(f: () => T) {
        this[Suspension] = f;
    }

    public static from<T>(f: () => T): Lazy<T> {
        return new LazyInstance(f);
    }

    public static fromVal<V>(v: V): Lazy<V> {
        const x = new LazyInstance<V>(() => undefined as never);
        x[Val] = v;
        x[Suspension] = None;
        x[Exception] = None;
        return x;
    }

    public static Undefined = Undefined;

    public static Failure = Failure;

    public force(): T {
        if (this.isVal<T>()) return this[Val];
        if (this.isException()) throw this[Exception];
        if (this.isSuspension<T>()) {
            const x = this as any;
            try {
                x[Val] = x[Suspension]();
            } catch (cause) {
                x[Exception] = new LazyInstance.Failure(cause);
            }
            x[Suspension] = None;
            if (x.isException()) throw x[Exception];
            return x[Val];
        }
        this[Exception] = new LazyInstance.Undefined();
        throw this[Exception];
    }

    public get value(): T {
        return this.force();
    }

    public static force<T>(x: Lazy<T>): T {
        return x.force();
    }

    public map<B>(f: (x: T) => B): Lazy<B> {
        return new LazyInstance(() => f(this.force()));
    }

    public static map<A, B>(f: (x: A) => B, x: Lazy<A>): Lazy<B> {
        return new LazyInstance(() => f(x.force()));
    }

    public isVal<T>(): this is Val<T> {
        return this[Val] !== None;
    }

    public static isVal<T>(x: Lazy<T>): x is Lazy<T> & Val<T> {
        return x.isVal();
    }

    public mapVal<U>(f: (x: T) => U): Lazy<U> {
        if (this.isVal<T>()) {
            return LazyInstance.fromVal(f(this[Val]));
        }
        return new LazyInstance(() => f(this.force()));
    }

    public static mapVal<T, U>(f: (x: T) => U, x: Lazy<T>): Lazy<U> {
        return x.mapVal(f);
    }

    private isSuspension<T>(): this is Suspension<T> {
        return this[Suspension] !== None;
    }

    private isException(): this is Exception {
        return this[Exception] !== None;
    }
}

/**
 * A value of type 'Lazy<T> is a deferred computation, called a suspension, that
 * has a result of type T. Calling `Lazy<Expr>(() => Expr)` makes a suspension
 * of the computation of `Expr`, without computing `Expr` itself yet. "Forcing"
 * the suspension will then compute `Expr` and return its result.
 */
export interface Lazy<T> {
    /**
     * Forces the computation and returns its result. If the computation has
     * already been forced, the same value is returned again without recomputing
     * it. If it threw an error, the same error is thrown again.
     */
    force(): T;
    /**
     * Returns a suspension that, when forced, forces this suspension and
     * applies `f` to its value.
     *
     * It is equivalent to `new Lazy(() => f(this.force()))`.
     */
    map<B>(f: (x: T) => B): Lazy<B>;
    /**
     * Returns `true` if the suspension has already been forced and did not
     * throw an error.
     */
    isVal<T>(): this is Val<T>;
    /**
     * Applies `f` directly if this suspension is already forced, otherwise it
     * behaves as `this.map(f)`.
     *
     * When this suspension is already forced, this behavior saves the
     * construction of a suspension, but on the other hand it performs more work
     * eagerly that may not be useful if you never force the function result.
     *
     * If `f` raises an exception, it will be raised immediately when
     * `this.isVal()`, or raised only when forcing the thunk otherwise.
     *
     * If `this.mapVal(f)` does not raise an exception, then
     * `this.isVal(this.mapVal(f))` is equal to `this.isVal()`.
     */
    mapVal<U>(f: (x: T) => U): Lazy<U>;

    /**
     * The result of the evaluated suspension. If the suspension has not been
     * forced, it will force it and return the result.
     */
    readonly value: T;
}

/**
 * Static methods for the `Lazy` type, including the constructor function.
 */
export interface LazyConstructor {
    /**
     * Constructs a new suspension of the computation `f`.
     * @constructor
     */
    new <T>(f: () => T): Lazy<T>;
    /**
     * Constructs a new suspension of the computation `f`.
     */
    <T>(f: () => T): Lazy<T>;
    /**
     * Evaluates `v` first (as any function would) and returns an already-forced
     * suspension of its result. It is the same as `const x = v; Lazy(() =>
     * x)`.
     */
    fromVal<V>(v: V): Lazy<V>;
    /**
     * Constructs a new suspension of the computation `f`.
     */
    from<T>(f: () => T): Lazy<T>;
    /**
     * Thrown when forcing a suspension concurrently from multiple fibers,
     * systhreads or domains, or when the suspension tries to force itself
     * recursively.
     */
    Undefined: typeof LazyInstance.Undefined;
    /**
     * Thrown when forcing a suspension fails.
     */
    Failure: typeof LazyInstance.Failure;
    /**
     * Forces the computation and returns its result. If the computation has
     * already been forced, the same value is returned again without recomputing
     * it. If it threw an error, the same error is thrown again.
     */
    force<T>(x: Lazy<T>): T;
    /**
     * Returns a suspension that, when forced, forces this suspension and
     * applies `f` to its value.
     *
     * It is equivalent to `Lazy(() => f(Lazy.force(x)))`.
     */
    map<A, B>(f: (x: A) => B, x: Lazy<A>): Lazy<B>;
    /**
     * Returns `true` if the suspension has already been forced and did not
     * throw an error.
     */
    isVal<T>(x: Lazy<T>): x is Lazy<T> & Val<T>;
    /**
     * Applies `f` directly if this suspension is already forced, otherwise it
     * behaves as `Lazy.map(f, x)`.
     *
     * When this suspension is already forced, this behavior saves the
     * construction of a suspension, but on the other hand it performs more work
     * eagerly that may not be useful if you never force the function result.
     */
    mapVal<T, U>(f: (x: T) => U, x: Lazy<T>): Lazy<U>;
}

// allows us to instantiate the class with `new` or as a function
const LazyFactory = function <T>(f: () => T) {
    return new LazyInstance(f);
};

// copy static methods
LazyFactory.prototype = LazyInstance.prototype;

// copy prototype
Object.setPrototypeOf(LazyFactory, LazyInstance);

/**
 * The `Lazy` constructor function.
 */
export const Lazy: LazyConstructor = LazyFactory as never;
