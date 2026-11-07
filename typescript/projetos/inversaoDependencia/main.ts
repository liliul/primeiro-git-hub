import { randomUUID } from "node:crypto";
import { writeFile, readFile } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { connect, disconnect, model, Schema } from "mongoose";

const terminal = createInterface({
    input: stdin,
    output: stdout
});

type Pedido = {
    id: string;
    item: string;
    quantidade: number;
}

type AtualizacaoPedido = Partial<Pick<Pedido, "item" | "quantidade">>;

interface RepositorioPedidos {
    salvar(pedido: Pedido): Promise<void>;
    buscar(id: string): Promise<Pedido | null>;
    buscarTodos(): Promise<Pedido[]>;
    atualizar(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null>;
    remover(id: string): Promise<Pedido | null>;
}

interface ServicoPedidos {
    create(pedido: Pedido): Promise<void>;
    buscarPedido(id: string): Promise<Pedido | null>;
    buscarTodosPedidos(): Promise<Pedido[]>;
    atualizarPedido(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null>;
    deletarPedido(id: string): Promise<Pedido | null>;
}

interface Terminal {
    question(pergunta: string): Promise<string>;
    close(): void;
}

const pedidoSchema = new Schema<Pedido>({
    id: { type: String, required: true, unique: true, immutable: true },
    item: { type: String, required: true, trim: true },
    quantidade: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: 'A quantidade deve ser um número inteiro.'
        }
    }
}, { versionKey: false });

const PedidoModel = model<Pedido>("Pedido", pedidoSchema, "pedidos");

class MongoDbPedidosRepository implements RepositorioPedidos {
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

class JsonPedidosRepository implements RepositorioPedidos {
    async salvar(pedido: Pedido): Promise<void> {
        console.log('Salvando pedido no banco de dados...');
        let pedidos: Pedido[];

        try {
            const data = await readFile('./database/dbpedidos.json', 'utf-8');
            pedidos = JSON.parse(data);
        } catch (error) {
            if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
                pedidos = [];
            } else {
                throw error;
            }
        }

        pedidos.push(pedido);
        await writeFile('./database/dbpedidos.json', JSON.stringify(pedidos, null, 2));
    }

    async buscar(id: string): Promise<Pedido | null> {
        const data = await readFile('./database/dbpedidos.json', 'utf-8');

        return JSON.parse(data).find((p: {id: string}) => p.id === id) || null;
    }

    async buscarTodos(): Promise<Pedido[]> {
        const data = await readFile('./database/dbpedidos.json', 'utf-8');

        return JSON.parse(data);
    }

    async atualizar(id: string, atualizacao: AtualizacaoPedido): Promise<Pedido | null> {
        const data = await readFile('./database/dbpedidos.json', 'utf-8');
        const pedidos: Pedido[] = JSON.parse(data);
        const pedido = pedidos.find((p) => p.id === id);

        if (!pedido) {
            return null;
        }

        Object.assign(pedido, atualizacao);
        await writeFile('./database/dbpedidos.json', JSON.stringify(pedidos, null, 2));
        return pedido;
    }

    async remover(id: string): Promise<Pedido | null> {
        const data = await readFile('./database/dbpedidos.json', 'utf-8');
        const pedidos: Pedido[] = JSON.parse(data);
        const indice = pedidos.findIndex((p) => p.id === id);

        if (indice === -1) {
            return null;
        }

        const [pedidoRemovido] = pedidos.splice(indice, 1);
        if (!pedidoRemovido) {
            return null;
        }

        await writeFile('./database/dbpedidos.json', JSON.stringify(pedidos, null, 2));
        return pedidoRemovido;
    }
}

class PedidosService implements ServicoPedidos {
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

class PedidosController {
    constructor(
        private service: ServicoPedidos,
        private terminal: Terminal
    ) {
    }

    async criarPedido() {
        const item = await this.terminal.question('Digite o nome do item: ');
        const quantidade = await this.terminal.question('Digite a quantidade: ');

        const pedido: Pedido = {
            id: randomUUID(),
            item,
            quantidade: parseInt(quantidade)
        };

        await this.service.create(pedido);
        console.log('Pedido criado com sucesso!');
    }

    async buscarPedido() {
        const id = await this.terminal.question('Digite o ID do pedido: ');
        const pedido = await this.service.buscarPedido(id);

        if (pedido) {
            console.log('Pedido encontrado:', pedido);
        } else {
            console.log('Pedido não encontrado.');
        }
    }

    async listarPedidos() {
        const pedidos = await this.service.buscarTodosPedidos();
        console.log('Todos os pedidos:', pedidos);
    }

    async atualizarPedido() {
        const id = await this.terminal.question('Digite o ID do pedido a ser atualizado: ');
        const item = await this.terminal.question('Digite o novo nome do item (ou pressione Enter para manter o atual): ');
        const quantidadeStr = await this.terminal.question('Digite a nova quantidade (ou pressione Enter para manter a atual): ');

        const atualizacao: AtualizacaoPedido = {};
        if (item) {
            atualizacao.item = item;
        }
        if (quantidadeStr) {
            atualizacao.quantidade = parseInt(quantidadeStr);
        }

        const pedidoAtualizado = await this.service.atualizarPedido(id, atualizacao);
        if (pedidoAtualizado) {
            console.log('Pedido atualizado com sucesso:', pedidoAtualizado);
        } else {
            console.log('Pedido não encontrado.');
        }
    }

    async deletarPedido() {
        const id = await this.terminal.question('Digite o ID do pedido a ser deletado: ');
        const pedidoDeletado = await this.service.deletarPedido(id);

        if (pedidoDeletado) {
            console.log('Pedido deletado com sucesso:', pedidoDeletado);
        } else {
            console.log('Pedido não encontrado.');
        }
    }
}

async function main() {
    try {
        const mongoUri = process.env.MONGODB_URI;
        if (!mongoUri) {
            throw new Error('Defina a variável de ambiente MONGODB_URI para conectar ao MongoDB.');
        }

        await connect(mongoUri);
        const repositorio = new MongoDbPedidosRepository();
        const service = new PedidosService(repositorio);
        const controller = new PedidosController(service, terminal);

        menu();
        switch (await terminal.question('Escolha uma opção: ')) {
            case '1':
                await controller.criarPedido();
                break;
            case '2':
                await controller.buscarPedido();
                break;
            case '3':
                await controller.listarPedidos();
                break;
            case '4':
                await controller.atualizarPedido();
                break;
            case '5':
                await controller.deletarPedido();
                break;
            case '6':
                console.log('Saindo...');
                return;
            default:
                console.log('Opção inválida.');
        }
    } finally {
        await disconnect();
        terminal.close();
    }
}

function menu() {
    console.log('1. Criar pedido');
    console.log('2. Buscar pedido por ID');
    console.log('3. Listar todos os pedidos');
    console.log('4. Atualizar pedido');
    console.log('5. Deletar pedido');
    console.log('6. Sair');
}

await main();
// for (let i = 0; i < 5; i++) {
//     await main();
// }