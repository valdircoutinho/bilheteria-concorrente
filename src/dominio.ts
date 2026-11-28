// Evento e erros — paradigma ORIENTADO A OBJETOS.
import type { EventoInfo } from "./tipos.ts";

// ---------------------------------------------------------------- Erros de negócio
// Cada erro carrega o próprio status HTTP: o servidor só precisa ler erro.status.
export abstract class ErroDeNegocio extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.name = new.target.name;
    this.status = status;
  }
}

export class DadosInvalidosErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 400);
  }
}

export class NaoEncontradoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 404);
  }
}

export class PoltronaOcupadaErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 409);
  }
}

export class PagamentoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 502);
  }
}

// ---------------------------------------------------------------- Evento
export class Evento {
  readonly id: number;
  readonly nome: string;
  readonly preco: number;
  readonly capacidade: number;
  // Privado de verdade (campo #): ninguém de fora lê nem altera a lista de vendidas.
  #vendidas: number[] = [];

  constructor(id: number, nome: string, preco: number, capacidade: number) {
    this.id = id;
    this.nome = nome;
    this.preco = preco;
    this.capacidade = capacidade;
  }

  // Só leitura: sem setter, `evento.disponivel = 999` não muda nada.
  get disponivel(): number {
    return this.capacidade - this.#vendidas.length;
  }

  // Tudo ou nada: primeiro confere todas as poltronas, só depois marca.
  reservar(poltronas: number[]): void {
    if (!Array.isArray(poltronas) || poltronas.length === 0) {
      throw new DadosInvalidosErro("informe ao menos uma poltrona");
    }
    const inexistente = poltronas.find((p) => !Number.isInteger(p) || p < 1 || p > this.capacidade);
    if (inexistente !== undefined) {
      throw new DadosInvalidosErro(`poltrona ${inexistente} não existe (vai de 1 a ${this.capacidade})`);
    }
    if (new Set(poltronas).size !== poltronas.length) {
      throw new DadosInvalidosErro("a mesma poltrona aparece mais de uma vez no pedido");
    }
    const ocupada = poltronas.find((p) => this.#vendidas.includes(p));
    if (ocupada !== undefined) {
      throw new PoltronaOcupadaErro(`poltrona ${ocupada} já foi vendida`);
    }
    // Cria uma lista nova em vez de alterar a antiga (sem push).
    this.#vendidas = [...this.#vendidas, ...poltronas];
  }

  // Devolve poltronas para a venda (usado quando o pagamento falha).
  liberar(poltronas: number[]): void {
    const naoVendida = poltronas.find((p) => !this.#vendidas.includes(p));
    if (naoVendida !== undefined) {
      throw new DadosInvalidosErro(`poltrona ${naoVendida} não estava vendida`);
    }
    this.#vendidas = this.#vendidas.filter((p) => !poltronas.includes(p));
  }

  info(): EventoInfo {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      capacidade: this.capacidade,
      disponivel: this.disponivel,
    };
  }
}
