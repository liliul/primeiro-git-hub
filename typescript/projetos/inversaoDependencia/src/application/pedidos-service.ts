import type { AtualizacaoPedido, Pedido } from "../domain/pedido";
import type { RepositorioPedidos } from "../domain/repositorio-pedidos";

export interface ServicoPedidos {
    create(pedido: Pedido): Promise<void>;
    buscarPedido(id: string): Promise<Pedido | null>;
    buscarTodosPedidos(): Promise<Pedido[]>;
    atualizarPedido(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null>;
    deletarPedido(id: string): Promise<Pedido | null>;
}

export class PedidosService implements ServicoPedidos {
    constructor(private repositorio: RepositorioPedidos) {
    }

    async create(pedido: Pedido): Promise<void> {
        await this.repositorio.salvar(pedido);
    }

    async buscarPedido(id: string): Promise<Pedido | null> {
        return this.repositorio.buscar(id);
    }

    async buscarTodosPedidos(): Promise<Pedido[]> {
        return this.repositorio.buscarTodos();
    }

    async atualizarPedido(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null> {
        return this.repositorio.atualizar(id, atualizacao);
    }

    async deletarPedido(id: string): Promise<Pedido | null> {
        return this.repositorio.remover(id);
    }
}