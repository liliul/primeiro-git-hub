export type Pedido = {
    id: string;
    item: string;
    quantidade: number;
}

export type AtualizacaoPedido = Partial<Pick<Pedido, "item" | "quantidade">>;