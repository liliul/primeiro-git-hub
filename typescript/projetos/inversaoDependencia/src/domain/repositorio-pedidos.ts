import type { AtualizacaoPedido, Pedido } from "./pedido";

export interface RepositorioPedidos {
    salvar(pedido: Pedido): Promise<void>;
    buscar(id: string): Promise<Pedido | null>;
    buscarTodos(): Promise<Pedido[]>;
    atualizar(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null>;
    remover(id: string): Promise<Pedido | null>;
}