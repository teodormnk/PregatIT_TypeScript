import {type FormEvent, type ReactElement, useEffect, useReducer, useState} from "react";
import "./App.css";
import { Scoresheet } from "./scoresheet.tsx";
import { createInitialGameState, gameReducer, type GameState, type PlayerGame } from "./gameReducer.ts";
import {pinsLeft} from "../../src/scoresheet/scoresheet.ts";
import { score } from "../../src/bowling/bowling.ts";

async function runSimulation(startingGame: GameState, onUpdate: (state: GameState) => void) : Promise<void> {
    let simulatedGame: GameState = gameReducer(startingGame, { type: "newMatch" });
    onUpdate(simulatedGame);

    while (simulatedGame.activePlayerId !== null) {
        const player: PlayerGame | undefined = simulatedGame.players.find(
            ({ id }: PlayerGame ): boolean => id === simulatedGame.activePlayerId,
        );
        if (!player) {
            break;
        }
        const standing: number | null = pinsLeft(player.rolls);
        if(standing === null) {
            break;
        }
        simulatedGame = gameReducer(simulatedGame, { type: "roll", playerId: player.id, pins: randomRoll(standing),
        });
        onUpdate(simulatedGame);

        if (simulatedGame.activePlayerId !== null) {
            await new Promise<void>((resolve): void => {
                window.setTimeout(resolve, 1000);
            })
        }
    }
}

async function handleRunSimulation(game: GameState, setSimulation: (state: GameState) => void, setSimulationRunning: (running: boolean) => void,): Promise<void> {
    setSimulationRunning(true);
    try{
        await runSimulation(game, setSimulation);
    } finally {
        setSimulationRunning(false);
    }
}

function randomRoll(standing: number): number {
    return Math.floor(Math.random() * (standing + 1));
}

export function App(): ReactElement {
    const [game, dispatch] = useReducer(gameReducer, undefined, createInitialGameState);
    const [simulation, setSimulation] = useState<GameState | null>(null);
    const [simulationRunning, setSimulationRunning] = useState(false);
    const finished: boolean = game.players.every((player: PlayerGame): boolean => pinsLeft(player.rolls) === null, );
    const highscore: number | null = finished ? Math.max(...game.players.map((player: PlayerGame): number => score(player.rolls))) : null;
    const winners: PlayerGame[] = highscore === null ? [] : game.players.filter((player: PlayerGame): boolean => score(player.rolls) === highscore);
    const resultLabel: string = !finished ? "" : winners.length > 1 ? `Tie: ${winners.map((player: PlayerGame): string => player.name).join(", ")}` : `Winner: ${winners[0]?.name ?? "No winner"}`;
    const simulationFinished: boolean = simulation !== null && simulation.players.every((player: PlayerGame) => pinsLeft(player.rolls) === null);
    const simulationHighscore: number | null = simulationFinished ? Math.max(...simulation!.players.map((player: PlayerGame) => score(player.rolls))) : null;
    const simulationWinners: PlayerGame[] = simulationHighscore === null ? [] : simulation!.players.filter((player: PlayerGame)=> score(player.rolls) === simulationHighscore,);

    useEffect((): void => { document.title = finished ? resultLabel : "Bowling sheet"; }, [finished, resultLabel]);

    return (
            <main style={{ padding: 24, display: "flex", flexDirection: "column", gap: 20 }}>
                <h1 className="ss-title">Bowling sheet</h1>
                    <form onSubmit={(event: FormEvent<HTMLFormElement>): void => {
                        event.preventDefault();
                        const form: EventTarget & HTMLFormElement = event.currentTarget;
                        const value: FormDataEntryValue | null = new FormData(form).get("playerName");

                        if (typeof value === "string" && value.trim()) {
                            dispatch({ type: "addPlayer", name: value });
                            form.reset();
                        }
                    }}>
                        <label>
                            New player{" "}
                            <input name="playerName" required disabled={game.started}/>
                        </label>
                        <button type="submit" disabled={game.started}>Add player</button>
                    </form>

                    {game.players.map((player: PlayerGame, index: number): ReactElement => {
                    const standing: number | null = pinsLeft(player.rolls);
                    const playerFinished: boolean = standing === null;
                    const isActive: boolean = game.activePlayerId === player.id;

                    return (
                        <section key={player.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                            <label>
                                Player name{" "}
                            <input value={player.name} disabled={playerFinished} onChange={(event): void => dispatch({type: "rename", playerId: player.id, name: event.currentTarget.value,})}/>
                    </label>

                    <Scoresheet lane={index + 1} name={player.name} rolls={player.rolls}/>

                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button disabled={!isActive || playerFinished} onClick={(): void => {
                            if (standing !== null) {
                                    const pins: number = randomRoll(standing);
                                    dispatch({type: "roll", playerId: player.id, pins,});
                                }
                            }}
                        >
                            Random roll
                        </button>

                        {Array.from({ length: (standing ?? 0) + 1 },
                            (_: unknown, pins: number): ReactElement => (
                                <button key={pins} disabled={!isActive || playerFinished} onClick={(): void => dispatch({type: "roll", playerId: player.id, pins,})}>
                                    {pins}
                                </button>
                            ),
                        )}

                        <button disabled={!isActive || player.rolls.length === 0} onClick={(): void => dispatch({ type: "undo", playerId: player.id })}>
                            Undo
                        </button>

                        <button disabled={game.players.length <= 1} onClick={(): void => dispatch({ type: "removePlayer", playerId: player.id })}>
                            Remove player
                        </button>
                    </div>
                </section>
            );
        })}

                <button onClick={(): void => dispatch({ type: "newMatch" })}>
                    New match
                </button>

                <button type="button" disabled={simulationRunning} onClick = {(): undefined => void handleRunSimulation(game, setSimulation, setSimulationRunning)}>
                    {simulationRunning ? "Simulating..." : "Run complete random game"}
                </button>

                {simulation && (
                    <section>
                        <h2>Simulated game</h2>
                        {simulation.players.map((player: PlayerGame, index: number): ReactElement => (
                            <Scoresheet key={player.id} lane={index + 1} name={player.name} rolls={player.rolls}/>
                        ))}
                        {simulationFinished && (
                            <h3>
                                {simulationWinners.length > 1 ? `Tie: ${simulationWinners.map((player: PlayerGame): string => player.name).join(", ")}` : `Winner: ${simulationWinners[0]?.name ?? "No winner"}`}
                            </h3>
                        )}
                    </section>
                )}

                {
                    finished && (
                            <section aria-live="polite">
                                <h2>{resultLabel}</h2>
                                <h3>Final scores</h3>
                                <ol>
                                    {game.players.map((player: PlayerGame): {name: string, total: number} => ({name: player.name, total: score(player.rolls),})).sort((a: {name: string, total: number}, b: {name: string, total: number}): number => b.total - a.total).map(({ name, total }: {name: string, total: number}): ReactElement => (
                                        <li key={name}>
                                            {name}: {total} points
                                            {total === highscore ? " — winner" : ""}
                                        </li>
                                    ))
                            }
                        </ol>
                    </section>
                    )
                }
            </main>
);

}

export default App;