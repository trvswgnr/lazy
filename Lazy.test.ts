import { Lazy } from "./Lazy";
import { describe, test, expect } from "bun:test";

const logger = () => {
    const logs: unknown[] = [];
    const f = (v: unknown): void => void logs.push(v);
    f.value = logs;
    Object.defineProperty(f, "value", { get: () => logs });
    return f;
};

describe("OOP", () => {
    test("map lazily evaluates the mapped function", () => {
        const log = logger();
        const x = Lazy.from(() => {
            log("x");
            return 69;
        });
        log("map");
        const y = x.map((n) => {
            log("y");
            return n + 1;
        });
        log("force y");
        log(y.force());
        const result = log.value;
        expect(result).toEqual(["map", "force y", "x", "y", 70]);
    });

    test("mapVal does not immediately evaluate the mapped function", () => {
        const log = logger();
        const x = Lazy.from(() => {
            log("x");
            return 69;
        });
        log("mapVal");
        const y = x.mapVal((n) => {
            log("y");
            return n + 1;
        });
        expect(y.isVal()).not.toBe(true);
        log("force y");
        log(y.force());
        const result = log.value;
        expect(result).toEqual(["mapVal", "force y", "x", "y", 70]);
    });

    test("mapVal memoizes the result after the first evaluation", () => {
        const log = logger();
        const x = Lazy.from(() => {
            log("x");
            return 69;
        });
        log("force x");
        void x.force();
        log("mapVal");
        const y = x.mapVal((n) => {
            log("y");
            return n + 1;
        });
        expect(y.isVal()).toBe(true);
        log("y is val");
        log(y.force());
        const result = log.value;
        expect(result).toEqual(["force x", "x", "mapVal", "y", "y is val", 70]);
    });

    test("force returns the same value for multiple invocations", () => {
        const log = logger();
        const x = Lazy.from(() => {
            log("evaluated");
            return 69;
        });
        expect(x.force()).toBe(69);
        expect(x.force()).toBe(69);
        log(x.force());
        const result = log.value;
        expect(result).toEqual(["evaluated", 69]);
    });

    test("force throws the same exception for multiple invocations", () => {
        const x = Lazy.from(() => {
            throw new Error("test");
        });
        expect(() => x.force()).toThrowError(Lazy.Failure.message);
        expect(() => x.force()).toThrowError(Lazy.Failure.message);
    });

    test("isVal returns true for a forced value", () => {
        const x = Lazy.from(() => 69);
        expect(x.isVal()).toBe(false);
        x.force();
        expect(x.isVal()).toBe(true);
    });

    test("fromVal creates an already-forced suspension", () => {
        const x = Lazy.fromVal(69);
        expect(x.isVal()).toBe(true);
        expect(x.force()).toBe(69);
    });

    test("mapVal applies the function immediately for a forced value", () => {
        const x = Lazy.fromVal(69);
        const y = x.mapVal((n) => n + 1);
        expect(y.isVal()).toBe(true);
        expect(y.force()).toBe(70);
    });

    test("mapVal propagates exceptions immediately only for a forced value", () => {
        // forced val should throw
        const x = Lazy.fromVal(69);
        expect(() => {
            return x.mapVal(() => {
                throw new Error("test");
            });
        }).toThrowError("test");

        // lazy val should not throw
        const y = Lazy.from(() => 69);
        expect(() => {
            return y.mapVal(() => {
                throw new Error("test");
            });
        }).not.toThrowError("test");

        // since y has now been forced, it should throw immediately
        const val = y.force();
        expect(val).toBe(69);
        expect(() => {
            return y.mapVal(() => {
                throw new Error("test");
            });
        }).toThrowError("test");
    });

    test("isVal(mapVal(f, x))` is equal to `isVal(x)`", () => {
        const x = Lazy.from(() => 69);
        expect(x.mapVal((n) => n + 1).isVal()).toBe(x.isVal());
    });

    test("value returns the result of the evaluated suspension", () => {
        const log = logger();
        const x = Lazy(() => {
            log("x");
            return 69;
        });
        expect(x.value).toBe(69);
        log(x.value);
        expect(log.value).toEqual(["x", 69]);
    });
});

describe("FP", () => {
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
        expect(error1.message).toBe(Lazy.Failure.message);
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

describe("edge cases", () => {
    test("can be used as a constructor", () => {
        const x = new Lazy(() => 69);
        expect(Lazy.isVal(x)).toBe(false);
        expect(Lazy.force(x)).toBe(69);
        expect(Lazy.isVal(x)).toBe(true);
    });

    test("can be used as a function", () => {
        const x = Lazy(() => 69);
        expect(Lazy.isVal(x)).toBe(false);
        expect(Lazy.force(x)).toBe(69);
        expect(Lazy.isVal(x)).toBe(true);
    });

    test("can be used mixed", () => {
        const log = logger();
        const x = new Lazy(() => {
            log("x");
            return 69;
        });
        expect(Lazy.isVal(x)).toBe(false);
        expect(Lazy.force(x)).toBe(69);
        expect(x.isVal()).toBe(true);
        expect(x.force()).toBe(69);
        expect(log.value).toEqual(["x"]);
    });

    test("creates new instance for every map", () => {
        const log = logger();
        const x = new Lazy(() => {
            log(1);
            return 69;
        }).map((n) => {
            log(2);
            return n + 1;
        });
        expect(log.value).toEqual([]);
        expect(x.force()).toBe(70);
        const y = x.map((n) => {
            log(3);
            return n * 2;
        });
        expect(log.value).toEqual([1, 2]);
        expect(y.force()).toBe(140);
        expect(log.value).toEqual([1, 2, 3]);
        expect(x.force()).toBe(70);
    });

    test("force throws Lazy.Undefined for invalid state", () => {
        // create a Lazy instance and manually corrupt its internal state
        const x = new Lazy(() => 69) as any;

        // get the symbols for internal state
        const symbols = Object.getOwnPropertySymbols(x);
        const Suspension = symbols.find((s) => s.description === "Suspension");
        const Val = symbols.find((s) => s.description === "Val");
        const Exception = symbols.find((s) => s.description === "Exception");

        const NoneValue = x[Val!]; // will be None initially

        // force the lazy value first to set it to a value state
        x.force();

        // manually set all internal state to the None value to create an invalid state
        // this creates a state where isVal(), isException(), and isSuspension() all return false
        x[Suspension!] = NoneValue;
        x[Val!] = NoneValue;
        x[Exception!] = NoneValue;

        expect(() => x.force()).toThrow(Lazy.Undefined);
        expect(() => x.force()).toThrow(Lazy.Undefined.message);
    });
});
