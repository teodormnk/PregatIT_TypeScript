import { score } from "../../src/bowling/bowling.ts";
import {sheet, maxScore, type Frame, type Roll} from "../../src/scoresheet/scoresheet.ts";
import "./scoresheet.css";
import { type ReactElement } from 'react';

interface ScoresheetProps {
    lane: number;
    name: string;
    rolls: Roll[];
}

export function Scoresheet({ lane, name, rolls }: ScoresheetProps): ReactElement {
    const frames: Frame[] = sheet(rolls);
    const total: number = score(rolls);
    const max: number = maxScore(rolls);

    return (
        <div className = "scoresheet">
            <div className = "ss-lane">
                {lane}
            </div>
            <div className = "ss-name">
                {name}
            </div>

            <div className="ss-frames">
                {frames.map((frame: Frame, i: number): ReactElement => {
                    const isTenth: boolean = i === 9;
                    const boxes: (string | string[])[] = isTenth ? [frame.marks[0] ?? "", frame.marks[1] ?? "", frame.marks[2] ?? ""] : [frame.marks[0] ?? "", frame.marks[1] ?? ""];

                    return (
                        <div key={i} className={`ss-frame ${isTenth ? "ss-frame-10" : ""}`}>
                            <div className = "ss-frame-num">
                                {i + 1}
                            </div>
                            <div className= "ss-marks">
                                {
                                    boxes.map((mark: string | string[], boxIndex: number): ReactElement => (
                                        <div key={boxIndex} className="ss-mark">
                                            {mark}
                                        </div>
                                    ))
                                }
                            </div>
                            <div className="ss-frame-total">{frame.total ?? ""}</div>
                        </div>
                    );
                })}
            </div>

            <div className="ss-summary">
                <div className="ss-summary-header ss-total-header">Total score</div>
                <div className="ss-summary-value ss-total-value">{total}</div>
            </div>
            <div className="ss-summary">
                <div className="ss.sumary-header">Max score</div>
                <div className="ss-summary-value">{max}</div>
            </div>
        </div>
    );
}