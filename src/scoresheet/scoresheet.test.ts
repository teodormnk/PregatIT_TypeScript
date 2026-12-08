import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {sheet, maxScore, pinsLeft, type Roll, type Frame} from "./scoresheet.ts";
import { score } from "../bowling/bowling.ts";

describe("scoresheet", () => {
    it("1. no rolls: ten frames, no marks, no totals", () => {
        const frames: Frame[] = sheet([]);
        assert.equal(frames.length, 10);
        assert.equal(frames.every((f) => f.marks.length === 0 && f.total === null), true);
    });

    it("2. 5: one mark, total 5", () => {
        const frames: Frame[] = sheet([5]);
        assert.deepEqual(frames[0], { marks: ["5"], total: 5 });
        assert.deepEqual(frames[1], { marks: [], total: null });
    });

    it("3. 4, 5 is 4 5; 5, 5 is 5 /; 10 is X", () => {
        assert.deepEqual(sheet([4, 5])[0]?.marks, ["4", "5"]);
        assert.deepEqual(sheet([5, 5])[0]?.marks, ["5", "/"]);
        assert.deepEqual(sheet([10])[0]?.marks, ["X"]);
    });

    it("4. 0, 10 is 0 /, not a strike", () => {
        assert.deepEqual(sheet([0, 10])[0]?.marks, ["0", "/"]);
    });

    it("5. the 10th frame: X X 5, 4 / X, X 4 /", () => {
        const nineEmptyFrames: Array<Roll> = Array(18).fill(0);
        assert.deepEqual(sheet([...nineEmptyFrames, 10, 10, 5])[9]?.marks, ["X", "X", "5"]);
        assert.deepEqual(sheet([...nineEmptyFrames, 4, 6, 10])[9]?.marks, ["4", "/", "X"]);
        assert.deepEqual(sheet([...nineEmptyFrames, 10, 4, 6])[9]?.marks, ["X", "4", "/"]);
    });

    it("6. game 1 from the picture", () => {
        const rolls: Array<Roll> = [5, 5, 4, 5, 8, 2, 10, 0, 10, 10, 6, 2, 10, 4, 6, 10, 10];
        assert.deepEqual(sheet(rolls), [
            { marks: ["5", "/"], total: 14 },
            { marks: ["4", "5"], total: 23 },
            { marks: ["8", "/"], total: 43 },
            { marks: ["X"], total: 63 },
            { marks: ["0", "/"], total: 83 },
            { marks: ["X"], total: 101 },
            { marks: ["6", "2"], total: 109 },
            { marks: ["X"], total: 129 },
            { marks: ["4", "/"], total: 149 },
            { marks: ["X", "X"], total: 169 },
        ]);
        assert.equal(maxScore(rolls), 179);
    });

    it("7. maxScore of no rolls is 300, of a finished game it is the score", () => {
        assert.equal(maxScore([]), 300);

        const finished = [5, 5, 4, 5, 8, 2, 10, 0, 10, 10, 6, 2, 10, 4, 6, 10, 10, 6];
        assert.equal(maxScore(finished), score(finished));
    });

    it("8. pinsLeft: 4 leaves 6, 4, 6 leaves 10, a finished game leaves null", () => {
        assert.equal(pinsLeft([4]), 6);
        assert.equal(pinsLeft([4, 6]), 10);
        assert.equal(pinsLeft(Array(20).fill(0)), null);
        assert.equal(pinsLeft(Array(12).fill(10)), null);
    });
});