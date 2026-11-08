import { readFile, writeFile } from "node:fs/promises";
import type { AtualizacaoPedido, Pedido } from "../../domain/pedido";
import type { RepositorioPedidos } from "../../domain/repositorio-pedidos";

const caminhoArquivo = "./database/dbpedidos.json";

export class JsonPedidosRepository implements RepositorioPedidos {
    async salvar(pedido: Pedido): Promise<void> {
        console.log("Salvando pedido no banco de dados...");
        let pedidos: Pedido[];

        try {
            const data = await readFile(caminhoArquivo, "utf-8");
            pedidos = JSON.parse(data);
        } catch (error) {
            if (error instanceof Error && "code" in error && error.code === "ENOENT") {
                pedidos = [];
            } else {
                throw error;
            }
        }

        pedidos.push(pedido);
        await writeFile(caminhoArquivo, JSON.stringify(pedidos, null, 2));
    }

    async buscar(id: string): Promise<Pedido | null> {
        const data = await readFile(caminhoArquivo, "utf-8");
        return JSON.parse(data).find((pedido: { id: string }) => pedido.id === id) || null;
    }

    async buscarTodos(): Promise<Pedido[]> {
        const data = await readFile(caminhoArquivo, "utf-8");
        return JSON.parse(data);
    }

    async atualizar(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null> {
        const data = await readFile(caminhoArquivo, "utf-8");
        const pedidos: Pedido[] = JSON.parse(data);
        const pedido = pedidos.find((pedidoAtual) => pedidoAtual.id === id);

        if (!pedido) {
            return null;
        }

        Object.assign(pedido, atualizacao);
        await writeFile(caminhoArquivo, JSON.stringify(pedidos, null, 2));
        return pedido;
    }

    async remover(id: string): Promise<Pedido | null> {
        const data = await readFile(caminhoArquivo, "utf-8");
        const pedidos: Pedido[] = JSON.parse(data);
        const indice = pedidos.findIndex((pedido) => pedido.id === id);

        if (indice === -1) {
            return null;
        }

        const [pedidoRemovido] = pedidos.splice(indice, 1);
        if (!pedidoRemovido) {
            return null;
        }

        await writeFile(caminhoArquivo, JSON.stringify(pedidos, null, 2));
        return pedidoRemovido;
    }
}