import {type ReactElement, useState} from "react";
import "./App.css";
import { BowlingGame } from "./BowlingGame.tsx"

export function App(): ReactElement {
    const [simulation, setSimulation] = useState(false);
    return (
        <>
            <button type="button" onClick={(): void => setSimulation((current: boolean): boolean => !current)}>
                {simulation ? "Stop simulation" : "Simulate complete game"}
            </button>
            <BowlingGame simulation={simulation} />
        </>
    );
}

export default App;