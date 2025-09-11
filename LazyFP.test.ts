import { describe, test, expect } from "bun:test";
import { Lazy } from "./LazyFP";

const logger = () => {
    const logs: unknown[] = [];
    const f = (v: unknown): void => void logs.push(v);
    f.value = logs;
    Object.defineProperty(f, "value", { get: () => logs });
    return f;
};

describe("Lazy FP", () => {
    test("map lazily evaluates the mapped function", () => {
        const log = logger();
        const x = Lazy(() => {
            log("x");
            return 69;
        });
        log("map");
        const y = Lazy.map((n) => {
            log("y");
            return n + 1;
        }, x);
        log("force y");
        log(Lazy.force(y));
        const logs = log.value;
        expect(logs).toEqual(["map", "force y", "x", "y", 70]);
    });

    test("mapVal does not immediately evaluate the mapped function", () => {
        const log = logger();
        const x = Lazy(() => {
            log("x");
            return 69;
        });
        log("mapVal");
        const y = Lazy.mapVal((n) => {
            log("y");
            return n + 1;
        }, x);
        expect(Lazy.isVal(y)).not.toBe(true);
        log("force y");
        log(Lazy.force(y));
        const logs = log.value;
        expect(logs).toEqual(["mapVal", "force y", "x", "y", 70]);
    });

    test("mapVal memoizes the result after the first evaluation", () => {
        const log = logger();
        const x = Lazy(() => {
            log("x");
            return 69;
        });
        log("force x");
        void Lazy.force(x);
        log("mapVal");
        const y = Lazy.mapVal((n) => {
            log("y");
            return n + 1;
        }, x);
        expect(Lazy.isVal(y)).toBe(true);
        log("y is val");
        log(Lazy.force(y));
        const logs = log.value;
        expect(logs).toEqual(["force x", "x", "mapVal", "y", "y is val", 70]);
    });

    test("force returns the same value for multiple invocations", () => {
        const log = logger();
        const x = Lazy(() => {
            log("evaluated");
            return 70;
        });
        expect(Lazy.force(x)).toBe(70);
        expect(Lazy.force(x)).toBe(70);
        log(Lazy.force(x));
        const logs = log.value;
        expect(logs).toEqual(["evaluated", 70]);
    });

    test("force throws the same exception for multiple invocations", () => {
        const testError = new Error("test");
        const x = Lazy(() => {
            throw testError;
        });
        let error1 = null;
        try {
            Lazy.force(x);
        } catch (e) {
            error1 = e;
        }
        expect(error1).toBeInstanceOf(Lazy.Failure);
        if (!(error1 instanceof Lazy.Failure)) throw new Error("unreachable");
        expect(error1.message).toBe("computation failed");
        expect(error1.cause).toBe(testError);
        let error2 = null;
        try {
            Lazy.force(x);
        } catch (e) {
            error2 = e;
        }
        // same exact error object should be thrown
        expect(error2).toBe(error1);
    });

    test("isVal returns true for a forced value", () => {
        const x = Lazy(() => 70);
        expect(Lazy.isVal(x)).toBe(false);
        Lazy.force(x);
        expect(Lazy.isVal(x)).toBe(true);
    });

    test("fromVal creates an already-forced suspension", () => {
        const x = Lazy.fromVal(70);
        expect(Lazy.isVal(x)).toBe(true);
        expect(Lazy.force(x)).toBe(70);
    });

    test("mapVal applies the function immediately for a forced value", () => {
        const x = Lazy.fromVal(69);
        const y = Lazy.mapVal((n) => n + 1, x);
        expect(Lazy.isVal(y)).toBe(true);
        expect(Lazy.force(y)).toBe(70);
    });

    test("mapVal propagates exceptions immediately only for a forced value", () => {
        // forced val should throw
        const x = Lazy.fromVal(70);
        expect(() => {
            return Lazy.mapVal(() => {
                throw new Error("test");
            }, x);
        }).toThrowError("test");

        // lazy val should not throw
        const y = Lazy(() => 69);
        expect(() => {
            return Lazy.mapVal(() => {
                throw new Error("test");
            }, y);
        }).not.toThrowError("test");

        // since y has now been forced, it should throw immediately
        const val = Lazy.force(y);
        expect(val).toBe(69);
        expect(() => {
            return Lazy.mapVal(() => {
                throw new Error("test");
            }, y);
        }).toThrowError("test");
    });

    test("isVal(mapVal(f, x))` is equal to `isVal(x)`", () => {
        const x = Lazy(() => 70);
        expect(Lazy.isVal(Lazy.mapVal((n) => n + 1, x))).toBe(Lazy.isVal(x));
    });
});
