import type { AtualizacaoPedido, Pedido } from "../../domain/pedido";
import type { RepositorioPedidos } from "../../domain/repositorio-pedidos";
import { PedidoModel } from "./pedido-model";

export class MongoDbPedidosRepository implements RepositorioPedidos {
    async salvar(pedido: Pedido): Promise<void> {
        await PedidoModel.create(pedido);
    }

    async buscar(id: string): Promise<Pedido | null> {
        return PedidoModel.findOne({ id })
            .select({ _id: 0 })
            .lean<Pedido>()
            .exec();
    }

    async buscarTodos(): Promise<Pedido[]> {
        return PedidoModel.find()
            .select({ _id: 0 })
            .lean<Pedido[]>()
            .exec();
    }

    async atualizar(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null> {
        return PedidoModel.findOneAndUpdate(
            { id },
            { $set: atualizacao },
            { returnDocument: "after", runValidators: true }
        )
            .select({ _id: 0 })
            .lean<Pedido>()
            .exec();
    }

    async remover(id: string): Promise<Pedido | null> {
        return PedidoModel.findOneAndDelete({ id })
            .select({ _id: 0 })
            .lean<Pedido>()
            .exec();
    }
}