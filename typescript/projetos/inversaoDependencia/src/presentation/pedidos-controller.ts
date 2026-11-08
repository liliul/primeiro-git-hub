import { randomUUID } from "node:crypto";
import type { AtualizacaoPedido, Pedido } from "../domain/pedido";
import type { ServicoPedidos } from "../application/pedidos-service";
import type { Terminal } from "./terminal";

export class PedidosController {
    constructor(
        private service: ServicoPedidos,
        private terminal: Terminal
    ) {
    }

    async criarPedido() {
        const item = await this.terminal.question("Digite o nome do item: ");
        const quantidade = await this.terminal.question("Digite a quantidade: ");

        const pedido: Pedido = {
            id: randomUUID(),
            item,
            quantidade: parseInt(quantidade)
        };

        await this.service.create(pedido);
        console.log("Pedido criado com sucesso!");
    }

    async buscarPedido() {
        const id = await this.terminal.question("Digite o ID do pedido: ");
        const pedido = await this.service.buscarPedido(id);

        if (pedido) {
            console.log("Pedido encontrado:", pedido);
        } else {
            console.log("Pedido não encontrado.");
        }
    }

    async listarPedidos() {
        const pedidos = await this.service.buscarTodosPedidos();
        console.log("Todos os pedidos:", pedidos);
    }

    async atualizarPedido() {
        const id = await this.terminal.question("Digite o ID do pedido a ser atualizado: ");
        const item = await this.terminal.question("Digite o novo nome do item (ou pressione Enter para manter o atual): ");
        const quantidadeStr = await this.terminal.question("Digite a nova quantidade (ou pressione Enter para manter a atual): ");

        const atualizacao: AtualizacaoPedido = {};
        if (item) {
            atualizacao.item = item;
        }
        if (quantidadeStr) {
            atualizacao.quantidade = parseInt(quantidadeStr);
        }

        const pedidoAtualizado = await this.service.atualizarPedido(id, atualizacao);
        if (pedidoAtualizado) {
            console.log("Pedido atualizado com sucesso:", pedidoAtualizado);
        } else {
            console.log("Pedido não encontrado.");
        }
    }

    async deletarPedido() {
        const id = await this.terminal.question("Digite o ID do pedido a ser deletado: ");
        const pedidoDeletado = await this.service.deletarPedido(id);

        if (pedidoDeletado) {
            console.log("Pedido deletado com sucesso:", pedidoDeletado);
        } else {
            console.log("Pedido não encontrado.");
        }
    }
}