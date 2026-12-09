type EcommerceData = {
  customers: {
    id: number;
    name: string;
    age: number;
    city: string;
    state: string;
    created_at: string;
  }[];
  products: {
    id: number;
    name: string;
    category: string;
    price: number;
  }[];
  orders: {
    id: number;
    customer_id: number;
    date: string;
    status: string;
    payment_method: string;
    items: {
      product_id: number;
      quantity: number;
    }[];
  }[];
};

const ecommerceData: EcommerceData = {
  "customers": [
    {
      "id": 1,
      "name": "Naruto Uzumaki",
      "age": 28,
      "city": "São Paulo",
      "state": "SP",
      "created_at": "2024-01-10"
    },
    {
      "id": 2,
      "name": "Sasuke Uchiha",
      "age": 35,
      "city": "Rio de Janeiro",
      "state": "RJ",
      "created_at": "2024-02-15"
    },
    {
      "id": 3,
      "name": "Kakashi Hatake",
      "age": 42,
      "city": "Curitiba",
      "state": "PR",
      "created_at": "2024-03-20"
    },
    {
      "id": 4,
      "name": "Itachi Uchiha",
      "age": 23,
      "city": "São Paulo",
      "state": "SP",
      "created_at": "2024-04-05"
    }
  ],
  "products": [
    {
      "id": 101,
      "name": "Notebook",
      "category": "Eletrônicos",
      "price": 3500
    },
    {
      "id": 102,
      "name": "Smartphone",
      "category": "Eletrônicos",
      "price": 2200
    },
    {
      "id": 103,
      "name": "Fone Bluetooth",
      "category": "Acessórios",
      "price": 250
    },
    {
      "id": 104,
      "name": "Monitor",
      "category": "Eletrônicos",
      "price": 1200
    }
  ],
  "orders": [
    {
      "id": 1001,
      "customer_id": 1,
      "date": "2024-05-10",
      "status": "delivered",
      "payment_method": "credit_card",
      "items": [
        {
          "product_id": 101,
          "quantity": 1
        },
        {
          "product_id": 103,
          "quantity": 2
        }
      ]
    },
    {
      "id": 1002,
      "customer_id": 2,
      "date": "2024-05-12",
      "status": "delivered",
      "payment_method": "pix",
      "items": [
        {
          "product_id": 102,
          "quantity": 1
        }
      ]
    },
    {
      "id": 1003,
      "customer_id": 1,
      "date": "2024-06-01",
      "status": "delivered",
      "payment_method": "credit_card",
      "items": [
        {
          "product_id": 104,
          "quantity": 2
        }
      ]
    },
    {
      "id": 1004,
      "customer_id": 3,
      "date": "2024-06-05",
      "status": "cancelled",
      "payment_method": "pix",
      "items": [
        {
          "product_id": 101,
          "quantity": 1
        }
      ]
    },
    {
      "id": 1005,
      "customer_id": 4,
      "date": "2024-06-10",
      "status": "delivered",
      "payment_method": "pix",
      "items": [
        {
          "product_id": 103,
          "quantity": 3
        },
        {
          "product_id": 102,
          "quantity": 1
        }
      ]
    }
  ]
}

function listarTodosClientes(data: EcommerceData): void {
  data.customers.forEach((customer) => {
    console.log(`ID: ${customer.id}, Nome: ${customer.name}, Idade: ${customer.age}, Cidade: ${customer.city}, Estado: ${customer.state}, Criado em: ${customer.created_at}`);
  });
}

listarTodosClientes(ecommerceData)

console.log('-----------------------------------------------------------------');

function listarTodosProdutos(data: EcommerceData): void {
    data.products.forEach((produtos) => {
        console.log(`ID: ${produtos.id}, Nome: ${produtos.name}, Categoria: ${produtos.category}, Preço: ${produtos.price}`);
    })
}

listarTodosProdutos(ecommerceData)

console.log('-----------------------------------------------------------------');

function produtosEntregues(data: EcommerceData) {
    data.orders.filter((item) => {
        if (item.status === 'delivered') {
            console.log(`ProdutoEntregue: 'delivered'`)
        }
    })
}

produtosEntregues(ecommerceData)

console.log('-----------------------------------------------------------------');

function produtosCancelados(data: EcommerceData) {
    data.orders.filter((item) => {
        if (item.status === 'cancelled') {
            console.log(`ProdutoCancelado: 'cancelled'`)
        }
    })
}

produtosCancelados(ecommerceData)

console.log('-----------------------------------------------------------------');

function calcularFaturamentoTotal() {
  const faturamentoTotal = ecommerceData.orders.reduce((total, order) => {
    if (order.status === 'delivered') {
      const orderTotal = order.items.reduce((orderSum, item) => {
        const product = ecommerceData.products.find(p => p.id === item.product_id);
        return product ? orderSum + (product.price * item.quantity) : orderSum;
      }, 0);
      return total + orderTotal;
    }
    return total;
  }, 0);

  console.log(`Faturamento Total: R$ ${faturamentoTotal}`);
}

calcularFaturamentoTotal();

console.log('-----------------------------------------------------------------');

function calcularQuantidadeTotalDePedidos() {
  const quantidadeTotalDePedidos = ecommerceData.orders.length;
  console.log(`Quantidade Total de Pedidos: ${quantidadeTotalDePedidos}`);
}

calcularQuantidadeTotalDePedidos();