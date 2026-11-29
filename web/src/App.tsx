import {type ReactElement, useState} from 'react'
import './App.css'
import {Scoresheet} from "./scoresheet.tsx";
import {pinsLeft} from "../../src/scoresheet/scoresheet.ts";

export function App(): ReactElement {
  const [rolls, setRolls] = useState<number[]>([]);
  const standing: number | null = pinsLeft(rolls);
  const addRoll: (pins: number) => void = (pins: number): void => setRolls((prev: number[]): number[] => [...prev, pins]);
  const undo: () => void = (): void => setRolls((prev: number[]): number[] => prev.slice(0, -1));
  const newGame: () => void = (): void => setRolls([]);

  return (
      <div style = { {padding: 24, display: "flex", flexDirection: "column", gap: 16} }>
        <div className = "ss-title">Bowling sheet</div>
        <Scoresheet lane={1} name="The cat" rolls={rolls}/>

        <div style={ {display: "flex", gap: 6, flexWrap: "wrap"} }>
          {
            Array.from({ length: 11 }, (_: unknown, pins: number): ReactElement => (
                <button key={pins} disabled={standing === null || pins > standing} onClick={(): void => addRoll(pins)}>{pins}</button>
            ))
          }
        </div>

        <div style = {{ display: "flex", gap: 8 }}>
          <button onClick={undo} disabled={rolls.length === 0}>Undo</button>
          <button onClick={newGame} disabled = {rolls.length === 0}>New game</button>
        </div>
      </div>
  );
}

export default App;