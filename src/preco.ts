// Preço — paradigma FUNCIONAL.
// Só funções puras: sem estado, sem laços e sem mutação. A mesma entrada dá sempre a mesma saída.
import type { Ingresso, Pessoa, TipoIngresso } from "./tipos.ts";

const TAXA_DE_SERVICO = 0.1;   

const arredondar = (valor: number): number => Math.round(valor * 100) / 100;


// Fábrica: recebe o preço base e devolve uma função que, dado o tipo, devolve o valor do ingresso.
export const valorDoIngresso =
  (precoBase: number) =>
  (tipo: TipoIngresso): number =>
    tipo === "meia" ? arredondar(precoBase / 2) : precoBase;

// Fábrica: recebe o percentual e devolve uma função que soma essa taxa a um valor.
export const aplicarTaxa =
  (percentual: number) =>
  (valor: number): number =>
    arredondar(valor * (1 + percentual));

// Um Ingresso por pessoa, na mesma ordem. Quem decide a meia é a função recebida (função de ordem superior).
export const montarIngressos = (
  precoBase: number,
  pessoas: readonly Pessoa[],
  temDireitoAMeia: (pessoa: Pessoa) => boolean,
): Ingresso[] => {
  const valor = valorDoIngresso(precoBase);
  return pessoas.map((pessoa): Ingresso => {
    const tipo: TipoIngresso = temDireitoAMeia(pessoa) ? "meia" : "inteira";
    return { nome: pessoa.nome, poltrona: pessoa.poltrona, tipo, valor: valor(tipo) };
  });
};

// Soma os valores com reduce e aplica a taxa de serviço de 10%.
export const calcularTotal = (ingressos: readonly Ingresso[]): number =>
  aplicarTaxa(TAXA_DE_SERVICO)(ingressos.reduce((soma, ingresso) => soma + ingresso.valor, 0));
