import {type FormEvent, type ReactElement, useEffect, useReducer } from "react";
import { Scoresheet } from "./scoresheet.tsx";
import { createInitialGameState, gameReducer, type PlayerGame } from "./gameReducer.ts";
import {pinsLeft} from "../../src/scoresheet/scoresheet.ts";
import { score } from "../../src/bowling/bowling.ts";
import { useGameSimulation } from "./useGameSimulation.tsx"


function randomRoll(standing: number): number {
    return Math.floor(Math.random() * (standing + 1));
}

interface BowlingGameProps {
    simulation: boolean;
}

export function BowlingGame({ simulation }: BowlingGameProps): ReactElement {
    const [game, dispatch] = useReducer(gameReducer, undefined, createInitialGameState);
    useGameSimulation(simulation, game, dispatch);
    const finished: boolean = game.players.every((player: PlayerGame): boolean => pinsLeft(player.rolls) === null, );
    const highscore: number | null = finished ? Math.max(...game.players.map((player: PlayerGame): number => score(player.rolls))) : null;
    const winners: PlayerGame[] = highscore === null ? [] : game.players.filter((player: PlayerGame): boolean => score(player.rolls) === highscore);
    const resultLabel: string = !finished ? "" : winners.length > 1 ? `Tie: ${winners.map((player: PlayerGame): string => player.name).join(", ")}` : `Winner: ${winners[0]?.name ?? "No winner"}`;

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
                    <input name="playerName" required disabled={game.started || simulation}/>
                </label>
                <button type="submit" disabled={game.started || simulation}>Add player</button>
            </form>

            {game.players.map((player: PlayerGame, index: number): ReactElement => {
                const standing: number | null = pinsLeft(player.rolls);
                const playerFinished: boolean = standing === null;
                const isActive: boolean = game.activePlayerId === player.id;

                return (
                    <section key={player.id} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        <label>
                            Player name{" "}
                            <input value={player.name} disabled={playerFinished || simulation} onChange={(event): void => dispatch({type: "rename", playerId: player.id, name: event.currentTarget.value,})}/>
                        </label>

                        <Scoresheet lane={index + 1} name={player.name} rolls={player.rolls}/>

                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                            <button disabled={simulation || !isActive || playerFinished} onClick={(): void => {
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
                                    <button key={pins} disabled={simulation || !isActive || playerFinished} onClick={(): void => dispatch({type: "roll", playerId: player.id, pins,})}>
                                        {pins}
                                    </button>
                                ),
                            )}

                            <button disabled={simulation || !isActive || player.rolls.length === 0} onClick={(): void => dispatch({ type: "undo", playerId: player.id })}>
                                Undo
                            </button>

                            <button disabled={simulation || game.players.length <= 1} onClick={(): void => dispatch({ type: "removePlayer", playerId: player.id })}>
                                Remove player
                            </button>
                        </div>
                    </section>
                );
            })}

            <button onClick={(): void => dispatch({ type: "newMatch" })} disabled={simulation}>
                New match
            </button>

            {simulation && (
                <p aria-live="polite">
                    {finished ? "Simulation complete." : "Simulation running..."}
                </p>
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