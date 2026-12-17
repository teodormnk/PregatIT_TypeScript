import { score } from "../bowling/bowling.ts";
export const MAX_FRAMES = 10;
export type Roll = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export interface Frame {
    marks: string[];
    total: number | null;
}

export function sheet(rolls: Array<Roll>): Frame[] {
    const frames: Frame[] = [];
    let rollIndex: number = 0;
    let runningTotal: number = 0;

    for(let frame:number =0; frame < MAX_FRAMES; ++frame){
        if(rollIndex >= rolls.length){
            frames.push({marks: [], total: null});
            continue;
        }

        if(frame < 9) {
            const firstFrame: number | undefined = rolls[rollIndex];
            if(firstFrame === 10) {
                runningTotal += 10 + (rolls[rollIndex + 1] ?? 0) + (rolls[rollIndex + 2] ?? 0);
                frames.push({ marks: ["X"], total: runningTotal });
                rollIndex += 1;
            } else if (rollIndex + 1 >= rolls.length) {
                runningTotal += firstFrame ?? 0;
                frames.push({ marks: [String(firstFrame)], total: runningTotal });
                rollIndex += 1;
            } else {
                const secondFrame: number | undefined = rolls[rollIndex + 1];
                if((firstFrame??0) + (secondFrame??0) === 10) {
                    runningTotal += 10 + (rolls[rollIndex + 2]??0);
                    frames.push({ marks: [String(firstFrame), "/"], total: runningTotal });
                } else {
                    runningTotal += (firstFrame??0) + (secondFrame??0);
                    frames.push({ marks: [String(firstFrame), String(secondFrame)], total: runningTotal });
                }
                rollIndex += 2;
            }
        } else {
            const roll1: number | undefined = rolls[rollIndex];
            const roll2: number | undefined = rolls[rollIndex + 1];
            const roll3: number | undefined = rolls[rollIndex + 2];
            const marks: string[] = [roll1 === 10 ? "X" : String(roll1)];
            if(roll2 !== undefined) {
                if(roll1 === 10) {
                    marks.push(roll2 === 10 ? "X" : String(roll2));
                } else if ((roll1??0) + roll2 === 10) {
                    marks.push("/");
                } else {
                    marks.push(String(roll2));
                }
            }
            if(roll3 !== undefined) {
                if(roll1 === 10 && (roll2??0) < 10) {
                    marks.push((roll2??0) + roll3 === 10 ? "/" : String(roll3));
                } else {
                    marks.push(roll3 === 10 ? "X" : String(roll3));
                }
            }

            runningTotal += (roll1 ?? 0) + (roll2 ?? 0) + (roll3 ?? 0);
            frames.push({ marks, total: runningTotal });
        }
    }

    return frames;
}

export function pinsLeft(rolls: number[]): number | null {
    let rollIndex: number = 0;
    for(let frame: number = 0; frame < MAX_FRAMES - 1; ++frame) {
        if(rollIndex >= rolls.length) {
            return 10;
        }
        const firstRoll: number | undefined = rolls[rollIndex];
        if(firstRoll === 10) {
            rollIndex += 1;
        } else {
            if(rollIndex + 1 >= rolls.length) {
                return 10 - (firstRoll??0);
            }
            rollIndex += 2;
        }
    }

    const roll1: number | undefined = rolls[rollIndex];
    const roll2: number | undefined = rolls[rollIndex + 1];
    const roll3: number | undefined = rolls[rollIndex + 2];

    if(roll1 === undefined) {
        return 10;
    }
    if(roll2 === undefined) {
        return roll1 === 10 ? 10 : 10 - roll1;
    }
    if(roll3 === undefined) {
        if(roll1 === 10) {
            return roll2 === 10 ? 10 : 10 - roll2;
        }
        if(roll1 + roll2 === 10) {
            return 10;
        }
        return null;
    }

    return null;
}

export function maxScore(rolls: number[]): number {
    const simulated: number[] = [...rolls];
    let standing: number | null = pinsLeft(simulated);
    while(standing !== null) {
        simulated.push(standing);
        standing = pinsLeft(simulated);
    }
    return score(simulated);
}