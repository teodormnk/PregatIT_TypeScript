import {type ReactElement, useCallback, useMemo, useState} from "react";
import "./App.css";
import { Scoresheet } from "./scoresheet.tsx";
import { pinsLeft } from "../../src/scoresheet/scoresheet.ts";

interface LaneProps {
    lane: number;
    name: string;
}

function Lane({ lane, name }: LaneProps): ReactElement {
    const [rolls, setRolls] = useState<number[]>([]);
    const standing: number | null = useMemo((): number | null => pinsLeft(rolls), [ rolls ]);

    const addRoll: (pins: number) => void = useCallback((): (pins: number) => void => (pins: number): void => setRolls((prev: number[]): number[] => [...prev, pins]), []);
    const undo: () => void = useCallback((): () => void => (): void => setRolls((prev: number[]): number[] => prev.slice(0, -1)), []);
    const newGame: () => void = useCallback((): () => void => (): void => setRolls([]), []);

    return (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Scoresheet lane={lane} name={name} rolls={rolls} />

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
                {
                    Array.from({ length: 11 }, (_: unknown, pins: number): ReactElement => (
                    <button key={pins} disabled={standing === null || pins > standing} onClick={(): void => addRoll(pins)}>{pins}</button>)
                    )
                }

                <button onClick={undo} disabled={rolls.length === 0} style={{ marginLeft: 12 }}>
                    Undo
                </button>
                <button onClick={newGame} disabled={rolls.length === 0}>
                    New game
                </button>
            </div>
        </div>
    );
}

const PLAYERS: string[] = ["Boris", "Nyo", "Akara", "Marian", "Gicu"];

export function App(): ReactElement {
    return (
        <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="ss-title">Bowling sheet</div>

            {PLAYERS.map((name: string, index: number): ReactElement => (
                <Lane key={name} lane={index + 1} name={name} />
            ))}
        </div>
    );
}

export default App;
