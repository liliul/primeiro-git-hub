import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

export interface Terminal {
    question(pergunta: string): Promise<string>;
    close(): void;
}

export function criarTerminal(): Terminal {
    return createInterface({
        input: stdin,
        output: stdout
    });
}