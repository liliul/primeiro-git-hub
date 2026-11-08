import { model, Schema } from "mongoose";
import type { Pedido } from "../../domain/pedido";

const pedidoSchema = new Schema<Pedido>({
    id: { type: String, required: true, unique: true, immutable: true },
    item: { type: String, required: true, trim: true },
    quantidade: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: "A quantidade deve ser um número inteiro."
        }
    }
}, { versionKey: false });

export const PedidoModel = model<Pedido>("Pedido", pedidoSchema, "pedidos");