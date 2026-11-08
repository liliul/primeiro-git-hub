import { connect, disconnect } from "mongoose";
import { PedidosService } from "./application/pedidos-service";
import { MongoDbPedidosRepository } from "./infrastructure/mongo/mongo-pedidos-repository";
import { PedidosController } from "./presentation/pedidos-controller";
import { criarTerminal } from "./presentation/terminal";

const terminal = criarTerminal();

async function main() {
    try {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            throw new Error("Defina a variável de ambiente MONGODB_URI para conectar ao MongoDB.");
        }

        await connect(mongoUri);
        const repositorio = new MongoDbPedidosRepository();
        const service = new PedidosService(repositorio);
        const controller = new PedidosController(service, terminal);

        menu();
        switch (await terminal.question("Escolha uma opção: ")) {
            case "1":
                await controller.criarPedido();
                break;
            case "2":
                await controller.buscarPedido();
                break;
            case "3":
                await controller.listarPedidos();
                break;
            case "4":
                await controller.atualizarPedido();
                break;
            case "5":
                await controller.deletarPedido();
                break;
            case "6":
                console.log("Saindo...");
                return;
            default:
                console.log("Opção inválida.");
        }
    } finally {
        await disconnect();
        terminal.close();
    }
}

function menu() {
    console.log("1. Criar pedido");
    console.log("2. Buscar pedido por ID");
    console.log("3. Listar todos os pedidos");
    console.log("4. Atualizar pedido");
    console.log("5. Deletar pedido");
    console.log("6. Sair");
}

await main();